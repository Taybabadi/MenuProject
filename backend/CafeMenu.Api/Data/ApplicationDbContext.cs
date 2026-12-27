using CafeMenu.Api.Domain;
using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;

namespace CafeMenu.Api.Data;

public class ApplicationDbContext : IdentityDbContext<ApplicationUser>
{
    public ApplicationDbContext(DbContextOptions<ApplicationDbContext> options) : base(options)
    {
    }

    public DbSet<CafeSettings> CafeSettings => Set<CafeSettings>();
    public DbSet<Category> Categories => Set<Category>();
    public DbSet<MenuItem> MenuItems => Set<MenuItem>();
    public DbSet<ItemVariant> ItemVariants => Set<ItemVariant>();

    protected override void OnModelCreating(ModelBuilder builder)
    {
        base.OnModelCreating(builder);

        builder.Entity<CafeSettings>(entity =>
        {
            entity.ToTable("cafe_settings");
            entity.HasKey(x => x.Id);
            entity.Property(x => x.CafeName).IsRequired().HasMaxLength(120);
            entity.Property(x => x.CafeNameEn).HasMaxLength(120);
            entity.Property(x => x.ShortDescription).HasMaxLength(400);
            entity.Property(x => x.ShortDescriptionEn).HasMaxLength(400);
            entity.Property(x => x.LogoUrl).HasMaxLength(500);
            entity.Property(x => x.CoverImageUrl).HasMaxLength(500);
            entity.Property(x => x.ContactPhone).HasMaxLength(50);
            entity.Property(x => x.Address).HasMaxLength(300);
            entity.Property(x => x.AddressEn).HasMaxLength(300);
            entity.Property(x => x.MapsUrl).HasMaxLength(500);
            entity.Property(x => x.InstagramUrl).HasMaxLength(500);
            entity.Property(x => x.TwitterUrl).HasMaxLength(500);
            entity.Property(x => x.SnapchatUrl).HasMaxLength(500);
            entity.Property(x => x.TikTokUrl).HasMaxLength(500);
            entity.Property(x => x.WhatsAppNumber).HasMaxLength(50);
            entity.Property(x => x.WorkingHours).HasMaxLength(500);
            entity.Property(x => x.WorkingHoursEn).HasMaxLength(500);
            entity.Property(x => x.Currency).IsRequired().HasMaxLength(10).HasDefaultValue("SAR");
            entity.Property(x => x.FooterNote).HasMaxLength(500);
            entity.Property(x => x.FooterNoteEn).HasMaxLength(500);
            entity.Property(x => x.PublicMenuUrl).HasMaxLength(500);
        });

        builder.Entity<Category>(entity =>
        {
            entity.ToTable("categories");
            entity.HasKey(x => x.Id);
            entity.Property(x => x.Name).IsRequired().HasMaxLength(100);
            entity.Property(x => x.NameEn).HasMaxLength(100);
            entity.HasIndex(x => x.DisplayOrder);
        });

        builder.Entity<MenuItem>(entity =>
        {
            entity.ToTable("menu_items");
            entity.HasKey(x => x.Id);
            entity.Property(x => x.Name).IsRequired().HasMaxLength(150);
            entity.Property(x => x.NameEn).HasMaxLength(150);
            entity.Property(x => x.Description).HasMaxLength(600);
            entity.Property(x => x.DescriptionEn).HasMaxLength(600);
            entity.Property(x => x.ImageUrl).HasMaxLength(500);
            entity.Property(x => x.ThumbnailUrl).HasMaxLength(500);
            entity.Property(x => x.SinglePrice).HasColumnType("numeric(12,2)");
            entity.HasIndex(x => new { x.CategoryId, x.DisplayOrder });
            entity.HasIndex(x => new { x.IsArchived, x.IsVisible });

            entity.HasOne(x => x.Category)
                .WithMany(c => c.Items)
                .HasForeignKey(x => x.CategoryId)
                .OnDelete(DeleteBehavior.Restrict);
        });

        builder.Entity<ItemVariant>(entity =>
        {
            entity.ToTable("item_variants");
            entity.HasKey(x => x.Id);
            entity.Property(x => x.Name).IsRequired().HasMaxLength(80);
            entity.Property(x => x.NameEn).HasMaxLength(80);
            entity.Property(x => x.Price).HasColumnType("numeric(12,2)");
            entity.HasIndex(x => new { x.MenuItemId, x.DisplayOrder });

            entity.HasOne(x => x.MenuItem)
                .WithMany(m => m.Variants)
                .HasForeignKey(x => x.MenuItemId)
                .OnDelete(DeleteBehavior.Cascade);
        });
    }

    public override Task<int> SaveChangesAsync(CancellationToken cancellationToken = default)
    {
        var now = DateTime.UtcNow;
        foreach (var entry in ChangeTracker.Entries())
        {
            if (entry.State == EntityState.Added)
            {
                if (entry.Properties.Any(p => p.Metadata.Name == "CreatedAtUtc"))
                {
                    var current = entry.Property("CreatedAtUtc").CurrentValue as DateTime?;
                    if (current == null || current == default)
                        entry.Property("CreatedAtUtc").CurrentValue = now;
                }
                if (entry.Properties.Any(p => p.Metadata.Name == "UpdatedAtUtc"))
                {
                    entry.Property("UpdatedAtUtc").CurrentValue = now;
                }
            }
            else if (entry.State == EntityState.Modified)
            {
                if (entry.Properties.Any(p => p.Metadata.Name == "UpdatedAtUtc"))
                {
                    entry.Property("UpdatedAtUtc").CurrentValue = now;
                }
            }
        }

        return base.SaveChangesAsync(cancellationToken);
    }
}

