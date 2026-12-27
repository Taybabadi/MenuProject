using Microsoft.AspNetCore.Identity;

namespace CafeMenu.Api.Domain;

public class ApplicationUser : IdentityUser
{
    public string? DisplayName { get; set; }
    public DateTime CreatedAtUtc { get; set; } = DateTime.UtcNow;
}

