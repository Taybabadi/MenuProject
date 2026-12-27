import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { MenuApiService } from '../../../core/menu-api.service';
import { DashboardSummary } from '../../../core/models';

@Component({
  selector: 'app-admin-dashboard',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <div class="page-head">
      <div>
        <h1>مرحبًا بك في لوحة إدارة {{ summary()?.cafeName || 'الكافيه' }}</h1>
        <p class="subtitle">نظرة سريعة على حالة المنيو والأصناف من قاعدة البيانات مباشرة</p>
      </div>
      <a routerLink="/menu" target="_blank" class="btn btn-primary">فتح المنيو العام ↗</a>
    </div>

    @if (error()) {
      <div class="alert alert-error">
        {{ error() }}
        <button type="button" class="btn btn-outline btn-sm" (click)="load()">إعادة المحاولة</button>
      </div>
    }

    @if (loading()) {
      <div class="stats-grid">
        @for (i of [1, 2, 3, 4]; track i) {
          <div class="stat-card card"><div class="skeleton sk-box"></div></div>
        }
      </div>
    } @else if (summary(); as s) {
      <div class="stats-grid">
        <div class="stat-card card">
          <span class="stat-label">عدد الأقسام</span>
          <strong class="stat-value">{{ s.categoriesCount }}</strong>
        </div>
        <div class="stat-card card">
          <span class="stat-label">عدد الأصناف النشطة</span>
          <strong class="stat-value">{{ s.itemsCount }}</strong>
        </div>
        <div class="stat-card card warn">
          <span class="stat-label">أصناف غير متوفرة</span>
          <strong class="stat-value">{{ s.unavailableItemsCount }}</strong>
        </div>
        <div class="stat-card card muted">
          <span class="stat-label">أصناف مخفية</span>
          <strong class="stat-value">{{ s.hiddenItemsCount }}</strong>
        </div>
      </div>

      <div class="quick-actions">
        <a routerLink="/admin/items" class="action-card card">
          <h3>☕ إدارة الأصناف</h3>
          <p>أضف أصنافًا جديدة، عدّل الأسعار والأحجام أو حدّث حالة التوفر بسرعة.</p>
        </a>
        <a routerLink="/admin/categories" class="action-card card">
          <h3>🗂️ إدارة الأقسام</h3>
          <p>رتّب أقسام المنيو أو أضف أقسامًا جديدة أو أخفِ قسمًا مؤقتًا.</p>
        </a>
        <a routerLink="/admin/settings" class="action-card card">
          <h3>📱 إعدادات الكافيه و QR</h3>
          <p>حدّث اسم الكافيه والشعار وساعات العمل ونزّل رمز QR للطباعة.</p>
        </a>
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
      margin-bottom: 1.5rem;
      h1 { margin: 0; font-size: 1.45rem; color: var(--espresso); }
      .subtitle { margin: 0.25rem 0 0; color: var(--text-muted); }
    }
    .stats-grid {
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: 0.9rem;
      margin-bottom: 1.5rem;
      @media (min-width: 768px) { grid-template-columns: repeat(4, 1fr); }
    }
    .stat-card {
      padding: 1.15rem;
      display: flex;
      flex-direction: column;
      gap: 0.35rem;
      &.warn { border-color: #f4d3a1; background: #fffbf4; }
      &.muted { background: #fbf9f6; }
    }
    .stat-label { font-size: 0.9rem; color: var(--text-muted); font-weight: 700; }
    .stat-value { font-size: 2rem; color: var(--espresso); line-height: 1.1; }
    .sk-box { height: 68px; }
    .quick-actions {
      display: grid;
      grid-template-columns: 1fr;
      gap: 0.9rem;
      @media (min-width: 720px) { grid-template-columns: repeat(3, 1fr); }
    }
    .action-card {
      padding: 1.2rem;
      transition: border-color 0.15s ease, transform 0.14s ease;
      &:hover { border-color: var(--caramel); transform: translateY(-2px); }
      h3 { margin: 0 0 0.4rem; color: var(--espresso); font-size: 1.08rem; }
      p { margin: 0; color: var(--text-muted); font-size: 0.92rem; }
    }
  `]
})
export class AdminDashboardComponent implements OnInit {
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  readonly summary = signal<DashboardSummary | null>(null);

  constructor(private api: MenuApiService) {}

  ngOnInit(): void {
    this.load();
  }

  async load(): Promise<void> {
    this.loading.set(true);
    this.error.set(null);
    try {
      this.summary.set(await this.api.getDashboard());
    } catch (err) {
      this.error.set(this.api.extractError(err, 'تعذر تحميل ملخص لوحة الإدارة.'));
    } finally {
      this.loading.set(false);
    }
  }
}

