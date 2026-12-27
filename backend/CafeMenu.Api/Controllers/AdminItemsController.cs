using CafeMenu.Api.Data;
using CafeMenu.Api.Domain;
using CafeMenu.Api.DTOs;
using CafeMenu.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace CafeMenu.Api.Controllers;

[ApiController]
[Route("api/admin/items")]
[Authorize(Roles = DatabaseInitializer.AdminRole)]
public class AdminItemsController : ControllerBase
{
    private readonly ApplicationDbContext _db;

    public AdminItemsController(ApplicationDbContext db)
    {
        _db = db;
    }

    [HttpGet]
    public async Task<ActionResult<IReadOnlyList<AdminMenuItemDto>>> GetAll(
        [FromQuery] string? search,
        [FromQuery] int? categoryId,
        [FromQuery] string? availability,
        [FromQuery] bool includeArchived = false,
        CancellationToken ct = default)
    {
        var query = _db.MenuItems
            .AsNoTracking()
            .Include(i => i.Category)
            .Include(i => i.Variants)
            .AsQueryable();

        if (!includeArchived)
        {
            query = query.Where(i => !i.IsArchived);
        }

        if (categoryId.HasValue && categoryId.Value > 0)
        {
            query = query.Where(i => i.CategoryId == categoryId.Value);
        }

        if (!string.IsNullOrWhiteSpace(search))
        {
            var term = search.Trim().ToLower();
            query = query.Where(i =>
                i.Name.ToLower().Contains(term) ||
                (i.NameEn != null && i.NameEn.ToLower().Contains(term)) ||
                (i.Description != null && i.Description.ToLower().Contains(term)) ||
                (i.DescriptionEn != null && i.DescriptionEn.ToLower().Contains(term)));
        }

        var items = await query
            .OrderBy(i => i.IsArchived)
            .ThenBy(i => i.Category != null ? i.Category.DisplayOrder : 0)
            .ThenBy(i => i.DisplayOrder)
            .ThenBy(i => i.Id)
            .ToListAsync(ct);

        var mapped = items.Select(MapAdminItem).ToList();

        if (string.Equals(availability, "available", StringComparison.OrdinalIgnoreCase))
        {
            mapped = mapped.Where(i => i.IsEffectivelyAvailable).ToList();
        }
        else if (string.Equals(availability, "unavailable", StringComparison.OrdinalIgnoreCase))
        {
            mapped = mapped.Where(i => !i.IsEffectivelyAvailable).ToList();
        }
        else if (string.Equals(availability, "hidden", StringComparison.OrdinalIgnoreCase))
        {
            mapped = mapped.Where(i => !i.IsVisible).ToList();
        }

        return Ok(mapped);
    }

    [HttpGet("{id:int}")]
    public async Task<ActionResult<AdminMenuItemDto>> GetById(int id, CancellationToken ct)
    {
        var item = await _db.MenuItems
            .AsNoTracking()
            .Include(i => i.Category)
            .Include(i => i.Variants)
            .FirstOrDefaultAsync(i => i.Id == id, ct);

        if (item is null)
        {
            return NotFound(new ApiErrorResponse("الصنف غير موجود."));
        }

        return Ok(MapAdminItem(item));
    }

    [HttpPost]
    [ValidateAntiForgeryToken]
    public async Task<ActionResult<AdminMenuItemDto>> Create([FromBody] SaveMenuItemRequest request, CancellationToken ct)
    {
        var validationErrors = MenuValidationService.ValidateSaveMenuItem(request);
        if (validationErrors.Count > 0)
        {
            return BadRequest(new ApiErrorResponse("يرجى تصحيح أخطاء الإدخال قبل الحفظ.", validationErrors));
        }

        var category = await _db.Categories.FindAsync(new object[] { request.CategoryId }, ct);
        if (category is null)
        {
            return BadRequest(new ApiErrorResponse("القسم المحدد غير موجود.",
                new Dictionary<string, string[]> { ["categoryId"] = new[] { "القسم المحدد غير موجود." } }));
        }

        var maxOrder = await _db.MenuItems.Where(i => i.CategoryId == request.CategoryId).AnyAsync(ct)
            ? await _db.MenuItems.Where(i => i.CategoryId == request.CategoryId).MaxAsync(i => i.DisplayOrder, ct)
            : 0;

        var item = new MenuItem
        {
            CategoryId = request.CategoryId,
            Name = request.Name.Trim(),
            NameEn = string.IsNullOrWhiteSpace(request.NameEn) ? null : request.NameEn.Trim(),
            Description = string.IsNullOrWhiteSpace(request.Description) ? null : request.Description.Trim(),
            DescriptionEn = string.IsNullOrWhiteSpace(request.DescriptionEn) ? null : request.DescriptionEn.Trim(),
            ImageUrl = MenuValidationService.NormalizeOptionalUrl(request.ImageUrl),
            ThumbnailUrl = MenuValidationService.NormalizeOptionalUrl(request.ThumbnailUrl),
            PricingType = request.PricingType,
            SinglePrice = request.PricingType == PricingType.Single ? request.SinglePrice : null,
            IsAvailable = request.IsAvailable,
            IsVisible = request.IsVisible,
            IsFeatured = request.IsFeatured,
            DisplayOrder = request.DisplayOrder > 0 ? request.DisplayOrder : maxOrder + 1
        };

        if (request.PricingType == PricingType.MultiVariant)
        {
            var idx = 1;
            foreach (var v in request.Variants)
            {
                item.Variants.Add(new ItemVariant
                {
                    Name = v.Name.Trim(),
                    NameEn = string.IsNullOrWhiteSpace(v.NameEn) ? null : v.NameEn.Trim(),
                    Price = v.Price,
                    IsAvailable = v.IsAvailable,
                    DisplayOrder = v.DisplayOrder > 0 ? v.DisplayOrder : idx
                });
                idx++;
            }
        }

        _db.MenuItems.Add(item);
        await _db.SaveChangesAsync(ct);

        item.Category = category;
        return CreatedAtAction(nameof(GetById), new { id = item.Id }, MapAdminItem(item));
    }

    [HttpPut("{id:int}")]
    [ValidateAntiForgeryToken]
    public async Task<ActionResult<AdminMenuItemDto>> Update(int id, [FromBody] SaveMenuItemRequest request, CancellationToken ct)
    {
        var validationErrors = MenuValidationService.ValidateSaveMenuItem(request);
        if (validationErrors.Count > 0)
        {
            return BadRequest(new ApiErrorResponse("يرجى تصحيح أخطاء الإدخال قبل الحفظ.", validationErrors));
        }

        var category = await _db.Categories.FindAsync(new object[] { request.CategoryId }, ct);
        if (category is null)
        {
            return BadRequest(new ApiErrorResponse("القسم المحدد غير موجود."));
        }

        var item = await _db.MenuItems
            .Include(i => i.Category)
            .Include(i => i.Variants)
            .FirstOrDefaultAsync(i => i.Id == id, ct);

        if (item is null)
        {
            return NotFound(new ApiErrorResponse("الصنف غير موجود."));
        }

        await using var transaction = _db.Database.IsRelational()
            ? await _db.Database.BeginTransactionAsync(ct)
            : null;

        item.CategoryId = request.CategoryId;
        item.Category = category;
        item.Name = request.Name.Trim();
        item.NameEn = string.IsNullOrWhiteSpace(request.NameEn) ? null : request.NameEn.Trim();
        item.Description = string.IsNullOrWhiteSpace(request.Description) ? null : request.Description.Trim();
        item.DescriptionEn = string.IsNullOrWhiteSpace(request.DescriptionEn) ? null : request.DescriptionEn.Trim();
        item.ImageUrl = MenuValidationService.NormalizeOptionalUrl(request.ImageUrl);
        item.ThumbnailUrl = MenuValidationService.NormalizeOptionalUrl(request.ThumbnailUrl);
        item.PricingType = request.PricingType;
        item.SinglePrice = request.PricingType == PricingType.Single ? request.SinglePrice : null;
        item.IsAvailable = request.IsAvailable;
        item.IsVisible = request.IsVisible;
        item.IsFeatured = request.IsFeatured;
        item.DisplayOrder = request.DisplayOrder;

        if (request.PricingType == PricingType.Single)
        {
            if (item.Variants.Count > 0)
            {
                _db.ItemVariants.RemoveRange(item.Variants);
                item.Variants.Clear();
            }
        }
        else
        {
            var incomingIds = request.Variants
                .Where(v => v.Id.HasValue && v.Id.Value > 0)
                .Select(v => v.Id!.Value)
                .ToHashSet();

            var toRemove = item.Variants.Where(v => !incomingIds.Contains(v.Id)).ToList();
            if (toRemove.Count > 0)
            {
                _db.ItemVariants.RemoveRange(toRemove);
                foreach (var rem in toRemove)
                {
                    item.Variants.Remove(rem);
                }
            }

            var idx = 1;
            foreach (var vInput in request.Variants)
            {
                var order = vInput.DisplayOrder > 0 ? vInput.DisplayOrder : idx;
                if (vInput.Id.HasValue && vInput.Id.Value > 0)
                {
                    var existing = item.Variants.FirstOrDefault(v => v.Id == vInput.Id.Value);
                    if (existing is not null)
                    {
                        existing.Name = vInput.Name.Trim();
                        existing.NameEn = string.IsNullOrWhiteSpace(vInput.NameEn) ? null : vInput.NameEn.Trim();
                        existing.Price = vInput.Price;
                        existing.IsAvailable = vInput.IsAvailable;
                        existing.DisplayOrder = order;
                    }
                }
                else
                {
                    item.Variants.Add(new ItemVariant
                    {
                        Name = vInput.Name.Trim(),
                        NameEn = string.IsNullOrWhiteSpace(vInput.NameEn) ? null : vInput.NameEn.Trim(),
                        Price = vInput.Price,
                        IsAvailable = vInput.IsAvailable,
                        DisplayOrder = order
                    });
                }
                idx++;
            }
        }

        await _db.SaveChangesAsync(ct);

        if (transaction is not null)
        {
            await transaction.CommitAsync(ct);
        }

        return Ok(MapAdminItem(item));
    }

    [HttpPatch("{id:int}/quick")]
    [ValidateAntiForgeryToken]
    public async Task<ActionResult<AdminMenuItemDto>> QuickUpdate(int id, [FromBody] QuickUpdateItemRequest request, CancellationToken ct)
    {
        var item = await _db.MenuItems
            .Include(i => i.Category)
            .Include(i => i.Variants)
            .FirstOrDefaultAsync(i => i.Id == id, ct);

        if (item is null)
        {
            return NotFound(new ApiErrorResponse("الصنف غير موجود."));
        }

        if (request.SinglePrice.HasValue)
        {
            if (item.PricingType != PricingType.Single)
            {
                return BadRequest(new ApiErrorResponse("لا يمكن تعديل السعر الأساسي لصنف متعدد الأحجام. يرجى تعديل أسعار الأحجام."));
            }
            if (request.SinglePrice.Value < 0 || request.SinglePrice.Value > MenuValidationService.MaxAllowedPrice)
            {
                return BadRequest(new ApiErrorResponse("يجب أن يكون السعر قيمة صالحة غير سالبة."));
            }
            item.SinglePrice = decimal.Round(request.SinglePrice.Value, 2);
        }

        if (request.IsAvailable.HasValue)
        {
            item.IsAvailable = request.IsAvailable.Value;
        }

        if (request.IsVisible.HasValue)
        {
            item.IsVisible = request.IsVisible.Value;
        }

        await _db.SaveChangesAsync(ct);
        return Ok(MapAdminItem(item));
    }

    [HttpPatch("{id:int}/archive")]
    [ValidateAntiForgeryToken]
    public async Task<IActionResult> Archive(int id, CancellationToken ct)
    {
        var item = await _db.MenuItems.FindAsync(new object[] { id }, ct);
        if (item is null)
        {
            return NotFound(new ApiErrorResponse("الصنف غير موجود."));
        }

        item.IsArchived = true;
        await _db.SaveChangesAsync(ct);
        return Ok(new { message = "تمت أرشفة الصنف بنجاح." });
    }

    [HttpPatch("{id:int}/restore")]
    [ValidateAntiForgeryToken]
    public async Task<IActionResult> Restore(int id, CancellationToken ct)
    {
        var item = await _db.MenuItems.FindAsync(new object[] { id }, ct);
        if (item is null)
        {
            return NotFound(new ApiErrorResponse("الصنف غير موجود."));
        }

        item.IsArchived = false;
        await _db.SaveChangesAsync(ct);
        return Ok(new { message = "تمت استعادة الصنف بنجاح." });
    }

    [HttpPatch("reorder")]
    [ValidateAntiForgeryToken]
    public async Task<IActionResult> Reorder([FromBody] ReorderRequest request, CancellationToken ct)
    {
        if (request?.Items is null || request.Items.Count == 0)
        {
            return BadRequest(new ApiErrorResponse("قائمة الترتيب فارغة."));
        }

        var ids = request.Items.Select(x => x.Id).ToList();
        var items = await _db.MenuItems.Where(i => ids.Contains(i.Id)).ToListAsync(ct);
        var map = request.Items.ToDictionary(x => x.Id, x => x.DisplayOrder);

        foreach (var item in items)
        {
            if (map.TryGetValue(item.Id, out var order))
            {
                item.DisplayOrder = order;
            }
        }

        await _db.SaveChangesAsync(ct);
        return Ok(new { message = "تم تحديث ترتيب الأصناف بنجاح." });
    }

    private static AdminMenuItemDto MapAdminItem(MenuItem item)
    {
        var (startingPrice, isEffectivelyAvailable) = MenuValidationService.ComputeAvailabilityAndStartingPrice(item);

        var variants = item.PricingType == PricingType.MultiVariant
            ? item.Variants
                .OrderBy(v => v.DisplayOrder)
                .ThenBy(v => v.Id)
                .Select(v => new AdminItemVariantDto(v.Id, v.Name, v.NameEn, v.Price, v.IsAvailable, v.DisplayOrder))
                .ToList()
            : new List<AdminItemVariantDto>();

        return new AdminMenuItemDto(
            item.Id,
            item.CategoryId,
            item.Category?.Name ?? string.Empty,
            item.Category?.NameEn,
            item.Name,
            item.NameEn,
            item.Description,
            item.DescriptionEn,
            item.ImageUrl,
            item.ThumbnailUrl,
            item.PricingType,
            item.PricingType == PricingType.Single ? item.SinglePrice : null,
            startingPrice,
            item.IsAvailable,
            isEffectivelyAvailable,
            item.IsVisible,
            item.IsFeatured,
            item.IsArchived,
            item.DisplayOrder,
            item.CreatedAtUtc,
            item.UpdatedAtUtc,
            variants
        );
    }
}

