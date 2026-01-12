using Minio;
using Minio.DataModel.Args;

namespace DMS.API.Services;

/// <summary>
/// Configuration options for MinIO storage.
/// </summary>
public class MinioOptions
{
    public string Endpoint { get; set; } = "localhost:9000";
    public string AccessKey { get; set; } = "minioadmin";
    public string SecretKey { get; set; } = "minioadmin";
    public string BucketName { get; set; } = "dms-files";
    public bool UseSSL { get; set; } = false;
    public int PresignedUrlExpiryMinutes { get; set; } = 60;
}

/// <summary>
/// Interface for MinIO object storage operations.
/// </summary>
public interface IMinioService
{
    Task<string> GeneratePresignedUploadUrlAsync(string objectKey, string contentType);
    Task<string> GeneratePresignedDownloadUrlAsync(string objectKey);
    Task UploadFileAsync(string objectKey, Stream fileStream, long fileSize, string contentType);
    Task<Stream> DownloadFileAsync(string objectKey);
    Task DeleteFileAsync(string objectKey);
    Task<bool> FileExistsAsync(string objectKey);
    Task EnsureBucketExistsAsync();
}

/// <summary>
/// MinIO service implementation for object storage operations.
/// Handles file uploads, downloads, and presigned URL generation.
/// </summary>
public class MinioService : IMinioService
{
    private readonly IMinioClient _minioClient;
    private readonly MinioOptions _options;
    private readonly ILogger<MinioService> _logger;

    public MinioService(IConfiguration configuration, ILogger<MinioService> logger)
    {
        _logger = logger;
        _options = new MinioOptions();
        configuration.GetSection("Minio").Bind(_options);

        _minioClient = new MinioClient()
            .WithEndpoint(_options.Endpoint)
            .WithCredentials(_options.AccessKey, _options.SecretKey)
            .WithSSL(_options.UseSSL)
            .Build();
    }

    /// <summary>
    /// Ensures the configured bucket exists, creating it if necessary.
    /// </summary>
    public async Task EnsureBucketExistsAsync()
    {
        try
        {
            var bucketExists = await _minioClient.BucketExistsAsync(
                new BucketExistsArgs().WithBucket(_options.BucketName));

            if (!bucketExists)
            {
                await _minioClient.MakeBucketAsync(
                    new MakeBucketArgs().WithBucket(_options.BucketName));
                _logger.LogInformation("Created MinIO bucket: {BucketName}", _options.BucketName);
            }
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Failed to ensure bucket exists: {BucketName}", _options.BucketName);
            throw;
        }
    }

    /// <summary>
    /// Generates a presigned URL for uploading a file directly to MinIO.
    /// </summary>
    public async Task<string> GeneratePresignedUploadUrlAsync(string objectKey, string contentType)
    {
        try
        {
            await EnsureBucketExistsAsync();

            var presignedUrl = await _minioClient.PresignedPutObjectAsync(
                new PresignedPutObjectArgs()
                    .WithBucket(_options.BucketName)
                    .WithObject(objectKey)
                    .WithExpiry(_options.PresignedUrlExpiryMinutes * 60));

            _logger.LogInformation("Generated presigned upload URL for: {ObjectKey}", objectKey);
            return presignedUrl;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Failed to generate presigned upload URL for: {ObjectKey}", objectKey);
            throw;
        }
    }

    /// <summary>
    /// Generates a presigned URL for downloading a file from MinIO.
    /// </summary>
    public async Task<string> GeneratePresignedDownloadUrlAsync(string objectKey)
    {
        try
        {
            var presignedUrl = await _minioClient.PresignedGetObjectAsync(
                new PresignedGetObjectArgs()
                    .WithBucket(_options.BucketName)
                    .WithObject(objectKey)
                    .WithExpiry(_options.PresignedUrlExpiryMinutes * 60));

            _logger.LogInformation("Generated presigned download URL for: {ObjectKey}", objectKey);
            return presignedUrl;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Failed to generate presigned download URL for: {ObjectKey}", objectKey);
            throw;
        }
    }

    /// <summary>
    /// Uploads a file directly to MinIO.
    /// </summary>
    public async Task UploadFileAsync(string objectKey, Stream fileStream, long fileSize, string contentType)
    {
        try
        {
            await EnsureBucketExistsAsync();

            await _minioClient.PutObjectAsync(
                new PutObjectArgs()
                    .WithBucket(_options.BucketName)
                    .WithObject(objectKey)
                    .WithStreamData(fileStream)
                    .WithObjectSize(fileSize)
                    .WithContentType(contentType));

            _logger.LogInformation("Uploaded file to MinIO: {ObjectKey}, Size: {FileSize}", objectKey, fileSize);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Failed to upload file to MinIO: {ObjectKey}", objectKey);
            throw;
        }
    }

    /// <summary>
    /// Downloads a file from MinIO.
    /// </summary>
    public async Task<Stream> DownloadFileAsync(string objectKey)
    {
        try
        {
            var memoryStream = new MemoryStream();

            await _minioClient.GetObjectAsync(
                new GetObjectArgs()
                    .WithBucket(_options.BucketName)
                    .WithObject(objectKey)
                    .WithCallbackStream(stream =>
                    {
                        stream.CopyTo(memoryStream);
                    }));

            memoryStream.Position = 0;
            _logger.LogInformation("Downloaded file from MinIO: {ObjectKey}", objectKey);
            return memoryStream;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Failed to download file from MinIO: {ObjectKey}", objectKey);
            throw;
        }
    }

    /// <summary>
    /// Deletes a file from MinIO.
    /// </summary>
    public async Task DeleteFileAsync(string objectKey)
    {
        try
        {
            await _minioClient.RemoveObjectAsync(
                new RemoveObjectArgs()
                    .WithBucket(_options.BucketName)
                    .WithObject(objectKey));

            _logger.LogInformation("Deleted file from MinIO: {ObjectKey}", objectKey);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Failed to delete file from MinIO: {ObjectKey}", objectKey);
            throw;
        }
    }

    /// <summary>
    /// Checks if a file exists in MinIO.
    /// </summary>
    public async Task<bool> FileExistsAsync(string objectKey)
    {
        try
        {
            await _minioClient.StatObjectAsync(
                new StatObjectArgs()
                    .WithBucket(_options.BucketName)
                    .WithObject(objectKey));
            return true;
        }
        catch (Minio.Exceptions.ObjectNotFoundException)
        {
            return false;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Failed to check if file exists in MinIO: {ObjectKey}", objectKey);
            throw;
        }
    }
}
