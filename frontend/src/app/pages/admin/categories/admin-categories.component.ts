import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MenuApiService } from '../../../core/menu-api.service';
import { AdminCategory } from '../../../core/models';

@Component({
  selector: 'app-admin-categories',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  template: `
    <div class="page-head">
      <div>
        <h1>إدارة الأقسام</h1>
        <p class="subtitle">إخفاء القسم يخفي جميع أصنافه من المنيو العام مؤقتًا دون حذف بياناتها.</p>
      </div>
      <button type="button" class="btn btn-primary" (click)="openCreate()">+ إضافة قسم</button>
    </div>

    @if (feedback()) {
      <div class="alert" [class.alert-success]="feedback()!.type === 'success'" [class.alert-error]="feedback()!.type === 'error'">
        {{ feedback()!.text }}
      </div>
    }

    @if (loading()) {
      <div class="card" style="padding:1.25rem"><div class="skeleton" style="height:120px"></div></div>
    } @else if (categories().length === 0) {
      <div class="card empty-box">
        <p>لا توجد أقسام بعد. ابدأ بإضافة أول قسم مثل «قهوة ساخنة».</p>
        <button type="button" class="btn btn-primary" (click)="openCreate()">إضافة أول قسم</button>
      </div>
    } @else {
      <div class="cat-list">
        @for (cat of categories(); track cat.id; let idx = $index) {
          <div class="cat-row card">
            <div class="cat-info">
              <div class="cat-title-row">
                <strong>{{ cat.name }}</strong>
                @if (cat.nameEn) {
                  <span class="cat-meta" dir="ltr">({{ cat.nameEn }})</span>
                }
                @if (cat.isVisible) {
                  <span class="badge badge-available">ظاهر</span>
                } @else {
                  <span class="badge badge-hidden">مخفي</span>
                }
              </div>
              <span class="cat-meta">الترتيب: {{ cat.displayOrder }} • الأصناف: {{ cat.itemsCount }}</span>
            </div>

            <div class="cat-actions">
              <button type="button" class="btn btn-outline btn-sm" [disabled]="idx === 0 || busy()" (click)="move(idx, -1)" title="أعلى">↑</button>
              <button type="button" class="btn btn-outline btn-sm" [disabled]="idx === categories().length - 1 || busy()" (click)="move(idx, 1)" title="أسفل">↓</button>
              <button type="button" class="btn btn-outline btn-sm" [disabled]="busy()" (click)="toggleVisibility(cat)">
                {{ cat.isVisible ? 'إخفاء' : 'إظهار' }}
              </button>
              <button type="button" class="btn btn-outline btn-sm" (click)="openEdit(cat)">تعديل</button>
              <button type="button" class="btn btn-danger btn-sm" [disabled]="busy()" (click)="deleteCategory(cat)">حذف</button>
            </div>
          </div>
        }
      </div>
    }

    @if (modalOpen()) {
      <div class="modal-backdrop" (click)="closeModal()">
        <div class="modal-panel form-modal" (click)="$event.stopPropagation()">
          <h2>{{ editingId() ? 'تعديل القسم' : 'إضافة قسم جديد' }}</h2>

          <form [formGroup]="form" (ngSubmit)="save()">
            <div class="field">
              <label for="cat-name">اسم القسم (بالعربية) *</label>
              <input id="cat-name" type="text" class="input" formControlName="name" placeholder="مثال: الجبنة والقهوة السودانية" />
              @if (form.controls.name.touched && form.controls.name.invalid) {
                <span class="error-text">اسم القسم مطلوب (بحد أقصى 100 حرف).</span>
              }
            </div>

            <div class="field">
              <label for="cat-name-en">اسم القسم (بالإنجليزية - اختياري)</label>
              <input id="cat-name-en" type="text" class="input" formControlName="nameEn" dir="ltr" placeholder="e.g. Sudanese Jabana & Coffee" />
            </div>

            <div class="field">
              <label for="cat-order">ترتيب العرض</label>
              <input id="cat-order" type="number" class="input" formControlName="displayOrder" min="0" />
            </div>

            <label class="check-row">
              <input type="checkbox" formControlName="isVisible" />
              <span>إظهار القسم في المنيو العام</span>
            </label>

            <div class="modal-actions">
              <button type="submit" class="btn btn-primary" [disabled]="saving()">
                {{ saving() ? 'جاري الحفظ...' : 'حفظ' }}
              </button>
              <button type="button" class="btn btn-outline" (click)="closeModal()">إلغاء</button>
            </div>
          </form>
        </div>
      </div>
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
      .subtitle { margin: 0.25rem 0 0; color: var(--text-muted); font-size: 0.92rem; }
    }
    .cat-list { display: flex; flex-direction: column; gap: 0.75rem; }
    .cat-row {
      padding: 1rem;
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 0.85rem;
    }
    .cat-title-row { display: flex; align-items: center; gap: 0.5rem; margin-bottom: 0.25rem; }
    .cat-meta { font-size: 0.88rem; color: var(--text-muted); }
    .cat-actions { display: flex; flex-wrap: wrap; gap: 0.4rem; }
    .empty-box { text-align: center; padding: 2rem; color: var(--text-muted); }
    .form-modal { padding: 1.4rem; h2 { margin: 0 0 1rem; color: var(--espresso); } }
    .check-row { display: flex; align-items: center; gap: 0.5rem; margin-bottom: 1.2rem; cursor: pointer; font-weight: 700; }
    .modal-actions { display: flex; gap: 0.6rem; }
  `]
})
export class AdminCategoriesComponent implements OnInit {
  readonly loading = signal(true);
  readonly busy = signal(false);
  readonly saving = signal(false);
  readonly categories = signal<AdminCategory[]>([]);
  readonly feedback = signal<{ type: 'success' | 'error'; text: string } | null>(null);
  readonly modalOpen = signal(false);
  readonly editingId = signal<number | null>(null);
  readonly form;

  constructor(
    private fb: FormBuilder,
    private api: MenuApiService
  ) {
    this.form = this.fb.nonNullable.group({
      name: ['', [Validators.required, Validators.maxLength(100)]],
      nameEn: ['', [Validators.maxLength(100)]],
      displayOrder: [1, [Validators.min(0)]],
      isVisible: [true]
    });
  }

  ngOnInit(): void {
    this.load();
  }

  async load(): Promise<void> {
    this.loading.set(true);
    try {
      this.categories.set(await this.api.getCategories());
    } catch (err) {
      this.feedback.set({ type: 'error', text: this.api.extractError(err, 'تعذر تحميل الأقسام.') });
    } finally {
      this.loading.set(false);
    }
  }

  openCreate(): void {
    this.editingId.set(null);
    const nextOrder = this.categories().length + 1;
    this.form.reset({ name: '', nameEn: '', displayOrder: nextOrder, isVisible: true });
    this.modalOpen.set(true);
  }

  openEdit(cat: AdminCategory): void {
    this.editingId.set(cat.id);
    this.form.reset({ name: cat.name, nameEn: cat.nameEn || '', displayOrder: cat.displayOrder, isVisible: cat.isVisible });
    this.modalOpen.set(true);
  }

  closeModal(): void {
    this.modalOpen.set(false);
  }

  async save(): Promise<void> {
    if (this.saving()) return;
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.saving.set(true);
    this.feedback.set(null);
    try {
      const payload = this.form.getRawValue();
      const id = this.editingId();
      if (id) {
        await this.api.updateCategory(id, payload);
        this.feedback.set({ type: 'success', text: 'تم تحديث القسم بنجاح.' });
      } else {
        await this.api.createCategory(payload);
        this.feedback.set({ type: 'success', text: 'تمت إضافة القسم بنجاح.' });
      }
      this.modalOpen.set(false);
      await this.load();
    } catch (err) {
      this.feedback.set({ type: 'error', text: this.api.extractError(err) });
    } finally {
      this.saving.set(false);
    }
  }

  async toggleVisibility(cat: AdminCategory): Promise<void> {
    if (this.busy()) return;
    this.busy.set(true);
    this.feedback.set(null);
    try {
      await this.api.toggleCategoryVisibility(cat.id, !cat.isVisible);
      this.feedback.set({
        type: 'success',
        text: !cat.isVisible ? 'تم إظهار القسم في المنيو.' : 'تم إخفاء القسم وأصنافه من المنيو العام.'
      });
      await this.load();
    } catch (err) {
      this.feedback.set({ type: 'error', text: this.api.extractError(err) });
    } finally {
      this.busy.set(false);
    }
  }

  async move(index: number, delta: number): Promise<void> {
    const list = [...this.categories()];
    const targetIndex = index + delta;
    if (targetIndex < 0 || targetIndex >= list.length) return;

    [list[index], list[targetIndex]] = [list[targetIndex], list[index]];
    const payload = list.map((c, idx) => ({ id: c.id, displayOrder: idx + 1 }));

    this.busy.set(true);
    try {
      await this.api.reorderCategories(payload);
      await this.load();
    } catch (err) {
      this.feedback.set({ type: 'error', text: this.api.extractError(err) });
    } finally {
      this.busy.set(false);
    }
  }

  async deleteCategory(cat: AdminCategory): Promise<void> {
    if (!window.confirm(`هل أنت متأكد من حذف القسم «${cat.name}»؟`)) return;

    this.busy.set(true);
    this.feedback.set(null);
    try {
      await this.api.deleteCategory(cat.id);
      this.feedback.set({ type: 'success', text: 'تم حذف القسم بنجاح.' });
      await this.load();
    } catch (err) {
      this.feedback.set({ type: 'error', text: this.api.extractError(err) });
    } finally {
      this.busy.set(false);
    }
  }
}

