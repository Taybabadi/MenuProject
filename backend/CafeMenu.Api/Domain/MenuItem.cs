namespace CafeMenu.Api.Domain;

public class MenuItem
{
    public int Id { get; set; }
    public int CategoryId { get; set; }
    public Category? Category { get; set; }

    public string Name { get; set; } = string.Empty;
    public string? NameEn { get; set; }
    public string? Description { get; set; }
    public string? DescriptionEn { get; set; }
    public string? ImageUrl { get; set; }
    public string? ThumbnailUrl { get; set; }

    public PricingType PricingType { get; set; } = PricingType.Single;
    public decimal? SinglePrice { get; set; }

    public bool IsAvailable { get; set; } = true;
    public bool IsVisible { get; set; } = true;
    public bool IsFeatured { get; set; }
    public bool IsArchived { get; set; }
    public int DisplayOrder { get; set; }

    public DateTime CreatedAtUtc { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAtUtc { get; set; } = DateTime.UtcNow;

    public ICollection<ItemVariant> Variants { get; set; } = new List<ItemVariant>();
}

