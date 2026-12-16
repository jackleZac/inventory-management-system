using Inventory.API.Data;
using Inventory.API.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace Inventory.API.Controllers.Platform;

[ApiController]
[Route("api/platform/subscriptions")]
[Authorize(Policy = "PlatformAdmin")]
public class PlatformSubscriptionsController : ControllerBase
{
    private readonly ApplicationDbContext _context;

    public PlatformSubscriptionsController(ApplicationDbContext context) => _context = context;

    [HttpGet]
    public async Task<IActionResult> List([FromQuery] string? status)
    {
        var query = _context.Subscriptions.AsNoTracking();

        if (!string.IsNullOrWhiteSpace(status) &&
            Enum.TryParse<SubscriptionStatus>(status, out var parsed))
        {
            query = query.Where(s => s.Status == parsed);
        }

        var rows = await (
            from s in query
            join t in _context.Tenants on s.TenantId equals t.Id
            orderby t.Name
            select new
            {
                TenantId = t.Id,
                TenantName = t.Name,
                TenantStatus = t.Status.ToString(),
                Plan = s.Plan.Name,
                MonthlyPrice = s.Plan.MonthlyPrice,
                Status = s.Status.ToString(),
                s.TrialEndsAt,
                s.CurrentPeriodEnd
            }
        ).ToListAsync();

        return Ok(rows);
    }
}