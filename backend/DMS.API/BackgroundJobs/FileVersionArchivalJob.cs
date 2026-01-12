using DMS.API.Data;
using Microsoft.EntityFrameworkCore;

namespace DMS.API.BackgroundJobs;

/// <summary>
/// Configuration options for file version archival.
/// </summary>
public class ArchivalOptions
{
    public int ArchiveAfterMonths { get; set; } = 6;
    public int BatchSize { get; set; } = 100;
}

/// <summary>
/// Interface for file version archival job.
/// </summary>
public interface IFileVersionArchivalJob
{
    Task ArchiveOldVersionsAsync();
    Task<int> GetPendingArchivalCountAsync();
}

/// <summary>
/// Daily job to archive file versions older than the configured threshold.
/// Marks versions as archived in the database without deleting from storage.
/// </summary>
public class FileVersionArchivalJob : IFileVersionArchivalJob
{
    private readonly IServiceScopeFactory _scopeFactory;
    private readonly ArchivalOptions _options;
    private readonly ILogger<FileVersionArchivalJob> _logger;

    public FileVersionArchivalJob(
        IServiceScopeFactory scopeFactory,
        IConfiguration configuration,
        ILogger<FileVersionArchivalJob> logger)
    {
        _scopeFactory = scopeFactory;
        _logger = logger;
        _options = new ArchivalOptions();
        configuration.GetSection("Archival").Bind(_options);
    }

    /// <summary>
    /// Archives file versions that are older than the configured threshold.
    /// This job runs daily and processes versions in batches.
    /// </summary>
    public async Task ArchiveOldVersionsAsync()
    {
        _logger.LogInformation("Starting file version archival job");

        try
        {
            using var scope = _scopeFactory.CreateScope();
            var context = scope.ServiceProvider.GetRequiredService<DmsDbContext>();

            var archiveDate = DateTime.UtcNow.AddMonths(-_options.ArchiveAfterMonths);
            var totalArchived = 0;

            while (true)
            {
                // Get batch of files to archive
                // Archive non-current versions that are older than threshold
                var filesToArchive = await context.Files
                    .FromSqlRaw(@"
                        SELECT f.*
                        FROM files f
                        INNER JOIN file_versions fv ON f.id = fv.file_id
                        WHERE fv.created_at < {0}
                        AND fv.archived = false
                        AND fv.version_number < f.version_number
                        LIMIT {1}",
                        archiveDate,
                        _options.BatchSize)
                    .ToListAsync();

                if (filesToArchive.Count == 0)
                {
                    break;
                }

                // Mark versions as archived using raw SQL
                // This assumes file_versions table exists with archived column
                var fileIds = filesToArchive.Select(f => f.Id).ToList();

                await context.Database.ExecuteSqlRawAsync(@"
                    UPDATE file_versions
                    SET archived = true,
                        updated_at = NOW()
                    WHERE file_id = ANY({0})
                    AND created_at < {1}
                    AND archived = false
                    AND version_number < (
                        SELECT version_number
                        FROM files
                        WHERE files.id = file_versions.file_id
                    )",
                    fileIds.ToArray(),
                    archiveDate);

                totalArchived += filesToArchive.Count;
                _logger.LogInformation("Archived {Count} file versions in this batch", filesToArchive.Count);

                // Small delay between batches to reduce database load
                await Task.Delay(100);
            }

            _logger.LogInformation("File version archival job completed. Total archived: {Total}", totalArchived);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "File version archival job failed");
            throw;
        }
    }

    /// <summary>
    /// Gets the count of versions pending archival.
    /// </summary>
    public async Task<int> GetPendingArchivalCountAsync()
    {
        try
        {
            using var scope = _scopeFactory.CreateScope();
            var context = scope.ServiceProvider.GetRequiredService<DmsDbContext>();

            var archiveDate = DateTime.UtcNow.AddMonths(-_options.ArchiveAfterMonths);

            var count = await context.Database.ExecuteSqlRawAsync(@"
                SELECT COUNT(*)
                FROM file_versions fv
                INNER JOIN files f ON fv.file_id = f.id
                WHERE fv.created_at < {0}
                AND fv.archived = false
                AND fv.version_number < f.version_number",
                archiveDate);

            return count;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Failed to get pending archival count");
            throw;
        }
    }
}
