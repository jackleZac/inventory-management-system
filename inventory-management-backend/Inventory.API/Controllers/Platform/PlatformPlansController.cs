using System.Text.RegularExpressions;
using Inventory.API.Data;
using Inventory.API.DTOs.Platform;
using Inventory.API.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace Inventory.API.Controllers.Platform;

[ApiController]
[Route("api/platform/plans")]
[Authorize(Policy = "PlatformAdmin")]
public class PlatformPlansController : ControllerBase
{
    private static readonly Regex CodePattern = new("^[a-z0-9]+(-[a-z0-9]+)*$");
    private readonly ApplicationDbContext _context;

    public PlatformPlansController(ApplicationDbContext context) => _context = context;

    [HttpGet]
    public async Task<IActionResult> List()
    {
        var plans = await _context.Plans.AsNoTracking()
            .OrderBy(p => p.MonthlyPrice)
            .Select(p => new
            {
                p.Id, p.Code, p.Name, p.MonthlyPrice, p.MaxUsers, p.MaxItems, p.IsActive,
                SubscriptionCount = _context.Subscriptions.Count(s => s.PlanId == p.Id),
                p.StripePriceId
            })
            .ToListAsync();
        return Ok(plans);
    }

    [HttpGet("{id:guid}")]
    public async Task<IActionResult> Get(Guid id)
    {
        var plan = await _context.Plans.AsNoTracking()
            .Where(p => p.Id == id)
            .Select(p => new
            {
                p.Id, p.Code, p.Name, p.MonthlyPrice, p.MaxUsers, p.MaxItems, p.IsActive,
                SubscriptionCount = _context.Subscriptions.Count(s => s.PlanId == p.Id),
                p.StripePriceId
            })
            .FirstOrDefaultAsync();
        return plan == null ? NotFound(new { message = "Plan not found." }) : Ok(plan);
    }

    [HttpPost]
    public async Task<IActionResult> Create([FromBody] PlanRequest request)
    {
        var code = request.Code?.Trim().ToLowerInvariant() ?? "";
        if (code.Length < 2 || !CodePattern.IsMatch(code))
            return BadRequest(new { message = "Code must be lowercase letters, numbers and hyphens." });

        if (await _context.Plans.AnyAsync(p => p.Code == code))
            return Conflict(new { message = "A plan with this code already exists." });

        var plan = new Plan
        {
            Code = code,
            Name = request.Name.Trim(),
            MonthlyPrice = request.MonthlyPrice,
            MaxUsers = request.MaxUsers,
            MaxItems = request.MaxItems,
            IsActive = request.IsActive,
            StripePriceId = string.IsNullOrWhiteSpace(request.StripePriceId) ? null : request.StripePriceId.Trim(),
        };

        _context.Plans.Add(plan);
        await _context.SaveChangesAsync();
        return Created($"/api/platform/plans/{plan.Id}", new { id = plan.Id });
    }

    [HttpPut("{id:guid}")]
    public async Task<IActionResult> Update(Guid id, [FromBody] PlanRequest request)
    {
        var plan = await _context.Plans.FirstOrDefaultAsync(p => p.Id == id);
        if (plan == null) return NotFound(new { message = "Plan not found." });

        plan.Name = request.Name.Trim();
        plan.MonthlyPrice = request.MonthlyPrice;
        plan.MaxUsers = request.MaxUsers;
        plan.MaxItems = request.MaxItems;
        plan.IsActive = request.IsActive;
        plan.StripePriceId = string.IsNullOrWhiteSpace(request.StripePriceId)
            ? null
            : request.StripePriceId.Trim();

        await _context.SaveChangesAsync();
        return NoContent();
    }
}