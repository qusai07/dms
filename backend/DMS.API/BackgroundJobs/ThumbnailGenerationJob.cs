using DMS.API.Data;
using DMS.API.Services;
using Microsoft.EntityFrameworkCore;
using SixLabors.ImageSharp;
using SixLabors.ImageSharp.Processing;
using SixLabors.ImageSharp.Formats.Jpeg;

namespace DMS.API.BackgroundJobs;

/// <summary>
/// Configuration options for thumbnail generation.
/// </summary>
public class ThumbnailOptions
{
    public int MaxWidth { get; set; } = 200;
    public int MaxHeight { get; set; } = 200;
    public int JpegQuality { get; set; } = 80;
    public string ThumbnailBucket { get; set; } = "dms-thumbnails";
}

/// <summary>
/// Interface for thumbnail generation job.
/// </summary>
public interface IThumbnailGenerationJob
{
    Task GenerateThumbnailAsync(Guid fileId);
    Task GeneratePendingThumbnailsAsync();
}

/// <summary>
/// Background job for generating file thumbnails.
/// Supports images (via ImageSharp) and PDFs.
/// </summary>
public class ThumbnailGenerationJob : IThumbnailGenerationJob
{
    private readonly IServiceScopeFactory _scopeFactory;
    private readonly IMinioService _minioService;
    private readonly ThumbnailOptions _options;
    private readonly ILogger<ThumbnailGenerationJob> _logger;

    private static readonly HashSet<string> SupportedImageTypes = new(StringComparer.OrdinalIgnoreCase)
    {
        "image/jpeg", "image/jpg", "image/png", "image/gif", "image/bmp", "image/webp"
    };

    private static readonly HashSet<string> SupportedPdfTypes = new(StringComparer.OrdinalIgnoreCase)
    {
        "application/pdf"
    };

    public ThumbnailGenerationJob(
        IServiceScopeFactory scopeFactory,
        IMinioService minioService,
        IConfiguration configuration,
        ILogger<ThumbnailGenerationJob> logger)
    {
        _scopeFactory = scopeFactory;
        _minioService = minioService;
        _logger = logger;
        _options = new ThumbnailOptions();
        configuration.GetSection("Thumbnails").Bind(_options);
    }

    /// <summary>
    /// Generates a thumbnail for a specific file.
    /// Called after file upload is confirmed.
    /// </summary>
    public async Task GenerateThumbnailAsync(Guid fileId)
    {
        _logger.LogInformation("Starting thumbnail generation for file: {FileId}", fileId);

        try
        {
            using var scope = _scopeFactory.CreateScope();
            var context = scope.ServiceProvider.GetRequiredService<DmsDbContext>();

            var file = await context.Files.FindAsync(fileId);
            if (file == null)
            {
                _logger.LogWarning("File not found for thumbnail generation: {FileId}", fileId);
                return;
            }

            if (!string.IsNullOrEmpty(file.ThumbnailKey))
            {
                _logger.LogInformation("Thumbnail already exists for file: {FileId}", fileId);
                return;
            }

            if (string.IsNullOrEmpty(file.MimeType))
            {
                _logger.LogWarning("File has no mime type, skipping thumbnail: {FileId}", fileId);
                return;
            }

            byte[]? thumbnailData = null;

            if (SupportedImageTypes.Contains(file.MimeType))
            {
                thumbnailData = await GenerateImageThumbnailAsync(file.MinioObjectKey);
            }
            else if (SupportedPdfTypes.Contains(file.MimeType))
            {
                thumbnailData = await GeneratePdfThumbnailAsync(file.MinioObjectKey);
            }
            else
            {
                _logger.LogInformation("Unsupported file type for thumbnail: {MimeType}", file.MimeType);
                return;
            }

            if (thumbnailData != null && thumbnailData.Length > 0)
            {
                var thumbnailKey = $"thumbnails/{fileId}.jpg";

                using var thumbnailStream = new MemoryStream(thumbnailData);
                await _minioService.UploadFileAsync(
                    thumbnailKey,
                    thumbnailStream,
                    thumbnailData.Length,
                    "image/jpeg");

                file.ThumbnailKey = thumbnailKey;
                file.UpdatedAt = DateTime.UtcNow;
                await context.SaveChangesAsync();

                _logger.LogInformation("Thumbnail generated successfully for file: {FileId}", fileId);
            }
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Failed to generate thumbnail for file: {FileId}", fileId);
            throw;
        }
    }

    /// <summary>
    /// Generates thumbnails for all files that don't have one yet.
    /// </summary>
    public async Task GeneratePendingThumbnailsAsync()
    {
        _logger.LogInformation("Starting batch thumbnail generation for pending files");

        try
        {
            using var scope = _scopeFactory.CreateScope();
            var context = scope.ServiceProvider.GetRequiredService<DmsDbContext>();

            var supportedTypes = SupportedImageTypes.Union(SupportedPdfTypes).ToList();

            var pendingFiles = await context.Files
                .Where(f => f.ThumbnailKey == null && f.MimeType != null && supportedTypes.Contains(f.MimeType))
                .Select(f => f.Id)
                .Take(100)
                .ToListAsync();

            _logger.LogInformation("Found {Count} files pending thumbnail generation", pendingFiles.Count);

            foreach (var fileId in pendingFiles)
            {
                try
                {
                    await GenerateThumbnailAsync(fileId);
                }
                catch (Exception ex)
                {
                    _logger.LogError(ex, "Failed to generate thumbnail for file: {FileId}", fileId);
                }
            }
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Failed to process pending thumbnails");
            throw;
        }
    }

    private async Task<byte[]?> GenerateImageThumbnailAsync(string objectKey)
    {
        try
        {
            using var sourceStream = await _minioService.DownloadFileAsync(objectKey);
            using var image = await Image.LoadAsync(sourceStream);

            image.Mutate(x => x.Resize(new ResizeOptions
            {
                Size = new Size(_options.MaxWidth, _options.MaxHeight),
                Mode = ResizeMode.Max
            }));

            using var outputStream = new MemoryStream();
            await image.SaveAsJpegAsync(outputStream, new JpegEncoder
            {
                Quality = _options.JpegQuality
            });

            return outputStream.ToArray();
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Failed to generate image thumbnail for: {ObjectKey}", objectKey);
            return null;
        }
    }

    private async Task<byte[]?> GeneratePdfThumbnailAsync(string objectKey)
    {
        // PDF thumbnail generation would require a PDF library like PDFium or similar
        // For now, return null - can be implemented with additional dependencies
        _logger.LogInformation("PDF thumbnail generation not implemented for: {ObjectKey}", objectKey);
        await Task.CompletedTask;
        return null;
    }
}
