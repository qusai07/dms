using Microsoft.AspNetCore.Mvc;
using DMS.API.DTOs;
using DMS.API.Services;

namespace DMS.API.Controllers;

/// <summary>
/// Authentication controller for login and token refresh.
/// Endpoints: POST /auth/login, POST /auth/refresh
/// </summary>
[ApiController]
[Route("api/v1/auth")]
public class AuthController : ControllerBase
{
    private readonly IAuthService _authService;
    private readonly ILogger<AuthController> _logger;

    public AuthController(IAuthService authService, ILogger<AuthController> logger)
    {
        _authService = authService;
        _logger = logger;
    }

    /// <summary>
    /// Authenticate user and get JWT tokens.
    /// </summary>
    /// <param name="request">Login credentials (email and password)</param>
    /// <returns>Access token, refresh token, and user info</returns>
    [HttpPost("login")]
    [ProducesResponseType(typeof(TokenResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ErrorResponse), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ErrorResponse), StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> Login([FromBody] LoginRequest request)
    {
        _logger.LogInformation("Login attempt for email: {Email}", request.Email);

        var (user, error) = await _authService.ValidateUserAsync(request.Email, request.Password);

        if (user == null)
        {
            _logger.LogWarning("Login failed for email: {Email}. Reason: {Error}", request.Email, error);

            return Unauthorized(new ErrorResponse
            {
                Error = new ErrorDetails
                {
                    Code = "UNAUTHORIZED",
                    Message = error ?? "Invalid credentials"
                }
            });
        }

        // Update last login timestamp
        await _authService.UpdateLastLoginAsync(user.Id);

        // Generate tokens
        var tokenResponse = await _authService.GenerateTokensAsync(user);

        _logger.LogInformation("Login successful for user: {UserId}", user.Id);

        return Ok(tokenResponse);
    }

    /// <summary>
    /// Refresh access token using a valid refresh token.
    /// </summary>
    /// <param name="request">Refresh token</param>
    /// <returns>New access token and refresh token</returns>
    [HttpPost("refresh")]
    [ProducesResponseType(typeof(TokenResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ErrorResponse), StatusCodes.Status401Unauthorized)]
    public async Task<IActionResult> Refresh([FromBody] RefreshRequest request)
    {
        var (user, error) = await _authService.RefreshTokenAsync(request.RefreshToken);

        if (user == null)
        {
            return Unauthorized(new ErrorResponse
            {
                Error = new ErrorDetails
                {
                    Code = "UNAUTHORIZED",
                    Message = error ?? "Invalid refresh token"
                }
            });
        }

        // Generate new tokens
        var tokenResponse = await _authService.GenerateTokensAsync(user);

        _logger.LogInformation("Token refreshed for user: {UserId}", user.Id);

        return Ok(tokenResponse);
    }
}
