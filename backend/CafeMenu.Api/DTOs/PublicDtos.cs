using CafeMenu.Api.Domain;

namespace CafeMenu.Api.DTOs;

public record PublicCafeSettingsDto(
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
    string? FooterNoteEn
);

public record PublicItemVariantDto(
    int Id,
    string Name,
    string? NameEn,
    decimal Price,
    bool IsAvailable,
    int DisplayOrder
);

public record PublicMenuItemDto(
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
    bool IsEffectivelyAvailable,
    bool IsFeatured,
    int DisplayOrder,
    IReadOnlyList<PublicItemVariantDto> Variants
);

public record PublicCategoryDto(
    int Id,
    string Name,
    string? NameEn,
    int DisplayOrder,
    IReadOnlyList<PublicMenuItemDto> Items
);

public record PublicMenuResponse(
    PublicCafeSettingsDto Cafe,
    IReadOnlyList<PublicCategoryDto> Categories
);
