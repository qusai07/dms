using System.Net;
using System.Net.Http.Json;
using DMS.API.DTOs;

namespace DMS.API.Tests.Integration;

/// <summary>
/// Integration tests for FilesController.
/// </summary>
public class FileControllerTests : IClassFixture<TestWebApplicationFactory>
{
    private readonly HttpClient _client;
    private readonly TestWebApplicationFactory _factory;

    public FileControllerTests(TestWebApplicationFactory factory)
    {
        _factory = factory;
        _client = factory.CreateClient();
    }

    private async Task<string> GetAuthTokenAsync()
    {
        var loginRequest = new LoginRequest
        {
            Email = "admin@test.com",
            Password = "Admin123!"
        };

        var loginResponse = await _client.PostAsJsonAsync("/api/v1/auth/login", loginRequest);
        var result = await loginResponse.Content.ReadFromJsonAsync<TokenResponse>();
        return result!.AccessToken;
    }

    [Fact]
    public async Task InitiateUpload_WithValidRequest_ReturnsPresignedUrl()
    {
        // Arrange
        var token = await GetAuthTokenAsync();
        _client.DefaultRequestHeaders.Authorization =
            new System.Net.Http.Headers.AuthenticationHeaderValue("Bearer", token);

        var request = new FileUploadRequest
        {
            FileName = "new-document.pdf",
            FolderId = Guid.Parse("c0000000-0000-0000-0000-000000000001"),
            FileSize = 1024,
            ContentType = "application/pdf"
        };

        // Act
        var response = await _client.PostAsJsonAsync("/api/v1/files/upload", request);

        // Assert
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);

        var result = await response.Content.ReadFromJsonAsync<FileUploadResponse>();
        Assert.NotNull(result);
        Assert.NotEqual(Guid.Empty, result.FileId);
        Assert.NotEmpty(result.PresignedUrl);
        Assert.NotEmpty(result.ObjectKey);
        Assert.True(result.ExpiresAt > DateTime.UtcNow);
    }

    [Fact]
    public async Task InitiateUpload_WithInvalidFolder_ReturnsBadRequest()
    {
        // Arrange
        var token = await GetAuthTokenAsync();
        _client.DefaultRequestHeaders.Authorization =
            new System.Net.Http.Headers.AuthenticationHeaderValue("Bearer", token);

        var request = new FileUploadRequest
        {
            FileName = "document.pdf",
            FolderId = Guid.NewGuid(), // Non-existent folder
            FileSize = 1024,
            ContentType = "application/pdf"
        };

        // Act
        var response = await _client.PostAsJsonAsync("/api/v1/files/upload", request);

        // Assert
        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task InitiateUpload_WithDisallowedExtension_ReturnsBadRequest()
    {
        // Arrange
        var token = await GetAuthTokenAsync();
        _client.DefaultRequestHeaders.Authorization =
            new System.Net.Http.Headers.AuthenticationHeaderValue("Bearer", token);

        var request = new FileUploadRequest
        {
            FileName = "malware.exe",
            FolderId = Guid.Parse("c0000000-0000-0000-0000-000000000001"),
            FileSize = 1024,
            ContentType = "application/octet-stream"
        };

        // Act
        var response = await _client.PostAsJsonAsync("/api/v1/files/upload", request);

        // Assert
        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);

        var result = await response.Content.ReadFromJsonAsync<ErrorResponse>();
        Assert.NotNull(result);
        Assert.Contains("not allowed", result.Error.Message);
    }

    [Fact]
    public async Task InitiateUpload_WithExcessiveSize_ReturnsBadRequest()
    {
        // Arrange
        var token = await GetAuthTokenAsync();
        _client.DefaultRequestHeaders.Authorization =
            new System.Net.Http.Headers.AuthenticationHeaderValue("Bearer", token);

        var request = new FileUploadRequest
        {
            FileName = "large-file.pdf",
            FolderId = Guid.Parse("c0000000-0000-0000-0000-000000000001"),
            FileSize = 200 * 1024 * 1024, // 200MB exceeds 100MB limit
            ContentType = "application/pdf"
        };

        // Act
        var response = await _client.PostAsJsonAsync("/api/v1/files/upload", request);

        // Assert
        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);

        var result = await response.Content.ReadFromJsonAsync<ErrorResponse>();
        Assert.NotNull(result);
        Assert.Contains("exceeds", result.Error.Message);
    }

    [Fact]
    public async Task ConfirmUpload_WithValidFile_ReturnsFileMetadata()
    {
        // Arrange
        var token = await GetAuthTokenAsync();
        _client.DefaultRequestHeaders.Authorization =
            new System.Net.Http.Headers.AuthenticationHeaderValue("Bearer", token);

        // First initiate upload
        var uploadRequest = new FileUploadRequest
        {
            FileName = "confirmed-file.pdf",
            FolderId = Guid.Parse("c0000000-0000-0000-0000-000000000001"),
            FileSize = 1024,
            ContentType = "application/pdf"
        };

        var uploadResponse = await _client.PostAsJsonAsync("/api/v1/files/upload", uploadRequest);
        var uploadResult = await uploadResponse.Content.ReadFromJsonAsync<FileUploadResponse>();

        var confirmRequest = new FileConfirmRequest
        {
            FileId = uploadResult!.FileId
        };

        // Act
        var response = await _client.PostAsJsonAsync("/api/v1/files/confirm", confirmRequest);

        // Assert
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);

        var result = await response.Content.ReadFromJsonAsync<FileMetadataResponse>();
        Assert.NotNull(result);
        Assert.Equal("confirmed-file.pdf", result.Name);
        Assert.Equal("pdf", result.FileType);
    }

    [Fact]
    public async Task ConfirmUpload_WithInvalidFileId_ReturnsNotFound()
    {
        // Arrange
        var token = await GetAuthTokenAsync();
        _client.DefaultRequestHeaders.Authorization =
            new System.Net.Http.Headers.AuthenticationHeaderValue("Bearer", token);

        var confirmRequest = new FileConfirmRequest
        {
            FileId = Guid.NewGuid()
        };

        // Act
        var response = await _client.PostAsJsonAsync("/api/v1/files/confirm", confirmRequest);

        // Assert
        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }

    [Fact]
    public async Task GetFile_WithValidId_ReturnsFileMetadata()
    {
        // Arrange
        var token = await GetAuthTokenAsync();
        _client.DefaultRequestHeaders.Authorization =
            new System.Net.Http.Headers.AuthenticationHeaderValue("Bearer", token);

        var fileId = "f0000000-0000-0000-0000-000000000001"; // test-report.pdf

        // Act
        var response = await _client.GetAsync($"/api/v1/files/{fileId}");

        // Assert
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);

        var result = await response.Content.ReadFromJsonAsync<FileMetadataResponse>();
        Assert.NotNull(result);
        Assert.Equal("test-report.pdf", result.Name);
        Assert.Equal("pdf", result.FileType);
        Assert.Equal(1024, result.FileSize);
    }

    [Fact]
    public async Task GetFile_WithInvalidId_ReturnsNotFound()
    {
        // Arrange
        var token = await GetAuthTokenAsync();
        _client.DefaultRequestHeaders.Authorization =
            new System.Net.Http.Headers.AuthenticationHeaderValue("Bearer", token);

        var invalidId = Guid.NewGuid();

        // Act
        var response = await _client.GetAsync($"/api/v1/files/{invalidId}");

        // Assert
        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }

    [Fact]
    public async Task GetDownloadUrl_WithValidId_ReturnsPresignedUrl()
    {
        // Arrange
        var token = await GetAuthTokenAsync();
        _client.DefaultRequestHeaders.Authorization =
            new System.Net.Http.Headers.AuthenticationHeaderValue("Bearer", token);

        var fileId = "f0000000-0000-0000-0000-000000000001";

        // Act
        var response = await _client.GetAsync($"/api/v1/files/{fileId}/download");

        // Assert
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);

        var result = await response.Content.ReadFromJsonAsync<FileDownloadResponse>();
        Assert.NotNull(result);
        Assert.NotEmpty(result.PresignedUrl);
        Assert.Equal("test-report.pdf", result.FileName);
        Assert.Equal("application/pdf", result.ContentType);
    }

    [Fact]
    public async Task GetDownloadUrl_WithInvalidId_ReturnsNotFound()
    {
        // Arrange
        var token = await GetAuthTokenAsync();
        _client.DefaultRequestHeaders.Authorization =
            new System.Net.Http.Headers.AuthenticationHeaderValue("Bearer", token);

        var invalidId = Guid.NewGuid();

        // Act
        var response = await _client.GetAsync($"/api/v1/files/{invalidId}/download");

        // Assert
        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }

    [Fact]
    public async Task GetFilesByFolder_WithValidFolderId_ReturnsFiles()
    {
        // Arrange
        var token = await GetAuthTokenAsync();
        _client.DefaultRequestHeaders.Authorization =
            new System.Net.Http.Headers.AuthenticationHeaderValue("Bearer", token);

        var folderId = "c0000000-0000-0000-0000-000000000001";

        // Act
        var response = await _client.GetAsync($"/api/v1/files/folder/{folderId}");

        // Assert
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);

        var result = await response.Content.ReadFromJsonAsync<List<FileMetadataResponse>>();
        Assert.NotNull(result);
        Assert.True(result.Count >= 2); // Should have test-report.pdf and budget-2024.xlsx
    }

    [Fact]
    public async Task GetFiles_WithPagination_ReturnsPaginatedResults()
    {
        // Arrange
        var token = await GetAuthTokenAsync();
        _client.DefaultRequestHeaders.Authorization =
            new System.Net.Http.Headers.AuthenticationHeaderValue("Bearer", token);

        // Act
        var response = await _client.GetAsync("/api/v1/files?page=1&pageSize=10");

        // Assert
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);

        var result = await response.Content.ReadFromJsonAsync<FileListResponse>();
        Assert.NotNull(result);
        Assert.True(result.TotalCount >= 2);
        Assert.Equal(1, result.Page);
        Assert.Equal(10, result.PageSize);
    }

    [Fact]
    public async Task GetFiles_WithTypeFilter_ReturnsFilteredResults()
    {
        // Arrange
        var token = await GetAuthTokenAsync();
        _client.DefaultRequestHeaders.Authorization =
            new System.Net.Http.Headers.AuthenticationHeaderValue("Bearer", token);

        // Act
        var response = await _client.GetAsync("/api/v1/files?fileType=pdf");

        // Assert
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);

        var result = await response.Content.ReadFromJsonAsync<FileListResponse>();
        Assert.NotNull(result);
        Assert.All(result.Files, f => Assert.Equal("pdf", f.FileType));
    }

    [Fact]
    public async Task GetFiles_WithSorting_ReturnsSortedResults()
    {
        // Arrange
        var token = await GetAuthTokenAsync();
        _client.DefaultRequestHeaders.Authorization =
            new System.Net.Http.Headers.AuthenticationHeaderValue("Bearer", token);

        // Act
        var response = await _client.GetAsync("/api/v1/files?sortBy=name&sortDirection=asc");

        // Assert
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);

        var result = await response.Content.ReadFromJsonAsync<FileListResponse>();
        Assert.NotNull(result);

        if (result.Files.Count() >= 2)
        {
            var files = result.Files.ToList();
            Assert.True(string.Compare(files[0].Name, files[1].Name, StringComparison.OrdinalIgnoreCase) <= 0);
        }
    }

    [Fact]
    public async Task DeleteFile_WithValidId_ReturnsNoContent()
    {
        // Arrange
        var token = await GetAuthTokenAsync();
        _client.DefaultRequestHeaders.Authorization =
            new System.Net.Http.Headers.AuthenticationHeaderValue("Bearer", token);

        // First create a file to delete
        var uploadRequest = new FileUploadRequest
        {
            FileName = "file-to-delete.pdf",
            FolderId = Guid.Parse("c0000000-0000-0000-0000-000000000001"),
            FileSize = 1024,
            ContentType = "application/pdf"
        };

        var uploadResponse = await _client.PostAsJsonAsync("/api/v1/files/upload", uploadRequest);
        var uploadResult = await uploadResponse.Content.ReadFromJsonAsync<FileUploadResponse>();

        // Confirm the upload
        var confirmRequest = new FileConfirmRequest { FileId = uploadResult!.FileId };
        await _client.PostAsJsonAsync("/api/v1/files/confirm", confirmRequest);

        // Act
        var response = await _client.DeleteAsync($"/api/v1/files/{uploadResult.FileId}");

        // Assert
        Assert.Equal(HttpStatusCode.NoContent, response.StatusCode);

        // Verify file is deleted
        var getResponse = await _client.GetAsync($"/api/v1/files/{uploadResult.FileId}");
        Assert.Equal(HttpStatusCode.NotFound, getResponse.StatusCode);
    }

    [Fact]
    public async Task DeleteFile_WithInvalidId_ReturnsNotFound()
    {
        // Arrange
        var token = await GetAuthTokenAsync();
        _client.DefaultRequestHeaders.Authorization =
            new System.Net.Http.Headers.AuthenticationHeaderValue("Bearer", token);

        var invalidId = Guid.NewGuid();

        // Act
        var response = await _client.DeleteAsync($"/api/v1/files/{invalidId}");

        // Assert
        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }

    [Fact]
    public async Task Files_WithoutAuth_ReturnsUnauthorized()
    {
        // Act (no auth header set)
        var client = _factory.CreateClient();
        var response = await client.GetAsync("/api/v1/files");

        // Assert
        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }
}
