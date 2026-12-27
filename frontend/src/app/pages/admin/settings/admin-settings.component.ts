import { Component, HostListener, OnInit, computed, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import * as QRCode from 'qrcode';
import { HasUnsavedChanges } from '../../../core/admin.guard';
import { MenuApiService } from '../../../core/menu-api.service';

@Component({
  selector: 'app-admin-settings',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  template: `
    <div class="page-head">
      <div>
        <h1>إعدادات الكافيه ورمز QR</h1>
        <p class="subtitle">الحقول غير الضرورية اختيارية — لن تظهر أي روابط أو بيانات فارغة في المنيو.</p>
      </div>
    </div>

    @if (error()) {
      <div class="alert alert-error" role="alert">{{ error() }}</div>
    }
    @if (success()) {
      <div class="alert alert-success" role="status">{{ success() }}</div>
    }

    @if (loading()) {
      <div class="card" style="padding:1.25rem"><div class="skeleton" style="height:280px"></div></div>
    } @else {
      <div class="settings-layout">
        <!-- Cafe Settings Form -->
        <form class="card form-section" [formGroup]="form" (ngSubmit)="save()" novalidate>
          <h2>الهوية والبيانات الأساسية</h2>

          <div class="grid-2">
            <div class="field">
              <label for="cafeName">اسم الكافيه (بالعربية) *</label>
              <input id="cafeName" type="text" class="input" formControlName="cafeName" />
              @if (form.controls.cafeName.touched && form.controls.cafeName.invalid) {
                <span class="error-text">اسم الكافيه مطلوب.</span>
              }
            </div>

            <div class="field">
              <label for="cafeNameEn">اسم الكافيه (بالإنجليزية)</label>
              <input id="cafeNameEn" type="text" class="input" formControlName="cafeNameEn" dir="ltr" placeholder="Angham Al-Jouri" />
            </div>
          </div>

          <div class="field" style="max-width: 220px;">
            <label for="currency">العملة *</label>
            <input id="currency" type="text" class="input" formControlName="currency" dir="ltr" placeholder="SAR" />
          </div>

          <div class="grid-2">
            <div class="field">
              <label for="shortDescription">وصف مختصر (بالعربية)</label>
              <textarea id="shortDescription" class="textarea" formControlName="shortDescription"></textarea>
            </div>
            <div class="field">
              <label for="shortDescriptionEn">وصف مختصر (بالإنجليزية)</label>
              <textarea id="shortDescriptionEn" class="textarea" formControlName="shortDescriptionEn" dir="ltr"></textarea>
            </div>
          </div>

          <div class="grid-2">
            <div class="field">
              <label>شعار الكافيه (اختياري)</label>
              <div class="media-row">
                @if (form.controls.logoUrl.value) {
                  <img [src]="form.controls.logoUrl.value" alt="الشعار" class="mini-preview" />
                }
                <label class="btn btn-outline btn-sm">
                  {{ uploadingLogo() ? 'جاري الرفع...' : 'رفع شعار' }}
                  <input type="file" accept="image/jpeg,image/png,image/webp" (change)="uploadAsset($event, 'logo')" hidden />
                </label>
                @if (form.controls.logoUrl.value) {
                  <button type="button" class="btn btn-danger btn-sm" (click)="clearAsset('logo')">إزالة</button>
                }
              </div>
            </div>

            <div class="field">
              <label>صورة الغلاف (اختياري)</label>
              <div class="media-row">
                @if (form.controls.coverImageUrl.value) {
                  <img [src]="form.controls.coverImageUrl.value" alt="الغلاف" class="mini-preview cover" />
                }
                <label class="btn btn-outline btn-sm">
                  {{ uploadingCover() ? 'جاري الرفع...' : 'رفع غلاف' }}
                  <input type="file" accept="image/jpeg,image/png,image/webp" (change)="uploadAsset($event, 'cover')" hidden />
                </label>
                @if (form.controls.coverImageUrl.value) {
                  <button type="button" class="btn btn-danger btn-sm" (click)="clearAsset('cover')">إزالة</button>
                }
              </div>
            </div>
          </div>

          <h2>التواصل والموقع وساعات العمل</h2>

          <div class="grid-2">
            <div class="field">
              <label for="contactPhone">رقم التواصل</label>
              <input id="contactPhone" type="text" class="input" formControlName="contactPhone" dir="ltr" placeholder="+9665..." />
            </div>
            <div class="field">
              <label for="whatsAppNumber">رقم واتساب</label>
              <input id="whatsAppNumber" type="text" class="input" formControlName="whatsAppNumber" dir="ltr" placeholder="+9665..." />
            </div>
          </div>

          <div class="grid-2">
            <div class="field">
              <label for="address">العنوان (بالعربية)</label>
              <input id="address" type="text" class="input" formControlName="address" />
            </div>
            <div class="field">
              <label for="addressEn">العنوان (بالإنجليزية)</label>
              <input id="addressEn" type="text" class="input" formControlName="addressEn" dir="ltr" />
            </div>
          </div>

          <div class="field">
            <label for="mapsUrl">رابط الموقع على الخرائط</label>
            <input id="mapsUrl" type="url" class="input" formControlName="mapsUrl" dir="ltr" placeholder="https://maps.google.com/..." />
          </div>

          <div class="grid-2">
            <div class="field">
              <label for="workingHours">ساعات العمل (بالعربية)</label>
              <textarea id="workingHours" class="textarea" formControlName="workingHours" placeholder="يوميًا: 8:00 صباحًا – 1:00 بعد منتصف الليل"></textarea>
            </div>
            <div class="field">
              <label for="workingHoursEn">ساعات العمل (بالإنجليزية)</label>
              <textarea id="workingHoursEn" class="textarea" formControlName="workingHoursEn" dir="ltr" placeholder="Daily: 8:00 AM – 1:00 AM"></textarea>
            </div>
          </div>

          <div class="grid-2">
            <div class="field">
              <label for="instagramUrl">إنستغرام</label>
              <input id="instagramUrl" type="url" class="input" formControlName="instagramUrl" dir="ltr" placeholder="https://instagram.com/..." />
            </div>
            <div class="field">
              <label for="twitterUrl">X / تويتر</label>
              <input id="twitterUrl" type="url" class="input" formControlName="twitterUrl" dir="ltr" placeholder="https://x.com/..." />
            </div>
            <div class="field">
              <label for="snapchatUrl">سناب شات</label>
              <input id="snapchatUrl" type="url" class="input" formControlName="snapchatUrl" dir="ltr" placeholder="https://snapchat.com/..." />
            </div>
            <div class="field">
              <label for="tikTokUrl">تيك توك</label>
              <input id="tikTokUrl" type="url" class="input" formControlName="tikTokUrl" dir="ltr" placeholder="https://tiktok.com/..." />
            </div>
          </div>

          <div class="grid-2">
            <div class="field">
              <label for="footerNote">ملاحظة أسفل المنيو (بالعربية)</label>
              <input id="footerNote" type="text" class="input" formControlName="footerNote" placeholder="مثال: جميع الأسعار تشمل ضريبة القيمة المضافة." />
            </div>
            <div class="field">
              <label for="footerNoteEn">ملاحظة أسفل المنيو (بالإنجليزية)</label>
              <input id="footerNoteEn" type="text" class="input" formControlName="footerNoteEn" dir="ltr" placeholder="All prices include VAT." />
            </div>
          </div>

          <div class="field">
            <label for="publicMenuUrl">الرابط العام للمنيو (المستخدم في QR)</label>
            <input id="publicMenuUrl" type="url" class="input" formControlName="publicMenuUrl" dir="ltr" placeholder="https://menu.your-cafe.com/menu" />
            <span class="hint">أدخل رابط موقعك المنشور قبل تنزيل رمز QR للطباعة.</span>
          </div>

          <button type="submit" class="btn btn-primary" [disabled]="saving()">
            {{ saving() ? 'جاري الحفظ...' : 'حفظ الإعدادات' }}
          </button>
        </form>

        <!-- QR Code Card -->
        <aside class="card qr-section">
          <h2>رمز QR للمنيو</h2>
          <p class="qr-desc">
            يحتوي الرمز على رابط المنيو العام فقط، لذلك يظل صالحًا دائمًا حتى بعد تعديل الأصناف والأسعار.
          </p>

          <div class="url-box" dir="ltr">
            {{ effectiveQrUrl() || 'لم يتم ضبط الرابط العام بعد' }}
          </div>

          <div class="qr-actions">
            <button type="button" class="btn btn-outline btn-sm" (click)="copyLink()" [disabled]="!effectiveQrUrl()">
              {{ copied() ? 'تم النسخ ✓' : 'نسخ الرابط' }}
            </button>
          </div>

          @if (isLocalhostUrl()) {
            <div class="alert alert-warning" style="margin-top: 0.85rem;">
              تنبيه: الرابط الحالي هو رابط محلي (localhost) وغير جاهز لطباعته للعملاء. يرجى ضبط الرابط العام المنشور وحفظه أولًا.
            </div>
          }

          @if (qrDataUrl()) {
            <div class="qr-preview">
              <img [src]="qrDataUrl()!" alt="رمز QR للمنيو" />
            </div>

            <button
              type="button"
              class="btn btn-accent full-btn"
              (click)="downloadQrPng()"
              [disabled]="!isPrintReady()"
            >
              تنزيل QR للطباعة (PNG)
            </button>
            @if (!isPrintReady()) {
              <p class="hint" style="text-align:center; margin-top:0.5rem;">
                فعّل زر التنزيل بإدخال رابط عام حقيقي (https://...) وحفظ الإعدادات.
              </p>
            }
          }
        </aside>
      </div>
    }
  `,
  styles: [`
    .page-head {
      margin-bottom: 1.25rem;
      h1 { margin: 0; font-size: 1.4rem; color: var(--espresso); }
      .subtitle { margin: 0.25rem 0 0; color: var(--text-muted); font-size: 0.92rem; }
    }
    .settings-layout {
      display: grid;
      grid-template-columns: 1fr;
      gap: 1.15rem;
      @media (min-width: 980px) {
        grid-template-columns: 1.6fr 1fr;
        align-items: start;
      }
    }
    .form-section, .qr-section {
      padding: 1.3rem;
      h2 { margin: 0 0 0.9rem; font-size: 1.12rem; color: var(--espresso); }
    }
    .grid-2 {
      display: grid;
      grid-template-columns: 1fr;
      gap: 0.85rem;
      @media (min-width: 640px) { grid-template-columns: 1fr 1fr; }
    }
    .media-row { display: flex; flex-wrap: wrap; align-items: center; gap: 0.6rem; }
    .mini-preview {
      width: 56px;
      height: 56px;
      border-radius: 10px;
      object-fit: cover;
      border: 1px solid var(--border);
      &.cover { width: 96px; }
    }
    .qr-desc { margin: 0 0 0.85rem; color: var(--text-muted); font-size: 0.92rem; }
    .url-box {
      padding: 0.65rem 0.8rem;
      border-radius: var(--radius-sm);
      background: var(--bg);
      border: 1px solid var(--border);
      font-size: 0.88rem;
      word-break: break-all;
      margin-bottom: 0.7rem;
    }
    .qr-actions { display: flex; gap: 0.5rem; }
    .qr-preview {
      display: flex;
      justify-content: center;
      padding: 1.2rem;
      margin: 1rem 0;
      background: #fff;
      border: 1px solid var(--border);
      border-radius: var(--radius-md);
      img { width: 220px; height: 220px; }
    }
    .full-btn { width: 100%; }
  `]
})
export class AdminSettingsComponent implements OnInit, HasUnsavedChanges {
  readonly loading = signal(true);
  readonly saving = signal(false);
  readonly uploadingLogo = signal(false);
  readonly uploadingCover = signal(false);
  readonly error = signal<string | null>(null);
  readonly success = signal<string | null>(null);
  readonly copied = signal(false);
  readonly qrDataUrl = signal<string | null>(null);
  readonly savedPublicUrl = signal<string>('');

  readonly effectiveQrUrl = computed(() => {
    const saved = this.savedPublicUrl().trim();
    if (saved) return saved;
    return `${window.location.origin}/menu`;
  });

  readonly isLocalhostUrl = computed(() => {
    const url = this.effectiveQrUrl().toLowerCase();
    return url.includes('localhost') || url.includes('127.0.0.1');
  });

  readonly isPrintReady = computed(() => {
    const saved = this.savedPublicUrl().trim();
    if (!saved) return false;
    return !this.isLocalhostUrl() && (saved.startsWith('https://') || saved.startsWith('http://'));
  });

  readonly form;

  constructor(
    private fb: FormBuilder,
    private api: MenuApiService
  ) {
    this.form = this.fb.nonNullable.group({
      cafeName: ['', [Validators.required, Validators.maxLength(120)]],
      cafeNameEn: [''],
      shortDescription: [''],
      shortDescriptionEn: [''],
      logoUrl: [''],
      coverImageUrl: [''],
      contactPhone: [''],
      address: [''],
      addressEn: [''],
      mapsUrl: [''],
      instagramUrl: [''],
      twitterUrl: [''],
      snapchatUrl: [''],
      tikTokUrl: [''],
      whatsAppNumber: [''],
      workingHours: [''],
      workingHoursEn: [''],
      currency: ['SAR', [Validators.required, Validators.maxLength(10)]],
      footerNote: [''],
      footerNoteEn: [''],
      publicMenuUrl: ['']
    });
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
    try {
      const s = await this.api.getSettings();
      this.form.patchValue({
        cafeName: s.cafeName,
        cafeNameEn: s.cafeNameEn || '',
        shortDescription: s.shortDescription || '',
        shortDescriptionEn: s.shortDescriptionEn || '',
        logoUrl: s.logoUrl || '',
        coverImageUrl: s.coverImageUrl || '',
        contactPhone: s.contactPhone || '',
        address: s.address || '',
        addressEn: s.addressEn || '',
        mapsUrl: s.mapsUrl || '',
        instagramUrl: s.instagramUrl || '',
        twitterUrl: s.twitterUrl || '',
        snapchatUrl: s.snapchatUrl || '',
        tikTokUrl: s.tikTokUrl || '',
        whatsAppNumber: s.whatsAppNumber || '',
        workingHours: s.workingHours || '',
        workingHoursEn: s.workingHoursEn || '',
        currency: s.currency || 'SAR',
        footerNote: s.footerNote || '',
        footerNoteEn: s.footerNoteEn || '',
        publicMenuUrl: s.publicMenuUrl || ''
      });
      this.savedPublicUrl.set(s.publicMenuUrl || '');
      this.form.markAsPristine();
      await this.renderQr();
    } catch (err) {
      this.error.set(this.api.extractError(err, 'تعذر تحميل إعدادات الكافيه.'));
    } finally {
      this.loading.set(false);
    }
  }

  async renderQr(): Promise<void> {
    const target = this.effectiveQrUrl();
    if (!target) {
      this.qrDataUrl.set(null);
      return;
    }
    const url = await QRCode.toDataURL(target, {
      width: 600,
      margin: 2,
      color: { dark: '#331e12', light: '#ffffff' }
    });
    this.qrDataUrl.set(url);
  }

  async copyLink(): Promise<void> {
    const url = this.effectiveQrUrl();
    if (!url) return;
    await navigator.clipboard.writeText(url);
    this.copied.set(true);
    setTimeout(() => this.copied.set(false), 2000);
  }

  downloadQrPng(): void {
    const dataUrl = this.qrDataUrl();
    if (!dataUrl || !this.isPrintReady()) return;
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = 'cafe-menu-qr.png';
    link.click();
  }

  async uploadAsset(event: Event, kind: 'logo' | 'cover'): Promise<void> {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;

    if (kind === 'logo') this.uploadingLogo.set(true);
    else this.uploadingCover.set(true);

    this.error.set(null);
    try {
      const res = await this.api.uploadImage(file);
      if (kind === 'logo') this.form.controls.logoUrl.setValue(res.imageUrl);
      else this.form.controls.coverImageUrl.setValue(res.imageUrl);
      this.form.markAsDirty();
    } catch (err) {
      this.error.set(this.api.extractError(err, 'تعذر رفع الصورة.'));
    } finally {
      this.uploadingLogo.set(false);
      this.uploadingCover.set(false);
    }
  }

  clearAsset(kind: 'logo' | 'cover'): void {
    if (kind === 'logo') this.form.controls.logoUrl.setValue('');
    else this.form.controls.coverImageUrl.setValue('');
    this.form.markAsDirty();
  }

  async save(): Promise<void> {
    if (this.saving()) return;
    this.error.set(null);
    this.success.set(null);

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const v = this.form.getRawValue();
    this.saving.set(true);
    try {
      const updated = await this.api.updateSettings({
        cafeName: v.cafeName.trim(),
        cafeNameEn: v.cafeNameEn.trim() || null,
        shortDescription: v.shortDescription.trim() || null,
        shortDescriptionEn: v.shortDescriptionEn.trim() || null,
        logoUrl: v.logoUrl.trim() || null,
        coverImageUrl: v.coverImageUrl.trim() || null,
        contactPhone: v.contactPhone.trim() || null,
        address: v.address.trim() || null,
        addressEn: v.addressEn.trim() || null,
        mapsUrl: v.mapsUrl.trim() || null,
        instagramUrl: v.instagramUrl.trim() || null,
        twitterUrl: v.twitterUrl.trim() || null,
        snapchatUrl: v.snapchatUrl.trim() || null,
        tikTokUrl: v.tikTokUrl.trim() || null,
        whatsAppNumber: v.whatsAppNumber.trim() || null,
        workingHours: v.workingHours.trim() || null,
        workingHoursEn: v.workingHoursEn.trim() || null,
        currency: v.currency.trim() || 'SAR',
        footerNote: v.footerNote.trim() || null,
        footerNoteEn: v.footerNoteEn.trim() || null,
        publicMenuUrl: v.publicMenuUrl.trim() || null
      });
      this.savedPublicUrl.set(updated.publicMenuUrl || '');
      this.form.markAsPristine();
      await this.renderQr();
      this.success.set('تم حفظ إعدادات الكافيه بنجاح.');
    } catch (err) {
      this.error.set(this.api.extractError(err, 'تعذر حفظ الإعدادات.'));
    } finally {
      this.saving.set(false);
    }
  }
}

