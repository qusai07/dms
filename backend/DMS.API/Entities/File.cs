using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace DMS.API.Entities;

/// <summary>
/// Represents a file in the document management system.
/// Maps to the 'files' table in PostgreSQL.
/// </summary>
[Table("files")]
public class File
{
    [Key]
    [Column("id")]
    public Guid Id { get; set; }

    [Required]
    [MaxLength(512)]
    [Column("name")]
    public string Name { get; set; } = string.Empty;

    [Column("folder_id")]
    public Guid FolderId { get; set; }

    [Column("folder_path")]
    public string FolderPath { get; set; } = string.Empty;

    [Column("owner_id")]
    public Guid OwnerId { get; set; }

    [Required]
    [Column("minio_object_key")]
    public string MinioObjectKey { get; set; } = string.Empty;

    [Column("version_number")]
    public int VersionNumber { get; set; } = 1;

    [MaxLength(50)]
    [Column("file_type")]
    public string? FileType { get; set; }

    [Column("file_size")]
    public long FileSize { get; set; }

    [MaxLength(255)]
    [Column("mime_type")]
    public string? MimeType { get; set; }

    [Column("thumbnail_key")]
    public string? ThumbnailKey { get; set; }

    [MaxLength(64)]
    [Column("content_hash")]
    public string? ContentHash { get; set; }

    [Column("metadata", TypeName = "jsonb")]
    public string Metadata { get; set; } = "{}";

    [Column("created_at")]
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    [Column("updated_at")]
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;

    // Navigation properties
    [ForeignKey("FolderId")]
    public virtual Folder? Folder { get; set; }

    [ForeignKey("OwnerId")]
    public virtual User? Owner { get; set; }
}
