using CafeMenu.Api.Domain;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

namespace CafeMenu.Api.Data;

public static class DatabaseInitializer
{
    public const string AdminRole = "Admin";

    public static async Task InitializeAsync(IServiceProvider services, IConfiguration configuration, ILogger logger)
    {
        using var scope = services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<ApplicationDbContext>();

        if (db.Database.IsNpgsql())
        {
            await db.Database.MigrateAsync();
        }
        else
        {
            await db.Database.EnsureCreatedAsync();
        }

        var roleManager = scope.ServiceProvider.GetRequiredService<RoleManager<IdentityRole>>();
        if (!await roleManager.RoleExistsAsync(AdminRole))
        {
            await roleManager.CreateAsync(new IdentityRole(AdminRole));
        }

        if (!await db.CafeSettings.AnyAsync())
        {
            db.CafeSettings.Add(new CafeSettings
            {
                CafeName = "أنغام الجوري",
                CafeNameEn = "Angham Al-Jouri",
                ShortDescription = "ضيافة سودانية أصيلة • جبنة محمصة على أصولها، مشروبات تقليدية منعشة، وحلويات طازجة يوميًا.",
                ShortDescriptionEn = "Authentic Sudanese hospitality • Freshly roasted Jabana coffee, traditional chilled drinks, and homemade sweets.",
                CoverImageUrl = "/images/hero-banner.jpg",
                WorkingHours = "يوميًا: 8:00 صباحًا – 1:00 بعد منتصف الليل",
                WorkingHoursEn = "Daily: 8:00 AM – 1:00 AM",
                FooterNote = "حبابكم عشرة في أنغام الجوري • جميع الأسعار تشمل ضريبة القيمة المضافة.",
                FooterNoteEn = "Welcome to Angham Al-Jouri • All prices include VAT.",
                Currency = "SAR",
                PublicMenuUrl = configuration["App:PublicMenuUrl"]
            });
            await db.SaveChangesAsync();
        }

        await EnsureInitialAdminFromConfigAsync(scope.ServiceProvider, configuration, logger);

        if (configuration.GetValue<bool>("SeedDemoData"))
        {
            await SeedDemoDataIfEmptyAsync(db, logger);
        }
    }

    public static async Task<bool> CreateAdminFromEnvironmentAsync(IServiceProvider services, IConfiguration configuration, ILogger logger)
    {
        using var scope = services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<ApplicationDbContext>();
        if (db.Database.IsNpgsql())
        {
            await db.Database.MigrateAsync();
        }
        else
        {
            await db.Database.EnsureCreatedAsync();
        }

        var roleManager = scope.ServiceProvider.GetRequiredService<RoleManager<IdentityRole>>();
        if (!await roleManager.RoleExistsAsync(AdminRole))
        {
            await roleManager.CreateAsync(new IdentityRole(AdminRole));
        }

        var email = Environment.GetEnvironmentVariable("ADMIN_EMAIL")
                    ?? configuration["InitialAdmin:Email"];
        var password = Environment.GetEnvironmentVariable("ADMIN_PASSWORD")
                       ?? configuration["InitialAdmin:Password"];
        var displayName = Environment.GetEnvironmentVariable("ADMIN_NAME")
                          ?? configuration["InitialAdmin:DisplayName"]
                          ?? "مدير أنغام الجوري";

        if (string.IsNullOrWhiteSpace(email) || string.IsNullOrWhiteSpace(password))
        {
            logger.LogError("يرجى تمرير متغيرات البيئة ADMIN_EMAIL و ADMIN_PASSWORD لإنشاء حساب المدير الأول.");
            return false;
        }

        var userManager = scope.ServiceProvider.GetRequiredService<UserManager<ApplicationUser>>();
        var existing = await userManager.FindByEmailAsync(email);
        if (existing is not null)
        {
            if (!await userManager.IsInRoleAsync(existing, AdminRole))
            {
                await userManager.AddToRoleAsync(existing, AdminRole);
            }
            logger.LogInformation("حساب المدير موجود مسبقًا وتم التأكد من صلاحياته.");
            return true;
        }

        var user = new ApplicationUser
        {
            UserName = email,
            Email = email,
            EmailConfirmed = true,
            DisplayName = displayName
        };

        var result = await userManager.CreateAsync(user, password);
        if (!result.Succeeded)
        {
            var errors = string.Join("; ", result.Errors.Select(e => e.Description));
            logger.LogError("فشل إنشاء حساب المدير: {Errors}", errors);
            return false;
        }

        await userManager.AddToRoleAsync(user, AdminRole);
        logger.LogInformation("تم إنشاء حساب المدير الأول بنجاح.");
        return true;
    }

    private static async Task EnsureInitialAdminFromConfigAsync(IServiceProvider sp, IConfiguration configuration, ILogger logger)
    {
        var email = configuration["InitialAdmin:Email"] ?? Environment.GetEnvironmentVariable("ADMIN_EMAIL");
        var password = configuration["InitialAdmin:Password"] ?? Environment.GetEnvironmentVariable("ADMIN_PASSWORD");
        if (string.IsNullOrWhiteSpace(email) || string.IsNullOrWhiteSpace(password))
        {
            return;
        }

        var userManager = sp.GetRequiredService<UserManager<ApplicationUser>>();
        var admins = await userManager.GetUsersInRoleAsync(AdminRole);
        if (admins.Count > 0)
        {
            return;
        }

        var existing = await userManager.FindByEmailAsync(email);
        if (existing is null)
        {
            var user = new ApplicationUser
            {
                UserName = email,
                Email = email,
                EmailConfirmed = true,
                DisplayName = configuration["InitialAdmin:DisplayName"] ?? "مدير أنغام الجوري"
            };
            var result = await userManager.CreateAsync(user, password);
            if (result.Succeeded)
            {
                await userManager.AddToRoleAsync(user, AdminRole);
                logger.LogInformation("تم إنشاء حساب المدير الأول من متغيرات البيئة.");
            }
            else
            {
                logger.LogWarning("تعذر إنشاء المدير الأول: {Errors}", string.Join(", ", result.Errors.Select(e => e.Description)));
            }
        }
    }

    private static async Task SeedDemoDataIfEmptyAsync(ApplicationDbContext db, ILogger logger)
    {
        if (await db.Categories.AnyAsync())
        {
            return;
        }

        logger.LogInformation("إدخال بيانات تجريبية سودانية توضيحية لكافيه أنغام الجوري.");

        var jabana = new Category { Name = "الجبنة والقهوة السودانية", NameEn = "Sudanese Jabana & Coffee", DisplayOrder = 1, IsVisible = true };
        var hotTea = new Category { Name = "الشاي والمشروبات الساخنة", NameEn = "Spiced Teas & Hot Drinks", DisplayOrder = 2, IsVisible = true };
        var coldSudanese = new Category { Name = "مشروبات سودانية باردة", NameEn = "Traditional Cold Drinks", DisplayOrder = 3, IsVisible = true };
        var specialtyCold = new Category { Name = "قهوة باردة ومختصة", NameEn = "Iced & Specialty Coffee", DisplayOrder = 4, IsVisible = true };
        var desserts = new Category { Name = "حلويات وضيافة", NameEn = "Sweets & Treats", DisplayOrder = 5, IsVisible = true };

        db.Categories.AddRange(jabana, hotTea, coldSudanese, specialtyCold, desserts);
        await db.SaveChangesAsync();

        var items = new List<MenuItem>
        {
            new()
            {
                CategoryId = jabana.Id,
                Name = "جبنة سودانية بالزنجبيل",
                NameEn = "Sudanese Jabana with Ginger",
                Description = "قهوة سودانية محمصة طازجة في الجبنة الفخارية مع الزنجبيل العطري، تُقدم ساخنة بالفناجين التقليدية.",
                DescriptionEn = "Freshly roasted Sudanese coffee brewed in a traditional clay Jabana pot infused with aromatic ginger.",
                ImageUrl = "/images/jabana-coffee.jpg",
                ThumbnailUrl = "/images/jabana-coffee.jpg",
                PricingType = PricingType.MultiVariant,
                SinglePrice = null,
                IsAvailable = true,
                IsVisible = true,
                IsFeatured = true,
                DisplayOrder = 1,
                Variants = new List<ItemVariant>
                {
                    new() { Name = "فنجان", NameEn = "Single Cup", Price = 10.00m, IsAvailable = true, DisplayOrder = 1 },
                    new() { Name = "جبنة صغيرة (شخصين)", NameEn = "Small Jabana (2 Guests)", Price = 24.00m, IsAvailable = true, DisplayOrder = 2 },
                    new() { Name = "جبنة كبيرة (مجلس)", NameEn = "Large Jabana (Group)", Price = 38.00m, IsAvailable = true, DisplayOrder = 3 }
                }
            },
            new()
            {
                CategoryId = jabana.Id,
                Name = "جبنة سودانية بالهيل والقرنفل",
                NameEn = "Jabana with Cardamom & Clove",
                Description = "توليفة سودانية أصيلة بنكهة الهيل الأخضر ولمسة قرنفل دافئة.",
                DescriptionEn = "Authentic Sudanese brew infused with green cardamom and a warm hint of clove.",
                ImageUrl = "/images/jabana-coffee.jpg",
                ThumbnailUrl = "/images/jabana-coffee.jpg",
                PricingType = PricingType.MultiVariant,
                SinglePrice = null,
                IsAvailable = true,
                IsVisible = true,
                IsFeatured = true,
                DisplayOrder = 2,
                Variants = new List<ItemVariant>
                {
                    new() { Name = "فنجان", NameEn = "Single Cup", Price = 11.00m, IsAvailable = true, DisplayOrder = 1 },
                    new() { Name = "جبنة صغيرة", NameEn = "Small Jabana", Price = 26.00m, IsAvailable = true, DisplayOrder = 2 },
                    new() { Name = "جبنة كبيرة", NameEn = "Large Jabana", Price = 40.00m, IsAvailable = true, DisplayOrder = 3 }
                }
            },
            new()
            {
                CategoryId = jabana.Id,
                Name = "قهوة أنغام الجوري الخاصة",
                NameEn = "Angham Al-Jouri Signature Coffee",
                Description = "خلطة الكافيه الخاصة من البن المحمص مع لمسة ورد جوري وزنجبيل خفيف.",
                DescriptionEn = "House signature roasted coffee delicately scented with Damascus rose and light ginger.",
                ImageUrl = "/images/hero-banner.jpg",
                ThumbnailUrl = "/images/hero-banner.jpg",
                PricingType = PricingType.Single,
                SinglePrice = 16.00m,
                IsAvailable = true,
                IsVisible = true,
                IsFeatured = true,
                DisplayOrder = 3
            },
            new()
            {
                CategoryId = hotTea.Id,
                Name = "شاي سوداني مقنن بالنعناع",
                NameEn = "Sudanese Mint Spiced Tea",
                Description = "شاي أحمر سوداني مخمّر على نار هادئة مع أوراق النعناع الطازج والقرنفل.",
                DescriptionEn = "Slow-brewed Sudanese black tea with fresh mint leaves and aromatic spices.",
                ImageUrl = "/images/sudanese-tea.jpg",
                ThumbnailUrl = "/images/sudanese-tea.jpg",
                PricingType = PricingType.MultiVariant,
                SinglePrice = null,
                IsAvailable = true,
                IsVisible = true,
                DisplayOrder = 1,
                Variants = new List<ItemVariant>
                {
                    new() { Name = "كباية", NameEn = "Glass", Price = 9.00m, IsAvailable = true, DisplayOrder = 1 },
                    new() { Name = "براد صغير", NameEn = "Small Pot", Price = 20.00m, IsAvailable = true, DisplayOrder = 2 },
                    new() { Name = "براد كبير", NameEn = "Large Pot", Price = 32.00m, IsAvailable = true, DisplayOrder = 3 }
                }
            },
            new()
            {
                CategoryId = hotTea.Id,
                Name = "شاي بلبن (شاي حليب مبهر)",
                NameEn = "Sudanese Spiced Milk Tea",
                Description = "شاي بالحليب الكريمي مع القرفة والهيل بطعم سوداني دافئ.",
                DescriptionEn = "Creamy Sudanese milk tea steeped with cinnamon and cardamom.",
                PricingType = PricingType.Single,
                SinglePrice = 14.00m,
                IsAvailable = true,
                IsVisible = true,
                DisplayOrder = 2
            },
            new()
            {
                CategoryId = coldSudanese.Id,
                Name = "كركديه سوداني مثلج",
                NameEn = "Iced Sudanese Karkadeh (Hibiscus)",
                Description = "مستخلص زهور الكركديه السوداني الفاخر، يُقدم باردًا ومنعشًا بحلاوة متوازنة.",
                DescriptionEn = "Chilled premium Sudanese hibiscus infusion, lightly sweetened and refreshing.",
                ImageUrl = "/images/karkadeh-iced.jpg",
                ThumbnailUrl = "/images/karkadeh-iced.jpg",
                PricingType = PricingType.MultiVariant,
                SinglePrice = null,
                IsAvailable = true,
                IsVisible = true,
                IsFeatured = true,
                DisplayOrder = 1,
                Variants = new List<ItemVariant>
                {
                    new() { Name = "وسط", NameEn = "Medium", Price = 15.00m, IsAvailable = true, DisplayOrder = 1 },
                    new() { Name = "كبير", NameEn = "Large", Price = 19.00m, IsAvailable = true, DisplayOrder = 2 }
                }
            },
            new()
            {
                CategoryId = coldSudanese.Id,
                Name = "عرديب (تمر هندي طبيعي)",
                NameEn = "Chilled Aradeib (Tamarind)",
                Description = "مشروب العرديب السوداني الطبيعي المنعش المحضّر يوميًا.",
                DescriptionEn = "Traditional chilled Sudanese tamarind drink prepared fresh daily.",
                PricingType = PricingType.MultiVariant,
                SinglePrice = null,
                IsAvailable = true,
                IsVisible = true,
                DisplayOrder = 2,
                Variants = new List<ItemVariant>
                {
                    new() { Name = "وسط", NameEn = "Medium", Price = 15.00m, IsAvailable = true, DisplayOrder = 1 },
                    new() { Name = "كبير", NameEn = "Large", Price = 19.00m, IsAvailable = true, DisplayOrder = 2 }
                }
            },
            new()
            {
                CategoryId = coldSudanese.Id,
                Name = "قونقوليز (عصير التبلدي)",
                NameEn = "Gongoleiz (Baobab Juice)",
                Description = "مشروب التبلدي السوداني الأصيل بقوام غني ونكهة طبيعية مميزة.",
                DescriptionEn = "Authentic Sudanese baobab fruit drink with a smooth, tangy-sweet flavor.",
                PricingType = PricingType.Single,
                SinglePrice = 17.00m,
                IsAvailable = true,
                IsVisible = true,
                IsFeatured = true,
                DisplayOrder = 3
            },
            new()
            {
                CategoryId = specialtyCold.Id,
                Name = "سبانش لاتيه بارد",
                NameEn = "Iced Spanish Latte",
                Description = "إسبريسو مختص مع حليب بارد وحليب مكثف محلى.",
                DescriptionEn = "Specialty espresso layered over chilled milk and sweetened condensed milk.",
                PricingType = PricingType.MultiVariant,
                SinglePrice = null,
                IsAvailable = true,
                IsVisible = true,
                DisplayOrder = 1,
                Variants = new List<ItemVariant>
                {
                    new() { Name = "وسط", NameEn = "Medium", Price = 20.00m, IsAvailable = true, DisplayOrder = 1 },
                    new() { Name = "كبير", NameEn = "Large", Price = 24.00m, IsAvailable = true, DisplayOrder = 2 }
                }
            },
            new()
            {
                CategoryId = specialtyCold.Id,
                Name = "آيس روز لاتيه (لاتيه الجوري)",
                NameEn = "Iced Rose Latte (Al-Jouri)",
                Description = "إسبريسو بارد مع الحليب ونكهة الورد الجوري الناعمة.",
                DescriptionEn = "Chilled espresso and milk infused with delicate Damascus rose syrup.",
                ImageUrl = "/images/rose-latte.jpg",
                ThumbnailUrl = "/images/rose-latte.jpg",
                PricingType = PricingType.Single,
                SinglePrice = 22.00m,
                IsAvailable = true,
                IsVisible = true,
                IsFeatured = true,
                DisplayOrder = 2
            },
            new()
            {
                CategoryId = desserts.Id,
                Name = "لقيمات ساخنة بالدبس والسمسم",
                NameEn = "Warm Luqaimat with Date Syrup",
                Description = "لقيمات مقرمشة محضّرة عند الطلب تُقدم مع دبس التمر أو العسل والسمسم.",
                DescriptionEn = "Crispy golden dumplings served warm with date syrup or honey and toasted sesame.",
                ImageUrl = "/images/luqaimat-sweets.jpg",
                ThumbnailUrl = "/images/luqaimat-sweets.jpg",
                PricingType = PricingType.Single,
                SinglePrice = 18.00m,
                IsAvailable = true,
                IsVisible = true,
                IsFeatured = true,
                DisplayOrder = 1
            },
            new()
            {
                CategoryId = desserts.Id,
                Name = "بسبوسة بالقشطة والورد",
                NameEn = "Cream Basbousa with Rose",
                Description = "بسبوسة طرية محشوة بالقشطة ومزينة بالفستق وبتلات الورد الجوري.",
                DescriptionEn = "Soft semolina cake filled with clotted cream, topped with pistachios and rose petals.",
                PricingType = PricingType.Single,
                SinglePrice = 20.00m,
                IsAvailable = true,
                IsVisible = true,
                DisplayOrder = 2
            },
            new()
            {
                CategoryId = desserts.Id,
                Name = "كيكة التمر بالكراميل",
                NameEn = "Warm Date Cake with Caramel",
                Description = "كيكة تمر دافئة مع صوص الكراميل المملح، مثالية مع الجبنة.",
                DescriptionEn = "Warm spiced date cake drizzled with salted caramel — pairs perfectly with Jabana.",
                PricingType = PricingType.Single,
                SinglePrice = 23.00m,
                IsAvailable = false,
                IsVisible = true,
                DisplayOrder = 3
            }
        };

        db.MenuItems.AddRange(items);
        await db.SaveChangesAsync();
    }
}
