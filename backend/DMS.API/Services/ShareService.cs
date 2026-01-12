using System.Security.Cryptography;
using Microsoft.EntityFrameworkCore;
using DMS.API.Data;
using DMS.API.DTOs;
using DMS.API.Entities;
using BCrypt.Net;

namespace DMS.API.Services;

/// <summary>
/// Interface for share link operations.
/// </summary>
public interface IShareService
{
    Task<ShareLinkResponse> CreateShareLinkAsync(CreateShareLinkRequest request, Guid userId, string baseUrl);
    Task<ShareLinkResponse?> GetShareLinkAsync(Guid id, Guid userId);
    Task<ShareLinksListResponse> GetShareLinksForResourceAsync(string resourceType, Guid resourceId, Guid userId);
    Task<ShareLinksListResponse> GetMyShareLinksAsync(Guid userId);
    Task<ShareLinkResponse?> UpdateShareLinkAsync(Guid id, UpdateShareLinkRequest request, Guid userId, string baseUrl);
    Task<bool> DeleteShareLinkAsync(Guid id, Guid userId);
    Task<SharedResourceResponse?> AccessSharedResourceAsync(string token, string? password);
    Task<bool> ValidateShareTokenAsync(string token);
}

/// <summary>
/// Service for managing share links.
/// </summary>
public class ShareService : IShareService
{
    private readonly DmsDbContext _context;
    private readonly IMinioService _minioService;
    private readonly ILogger<ShareService> _logger;

    public ShareService(
        DmsDbContext context,
        IMinioService minioService,
        ILogger<ShareService> logger)
    {
        _context = context;
        _minioService = minioService;
        _logger = logger;
    }

    /// <summary>
    /// Generates a secure random token for share links.
    /// </summary>
    private static string GenerateToken()
    {
        var bytes = new byte[32];
        using var rng = RandomNumberGenerator.Create();
        rng.GetBytes(bytes);
        return Convert.ToBase64String(bytes)
            .Replace("+", "-")
            .Replace("/", "_")
            .Replace("=", "");
    }

    /// <summary>
    /// Creates a new share link for a file or folder.
    /// </summary>
    public async Task<ShareLinkResponse> CreateShareLinkAsync(CreateShareLinkRequest request, Guid userId, string baseUrl)
    {
        // Validate resource exists and user has access
        string resourceName;
        if (request.ResourceType == ShareResourceType.File)
        {
            var file = await _context.Files.FindAsync(request.ResourceId);
            if (file == null)
                throw new ArgumentException("File not found");
            resourceName = file.Name;
        }
        else if (request.ResourceType == ShareResourceType.Folder)
        {
            var folder = await _context.Folders.FindAsync(request.ResourceId);
            if (folder == null)
                throw new ArgumentException("Folder not found");
            resourceName = folder.Name;
        }
        else
        {
            throw new ArgumentException("Invalid resource type. Must be 'file' or 'folder'.");
        }

        // Validate permission
        if (!new[] { SharePermission.View, SharePermission.Download, SharePermission.Edit }.Contains(request.Permission))
        {
            request.Permission = SharePermission.View;
        }

        var shareLink = new ShareLink
        {
            Id = Guid.NewGuid(),
            Token = GenerateToken(),
            ResourceType = request.ResourceType,
            ResourceId = request.ResourceId,
            CreatedBy = userId,
            Permission = request.Permission,
            ExpiresAt = request.ExpiresAt,
            MaxAccessCount = request.MaxAccessCount,
            Name = request.Name,
            CreatedAt = DateTime.UtcNow,
            IsActive = true
        };

        // Hash password if provided
        if (!string.IsNullOrEmpty(request.Password))
        {
            shareLink.PasswordHash = BCrypt.Net.BCrypt.HashPassword(request.Password);
        }

        _context.ShareLinks.Add(shareLink);
        await _context.SaveChangesAsync();

        _logger.LogInformation("Share link created for {ResourceType} {ResourceId} by user {UserId}",
            request.ResourceType, request.ResourceId, userId);

        return MapToResponse(shareLink, resourceName, baseUrl);
    }

    /// <summary>
    /// Gets a share link by ID.
    /// </summary>
    public async Task<ShareLinkResponse?> GetShareLinkAsync(Guid id, Guid userId)
    {
        var shareLink = await _context.ShareLinks
            .Include(s => s.Creator)
            .FirstOrDefaultAsync(s => s.Id == id && s.CreatedBy == userId);

        if (shareLink == null)
            return null;

        var resourceName = await GetResourceNameAsync(shareLink.ResourceType, shareLink.ResourceId);
        return MapToResponse(shareLink, resourceName, "");
    }

    /// <summary>
    /// Gets all share links for a specific resource.
    /// </summary>
    public async Task<ShareLinksListResponse> GetShareLinksForResourceAsync(string resourceType, Guid resourceId, Guid userId)
    {
        var shareLinks = await _context.ShareLinks
            .Include(s => s.Creator)
            .Where(s => s.ResourceType == resourceType && s.ResourceId == resourceId && s.CreatedBy == userId)
            .OrderByDescending(s => s.CreatedAt)
            .ToListAsync();

        var resourceName = await GetResourceNameAsync(resourceType, resourceId);

        return new ShareLinksListResponse
        {
            ShareLinks = shareLinks.Select(s => MapToResponse(s, resourceName, "")).ToList(),
            TotalCount = shareLinks.Count
        };
    }

    /// <summary>
    /// Gets all share links created by a user.
    /// </summary>
    public async Task<ShareLinksListResponse> GetMyShareLinksAsync(Guid userId)
    {
        var shareLinks = await _context.ShareLinks
            .Include(s => s.Creator)
            .Where(s => s.CreatedBy == userId)
            .OrderByDescending(s => s.CreatedAt)
            .ToListAsync();

        var responses = new List<ShareLinkResponse>();
        foreach (var link in shareLinks)
        {
            var resourceName = await GetResourceNameAsync(link.ResourceType, link.ResourceId);
            responses.Add(MapToResponse(link, resourceName, ""));
        }

        return new ShareLinksListResponse
        {
            ShareLinks = responses,
            TotalCount = responses.Count
        };
    }

    /// <summary>
    /// Updates a share link.
    /// </summary>
    public async Task<ShareLinkResponse?> UpdateShareLinkAsync(Guid id, UpdateShareLinkRequest request, Guid userId, string baseUrl)
    {
        var shareLink = await _context.ShareLinks
            .FirstOrDefaultAsync(s => s.Id == id && s.CreatedBy == userId);

        if (shareLink == null)
            return null;

        if (request.Permission != null)
            shareLink.Permission = request.Permission;

        if (request.ExpiresAt.HasValue)
            shareLink.ExpiresAt = request.ExpiresAt;

        if (request.MaxAccessCount.HasValue)
            shareLink.MaxAccessCount = request.MaxAccessCount;

        if (request.IsActive.HasValue)
            shareLink.IsActive = request.IsActive.Value;

        if (request.Name != null)
            shareLink.Name = request.Name;

        if (request.RemovePassword == true)
        {
            shareLink.PasswordHash = null;
        }
        else if (!string.IsNullOrEmpty(request.Password))
        {
            shareLink.PasswordHash = BCrypt.Net.BCrypt.HashPassword(request.Password);
        }

        await _context.SaveChangesAsync();

        var resourceName = await GetResourceNameAsync(shareLink.ResourceType, shareLink.ResourceId);
        return MapToResponse(shareLink, resourceName, baseUrl);
    }

    /// <summary>
    /// Deletes a share link.
    /// </summary>
    public async Task<bool> DeleteShareLinkAsync(Guid id, Guid userId)
    {
        var shareLink = await _context.ShareLinks
            .FirstOrDefaultAsync(s => s.Id == id && s.CreatedBy == userId);

        if (shareLink == null)
            return false;

        _context.ShareLinks.Remove(shareLink);
        await _context.SaveChangesAsync();

        _logger.LogInformation("Share link {Id} deleted by user {UserId}", id, userId);
        return true;
    }

    /// <summary>
    /// Validates a share token exists and is valid.
    /// </summary>
    public async Task<bool> ValidateShareTokenAsync(string token)
    {
        var shareLink = await _context.ShareLinks
            .FirstOrDefaultAsync(s => s.Token == token && s.IsActive);

        if (shareLink == null)
            return false;

        // Check expiration
        if (shareLink.ExpiresAt.HasValue && shareLink.ExpiresAt < DateTime.UtcNow)
            return false;

        // Check access count
        if (shareLink.MaxAccessCount.HasValue && shareLink.AccessCount >= shareLink.MaxAccessCount)
            return false;

        return true;
    }

    /// <summary>
    /// Accesses a shared resource via token.
    /// </summary>
    public async Task<SharedResourceResponse?> AccessSharedResourceAsync(string token, string? password)
    {
        var shareLink = await _context.ShareLinks
            .FirstOrDefaultAsync(s => s.Token == token);

        if (shareLink == null)
            return null;

        // Check if active
        if (!shareLink.IsActive)
            throw new UnauthorizedAccessException("This share link has been deactivated.");

        // Check expiration
        if (shareLink.ExpiresAt.HasValue && shareLink.ExpiresAt < DateTime.UtcNow)
            throw new UnauthorizedAccessException("This share link has expired.");

        // Check access count
        if (shareLink.MaxAccessCount.HasValue && shareLink.AccessCount >= shareLink.MaxAccessCount)
            throw new UnauthorizedAccessException("This share link has reached its maximum access limit.");

        // Check password
        if (!string.IsNullOrEmpty(shareLink.PasswordHash))
        {
            if (string.IsNullOrEmpty(password))
                throw new UnauthorizedAccessException("Password required.");

            if (!BCrypt.Net.BCrypt.Verify(password, shareLink.PasswordHash))
                throw new UnauthorizedAccessException("Invalid password.");
        }

        // Update access stats
        shareLink.AccessCount++;
        shareLink.LastAccessedAt = DateTime.UtcNow;
        await _context.SaveChangesAsync();

        // Build response based on resource type
        var response = new SharedResourceResponse
        {
            ResourceType = shareLink.ResourceType,
            Permission = shareLink.Permission
        };

        if (shareLink.ResourceType == ShareResourceType.File)
        {
            var file = await _context.Files.FindAsync(shareLink.ResourceId);
            if (file == null)
                throw new InvalidOperationException("Shared file no longer exists.");

            response.File = new SharedFileInfo
            {
                Id = file.Id,
                Name = file.Name,
                FileType = file.FileType,
                FileSize = file.FileSize,
                MimeType = file.MimeType,
                CreatedAt = file.CreatedAt
            };

            // Generate URLs based on permission
            if (shareLink.Permission == SharePermission.Download || shareLink.Permission == SharePermission.Edit)
            {
                response.DownloadUrl = await _minioService.GeneratePresignedDownloadUrlAsync(file.MinioObjectKey);
            }

            // Always provide preview URL for view permission
            response.PreviewUrl = await _minioService.GeneratePresignedDownloadUrlAsync(file.MinioObjectKey);
        }
        else if (shareLink.ResourceType == ShareResourceType.Folder)
        {
            var folder = await _context.Folders.FindAsync(shareLink.ResourceId);
            if (folder == null)
                throw new InvalidOperationException("Shared folder no longer exists.");

            // Get folder contents
            var files = await _context.Files
                .Where(f => f.FolderId == folder.Id)
                .ToListAsync();

            var subfolders = await _context.Folders
                .Where(f => f.ParentId == folder.Id)
                .ToListAsync();

            response.Folder = new SharedFolderInfo
            {
                Id = folder.Id,
                Name = folder.Name,
                FolderCount = folder.FolderCount,
                FileCount = folder.FileCount,
                TotalSize = folder.TotalSize,
                Files = files.Select(f => new SharedFileInfo
                {
                    Id = f.Id,
                    Name = f.Name,
                    FileType = f.FileType,
                    FileSize = f.FileSize,
                    MimeType = f.MimeType,
                    CreatedAt = f.CreatedAt
                }).ToList(),
                SubFolders = subfolders.Select(sf => new SharedFolderInfo
                {
                    Id = sf.Id,
                    Name = sf.Name,
                    FolderCount = sf.FolderCount,
                    FileCount = sf.FileCount,
                    TotalSize = sf.TotalSize
                }).ToList()
            };
        }

        _logger.LogInformation("Share link {Token} accessed. Total accesses: {Count}", token, shareLink.AccessCount);
        return response;
    }

    /// <summary>
    /// Gets the name of a resource.
    /// </summary>
    private async Task<string> GetResourceNameAsync(string resourceType, Guid resourceId)
    {
        if (resourceType == ShareResourceType.File)
        {
            var file = await _context.Files.FindAsync(resourceId);
            return file?.Name ?? "Unknown";
        }
        else if (resourceType == ShareResourceType.Folder)
        {
            var folder = await _context.Folders.FindAsync(resourceId);
            return folder?.Name ?? "Unknown";
        }
        return "Unknown";
    }

    /// <summary>
    /// Maps ShareLink entity to response DTO.
    /// </summary>
    private ShareLinkResponse MapToResponse(ShareLink shareLink, string resourceName, string baseUrl)
    {
        return new ShareLinkResponse
        {
            Id = shareLink.Id,
            Token = shareLink.Token,
            ResourceType = shareLink.ResourceType,
            ResourceId = shareLink.ResourceId,
            ResourceName = resourceName,
            Permission = shareLink.Permission,
            HasPassword = !string.IsNullOrEmpty(shareLink.PasswordHash),
            ExpiresAt = shareLink.ExpiresAt,
            MaxAccessCount = shareLink.MaxAccessCount,
            AccessCount = shareLink.AccessCount,
            IsActive = shareLink.IsActive,
            Name = shareLink.Name,
            ShareUrl = string.IsNullOrEmpty(baseUrl) ? "" : $"{baseUrl}/share/{shareLink.Token}",
            CreatedAt = shareLink.CreatedAt,
            LastAccessedAt = shareLink.LastAccessedAt,
            CreatedBy = shareLink.Creator != null ? new UserInfo
            {
                Id = shareLink.Creator.Id,
                FullName = shareLink.Creator.FullName
            } : null
        };
    }
}
