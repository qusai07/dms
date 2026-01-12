using System.ComponentModel.DataAnnotations;

namespace DMS.API.DTOs;

/// <summary>
/// Request to initiate a file upload.
/// </summary>
public class FileUploadRequest
{
    [Required]
    [MaxLength(512)]
    public string FileName { get; set; } = string.Empty;

    [Required]
    public Guid FolderId { get; set; }

    [Required]
    [Range(1, long.MaxValue, ErrorMessage = "File size must be greater than 0")]
    public long FileSize { get; set; }

    [MaxLength(255)]
    public string? ContentType { get; set; }

    public string? Metadata { get; set; }
}

/// <summary>
/// Response containing presigned URL for upload.
/// </summary>
public class FileUploadResponse
{
    public Guid FileId { get; set; }
    public string PresignedUrl { get; set; } = string.Empty;
    public string ObjectKey { get; set; } = string.Empty;
    public DateTime ExpiresAt { get; set; }
}

/// <summary>
/// Request to confirm file upload completion.
/// </summary>
public class FileConfirmRequest
{
    [Required]
    public Guid FileId { get; set; }

    [MaxLength(64)]
    public string? ContentHash { get; set; }
}

/// <summary>
/// Response containing presigned URL for download.
/// </summary>
public class FileDownloadResponse
{
    public Guid FileId { get; set; }
    public string FileName { get; set; } = string.Empty;
    public string PresignedUrl { get; set; } = string.Empty;
    public string ContentType { get; set; } = string.Empty;
    public long FileSize { get; set; }
    public DateTime ExpiresAt { get; set; }
}

/// <summary>
/// File metadata response.
/// </summary>
public class FileMetadataResponse
{
    public Guid Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public Guid FolderId { get; set; }
    public string? FolderName { get; set; }
    public Guid OwnerId { get; set; }
    public string? OwnerName { get; set; }
    public string? FileType { get; set; }
    public long FileSize { get; set; }
    public string? MimeType { get; set; }
    public int VersionNumber { get; set; }
    public string Metadata { get; set; } = "{}";
    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }
}

/// <summary>
/// Request to list files with optional filters.
/// </summary>
public class FileListRequest
{
    public Guid? FolderId { get; set; }
    public string? FileType { get; set; }
    public string? SearchTerm { get; set; }
    public DateTime? DateFrom { get; set; }
    public DateTime? DateTo { get; set; }

    [Range(1, int.MaxValue, ErrorMessage = "Page must be greater than 0")]
    public int Page { get; set; } = 1;

    [Range(1, 100, ErrorMessage = "PageSize must be between 1 and 100")]
    public int PageSize { get; set; } = 20;

    /// <summary>
    /// Sort by field: name, date, size, type. Default is date.
    /// </summary>
    [MaxLength(20)]
    public string SortBy { get; set; } = "date";

    /// <summary>
    /// Sort direction: asc or desc. Default is desc.
    /// </summary>
    [MaxLength(4)]
    public string SortDirection { get; set; } = "desc";
}

/// <summary>
/// Paginated file list response.
/// </summary>
public class FileListResponse
{
    public IEnumerable<FileMetadataResponse> Files { get; set; } = Enumerable.Empty<FileMetadataResponse>();
    public int TotalCount { get; set; }
    public int Page { get; set; }
    public int PageSize { get; set; }
    public int TotalPages => (int)Math.Ceiling(TotalCount / (double)PageSize);
}
