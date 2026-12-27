using CafeMenu.Api.Data;
using CafeMenu.Api.Domain;
using CafeMenu.Api.DTOs;
using CafeMenu.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace CafeMenu.Api.Controllers;

[ApiController]
[Route("api/admin/settings")]
[Authorize(Roles = DatabaseInitializer.AdminRole)]
public class AdminSettingsController : ControllerBase
{
    private readonly ApplicationDbContext _db;

    public AdminSettingsController(ApplicationDbContext db)
    {
        _db = db;
    }

    [HttpGet]
    public async Task<ActionResult<AdminCafeSettingsDto>> Get(CancellationToken ct)
    {
        var settings = await _db.CafeSettings.OrderBy(s => s.Id).FirstOrDefaultAsync(ct);
        if (settings is null)
        {
            settings = new CafeSettings { CafeName = "كافيه", Currency = "SAR" };
            _db.CafeSettings.Add(settings);
            await _db.SaveChangesAsync(ct);
        }

        return Ok(Map(settings));
    }

    [HttpPut]
    [ValidateAntiForgeryToken]
    public async Task<ActionResult<AdminCafeSettingsDto>> Update([FromBody] UpdateCafeSettingsRequest request, CancellationToken ct)
    {
        if (!ModelState.IsValid || string.IsNullOrWhiteSpace(request.CafeName))
        {
            return BadRequest(new ApiErrorResponse("يرجى التحقق من الحقول المطلوبة."));
        }

        var urlChecks = new (string Field, string? Value, string Label)[]
        {
            ("mapsUrl", request.MapsUrl, "رابط الموقع على الخرائط"),
            ("instagramUrl", request.InstagramUrl, "رابط إنستغرام"),
            ("twitterUrl", request.TwitterUrl, "رابط X / تويتر"),
            ("snapchatUrl", request.SnapchatUrl, "رابط سناب شات"),
            ("tikTokUrl", request.TikTokUrl, "رابط تيك توك"),
            ("publicMenuUrl", request.PublicMenuUrl, "الرابط العام للمنيو")
        };

        var errors = new Dictionary<string, string[]>();
        foreach (var (field, value, label) in urlChecks)
        {
            if (!MenuValidationService.IsValidHttpUrlOrEmpty(value))
            {
                errors[field] = new[] { $"{label} يجب أن يبدأ بـ http:// أو https://" };
            }
        }

        if (errors.Count > 0)
        {
            return BadRequest(new ApiErrorResponse("بعض الروابط غير صالحة.", errors));
        }

        var settings = await _db.CafeSettings.OrderBy(s => s.Id).FirstOrDefaultAsync(ct);
        if (settings is null)
        {
            settings = new CafeSettings();
            _db.CafeSettings.Add(settings);
        }

        settings.CafeName = request.CafeName.Trim();
        settings.CafeNameEn = Clean(request.CafeNameEn);
        settings.ShortDescription = Clean(request.ShortDescription);
        settings.ShortDescriptionEn = Clean(request.ShortDescriptionEn);
        settings.LogoUrl = Clean(request.LogoUrl);
        settings.CoverImageUrl = Clean(request.CoverImageUrl);
        settings.ContactPhone = Clean(request.ContactPhone);
        settings.Address = Clean(request.Address);
        settings.AddressEn = Clean(request.AddressEn);
        settings.MapsUrl = Clean(request.MapsUrl);
        settings.InstagramUrl = Clean(request.InstagramUrl);
        settings.TwitterUrl = Clean(request.TwitterUrl);
        settings.SnapchatUrl = Clean(request.SnapchatUrl);
        settings.TikTokUrl = Clean(request.TikTokUrl);
        settings.WhatsAppNumber = Clean(request.WhatsAppNumber);
        settings.WorkingHours = Clean(request.WorkingHours);
        settings.WorkingHoursEn = Clean(request.WorkingHoursEn);
        settings.Currency = string.IsNullOrWhiteSpace(request.Currency) ? "SAR" : request.Currency.Trim().ToUpperInvariant();
        settings.FooterNote = Clean(request.FooterNote);
        settings.FooterNoteEn = Clean(request.FooterNoteEn);
        settings.PublicMenuUrl = Clean(request.PublicMenuUrl);

        await _db.SaveChangesAsync(ct);
        return Ok(Map(settings));
    }

    private static string? Clean(string? value) => string.IsNullOrWhiteSpace(value) ? null : value.Trim();

    private static AdminCafeSettingsDto Map(CafeSettings s) => new(
        s.Id,
        s.CafeName,
        s.CafeNameEn,
        s.ShortDescription,
        s.ShortDescriptionEn,
        s.LogoUrl,
        s.CoverImageUrl,
        s.ContactPhone,
        s.Address,
        s.AddressEn,
        s.MapsUrl,
        s.InstagramUrl,
        s.TwitterUrl,
        s.SnapchatUrl,
        s.TikTokUrl,
        s.WhatsAppNumber,
        s.WorkingHours,
        s.WorkingHoursEn,
        s.Currency,
        s.FooterNote,
        s.FooterNoteEn,
        s.PublicMenuUrl,
        s.UpdatedAtUtc
    );
}

