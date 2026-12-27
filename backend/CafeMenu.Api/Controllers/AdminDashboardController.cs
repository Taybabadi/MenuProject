using CafeMenu.Api.Data;
using CafeMenu.Api.DTOs;
using CafeMenu.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace CafeMenu.Api.Controllers;

[ApiController]
[Route("api/admin/dashboard")]
[Authorize(Roles = DatabaseInitializer.AdminRole)]
public class AdminDashboardController : ControllerBase
{
    private readonly ApplicationDbContext _db;

    public AdminDashboardController(ApplicationDbContext db)
    {
        _db = db;
    }

    [HttpGet]
    public async Task<ActionResult<DashboardSummaryDto>> GetSummary(CancellationToken ct)
    {
        var categoriesCount = await _db.Categories.CountAsync(ct);

        var items = await _db.MenuItems
            .AsNoTracking()
            .Include(i => i.Variants)
            .ToListAsync(ct);

        var activeItems = items.Where(i => !i.IsArchived).ToList();
        var itemsCount = activeItems.Count;
        var hiddenItemsCount = activeItems.Count(i => !i.IsVisible);
        var unavailableItemsCount = activeItems.Count(i => !MenuValidationService.ComputeAvailabilityAndStartingPrice(i).IsEffectivelyAvailable);
        var archivedItemsCount = items.Count(i => i.IsArchived);

        var settings = await _db.CafeSettings.AsNoTracking().OrderBy(s => s.Id).FirstOrDefaultAsync(ct);

        return Ok(new DashboardSummaryDto(
            categoriesCount,
            itemsCount,
            unavailableItemsCount,
            hiddenItemsCount,
            archivedItemsCount,
            settings?.PublicMenuUrl,
            settings?.CafeName ?? "الكافيه"
        ));
    }
}

