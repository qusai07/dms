using Microsoft.EntityFrameworkCore;
using DMS.API.Entities;

namespace DMS.API.Data;

/// <summary>
/// Entity Framework Core database context for DMS.
/// Connects to PostgreSQL and maps entities to tables.
/// </summary>
public class DmsDbContext : DbContext
{
    public DmsDbContext(DbContextOptions<DmsDbContext> options) : base(options)
    {
    }

    public DbSet<User> Users { get; set; } = null!;
    public DbSet<Folder> Folders { get; set; } = null!;
    public DbSet<Entities.File> Files { get; set; } = null!;
    public DbSet<ShareLink> ShareLinks { get; set; } = null!;

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        // User entity configuration
        modelBuilder.Entity<User>(entity =>
        {
            entity.ToTable("users");

            entity.HasIndex(e => e.Email).IsUnique();
            entity.HasIndex(e => e.Role);

            entity.Property(e => e.Role)
                .HasConversion(
                    v => v.ToLower(),
                    v => v.ToLower()
                );
        });

        // Folder entity configuration
        modelBuilder.Entity<Folder>(entity =>
        {
            entity.ToTable("folders");

            // Indexes
            entity.HasIndex(e => e.ParentId);
            entity.HasIndex(e => e.OwnerId);
            entity.HasIndex(e => e.Path).IsUnique();

            // Path is stored as ltree in PostgreSQL, mapped to string in C#
            // The database trigger handles ltree conversion
            entity.Property(e => e.Path)
                .HasColumnType("ltree");

            // Self-referencing relationship for folder hierarchy
            entity.HasOne(e => e.Parent)
                .WithMany(e => e.Children)
                .HasForeignKey(e => e.ParentId)
                .OnDelete(DeleteBehavior.Cascade);

            // Relationship with User (owner)
            entity.HasOne(e => e.Owner)
                .WithMany()
                .HasForeignKey(e => e.OwnerId)
                .OnDelete(DeleteBehavior.Restrict);

            // Default values handled by database
            entity.Property(e => e.FolderCount).HasDefaultValue(0);
            entity.Property(e => e.FileCount).HasDefaultValue(0);
            entity.Property(e => e.TotalSize).HasDefaultValue(0L);
            entity.Property(e => e.Color).HasDefaultValue("#0078D4");
            entity.Property(e => e.Metadata).HasDefaultValue("{}");
        });

        // File entity configuration
        modelBuilder.Entity<Entities.File>(entity =>
        {
            entity.ToTable("files");

            // Indexes
            entity.HasIndex(e => e.FolderId);
            entity.HasIndex(e => e.OwnerId);
            entity.HasIndex(e => e.FileType);

            // FolderPath is stored as ltree in PostgreSQL
            entity.Property(e => e.FolderPath)
                .HasColumnType("ltree");

            // Relationship with Folder
            entity.HasOne(e => e.Folder)
                .WithMany()
                .HasForeignKey(e => e.FolderId)
                .OnDelete(DeleteBehavior.Cascade);

            // Relationship with User (owner)
            entity.HasOne(e => e.Owner)
                .WithMany()
                .HasForeignKey(e => e.OwnerId)
                .OnDelete(DeleteBehavior.Restrict);

            // Default values
            entity.Property(e => e.VersionNumber).HasDefaultValue(1);
            entity.Property(e => e.Metadata).HasDefaultValue("{}");
        });

        // ShareLink entity configuration
        modelBuilder.Entity<ShareLink>(entity =>
        {
            entity.ToTable("share_links");

            // Indexes
            entity.HasIndex(e => e.Token).IsUnique();
            entity.HasIndex(e => new { e.ResourceType, e.ResourceId });
            entity.HasIndex(e => e.CreatedBy);
            entity.HasIndex(e => e.ExpiresAt);

            // Relationship with User (creator)
            entity.HasOne(e => e.Creator)
                .WithMany()
                .HasForeignKey(e => e.CreatedBy)
                .OnDelete(DeleteBehavior.Cascade);

            // Default values
            entity.Property(e => e.Permission).HasDefaultValue("view");
            entity.Property(e => e.AccessCount).HasDefaultValue(0);
            entity.Property(e => e.IsActive).HasDefaultValue(true);
        });
    }
}
