using CafeMenu.Api.Data;
using CafeMenu.Api.Domain;
using CafeMenu.Api.DTOs;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace CafeMenu.Api.Controllers;

[ApiController]
[Route("api/admin/categories")]
[Authorize(Roles = DatabaseInitializer.AdminRole)]
public class AdminCategoriesController : ControllerBase
{
    private readonly ApplicationDbContext _db;

    public AdminCategoriesController(ApplicationDbContext db)
    {
        _db = db;
    }

    [HttpGet]
    public async Task<ActionResult<IReadOnlyList<AdminCategoryDto>>> GetAll(CancellationToken ct)
    {
        var categories = await _db.Categories
            .AsNoTracking()
            .OrderBy(c => c.DisplayOrder)
            .ThenBy(c => c.Id)
            .Select(c => new AdminCategoryDto(
                c.Id,
                c.Name,
                c.NameEn,
                c.DisplayOrder,
                c.IsVisible,
                c.Items.Count(i => !i.IsArchived),
                c.CreatedAtUtc,
                c.UpdatedAtUtc
            ))
            .ToListAsync(ct);

        return Ok(categories);
    }

    [HttpPost]
    [ValidateAntiForgeryToken]
    public async Task<ActionResult<AdminCategoryDto>> Create([FromBody] SaveCategoryRequest request, CancellationToken ct)
    {
        if (!ModelState.IsValid || string.IsNullOrWhiteSpace(request.Name))
        {
            return BadRequest(new ApiErrorResponse("يرجى إدخال اسم قسم صالح."));
        }

        var maxOrder = await _db.Categories.AnyAsync(ct)
            ? await _db.Categories.MaxAsync(c => c.DisplayOrder, ct)
            : 0;

        var category = new Category
        {
            Name = request.Name.Trim(),
            NameEn = string.IsNullOrWhiteSpace(request.NameEn) ? null : request.NameEn.Trim(),
            DisplayOrder = request.DisplayOrder > 0 ? request.DisplayOrder : maxOrder + 1,
            IsVisible = request.IsVisible
        };

        _db.Categories.Add(category);
        await _db.SaveChangesAsync(ct);

        var dto = new AdminCategoryDto(
            category.Id,
            category.Name,
            category.NameEn,
            category.DisplayOrder,
            category.IsVisible,
            0,
            category.CreatedAtUtc,
            category.UpdatedAtUtc
        );

        return CreatedAtAction(nameof(GetAll), new { id = category.Id }, dto);
    }

    [HttpPut("{id:int}")]
    [ValidateAntiForgeryToken]
    public async Task<ActionResult<AdminCategoryDto>> Update(int id, [FromBody] SaveCategoryRequest request, CancellationToken ct)
    {
        if (!ModelState.IsValid || string.IsNullOrWhiteSpace(request.Name))
        {
            return BadRequest(new ApiErrorResponse("يرجى إدخال اسم قسم صالح."));
        }

        var category = await _db.Categories
            .Include(c => c.Items)
            .FirstOrDefaultAsync(c => c.Id == id, ct);

        if (category is null)
        {
            return NotFound(new ApiErrorResponse("القسم غير موجود."));
        }

        category.Name = request.Name.Trim();
        category.NameEn = string.IsNullOrWhiteSpace(request.NameEn) ? null : request.NameEn.Trim();
        category.DisplayOrder = request.DisplayOrder;
        category.IsVisible = request.IsVisible;

        await _db.SaveChangesAsync(ct);

        return Ok(new AdminCategoryDto(
            category.Id,
            category.Name,
            category.NameEn,
            category.DisplayOrder,
            category.IsVisible,
            category.Items.Count(i => !i.IsArchived),
            category.CreatedAtUtc,
            category.UpdatedAtUtc
        ));
    }

    [HttpPatch("{id:int}/visibility")]
    [ValidateAntiForgeryToken]
    public async Task<ActionResult<AdminCategoryDto>> UpdateVisibility(int id, [FromBody] UpdateVisibilityRequest request, CancellationToken ct)
    {
        var category = await _db.Categories
            .Include(c => c.Items)
            .FirstOrDefaultAsync(c => c.Id == id, ct);

        if (category is null)
        {
            return NotFound(new ApiErrorResponse("القسم غير موجود."));
        }

        category.IsVisible = request.IsVisible;
        await _db.SaveChangesAsync(ct);

        return Ok(new AdminCategoryDto(
            category.Id,
            category.Name,
            category.NameEn,
            category.DisplayOrder,
            category.IsVisible,
            category.Items.Count(i => !i.IsArchived),
            category.CreatedAtUtc,
            category.UpdatedAtUtc
        ));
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
        var categories = await _db.Categories.Where(c => ids.Contains(c.Id)).ToListAsync(ct);
        var map = request.Items.ToDictionary(x => x.Id, x => x.DisplayOrder);

        foreach (var cat in categories)
        {
            if (map.TryGetValue(cat.Id, out var order))
            {
                cat.DisplayOrder = order;
            }
        }

        await _db.SaveChangesAsync(ct);
        return Ok(new { message = "تم تحديث ترتيب الأقسام بنجاح." });
    }

    [HttpDelete("{id:int}")]
    [ValidateAntiForgeryToken]
    public async Task<IActionResult> Delete(int id, CancellationToken ct)
    {
        var category = await _db.Categories
            .Include(c => c.Items)
            .FirstOrDefaultAsync(c => c.Id == id, ct);

        if (category is null)
        {
            return NotFound(new ApiErrorResponse("القسم غير موجود."));
        }

        if (category.Items.Count > 0)
        {
            return Conflict(new ApiErrorResponse(
                $"لا يمكن حذف القسم «{category.Name}» لأنه يحتوي على {category.Items.Count} صنف. يرجى نقل الأصناف إلى قسم آخر أولًا."));
        }

        _db.Categories.Remove(category);
        await _db.SaveChangesAsync(ct);
        return NoContent();
    }
}

