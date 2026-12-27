using CafeMenu.Api.Data;
using CafeMenu.Api.Domain;
using CafeMenu.Api.DTOs;
using Microsoft.AspNetCore.Antiforgery;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;

namespace CafeMenu.Api.Controllers;

[ApiController]
[Route("api/auth")]
public class AuthController : ControllerBase
{
    private readonly SignInManager<ApplicationUser> _signInManager;
    private readonly UserManager<ApplicationUser> _userManager;
    private readonly IAntiforgery _antiforgery;
    private readonly ILogger<AuthController> _logger;

    public AuthController(
        SignInManager<ApplicationUser> signInManager,
        UserManager<ApplicationUser> userManager,
        IAntiforgery antiforgery,
        ILogger<AuthController> logger)
    {
        _signInManager = signInManager;
        _userManager = userManager;
        _antiforgery = antiforgery;
        _logger = logger;
    }

    [HttpGet("csrf")]
    [ResponseCache(NoStore = true, Location = ResponseCacheLocation.None)]
    public ActionResult<CsrfTokenResponse> GetCsrfToken()
    {
        var tokens = _antiforgery.GetAndStoreTokens(HttpContext);
        return Ok(new CsrfTokenResponse(tokens.RequestToken ?? string.Empty));
    }

    [HttpPost("login")]
    [EnableRateLimiting("login")]
    [ValidateAntiForgeryToken]
    public async Task<ActionResult<AuthUserResponse>> Login([FromBody] LoginRequest request)
    {
        if (!ModelState.IsValid)
        {
            return BadRequest(new ApiErrorResponse("يرجى التحقق من البيانات المدخلة."));
        }

        var email = request.Email.Trim();
        var user = await _userManager.FindByEmailAsync(email);
        if (user is null)
        {
            return Unauthorized(new ApiErrorResponse("البريد الإلكتروني أو كلمة المرور غير صحيحة."));
        }

        var result = await _signInManager.PasswordSignInAsync(
            user,
            request.Password,
            isPersistent: request.RememberMe,
            lockoutOnFailure: true);

        if (result.IsLockedOut)
        {
            _logger.LogWarning("Admin account locked out due to failed attempts.");
            return StatusCode(StatusCodes.Status429TooManyRequests,
                new ApiErrorResponse("تم قفل الحساب مؤقتًا بسبب تكرار محاولات الدخول الخاطئة. يرجى المحاولة بعد عدة دقائق."));
        }

        if (!result.Succeeded)
        {
            return Unauthorized(new ApiErrorResponse("البريد الإلكتروني أو كلمة المرور غير صحيحة."));
        }

        var roles = await _userManager.GetRolesAsync(user);
        if (!roles.Contains(DatabaseInitializer.AdminRole))
        {
            await _signInManager.SignOutAsync();
            return StatusCode(StatusCodes.Status403Forbidden,
                new ApiErrorResponse("ليس لديك صلاحية الدخول إلى لوحة الإدارة."));
        }

        // Refresh CSRF token for authenticated principal
        _antiforgery.GetAndStoreTokens(HttpContext);

        return Ok(new AuthUserResponse(
            user.Id,
            user.Email ?? string.Empty,
            user.DisplayName ?? user.Email ?? "المدير",
            roles.ToList()
        ));
    }

    [HttpPost("logout")]
    [Authorize(Roles = DatabaseInitializer.AdminRole)]
    [ValidateAntiForgeryToken]
    public async Task<IActionResult> Logout()
    {
        await _signInManager.SignOutAsync();
        return Ok(new { message = "تم تسجيل الخروج بنجاح." });
    }

    [HttpGet("me")]
    [Authorize(Roles = DatabaseInitializer.AdminRole)]
    [ResponseCache(NoStore = true, Location = ResponseCacheLocation.None)]
    public async Task<ActionResult<AuthUserResponse>> Me()
    {
        var user = await _userManager.GetUserAsync(User);
        if (user is null)
        {
            return Unauthorized(new ApiErrorResponse("انتهت الجلسة. يرجى تسجيل الدخول مجددًا."));
        }

        var roles = await _userManager.GetRolesAsync(user);
        return Ok(new AuthUserResponse(
            user.Id,
            user.Email ?? string.Empty,
            user.DisplayName ?? user.Email ?? "المدير",
            roles.ToList()
        ));
    }

    [HttpPost("change-password")]
    [Authorize(Roles = DatabaseInitializer.AdminRole)]
    [ValidateAntiForgeryToken]
    public async Task<IActionResult> ChangePassword([FromBody] ChangePasswordRequest request)
    {
        if (!ModelState.IsValid)
        {
            return BadRequest(new ApiErrorResponse("يرجى التحقق من كلمة المرور الحالية والجديدة."));
        }

        var user = await _userManager.GetUserAsync(User);
        if (user is null)
        {
            return Unauthorized(new ApiErrorResponse("انتهت الجلسة. يرجى تسجيل الدخول مجددًا."));
        }

        var result = await _userManager.ChangePasswordAsync(user, request.CurrentPassword, request.NewPassword);
        if (!result.Succeeded)
        {
            var errors = result.Errors.Select(e => e.Code switch
            {
                "PasswordMismatch" => "كلمة المرور الحالية غير صحيحة.",
                "PasswordTooShort" => "كلمة المرور الجديدة قصيرة جدًا.",
                "PasswordRequiresDigit" => "يجب أن تحتوي كلمة المرور على رقم واحد على الأقل.",
                "PasswordRequiresLower" => "يجب أن تحتوي كلمة المرور على حرف صغير واحد على الأقل.",
                "PasswordRequiresUpper" => "يجب أن تحتوي كلمة المرور على حرف كبير واحد على الأقل.",
                _ => "تعذر تغيير كلمة المرور. يرجى اختيار كلمة مرور أقوى."
            }).ToArray();

            return BadRequest(new ApiErrorResponse(errors.First(), new Dictionary<string, string[]> { ["password"] = errors }));
        }

        await _signInManager.RefreshSignInAsync(user);
        return Ok(new { message = "تم تغيير كلمة المرور بنجاح." });
    }
}

