using Microsoft.EntityFrameworkCore;
using Inventory.API.Models;

namespace Inventory.API.Data;

public class ApplicationDbContext : DbContext
{
    public static readonly Guid DefaultTenantId = Guid.Parse("11111111-1111-1111-1111-111111111111");
    public static readonly Guid DefaultPlanId   = Guid.Parse("22222222-2222-2222-2222-222222222222");
    public static readonly Guid ProPlanId       = Guid.Parse("33333333-3333-3333-3333-333333333333");

    private readonly ITenantProvider _tenantProvider;

    public ApplicationDbContext(
        DbContextOptions<ApplicationDbContext> options,
        ITenantProvider tenantProvider) : base(options)
    {
        _tenantProvider = tenantProvider;
    }

    private Guid CurrentTenantId => _tenantProvider.TenantId;

    public DbSet<Tenant> Tenants => Set<Tenant>();
    public DbSet<Plan> Plans => Set<Plan>();
    public DbSet<Subscription> Subscriptions => Set<Subscription>();
    public DbSet<Supplier> Suppliers => Set<Supplier>();
    public DbSet<Item> Items => Set<Item>();
    public DbSet<Batch> Batches => Set<Batch>();
    public DbSet<Menu> Menus => Set<Menu>();
    public DbSet<Order> Orders => Set<Order>(); 
    public DbSet<AuthUser> AuthUsers => Set<AuthUser>();
    public DbSet<PlatformAdmin> PlatformAdmins => Set<PlatformAdmin>();
    public DbSet<ProcessedStripeEvent> ProcessedStripeEvents => Set<ProcessedStripeEvent>();
    public DbSet<UserToken> UserTokens => Set<UserToken>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        modelBuilder.Entity<AuthUser>(entity =>
        {
            entity.HasKey(u => u.Id);

            entity.Property(u => u.Username)
                .IsRequired()
                .HasMaxLength(50);

            entity.Property(u => u.NormalizedUsername)
                .IsRequired()
                .HasMaxLength(50);

            entity.Property(u => u.Email)
                .IsRequired()
                .HasMaxLength(254);

            entity.Property(u => u.NormalizedEmail)
                .IsRequired()
                .HasMaxLength(254);

            entity.Property(u => u.PasswordHash)
                .IsRequired();

            entity.Property(u => u.Role)
                .IsRequired()
                .HasMaxLength(20);

            entity.Property(u => u.CreatedAt)
                .HasColumnType("timestamp with time zone");

            entity.HasIndex(u => u.NormalizedUsername)
                .IsUnique();

            entity.HasIndex(u => u.NormalizedEmail)
                .IsUnique();
        });

        modelBuilder.Entity<Supplier>()
            .HasMany(s => s.Items)
            .WithOne(i => i.Supplier)
            .HasForeignKey(i => i.SupplierId);

        modelBuilder.Entity<Item>()
            .HasMany(i => i.Batches)
            .WithOne(b => b.Item)
            .HasForeignKey(b => b.ItemId);

        modelBuilder.Entity<Item>()
            .HasMany(i => i.Menus)
            .WithOne(m => m.Item)
            .HasForeignKey(m => m.ItemId)
            .IsRequired(false);

        modelBuilder.Entity<Menu>()
            .HasMany(m => m.Orders)
            .WithOne(o => o.Menu)
            .HasForeignKey(o => o.MenuId);

        modelBuilder.Entity<Menu>()
            .Property(m => m.Price)
            .HasPrecision(10, 2);

        modelBuilder.Entity<Batch>()
            .Property(b => b.InitialQuantity)
            .HasPrecision(18, 3);

        modelBuilder.Entity<Batch>()
            .Property(b => b.CurrentQuantity)
            .HasPrecision(18, 3);

        modelBuilder.Entity<PlatformAdmin>()
            .HasIndex(a => a.NormalizedEmail)
            .IsUnique();

        ConfigureTenantOwned<Supplier>(modelBuilder);
        ConfigureTenantOwned<Item>(modelBuilder);
        ConfigureTenantOwned<Batch>(modelBuilder);
        ConfigureTenantOwned<Menu>(modelBuilder);
        ConfigureTenantOwned<Order>(modelBuilder);

        modelBuilder.Entity<AuthUser>(e =>
        {
            e.HasIndex(u => u.TenantId);
            e.HasOne<Tenant>().WithMany().HasForeignKey(u => u.TenantId)
                .OnDelete(DeleteBehavior.Restrict);
        });

        modelBuilder.Entity<Tenant>(e =>
        {
            e.Property(t => t.Name).IsRequired().HasMaxLength(100);
            e.Property(t => t.Slug).IsRequired().HasMaxLength(50);
            e.HasIndex(t => t.Slug).IsUnique();
            e.Property(t => t.Status).HasConversion<string>().HasMaxLength(20);
            e.Property(t => t.CreatedAt).HasColumnType("timestamp with time zone");
        });

        modelBuilder.Entity<Plan>(e =>
        {
            e.Property(p => p.Code).IsRequired().HasMaxLength(30);
            e.Property(p => p.Name).IsRequired().HasMaxLength(60);
            e.Property(p => p.MonthlyPrice).HasPrecision(10, 2);
            e.HasIndex(p => p.Code).IsUnique();
            e.Property(p => p.StripePriceId).HasMaxLength(100);
        });

        modelBuilder.Entity<Subscription>(e =>
        {
            e.Property(s => s.Status).HasConversion<string>().HasMaxLength(20);
            e.HasIndex(s => s.TenantId).IsUnique(); // one current subscription per tenant
            e.HasOne<Tenant>().WithMany().HasForeignKey(s => s.TenantId)
                .OnDelete(DeleteBehavior.Restrict);
            e.HasOne(s => s.Plan).WithMany().HasForeignKey(s => s.PlanId)
                .OnDelete(DeleteBehavior.Restrict);
            e.Property(s => s.StripeCustomerId).HasMaxLength(100);
            e.Property(s => s.StripeSubscriptionId).HasMaxLength(100);
            e.HasIndex(s => s.StripeSubscriptionId);
        });

        modelBuilder.Entity<ProcessedStripeEvent>(e =>
        {
            e.HasKey(x => x.Id);
            e.Property(x => x.Id).HasMaxLength(100);
            e.Property(x => x.Type).HasMaxLength(100);
            e.Property(x => x.ProcessedAt).HasColumnType("timestamp with time zone");
        });

        modelBuilder.Entity<UserToken>(e =>
        {
            e.Property(t => t.Purpose).IsRequired().HasMaxLength(20);
            e.Property(t => t.TokenHash).IsRequired().HasMaxLength(64);
            e.Property(t => t.ExpiresAt).HasColumnType("timestamp with time zone");
            e.Property(t => t.UsedAt).HasColumnType("timestamp with time zone");
            e.Property(t => t.CreatedAt).HasColumnType("timestamp with time zone");
            e.HasIndex(t => t.TokenHash).IsUnique();
            e.HasIndex(t => t.UserId);
            e.HasOne<AuthUser>().WithMany().HasForeignKey(t => t.UserId)
                .OnDelete(DeleteBehavior.Cascade);
        });

        // Seed data. HasData needs constant values, so no UtcNow here.
        var seedDate = new DateTimeOffset(2026, 1, 1, 0, 0, 0, TimeSpan.Zero);

        modelBuilder.Entity<Plan>().HasData(
            new Plan { Id = DefaultPlanId, Code = "starter", Name = "Starter", MonthlyPrice = 0m, MaxUsers = 5, MaxItems = 100, IsActive = true },
            new Plan { Id = ProPlanId, Code = "pro", Name = "Pro", MonthlyPrice = 29m, MaxUsers = 25, MaxItems = 2000, IsActive = true });

        modelBuilder.Entity<Tenant>().HasData(
            new Tenant { Id = DefaultTenantId, Name = "Default Tenant", Slug = "default", Status = TenantStatus.Active, CreatedAt = seedDate });

        modelBuilder.Entity<Subscription>().HasData(
            new Subscription { Id = Guid.Parse("44444444-4444-4444-4444-444444444444"), TenantId = DefaultTenantId, PlanId = DefaultPlanId, Status = SubscriptionStatus.Active, CreatedAt = seedDate });
    }

    private void ConfigureTenantOwned<T>(ModelBuilder modelBuilder) where T : class, ITenantEntity
    {
        modelBuilder.Entity<T>().HasIndex(e => e.TenantId);
        modelBuilder.Entity<T>().HasOne<Tenant>().WithMany()
            .HasForeignKey(e => e.TenantId).OnDelete(DeleteBehavior.Restrict);
        modelBuilder.Entity<T>().HasQueryFilter(e => e.TenantId == CurrentTenantId);
    }

    public override int SaveChanges()
    {
        StampTenant();
        return base.SaveChanges();
    }

    public override Task<int> SaveChangesAsync(CancellationToken cancellationToken = default)
    {
        StampTenant();
        return base.SaveChangesAsync(cancellationToken);
    }

    // New rows get the caller's tenant automatically, and a row can never change tenant.
    private void StampTenant()
    {
        foreach (var entry in ChangeTracker.Entries<ITenantEntity>())
        {
            if (entry.State == EntityState.Added && entry.Entity.TenantId == Guid.Empty)
            {
                if (CurrentTenantId == Guid.Empty)
                    throw new InvalidOperationException("No tenant in the current request.");
                entry.Entity.TenantId = CurrentTenantId;
            }
            else if (entry.State == EntityState.Modified && entry.Property(e => e.TenantId).IsModified)
            {
                throw new InvalidOperationException("TenantId cannot be changed.");
            }
        }
    }
}