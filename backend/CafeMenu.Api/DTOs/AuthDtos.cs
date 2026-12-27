using System.ComponentModel.DataAnnotations;

namespace CafeMenu.Api.DTOs;

public class LoginRequest
{
    [Required(ErrorMessage = "البريد الإلكتروني مطلوب.")]
    [EmailAddress(ErrorMessage = "صيغة البريد الإلكتروني غير صحيحة.")]
    public string Email { get; set; } = string.Empty;

    [Required(ErrorMessage = "كلمة المرور مطلوبة.")]
    public string Password { get; set; } = string.Empty;

    public bool RememberMe { get; set; }
}

public class ChangePasswordRequest
{
    [Required(ErrorMessage = "كلمة المرور الحالية مطلوبة.")]
    public string CurrentPassword { get; set; } = string.Empty;

    [Required(ErrorMessage = "كلمة المرور الجديدة مطلوبة.")]
    [MinLength(8, ErrorMessage = "كلمة المرور الجديدة يجب ألا تقل عن 8 أحرف.")]
    public string NewPassword { get; set; } = string.Empty;
}

public record AuthUserResponse(
    string Id,
    string Email,
    string DisplayName,
    IReadOnlyList<string> Roles
);

public record CsrfTokenResponse(string Token);

