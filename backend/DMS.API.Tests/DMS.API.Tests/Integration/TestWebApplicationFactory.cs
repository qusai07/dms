using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using DMS.API.Data;
using DMS.API.Entities;
using DMS.API.Services;
using Moq;

namespace DMS.API.Tests.Integration;

/// <summary>
/// Custom WebApplicationFactory for integration tests.
/// Uses in-memory database and mocked MinIO service.
/// </summary>
public class TestWebApplicationFactory : WebApplicationFactory<DMS.API.Program>
{
    public Mock<IMinioService> MockMinioService { get; } = new();

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        // Add test configuration
        builder.ConfigureAppConfiguration((context, config) =>
        {
            config.AddInMemoryCollection(new Dictionary<string, string?>
            {
                ["Jwt:SecretKey"] = "test-super-secret-key-that-is-at-least-32-characters-long!",
                ["Jwt:Issuer"] = "DMS.API.Tests",
                ["Jwt:Audience"] = "DMS.Client.Tests",
                ["Jwt:AccessTokenExpirationMinutes"] = "30",
                ["Jwt:RefreshTokenExpirationDays"] = "7"
            });
        });

        builder.ConfigureServices(services =>
        {
            // Remove existing DbContext registration
            var descriptor = services.SingleOrDefault(
                d => d.ServiceType == typeof(DbContextOptions<DmsDbContext>));

            if (descriptor != null)
            {
                services.Remove(descriptor);
            }

            // Remove existing MinIO service
            var minioDescriptor = services.SingleOrDefault(
                d => d.ServiceType == typeof(IMinioService));

            if (minioDescriptor != null)
            {
                services.Remove(minioDescriptor);
            }

            // Add in-memory database with a fixed name
            services.AddDbContext<DmsDbContext>(options =>
            {
                options.UseInMemoryDatabase("TestDb");
            });

            // Add mocked MinIO service
            MockMinioService
                .Setup(m => m.GeneratePresignedUploadUrlAsync(It.IsAny<string>(), It.IsAny<string>()))
                .ReturnsAsync("https://minio.test/upload");

            MockMinioService
                .Setup(m => m.GeneratePresignedDownloadUrlAsync(It.IsAny<string>()))
                .ReturnsAsync("https://minio.test/download");

            MockMinioService
                .Setup(m => m.FileExistsAsync(It.IsAny<string>()))
                .ReturnsAsync(true);

            MockMinioService
                .Setup(m => m.DeleteFileAsync(It.IsAny<string>()))
                .Returns(Task.CompletedTask);

            services.AddSingleton(MockMinioService.Object);
        });

        builder.UseEnvironment("Development");
    }

    protected override void ConfigureClient(HttpClient client)
    {
        base.ConfigureClient(client);

        // Seed database after the host is built
        using var scope = Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<DmsDbContext>();
        db.Database.EnsureCreated();

        // Check if data is already seeded
        if (!db.Users.Any())
        {
            SeedTestData(db);
        }
    }

    private static void SeedTestData(DmsDbContext context)
    {
        // Test admin user (password: "Admin123!")
        var adminUser = new User
        {
            Id = Guid.Parse("a0000000-0000-0000-0000-000000000001"),
            Email = "admin@test.com",
            PasswordHash = BCrypt.Net.BCrypt.HashPassword("Admin123!"),
            FullName = "Admin User",
            Role = "admin",
            IsActive = true,
            CreatedAt = DateTime.UtcNow,
            UpdatedAt = DateTime.UtcNow
        };

        // Test regular user (password: "User123!")
        var regularUser = new User
        {
            Id = Guid.Parse("a0000000-0000-0000-0000-000000000002"),
            Email = "user@test.com",
            PasswordHash = BCrypt.Net.BCrypt.HashPassword("User123!"),
            FullName = "Test User",
            Role = "user",
            IsActive = true,
            CreatedAt = DateTime.UtcNow,
            UpdatedAt = DateTime.UtcNow
        };

        // Inactive user (password: "Inactive123!")
        var inactiveUser = new User
        {
            Id = Guid.Parse("a0000000-0000-0000-0000-000000000003"),
            Email = "inactive@test.com",
            PasswordHash = BCrypt.Net.BCrypt.HashPassword("Inactive123!"),
            FullName = "Inactive User",
            Role = "user",
            IsActive = false,
            CreatedAt = DateTime.UtcNow,
            UpdatedAt = DateTime.UtcNow
        };

        context.Users.AddRange(adminUser, regularUser, inactiveUser);

        // Root folder
        var rootFolder = new Folder
        {
            Id = Guid.Parse("c0000000-0000-0000-0000-000000000001"),
            Name = "Documents",
            OwnerId = adminUser.Id,
            Path = "c0000000_0000_0000_0000_000000000001",
            ParentId = null,
            CreatedAt = DateTime.UtcNow,
            UpdatedAt = DateTime.UtcNow
        };

        // Child folder
        var childFolder = new Folder
        {
            Id = Guid.Parse("c0000000-0000-0000-0000-000000000002"),
            Name = "Projects",
            OwnerId = adminUser.Id,
            Path = "c0000000_0000_0000_0000_000000000001.c0000000_0000_0000_0000_000000000002",
            ParentId = rootFolder.Id,
            CreatedAt = DateTime.UtcNow,
            UpdatedAt = DateTime.UtcNow
        };

        context.Folders.AddRange(rootFolder, childFolder);

        // Test file
        var testFile = new Entities.File
        {
            Id = Guid.Parse("f0000000-0000-0000-0000-000000000001"),
            Name = "test-report.pdf",
            FolderId = rootFolder.Id,
            FolderPath = rootFolder.Path,
            OwnerId = adminUser.Id,
            MinioObjectKey = $"{rootFolder.Id}/test-report.pdf",
            FileType = "pdf",
            FileSize = 1024,
            MimeType = "application/pdf",
            CreatedAt = DateTime.UtcNow,
            UpdatedAt = DateTime.UtcNow
        };

        // Test spreadsheet
        var testSpreadsheet = new Entities.File
        {
            Id = Guid.Parse("f0000000-0000-0000-0000-000000000002"),
            Name = "budget-2024.xlsx",
            FolderId = rootFolder.Id,
            FolderPath = rootFolder.Path,
            OwnerId = regularUser.Id,
            MinioObjectKey = $"{rootFolder.Id}/budget-2024.xlsx",
            FileType = "spreadsheet",
            FileSize = 2048,
            MimeType = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            CreatedAt = DateTime.UtcNow.AddDays(-1),
            UpdatedAt = DateTime.UtcNow.AddDays(-1)
        };

        context.Files.AddRange(testFile, testSpreadsheet);

        context.SaveChanges();
    }
}
