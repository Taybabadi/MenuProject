# موقع المنيو الإلكتروني ولوحة إدارة الكافيه

تطبيق ويب متكامل (Full-Stack) باللغة العربية مع دعم كامل لـ RTL وتصميم Mobile-First لعرض منيو الكافيه للعملاء وإدارته بالكامل من لوحة تحكم محمية.

## التقنيات المستخدمة
- **Frontend:** Angular 21 (Standalone Components + Reactive Forms + SCSS) + مكتبة `qrcode` المحلية.
- **Backend:** ASP.NET Core 10 Web API + ASP.NET Core Identity + Entity Framework Core + SkiaSharp لمعالجة الصور.
- **Database:** PostgreSQL مع Migrations.

---

## المتطلبات للتشغيل المحلي
- **التشغيل عبر Docker (الأسهل):** Docker Desktop.
- **أو التشغيل المباشر للتطوير:**
  - .NET SDK 10.0+
  - Node.js 22+ و npm
  - PostgreSQL 16/17 (يمكن تشغيله وحده عبر Docker Compose)

---

## 1. التشغيل المباشر بدون Docker (الموصى به على Windows)

يستخدم التطبيق محليًا في بيئة التطوير **SQL Server LocalDB (`MSSQLLocalDB`)** تلقائيًا بدون الحاجة لتشغيل Docker.

### أ) إنشاء حساب المدير الأول (مرة واحدة)
```powershell
cd backend\CafeMenu.Api
$env:ADMIN_EMAIL="admin@cafe.com"
$env:ADMIN_PASSWORD="YourStrongPassword123"
dotnet run -- --init-admin
Remove-Item Env:ADMIN_EMAIL, Env:ADMIN_PASSWORD
```

### ب) تشغيل الباك إند (الطرفية الأولى)
```powershell
cd backend\CafeMenu.Api
dotnet run
```
يعمل الباك إند على `http://localhost:5050`.

### ج) تشغيل الفرونت إند (الطرفية الثانية)
```powershell
cd frontend
npm start
```
افتح المتصفح على:
- **المنيو العام:** `http://localhost:4200/menu`
- **لوحة الإدارة:** `http://localhost:4200/admin/login`

---

## 2. التشغيل عبر Docker Compose (مع PostgreSQL)

1. انسخ ملف الإعدادات النموذجي وعدّل كلمة مرور قاعدة البيانات:
   ```powershell
   Copy-Item .env.example .env
   ```
2. شغّل جميع الخدمات (قاعدة البيانات + الباك إند + الفرونت إند):
   ```powershell
   docker compose up -d --build
   ```
3. أنشئ حساب المدير الأول (لا توجد كلمات مرور ثابتة داخل الكود):
   ```powershell
   docker compose exec -e ADMIN_EMAIL="owner@yourcafe.com" -e ADMIN_PASSWORD="YourStrongPassword123" backend dotnet CafeMenu.Api.dll --init-admin
   ```
4. افتح الموقع:
   - **المنيو العام:** `http://localhost:8080/menu`
   - **لوحة الإدارة:** `http://localhost:8080/admin/login`

---

## 2. التشغيل المحلي لبيئة التطوير (بدون حاوية للتطبيق)

### أ) تشغيل PostgreSQL
```powershell
Copy-Item .env.example .env
docker compose up -d postgres
```
وتأكد من ضبط `ConnectionStrings__DefaultConnection` أو `backend/CafeMenu.Api/appsettings.Development.json` ليطابق بيانات PostgreSQL لديك.

### ب) تهيئة قاعدة البيانات (Migrations) وإنشاء أول مدير
تُطبّق الـ Migrations تلقائيًا عند تشغيل الباك إند، أو يمكنك تطبيقها يدويًا:
```powershell
cd backend
dotnet tool restore
dotnet tool run dotnet-ef database update --project CafeMenu.Api/CafeMenu.Api.csproj
```

لإنشاء أول حساب مدير عبر متغيرات البيئة (بدون حفظ كلمات مرور في أي ملف):
```powershell
cd backend/CafeMenu.Api
$env:ADMIN_EMAIL="owner@yourcafe.com"
$env:ADMIN_PASSWORD="YourStrongPassword123"
dotnet run -- --init-admin
Remove-Item Env:ADMIN_EMAIL, Env:ADMIN_PASSWORD
```

### ج) تشغيل الباك إند
```powershell
cd backend/CafeMenu.Api
dotnet run
```
يعمل الـ API على `http://localhost:5050` مع OpenAPI على `/openapi/v1.json` في بيئة التطوير.

### د) تشغيل الفرونت إند (مع Proxy على نفس النطاق)
```powershell
cd frontend
npm install
npm start
```
افتح المتصفح على:
- **المنيو العام:** `http://localhost:4200/menu` (الصفحة الرئيسية `/` تحوّل تلقائيًا إلى `/menu`)
- **لوحة الإدارة:** `http://localhost:4200/admin/login`

---

## 3. البيانات التجريبية (Seed Data) وكيفية إزالتها
- يتم إدخال البيانات التوضيحية فقط عند تفعيل `SeedDemoData: true` **وعندما يكون جدول الأقسام فارغًا بالكامل**؛ ولا تعيد الكتابة فوق تعديلات المدير عند إعادة التشغيل.
- لتعطيلها: اضبط `SeedDemoData` إلى `false` في الإعدادات أو متغيرات البيئة.
- لإزالة البيانات التجريبية الموجودة من قاعدة البيانات: احذف الأصناف والأقسام التجريبية من لوحة الإدارة أو نفّذ مسحًا للجدولين في بيئة التطوير قبل إدخال بياناتك الفعلية.

---

## 4. إعداد التخزين والرابط العام ورمز QR
- تُحفظ الصور المرفوعة في مجلد دائم خارج ملفات تنفيذ التطبيق عبر `Storage__UploadsPath` (وفي Docker عبر volume دائم `uploads_data`).
- من **لوحة الإدارة ← إعدادات الكافيه و QR** أدخل الرابط العام المنشور للمنيو مثل `https://menu.your-cafe.com/menu` ثم احفظ؛ بعدها يتفعّل زر تنزيل صورة QR عالية الدقة بصيغة PNG للطباعة (يُمنع تنزيل نسخة للطباعة عندما يكون الرابط `localhost`).

---

## 5. خطوات النشر للإنتاج
1. اضبط `ASPNETCORE_ENVIRONMENT=Production` لتفعيل `Secure` تلقائيًا على ملفات تعريف الارتباط (Cookies و CSRF).
2. ضع Nginx أو Reverse Proxy أمام التطبيق مع شهادة HTTPS (مثل Let's Encrypt) ليعمل الفرونت إند والـ API تحت نفس النطاق.
3. استخدم كلمات مرور قوية في متغيرات البيئة (أو Secret Manager) ولا تضع أي أسرار في المستودع.
4. اربط مجلد الصور `Storage__UploadsPath` بقرص/Volume دائم.

---

## 6. النسخ الاحتياطي لقاعدة البيانات والصور

### نسخ احتياطي لقاعدة البيانات (PostgreSQL)
```powershell
docker compose exec -T postgres pg_dump -U cafemenu cafemenu > backup_$(Get-Date -Format yyyyMMdd).sql
```

### استعادة قاعدة البيانات
```powershell
Get-Content backup_YYYYMMDD.sql | docker compose exec -T postgres psql -U cafemenu -d cafemenu
```

### نسخ احتياطي لمجلد الصور
```powershell
docker run --rm -v menuprojectapi_uploads_data:/data -v "${PWD}:/backup" alpine tar czf /backup/uploads_backup.tar.gz -C /data .
```

