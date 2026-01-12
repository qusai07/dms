using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace DMS.API.Entities;

/// <summary>
/// Represents a share link for files or folders.
/// Maps to the 'share_links' table in PostgreSQL.
/// </summary>
[Table("share_links")]
public class ShareLink
{
    [Key]
    [Column("id")]
    public Guid Id { get; set; }

    /// <summary>
    /// Unique token for accessing the shared resource.
    /// </summary>
    [Required]
    [MaxLength(64)]
    [Column("token")]
    public string Token { get; set; } = string.Empty;

    /// <summary>
    /// Type of resource being shared: 'file' or 'folder'.
    /// </summary>
    [Required]
    [MaxLength(20)]
    [Column("resource_type")]
    public string ResourceType { get; set; } = "file";

    /// <summary>
    /// ID of the file or folder being shared.
    /// </summary>
    [Column("resource_id")]
    public Guid ResourceId { get; set; }

    /// <summary>
    /// User who created the share link.
    /// </summary>
    [Column("created_by")]
    public Guid CreatedBy { get; set; }

    /// <summary>
    /// Permission level granted: 'view', 'download', or 'edit'.
    /// </summary>
    [Required]
    [MaxLength(20)]
    [Column("permission")]
    public string Permission { get; set; } = "view";

    /// <summary>
    /// Optional password protection (hashed).
    /// </summary>
    [MaxLength(255)]
    [Column("password_hash")]
    public string? PasswordHash { get; set; }

    /// <summary>
    /// Expiration date/time (null = never expires).
    /// </summary>
    [Column("expires_at")]
    public DateTime? ExpiresAt { get; set; }

    /// <summary>
    /// Maximum number of accesses allowed (null = unlimited).
    /// </summary>
    [Column("max_access_count")]
    public int? MaxAccessCount { get; set; }

    /// <summary>
    /// Current number of times the link has been accessed.
    /// </summary>
    [Column("access_count")]
    public int AccessCount { get; set; } = 0;

    /// <summary>
    /// Whether the link is currently active.
    /// </summary>
    [Column("is_active")]
    public bool IsActive { get; set; } = true;

    /// <summary>
    /// Optional custom name for the share link.
    /// </summary>
    [MaxLength(255)]
    [Column("name")]
    public string? Name { get; set; }

    [Column("created_at")]
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    [Column("last_accessed_at")]
    public DateTime? LastAccessedAt { get; set; }

    // Navigation properties
    [ForeignKey("CreatedBy")]
    public virtual User? Creator { get; set; }
}

/// <summary>
/// Share link permission levels.
/// </summary>
public static class SharePermission
{
    public const string View = "view";
    public const string Download = "download";
    public const string Edit = "edit";
}

/// <summary>
/// Share link resource types.
/// </summary>
public static class ShareResourceType
{
    public const string File = "file";
    public const string Folder = "folder";
}
