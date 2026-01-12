using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;
using Moq;
using DMS.API.Data;
using DMS.API.DTOs;
using DMS.API.Entities;
using DMS.API.Services;

namespace DMS.API.Tests;

public class FileServiceTests
{
    private readonly Mock<IMinioService> _mockMinioService;
    private readonly Mock<ILogger<FileService>> _mockLogger;
    private readonly IConfiguration _configuration;

    public FileServiceTests()
    {
        _mockMinioService = new Mock<IMinioService>();
        _mockLogger = new Mock<ILogger<FileService>>();

        var configValues = new Dictionary<string, string?>
        {
            {"FileUpload:MaxFileSizeBytes", "104857600"},
            {"FileUpload:AllowedExtensions:0", ".pdf"},
            {"FileUpload:AllowedExtensions:1", ".docx"},
            {"FileUpload:AllowedExtensions:2", ".txt"},
            {"FileUpload:AllowedExtensions:3", ".png"},
            {"FileUpload:AllowedExtensions:4", ".jpg"}
        };

        _configuration = new ConfigurationBuilder()
            .AddInMemoryCollection(configValues)
            .Build();
    }

    private DmsDbContext CreateInMemoryContext()
    {
        var options = new DbContextOptionsBuilder<DmsDbContext>()
            .UseInMemoryDatabase(databaseName: Guid.NewGuid().ToString())
            .Options;

        var context = new DmsDbContext(options);

        // Seed test data
        var testUser = new User
        {
            Id = Guid.Parse("a0000000-0000-0000-0000-000000000001"),
            Email = "test@test.com",
            PasswordHash = "hash",
            FullName = "Test User",
            Role = "user"
        };

        var testFolder = new Folder
        {
            Id = Guid.Parse("c0000000-0000-0000-0000-000000000001"),
            Name = "Documents",
            OwnerId = testUser.Id,
            Path = "c0000000_0000_0000_0000_000000000001"
        };

        context.Users.Add(testUser);
        context.Folders.Add(testFolder);
        context.SaveChanges();

        return context;
    }

    [Fact]
    public void ValidateFile_WithValidFile_ReturnsValid()
    {
        // Arrange
        using var context = CreateInMemoryContext();
        var service = new FileService(context, _mockMinioService.Object, _configuration, _mockLogger.Object);

        // Act
        var (isValid, error) = service.ValidateFile("document.pdf", 1024, "application/pdf");

        // Assert
        Assert.True(isValid);
        Assert.Null(error);
    }

    [Fact]
    public void ValidateFile_WithExceededSize_ReturnsInvalid()
    {
        // Arrange
        using var context = CreateInMemoryContext();
        var service = new FileService(context, _mockMinioService.Object, _configuration, _mockLogger.Object);

        // Act - 200MB file (exceeds 100MB limit)
        var (isValid, error) = service.ValidateFile("large.pdf", 209715200, "application/pdf");

        // Assert
        Assert.False(isValid);
        Assert.Contains("exceeds maximum", error);
    }

    [Fact]
    public void ValidateFile_WithDisallowedExtension_ReturnsInvalid()
    {
        // Arrange
        using var context = CreateInMemoryContext();
        var service = new FileService(context, _mockMinioService.Object, _configuration, _mockLogger.Object);

        // Act
        var (isValid, error) = service.ValidateFile("virus.exe", 1024, "application/octet-stream");

        // Assert
        Assert.False(isValid);
        Assert.Contains("not allowed", error);
    }

    [Fact]
    public void ValidateFile_WithZeroSize_ReturnsInvalid()
    {
        // Arrange
        using var context = CreateInMemoryContext();
        var service = new FileService(context, _mockMinioService.Object, _configuration, _mockLogger.Object);

        // Act
        var (isValid, error) = service.ValidateFile("empty.pdf", 0, "application/pdf");

        // Assert
        Assert.False(isValid);
        Assert.Contains("greater than 0", error);
    }

    [Fact]
    public void ValidateFile_WithNoExtension_ReturnsInvalid()
    {
        // Arrange
        using var context = CreateInMemoryContext();
        var service = new FileService(context, _mockMinioService.Object, _configuration, _mockLogger.Object);

        // Act
        var (isValid, error) = service.ValidateFile("noextension", 1024, "application/octet-stream");

        // Assert
        Assert.False(isValid);
        Assert.Contains("extension", error);
    }

    [Fact]
    public async Task InitiateUploadAsync_WithValidRequest_ReturnsUploadResponse()
    {
        // Arrange
        using var context = CreateInMemoryContext();
        var userId = Guid.Parse("a0000000-0000-0000-0000-000000000001");
        var folderId = Guid.Parse("c0000000-0000-0000-0000-000000000001");

        _mockMinioService
            .Setup(m => m.GeneratePresignedUploadUrlAsync(It.IsAny<string>(), It.IsAny<string>()))
            .ReturnsAsync("https://minio.local/presigned-url");

        var service = new FileService(context, _mockMinioService.Object, _configuration, _mockLogger.Object);

        var request = new FileUploadRequest
        {
            FileName = "test.pdf",
            FolderId = folderId,
            FileSize = 1024,
            ContentType = "application/pdf"
        };

        // Act
        var response = await service.InitiateUploadAsync(request, userId);

        // Assert
        Assert.NotEqual(Guid.Empty, response.FileId);
        Assert.Equal("https://minio.local/presigned-url", response.PresignedUrl);
        Assert.Contains(folderId.ToString(), response.ObjectKey);
        Assert.True(response.ExpiresAt > DateTime.UtcNow);

        // Verify file was saved to database
        var savedFile = await context.Files.FindAsync(response.FileId);
        Assert.NotNull(savedFile);
        Assert.Equal("test.pdf", savedFile.Name);
        Assert.Equal(folderId, savedFile.FolderId);
        Assert.Equal(userId, savedFile.OwnerId);
    }

    [Fact]
    public async Task InitiateUploadAsync_WithInvalidFolder_ThrowsException()
    {
        // Arrange
        using var context = CreateInMemoryContext();
        var userId = Guid.Parse("a0000000-0000-0000-0000-000000000001");

        var service = new FileService(context, _mockMinioService.Object, _configuration, _mockLogger.Object);

        var request = new FileUploadRequest
        {
            FileName = "test.pdf",
            FolderId = Guid.NewGuid(), // Non-existent folder
            FileSize = 1024,
            ContentType = "application/pdf"
        };

        // Act & Assert
        var exception = await Assert.ThrowsAsync<ArgumentException>(
            () => service.InitiateUploadAsync(request, userId));

        Assert.Contains("not found", exception.Message);
    }

    [Fact]
    public async Task GetDownloadUrlAsync_WithExistingFile_ReturnsDownloadResponse()
    {
        // Arrange
        using var context = CreateInMemoryContext();
        var userId = Guid.Parse("a0000000-0000-0000-0000-000000000001");
        var folderId = Guid.Parse("c0000000-0000-0000-0000-000000000001");

        var file = new Entities.File
        {
            Id = Guid.NewGuid(),
            Name = "test.pdf",
            FolderId = folderId,
            OwnerId = userId,
            MinioObjectKey = "test-key",
            FileSize = 1024,
            MimeType = "application/pdf"
        };
        context.Files.Add(file);
        await context.SaveChangesAsync();

        _mockMinioService
            .Setup(m => m.GeneratePresignedDownloadUrlAsync(It.IsAny<string>()))
            .ReturnsAsync("https://minio.local/download-url");

        var service = new FileService(context, _mockMinioService.Object, _configuration, _mockLogger.Object);

        // Act
        var response = await service.GetDownloadUrlAsync(file.Id, userId);

        // Assert
        Assert.Equal(file.Id, response.FileId);
        Assert.Equal("test.pdf", response.FileName);
        Assert.Equal("https://minio.local/download-url", response.PresignedUrl);
        Assert.Equal("application/pdf", response.ContentType);
        Assert.Equal(1024, response.FileSize);
    }

    [Fact]
    public async Task GetDownloadUrlAsync_WithNonExistentFile_ThrowsException()
    {
        // Arrange
        using var context = CreateInMemoryContext();
        var userId = Guid.Parse("a0000000-0000-0000-0000-000000000001");

        var service = new FileService(context, _mockMinioService.Object, _configuration, _mockLogger.Object);

        // Act & Assert
        var exception = await Assert.ThrowsAsync<ArgumentException>(
            () => service.GetDownloadUrlAsync(Guid.NewGuid(), userId));

        Assert.Contains("not found", exception.Message);
    }

    [Fact]
    public async Task DeleteFileAsync_WithExistingFile_ReturnsTrue()
    {
        // Arrange
        using var context = CreateInMemoryContext();
        var userId = Guid.Parse("a0000000-0000-0000-0000-000000000001");
        var folderId = Guid.Parse("c0000000-0000-0000-0000-000000000001");

        var file = new Entities.File
        {
            Id = Guid.NewGuid(),
            Name = "test.pdf",
            FolderId = folderId,
            OwnerId = userId,
            MinioObjectKey = "test-key",
            FileSize = 1024
        };
        context.Files.Add(file);
        await context.SaveChangesAsync();

        _mockMinioService
            .Setup(m => m.DeleteFileAsync(It.IsAny<string>()))
            .Returns(Task.CompletedTask);

        var service = new FileService(context, _mockMinioService.Object, _configuration, _mockLogger.Object);

        // Act
        var result = await service.DeleteFileAsync(file.Id, userId);

        // Assert
        Assert.True(result);
        Assert.Null(await context.Files.FindAsync(file.Id));
        _mockMinioService.Verify(m => m.DeleteFileAsync("test-key"), Times.Once);
    }

    [Fact]
    public async Task DeleteFileAsync_WithNonExistentFile_ReturnsFalse()
    {
        // Arrange
        using var context = CreateInMemoryContext();
        var userId = Guid.Parse("a0000000-0000-0000-0000-000000000001");

        var service = new FileService(context, _mockMinioService.Object, _configuration, _mockLogger.Object);

        // Act
        var result = await service.DeleteFileAsync(Guid.NewGuid(), userId);

        // Assert
        Assert.False(result);
    }
}
