namespace Inventory.API.Data;

public interface ITenantProvider
{
    Guid TenantId { get; }
}

public class ClaimsTenantProvider : ITenantProvider
{
    private readonly IHttpContextAccessor _accessor;

    public ClaimsTenantProvider(IHttpContextAccessor accessor) => _accessor = accessor;

    public Guid TenantId
    {
        get
        {
            var value = _accessor.HttpContext?.User.FindFirst("tenant_id")?.Value;
            return Guid.TryParse(value, out var id) ? id : Guid.Empty;
        }
    }
}