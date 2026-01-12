using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using DMS.API.DTOs;
using DMS.API.Services;

namespace DMS.API.Controllers;

/// <summary>
/// Controller for file upload and download operations.
/// All endpoints require JWT authentication.
/// </summary>
[ApiController]
[Route("api/v1/[controller]")]
[Authorize]
public class FilesController : ControllerBase
{
    private readonly IFileService _fileService;
    private readonly ILogger<FilesController> _logger;

    public FilesController(IFileService fileService, ILogger<FilesController> logger)
    {
        _fileService = fileService;
        _logger = logger;
    }

    /// <summary>
    /// Initiates a file upload and returns a presigned URL.
    /// </summary>
    /// <remarks>
    /// Use the returned presigned URL to upload the file directly to MinIO.
    /// After upload completes, call POST /api/v1/files/confirm to finalize.
    /// </remarks>
    [HttpPost("upload")]
    [ProducesResponseType(typeof(FileUploadResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ErrorResponse), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    public async Task<IActionResult> InitiateUpload([FromBody] FileUploadRequest request)
    {
        var userId = GetUserId();
        if (userId == null)
        {
            return Unauthorized();
        }

        _logger.LogInformation("Upload initiated by user {UserId} for file: {FileName}", userId, request.FileName);

        try
        {
            var response = await _fileService.InitiateUploadAsync(request, userId.Value);
            return Ok(response);
        }
        catch (ArgumentException ex)
        {
            _logger.LogWarning("Upload validation failed: {Error}", ex.Message);
            return BadRequest(new ErrorResponse
            {
                Error = new ErrorDetails
                {
                    Code = "VALIDATION_ERROR",
                    Message = ex.Message
                }
            });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Failed to initiate upload for file: {FileName}", request.FileName);
            return StatusCode(500, new ErrorResponse
            {
                Error = new ErrorDetails
                {
                    Code = "INTERNAL_ERROR",
                    Message = "Failed to initiate file upload"
                }
            });
        }
    }

    /// <summary>
    /// Confirms that a file upload has completed successfully.
    /// </summary>
    /// <remarks>
    /// Call this endpoint after uploading the file to the presigned URL.
    /// This verifies the file exists in storage and updates the file record.
    /// </remarks>
    [HttpPost("confirm")]
    [ProducesResponseType(typeof(FileMetadataResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ErrorResponse), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> ConfirmUpload([FromBody] FileConfirmRequest request)
    {
        var userId = GetUserId();
        if (userId == null)
        {
            return Unauthorized();
        }

        _logger.LogInformation("Upload confirmation by user {UserId} for file: {FileId}", userId, request.FileId);

        try
        {
            var response = await _fileService.ConfirmUploadAsync(request.FileId, userId.Value);
            return Ok(response);
        }
        catch (ArgumentException ex)
        {
            return NotFound(new ErrorResponse
            {
                Error = new ErrorDetails
                {
                    Code = "NOT_FOUND",
                    Message = ex.Message
                }
            });
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(new ErrorResponse
            {
                Error = new ErrorDetails
                {
                    Code = "UPLOAD_NOT_COMPLETE",
                    Message = ex.Message
                }
            });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Failed to confirm upload for file: {FileId}", request.FileId);
            return StatusCode(500, new ErrorResponse
            {
                Error = new ErrorDetails
                {
                    Code = "INTERNAL_ERROR",
                    Message = "Failed to confirm file upload"
                }
            });
        }
    }

    /// <summary>
    /// Gets a presigned URL for downloading a file.
    /// </summary>
    [HttpGet("{id}/download")]
    [ProducesResponseType(typeof(FileDownloadResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetDownloadUrl(Guid id)
    {
        var userId = GetUserId();
        if (userId == null)
        {
            return Unauthorized();
        }

        _logger.LogInformation("Download requested by user {UserId} for file: {FileId}", userId, id);

        try
        {
            var response = await _fileService.GetDownloadUrlAsync(id, userId.Value);
            return Ok(response);
        }
        catch (ArgumentException ex)
        {
            return NotFound(new ErrorResponse
            {
                Error = new ErrorDetails
                {
                    Code = "NOT_FOUND",
                    Message = ex.Message
                }
            });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Failed to generate download URL for file: {FileId}", id);
            return StatusCode(500, new ErrorResponse
            {
                Error = new ErrorDetails
                {
                    Code = "INTERNAL_ERROR",
                    Message = "Failed to generate download URL"
                }
            });
        }
    }

    /// <summary>
    /// Gets a paginated list of files with optional filters.
    /// </summary>
    /// <remarks>
    /// Supports filtering by folder, file type, search term, and date range.
    /// Supports sorting by name, date, size, or type.
    /// </remarks>
    [HttpGet]
    [ProducesResponseType(typeof(FileListResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    public async Task<IActionResult> GetFiles([FromQuery] FileListRequest request)
    {
        var userId = GetUserId();
        if (userId == null)
        {
            return Unauthorized();
        }

        _logger.LogInformation(
            "File list requested by user {UserId} - FolderId: {FolderId}, FileType: {FileType}, Search: {Search}, Page: {Page}",
            userId, request.FolderId, request.FileType, request.SearchTerm, request.Page);

        try
        {
            var response = await _fileService.GetFilesAsync(request, userId.Value);
            return Ok(response);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Failed to get file list");
            return StatusCode(500, new ErrorResponse
            {
                Error = new ErrorDetails
                {
                    Code = "INTERNAL_ERROR",
                    Message = "Failed to retrieve file list"
                }
            });
        }
    }

    /// <summary>
    /// Gets file metadata by ID.
    /// </summary>
    [HttpGet("{id}")]
    [ProducesResponseType(typeof(FileMetadataResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetFile(Guid id)
    {
        var userId = GetUserId();
        if (userId == null)
        {
            return Unauthorized();
        }

        var file = await _fileService.GetFileByIdAsync(id, userId.Value);
        if (file == null)
        {
            return NotFound(new ErrorResponse
            {
                Error = new ErrorDetails
                {
                    Code = "NOT_FOUND",
                    Message = $"File with ID '{id}' not found"
                }
            });
        }

        return Ok(file);
    }

    /// <summary>
    /// Gets all files in a folder.
    /// </summary>
    [HttpGet("folder/{folderId}")]
    [ProducesResponseType(typeof(IEnumerable<FileMetadataResponse>), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    public async Task<IActionResult> GetFilesByFolder(Guid folderId)
    {
        var userId = GetUserId();
        if (userId == null)
        {
            return Unauthorized();
        }

        var files = await _fileService.GetFilesByFolderAsync(folderId, userId.Value);
        return Ok(files);
    }

    /// <summary>
    /// Deletes a file.
    /// </summary>
    [HttpDelete("{id}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> DeleteFile(Guid id)
    {
        var userId = GetUserId();
        if (userId == null)
        {
            return Unauthorized();
        }

        _logger.LogInformation("Delete requested by user {UserId} for file: {FileId}", userId, id);

        var deleted = await _fileService.DeleteFileAsync(id, userId.Value);
        if (!deleted)
        {
            return NotFound(new ErrorResponse
            {
                Error = new ErrorDetails
                {
                    Code = "NOT_FOUND",
                    Message = $"File with ID '{id}' not found"
                }
            });
        }

        return NoContent();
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
