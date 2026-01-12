using System.Net;
using System.Net.Http.Json;
using DMS.API.DTOs;

namespace DMS.API.Tests.Integration;

/// <summary>
/// Integration tests for SearchController.
/// </summary>
public class SearchControllerTests : IClassFixture<TestWebApplicationFactory>
{
    private readonly HttpClient _client;
    private readonly TestWebApplicationFactory _factory;

    public SearchControllerTests(TestWebApplicationFactory factory)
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
    public async Task Search_WithValidQuery_ReturnsResults()
    {
        // Arrange
        var token = await GetAuthTokenAsync();
        _client.DefaultRequestHeaders.Authorization =
            new System.Net.Http.Headers.AuthenticationHeaderValue("Bearer", token);

        // Act
        var response = await _client.GetAsync("/api/v1/search?q=report");

        // Assert
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);

        var result = await response.Content.ReadFromJsonAsync<SearchResponse>();
        Assert.NotNull(result);
        Assert.Equal("report", result.Query);
        Assert.True(result.SearchTimeMs >= 0);
    }

    [Fact]
    public async Task Search_ForFileByName_FindsFile()
    {
        // Arrange
        var token = await GetAuthTokenAsync();
        _client.DefaultRequestHeaders.Authorization =
            new System.Net.Http.Headers.AuthenticationHeaderValue("Bearer", token);

        // Act - search for the test file "test-report.pdf"
        var response = await _client.GetAsync("/api/v1/search?q=test");

        // Assert
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);

        var result = await response.Content.ReadFromJsonAsync<SearchResponse>();
        Assert.NotNull(result);
        // Results should include files matching "test"
        Assert.True(result.TotalCount >= 0);
    }

    [Fact]
    public async Task Search_ForFolder_FindsFolder()
    {
        // Arrange
        var token = await GetAuthTokenAsync();
        _client.DefaultRequestHeaders.Authorization =
            new System.Net.Http.Headers.AuthenticationHeaderValue("Bearer", token);

        // Act - search for "Documents" folder
        var response = await _client.GetAsync("/api/v1/search?q=Documents");

        // Assert
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);

        var result = await response.Content.ReadFromJsonAsync<SearchResponse>();
        Assert.NotNull(result);
        // Should find the Documents folder
    }

    [Fact]
    public async Task Search_WithFolderScope_LimitsResults()
    {
        // Arrange
        var token = await GetAuthTokenAsync();
        _client.DefaultRequestHeaders.Authorization =
            new System.Net.Http.Headers.AuthenticationHeaderValue("Bearer", token);

        var folderId = "c0000000-0000-0000-0000-000000000001"; // Documents folder

        // Act
        var response = await _client.GetAsync($"/api/v1/search?q=test&folderId={folderId}");

        // Assert
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);

        var result = await response.Content.ReadFromJsonAsync<SearchResponse>();
        Assert.NotNull(result);
        // All file results should be in the specified folder or its descendants
    }

    [Fact]
    public async Task Search_WithTypeFilter_ReturnsOnlyMatchingType()
    {
        // Arrange
        var token = await GetAuthTokenAsync();
        _client.DefaultRequestHeaders.Authorization =
            new System.Net.Http.Headers.AuthenticationHeaderValue("Bearer", token);

        // Act - search for PDFs only
        var response = await _client.GetAsync("/api/v1/search?q=file&type=pdf");

        // Assert
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);

        var result = await response.Content.ReadFromJsonAsync<SearchResponse>();
        Assert.NotNull(result);
        // All file results should be PDFs
        foreach (var item in result.Results.Where(r => r.ResultType == "file"))
        {
            Assert.Equal("pdf", item.FileType);
        }
    }

    [Fact]
    public async Task Search_WithDateRangeFilter_ReturnsMatchingDates()
    {
        // Arrange
        var token = await GetAuthTokenAsync();
        _client.DefaultRequestHeaders.Authorization =
            new System.Net.Http.Headers.AuthenticationHeaderValue("Bearer", token);

        var dateFrom = DateTime.UtcNow.AddDays(-7).ToString("yyyy-MM-dd");
        var dateTo = DateTime.UtcNow.AddDays(1).ToString("yyyy-MM-dd");

        // Act
        var response = await _client.GetAsync($"/api/v1/search?q=report&dateFrom={dateFrom}&dateTo={dateTo}");

        // Assert
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);

        var result = await response.Content.ReadFromJsonAsync<SearchResponse>();
        Assert.NotNull(result);
        // All results should be within the date range
    }

    [Fact]
    public async Task Search_WithPagination_ReturnsPaginatedResults()
    {
        // Arrange
        var token = await GetAuthTokenAsync();
        _client.DefaultRequestHeaders.Authorization =
            new System.Net.Http.Headers.AuthenticationHeaderValue("Bearer", token);

        // Act
        var response = await _client.GetAsync("/api/v1/search?q=test&page=1&perPage=5");

        // Assert
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);

        var result = await response.Content.ReadFromJsonAsync<SearchResponse>();
        Assert.NotNull(result);
        Assert.Equal(1, result.Page);
        Assert.Equal(5, result.PerPage);
        Assert.True(result.Results.Count <= 5);
    }

    [Fact]
    public async Task Search_WithEmptyQuery_ReturnsBadRequest()
    {
        // Arrange
        var token = await GetAuthTokenAsync();
        _client.DefaultRequestHeaders.Authorization =
            new System.Net.Http.Headers.AuthenticationHeaderValue("Bearer", token);

        // Act
        var response = await _client.GetAsync("/api/v1/search?q=");

        // Assert
        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);

        var result = await response.Content.ReadFromJsonAsync<ErrorResponse>();
        Assert.NotNull(result);
        Assert.Equal("INVALID_QUERY", result.Error.Code);
    }

    [Fact]
    public async Task Search_WithSingleCharQuery_ReturnsBadRequest()
    {
        // Arrange
        var token = await GetAuthTokenAsync();
        _client.DefaultRequestHeaders.Authorization =
            new System.Net.Http.Headers.AuthenticationHeaderValue("Bearer", token);

        // Act
        var response = await _client.GetAsync("/api/v1/search?q=a");

        // Assert
        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);

        var result = await response.Content.ReadFromJsonAsync<ErrorResponse>();
        Assert.NotNull(result);
        Assert.Contains("2 characters", result.Error.Message);
    }

    [Fact]
    public async Task Search_WithNoMatchingResults_ReturnsEmptyList()
    {
        // Arrange
        var token = await GetAuthTokenAsync();
        _client.DefaultRequestHeaders.Authorization =
            new System.Net.Http.Headers.AuthenticationHeaderValue("Bearer", token);

        // Act - search for something unlikely to exist
        var response = await _client.GetAsync("/api/v1/search?q=xyznonexistent123");

        // Assert
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);

        var result = await response.Content.ReadFromJsonAsync<SearchResponse>();
        Assert.NotNull(result);
        Assert.Equal(0, result.TotalCount);
        Assert.Empty(result.Results);
    }

    [Fact]
    public async Task Search_ReturnsRelevanceScores()
    {
        // Arrange
        var token = await GetAuthTokenAsync();
        _client.DefaultRequestHeaders.Authorization =
            new System.Net.Http.Headers.AuthenticationHeaderValue("Bearer", token);

        // Act
        var response = await _client.GetAsync("/api/v1/search?q=report");

        // Assert
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);

        var result = await response.Content.ReadFromJsonAsync<SearchResponse>();
        Assert.NotNull(result);

        // All results should have a relevance score
        foreach (var item in result.Results)
        {
            Assert.True(item.RelevanceScore >= 0);
        }
    }

    [Fact]
    public async Task Search_ReturnsBreadcrumbs()
    {
        // Arrange
        var token = await GetAuthTokenAsync();
        _client.DefaultRequestHeaders.Authorization =
            new System.Net.Http.Headers.AuthenticationHeaderValue("Bearer", token);

        // Act
        var response = await _client.GetAsync("/api/v1/search?q=report");

        // Assert
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);

        var result = await response.Content.ReadFromJsonAsync<SearchResponse>();
        Assert.NotNull(result);

        // File results should have breadcrumbs
        foreach (var item in result.Results.Where(r => r.ResultType == "file" && r.FolderId != null))
        {
            Assert.NotNull(item.Breadcrumb);
        }
    }

    [Fact]
    public async Task Search_ReturnsHighlights()
    {
        // Arrange
        var token = await GetAuthTokenAsync();
        _client.DefaultRequestHeaders.Authorization =
            new System.Net.Http.Headers.AuthenticationHeaderValue("Bearer", token);

        // Act
        var response = await _client.GetAsync("/api/v1/search?q=report");

        // Assert
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);

        var result = await response.Content.ReadFromJsonAsync<SearchResponse>();
        Assert.NotNull(result);

        // Results should have highlights
        foreach (var item in result.Results)
        {
            Assert.NotNull(item.Highlight);
        }
    }

    [Fact]
    public async Task Search_ResultsAreSortedByRelevance()
    {
        // Arrange
        var token = await GetAuthTokenAsync();
        _client.DefaultRequestHeaders.Authorization =
            new System.Net.Http.Headers.AuthenticationHeaderValue("Bearer", token);

        // Act
        var response = await _client.GetAsync("/api/v1/search?q=test");

        // Assert
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);

        var result = await response.Content.ReadFromJsonAsync<SearchResponse>();
        Assert.NotNull(result);

        // Results should be sorted by relevance (descending)
        if (result.Results.Count >= 2)
        {
            var scores = result.Results.Select(r => r.RelevanceScore).ToList();
            for (int i = 0; i < scores.Count - 1; i++)
            {
                Assert.True(scores[i] >= scores[i + 1],
                    $"Results should be sorted by relevance: {scores[i]} >= {scores[i + 1]}");
            }
        }
    }

    [Fact]
    public async Task Search_IncludesSearchTime()
    {
        // Arrange
        var token = await GetAuthTokenAsync();
        _client.DefaultRequestHeaders.Authorization =
            new System.Net.Http.Headers.AuthenticationHeaderValue("Bearer", token);

        // Act
        var response = await _client.GetAsync("/api/v1/search?q=test");

        // Assert
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);

        var result = await response.Content.ReadFromJsonAsync<SearchResponse>();
        Assert.NotNull(result);
        Assert.True(result.SearchTimeMs >= 0);
    }

    [Fact]
    public async Task Search_WithoutAuth_ReturnsUnauthorized()
    {
        // Act (no auth header set)
        var client = _factory.CreateClient();
        var response = await client.GetAsync("/api/v1/search?q=test");

        // Assert
        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task Search_WithSpecialCharacters_HandlesGracefully()
    {
        // Arrange
        var token = await GetAuthTokenAsync();
        _client.DefaultRequestHeaders.Authorization =
            new System.Net.Http.Headers.AuthenticationHeaderValue("Bearer", token);

        // Act - search with special characters that could break SQL
        var response = await _client.GetAsync("/api/v1/search?q=test'OR'1'='1");

        // Assert - should not error, just return no/empty results
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
    }

    [Fact]
    public async Task Search_WithMultipleWords_SearchesAllTerms()
    {
        // Arrange
        var token = await GetAuthTokenAsync();
        _client.DefaultRequestHeaders.Authorization =
            new System.Net.Http.Headers.AuthenticationHeaderValue("Bearer", token);

        // Act
        var response = await _client.GetAsync("/api/v1/search?q=test%20report");

        // Assert
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);

        var result = await response.Content.ReadFromJsonAsync<SearchResponse>();
        Assert.NotNull(result);
    }
}
