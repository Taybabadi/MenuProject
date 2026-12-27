using CafeMenu.Api.Services;
using Microsoft.AspNetCore.Mvc;

namespace CafeMenu.Api.Controllers;

[ApiController]
[Route("api/media")]
public class MediaController : ControllerBase
{
    private readonly ImageStorageService _storage;

    public MediaController(ImageStorageService storage)
    {
        _storage = storage;
    }

    [HttpGet("{fileName}")]
    public IActionResult GetMedia(string fileName)
    {
        var fullPath = _storage.ResolveSafeFilePath(fileName);
        if (fullPath is null)
        {
            return NotFound();
        }

        Response.Headers["X-Content-Type-Options"] = "nosniff";
        Response.Headers["Cache-Control"] = "public, max-age=31536000, immutable";

        var contentType = ImageStorageService.GetContentType(fullPath);
        return PhysicalFile(fullPath, contentType);
    }
}

