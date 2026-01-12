using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using DMS.API.DTOs;
using DMS.API.Services;
using System.Security.Claims;

namespace DMS.API.Controllers;

/// <summary>
/// Controller for managing share links.
/// Enables sharing files and folders via secure, expirable links.
/// </summary>
[ApiController]
[Route("api/v1/share")]
public class ShareController : ControllerBase
{
    private readonly IShareService _shareService;
    private readonly ILogger<ShareController> _logger;

    public ShareController(IShareService shareService, ILogger<ShareController> logger)
    {
        _shareService = shareService;
        _logger = logger;
    }

    /// <summary>
    /// Gets the current user's ID from the JWT token.
    /// </summary>
    private Guid GetCurrentUserId()
    {
        var userIdClaim = User.FindFirst(ClaimTypes.NameIdentifier)?.Value
            ?? User.FindFirst("sub")?.Value;

        if (string.IsNullOrEmpty(userIdClaim) || !Guid.TryParse(userIdClaim, out var userId))
        {
            throw new UnauthorizedAccessException("Invalid user token");
        }
        return userId;
    }

    /// <summary>
    /// Gets the base URL for share links.
    /// </summary>
    private string GetBaseUrl()
    {
        var request = HttpContext.Request;
        return $"{request.Scheme}://{request.Host}";
    }

    /// <summary>
    /// Creates a new share link for a file or folder.
    /// </summary>
    /// <param name="request">Share link creation request</param>
    /// <returns>Created share link with URL</returns>
    [HttpPost]
    [Authorize]
    [ProducesResponseType(typeof(ShareLinkResponse), StatusCodes.Status201Created)]
    [ProducesResponseType(typeof(ErrorResponse), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    public async Task<ActionResult<ShareLinkResponse>> CreateShareLink([FromBody] CreateShareLinkRequest request)
    {
        try
        {
            var userId = GetCurrentUserId();
            var baseUrl = GetBaseUrl();
            var result = await _shareService.CreateShareLinkAsync(request, userId, baseUrl);
            return CreatedAtAction(nameof(GetShareLink), new { id = result.Id }, result);
        }
        catch (ArgumentException ex)
        {
            return BadRequest(new ErrorResponse { Error = new ErrorDetails { Code = "BAD_REQUEST", Message = ex.Message } });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error creating share link");
            return StatusCode(500, new ErrorResponse { Error = new ErrorDetails { Code = "INTERNAL_ERROR", Message = "Failed to create share link" } });
        }
    }

    /// <summary>
    /// Gets a share link by ID.
    /// </summary>
    /// <param name="id">Share link ID</param>
    /// <returns>Share link details</returns>
    [HttpGet("{id:guid}")]
    [Authorize]
    [ProducesResponseType(typeof(ShareLinkResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<ShareLinkResponse>> GetShareLink(Guid id)
    {
        try
        {
            var userId = GetCurrentUserId();
            var result = await _shareService.GetShareLinkAsync(id, userId);
            if (result == null)
                return NotFound(new ErrorResponse { Error = new ErrorDetails { Code = "NOT_FOUND", Message = "Share link not found" } });
            return Ok(result);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error getting share link {Id}", id);
            return StatusCode(500, new ErrorResponse { Error = new ErrorDetails { Code = "INTERNAL_ERROR", Message = "Failed to get share link" } });
        }
    }

    /// <summary>
    /// Gets all share links for a specific resource.
    /// </summary>
    /// <param name="resourceType">Resource type (file or folder)</param>
    /// <param name="resourceId">Resource ID</param>
    /// <returns>List of share links</returns>
    [HttpGet("resource/{resourceType}/{resourceId:guid}")]
    [Authorize]
    [ProducesResponseType(typeof(ShareLinksListResponse), StatusCodes.Status200OK)]
    public async Task<ActionResult<ShareLinksListResponse>> GetShareLinksForResource(string resourceType, Guid resourceId)
    {
        try
        {
            var userId = GetCurrentUserId();
            var result = await _shareService.GetShareLinksForResourceAsync(resourceType, resourceId, userId);
            return Ok(result);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error getting share links for {Type} {Id}", resourceType, resourceId);
            return StatusCode(500, new ErrorResponse { Error = new ErrorDetails { Code = "INTERNAL_ERROR", Message = "Failed to get share links" } });
        }
    }

    /// <summary>
    /// Gets all share links created by the current user.
    /// </summary>
    /// <returns>List of user's share links</returns>
    [HttpGet("my-links")]
    [Authorize]
    [ProducesResponseType(typeof(ShareLinksListResponse), StatusCodes.Status200OK)]
    public async Task<ActionResult<ShareLinksListResponse>> GetMyShareLinks()
    {
        try
        {
            var userId = GetCurrentUserId();
            var result = await _shareService.GetMyShareLinksAsync(userId);
            return Ok(result);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error getting user's share links");
            return StatusCode(500, new ErrorResponse { Error = new ErrorDetails { Code = "INTERNAL_ERROR", Message = "Failed to get share links" } });
        }
    }

    /// <summary>
    /// Updates a share link.
    /// </summary>
    /// <param name="id">Share link ID</param>
    /// <param name="request">Update request</param>
    /// <returns>Updated share link</returns>
    [HttpPatch("{id:guid}")]
    [Authorize]
    [ProducesResponseType(typeof(ShareLinkResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<ShareLinkResponse>> UpdateShareLink(Guid id, [FromBody] UpdateShareLinkRequest request)
    {
        try
        {
            var userId = GetCurrentUserId();
            var baseUrl = GetBaseUrl();
            var result = await _shareService.UpdateShareLinkAsync(id, request, userId, baseUrl);
            if (result == null)
                return NotFound(new ErrorResponse { Error = new ErrorDetails { Code = "NOT_FOUND", Message = "Share link not found" } });
            return Ok(result);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error updating share link {Id}", id);
            return StatusCode(500, new ErrorResponse { Error = new ErrorDetails { Code = "INTERNAL_ERROR", Message = "Failed to update share link" } });
        }
    }

    /// <summary>
    /// Deletes a share link.
    /// </summary>
    /// <param name="id">Share link ID</param>
    /// <returns>No content on success</returns>
    [HttpDelete("{id:guid}")]
    [Authorize]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> DeleteShareLink(Guid id)
    {
        try
        {
            var userId = GetCurrentUserId();
            var success = await _shareService.DeleteShareLinkAsync(id, userId);
            if (!success)
                return NotFound(new ErrorResponse { Error = new ErrorDetails { Code = "NOT_FOUND", Message = "Share link not found" } });
            return NoContent();
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error deleting share link {Id}", id);
            return StatusCode(500, new ErrorResponse { Error = new ErrorDetails { Code = "INTERNAL_ERROR", Message = "Failed to delete share link" } });
        }
    }

    /// <summary>
    /// Validates if a share token is valid (public endpoint).
    /// </summary>
    /// <param name="token">Share token</param>
    /// <returns>Validation result</returns>
    [HttpGet("validate/{token}")]
    [AllowAnonymous]
    [ProducesResponseType(typeof(object), StatusCodes.Status200OK)]
    public async Task<ActionResult> ValidateShareToken(string token)
    {
        try
        {
            var isValid = await _shareService.ValidateShareTokenAsync(token);
            return Ok(new { valid = isValid, requiresPassword = false });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error validating share token");
            return Ok(new { valid = false, requiresPassword = false });
        }
    }

    /// <summary>
    /// Accesses a shared resource via token (public endpoint).
    /// </summary>
    /// <param name="token">Share token</param>
    /// <param name="request">Access request (with optional password)</param>
    /// <returns>Shared resource details</returns>
    [HttpPost("access/{token}")]
    [AllowAnonymous]
    [ProducesResponseType(typeof(SharedResourceResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ErrorResponse), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<SharedResourceResponse>> AccessSharedResource(string token, [FromBody] AccessShareRequest? request)
    {
        try
        {
            var result = await _shareService.AccessSharedResourceAsync(token, request?.Password);
            if (result == null)
                return NotFound(new ErrorResponse { Error = new ErrorDetails { Code = "NOT_FOUND", Message = "Share link not found or invalid" } });
            return Ok(result);
        }
        catch (UnauthorizedAccessException ex)
        {
            return Unauthorized(new ErrorResponse { Error = new ErrorDetails { Code = "UNAUTHORIZED", Message = ex.Message } });
        }
        catch (InvalidOperationException ex)
        {
            return NotFound(new ErrorResponse { Error = new ErrorDetails { Code = "NOT_FOUND", Message = ex.Message } });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error accessing shared resource with token {Token}", token);
            return StatusCode(500, new ErrorResponse { Error = new ErrorDetails { Code = "INTERNAL_ERROR", Message = "Failed to access shared resource" } });
        }
    }

    /// <summary>
    /// Gets a download URL for a file in a shared folder (public endpoint).
    /// </summary>
    /// <param name="token">Share token</param>
    /// <param name="fileId">File ID within the shared folder</param>
    /// <param name="request">Access request (with optional password)</param>
    /// <returns>Download URL</returns>
    [HttpPost("access/{token}/files/{fileId:guid}/download")]
    [AllowAnonymous]
    [ProducesResponseType(typeof(object), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<ActionResult> GetSharedFileDownload(string token, Guid fileId, [FromBody] AccessShareRequest? request)
    {
        try
        {
            // First validate access to the share
            var sharedResource = await _shareService.AccessSharedResourceAsync(token, request?.Password);
            if (sharedResource == null)
                return NotFound(new ErrorResponse { Error = new ErrorDetails { Code = "NOT_FOUND", Message = "Share link not found or invalid" } });

            // Check permission
            if (sharedResource.Permission != "download" && sharedResource.Permission != "edit")
                return Unauthorized(new ErrorResponse { Error = new ErrorDetails { Code = "FORBIDDEN", Message = "Download not permitted" } });

            // If sharing a folder, verify the file is in it
            if (sharedResource.Folder != null)
            {
                var fileInFolder = sharedResource.Folder.Files.Any(f => f.Id == fileId);
                if (!fileInFolder)
                    return NotFound(new ErrorResponse { Error = new ErrorDetails { Code = "NOT_FOUND", Message = "File not found in shared folder" } });
            }

            // The download URL is already included in the shared resource for files
            return Ok(new { downloadUrl = sharedResource.DownloadUrl });
        }
        catch (UnauthorizedAccessException ex)
        {
            return Unauthorized(new ErrorResponse { Error = new ErrorDetails { Code = "UNAUTHORIZED", Message = ex.Message } });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error getting download for shared file");
            return StatusCode(500, new ErrorResponse { Error = new ErrorDetails { Code = "INTERNAL_ERROR", Message = "Failed to get download URL" } });
        }
    }
}
