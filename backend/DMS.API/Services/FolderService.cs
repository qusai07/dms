using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using DMS.API.Data;
using DMS.API.DTOs;
using DMS.API.Entities;

namespace DMS.API.Services;

/// <summary>
/// Service for folder CRUD operations.
/// Handles folder creation, retrieval, update, deletion, and breadcrumb generation.
/// </summary>
public interface IFolderService
{
    Task<(FolderListResponse? result, string? error)> GetFoldersAsync(Guid? parentId, int page, int perPage);
    Task<(FolderResponse? result, string? error)> GetFolderByIdAsync(Guid id);
    Task<(FolderResponse? result, string? error)> CreateFolderAsync(CreateFolderRequest request, Guid ownerId);
    Task<(FolderResponse? result, string? error)> UpdateFolderAsync(Guid id, UpdateFolderRequest request);
    Task<(bool success, string? error)> DeleteFolderAsync(Guid id);
    Task<(BreadcrumbResponse? result, string? error)> GetBreadcrumbAsync(Guid id);
}

public class FolderService : IFolderService
{
    private readonly DmsDbContext _context;
    private readonly ILogger<FolderService> _logger;

    private static readonly JsonSerializerOptions JsonOptions = new()
    {
        PropertyNamingPolicy = JsonNamingPolicy.CamelCase,
        PropertyNameCaseInsensitive = true
    };

    public FolderService(DmsDbContext context, ILogger<FolderService> logger)
    {
        _context = context;
        _logger = logger;
    }

    /// <summary>
    /// Get list of folders with optional parent filter and pagination.
    /// </summary>
    public async Task<(FolderListResponse? result, string? error)> GetFoldersAsync(
        Guid? parentId, int page, int perPage)
    {
        try
        {
            // Build query
            var query = _context.Folders
                .Include(f => f.Owner)
                .AsQueryable();

            // Filter by parent_id (NULL for root folders)
            if (parentId.HasValue)
            {
                query = query.Where(f => f.ParentId == parentId.Value);
            }
            else
            {
                query = query.Where(f => f.ParentId == null);
            }

            // Get total count
            var total = await query.CountAsync();

            // Apply pagination and get results
            var folders = await query
                .OrderBy(f => f.Name)
                .Skip((page - 1) * perPage)
                .Take(perPage)
                .ToListAsync();

            // Map to DTOs
            var folderItems = folders.Select(f => new FolderListItem
            {
                Id = f.Id,
                Name = f.Name,
                ParentId = f.ParentId,
                Owner = f.Owner != null ? new OwnerInfo
                {
                    Id = f.Owner.Id,
                    FullName = f.Owner.FullName
                } : null,
                FolderCount = f.FolderCount,
                FileCount = f.FileCount,
                TotalSize = f.TotalSize,
                Color = f.Color,
                CreatedAt = f.CreatedAt,
                UpdatedAt = f.UpdatedAt
            }).ToList();

            return (new FolderListResponse
            {
                Folders = folderItems,
                Pagination = new PaginationInfo
                {
                    Page = page,
                    PerPage = perPage,
                    Total = total
                }
            }, null);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error getting folders");
            return (null, "Failed to retrieve folders");
        }
    }

    /// <summary>
    /// Get a single folder by ID with full details.
    /// </summary>
    public async Task<(FolderResponse? result, string? error)> GetFolderByIdAsync(Guid id)
    {
        try
        {
            var folder = await _context.Folders
                .Include(f => f.Owner)
                .FirstOrDefaultAsync(f => f.Id == id);

            if (folder == null)
            {
                return (null, "Folder not found");
            }

            return (MapToFolderResponse(folder), null);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error getting folder {FolderId}", id);
            return (null, "Failed to retrieve folder");
        }
    }

    /// <summary>
    /// Create a new folder.
    /// The database trigger (trg_folder_path) auto-generates the ltree path.
    /// The trigger (trg_subfolder_count_insert) updates parent's folder_count.
    /// </summary>
    public async Task<(FolderResponse? result, string? error)> CreateFolderAsync(
        CreateFolderRequest request, Guid ownerId)
    {
        try
        {
            // Validate parent exists if specified
            if (request.ParentId.HasValue)
            {
                var parentExists = await _context.Folders
                    .AnyAsync(f => f.Id == request.ParentId.Value);

                if (!parentExists)
                {
                    return (null, "Parent folder not found");
                }
            }

            // Create folder entity
            var folder = new Folder
            {
                Id = Guid.NewGuid(),
                Name = request.Name.Trim(),
                ParentId = request.ParentId,
                OwnerId = ownerId,
                Color = request.Color ?? "#0078D4",
                Metadata = request.Metadata != null
                    ? JsonSerializer.Serialize(request.Metadata, JsonOptions)
                    : "{}",
                // Path is auto-generated by database trigger
                Path = "" // Will be set by trigger
            };

            _context.Folders.Add(folder);
            await _context.SaveChangesAsync();

            // Reload to get the trigger-generated path and updated counts
            await _context.Entry(folder).ReloadAsync();

            // Load owner for response
            await _context.Entry(folder).Reference(f => f.Owner).LoadAsync();

            _logger.LogInformation("Created folder {FolderId} with name {FolderName}",
                folder.Id, folder.Name);

            return (MapToFolderResponse(folder), null);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error creating folder");
            return (null, "Failed to create folder");
        }
    }

    /// <summary>
    /// Update an existing folder's name, color, or metadata.
    /// </summary>
    public async Task<(FolderResponse? result, string? error)> UpdateFolderAsync(
        Guid id, UpdateFolderRequest request)
    {
        try
        {
            var folder = await _context.Folders
                .Include(f => f.Owner)
                .FirstOrDefaultAsync(f => f.Id == id);

            if (folder == null)
            {
                return (null, "Folder not found");
            }

            // Update only provided fields
            if (!string.IsNullOrWhiteSpace(request.Name))
            {
                folder.Name = request.Name.Trim();
            }

            if (!string.IsNullOrWhiteSpace(request.Color))
            {
                folder.Color = request.Color;
            }

            if (request.Metadata != null)
            {
                folder.Metadata = JsonSerializer.Serialize(request.Metadata, JsonOptions);
            }

            // UpdatedAt is handled by database trigger
            await _context.SaveChangesAsync();

            _logger.LogInformation("Updated folder {FolderId}", id);

            return (MapToFolderResponse(folder), null);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error updating folder {FolderId}", id);
            return (null, "Failed to update folder");
        }
    }

    /// <summary>
    /// Delete a folder and all its children (cascade).
    /// The database trigger (trg_subfolder_count_delete) updates parent's folder_count.
    /// </summary>
    public async Task<(bool success, string? error)> DeleteFolderAsync(Guid id)
    {
        try
        {
            var folder = await _context.Folders.FindAsync(id);

            if (folder == null)
            {
                return (false, "Folder not found");
            }

            _context.Folders.Remove(folder);
            await _context.SaveChangesAsync();

            _logger.LogInformation("Deleted folder {FolderId}", id);

            return (true, null);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error deleting folder {FolderId}", id);
            return (false, "Failed to delete folder");
        }
    }

    /// <summary>
    /// Get breadcrumb path from root to the specified folder.
    /// Uses the ltree path to efficiently query ancestors.
    /// </summary>
    public async Task<(BreadcrumbResponse? result, string? error)> GetBreadcrumbAsync(Guid id)
    {
        try
        {
            var folder = await _context.Folders.FindAsync(id);

            if (folder == null)
            {
                return (null, "Folder not found");
            }

            // Parse the ltree path to get all ancestor IDs
            // Path format: "uuid1.uuid2.uuid3" (with underscores instead of hyphens)
            var pathSegments = folder.Path.Split('.');
            var ancestorIds = pathSegments
                .Select(segment => Guid.Parse(segment.Replace('_', '-')))
                .ToList();

            // Get all ancestors in one query
            var ancestors = await _context.Folders
                .Where(f => ancestorIds.Contains(f.Id))
                .ToListAsync();

            // Order by path level (ancestors first)
            var breadcrumbItems = ancestorIds
                .Select((id, index) =>
                {
                    var ancestorFolder = ancestors.FirstOrDefault(f => f.Id == id);
                    return new BreadcrumbItem
                    {
                        Id = id,
                        Name = ancestorFolder?.Name ?? "Unknown",
                        Level = index + 1
                    };
                })
                .ToList();

            return (new BreadcrumbResponse { Path = breadcrumbItems }, null);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error getting breadcrumb for folder {FolderId}", id);
            return (null, "Failed to retrieve breadcrumb");
        }
    }

    /// <summary>
    /// Maps a Folder entity to FolderResponse DTO.
    /// </summary>
    private FolderResponse MapToFolderResponse(Folder folder)
    {
        FolderMetadata? metadata = null;
        try
        {
            if (!string.IsNullOrEmpty(folder.Metadata) && folder.Metadata != "{}")
            {
                metadata = JsonSerializer.Deserialize<FolderMetadata>(folder.Metadata, JsonOptions);
            }
        }
        catch
        {
            // Ignore JSON parsing errors
        }

        return new FolderResponse
        {
            Id = folder.Id,
            Name = folder.Name,
            ParentId = folder.ParentId,
            Path = folder.Path,
            Owner = folder.Owner != null ? new OwnerInfo
            {
                Id = folder.Owner.Id,
                FullName = folder.Owner.FullName
            } : null,
            FolderCount = folder.FolderCount,
            FileCount = folder.FileCount,
            TotalSize = folder.TotalSize,
            Color = folder.Color,
            Metadata = metadata,
            CreatedAt = folder.CreatedAt,
            UpdatedAt = folder.UpdatedAt
        };
    }
}
