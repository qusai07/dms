using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using DMS.API.DTOs;
using DMS.API.Services;

namespace DMS.API.Controllers;

/// <summary>
/// Controller for search operations.
/// Provides full-text search across files and folders.
/// </summary>
[ApiController]
[Route("api/v1/[controller]")]
[Authorize]
public class SearchController : ControllerBase
{
    private readonly ISearchService _searchService;
    private readonly ILogger<SearchController> _logger;

    public SearchController(ISearchService searchService, ILogger<SearchController> logger)
    {
        _searchService = searchService;
        _logger = logger;
    }

    /// <summary>
    /// Searches files and folders using full-text search.
    /// </summary>
    /// <remarks>
    /// Uses PostgreSQL tsvector for efficient full-text search.
    /// Supports filtering by folder scope, file type, and date range.
    /// Returns results sorted by relevance score.
    ///
    /// Example queries:
    /// - GET /api/v1/search?q=report
    /// - GET /api/v1/search?q=budget&amp;type=spreadsheet
    /// - GET /api/v1/search?q=project&amp;folderId=xxx&amp;dateFrom=2024-01-01
    /// </remarks>
    /// <param name="request">Search parameters</param>
    /// <returns>Paginated search results with relevance scores</returns>
    [HttpGet]
    [ProducesResponseType(typeof(SearchResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ErrorResponse), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    public async Task<IActionResult> Search([FromQuery] SearchRequest request)
    {
        var userId = GetUserId();
        if (userId == null)
        {
            return Unauthorized();
        }

        // Validate query
        if (string.IsNullOrWhiteSpace(request.Q))
        {
            return BadRequest(new ErrorResponse
            {
                Error = new ErrorDetails
                {
                    Code = "INVALID_QUERY",
                    Message = "Search query is required"
                }
            });
        }

        if (request.Q.Length < 2)
        {
            return BadRequest(new ErrorResponse
            {
                Error = new ErrorDetails
                {
                    Code = "INVALID_QUERY",
                    Message = "Search query must be at least 2 characters"
                }
            });
        }

        _logger.LogInformation(
            "Search requested by user {UserId}: q={Query}, folderId={FolderId}, type={Type}, page={Page}",
            userId, request.Q, request.FolderId, request.Type, request.Page);

        try
        {
            var response = await _searchService.SearchAsync(request, userId.Value);
            return Ok(response);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Search failed for query: {Query}", request.Q);
            return StatusCode(500, new ErrorResponse
            {
                Error = new ErrorDetails
                {
                    Code = "SEARCH_ERROR",
                    Message = "An error occurred while searching. Please try again."
                }
            });
        }
    }

    private Guid? GetUserId()
    {
        var userIdClaim = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
        if (string.IsNullOrEmpty(userIdClaim) || !Guid.TryParse(userIdClaim, out var userId))
        {
            return null;
        }
        return userId;
    }
}
