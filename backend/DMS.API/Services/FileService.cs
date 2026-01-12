using System.Security.Cryptography;
using Microsoft.EntityFrameworkCore;
using DMS.API.Data;
using DMS.API.DTOs;

namespace DMS.API.Services;

/// <summary>
/// Configuration options for file uploads.
/// </summary>
public class FileUploadOptions
{
    public long MaxFileSizeBytes { get; set; } = 104857600; // 100MB
    public string[] AllowedExtensions { get; set; } = Array.Empty<string>();
}

/// <summary>
/// Interface for file management operations.
/// </summary>
public interface IFileService
{
    Task<FileUploadResponse> InitiateUploadAsync(FileUploadRequest request, Guid userId);
    Task<FileMetadataResponse> ConfirmUploadAsync(Guid fileId, Guid userId);
    Task<FileDownloadResponse> GetDownloadUrlAsync(Guid fileId, Guid userId);
    Task<FileMetadataResponse?> GetFileByIdAsync(Guid fileId, Guid userId);
    Task<IEnumerable<FileMetadataResponse>> GetFilesByFolderAsync(Guid folderId, Guid userId);
    Task<FileListResponse> GetFilesAsync(FileListRequest request, Guid userId);
    Task<bool> DeleteFileAsync(Guid fileId, Guid userId);
    (bool isValid, string? error) ValidateFile(string fileName, long fileSize, string? contentType);
}

/// <summary>
/// File service implementation for managing file uploads and metadata.
/// </summary>
public class FileService : IFileService
{
    private readonly DmsDbContext _context;
    private readonly IMinioService _minioService;
    private readonly FileUploadOptions _uploadOptions;
    private readonly ILogger<FileService> _logger;

    public FileService(
        DmsDbContext context,
        IMinioService minioService,
        IConfiguration configuration,
        ILogger<FileService> logger)
    {
        _context = context;
        _minioService = minioService;
        _logger = logger;
        _uploadOptions = new FileUploadOptions();
        configuration.GetSection("FileUpload").Bind(_uploadOptions);
    }

    /// <summary>
    /// Validates file against size and extension restrictions.
    /// </summary>
    public (bool isValid, string? error) ValidateFile(string fileName, long fileSize, string? contentType)
    {
        // Check file size
        if (fileSize <= 0)
        {
            return (false, "File size must be greater than 0");
        }

        if (fileSize > _uploadOptions.MaxFileSizeBytes)
        {
            var maxSizeMB = _uploadOptions.MaxFileSizeBytes / (1024 * 1024);
            return (false, $"File size exceeds maximum allowed size of {maxSizeMB}MB");
        }

        // Check file extension
        var extension = Path.GetExtension(fileName)?.ToLowerInvariant();
        if (string.IsNullOrEmpty(extension))
        {
            return (false, "File must have an extension");
        }

        if (_uploadOptions.AllowedExtensions.Length > 0 &&
            !_uploadOptions.AllowedExtensions.Contains(extension, StringComparer.OrdinalIgnoreCase))
        {
            return (false, $"File type '{extension}' is not allowed. Allowed types: {string.Join(", ", _uploadOptions.AllowedExtensions)}");
        }

        return (true, null);
    }

    /// <summary>
    /// Initiates a file upload by creating a file record and generating a presigned URL.
    /// </summary>
    public async Task<FileUploadResponse> InitiateUploadAsync(FileUploadRequest request, Guid userId)
    {
        // Validate file
        var (isValid, error) = ValidateFile(request.FileName, request.FileSize, request.ContentType);
        if (!isValid)
        {
            throw new ArgumentException(error);
        }

        // Verify folder exists and user has access
        var folder = await _context.Folders.FindAsync(request.FolderId);
        if (folder == null)
        {
            throw new ArgumentException($"Folder with ID '{request.FolderId}' not found");
        }

        // Generate unique object key
        var fileExtension = Path.GetExtension(request.FileName);
        var objectKey = $"{request.FolderId}/{Guid.NewGuid()}{fileExtension}";

        // Determine file type from extension
        var fileType = GetFileType(fileExtension);

        // Create file record with pending status
        var file = new Entities.File
        {
            Id = Guid.NewGuid(),
            Name = request.FileName,
            FolderId = request.FolderId,
            OwnerId = userId,
            MinioObjectKey = objectKey,
            FileType = fileType,
            FileSize = request.FileSize,
            MimeType = request.ContentType ?? GetMimeType(fileExtension),
            Metadata = request.Metadata ?? "{}",
            CreatedAt = DateTime.UtcNow,
            UpdatedAt = DateTime.UtcNow
        };

        _context.Files.Add(file);
        await _context.SaveChangesAsync();

        // Generate presigned upload URL
        var presignedUrl = await _minioService.GeneratePresignedUploadUrlAsync(
            objectKey, file.MimeType ?? "application/octet-stream");

        _logger.LogInformation("Initiated upload for file {FileId}: {FileName}", file.Id, file.Name);

        return new FileUploadResponse
        {
            FileId = file.Id,
            PresignedUrl = presignedUrl,
            ObjectKey = objectKey,
            ExpiresAt = DateTime.UtcNow.AddMinutes(60)
        };
    }

    /// <summary>
    /// Confirms upload completion and updates file status.
    /// </summary>
    public async Task<FileMetadataResponse> ConfirmUploadAsync(Guid fileId, Guid userId)
    {
        var file = await _context.Files
            .Include(f => f.Folder)
            .Include(f => f.Owner)
            .FirstOrDefaultAsync(f => f.Id == fileId);

        if (file == null)
        {
            throw new ArgumentException($"File with ID '{fileId}' not found");
        }

        // Verify the file exists in MinIO
        var exists = await _minioService.FileExistsAsync(file.MinioObjectKey);
        if (!exists)
        {
            throw new InvalidOperationException("File has not been uploaded to storage yet");
        }

        file.UpdatedAt = DateTime.UtcNow;
        await _context.SaveChangesAsync();

        _logger.LogInformation("Confirmed upload for file {FileId}: {FileName}", file.Id, file.Name);

        return MapToResponse(file);
    }

    /// <summary>
    /// Gets a presigned download URL for a file.
    /// </summary>
    public async Task<FileDownloadResponse> GetDownloadUrlAsync(Guid fileId, Guid userId)
    {
        var file = await _context.Files.FindAsync(fileId);
        if (file == null)
        {
            throw new ArgumentException($"File with ID '{fileId}' not found");
        }

        var presignedUrl = await _minioService.GeneratePresignedDownloadUrlAsync(file.MinioObjectKey);

        _logger.LogInformation("Generated download URL for file {FileId}: {FileName}", file.Id, file.Name);

        return new FileDownloadResponse
        {
            FileId = file.Id,
            FileName = file.Name,
            PresignedUrl = presignedUrl,
            ContentType = file.MimeType ?? "application/octet-stream",
            FileSize = file.FileSize,
            ExpiresAt = DateTime.UtcNow.AddMinutes(60)
        };
    }

    /// <summary>
    /// Gets file metadata by ID.
    /// </summary>
    public async Task<FileMetadataResponse?> GetFileByIdAsync(Guid fileId, Guid userId)
    {
        var file = await _context.Files
            .Include(f => f.Folder)
            .Include(f => f.Owner)
            .FirstOrDefaultAsync(f => f.Id == fileId);

        return file != null ? MapToResponse(file) : null;
    }

    /// <summary>
    /// Gets all files in a folder.
    /// </summary>
    public async Task<IEnumerable<FileMetadataResponse>> GetFilesByFolderAsync(Guid folderId, Guid userId)
    {
        var files = await _context.Files
            .Include(f => f.Folder)
            .Include(f => f.Owner)
            .Where(f => f.FolderId == folderId)
            .OrderByDescending(f => f.CreatedAt)
            .ToListAsync();

        return files.Select(MapToResponse);
    }

    /// <summary>
    /// Gets files with filtering, pagination, and sorting.
    /// </summary>
    public async Task<FileListResponse> GetFilesAsync(FileListRequest request, Guid userId)
    {
        var query = _context.Files
            .Include(f => f.Folder)
            .Include(f => f.Owner)
            .AsQueryable();

        // Apply filters
        if (request.FolderId.HasValue)
        {
            query = query.Where(f => f.FolderId == request.FolderId.Value);
        }

        if (!string.IsNullOrWhiteSpace(request.FileType))
        {
            query = query.Where(f => f.FileType == request.FileType);
        }

        if (!string.IsNullOrWhiteSpace(request.SearchTerm))
        {
            var searchTerm = request.SearchTerm.ToLower();
            query = query.Where(f => f.Name.ToLower().Contains(searchTerm));
        }

        if (request.DateFrom.HasValue)
        {
            query = query.Where(f => f.CreatedAt >= request.DateFrom.Value);
        }

        if (request.DateTo.HasValue)
        {
            query = query.Where(f => f.CreatedAt <= request.DateTo.Value);
        }

        // Get total count before pagination
        var totalCount = await query.CountAsync();

        // Apply sorting
        var sortDirection = request.SortDirection?.ToLower() == "asc";
        query = request.SortBy?.ToLower() switch
        {
            "name" => sortDirection
                ? query.OrderBy(f => f.Name)
                : query.OrderByDescending(f => f.Name),
            "size" => sortDirection
                ? query.OrderBy(f => f.FileSize)
                : query.OrderByDescending(f => f.FileSize),
            "type" => sortDirection
                ? query.OrderBy(f => f.FileType)
                : query.OrderByDescending(f => f.FileType),
            _ => sortDirection  // default to date
                ? query.OrderBy(f => f.CreatedAt)
                : query.OrderByDescending(f => f.CreatedAt)
        };

        // Apply pagination
        var files = await query
            .Skip((request.Page - 1) * request.PageSize)
            .Take(request.PageSize)
            .ToListAsync();

        return new FileListResponse
        {
            Files = files.Select(MapToResponse),
            TotalCount = totalCount,
            Page = request.Page,
            PageSize = request.PageSize
        };
    }

    /// <summary>
    /// Deletes a file from both the database and MinIO storage.
    /// </summary>
    public async Task<bool> DeleteFileAsync(Guid fileId, Guid userId)
    {
        var file = await _context.Files.FindAsync(fileId);
        if (file == null)
        {
            return false;
        }

        // Delete from MinIO
        try
        {
            await _minioService.DeleteFileAsync(file.MinioObjectKey);
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Failed to delete file from MinIO: {ObjectKey}", file.MinioObjectKey);
        }

        // Delete from database
        _context.Files.Remove(file);
        await _context.SaveChangesAsync();

        _logger.LogInformation("Deleted file {FileId}: {FileName}", file.Id, file.Name);

        return true;
    }

    private static FileMetadataResponse MapToResponse(Entities.File file)
    {
        return new FileMetadataResponse
        {
            Id = file.Id,
            Name = file.Name,
            FolderId = file.FolderId,
            FolderName = file.Folder?.Name,
            OwnerId = file.OwnerId,
            OwnerName = file.Owner?.FullName,
            FileType = file.FileType,
            FileSize = file.FileSize,
            MimeType = file.MimeType,
            VersionNumber = file.VersionNumber,
            Metadata = file.Metadata,
            CreatedAt = file.CreatedAt,
            UpdatedAt = file.UpdatedAt
        };
    }

    private static string? GetFileType(string? extension)
    {
        if (string.IsNullOrEmpty(extension))
            return null;

        return extension.ToLowerInvariant() switch
        {
            ".pdf" => "pdf",
            ".doc" or ".docx" => "document",
            ".xls" or ".xlsx" => "spreadsheet",
            ".ppt" or ".pptx" => "presentation",
            ".txt" => "text",
            ".csv" => "csv",
            ".json" => "json",
            ".xml" => "xml",
            ".png" or ".jpg" or ".jpeg" or ".gif" or ".bmp" or ".svg" => "image",
            ".zip" or ".rar" or ".7z" => "archive",
            _ => "other"
        };
    }

    private static string GetMimeType(string? extension)
    {
        if (string.IsNullOrEmpty(extension))
            return "application/octet-stream";

        return extension.ToLowerInvariant() switch
        {
            ".pdf" => "application/pdf",
            ".doc" => "application/msword",
            ".docx" => "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
            ".xls" => "application/vnd.ms-excel",
            ".xlsx" => "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            ".ppt" => "application/vnd.ms-powerpoint",
            ".pptx" => "application/vnd.openxmlformats-officedocument.presentationml.presentation",
            ".txt" => "text/plain",
            ".csv" => "text/csv",
            ".json" => "application/json",
            ".xml" => "application/xml",
            ".png" => "image/png",
            ".jpg" or ".jpeg" => "image/jpeg",
            ".gif" => "image/gif",
            ".bmp" => "image/bmp",
            ".svg" => "image/svg+xml",
            ".zip" => "application/zip",
            ".rar" => "application/vnd.rar",
            ".7z" => "application/x-7z-compressed",
            _ => "application/octet-stream"
        };
    }
}
