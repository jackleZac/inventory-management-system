using System.Security.Claims;
using Inventory.API.Data;
using Inventory.API.DTOs.Users;
using Inventory.API.Models;
using Inventory.API.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace Inventory.API.Controllers;

[ApiController]
[Route("api/users")]
[Authorize(Policy = "TenantManager")]
public class UsersController : ControllerBase
{
    private readonly ApplicationDbContext _context;
    private readonly ITenantProvider _tenant;
    private readonly UserTokenService _tokens;
    private readonly IEmailSender _email;

    public UsersController(ApplicationDbContext context, ITenantProvider tenant, UserTokenService tokens, IEmailSender email)
    {
        _context = context;
        _tenant = tenant;
        _tokens = tokens;
        _email = email;
    }

    private string CallerRole => User.FindFirstValue(ClaimTypes.Role) ?? "";
    private Guid CallerId => Guid.TryParse(User.FindFirstValue(ClaimTypes.NameIdentifier), out var id) ? id : Guid.Empty;

    // AuthUsers has no global query filter, so every query here filters by tenant explicitly.
    [HttpGet]
    public async Task<IActionResult> List()
    {
        var tenantId = _tenant.TenantId;
        var callerId = CallerId;
        var users = await _context.AuthUsers.AsNoTracking()
            .Where(u => u.TenantId == tenantId)
            .OrderBy(u => u.Username)
            .Select(u => new
            {
                u.Id, u.Username, u.Email, u.Role, u.IsActive, u.CreatedAt,
                IsSelf = u.Id == callerId,
                u.IsInvitePending
            })
            .ToListAsync();
        return Ok(users);
    }

    [HttpPost]
    public async Task<IActionResult> Create([FromBody] CreateUserRequest request)
    {
        var tenantId = _tenant.TenantId;

        if (!Roles.IsValid(request.Role) || !Roles.CanManage(CallerRole, request.Role))
            return StatusCode(StatusCodes.Status403Forbidden,
                new { message = "You cannot create a user with this role." });

        var maxUsers = await _context.Subscriptions
            .Where(s => s.TenantId == tenantId)
            .Select(s => (int?)s.Plan.MaxUsers)
            .FirstOrDefaultAsync();

        if (maxUsers is null)
            return StatusCode(StatusCodes.Status403Forbidden, new { message = "No active subscription." });

        var activeCount = await _context.AuthUsers.CountAsync(u => u.TenantId == tenantId && u.IsActive);
        if (activeCount >= maxUsers)
            return Conflict(new { message = "User limit for your plan has been reached." });

        var username = request.Username.Trim();
        var email = request.Email.Trim();
        var nUser = username.ToUpperInvariant();
        var nEmail = email.ToUpperInvariant();

        if (await _context.AuthUsers.AnyAsync(u => u.NormalizedUsername == nUser))
            return Conflict(new { message = "Username is already taken." });
        if (await _context.AuthUsers.AnyAsync(u => u.NormalizedEmail == nEmail))
            return Conflict(new { message = "Email is already registered." });

        var user = new AuthUser
        {
            TenantId = tenantId,
            Username = username,
            NormalizedUsername = nUser,
            Email = email,
            NormalizedEmail = nEmail,
            // Nobody knows this password. The invitee chooses their own through the emailed link.
            PasswordHash = BCrypt.Net.BCrypt.HashPassword(
                Convert.ToBase64String(System.Security.Cryptography.RandomNumberGenerator.GetBytes(32))),
            Role = request.Role,
            IsInvitePending = true
        };

        _context.AuthUsers.Add(user);
        try { await _context.SaveChangesAsync(); }
        catch (DbUpdateException)
        {
            return Conflict(new { message = "Username or email is already registered." });
        }

        await SendInviteAsync(user);

        return Created($"/api/users/{user.Id}", new { user.Id, user.Username, user.Email, user.Role });
    }

    [HttpPost("{id:guid}/resend-invite")]
    public async Task<IActionResult> ResendInvite(Guid id)
    {
        var target = await FindInTenant(id);
        if (target == null) return NotFound();

        if (!Roles.CanManage(CallerRole, target.Role))
            return StatusCode(StatusCodes.Status403Forbidden, new { message = "You cannot change this user." });

        if (!target.IsInvitePending || !target.IsActive)
            return BadRequest(new { message = "This user has no pending invitation." });

        await SendInviteAsync(target);
        return NoContent();
    }

    private async Task SendInviteAsync(AuthUser user)
    {
        var token = await _tokens.IssueAsync(user.Id, TokenPurpose.Invite, TimeSpan.FromHours(72));
        var link = _tokens.Link("/accept-invite", token);

        var businessName = await _context.Tenants.AsNoTracking()
            .Where(t => t.Id == user.TenantId)
            .Select(t => t.Name)
            .FirstAsync();

        var inviter = User.FindFirstValue(ClaimTypes.Name) ?? "A team member";

        _email.Enqueue(new EmailMessage(
            user.Email,
            $"You're invited to {businessName}",
            $"Hi {user.Username},\n\n{inviter} invited you to join {businessName} as {user.Role}.\n\n" +
            $"Choose your password here. The link expires in 3 days:\n\n{link}\n"));
    }

    [Authorize(Policy = "TenantOwner")]
    [HttpPut("{id:guid}/role")]
    public async Task<IActionResult> ChangeRole(Guid id, [FromBody] UpdateRoleRequest request)
    {
        if (request.Role is not (Roles.Admin or Roles.Staff))
            return BadRequest(new { message = "Role must be Admin or Staff." });

        var target = await FindInTenant(id);
        if (target == null) return NotFound();
        if (target.Id == CallerId || target.Role == Roles.Owner)
            return StatusCode(StatusCodes.Status403Forbidden,
                new { message = "This user's role cannot be changed." });

        target.Role = request.Role;
        await _context.SaveChangesAsync();
        return NoContent();
    }

    [HttpPut("{id:guid}/active")]
    public async Task<IActionResult> SetActive(Guid id, [FromBody] SetActiveRequest request)
    {
        var target = await FindInTenant(id);
        if (target == null) return NotFound();
        if (target.Id == CallerId || !Roles.CanManage(CallerRole, target.Role))
            return StatusCode(StatusCodes.Status403Forbidden,
                new { message = "You cannot change this user." });

        if (request.IsActive && !target.IsActive)
        {
            var tenantId = _tenant.TenantId;

            var maxUsers = await _context.Subscriptions
                .Where(s => s.TenantId == tenantId)
                .Select(s => (int?)s.Plan.MaxUsers)
                .FirstOrDefaultAsync();

            var activeCount = await _context.AuthUsers
                .CountAsync(u => u.TenantId == tenantId && u.IsActive);

            if (maxUsers is null || activeCount >= maxUsers)
                return Conflict(new { message = "User limit for your plan has been reached." });
        }

        target.IsActive = request.IsActive;
        await _context.SaveChangesAsync();
        return NoContent();
    }

    private Task<AuthUser?> FindInTenant(Guid id)
    {
        var tenantId = _tenant.TenantId;
        return _context.AuthUsers.FirstOrDefaultAsync(u => u.Id == id && u.TenantId == tenantId);
    }
}