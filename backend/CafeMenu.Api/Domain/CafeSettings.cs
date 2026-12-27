namespace CafeMenu.Api.Domain;

public class CafeSettings
{
    public int Id { get; set; }
    public string CafeName { get; set; } = "أنغام الجوري";
    public string? CafeNameEn { get; set; }
    public string? ShortDescription { get; set; }
    public string? ShortDescriptionEn { get; set; }
    public string? LogoUrl { get; set; }
    public string? CoverImageUrl { get; set; }
    public string? ContactPhone { get; set; }
    public string? Address { get; set; }
    public string? AddressEn { get; set; }
    public string? MapsUrl { get; set; }
    public string? InstagramUrl { get; set; }
    public string? TwitterUrl { get; set; }
    public string? SnapchatUrl { get; set; }
    public string? TikTokUrl { get; set; }
    public string? WhatsAppNumber { get; set; }
    public string? WorkingHours { get; set; }
    public string? WorkingHoursEn { get; set; }
    public string Currency { get; set; } = "SAR";
    public string? FooterNote { get; set; }
    public string? FooterNoteEn { get; set; }
    public string? PublicMenuUrl { get; set; }
    public DateTime CreatedAtUtc { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAtUtc { get; set; } = DateTime.UtcNow;
}

