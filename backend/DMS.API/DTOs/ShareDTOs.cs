using System.ComponentModel.DataAnnotations;

namespace DMS.API.DTOs;

/// <summary>
/// Request to create a new share link.
/// </summary>
public class CreateShareLinkRequest
{
    /// <summary>
    /// Type of resource: 'file' or 'folder'.
    /// </summary>
    [Required]
    public string ResourceType { get; set; } = "file";

    /// <summary>
    /// ID of the file or folder to share.
    /// </summary>
    [Required]
    public Guid ResourceId { get; set; }

    /// <summary>
    /// Permission level: 'view', 'download', or 'edit'.
    /// </summary>
    public string Permission { get; set; } = "view";

    /// <summary>
    /// Optional password protection.
    /// </summary>
    public string? Password { get; set; }

    /// <summary>
    /// Expiration date/time (null = never expires).
    /// </summary>
    public DateTime? ExpiresAt { get; set; }

    /// <summary>
    /// Maximum number of accesses (null = unlimited).
    /// </summary>
    public int? MaxAccessCount { get; set; }

    /// <summary>
    /// Optional custom name for the link.
    /// </summary>
    public string? Name { get; set; }
}

/// <summary>
/// Response containing share link details.
/// </summary>
public class ShareLinkResponse
{
    public Guid Id { get; set; }
    public string Token { get; set; } = string.Empty;
    public string ResourceType { get; set; } = string.Empty;
    public Guid ResourceId { get; set; }
    public string ResourceName { get; set; } = string.Empty;
    public string Permission { get; set; } = string.Empty;
    public bool HasPassword { get; set; }
    public DateTime? ExpiresAt { get; set; }
    public int? MaxAccessCount { get; set; }
    public int AccessCount { get; set; }
    public bool IsActive { get; set; }
    public string? Name { get; set; }
    public string ShareUrl { get; set; } = string.Empty;
    public DateTime CreatedAt { get; set; }
    public DateTime? LastAccessedAt { get; set; }
    public UserInfo? CreatedBy { get; set; }
}

/// <summary>
/// Request to access a shared resource.
/// </summary>
public class AccessShareRequest
{
    /// <summary>
    /// Password if the share link is protected.
    /// </summary>
    public string? Password { get; set; }
}

/// <summary>
/// Response when accessing a shared resource.
/// </summary>
public class SharedResourceResponse
{
    public string ResourceType { get; set; } = string.Empty;
    public string Permission { get; set; } = string.Empty;

    /// <summary>
    /// File details (if resource is a file).
    /// </summary>
    public SharedFileInfo? File { get; set; }

    /// <summary>
    /// Folder details (if resource is a folder).
    /// </summary>
    public SharedFolderInfo? Folder { get; set; }

    /// <summary>
    /// Download URL (for files with download permission).
    /// </summary>
    public string? DownloadUrl { get; set; }

    /// <summary>
    /// Preview URL (for files).
    /// </summary>
    public string? PreviewUrl { get; set; }
}

/// <summary>
/// Shared file information.
/// </summary>
public class SharedFileInfo
{
    public Guid Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public string? FileType { get; set; }
    public long FileSize { get; set; }
    public string? MimeType { get; set; }
    public DateTime CreatedAt { get; set; }
}

/// <summary>
/// Shared folder information.
/// </summary>
public class SharedFolderInfo
{
    public Guid Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public int FolderCount { get; set; }
    public int FileCount { get; set; }
    public long TotalSize { get; set; }
    public List<SharedFileInfo> Files { get; set; } = new();
    public List<SharedFolderInfo> SubFolders { get; set; } = new();
}

/// <summary>
/// Request to update a share link.
/// </summary>
public class UpdateShareLinkRequest
{
    public string? Permission { get; set; }
    public string? Password { get; set; }
    public bool? RemovePassword { get; set; }
    public DateTime? ExpiresAt { get; set; }
    public int? MaxAccessCount { get; set; }
    public bool? IsActive { get; set; }
    public string? Name { get; set; }
}

/// <summary>
/// List of share links for a resource.
/// </summary>
public class ShareLinksListResponse
{
    public List<ShareLinkResponse> ShareLinks { get; set; } = new();
    public int TotalCount { get; set; }
}
