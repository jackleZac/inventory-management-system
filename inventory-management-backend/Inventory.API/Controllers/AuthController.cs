using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;

using BCrypt.Net;

using Inventory.API.Data;
using Inventory.API.DTOs.Auth;
using Inventory.API.Models;
using Inventory.API.Services;

using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using Microsoft.AspNetCore.RateLimiting;

namespace Inventory.API.Controllers;

[ApiController]
[Route("api/auth")]
public class AuthController : ControllerBase
{
    private readonly ApplicationDbContext _context;
    private readonly IConfiguration _configuration;
    private readonly UserTokenService _tokens;
    private readonly IEmailSender _email;

    public AuthController(
        ApplicationDbContext context,
        IConfiguration configuration,
        UserTokenService tokens,
        IEmailSender email)
    {
        _context = context;
        _configuration = configuration;
        _tokens = tokens;
        _email = email;
    }

    [HttpPost("login")]
    [AllowAnonymous]
    public async Task<IActionResult> Login(
        [FromBody] LoginRequest request)
    {
        var normalizedUsername =
            request.Username.Trim().ToUpperInvariant();

        var user = await _context.AuthUsers
            .FirstOrDefaultAsync(
                u => u.NormalizedUsername == normalizedUsername);

        if (user == null ||
            !BCrypt.Net.BCrypt.Verify(request.Password, user.PasswordHash))
        {
            return Unauthorized(new
            {
                message = "Invalid username or password."
            });
        }

        if (!user.IsActive)
        {
            return StatusCode(StatusCodes.Status403Forbidden,
                new { message = "This account has been deactivated." });
        }

        var tenant = await _context.Tenants.AsNoTracking()
            .FirstOrDefaultAsync(t => t.Id == user.TenantId);

        if (tenant == null)
        {
            return StatusCode(StatusCodes.Status403Forbidden,
                new { message = "This account is suspended." });
        }

        if (tenant.Status == TenantStatus.PendingPayment)
        {
            return StatusCode(StatusCodes.Status403Forbidden,
                new { code = "payment_required", message = "Payment has not been completed for this account." });
        }

        if (tenant.Status != TenantStatus.Active)
        {
            return StatusCode(StatusCodes.Status403Forbidden,
                new { message = "This account is suspended." });
        }

        var token = GenerateJwtToken(user);

        return Ok(new AuthResponse
        {
            Token = token,
            Username = user.Username,
            Role = user.Role,
            IsAdmin = user.Role == "Admin",
        });
    }

    private string GenerateJwtToken(AuthUser user)
    {
        var key = _configuration["Jwt:Key"]
            ?? throw new InvalidOperationException(
                "JWT signing key is not configured.");

        var issuer = _configuration["Jwt:Issuer"]
            ?? throw new InvalidOperationException(
                "JWT issuer is not configured.");

        var audience = _configuration["Jwt:Audience"]
            ?? throw new InvalidOperationException(
                "JWT audience is not configured.");

        var expiresMinutes = int.Parse(
            _configuration["Jwt:ExpiresMinutes"] ?? "60");

        var claims = new[]
        {
            new Claim(
                ClaimTypes.NameIdentifier,
                user.Id.ToString()),

            new Claim(
                ClaimTypes.Name,
                user.Username),

            new Claim(
                ClaimTypes.Role,
                user.Role),

            new Claim(
                "tenant_id", 
                user.TenantId.ToString())
        };

        var securityKey = new SymmetricSecurityKey(
            Encoding.UTF8.GetBytes(key));

        var credentials = new SigningCredentials(
            securityKey,
            SecurityAlgorithms.HmacSha256);

        var token = new JwtSecurityToken(
            issuer: issuer,
            audience: audience,
            claims: claims,
            expires: DateTime.UtcNow.AddMinutes(expiresMinutes),
            signingCredentials: credentials);

        return new JwtSecurityTokenHandler()
            .WriteToken(token);
    }

    [HttpPost("forgot-password")]
    [AllowAnonymous]
    [EnableRateLimiting("auth-email")]
    public async Task<IActionResult> ForgotPassword([FromBody] ForgotPasswordRequest request)
    {
        var normalized = request.Email.Trim().ToUpperInvariant();
        var user = await _context.AuthUsers
            .FirstOrDefaultAsync(u => u.NormalizedEmail == normalized && u.IsActive);

        if (user != null)
        {
            // At most one reset email per minute per user, so this can't be used to spam someone.
            var recent = await _context.UserTokens.AnyAsync(t =>
                t.UserId == user.Id &&
                t.Purpose == TokenPurpose.PasswordReset &&
                t.CreatedAt > DateTimeOffset.UtcNow.AddMinutes(-1));

            if (!recent)
            {
                var token = await _tokens.IssueAsync(user.Id, TokenPurpose.PasswordReset, TimeSpan.FromHours(1));
                var link = _tokens.Link("/reset-password", token);

                _email.Enqueue(new EmailMessage(
                    user.Email,
                    "Reset your password",
                    $"Hi {user.Username},\n\nUse this link to choose a new password. It expires in 1 hour:\n\n{link}\n\n" +
                    "If you didn't ask for this, you can ignore this email."));
            }
        }

        // Same answer whether or not the email exists.
        return Ok(new { message = "If that email is registered, we've sent a link to reset the password." });
    }

    // Used by both "reset password" and "accept invite" links.
    [HttpPost("set-password")]
    [AllowAnonymous]
    [EnableRateLimiting("auth-email")]
    public async Task<IActionResult> SetPassword([FromBody] SetPasswordRequest request)
    {
        var invalid = BadRequest(new { message = "This link is invalid or has expired." });

        var hash = UserTokenService.Hash(request.Token.Trim());
        var now = DateTimeOffset.UtcNow;

        var token = await _context.UserTokens.FirstOrDefaultAsync(t =>
            t.TokenHash == hash && t.UsedAt == null && t.ExpiresAt > now);
        if (token == null) return invalid;

        var user = await _context.AuthUsers.FirstOrDefaultAsync(u => u.Id == token.UserId);
        if (user == null) return invalid;

        user.PasswordHash = BCrypt.Net.BCrypt.HashPassword(request.NewPassword);
        user.IsInvitePending = false;

        // Retire every outstanding link for this user, including this one.
        var outstanding = await _context.UserTokens
            .Where(t => t.UserId == user.Id && t.UsedAt == null)
            .ToListAsync();
        foreach (var t in outstanding) t.UsedAt = now;

        await _context.SaveChangesAsync();
        return Ok(new { message = "Your password has been set. You can log in now." });
    }

    [HttpPost("change-password")]
    [Authorize(Policy = "TenantUser")]
    public async Task<IActionResult> ChangePassword([FromBody] ChangePasswordRequest request)
    {
        if (!Guid.TryParse(User.FindFirstValue(ClaimTypes.NameIdentifier), out var userId))
            return Unauthorized();

        var user = await _context.AuthUsers.FirstOrDefaultAsync(u => u.Id == userId);

        // 400, not 401, so the app doesn't treat a typo as an expired session.
        if (user == null || !BCrypt.Net.BCrypt.Verify(request.CurrentPassword, user.PasswordHash))
            return BadRequest(new { message = "Current password is incorrect." });

        user.PasswordHash = BCrypt.Net.BCrypt.HashPassword(request.NewPassword);
        await _context.SaveChangesAsync();
        return NoContent();
    }
}
