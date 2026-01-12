using System.Net;
using System.Net.Http.Json;
using DMS.API.DTOs;

namespace DMS.API.Tests.Integration;

/// <summary>
/// Integration tests for FoldersController.
/// </summary>
public class FolderControllerTests : IClassFixture<TestWebApplicationFactory>
{
    private readonly TestWebApplicationFactory _factory;

    public FolderControllerTests(TestWebApplicationFactory factory)
    {
        _factory = factory;
    }

    private async Task<HttpClient> CreateAuthenticatedClientAsync()
    {
        var client = _factory.CreateClient();

        var loginRequest = new LoginRequest
        {
            Email = "admin@test.com",
            Password = "Admin123!"
        };

        var loginResponse = await client.PostAsJsonAsync("/api/v1/auth/login", loginRequest);
        var result = await loginResponse.Content.ReadFromJsonAsync<TokenResponse>();

        client.DefaultRequestHeaders.Authorization =
            new System.Net.Http.Headers.AuthenticationHeaderValue("Bearer", result!.AccessToken);

        return client;
    }

    [Fact]
    public async Task GetFolders_WithoutParent_ReturnsRootFolders()
    {
        // Arrange
        var client = await CreateAuthenticatedClientAsync();

        // Act
        var response = await client.GetAsync("/api/v1/folders");

        // Assert
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);

        var result = await response.Content.ReadFromJsonAsync<FolderListResponse>();
        Assert.NotNull(result);
        Assert.True(result.Folders.Any());
        Assert.Contains(result.Folders, f => f.Name == "Documents");
    }

    [Fact]
    public async Task GetFolders_WithParentId_ReturnsChildFolders()
    {
        // Arrange
        var client = await CreateAuthenticatedClientAsync();
        var parentId = "c0000000-0000-0000-0000-000000000001"; // Documents folder

        // Act
        var response = await client.GetAsync($"/api/v1/folders?parentId={parentId}");

        // Assert
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);

        var result = await response.Content.ReadFromJsonAsync<FolderListResponse>();
        Assert.NotNull(result);
        Assert.Contains(result.Folders, f => f.Name == "Projects");
    }

    [Fact]
    public async Task GetFolder_WithValidId_ReturnsFolder()
    {
        // Arrange
        var client = await CreateAuthenticatedClientAsync();
        var folderId = "c0000000-0000-0000-0000-000000000001";

        // Act
        var response = await client.GetAsync($"/api/v1/folders/{folderId}");

        // Assert
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);

        var result = await response.Content.ReadFromJsonAsync<FolderResponse>();
        Assert.NotNull(result);
        Assert.Equal("Documents", result.Name);
        Assert.Null(result.ParentId);
    }

    [Fact]
    public async Task GetFolder_WithInvalidId_ReturnsNotFound()
    {
        // Arrange
        var client = await CreateAuthenticatedClientAsync();
        var invalidId = Guid.NewGuid();

        // Act
        var response = await client.GetAsync($"/api/v1/folders/{invalidId}");

        // Assert
        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }

    [Fact]
    public async Task CreateFolder_WithValidData_ReturnsCreatedFolder()
    {
        // Arrange
        var client = await CreateAuthenticatedClientAsync();

        var request = new CreateFolderRequest
        {
            Name = "New Test Folder " + Guid.NewGuid().ToString().Substring(0, 8),
            ParentId = Guid.Parse("c0000000-0000-0000-0000-000000000001"),
            Color = "#FF5733"
        };

        // Act
        var response = await client.PostAsJsonAsync("/api/v1/folders", request);

        // Assert
        Assert.Equal(HttpStatusCode.Created, response.StatusCode);

        var result = await response.Content.ReadFromJsonAsync<FolderResponse>();
        Assert.NotNull(result);
        Assert.StartsWith("New Test Folder", result.Name);
        Assert.Equal("#FF5733", result.Color);
        Assert.NotEqual(Guid.Empty, result.Id);
    }

    [Fact]
    public async Task CreateFolder_WithoutParent_CreatesRootFolder()
    {
        // Arrange
        var client = await CreateAuthenticatedClientAsync();

        var request = new CreateFolderRequest
        {
            Name = "Root Level Folder " + Guid.NewGuid().ToString().Substring(0, 8)
        };

        // Act
        var response = await client.PostAsJsonAsync("/api/v1/folders", request);

        // Assert
        Assert.Equal(HttpStatusCode.Created, response.StatusCode);

        var result = await response.Content.ReadFromJsonAsync<FolderResponse>();
        Assert.NotNull(result);
        Assert.StartsWith("Root Level Folder", result.Name);
        Assert.Null(result.ParentId);
    }

    [Fact]
    public async Task CreateFolder_WithEmptyName_ReturnsBadRequest()
    {
        // Arrange
        var client = await CreateAuthenticatedClientAsync();

        var request = new CreateFolderRequest
        {
            Name = ""
        };

        // Act
        var response = await client.PostAsJsonAsync("/api/v1/folders", request);

        // Assert
        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task CreateFolder_WithInvalidParent_ReturnsBadRequest()
    {
        // Arrange
        var client = await CreateAuthenticatedClientAsync();

        var request = new CreateFolderRequest
        {
            Name = "Test Folder",
            ParentId = Guid.NewGuid() // Non-existent parent
        };

        // Act
        var response = await client.PostAsJsonAsync("/api/v1/folders", request);

        // Assert
        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task UpdateFolder_WithValidData_ReturnsUpdatedFolder()
    {
        // Arrange
        var client = await CreateAuthenticatedClientAsync();

        // First create a folder to update
        var createRequest = new CreateFolderRequest { Name = "Folder To Update " + Guid.NewGuid().ToString().Substring(0, 8) };
        var createResponse = await client.PostAsJsonAsync("/api/v1/folders", createRequest);
        var createdFolder = await createResponse.Content.ReadFromJsonAsync<FolderResponse>();

        var updateRequest = new UpdateFolderRequest
        {
            Name = "Updated Folder Name " + Guid.NewGuid().ToString().Substring(0, 8),
            Color = "#00FF00"
        };

        // Act
        var response = await client.PutAsJsonAsync($"/api/v1/folders/{createdFolder!.Id}", updateRequest);

        // Assert
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);

        var result = await response.Content.ReadFromJsonAsync<FolderResponse>();
        Assert.NotNull(result);
        Assert.StartsWith("Updated Folder Name", result.Name);
        Assert.Equal("#00FF00", result.Color);
    }

    [Fact]
    public async Task UpdateFolder_WithInvalidId_ReturnsNotFound()
    {
        // Arrange
        var client = await CreateAuthenticatedClientAsync();
        var updateRequest = new UpdateFolderRequest { Name = "Updated Name" };
        var invalidId = Guid.NewGuid();

        // Act
        var response = await client.PutAsJsonAsync($"/api/v1/folders/{invalidId}", updateRequest);

        // Assert
        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }

    [Fact]
    public async Task DeleteFolder_WithValidId_ReturnsNoContent()
    {
        // Arrange
        var client = await CreateAuthenticatedClientAsync();

        // First create a folder to delete
        var createRequest = new CreateFolderRequest { Name = "Folder To Delete " + Guid.NewGuid().ToString().Substring(0, 8) };
        var createResponse = await client.PostAsJsonAsync("/api/v1/folders", createRequest);
        var createdFolder = await createResponse.Content.ReadFromJsonAsync<FolderResponse>();

        // Act
        var response = await client.DeleteAsync($"/api/v1/folders/{createdFolder!.Id}");

        // Assert
        Assert.Equal(HttpStatusCode.NoContent, response.StatusCode);

        // Verify folder is deleted
        var getResponse = await client.GetAsync($"/api/v1/folders/{createdFolder.Id}");
        Assert.Equal(HttpStatusCode.NotFound, getResponse.StatusCode);
    }

    [Fact]
    public async Task DeleteFolder_WithInvalidId_ReturnsNotFound()
    {
        // Arrange
        var client = await CreateAuthenticatedClientAsync();
        var invalidId = Guid.NewGuid();

        // Act
        var response = await client.DeleteAsync($"/api/v1/folders/{invalidId}");

        // Assert
        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }

    [Fact]
    public async Task GetBreadcrumb_WithValidFolderId_ReturnsBreadcrumb()
    {
        // Arrange
        var client = await CreateAuthenticatedClientAsync();
        var folderId = "c0000000-0000-0000-0000-000000000002"; // Projects folder (child of Documents)

        // Act
        var response = await client.GetAsync($"/api/v1/folders/{folderId}/breadcrumb");

        // Assert
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);

        var result = await response.Content.ReadFromJsonAsync<BreadcrumbResponse>();
        Assert.NotNull(result);
        Assert.True(result.Path.Count >= 1);
    }

    [Fact]
    public async Task Folders_WithoutAuth_ReturnsUnauthorized()
    {
        // Act (no auth header set)
        var client = _factory.CreateClient();
        var response = await client.GetAsync("/api/v1/folders");

        // Assert
        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }
}
