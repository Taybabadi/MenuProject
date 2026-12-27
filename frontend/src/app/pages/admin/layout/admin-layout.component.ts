import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../../../core/auth.service';
import { I18nService } from '../../../core/i18n.service';

@Component({
  selector: 'app-admin-layout',
  standalone: true,
  imports: [CommonModule, RouterOutlet, RouterLink, RouterLinkActive],
  template: `
    <div class="admin-shell">
      <header class="mobile-bar">
        <button type="button" class="menu-toggle" (click)="drawerOpen.set(!drawerOpen())" aria-label="القائمة">
          ☰
        </button>
        <span class="mobile-title">{{ i18n.t('adminPanel') }}</span>
        <div style="display:flex; gap:0.4rem;">
          <button type="button" class="btn btn-outline btn-sm" (click)="i18n.toggle()">🌐 {{ i18n.t('switchLang') }}</button>
          <a routerLink="/menu" target="_blank" class="btn btn-outline btn-sm">↗</a>
        </div>
      </header>

      @if (drawerOpen()) {
        <div class="drawer-backdrop" (click)="drawerOpen.set(false)"></div>
      }

      <aside class="sidebar" [class.open]="drawerOpen()">
        <div class="sidebar-brand">
          <span class="brand-icon" aria-hidden="true">
            <svg width="24" height="24" viewBox="0 0 36 36" fill="none">
              <circle cx="18" cy="22" r="9" stroke="currentColor" stroke-width="2" />
              <path d="M15 13.5V8.5C15 7.4 16.3 6.5 18 6.5C19.7 6.5 21 7.4 21 8.5V13.5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
              <circle cx="18" cy="22" r="2.6" fill="#d99a56"/>
            </svg>
          </span>
          <div>
            <strong>{{ i18n.t('brandFallback') }}</strong>
            <small>{{ auth.user()?.displayName || auth.user()?.email }}</small>
          </div>
        </div>

        <nav class="nav-links" aria-label="التنقل في لوحة الإدارة">
          <a routerLink="/admin" routerLinkActive="active" [routerLinkActiveOptions]="{ exact: true }" (click)="drawerOpen.set(false)">
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="7" height="9" rx="1"/><rect x="14" y="3" width="7" height="5" rx="1"/><rect x="14" y="12" width="7" height="9" rx="1"/><rect x="3" y="16" width="7" height="5" rx="1"/></svg>
            {{ i18n.t('navDashboard') }}
          </a>
          <a routerLink="/admin/categories" routerLinkActive="active" (click)="drawerOpen.set(false)">
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 6h18M3 12h18M3 18h18"/></svg>
            {{ i18n.t('navCategories') }}
          </a>
          <a routerLink="/admin/items" routerLinkActive="active" (click)="drawerOpen.set(false)">
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17 8h1a4 4 0 1 1 0 8h-1M3 8h14v9a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4Z"/></svg>
            {{ i18n.t('navItems') }}
          </a>
          <a routerLink="/admin/settings" routerLinkActive="active" (click)="drawerOpen.set(false)">
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>
            {{ i18n.t('navSettings') }}
          </a>
          <a routerLink="/admin/security" routerLinkActive="active" (click)="drawerOpen.set(false)">
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
            {{ i18n.t('navSecurity') }}
          </a>
        </nav>

        <div class="sidebar-footer">
          <button type="button" class="btn btn-outline full-btn" (click)="i18n.toggle()">{{ i18n.t('switchLang') }}</button>
          <a routerLink="/menu" target="_blank" class="btn btn-outline full-btn">{{ i18n.t('openPublicMenu') }}</a>
          <button type="button" class="btn btn-danger full-btn" (click)="logout()">{{ i18n.t('logout') }}</button>
        </div>
      </aside>

      <main class="admin-main">
        <router-outlet />
      </main>
    </div>
  `,
  styles: [`
    .admin-shell {
      min-height: 100vh;
      display: flex;
      flex-direction: column;
      background: var(--bg);
      @media (min-width: 900px) {
        flex-direction: row;
      }
    }
    .mobile-bar {
      position: sticky;
      top: 0;
      z-index: 30;
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 0.7rem 1rem;
      background: var(--surface);
      border-bottom: 1px solid var(--border);
      @media (min-width: 900px) { display: none; }
    }
    .menu-toggle {
      width: 42px;
      height: 42px;
      border-radius: var(--radius-sm);
      border: 1px solid var(--border-strong);
      background: var(--bg);
      font-size: 1.25rem;
      cursor: pointer;
    }
    .mobile-title { font-weight: 800; color: var(--espresso); }
    .drawer-backdrop {
      position: fixed;
      inset: 0;
      background: rgba(0, 0, 0, 0.4);
      z-index: 40;
      @media (min-width: 900px) { display: none; }
    }
    .sidebar {
      position: fixed;
      top: 0;
      right: 0;
      bottom: 0;
      width: 268px;
      background: var(--surface);
      border-left: 1px solid var(--border);
      padding: 1.25rem 1rem;
      display: flex;
      flex-direction: column;
      z-index: 50;
      transform: translateX(100%);
      transition: transform 0.2s ease;

      &.open { transform: translateX(0); }

      @media (min-width: 900px) {
        position: sticky;
        top: 0;
        height: 100vh;
        transform: none;
        flex-shrink: 0;
      }
    }
    .sidebar-brand {
      display: flex;
      align-items: center;
      gap: 0.75rem;
      padding-bottom: 1rem;
      margin-bottom: 1rem;
      border-bottom: 1px solid var(--border);
      strong { display: block; color: var(--espresso); font-size: 1.05rem; }
      small { color: var(--text-muted); font-size: 0.84rem; word-break: break-all; }
    }
    .brand-icon {
      width: 44px;
      height: 44px;
      border-radius: 12px;
      background: var(--espresso);
      color: #fff;
      display: grid;
      place-items: center;
      font-size: 1.3rem;
      flex-shrink: 0;
    }
    .nav-links {
      display: flex;
      flex-direction: column;
      gap: 0.35rem;
      flex: 1;
      a {
        display: flex;
        align-items: center;
        gap: 0.55rem;
        min-height: 44px;
        padding: 0.55rem 0.85rem;
        border-radius: var(--radius-sm);
        font-weight: 700;
        color: var(--text);
        &:hover { background: var(--bg-soft); }
        &.active {
          background: var(--espresso);
          color: #fff;
        }
      }
    }
    .sidebar-footer {
      display: flex;
      flex-direction: column;
      gap: 0.5rem;
      padding-top: 1rem;
      border-top: 1px solid var(--border);
    }
    .full-btn { width: 100%; }
    .admin-main {
      flex: 1;
      min-width: 0;
      padding: 1.25rem 1rem 2.5rem;
      max-width: 1120px;
      margin: 0 auto;
      width: 100%;
      @media (min-width: 900px) {
        padding: 1.75rem 2rem;
      }
    }
  `]
})
export class AdminLayoutComponent {
  readonly drawerOpen = signal(false);

  constructor(
    public auth: AuthService,
    public i18n: I18nService,
    private router: Router
  ) {}

  async logout(): Promise<void> {
    await this.auth.logout();
    await this.router.navigateByUrl('/admin/login');
  }
}

