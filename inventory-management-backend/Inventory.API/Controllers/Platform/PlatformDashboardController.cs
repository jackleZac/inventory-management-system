using Inventory.API.Data;
using Inventory.API.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace Inventory.API.Controllers.Platform;

[ApiController]
[Route("api/platform/dashboard")]
[Authorize(Policy = "PlatformAdmin")]
public class PlatformDashboardController : ControllerBase
{
    private readonly ApplicationDbContext _context;

    public PlatformDashboardController(ApplicationDbContext context) => _context = context;

    [HttpGet]
    public async Task<IActionResult> Get()
    {
        var now = DateTimeOffset.UtcNow;
        var thirtyDaysAgo = now.AddDays(-30);
        var sevenDaysAhead = now.AddDays(7);

        var totalTenants = await _context.Tenants.CountAsync();
        var activeTenants = await _context.Tenants
            .CountAsync(t => t.Status == TenantStatus.Active);
        var suspendedTenants = await _context.Tenants
            .CountAsync(t => t.Status == TenantStatus.Suspended);
        var newTenants30d = await _context.Tenants
            .CountAsync(t => t.CreatedAt >= thirtyDaysAgo);

        var totalUsers = await _context.AuthUsers.CountAsync(u => u.IsActive);

        // MRR = monthly price of every Active subscription.
        // Trialing and PastDue are not counted as recurring revenue.
        var mrr = await _context.Subscriptions
            .Where(s => s.Status == SubscriptionStatus.Active)
            .SumAsync(s => s.Plan.MonthlyPrice);

        var subscriptionsByStatusRaw = await _context.Subscriptions
            .GroupBy(s => s.Status)
            .Select(g => new { Status = g.Key, Count = g.Count() })
            .ToListAsync();

        var subscriptionsByStatus = subscriptionsByStatusRaw
            .Select(x => new { Status = x.Status.ToString(), x.Count })
            .ToList();

        var planDistribution = await (
            from s in _context.Subscriptions
            join p in _context.Plans on s.PlanId equals p.Id
            group s by new { p.Id, p.Name } into g
            select new { Plan = g.Key.Name, Count = g.Count() }
        ).OrderByDescending(x => x.Count).ToListAsync();

        var recentTenants = await _context.Tenants
            .AsNoTracking()
            .OrderByDescending(t => t.CreatedAt)
            .Take(5)
            .Select(t => new
            {
                t.Id,
                t.Name,
                t.Slug,
                Status = t.Status.ToString(),
                t.CreatedAt,
                Plan = _context.Subscriptions
                    .Where(s => s.TenantId == t.Id)
                    .Select(s => s.Plan.Name)
                    .FirstOrDefault()
            })
            .ToListAsync();

        var trialsEndingSoon = await (
            from s in _context.Subscriptions
            join t in _context.Tenants on s.TenantId equals t.Id
            where s.Status == SubscriptionStatus.Trialing
                  && s.TrialEndsAt != null
                  && s.TrialEndsAt <= sevenDaysAhead
            orderby s.TrialEndsAt
            select new { TenantId = t.Id, TenantName = t.Name, s.TrialEndsAt }
        ).Take(5).ToListAsync();

        return Ok(new
        {
            totalTenants,
            activeTenants,
            suspendedTenants,
            newTenants30d,
            totalUsers,
            mrr,
            subscriptionsByStatus,
            planDistribution,
            recentTenants,
            trialsEndingSoon
        });
    }
}