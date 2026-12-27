using SkiaSharp;

namespace CafeMenu.Api.Services;

public class ImageStorageOptions
{
    public string UploadsPath { get; set; } = string.Empty;
    public long MaxFileSizeBytes { get; set; } = 5 * 1024 * 1024; // 5 MB
    public int MaxImageDimension { get; set; } = 6000;
    public int FullMaxWidth { get; set; } = 1200;
    public int ThumbMaxWidth { get; set; } = 480;
}

public class ImageUploadException : Exception
{
    public ImageUploadException(string message) : base(message) { }
}

public class ImageStorageService
{
    private static readonly HashSet<SKEncodedImageFormat> AllowedFormats = new()
    {
        SKEncodedImageFormat.Jpeg,
        SKEncodedImageFormat.Png,
        SKEncodedImageFormat.Webp
    };

    private readonly string _uploadsRoot;
    private readonly ImageStorageOptions _options;
    private readonly ILogger<ImageStorageService> _logger;

    public ImageStorageService(IConfiguration configuration, IHostEnvironment env, ILogger<ImageStorageService> logger)
    {
        _logger = logger;
        _options = configuration.GetSection("Storage").Get<ImageStorageOptions>() ?? new ImageStorageOptions();

        if (!string.IsNullOrWhiteSpace(_options.UploadsPath))
        {
            _uploadsRoot = Path.GetFullPath(_options.UploadsPath);
        }
        else
        {
            // Persistent folder outside app binary output (bin/...)
            _uploadsRoot = Path.GetFullPath(Path.Combine(env.ContentRootPath, "..", "storage", "uploads"));
        }

        Directory.CreateDirectory(_uploadsRoot);
    }

    public string UploadsRoot => _uploadsRoot;

    public async Task<(string ImageUrl, string ThumbnailUrl, int Width, int Height)> SaveImageAsync(
        IFormFile file,
        CancellationToken cancellationToken = default)
    {
        if (file is null || file.Length == 0)
        {
            throw new ImageUploadException("يرجى اختيار ملف صورة صالح.");
        }

        if (file.Length > _options.MaxFileSizeBytes)
        {
            throw new ImageUploadException("حجم الصورة يتجاوز الحد المسموح به (5 ميجابايت).");
        }

        byte[] buffer;
        await using (var ms = new MemoryStream())
        {
            await file.CopyToAsync(ms, cancellationToken);
            buffer = ms.ToArray();
        }

        using var data = SKData.CreateCopy(buffer);
        using var codec = SKCodec.Create(data);
        if (codec is null)
        {
            _logger.LogWarning("Rejected invalid image upload (cannot decode).");
            throw new ImageUploadException("الملف المرفوع ليس صورة صالحة.");
        }

        if (!AllowedFormats.Contains(codec.EncodedFormat))
        {
            throw new ImageUploadException("صيغة الصورة غير مدعومة. الصيغ المسموحة: JPG، PNG، WebP.");
        }

        var info = codec.Info;
        if (info.Width <= 0 || info.Height <= 0 ||
            info.Width > _options.MaxImageDimension || info.Height > _options.MaxImageDimension)
        {
            throw new ImageUploadException($"أبعاد الصورة تتجاوز الحد المسموح ({_options.MaxImageDimension}×{_options.MaxImageDimension} بكسل).");
        }

        using var bitmap = SKBitmap.Decode(codec);
        if (bitmap is null)
        {
            throw new ImageUploadException("تعذر قراءة محتوى الصورة المرفوعة.");
        }

        var baseId = $"{DateTime.UtcNow:yyyyMMdd}_{Guid.NewGuid():N}";
        var fullFileName = $"{baseId}.webp";
        var thumbFileName = $"{baseId}_thumb.webp";

        var fullPath = Path.Combine(_uploadsRoot, fullFileName);
        var thumbPath = Path.Combine(_uploadsRoot, thumbFileName);

        using var fullBitmap = ResizeIfNeeded(bitmap, _options.FullMaxWidth);
        using var thumbBitmap = ResizeIfNeeded(bitmap, _options.ThumbMaxWidth);

        await SaveWebpAsync(fullBitmap, fullPath, 84, cancellationToken);
        await SaveWebpAsync(thumbBitmap, thumbPath, 78, cancellationToken);

        return ($"/api/media/{fullFileName}", $"/api/media/{thumbFileName}", fullBitmap.Width, fullBitmap.Height);
    }

    private static SKBitmap ResizeIfNeeded(SKBitmap source, int maxSide)
    {
        if (source.Width <= maxSide && source.Height <= maxSide)
        {
            return source.Copy();
        }

        var ratio = Math.Min((double)maxSide / source.Width, (double)maxSide / source.Height);
        var newWidth = Math.Max(1, (int)Math.Round(source.Width * ratio));
        var newHeight = Math.Max(1, (int)Math.Round(source.Height * ratio));

        var resized = new SKBitmap(newWidth, newHeight, source.ColorType, source.AlphaType);
        using var canvas = new SKCanvas(resized);
        using var paint = new SKPaint { IsAntialias = true };
        var sampling = new SKSamplingOptions(SKFilterMode.Linear, SKMipmapMode.Linear);
        using var image = SKImage.FromBitmap(source);
        canvas.DrawImage(image, new SKRect(0, 0, newWidth, newHeight), sampling, paint);
        return resized;
    }

    private static async Task SaveWebpAsync(SKBitmap bitmap, string outputPath, int quality, CancellationToken ct)
    {
        using var image = SKImage.FromBitmap(bitmap);
        using var encoded = image.Encode(SKEncodedImageFormat.Webp, quality);
        if (encoded is null)
        {
            throw new ImageUploadException("تعذر حفظ الصورة بعد المعالجة.");
        }

        await using var fs = new FileStream(outputPath, FileMode.Create, FileAccess.Write, FileShare.None, 81920, useAsync: true);
        encoded.SaveTo(fs);
        await fs.FlushAsync(ct);
    }

    public string? ResolveSafeFilePath(string fileName)
    {
        if (string.IsNullOrWhiteSpace(fileName)) return null;
        if (fileName.Contains('/') || fileName.Contains('\\') || fileName.Contains(".."))
            return null;

        var candidate = Path.GetFullPath(Path.Combine(_uploadsRoot, fileName));
        if (!candidate.StartsWith(_uploadsRoot, StringComparison.OrdinalIgnoreCase))
            return null;

        return File.Exists(candidate) ? candidate : null;
    }

    public static string GetContentType(string filePath)
    {
        return Path.GetExtension(filePath).ToLowerInvariant() switch
        {
            ".webp" => "image/webp",
            ".jpg" or ".jpeg" => "image/jpeg",
            ".png" => "image/png",
            _ => "application/octet-stream"
        };
    }
}
