using System.Security.Claims;
using System.Text.Json;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using DMS.API.Data;
using DMS.API.DTOs;

namespace DMS.API.Controllers;

/// <summary>
/// Users controller for user-related operations.
/// Endpoints: GET /users/me
/// </summary>
[ApiController]
[Route("api/v1/users")]
[Authorize] // All endpoints require authentication
public class UsersController : ControllerBase
{
    private readonly DmsDbContext _context;
    private readonly ILogger<UsersController> _logger;

    public UsersController(DmsDbContext context, ILogger<UsersController> logger)
    {
        _context = context;
        _logger = logger;
    }

    /// <summary>
    /// Get current authenticated user's information.
    /// </summary>
    /// <returns>User info including id, email, full_name, role, and preferences</returns>
    [HttpGet("me")]
    [ProducesResponseType(typeof(UserInfo), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ErrorResponse), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ErrorResponse), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetCurrentUser()
    {
        // Get user ID from JWT claims
        var userIdClaim = User.FindFirst(ClaimTypes.NameIdentifier)
            ?? User.FindFirst("sub");

        if (userIdClaim == null || !Guid.TryParse(userIdClaim.Value, out var userId))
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

        var user = await _context.Users.FindAsync(userId);

        if (user == null)
        {
            return NotFound(new ErrorResponse
            {
                Error = new ErrorDetails
                {
                    Code = "NOT_FOUND",
                    Message = "User not found"
                }
            });
        }

        if (!user.IsActive)
        {
            return Unauthorized(new ErrorResponse
            {
                Error = new ErrorDetails
                {
                    Code = "UNAUTHORIZED",
                    Message = "Account is deactivated"
                }
            });
        }

        // Parse preferences
        UserPreferences? preferences = null;
        try
        {
            preferences = JsonSerializer.Deserialize<UserPreferences>(user.Preferences,
                new JsonSerializerOptions { PropertyNameCaseInsensitive = true });
        }
        catch
        {
            preferences = new UserPreferences();
        }

        return Ok(new UserInfo
        {
            Id = user.Id,
            Email = user.Email,
            FullName = user.FullName,
            Role = user.Role,
            Preferences = preferences
        });
    }
}
