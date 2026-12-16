using Inventory.API.Data;
using Inventory.API.DTOs.Platform;
using Inventory.API.Models;
using Inventory.API.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace Inventory.API.Controllers.Platform;

[ApiController]
[Route("api/platform/tenants")]
[Authorize(Policy = "PlatformAdmin")]
public class PlatformTenantsController : ControllerBase
{
    private readonly ApplicationDbContext _context;
    private readonly ISubscriptionAccessService _access;

    public PlatformTenantsController(ApplicationDbContext context, ISubscriptionAccessService access)
    {
        _context = context;
        _access = access;
    }

    [HttpGet]
    public async Task<IActionResult> List([FromQuery] string? search)
    {
        var query = _context.Tenants.AsNoTracking();

        if (!string.IsNullOrWhiteSpace(search))
        {
            var pattern = $"%{search.Trim()}%";
            query = query.Where(t =>
                EF.Functions.ILike(t.Name, pattern) ||
                EF.Functions.ILike(t.Slug, pattern));
        }

        var tenants = await query
            .OrderBy(t => t.Name)
            .Select(t => new
            {
                t.Id,
                t.Name,
                t.Slug,
                Status = t.Status.ToString(),
                t.CreatedAt,
                UserCount = _context.AuthUsers.Count(u => u.TenantId == t.Id && u.IsActive),
                // Items have a tenant filter, and platform requests have no tenant.
                ItemCount = _context.Items.IgnoreQueryFilters()
                    .Count(i => i.TenantId == t.Id && !i.IsDeleted),
                Subscription = _context.Subscriptions
                    .Where(s => s.TenantId == t.Id)
                    .Select(s => new
                    {
                        s.PlanId,
                        Plan = s.Plan.Name,
                        Status = s.Status.ToString(),
                        s.TrialEndsAt,
                        s.CurrentPeriodEnd
                    })
                    .FirstOrDefault()
            })
            .ToListAsync();

        return Ok(tenants);
    }

    [HttpGet("{id:guid}")]
    public async Task<IActionResult> Get(Guid id)
    {
        var tenant = await _context.Tenants.AsNoTracking()
            .Where(t => t.Id == id)
            .Select(t => new
            {
                t.Id,
                t.Name,
                t.Slug,
                Status = t.Status.ToString(),
                t.CreatedAt
            })
            .FirstOrDefaultAsync();

        if (tenant == null) return NotFound(new { message = "Tenant not found." });

        var subscription = await _context.Subscriptions.AsNoTracking()
            .Where(s => s.TenantId == id)
            .Select(s => new
            {
                s.PlanId,
                Plan = s.Plan.Name,
                Status = s.Status.ToString(),
                s.TrialEndsAt,
                s.CurrentPeriodEnd
            })
            .FirstOrDefaultAsync();

        var users = await _context.AuthUsers.AsNoTracking()
            .Where(u => u.TenantId == id)
            .OrderBy(u => u.Username)
            .Select(u => new { u.Id, u.Username, u.Email, u.Role, u.IsActive, u.CreatedAt })
            .ToListAsync();

        var itemCount = await _context.Items.IgnoreQueryFilters()
            .CountAsync(i => i.TenantId == id && !i.IsDeleted);

        return Ok(new { tenant, subscription, users, itemCount });
    }

    // Tenant + subscription + Owner are added in one SaveChanges, which EF runs as a
    // single transaction. Either all three rows exist or none do.
    [HttpPost]
    public async Task<IActionResult> Create([FromBody] CreateTenantRequest request)
    {
        var plan = await _context.Plans
            .FirstOrDefaultAsync(p => p.Id == request.PlanId && p.IsActive);
        if (plan == null)
            return BadRequest(new { message = "Plan not found or inactive." });

        var slug = request.Slug.Trim();
        if (await _context.Tenants.AnyAsync(t => t.Slug == slug))
            return Conflict(new { message = "Slug is already in use." });

        var username = request.OwnerUsername.Trim();
        var email = request.OwnerEmail.Trim();
        var nUser = username.ToUpperInvariant();
        var nEmail = email.ToUpperInvariant();

        if (await _context.AuthUsers.AnyAsync(u => u.NormalizedUsername == nUser))
            return Conflict(new { message = "Owner username is already taken." });
        if (await _context.AuthUsers.AnyAsync(u => u.NormalizedEmail == nEmail))
            return Conflict(new { message = "Owner email is already registered." });

        var now = DateTimeOffset.UtcNow;
        var trialing = request.TrialDays > 0;

        var tenant = new Tenant { Name = request.Name.Trim(), Slug = slug };

        var subscription = new Subscription
        {
            TenantId = tenant.Id,
            PlanId = plan.Id,
            Status = trialing ? SubscriptionStatus.Trialing : SubscriptionStatus.Active,
            TrialEndsAt = trialing ? now.AddDays(request.TrialDays) : null,
            CurrentPeriodEnd = trialing ? null : now.AddMonths(1)
        };

        var owner = new AuthUser
        {
            TenantId = tenant.Id,
            Username = username,
            NormalizedUsername = nUser,
            Email = email,
            NormalizedEmail = nEmail,
            PasswordHash = BCrypt.Net.BCrypt.HashPassword(request.OwnerPassword),
            Role = Roles.Owner
        };

        _context.Tenants.Add(tenant);
        _context.Subscriptions.Add(subscription);
        _context.AuthUsers.Add(owner);

        try
        {
            await _context.SaveChangesAsync();
        }
        catch (DbUpdateException)
        {
            return Conflict(new { message = "Slug, username or email is already in use." });
        }

        return Created($"/api/platform/tenants/{tenant.Id}", new { id = tenant.Id });
    }

    [HttpPut("{id:guid}/status")]
    public async Task<IActionResult> SetStatus(Guid id, [FromBody] SetTenantStatusRequest request)
    {
        if (!Enum.TryParse<TenantStatus>(request.Status, out var status) ||
            status is not (TenantStatus.Active or TenantStatus.Suspended))
            return BadRequest(new { message = "Status must be Active or Suspended." });

        var tenant = await _context.Tenants.FirstOrDefaultAsync(t => t.Id == id);
        if (tenant == null) return NotFound(new { message = "Tenant not found." });

        tenant.Status = status;
        await _context.SaveChangesAsync();
        return NoContent();
    }

    [HttpPut("{id:guid}/subscription")]
    public async Task<IActionResult> UpdateSubscription(
        Guid id, [FromBody] UpdateSubscriptionRequest request)
    {
        if (!Enum.TryParse<SubscriptionStatus>(request.Status, out var status) ||
            !Enum.IsDefined(status))
            return BadRequest(new { message = "Invalid subscription status." });

        var sub = await _context.Subscriptions.FirstOrDefaultAsync(s => s.TenantId == id);
        if (sub == null) return NotFound(new { message = "Subscription not found." });

        if (request.PlanId != sub.PlanId)
        {
            var plan = await _context.Plans
                .FirstOrDefaultAsync(p => p.Id == request.PlanId && p.IsActive);
            if (plan == null)
                return BadRequest(new { message = "Plan not found or inactive." });

            var activeUsers = await _context.AuthUsers
                .CountAsync(u => u.TenantId == id && u.IsActive);
            if (activeUsers > plan.MaxUsers)
                return Conflict(new
                {
                    message = $"This tenant has {activeUsers} active users, but {plan.Name} allows {plan.MaxUsers}."
                });

            sub.PlanId = plan.Id;
        }

        sub.Status = status;
        sub.TrialEndsAt = request.TrialEndsAt?.ToUniversalTime();
        sub.CurrentPeriodEnd = request.CurrentPeriodEnd?.ToUniversalTime();

        await _context.SaveChangesAsync();
        _access.Invalidate(id); 
        return NoContent();
    }
}