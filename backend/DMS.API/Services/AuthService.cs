using Microsoft.EntityFrameworkCore;
using DMS.API.Data;
using DMS.API.DTOs;
using DMS.API.Entities;
using System.Text.Json;

namespace DMS.API.Services;

/// <summary>
/// Service for authentication operations.
/// Handles login, token refresh, and password verification.
/// </summary>
public interface IAuthService
{
    Task<(User? user, string? error)> ValidateUserAsync(string email, string password);
    Task<TokenResponse> GenerateTokensAsync(User user);
    Task<(User? user, string? error)> RefreshTokenAsync(string refreshToken);
    Task UpdateLastLoginAsync(Guid userId);
}

public class AuthService : IAuthService
{
    private readonly DmsDbContext _context;
    private readonly IJwtService _jwtService;
    private readonly IConfiguration _configuration;

    // In-memory store for refresh tokens (use Redis/DB in production)
    private static readonly Dictionary<string, RefreshTokenInfo> _refreshTokens = new();

    public AuthService(DmsDbContext context, IJwtService jwtService, IConfiguration configuration)
    {
        _context = context;
        _jwtService = jwtService;
        _configuration = configuration;
    }

    /// <summary>
    /// Validates user credentials.
    /// Returns user if valid, or error message if invalid.
    /// </summary>
    public async Task<(User? user, string? error)> ValidateUserAsync(string email, string password)
    {
        var user = await _context.Users
            .FirstOrDefaultAsync(u => u.Email.ToLower() == email.ToLower());

        if (user == null)
        {
            return (null, "Invalid email or password");
        }

        if (!user.IsActive)
        {
            return (null, "Account is deactivated");
        }

        // Verify password using BCrypt
        // Note: The seed data uses PostgreSQL's crypt() function with bcrypt,
        // which is compatible with BCrypt.Net
        if (!BCrypt.Net.BCrypt.Verify(password, user.PasswordHash))
        {
            return (null, "Invalid email or password");
        }

        return (user, null);
    }

    /// <summary>
    /// Generates access and refresh tokens for a user.
    /// </summary>
    public Task<TokenResponse> GenerateTokensAsync(User user)
    {
        var accessToken = _jwtService.GenerateAccessToken(user);
        var refreshToken = _jwtService.GenerateRefreshToken();
        var expiresMinutes = int.Parse(_configuration["Jwt:AccessTokenExpirationMinutes"] ?? "30");
        var refreshExpirationDays = int.Parse(_configuration["Jwt:RefreshTokenExpirationDays"] ?? "7");

        // Store refresh token (in production, store in database or Redis)
        _refreshTokens[refreshToken] = new RefreshTokenInfo
        {
            UserId = user.Id,
            ExpiresAt = DateTime.UtcNow.AddDays(refreshExpirationDays)
        };

        // Parse user preferences
        UserPreferences? preferences = null;
        try
        {
            preferences = JsonSerializer.Deserialize<UserPreferences>(user.Preferences,
                new JsonSerializerOptions { PropertyNameCaseInsensitive = true });
        }
        catch
        {
            // Use default preferences if parsing fails
            preferences = new UserPreferences();
        }

        return Task.FromResult(new TokenResponse
        {
            AccessToken = accessToken,
            RefreshToken = refreshToken,
            TokenType = "Bearer",
            ExpiresIn = expiresMinutes * 60, // Convert to seconds
            User = new UserInfo
            {
                Id = user.Id,
                Email = user.Email,
                FullName = user.FullName,
                Role = user.Role,
                Preferences = preferences
            }
        });
    }

    /// <summary>
    /// Validates a refresh token and returns a new token pair.
    /// </summary>
    public async Task<(User? user, string? error)> RefreshTokenAsync(string refreshToken)
    {
        if (!_refreshTokens.TryGetValue(refreshToken, out var tokenInfo))
        {
            return (null, "Invalid refresh token");
        }

        if (tokenInfo.ExpiresAt < DateTime.UtcNow)
        {
            _refreshTokens.Remove(refreshToken);
            return (null, "Refresh token expired");
        }

        var user = await _context.Users.FindAsync(tokenInfo.UserId);
        if (user == null || !user.IsActive)
        {
            _refreshTokens.Remove(refreshToken);
            return (null, "User not found or inactive");
        }

        // Remove old refresh token
        _refreshTokens.Remove(refreshToken);

        return (user, null);
    }

    /// <summary>
    /// Updates the user's last login timestamp.
    /// </summary>
    public async Task UpdateLastLoginAsync(Guid userId)
    {
        var user = await _context.Users.FindAsync(userId);
        if (user != null)
        {
            user.LastLoginAt = DateTime.UtcNow;
            await _context.SaveChangesAsync();
        }
    }

    private class RefreshTokenInfo
    {
        public Guid UserId { get; set; }
        public DateTime ExpiresAt { get; set; }
    }
}
