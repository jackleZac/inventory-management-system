using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using Inventory.API.Data;
using Inventory.API.DTOs.Platform;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;

namespace Inventory.API.Controllers.Platform;

[ApiController]
[Route("api/platform/auth")]
public class PlatformAuthController : ControllerBase
{
    private const int ExpiresMinutes = 30;
    private readonly ApplicationDbContext _context;
    private readonly IConfiguration _configuration;

    public PlatformAuthController(ApplicationDbContext context, IConfiguration configuration)
    {
        _context = context;
        _configuration = configuration;
    }

    [AllowAnonymous]
    [HttpPost("login")]
    public async Task<IActionResult> Login([FromBody] PlatformLoginRequest request)
    {
        var normalizedEmail = request.Email.Trim().ToUpperInvariant();

        var admin = await _context.PlatformAdmins
            .FirstOrDefaultAsync(a => a.NormalizedEmail == normalizedEmail);

        if (admin == null ||
            !BCrypt.Net.BCrypt.Verify(request.Password, admin.PasswordHash))
        {
            return Unauthorized(new { message = "Invalid email or password." });
        }

        var key = _configuration["Jwt:PlatformKey"]!;
        var claims = new[]
        {
            new Claim(ClaimTypes.NameIdentifier, admin.Id.ToString()),
            new Claim(ClaimTypes.Email, admin.Email),
            new Claim(ClaimTypes.Role, "PlatformAdmin")
        };

        var token = new JwtSecurityToken(
            issuer: _configuration["Jwt:Issuer"],
            audience: _configuration["Jwt:PlatformAudience"],
            claims: claims,
            expires: DateTime.UtcNow.AddMinutes(ExpiresMinutes),
            signingCredentials: new SigningCredentials(
                new SymmetricSecurityKey(Encoding.UTF8.GetBytes(key)),
                SecurityAlgorithms.HmacSha256));

        return Ok(new PlatformLoginResponse
        {
            Token = new JwtSecurityTokenHandler().WriteToken(token),
            Email = admin.Email,
            ExpiresInSeconds = ExpiresMinutes * 60
        });
    }

    [Authorize(Policy = "PlatformAdmin")]
    [HttpGet("me")]
    public IActionResult Me() =>
        Ok(new { email = User.FindFirstValue(ClaimTypes.Email) });
}