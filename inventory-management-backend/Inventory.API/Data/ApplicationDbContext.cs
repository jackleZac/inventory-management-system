using Microsoft.EntityFrameworkCore;
using Inventory.API.Models;

namespace Inventory.API.Data;

public class ApplicationDbContext : DbContext
{
    public ApplicationDbContext(
        DbContextOptions<ApplicationDbContext> options)
        : base(options)
    {
    }

    public DbSet<Supplier> Suppliers => Set<Supplier>();
    public DbSet<Item> Items => Set<Item>();
    public DbSet<Batch> Batches => Set<Batch>();
    public DbSet<Menu> Menus => Set<Menu>();
    public DbSet<Order> Orders => Set<Order>(); 
    public DbSet<AuthUser> AuthUsers => Set<AuthUser>();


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
    }
}