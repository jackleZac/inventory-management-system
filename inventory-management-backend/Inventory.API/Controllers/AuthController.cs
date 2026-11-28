using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;

using BCrypt.Net;

using Inventory.API.Data;
using Inventory.API.DTOs.Auth;
using Inventory.API.Models;

using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;

namespace Inventory.API.Controllers;

[ApiController]
[Route("api/auth")]
public class AuthController : ControllerBase
{
    private readonly ApplicationDbContext _context;
    private readonly IConfiguration _configuration;

    public AuthController(
        ApplicationDbContext context,
        IConfiguration configuration)
    {
        _context = context;
        _configuration = configuration;
    }

    [HttpPost("register")]
    public async Task<IActionResult> Register(
        [FromBody] RegisterRequest request)
    {
        var username = request.Username.Trim();
        var email = request.Email.Trim();

        var normalizedUsername = username.ToUpperInvariant();
        var normalizedEmail = email.ToUpperInvariant();

        var usernameExists = await _context.AuthUsers
            .AnyAsync(u => u.NormalizedUsername == normalizedUsername);

        if (usernameExists)
        {
            return Conflict(new
            {
                message = "Username is already taken."
            });
        }

        var emailExists = await _context.AuthUsers
            .AnyAsync(u => u.NormalizedEmail == normalizedEmail);

        if (emailExists)
        {
            return Conflict(new
            {
                message = "Email is already registered."
            });
        }

        var user = new AuthUser
        {
            Username = username,
            NormalizedUsername = normalizedUsername,

            Email = email,
            NormalizedEmail = normalizedEmail,

            PasswordHash = BCrypt.Net.BCrypt.HashPassword(request.Password),

            // Public registration always creates a normal user.
            Role = "User",

            CreatedAt = DateTimeOffset.UtcNow
        };

        _context.AuthUsers.Add(user);

        try
        {
            await _context.SaveChangesAsync();
        }
        catch (DbUpdateException)
        {
            // Handles duplicate username/email registration
            // requests that occur concurrently.
            return Conflict(new
            {
                message = "Username or email is already registered."
            });
        }

        return Created(
            $"/api/auth/users/{user.Id}",
            new
            {
                message = "Registration successful."
            });
    }

    [HttpPost("login")]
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

        var token = GenerateJwtToken(user);

        return Ok(new AuthResponse
        {
            Token = token,
            Username = user.Username,
            IsAdmin = user.Role == "Admin"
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
                user.Role)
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
}
