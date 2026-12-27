using CafeMenu.Api.Domain;
using CafeMenu.Api.DTOs;

namespace CafeMenu.Api.Services;

public static class MenuValidationService
{
    public const decimal MaxAllowedPrice = 999999.99m;

    public static Dictionary<string, string[]> ValidateSaveMenuItem(SaveMenuItemRequest request)
    {
        var errors = new Dictionary<string, string[]>();

        if (string.IsNullOrWhiteSpace(request.Name))
        {
            errors["name"] = new[] { "اسم الصنف مطلوب." };
        }

        if (request.PricingType == PricingType.Single)
        {
            if (request.SinglePrice is null)
            {
                errors["singlePrice"] = new[] { "يرجى إدخال السعر للصنف." };
            }
            else if (request.SinglePrice < 0 || request.SinglePrice > MaxAllowedPrice)
            {
                errors["singlePrice"] = new[] { "يجب أن يكون السعر قيمة صالحة غير سالبة." };
            }
            else if (decimal.Round(request.SinglePrice.Value, 2) != request.SinglePrice.Value)
            {
                errors["singlePrice"] = new[] { "يسمح بمنزلتين عشريتين كحد أقصى للسعر." };
            }
        }
        else if (request.PricingType == PricingType.MultiVariant)
        {
            if (request.Variants is null || request.Variants.Count == 0)
            {
                errors["variants"] = new[] { "يجب إضافة حجم واحد على الأقل عند اختيار التسعير متعدد الأحجام." };
            }
            else
            {
                var variantErrors = new List<string>();
                var seenNames = new HashSet<string>(StringComparer.OrdinalIgnoreCase);

                for (var i = 0; i < request.Variants.Count; i++)
                {
                    var v = request.Variants[i];
                    if (string.IsNullOrWhiteSpace(v.Name))
                    {
                        variantErrors.Add($"اسم الحجم رقم {i + 1} مطلوب.");
                    }
                    else if (!seenNames.Add(v.Name.Trim()))
                    {
                        variantErrors.Add($"اسم الحجم «{v.Name.Trim()}» مكرر.");
                    }

                    if (v.Price < 0 || v.Price > MaxAllowedPrice)
                    {
                        variantErrors.Add($"سعر الحجم «{v.Name}» يجب أن يكون قيمة صالحة غير سالبة.");
                    }
                    else if (decimal.Round(v.Price, 2) != v.Price)
                    {
                        variantErrors.Add($"سعر الحجم «{v.Name}» يسمح بمنزلتين عشريتين كحد أقصى.");
                    }
                }

                if (variantErrors.Count > 0)
                {
                    errors["variants"] = variantErrors.ToArray();
                }
            }
        }
        else
        {
            errors["pricingType"] = new[] { "طريقة التسعير غير صالحة." };
        }

        return errors;
    }

    public static (decimal? StartingPrice, bool IsEffectivelyAvailable) ComputeAvailabilityAndStartingPrice(MenuItem item)
    {
        if (item.PricingType == PricingType.Single)
        {
            return (item.SinglePrice, item.IsAvailable);
        }

        var availableVariants = item.Variants.Where(v => v.IsAvailable).ToList();
        if (!item.IsAvailable || availableVariants.Count == 0)
        {
            return (null, false);
        }

        return (availableVariants.Min(v => v.Price), true);
    }

    public static string? NormalizeOptionalUrl(string? url)
    {
        if (string.IsNullOrWhiteSpace(url)) return null;
        var trimmed = url.Trim();
        return trimmed;
    }

    public static bool IsValidHttpUrlOrEmpty(string? url)
    {
        if (string.IsNullOrWhiteSpace(url)) return true;
        return Uri.TryCreate(url.Trim(), UriKind.Absolute, out var uri)
               && (uri.Scheme == Uri.UriSchemeHttp || uri.Scheme == Uri.UriSchemeHttps);
    }
}

