using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using DMS.API.DTOs;
using DMS.API.Services;

namespace DMS.API.Controllers;

/// <summary>
/// Folders controller for folder CRUD operations.
/// All endpoints require JWT authentication.
/// </summary>
[ApiController]
[Route("api/v1/folders")]
[Authorize]
public class FoldersController : ControllerBase
{
    private readonly IFolderService _folderService;
    private readonly ILogger<FoldersController> _logger;

    public FoldersController(IFolderService folderService, ILogger<FoldersController> logger)
    {
        _folderService = folderService;
        _logger = logger;
    }

    /// <summary>
    /// List folders with optional parent filter.
    /// GET /api/v1/folders?parent_id={id}&page=1&per_page=50
    /// </summary>
    /// <param name="parent_id">Filter by parent folder ID. Omit for root folders.</param>
    /// <param name="page">Page number (default: 1)</param>
    /// <param name="per_page">Items per page (default: 50, max: 100)</param>
    [HttpGet]
    [ProducesResponseType(typeof(FolderListResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ErrorResponse), StatusCodes.Status401Unauthorized)]
    public async Task<IActionResult> GetFolders(
        [FromQuery] Guid? parent_id = null,
        [FromQuery] int page = 1,
        [FromQuery] int per_page = 50)
    {
        // Validate pagination
        if (page < 1) page = 1;
        if (per_page < 1) per_page = 50;
        if (per_page > 100) per_page = 100;

        var (result, error) = await _folderService.GetFoldersAsync(parent_id, page, per_page);

        if (error != null)
        {
            return StatusCode(500, new ErrorResponse
            {
                Error = new ErrorDetails
                {
                    Code = "INTERNAL_ERROR",
                    Message = error
                }
            });
        }

        return Ok(result);
    }

    /// <summary>
    /// Get folder details by ID.
    /// GET /api/v1/folders/{id}
    /// </summary>
    [HttpGet("{id:guid}")]
    [ProducesResponseType(typeof(FolderResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ErrorResponse), StatusCodes.Status404NotFound)]
    [ProducesResponseType(typeof(ErrorResponse), StatusCodes.Status401Unauthorized)]
    public async Task<IActionResult> GetFolder(Guid id)
    {
        var (result, error) = await _folderService.GetFolderByIdAsync(id);

        if (error != null)
        {
            return NotFound(new ErrorResponse
            {
                Error = new ErrorDetails
                {
                    Code = "NOT_FOUND",
                    Message = error
                }
            });
        }

        return Ok(result);
    }

    /// <summary>
    /// Create a new folder.
    /// POST /api/v1/folders
    /// </summary>
    [HttpPost]
    [ProducesResponseType(typeof(FolderResponse), StatusCodes.Status201Created)]
    [ProducesResponseType(typeof(ErrorResponse), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ErrorResponse), StatusCodes.Status401Unauthorized)]
    public async Task<IActionResult> CreateFolder([FromBody] CreateFolderRequest request)
    {
        // Get current user ID from JWT
        var userId = GetCurrentUserId();
        if (userId == null)
        {
            return Unauthorized(new ErrorResponse
            {
                Error = new ErrorDetails
                {
                    Code = "UNAUTHORIZED",
                    Message = "Invalid token"
                }
            });
        }

        var (result, error) = await _folderService.CreateFolderAsync(request, userId.Value);

        if (error != null)
        {
            // Determine if it's a validation error or server error
            if (error.Contains("not found"))
            {
                return BadRequest(new ErrorResponse
                {
                    Error = new ErrorDetails
                    {
                        Code = "INVALID_INPUT",
                        Message = error
                    }
                });
            }

            return StatusCode(500, new ErrorResponse
            {
                Error = new ErrorDetails
                {
                    Code = "INTERNAL_ERROR",
                    Message = error
                }
            });
        }

        return CreatedAtAction(nameof(GetFolder), new { id = result!.Id }, result);
    }

    /// <summary>
    /// Update folder name, color, or metadata.
    /// PATCH /api/v1/folders/{id}
    /// </summary>
    [HttpPatch("{id:guid}")]
    [ProducesResponseType(typeof(FolderResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ErrorResponse), StatusCodes.Status404NotFound)]
    [ProducesResponseType(typeof(ErrorResponse), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ErrorResponse), StatusCodes.Status401Unauthorized)]
    public async Task<IActionResult> UpdateFolder(Guid id, [FromBody] UpdateFolderRequest request)
    {
        var (result, error) = await _folderService.UpdateFolderAsync(id, request);

        if (error != null)
        {
            if (error.Contains("not found"))
            {
                return NotFound(new ErrorResponse
                {
                    Error = new ErrorDetails
                    {
                        Code = "NOT_FOUND",
                        Message = error
                    }
                });
            }

            return StatusCode(500, new ErrorResponse
            {
                Error = new ErrorDetails
                {
                    Code = "INTERNAL_ERROR",
                    Message = error
                }
            });
        }

        return Ok(result);
    }

    /// <summary>
    /// Delete folder and all children (cascade).
    /// DELETE /api/v1/folders/{id}
    /// </summary>
    [HttpDelete("{id:guid}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(typeof(ErrorResponse), StatusCodes.Status404NotFound)]
    [ProducesResponseType(typeof(ErrorResponse), StatusCodes.Status401Unauthorized)]
    public async Task<IActionResult> DeleteFolder(Guid id)
    {
        var (success, error) = await _folderService.DeleteFolderAsync(id);

        if (!success)
        {
            if (error?.Contains("not found") == true)
            {
                return NotFound(new ErrorResponse
                {
                    Error = new ErrorDetails
                    {
                        Code = "NOT_FOUND",
                        Message = error
                    }
                });
            }

            return StatusCode(500, new ErrorResponse
            {
                Error = new ErrorDetails
                {
                    Code = "INTERNAL_ERROR",
                    Message = error ?? "Failed to delete folder"
                }
            });
        }

        return NoContent();
    }

    /// <summary>
    /// Get breadcrumb path from root to folder.
    /// GET /api/v1/folders/{id}/breadcrumb
    /// </summary>
    [HttpGet("{id:guid}/breadcrumb")]
    [ProducesResponseType(typeof(BreadcrumbResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ErrorResponse), StatusCodes.Status404NotFound)]
    [ProducesResponseType(typeof(ErrorResponse), StatusCodes.Status401Unauthorized)]
    public async Task<IActionResult> GetBreadcrumb(Guid id)
    {
        var (result, error) = await _folderService.GetBreadcrumbAsync(id);

        if (error != null)
        {
            return NotFound(new ErrorResponse
            {
                Error = new ErrorDetails
                {
                    Code = "NOT_FOUND",
                    Message = error
                }
            });
        }

        return Ok(result);
    }

    /// <summary>
    /// Extract user ID from JWT claims.
    /// </summary>
    private Guid? GetCurrentUserId()
    {
        var userIdClaim = User.FindFirst(ClaimTypes.NameIdentifier)
            ?? User.FindFirst("sub");

        if (userIdClaim != null && Guid.TryParse(userIdClaim.Value, out var userId))
        {
            return userId;
        }

        return null;
    }
}
