using System.ComponentModel.DataAnnotations;
using System.Text.Json.Serialization;

namespace DMS.API.DTOs;

// ============================================================================
// REQUEST DTOs
// ============================================================================

/// <summary>
/// Request DTO for creating a new folder.
/// </summary>
public class CreateFolderRequest
{
    /// <summary>
    /// Folder name (required, 1-255 characters).
    /// </summary>
    [Required(ErrorMessage = "Folder name is required")]
    [StringLength(255, MinimumLength = 1, ErrorMessage = "Name must be between 1 and 255 characters")]
    public string Name { get; set; } = string.Empty;

    /// <summary>
    /// Parent folder ID. NULL for root folders.
    /// </summary>
    public Guid? ParentId { get; set; }

    /// <summary>
    /// Folder color in hex format (optional, defaults to #0078D4).
    /// </summary>
    [RegularExpression(@"^#[0-9A-Fa-f]{6}$", ErrorMessage = "Color must be a valid hex color (e.g., #0078D4)")]
    public string? Color { get; set; }

    /// <summary>
    /// Optional metadata as JSON object.
    /// </summary>
    public FolderMetadata? Metadata { get; set; }
}

/// <summary>
/// Request DTO for updating an existing folder.
/// </summary>
public class UpdateFolderRequest
{
    /// <summary>
    /// New folder name (optional, 1-255 characters).
    /// </summary>
    [StringLength(255, MinimumLength = 1, ErrorMessage = "Name must be between 1 and 255 characters")]
    public string? Name { get; set; }

    /// <summary>
    /// New folder color in hex format (optional).
    /// </summary>
    [RegularExpression(@"^#[0-9A-Fa-f]{6}$", ErrorMessage = "Color must be a valid hex color (e.g., #0078D4)")]
    public string? Color { get; set; }

    /// <summary>
    /// Updated metadata (optional).
    /// </summary>
    public FolderMetadata? Metadata { get; set; }
}

/// <summary>
/// Folder metadata structure stored as JSONB.
/// </summary>
public class FolderMetadata
{
    public string? Description { get; set; }
    public List<string>? Tags { get; set; }
    public List<string>? Keywords { get; set; }
}

// ============================================================================
// RESPONSE DTOs
// ============================================================================

/// <summary>
/// Response DTO for a single folder.
/// </summary>
public class FolderResponse
{
    public Guid Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public Guid? ParentId { get; set; }
    public string Path { get; set; } = string.Empty;
    public OwnerInfo? Owner { get; set; }
    public int FolderCount { get; set; }
    public int FileCount { get; set; }
    public long TotalSize { get; set; }
    public string Color { get; set; } = "#0078D4";
    public FolderMetadata? Metadata { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }
}

/// <summary>
/// Simplified folder response for list operations.
/// </summary>
public class FolderListItem
{
    public Guid Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public Guid? ParentId { get; set; }
    public OwnerInfo? Owner { get; set; }
    public int FolderCount { get; set; }
    public int FileCount { get; set; }
    public long TotalSize { get; set; }
    public string Color { get; set; } = "#0078D4";
    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }
}

/// <summary>
/// Response DTO for folder list with pagination.
/// </summary>
public class FolderListResponse
{
    public List<FolderListItem> Folders { get; set; } = new();
    public PaginationInfo Pagination { get; set; } = new();
}

/// <summary>
/// Pagination information.
/// </summary>
public class PaginationInfo
{
    public int Page { get; set; } = 1;
    public int PerPage { get; set; } = 50;
    public int Total { get; set; }
    public int TotalPages => (int)Math.Ceiling((double)Total / PerPage);
}

/// <summary>
/// Breadcrumb item for folder path.
/// </summary>
public class BreadcrumbItem
{
    public Guid Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public int Level { get; set; }
}

/// <summary>
/// Response DTO for breadcrumb path.
/// </summary>
public class BreadcrumbResponse
{
    /// <summary>
    /// List of folders from root to current, in order.
    /// </summary>
    public List<BreadcrumbItem> Path { get; set; } = new();
}

/// <summary>
/// Owner information included in folder responses.
/// </summary>
public class OwnerInfo
{
    public Guid Id { get; set; }
    public string FullName { get; set; } = string.Empty;
}
