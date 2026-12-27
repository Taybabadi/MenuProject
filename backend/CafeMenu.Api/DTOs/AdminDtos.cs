using System.ComponentModel.DataAnnotations;
using CafeMenu.Api.Domain;

namespace CafeMenu.Api.DTOs;

public record DashboardSummaryDto(
    int CategoriesCount,
    int ItemsCount,
    int UnavailableItemsCount,
    int HiddenItemsCount,
    int ArchivedItemsCount,
    string? PublicMenuUrl,
    string CafeName
);

public record AdminCategoryDto(
    int Id,
    string Name,
    string? NameEn,
    int DisplayOrder,
    bool IsVisible,
    int ItemsCount,
    DateTime CreatedAtUtc,
    DateTime UpdatedAtUtc
);

public class SaveCategoryRequest
{
    [Required(ErrorMessage = "اسم القسم مطلوب.")]
    [MaxLength(100, ErrorMessage = "اسم القسم طويل جدًا (الحد الأقصى 100 حرف).")]
    public string Name { get; set; } = string.Empty;

    [MaxLength(100)]
    public string? NameEn { get; set; }

    public int DisplayOrder { get; set; }
    public bool IsVisible { get; set; } = true;
}

public class UpdateVisibilityRequest
{
    public bool IsVisible { get; set; }
}

public class ReorderItemDto
{
    public int Id { get; set; }
    public int DisplayOrder { get; set; }
}

public class ReorderRequest
{
    [Required]
    public List<ReorderItemDto> Items { get; set; } = new();
}

public record AdminItemVariantDto(
    int Id,
    string Name,
    string? NameEn,
    decimal Price,
    bool IsAvailable,
    int DisplayOrder
);

public record AdminMenuItemDto(
    int Id,
    int CategoryId,
    string CategoryName,
    string? CategoryNameEn,
    string Name,
    string? NameEn,
    string? Description,
    string? DescriptionEn,
    string? ImageUrl,
    string? ThumbnailUrl,
    PricingType PricingType,
    decimal? SinglePrice,
    decimal? StartingPrice,
    bool IsAvailable,
    bool IsEffectivelyAvailable,
    bool IsVisible,
    bool IsFeatured,
    bool IsArchived,
    int DisplayOrder,
    DateTime CreatedAtUtc,
    DateTime UpdatedAtUtc,
    IReadOnlyList<AdminItemVariantDto> Variants
);

public class ItemVariantInput
{
    public int? Id { get; set; }

    [Required(ErrorMessage = "اسم الحجم مطلوب.")]
    [MaxLength(80, ErrorMessage = "اسم الحجم طويل جدًا.")]
    public string Name { get; set; } = string.Empty;

    [MaxLength(80)]
    public string? NameEn { get; set; }

    public decimal Price { get; set; }
    public bool IsAvailable { get; set; } = true;
    public int DisplayOrder { get; set; }
}

public class SaveMenuItemRequest
{
    [Range(1, int.MaxValue, ErrorMessage = "يرجى اختيار قسم صحيح.")]
    public int CategoryId { get; set; }

    [Required(ErrorMessage = "اسم الصنف مطلوب.")]
    [MaxLength(150, ErrorMessage = "اسم الصنف طويل جدًا (الحد الأقصى 150 حرفًا).")]
    public string Name { get; set; } = string.Empty;

    [MaxLength(150)]
    public string? NameEn { get; set; }

    [MaxLength(600, ErrorMessage = "الوصف طويل جدًا (الحد الأقصى 600 حرف).")]
    public string? Description { get; set; }

    [MaxLength(600)]
    public string? DescriptionEn { get; set; }

    [MaxLength(500)]
    public string? ImageUrl { get; set; }

    [MaxLength(500)]
    public string? ThumbnailUrl { get; set; }

    public PricingType PricingType { get; set; } = PricingType.Single;
    public decimal? SinglePrice { get; set; }

    public bool IsAvailable { get; set; } = true;
    public bool IsVisible { get; set; } = true;
    public bool IsFeatured { get; set; }
    public int DisplayOrder { get; set; }

    public List<ItemVariantInput> Variants { get; set; } = new();
}

public class QuickUpdateItemRequest
{
    public decimal? SinglePrice { get; set; }
    public bool? IsAvailable { get; set; }
    public bool? IsVisible { get; set; }
}

public record AdminCafeSettingsDto(
    int Id,
    string CafeName,
    string? CafeNameEn,
    string? ShortDescription,
    string? ShortDescriptionEn,
    string? LogoUrl,
    string? CoverImageUrl,
    string? ContactPhone,
    string? Address,
    string? AddressEn,
    string? MapsUrl,
    string? InstagramUrl,
    string? TwitterUrl,
    string? SnapchatUrl,
    string? TikTokUrl,
    string? WhatsAppNumber,
    string? WorkingHours,
    string? WorkingHoursEn,
    string Currency,
    string? FooterNote,
    string? FooterNoteEn,
    string? PublicMenuUrl,
    DateTime UpdatedAtUtc
);

public class UpdateCafeSettingsRequest
{
    [Required(ErrorMessage = "اسم الكافيه مطلوب.")]
    [MaxLength(120, ErrorMessage = "اسم الكافيه طويل جدًا.")]
    public string CafeName { get; set; } = string.Empty;

    [MaxLength(120)]
    public string? CafeNameEn { get; set; }

    [MaxLength(400)]
    public string? ShortDescription { get; set; }

    [MaxLength(400)]
    public string? ShortDescriptionEn { get; set; }

    [MaxLength(500)]
    public string? LogoUrl { get; set; }

    [MaxLength(500)]
    public string? CoverImageUrl { get; set; }

    [MaxLength(50)]
    public string? ContactPhone { get; set; }

    [MaxLength(300)]
    public string? Address { get; set; }

    [MaxLength(300)]
    public string? AddressEn { get; set; }

    [MaxLength(500)]
    public string? MapsUrl { get; set; }

    [MaxLength(500)]
    public string? InstagramUrl { get; set; }

    [MaxLength(500)]
    public string? TwitterUrl { get; set; }

    [MaxLength(500)]
    public string? SnapchatUrl { get; set; }

    [MaxLength(500)]
    public string? TikTokUrl { get; set; }

    [MaxLength(50)]
    public string? WhatsAppNumber { get; set; }

    [MaxLength(500)]
    public string? WorkingHours { get; set; }

    [MaxLength(500)]
    public string? WorkingHoursEn { get; set; }

    [Required(ErrorMessage = "العملة مطلوبة.")]
    [MaxLength(10)]
    public string Currency { get; set; } = "SAR";

    [MaxLength(500)]
    public string? FooterNote { get; set; }

    [MaxLength(500)]
    public string? FooterNoteEn { get; set; }

    [MaxLength(500)]
    public string? PublicMenuUrl { get; set; }
}

public record ImageUploadResponse(
    string ImageUrl,
    string ThumbnailUrl,
    int Width,
    int Height
);

public record ApiErrorResponse(
    string Message,
    IDictionary<string, string[]>? Errors = null
);
