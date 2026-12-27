using CafeMenu.Api.Data;
using CafeMenu.Api.Domain;
using CafeMenu.Api.DTOs;
using CafeMenu.Api.Services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace CafeMenu.Api.Controllers;

[ApiController]
[Route("api/menu")]
public class PublicMenuController : ControllerBase
{
    private readonly ApplicationDbContext _db;

    public PublicMenuController(ApplicationDbContext db)
    {
        _db = db;
    }

    [HttpGet]
    [ResponseCache(NoStore = true, Location = ResponseCacheLocation.None)]
    public async Task<ActionResult<PublicMenuResponse>> GetMenu(CancellationToken ct)
    {
        var settings = await _db.CafeSettings.AsNoTracking().OrderBy(s => s.Id).FirstOrDefaultAsync(ct);

        var cafeDto = settings is null
            ? new PublicCafeSettingsDto("أنغام الجوري", "Angham Al-Jouri", null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, "SAR", null, null)
            : new PublicCafeSettingsDto(
                settings.CafeName,
                settings.CafeNameEn,
                settings.ShortDescription,
                settings.ShortDescriptionEn,
                settings.LogoUrl,
                settings.CoverImageUrl,
                settings.ContactPhone,
                settings.Address,
                settings.AddressEn,
                settings.MapsUrl,
                settings.InstagramUrl,
                settings.TwitterUrl,
                settings.SnapchatUrl,
                settings.TikTokUrl,
                settings.WhatsAppNumber,
                settings.WorkingHours,
                settings.WorkingHoursEn,
                settings.Currency,
                settings.FooterNote,
                settings.FooterNoteEn
            );

        var categories = await _db.Categories
            .AsNoTracking()
            .Where(c => c.IsVisible)
            .OrderBy(c => c.DisplayOrder)
            .ThenBy(c => c.Id)
            .Include(c => c.Items.Where(i => i.IsVisible && !i.IsArchived))
                .ThenInclude(i => i.Variants)
            .ToListAsync(ct);

        var categoryDtos = categories
            .Select(c => new PublicCategoryDto(
                c.Id,
                c.Name,
                c.NameEn,
                c.DisplayOrder,
                c.Items
                    .OrderBy(i => i.DisplayOrder)
                    .ThenBy(i => i.Id)
                    .Select(i => MapPublicItem(i, c.Name, c.NameEn))
                    .ToList()
            ))
            .Where(c => c.Items.Count > 0)
            .ToList();

        return Ok(new PublicMenuResponse(cafeDto, categoryDtos));
    }

    [HttpGet("items/{id:int}")]
    [ResponseCache(NoStore = true, Location = ResponseCacheLocation.None)]
    public async Task<ActionResult<PublicMenuItemDto>> GetItem(int id, CancellationToken ct)
    {
        var item = await _db.MenuItems
            .AsNoTracking()
            .Include(i => i.Category)
            .Include(i => i.Variants)
            .FirstOrDefaultAsync(
                i => i.Id == id && !i.IsArchived && i.IsVisible && i.Category != null && i.Category.IsVisible,
                ct);

        if (item is null)
        {
            return NotFound(new ApiErrorResponse("الصنف غير موجود أو غير متاح للعرض."));
        }

        return Ok(MapPublicItem(item, item.Category!.Name, item.Category.NameEn));
    }

    private static PublicMenuItemDto MapPublicItem(MenuItem item, string categoryName, string? categoryNameEn)
    {
        var (startingPrice, isEffectivelyAvailable) = MenuValidationService.ComputeAvailabilityAndStartingPrice(item);

        var variants = item.PricingType == PricingType.MultiVariant
            ? item.Variants
                .OrderBy(v => v.DisplayOrder)
                .ThenBy(v => v.Id)
                .Select(v => new PublicItemVariantDto(v.Id, v.Name, v.NameEn, v.Price, v.IsAvailable && item.IsAvailable, v.DisplayOrder))
                .ToList()
            : new List<PublicItemVariantDto>();

        return new PublicMenuItemDto(
            item.Id,
            item.CategoryId,
            categoryName,
            categoryNameEn,
            item.Name,
            item.NameEn,
            item.Description,
            item.DescriptionEn,
            item.ImageUrl,
            item.ThumbnailUrl,
            item.PricingType,
            item.PricingType == PricingType.Single ? item.SinglePrice : null,
            startingPrice,
            isEffectivelyAvailable,
            item.IsFeatured,
            item.DisplayOrder,
            variants
        );
    }
}
