using Inventory.API.Data;
using Inventory.API.Models;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Caching.Memory;

namespace Inventory.API.Services;

public enum SubscriptionAccess { Full, ReadOnly, Blocked }

public sealed record SubscriptionState(
    SubscriptionAccess Access,
    SubscriptionStatus? Status,
    string? PlanName,
    int MaxUsers,
    int MaxItems,
    DateTimeOffset? TrialEndsAt,
    DateTimeOffset? CurrentPeriodEnd);

public interface ISubscriptionAccessService
{
    Task<SubscriptionState> GetAsync(Guid tenantId, CancellationToken ct = default);
    void Invalidate(Guid tenantId);
}

public class SubscriptionAccessService : ISubscriptionAccessService
{
    private static readonly TimeSpan TrialGrace = TimeSpan.FromDays(2);
    private static readonly TimeSpan CacheFor = TimeSpan.FromSeconds(30);

    private readonly ApplicationDbContext _db;
    private readonly IMemoryCache _cache;

    public SubscriptionAccessService(ApplicationDbContext db, IMemoryCache cache)
    {
        _db = db;
        _cache = cache;
    }

    public async Task<SubscriptionState> GetAsync(Guid tenantId, CancellationToken ct = default)
    {
        var key = $"sub:{tenantId}";
        if (_cache.TryGetValue(key, out SubscriptionState? cached) && cached != null)
            return cached;

        var row = await _db.Subscriptions.AsNoTracking()
            .Where(s => s.TenantId == tenantId)
            .Select(s => new
            {
                s.Status,
                s.TrialEndsAt,
                s.CurrentPeriodEnd,
                PlanName = s.Plan.Name,
                s.Plan.MaxUsers,
                s.Plan.MaxItems
            })
            .FirstOrDefaultAsync(ct);

        var state = row == null
            ? new SubscriptionState(SubscriptionAccess.Blocked, null, null, 0, 0, null, null)
            : new SubscriptionState(
                ComputeAccess(row.Status, row.TrialEndsAt),
                row.Status, row.PlanName, row.MaxUsers, row.MaxItems,
                row.TrialEndsAt, row.CurrentPeriodEnd);

        _cache.Set(key, state, CacheFor);
        return state;
    }

    public void Invalidate(Guid tenantId) => _cache.Remove($"sub:{tenantId}");

    private static SubscriptionAccess ComputeAccess(SubscriptionStatus status, DateTimeOffset? trialEndsAt) =>
        status switch
        {
            SubscriptionStatus.Active => SubscriptionAccess.Full,
            SubscriptionStatus.Trialing =>
                trialEndsAt == null || trialEndsAt.Value + TrialGrace > DateTimeOffset.UtcNow
                    ? SubscriptionAccess.Full
                    : SubscriptionAccess.ReadOnly,
            SubscriptionStatus.PastDue => SubscriptionAccess.ReadOnly,
            _ => SubscriptionAccess.Blocked
        };
}