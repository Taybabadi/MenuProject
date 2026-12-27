import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { MenuApiService } from '../../../core/menu-api.service';
import { AdminCategory, AdminMenuItem } from '../../../core/models';

@Component({
  selector: 'app-admin-items',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
    <div class="page-head">
      <div>
        <h1>إدارة الأصناف</h1>
        <p class="subtitle">
          <strong>مخفي:</strong> لا يظهر للعميل إطلاقًا. &nbsp;|&nbsp;
          <strong>غير متوفر:</strong> يظهر للعميل مع علامة «غير متوفر حاليًا».
        </p>
      </div>
      <a routerLink="/admin/items/new" class="btn btn-primary">+ إضافة صنف</a>
    </div>

    @if (feedback()) {
      <div class="alert" [class.alert-success]="feedback()!.type === 'success'" [class.alert-error]="feedback()!.type === 'error'">
        {{ feedback()!.text }}
      </div>
    }

    <!-- Filters -->
    <div class="filters card">
      <input
        type="search"
        class="input"
        [ngModel]="search()"
        (ngModelChange)="search.set($event); loadItems()"
        placeholder="ابحث باسم الصنف..."
      />

      <select class="select" [ngModel]="categoryId()" (ngModelChange)="categoryId.set($event ? +$event : null); loadItems()">
        <option [ngValue]="null">كل الأقسام</option>
        @for (c of categories(); track c.id) {
          <option [ngValue]="c.id">{{ c.name }}</option>
        }
      </select>

      <select class="select" [ngModel]="availability()" (ngModelChange)="availability.set($event); loadItems()">
        <option value="all">كل الحالات</option>
        <option value="available">متوفر</option>
        <option value="unavailable">غير متوفر</option>
        <option value="hidden">مخفي</option>
      </select>

      <label class="archived-toggle">
        <input type="checkbox" [ngModel]="includeArchived()" (ngModelChange)="includeArchived.set($event); loadItems()" />
        <span>عرض المؤرشفة</span>
      </label>
    </div>

    @if (loading()) {
      <div class="card" style="padding:1.25rem"><div class="skeleton" style="height:160px"></div></div>
    } @else if (items().length === 0) {
      <div class="card empty-box">
        <p>لا توجد أصناف مطابقة لخيارات البحث الحالية.</p>
        <a routerLink="/admin/items/new" class="btn btn-primary">إضافة صنف جديد</a>
      </div>
    } @else {
      <div class="items-list">
        @for (item of items(); track item.id) {
          <div class="item-row card" [class.archived-row]="item.isArchived">
            <div class="item-main">
              <div class="thumb">
                @if (item.thumbnailUrl || item.imageUrl) {
                  <img [src]="item.thumbnailUrl || item.imageUrl!" [alt]="item.name" loading="lazy" />
                } @else {
                  <span>☕</span>
                }
              </div>

              <div class="info">
                <div class="title-line">
                  <strong>{{ item.name }}</strong>
                  <span class="badge badge-hidden">{{ item.categoryName }}</span>
                  @if (item.isFeatured) {
                    <span class="badge badge-featured">مميز</span>
                  }
                  @if (item.isArchived) {
                    <span class="badge badge-archived">مؤرشف</span>
                  }
                  @if (!item.isVisible) {
                    <span class="badge badge-hidden">مخفي</span>
                  }
                  @if (!item.isEffectivelyAvailable) {
                    <span class="badge badge-unavailable">غير متوفر</span>
                  } @else {
                    <span class="badge badge-available">متوفر</span>
                  }
                </div>

                <div class="price-line">
                  @if (item.pricingType === 0) {
                    <div class="quick-price">
                      <span>السعر:</span>
                      <input
                        type="number"
                        step="0.5"
                        min="0"
                        class="price-input"
                        [value]="item.singlePrice ?? 0"
                        #priceInput
                      />
                      <button
                        type="button"
                        class="btn btn-outline btn-sm"
                        [disabled]="busyId() === item.id"
                        (click)="quickSavePrice(item, priceInput.value)"
                      >
                        حفظ السعر
                      </button>
                    </div>
                  } @else {
                    <span class="multi-summary">
                      متعدد الأحجام ({{ item.variants.length }})
                      @if (item.startingPrice !== null) {
                        — يبدأ من {{ api.formatPrice(item.startingPrice, currency()) }}
                      }
                    </span>
                  }
                </div>
              </div>
            </div>

            <div class="item-actions">
              @if (!item.isArchived) {
                <button
                  type="button"
                  class="btn btn-outline btn-sm"
                  [disabled]="busyId() === item.id"
                  (click)="quickToggleAvailable(item)"
                >
                  {{ item.isAvailable ? 'تحديد كغير متوفر' : 'تحديد كمتوفر' }}
                </button>
                <button
                  type="button"
                  class="btn btn-outline btn-sm"
                  [disabled]="busyId() === item.id"
                  (click)="quickToggleVisible(item)"
                >
                  {{ item.isVisible ? 'إخفاء' : 'إظهار' }}
                </button>
                <a [routerLink]="['/admin/items', item.id, 'edit']" class="btn btn-outline btn-sm">تعديل</a>
                <button
                  type="button"
                  class="btn btn-danger btn-sm"
                  [disabled]="busyId() === item.id"
                  (click)="archive(item)"
                >
                  أرشفة
                </button>
              } @else {
                <button
                  type="button"
                  class="btn btn-primary btn-sm"
                  [disabled]="busyId() === item.id"
                  (click)="restore(item)"
                >
                  استعادة
                </button>
              }
            </div>
          </div>
        }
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
      .subtitle { margin: 0.25rem 0 0; color: var(--text-muted); font-size: 0.9rem; }
    }
    .filters {
      padding: 0.9rem;
      margin-bottom: 1rem;
      display: grid;
      grid-template-columns: 1fr;
      gap: 0.65rem;
      @media (min-width: 720px) {
        grid-template-columns: 2fr 1.2fr 1fr auto;
        align-items: center;
      }
    }
    .archived-toggle {
      display: inline-flex;
      align-items: center;
      gap: 0.45rem;
      font-weight: 700;
      cursor: pointer;
      white-space: nowrap;
    }
    .items-list { display: flex; flex-direction: column; gap: 0.75rem; }
    .item-row {
      padding: 0.95rem;
      display: flex;
      flex-direction: column;
      gap: 0.85rem;
      @media (min-width: 860px) {
        flex-direction: row;
        align-items: center;
        justify-content: space-between;
      }
      &.archived-row { opacity: 0.72; background: #fbf8f3; }
    }
    .item-main { display: flex; gap: 0.85rem; align-items: center; min-width: 0; }
    .thumb {
      width: 64px;
      height: 64px;
      border-radius: 12px;
      overflow: hidden;
      background: var(--bg-soft);
      display: grid;
      place-items: center;
      flex-shrink: 0;
      font-size: 1.5rem;
      img { width: 100%; height: 100%; object-fit: cover; }
    }
    .info { min-width: 0; display: flex; flex-direction: column; gap: 0.45rem; }
    .title-line { display: flex; flex-wrap: wrap; align-items: center; gap: 0.4rem; }
    .quick-price {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 0.45rem;
      font-size: 0.9rem;
      color: var(--text-muted);
    }
    .price-input {
      width: 92px;
      min-height: 36px;
      padding: 0.25rem 0.5rem;
      border-radius: 8px;
      border: 1.5px solid var(--border-strong);
      font-weight: 700;
    }
    .multi-summary { font-size: 0.9rem; font-weight: 700; color: var(--mocha); }
    .item-actions { display: flex; flex-wrap: wrap; gap: 0.4rem; flex-shrink: 0; }
    .empty-box { text-align: center; padding: 2rem; color: var(--text-muted); }
  `]
})
export class AdminItemsComponent implements OnInit {
  readonly loading = signal(true);
  readonly busyId = signal<number | null>(null);
  readonly categories = signal<AdminCategory[]>([]);
  readonly items = signal<AdminMenuItem[]>([]);
  readonly currency = signal('SAR');
  readonly feedback = signal<{ type: 'success' | 'error'; text: string } | null>(null);

  readonly search = signal('');
  readonly categoryId = signal<number | null>(null);
  readonly availability = signal('all');
  readonly includeArchived = signal(false);

  constructor(public api: MenuApiService) {}

  async ngOnInit(): Promise<void> {
    try {
      const [cats, settings] = await Promise.all([this.api.getCategories(), this.api.getSettings()]);
      this.categories.set(cats);
      this.currency.set(settings.currency || 'SAR');
    } catch {
      // Handled by loadItems
    }
    await this.loadItems();
  }

  async loadItems(): Promise<void> {
    this.loading.set(true);
    try {
      const list = await this.api.getItems({
        search: this.search(),
        categoryId: this.categoryId(),
        availability: this.availability(),
        includeArchived: this.includeArchived()
      });
      this.items.set(list);
    } catch (err) {
      this.feedback.set({ type: 'error', text: this.api.extractError(err, 'تعذر تحميل الأصناف.') });
    } finally {
      this.loading.set(false);
    }
  }

  async quickSavePrice(item: AdminMenuItem, rawValue: string): Promise<void> {
    const num = Number(rawValue);
    if (Number.isNaN(num) || num < 0) {
      this.feedback.set({ type: 'error', text: 'يرجى إدخال سعر صالح غير سالب.' });
      return;
    }

    this.busyId.set(item.id);
    this.feedback.set(null);
    try {
      await this.api.quickUpdateItem(item.id, { singlePrice: num });
      this.feedback.set({ type: 'success', text: `تم تحديث سعر «${item.name}» بنجاح.` });
      await this.loadItems();
    } catch (err) {
      this.feedback.set({ type: 'error', text: this.api.extractError(err) });
    } finally {
      this.busyId.set(null);
    }
  }

  async quickToggleAvailable(item: AdminMenuItem): Promise<void> {
    this.busyId.set(item.id);
    this.feedback.set(null);
    try {
      await this.api.quickUpdateItem(item.id, { isAvailable: !item.isAvailable });
      this.feedback.set({ type: 'success', text: `تم تحديث توفر «${item.name}».` });
      await this.loadItems();
    } catch (err) {
      this.feedback.set({ type: 'error', text: this.api.extractError(err) });
    } finally {
      this.busyId.set(null);
    }
  }

  async quickToggleVisible(item: AdminMenuItem): Promise<void> {
    this.busyId.set(item.id);
    this.feedback.set(null);
    try {
      await this.api.quickUpdateItem(item.id, { isVisible: !item.isVisible });
      this.feedback.set({ type: 'success', text: `تم تحديث ظهور «${item.name}».` });
      await this.loadItems();
    } catch (err) {
      this.feedback.set({ type: 'error', text: this.api.extractError(err) });
    } finally {
      this.busyId.set(null);
    }
  }

  async archive(item: AdminMenuItem): Promise<void> {
    if (!window.confirm(`هل تريد أرشفة الصنف «${item.name}»؟ يمكنك استعادته لاحقًا.`)) return;
    this.busyId.set(item.id);
    this.feedback.set(null);
    try {
      await this.api.archiveItem(item.id);
      this.feedback.set({ type: 'success', text: `تمت أرشفة «${item.name}».` });
      await this.loadItems();
    } catch (err) {
      this.feedback.set({ type: 'error', text: this.api.extractError(err) });
    } finally {
      this.busyId.set(null);
    }
  }

  async restore(item: AdminMenuItem): Promise<void> {
    this.busyId.set(item.id);
    this.feedback.set(null);
    try {
      await this.api.restoreItem(item.id);
      this.feedback.set({ type: 'success', text: `تمت استعادة «${item.name}».` });
      await this.loadItems();
    } catch (err) {
      this.feedback.set({ type: 'error', text: this.api.extractError(err) });
    } finally {
      this.busyId.set(null);
    }
  }
}

