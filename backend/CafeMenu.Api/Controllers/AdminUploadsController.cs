using CafeMenu.Api.Data;
using CafeMenu.Api.DTOs;
using CafeMenu.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace CafeMenu.Api.Controllers;

[ApiController]
[Route("api/admin/uploads")]
[Authorize(Roles = DatabaseInitializer.AdminRole)]
public class AdminUploadsController : ControllerBase
{
    private readonly ImageStorageService _storage;

    public AdminUploadsController(ImageStorageService storage)
    {
        _storage = storage;
    }

    [HttpPost]
    [ValidateAntiForgeryToken]
    [RequestSizeLimit(6 * 1024 * 1024)]
    public async Task<ActionResult<ImageUploadResponse>> Upload(IFormFile file, CancellationToken ct)
    {
        var (imageUrl, thumbUrl, width, height) = await _storage.SaveImageAsync(file, ct);
        return Ok(new ImageUploadResponse(imageUrl, thumbUrl, width, height));
    }
}

