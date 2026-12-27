import { Component, HostListener, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormArray, FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { HasUnsavedChanges } from '../../../core/admin.guard';
import { MenuApiService } from '../../../core/menu-api.service';
import { AdminCategory, PricingType } from '../../../core/models';

@Component({
  selector: 'app-admin-item-form',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  template: `
    <div class="page-head">
      <div>
        <h1>{{ itemId() ? 'تعديل الصنف' : 'إضافة صنف جديد' }}</h1>
      </div>
      <a routerLink="/admin/items" class="btn btn-outline">← العودة للأصناف</a>
    </div>

    @if (error()) {
      <div class="alert alert-error" role="alert">{{ error() }}</div>
    }
    @if (success()) {
      <div class="alert alert-success" role="status">{{ success() }}</div>
    }

    @if (loading()) {
      <div class="card" style="padding:1.25rem"><div class="skeleton" style="height:260px"></div></div>
    } @else {
      <form class="form-card card" [formGroup]="form" (ngSubmit)="save()" novalidate>
        <div class="grid-2">
          <div class="field">
            <label for="name">اسم الصنف (بالعربية) *</label>
            <input id="name" type="text" class="input" formControlName="name" placeholder="مثال: جبنة سودانية بالزنجبيل" />
            @if (form.controls.name.touched && form.controls.name.invalid) {
              <span class="error-text">اسم الصنف مطلوب (بحد أقصى 150 حرفًا).</span>
            }
          </div>

          <div class="field">
            <label for="nameEn">اسم الصنف (بالإنجليزية - اختياري)</label>
            <input id="nameEn" type="text" class="input" formControlName="nameEn" dir="ltr" placeholder="e.g. Sudanese Jabana with Ginger" />
          </div>
        </div>

        <div class="field">
          <label for="categoryId">القسم *</label>
          <select id="categoryId" class="select" formControlName="categoryId">
            <option [ngValue]="0" disabled>اختر القسم</option>
            @for (cat of categories(); track cat.id) {
              <option [ngValue]="cat.id">{{ cat.name }}</option>
            }
          </select>
          @if (form.controls.categoryId.touched && form.controls.categoryId.invalid) {
            <span class="error-text">يرجى اختيار القسم.</span>
          }
        </div>

        <div class="grid-2">
          <div class="field">
            <label for="description">الوصف المختصر (بالعربية)</label>
            <textarea id="description" class="textarea" formControlName="description" placeholder="وصف موجز للمكونات أو النكهة..."></textarea>
          </div>
          <div class="field">
            <label for="descriptionEn">الوصف المختصر (بالإنجليزية - اختياري)</label>
            <textarea id="descriptionEn" class="textarea" formControlName="descriptionEn" dir="ltr" placeholder="Short English description..."></textarea>
          </div>
        </div>

        <!-- Image Upload -->
        <div class="field">
          <label>صورة الصنف (JPG, PNG, WebP — حتى 5MB)</label>
          <div class="upload-box">
            @if (form.controls.imageUrl.value) {
              <img [src]="form.controls.thumbnailUrl.value || form.controls.imageUrl.value" alt="معاينة الصورة" class="preview-img" />
            } @else {
              <div class="preview-empty">لا توجد صورة</div>
            }
            <div class="upload-actions">
              <label class="btn btn-outline btn-sm upload-btn">
                {{ uploading() ? 'جاري الرفع...' : (form.controls.imageUrl.value ? 'استبدال الصورة' : 'رفع صورة') }}
                <input type="file" accept="image/jpeg,image/png,image/webp" (change)="onFileSelected($event)" [disabled]="uploading()" hidden />
              </label>
              @if (form.controls.imageUrl.value) {
                <button type="button" class="btn btn-danger btn-sm" (click)="removeImage()">إزالة الصورة</button>
              }
            </div>
          </div>
        </div>

        <!-- Pricing Mode -->
        <div class="pricing-section">
          <label class="section-label">طريقة التسعير *</label>
          <div class="pricing-toggle">
            <button
              type="button"
              class="mode-btn"
              [class.active]="pricingType === 0"
              (click)="setPricingType(0)"
            >
              سعر واحد
            </button>
            <button
              type="button"
              class="mode-btn"
              [class.active]="pricingType === 1"
              (click)="setPricingType(1)"
            >
              أحجام متعددة
            </button>
          </div>

          @if (pricingType === 0) {
            <div class="field" style="max-width: 260px; margin-top: 0.9rem;">
              <label for="singlePrice">السعر ({{ currency() }}) *</label>
              <input id="singlePrice" type="number" step="0.5" min="0" class="input" formControlName="singlePrice" />
              @if (form.controls.singlePrice.touched && form.controls.singlePrice.invalid) {
                <span class="error-text">يرجى إدخال سعر صالح غير سالب.</span>
              }
            </div>
          } @else {
            <div class="variants-box">
              <div class="variants-head">
                <span>الأحجام والأسعار ({{ currency() }})</span>
                <button type="button" class="btn btn-outline btn-sm" (click)="addVariant()">+ إضافة حجم</button>
              </div>

              @if (variants.length === 0) {
                <p class="error-text">يجب إضافة حجم واحد على الأقل.</p>
              }

              <div formArrayName="variants" class="variants-list">
                @for (group of variantGroups; track $index; let i = $index) {
                  <div class="variant-row" [formGroupName]="i">
                    <input type="text" class="input" formControlName="name" placeholder="الحجم (عربي)" />
                    <input type="text" class="input" formControlName="nameEn" dir="ltr" placeholder="Size (EN)" />
                    <input type="number" step="0.5" min="0" class="input" formControlName="price" placeholder="السعر" />
                    <label class="inline-check">
                      <input type="checkbox" formControlName="isAvailable" />
                      <span>متوفر</span>
                    </label>
                    <button type="button" class="btn btn-danger btn-sm" (click)="removeVariant(i)" [disabled]="variants.length <= 1">حذف</button>
                  </div>
                }
              </div>
            </div>
          }
        </div>

        <!-- Status & Display Options -->
        <div class="grid-2" style="margin-top: 1.15rem;">
          <div class="field">
            <label for="displayOrder">ترتيب العرض داخل القسم</label>
            <input id="displayOrder" type="number" min="0" class="input" formControlName="displayOrder" />
          </div>

          <div class="toggles-col">
            <label class="inline-check">
              <input type="checkbox" formControlName="isAvailable" />
              <span>متوفر للطلب حاليًا</span>
            </label>
            <label class="inline-check">
              <input type="checkbox" formControlName="isVisible" />
              <span>ظاهر في المنيو العام</span>
            </label>
            <label class="inline-check">
              <input type="checkbox" formControlName="isFeatured" />
              <span>تمييز الصنف بعلامة «مميز»</span>
            </label>
          </div>
        </div>

        <div class="form-footer">
          <button type="submit" class="btn btn-primary" [disabled]="saving() || uploading()">
            {{ saving() ? 'جاري الحفظ...' : 'حفظ التغييرات' }}
          </button>
          <a routerLink="/admin/items" class="btn btn-outline">إلغاء</a>
        </div>
      </form>
    }
  `,
  styles: [`
    .page-head {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 1rem;
      margin-bottom: 1.25rem;
      h1 { margin: 0; font-size: 1.4rem; color: var(--espresso); }
    }
    .form-card { padding: 1.35rem; }
    .grid-2 {
      display: grid;
      grid-template-columns: 1fr;
      gap: 0.9rem;
      @media (min-width: 700px) { grid-template-columns: 1fr 1fr; }
    }
    .upload-box {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 1rem;
      padding: 0.9rem;
      border: 1.5px dashed var(--border-strong);
      border-radius: var(--radius-sm);
      background: var(--bg);
    }
    .preview-img, .preview-empty {
      width: 96px;
      height: 96px;
      border-radius: 12px;
      object-fit: cover;
      background: var(--bg-soft);
      display: grid;
      place-items: center;
      color: var(--text-muted);
      font-size: 0.85rem;
    }
    .upload-actions { display: flex; flex-wrap: wrap; gap: 0.5rem; }
    .upload-btn { cursor: pointer; }
    .pricing-section {
      padding: 1rem;
      border-radius: var(--radius-sm);
      background: var(--bg);
      border: 1px solid var(--border);
    }
    .section-label { display: block; font-weight: 800; color: var(--espresso); margin-bottom: 0.55rem; }
    .pricing-toggle { display: flex; gap: 0.5rem; }
    .mode-btn {
      flex: 1;
      min-height: 44px;
      border-radius: var(--radius-sm);
      border: 1.5px solid var(--border-strong);
      background: var(--surface);
      font-weight: 700;
      cursor: pointer;
      &.active { background: var(--espresso); color: #fff; border-color: var(--espresso); }
    }
    .variants-box { margin-top: 1rem; }
    .variants-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 0.7rem;
      font-weight: 700;
    }
    .variants-list { display: flex; flex-direction: column; gap: 0.6rem; }
    .variant-row {
      display: grid;
      grid-template-columns: 1fr;
      gap: 0.5rem;
      padding: 0.7rem;
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: var(--radius-sm);
      @media (min-width: 640px) {
        grid-template-columns: 1.5fr 1.5fr 1fr auto auto;
        align-items: center;
      }
    }
    .toggles-col { display: flex; flex-direction: column; gap: 0.65rem; justify-content: center; }
    .inline-check { display: inline-flex; align-items: center; gap: 0.45rem; font-weight: 700; cursor: pointer; }
    .form-footer {
      display: flex;
      gap: 0.7rem;
      margin-top: 1.4rem;
      padding-top: 1rem;
      border-top: 1px solid var(--border);
    }
  `]
})
export class AdminItemFormComponent implements OnInit, HasUnsavedChanges {
  readonly loading = signal(true);
  readonly saving = signal(false);
  readonly uploading = signal(false);
  readonly error = signal<string | null>(null);
  readonly success = signal<string | null>(null);
  readonly categories = signal<AdminCategory[]>([]);
  readonly currency = signal('SAR');
  readonly itemId = signal<number | null>(null);

  readonly form;

  constructor(
    private fb: FormBuilder,
    private api: MenuApiService,
    private route: ActivatedRoute,
    private router: Router
  ) {
    this.form = this.fb.nonNullable.group({
      categoryId: [0, [Validators.required, Validators.min(1)]],
      name: ['', [Validators.required, Validators.maxLength(150)]],
      nameEn: [''],
      description: [''],
      descriptionEn: [''],
      imageUrl: [''],
      thumbnailUrl: [''],
      pricingType: [0 as PricingType],
      singlePrice: [null as number | null],
      isAvailable: [true],
      isVisible: [true],
      isFeatured: [false],
      displayOrder: [0, [Validators.min(0)]],
      variants: this.fb.array<FormGroup>([])
    });
  }

  get pricingType(): PricingType {
    return this.form.controls.pricingType.value;
  }

  get variants(): FormArray<FormGroup> {
    return this.form.controls.variants;
  }

  get variantGroups(): FormGroup[] {
    return this.variants.controls;
  }

  hasUnsavedChanges(): boolean {
    return this.form.dirty && !this.saving();
  }

  @HostListener('window:beforeunload', ['$event'])
  onBeforeUnload(event: BeforeUnloadEvent): void {
    if (this.hasUnsavedChanges()) {
      event.preventDefault();
    }
  }

  async ngOnInit(): Promise<void> {
    const idParam = this.route.snapshot.paramMap.get('id');
    const parsedId = idParam ? Number(idParam) : null;
    this.itemId.set(parsedId);

    try {
      const [cats, settings] = await Promise.all([this.api.getCategories(), this.api.getSettings()]);
      this.categories.set(cats);
      this.currency.set(settings.currency || 'SAR');

      if (parsedId) {
        const item = await this.api.getItem(parsedId);
        this.form.patchValue({
          categoryId: item.categoryId,
          name: item.name,
          nameEn: item.nameEn || '',
          description: item.description || '',
          descriptionEn: item.descriptionEn || '',
          imageUrl: item.imageUrl || '',
          thumbnailUrl: item.thumbnailUrl || '',
          pricingType: item.pricingType,
          singlePrice: item.singlePrice,
          isAvailable: item.isAvailable,
          isVisible: item.isVisible,
          isFeatured: item.isFeatured,
          displayOrder: item.displayOrder
        });

        this.variants.clear();
        for (const v of item.variants) {
          this.variants.push(
            this.fb.group({
              id: [v.id ?? null],
              name: [v.name, [Validators.required, Validators.maxLength(80)]],
              nameEn: [v.nameEn || ''],
              price: [v.price, [Validators.required, Validators.min(0)]],
              isAvailable: [v.isAvailable],
              displayOrder: [v.displayOrder]
            })
          );
        }
        this.applyPricingValidators(item.pricingType);
      } else {
        if (cats.length > 0) {
          this.form.controls.categoryId.setValue(cats[0].id);
        }
        this.applyPricingValidators(0);
      }

      this.form.markAsPristine();
    } catch (err) {
      this.error.set(this.api.extractError(err, 'تعذر تحميل بيانات الصنف.'));
    } finally {
      this.loading.set(false);
    }
  }

  setPricingType(mode: PricingType): void {
    this.form.controls.pricingType.setValue(mode);
    this.form.markAsDirty();
    if (mode === 1 && this.variants.length === 0) {
      this.addVariant('صغير', 'Small');
      this.addVariant('وسط', 'Medium');
      this.addVariant('كبير', 'Large');
    }
    this.applyPricingValidators(mode);
  }

  private applyPricingValidators(mode: PricingType): void {
    if (mode === 0) {
      this.form.controls.singlePrice.setValidators([Validators.required, Validators.min(0)]);
    } else {
      this.form.controls.singlePrice.clearValidators();
    }
    this.form.controls.singlePrice.updateValueAndValidity();
  }

  addVariant(defaultName = '', defaultNameEn = ''): void {
    this.variants.push(
      this.fb.group({
        id: [null as number | null],
        name: [defaultName, [Validators.required, Validators.maxLength(80)]],
        nameEn: [defaultNameEn],
        price: [0, [Validators.required, Validators.min(0)]],
        isAvailable: [true],
        displayOrder: [this.variants.length + 1]
      })
    );
    this.form.markAsDirty();
  }

  removeVariant(index: number): void {
    this.variants.removeAt(index);
    this.form.markAsDirty();
  }

  async onFileSelected(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      this.error.set('حجم الصورة يتجاوز 5 ميجابايت.');
      return;
    }

    this.uploading.set(true);
    this.error.set(null);
    try {
      const res = await this.api.uploadImage(file);
      this.form.patchValue({ imageUrl: res.imageUrl, thumbnailUrl: res.thumbnailUrl });
      this.form.markAsDirty();
    } catch (err) {
      this.error.set(this.api.extractError(err, 'تعذر رفع الصورة.'));
    } finally {
      this.uploading.set(false);
    }
  }

  removeImage(): void {
    this.form.patchValue({ imageUrl: '', thumbnailUrl: '' });
    this.form.markAsDirty();
  }

  async save(): Promise<void> {
    if (this.saving()) return;
    this.error.set(null);
    this.success.set(null);

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.error.set('يرجى إكمال الحقول المطلوبة بشكل صحيح.');
      return;
    }

    const raw = this.form.getRawValue();
    if (raw.pricingType === 1 && raw.variants.length === 0) {
      this.error.set('يجب إضافة حجم واحد على الأقل.');
      return;
    }

    const payload = {
      categoryId: Number(raw.categoryId),
      name: raw.name.trim(),
      nameEn: raw.nameEn.trim() || null,
      description: raw.description.trim() || null,
      descriptionEn: raw.descriptionEn.trim() || null,
      imageUrl: raw.imageUrl.trim() || null,
      thumbnailUrl: raw.thumbnailUrl.trim() || null,
      pricingType: raw.pricingType,
      singlePrice: raw.pricingType === 0 ? Number(raw.singlePrice) : null,
      isAvailable: raw.isAvailable,
      isVisible: raw.isVisible,
      isFeatured: raw.isFeatured,
      displayOrder: Number(raw.displayOrder) || 0,
      variants:
        raw.pricingType === 1
          ? raw.variants.map((v, idx) => ({
              id: v['id'] ?? null,
              name: String(v['name'] || '').trim(),
              nameEn: String(v['nameEn'] || '').trim() || null,
              price: Number(v['price']),
              isAvailable: Boolean(v['isAvailable']),
              displayOrder: idx + 1
            }))
          : []
    };

    this.saving.set(true);
    try {
      const id = this.itemId();
      if (id) {
        await this.api.updateItem(id, payload);
        this.success.set('تم حفظ تعديلات الصنف بنجاح.');
        this.form.markAsPristine();
      } else {
        await this.api.createItem(payload);
        this.form.markAsPristine();
        await this.router.navigateByUrl('/admin/items');
      }
    } catch (err) {
      this.error.set(this.api.extractError(err, 'تعذر حفظ الصنف. تم الاحتفاظ بمدخلاتك، يمكنك إعادة المحاولة.'));
    } finally {
      this.saving.set(false);
    }
  }
}

