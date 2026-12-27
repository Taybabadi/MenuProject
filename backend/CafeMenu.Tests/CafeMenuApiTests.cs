using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text;
using System.Text.Json;
using CafeMenu.Api.Data;
using CafeMenu.Api.Domain;
using CafeMenu.Api.DTOs;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using SkiaSharp;

namespace CafeMenu.Tests;

public class CafeMenuWebFactory : WebApplicationFactory<Program>, IAsyncLifetime
{
    private readonly SqliteConnection _connection = new("DataSource=:memory:");
    private readonly string _tempUploads = Path.Combine(Path.GetTempPath(), $"cafemenu_test_uploads_{Guid.NewGuid():N}");

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        builder.UseEnvironment("Testing");
        builder.UseSetting("Storage:UploadsPath", _tempUploads);

        builder.ConfigureServices(services =>
        {
            var descriptor = services.SingleOrDefault(d => d.ServiceType == typeof(DbContextOptions<ApplicationDbContext>));
            if (descriptor is not null) services.Remove(descriptor);

            services.AddDbContext<ApplicationDbContext>(options =>
            {
                options.UseSqlite(_connection);
            });
        });
    }

    public async Task InitializeAsync()
    {
        await _connection.OpenAsync();
        using var scope = Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<ApplicationDbContext>();
        await db.Database.EnsureCreatedAsync();

        var roleManager = scope.ServiceProvider.GetRequiredService<RoleManager<IdentityRole>>();
        if (!await roleManager.RoleExistsAsync(DatabaseInitializer.AdminRole))
        {
            await roleManager.CreateAsync(new IdentityRole(DatabaseInitializer.AdminRole));
        }

        var userManager = scope.ServiceProvider.GetRequiredService<UserManager<ApplicationUser>>();
        var admin = new ApplicationUser
        {
            UserName = "admin@cafe.test",
            Email = "admin@cafe.test",
            EmailConfirmed = true,
            DisplayName = "مدير الاختبار"
        };
        var created = await userManager.CreateAsync(admin, "TestAdmin1234!");
        Assert.True(created.Succeeded);
        await userManager.AddToRoleAsync(admin, DatabaseInitializer.AdminRole);

        db.CafeSettings.Add(new CafeSettings { CafeName = "كافيه الاختبار", Currency = "SAR" });
        await db.SaveChangesAsync();
    }

    public new async Task DisposeAsync()
    {
        await base.DisposeAsync();
        await _connection.DisposeAsync();
        if (Directory.Exists(_tempUploads))
        {
            try { Directory.Delete(_tempUploads, true); } catch { }
        }
    }
}

public class CafeMenuApiTests : IClassFixture<CafeMenuWebFactory>
{
    private readonly CafeMenuWebFactory _factory;
    private static readonly JsonSerializerOptions JsonOpts = new() { PropertyNameCaseInsensitive = true };

    public CafeMenuApiTests(CafeMenuWebFactory factory)
    {
        _factory = factory;
    }

    private HttpClient CreateCookieClient()
    {
        return _factory.CreateClient(new WebApplicationFactoryClientOptions
        {
            AllowAutoRedirect = false,
            HandleCookies = true
        });
    }

    private static async Task<string> FetchCsrfTokenAsync(HttpClient client)
    {
        var resp = await client.GetAsync("/api/auth/csrf");
        resp.EnsureSuccessStatusCode();
        var data = await resp.Content.ReadFromJsonAsync<CsrfTokenResponse>(JsonOpts);
        Assert.NotNull(data);
        Assert.False(string.IsNullOrWhiteSpace(data!.Token));
        return data.Token;
    }

    private static async Task<string> LoginAsAdminAsync(HttpClient client)
    {
        var csrf = await FetchCsrfTokenAsync(client);
        using var req = new HttpRequestMessage(HttpMethod.Post, "/api/auth/login")
        {
            Content = JsonContent.Create(new LoginRequest
            {
                Email = "admin@cafe.test",
                Password = "TestAdmin1234!",
                RememberMe = false
            })
        };
        req.Headers.Add("X-CSRF-TOKEN", csrf);
        var loginResp = await client.SendAsync(req);
        Assert.Equal(HttpStatusCode.OK, loginResp.StatusCode);

        // Fetch fresh CSRF token tied to authenticated identity
        return await FetchCsrfTokenAsync(client);
    }

    [Fact]
    public async Task UnauthenticatedRequests_ToAdminEndpoints_AreRejectedWith401()
    {
        using var client = CreateCookieClient();

        var dash = await client.GetAsync("/api/admin/dashboard");
        Assert.Equal(HttpStatusCode.Unauthorized, dash.StatusCode);

        var cats = await client.GetAsync("/api/admin/categories");
        Assert.Equal(HttpStatusCode.Unauthorized, cats.StatusCode);

        var createCat = await client.PostAsJsonAsync("/api/admin/categories", new SaveCategoryRequest { Name = "غير مصرح" });
        Assert.Equal(HttpStatusCode.Unauthorized, createCat.StatusCode);
    }

    [Fact]
    public async Task EndToEnd_MenuManagement_Pricing_Visibility_And_Validation()
    {
        using var adminClient = CreateCookieClient();
        using var publicClient = CreateCookieClient();

        var csrf = await LoginAsAdminAsync(adminClient);

        // 1. Create category
        using var createCatReq = new HttpRequestMessage(HttpMethod.Post, "/api/admin/categories")
        {
            Content = JsonContent.Create(new SaveCategoryRequest { Name = "قهوة مختصة", DisplayOrder = 1, IsVisible = true })
        };
        createCatReq.Headers.Add("X-CSRF-TOKEN", csrf);
        var catResp = await adminClient.SendAsync(createCatReq);
        Assert.Equal(HttpStatusCode.Created, catResp.StatusCode);
        var category = await catResp.Content.ReadFromJsonAsync<AdminCategoryDto>(JsonOpts);
        Assert.NotNull(category);

        // 2. Reject invalid negative price
        using var badPriceReq = new HttpRequestMessage(HttpMethod.Post, "/api/admin/items")
        {
            Content = JsonContent.Create(new SaveMenuItemRequest
            {
                CategoryId = category!.Id,
                Name = "صنف بسعر خاطئ",
                PricingType = PricingType.Single,
                SinglePrice = -5m
            })
        };
        badPriceReq.Headers.Add("X-CSRF-TOKEN", csrf);
        var badPriceResp = await adminClient.SendAsync(badPriceReq);
        Assert.Equal(HttpStatusCode.BadRequest, badPriceResp.StatusCode);

        // 3. Create single-priced item
        using var createSingleReq = new HttpRequestMessage(HttpMethod.Post, "/api/admin/items")
        {
            Content = JsonContent.Create(new SaveMenuItemRequest
            {
                CategoryId = category.Id,
                Name = "فلات وايت",
                Description = "إسبريسو مع حليب مبخر",
                PricingType = PricingType.Single,
                SinglePrice = 18.00m,
                IsAvailable = true,
                IsVisible = true
            })
        };
        createSingleReq.Headers.Add("X-CSRF-TOKEN", csrf);
        var singleResp = await adminClient.SendAsync(createSingleReq);
        Assert.Equal(HttpStatusCode.Created, singleResp.StatusCode);
        var singleItem = await singleResp.Content.ReadFromJsonAsync<AdminMenuItemDto>(JsonOpts);
        Assert.NotNull(singleItem);

        // 4. Create multi-variant item
        using var createMultiReq = new HttpRequestMessage(HttpMethod.Post, "/api/admin/items")
        {
            Content = JsonContent.Create(new SaveMenuItemRequest
            {
                CategoryId = category.Id,
                Name = "سبانش لاتيه",
                PricingType = PricingType.MultiVariant,
                SinglePrice = 999m, // Must be ignored/nulled for MultiVariant
                IsAvailable = true,
                IsVisible = true,
                Variants = new List<ItemVariantInput>
                {
                    new() { Name = "صغير", Price = 17m, IsAvailable = false, DisplayOrder = 1 },
                    new() { Name = "وسط", Price = 21m, IsAvailable = true, DisplayOrder = 2 },
                    new() { Name = "كبير", Price = 25m, IsAvailable = true, DisplayOrder = 3 }
                }
            })
        };
        createMultiReq.Headers.Add("X-CSRF-TOKEN", csrf);
        var multiResp = await adminClient.SendAsync(createMultiReq);
        Assert.Equal(HttpStatusCode.Created, multiResp.StatusCode);
        var multiItem = await multiResp.Content.ReadFromJsonAsync<AdminMenuItemDto>(JsonOpts);
        Assert.NotNull(multiItem);
        Assert.Null(multiItem!.SinglePrice);
        Assert.Equal(21m, multiItem.StartingPrice); // Lowest AVAILABLE variant!

        // 5. Verify public menu sees both items with accurate prices
        var publicMenu = await publicClient.GetFromJsonAsync<PublicMenuResponse>("/api/menu", JsonOpts);
        Assert.NotNull(publicMenu);
        var pubCat = publicMenu!.Categories.Single(c => c.Id == category.Id);
        Assert.Equal(2, pubCat.Items.Count);
        Assert.Equal(21m, pubCat.Items.Single(i => i.Id == multiItem.Id).StartingPrice);

        // 6. Quick update price & availability
        using var quickReq = new HttpRequestMessage(HttpMethod.Patch, $"/api/admin/items/{singleItem!.Id}/quick")
        {
            Content = JsonContent.Create(new QuickUpdateItemRequest { SinglePrice = 19.50m, IsAvailable = false })
        };
        quickReq.Headers.Add("X-CSRF-TOKEN", csrf);
        var quickResp = await adminClient.SendAsync(quickReq);
        Assert.Equal(HttpStatusCode.OK, quickResp.StatusCode);

        var updatedPublicItem = await publicClient.GetFromJsonAsync<PublicMenuItemDto>($"/api/menu/items/{singleItem.Id}", JsonOpts);
        Assert.Equal(19.50m, updatedPublicItem!.SinglePrice);
        Assert.False(updatedPublicItem.IsEffectivelyAvailable);

        // 7. Hide item -> must disappear from public menu AND return 404 by ID
        using var hideReq = new HttpRequestMessage(HttpMethod.Patch, $"/api/admin/items/{singleItem.Id}/quick")
        {
            Content = JsonContent.Create(new QuickUpdateItemRequest { IsVisible = false })
        };
        hideReq.Headers.Add("X-CSRF-TOKEN", csrf);
        (await adminClient.SendAsync(hideReq)).EnsureSuccessStatusCode();

        var hiddenById = await publicClient.GetAsync($"/api/menu/items/{singleItem.Id}");
        Assert.Equal(HttpStatusCode.NotFound, hiddenById.StatusCode);

        // 8. Cannot delete category that has items
        using var delCatReq = new HttpRequestMessage(HttpMethod.Delete, $"/api/admin/categories/{category.Id}");
        delCatReq.Headers.Add("X-CSRF-TOKEN", csrf);
        var delCatResp = await adminClient.SendAsync(delCatReq);
        Assert.Equal(HttpStatusCode.Conflict, delCatResp.StatusCode);
    }

    [Fact]
    public async Task Upload_RejectsFakeImage_AndAcceptsValidPng()
    {
        using var adminClient = CreateCookieClient();
        var csrf = await LoginAsAdminAsync(adminClient);

        // Reject text disguised as .jpg
        using (var content = new MultipartFormDataContent())
        {
            var fakeBytes = new ByteArrayContent(Encoding.UTF8.GetBytes("not a real image"));
            fakeBytes.Headers.ContentType = MediaTypeHeaderValue.Parse("image/jpeg");
            content.Add(fakeBytes, "file", "fake.jpg");

            using var req = new HttpRequestMessage(HttpMethod.Post, "/api/admin/uploads") { Content = content };
            req.Headers.Add("X-CSRF-TOKEN", csrf);
            var resp = await adminClient.SendAsync(req);
            Assert.Equal(HttpStatusCode.BadRequest, resp.StatusCode);
        }

        // Accept valid generated PNG
        using var bmp = new SKBitmap(64, 64);
        bmp.Erase(SKColors.SaddleBrown);
        using var img = SKImage.FromBitmap(bmp);
        using var encoded = img.Encode(SKEncodedImageFormat.Png, 100);
        var pngBytes = encoded.ToArray();

        using (var content = new MultipartFormDataContent())
        {
            var fileContent = new ByteArrayContent(pngBytes);
            fileContent.Headers.ContentType = MediaTypeHeaderValue.Parse("image/png");
            content.Add(fileContent, "file", "coffee.png");

            using var req = new HttpRequestMessage(HttpMethod.Post, "/api/admin/uploads") { Content = content };
            req.Headers.Add("X-CSRF-TOKEN", csrf);
            var resp = await adminClient.SendAsync(req);
            Assert.Equal(HttpStatusCode.OK, resp.StatusCode);

            var uploaded = await resp.Content.ReadFromJsonAsync<ImageUploadResponse>(JsonOpts);
            Assert.NotNull(uploaded);
            Assert.StartsWith("/api/media/", uploaded!.ImageUrl);

            // Verify image is readable publicly via /api/media/
            var mediaResp = await adminClient.GetAsync(uploaded.ImageUrl);
            Assert.Equal(HttpStatusCode.OK, mediaResp.StatusCode);
            Assert.Equal("image/webp", mediaResp.Content.Headers.ContentType?.MediaType);
        }
    }

    [Fact]
    public async Task HideCategory_HidesItsItemsFromPublicApi_AndDashboardCountsMatchDb()
    {
        using var adminClient = CreateCookieClient();
        using var publicClient = CreateCookieClient();
        var csrf = await LoginAsAdminAsync(adminClient);

        // Create category + item
        using var catReq = new HttpRequestMessage(HttpMethod.Post, "/api/admin/categories")
        {
            Content = JsonContent.Create(new SaveCategoryRequest { Name = "حلويات موسمية", DisplayOrder = 10, IsVisible = true })
        };
        catReq.Headers.Add("X-CSRF-TOKEN", csrf);
        var cat = await (await adminClient.SendAsync(catReq)).Content.ReadFromJsonAsync<AdminCategoryDto>(JsonOpts);
        Assert.NotNull(cat);

        using var itemReq = new HttpRequestMessage(HttpMethod.Post, "/api/admin/items")
        {
            Content = JsonContent.Create(new SaveMenuItemRequest
            {
                CategoryId = cat!.Id,
                Name = "تارت التمر",
                PricingType = PricingType.Single,
                SinglePrice = 24m,
                IsAvailable = true,
                IsVisible = true
            })
        };
        itemReq.Headers.Add("X-CSRF-TOKEN", csrf);
        var item = await (await adminClient.SendAsync(itemReq)).Content.ReadFromJsonAsync<AdminMenuItemDto>(JsonOpts);
        Assert.NotNull(item);

        // Hide category -> item must disappear from /api/menu and /api/menu/items/{id}
        using var hideCatReq = new HttpRequestMessage(HttpMethod.Patch, $"/api/admin/categories/{cat.Id}/visibility")
        {
            Content = JsonContent.Create(new UpdateVisibilityRequest { IsVisible = false })
        };
        hideCatReq.Headers.Add("X-CSRF-TOKEN", csrf);
        (await adminClient.SendAsync(hideCatReq)).EnsureSuccessStatusCode();

        var itemById = await publicClient.GetAsync($"/api/menu/items/{item!.Id}");
        Assert.Equal(HttpStatusCode.NotFound, itemById.StatusCode);

        var menu = await publicClient.GetFromJsonAsync<PublicMenuResponse>("/api/menu", JsonOpts);
        Assert.DoesNotContain(menu!.Categories, c => c.Id == cat.Id);

        // Archive & Restore
        using var archReq = new HttpRequestMessage(HttpMethod.Patch, $"/api/admin/items/{item.Id}/archive");
        archReq.Headers.Add("X-CSRF-TOKEN", csrf);
        (await adminClient.SendAsync(archReq)).EnsureSuccessStatusCode();

        var dash = await adminClient.GetFromJsonAsync<DashboardSummaryDto>("/api/admin/dashboard", JsonOpts);
        Assert.NotNull(dash);
        Assert.True(dash!.ArchivedItemsCount >= 1);
        Assert.True(dash.CategoriesCount >= 1);

        using var restReq = new HttpRequestMessage(HttpMethod.Patch, $"/api/admin/items/{item.Id}/restore");
        restReq.Headers.Add("X-CSRF-TOKEN", csrf);
        (await adminClient.SendAsync(restReq)).EnsureSuccessStatusCode();
    }
}
