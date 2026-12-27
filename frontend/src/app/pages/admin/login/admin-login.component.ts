import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../../core/auth.service';
import { MenuApiService } from '../../../core/menu-api.service';

@Component({
  selector: 'app-admin-login',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  template: `
    <div class="login-page">
      <div class="login-card card">
        <div class="login-head">
          <div class="login-logo" aria-hidden="true">
            <svg width="30" height="30" viewBox="0 0 36 36" fill="none">
              <circle cx="18" cy="22" r="9" stroke="currentColor" stroke-width="1.8" />
              <path d="M15 13.5V8.5C15 7.4 16.3 6.5 18 6.5C19.7 6.5 21 7.4 21 8.5V13.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>
              <path d="M25.5 17.5C28 17.5 29.5 19 29.5 21.5C29.5 24 28 25.5 25.5 25.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>
              <circle cx="18" cy="22" r="2.6" fill="#d99a56"/>
            </svg>
          </div>
          <h1>أنغام الجوري — لوحة الإدارة</h1>
          <p>سجّل الدخول لإدارة الأقسام والأصناف والأسعار</p>
        </div>

        @if (error()) {
          <div class="alert alert-error" role="alert">{{ error() }}</div>
        }

        <form [formGroup]="form" (ngSubmit)="submit()" novalidate>
          <div class="field">
            <label for="email">البريد الإلكتروني</label>
            <input
              id="email"
              type="email"
              class="input"
              formControlName="email"
              autocomplete="username"
              dir="ltr"
              placeholder="admin@example.com"
            />
            @if (form.controls.email.touched && form.controls.email.invalid) {
              <span class="error-text">يرجى إدخال بريد إلكتروني صحيح.</span>
            }
          </div>

          <div class="field">
            <label for="password">كلمة المرور</label>
            <input
              id="password"
              type="password"
              class="input"
              formControlName="password"
              autocomplete="current-password"
              dir="ltr"
            />
            @if (form.controls.password.touched && form.controls.password.invalid) {
              <span class="error-text">كلمة المرور مطلوبة.</span>
            }
          </div>

          <label class="remember-row">
            <input type="checkbox" formControlName="rememberMe" />
            <span>تذكّر تسجيل الدخول على هذا الجهاز</span>
          </label>

          <button type="submit" class="btn btn-primary submit-btn" [disabled]="submitting()">
            {{ submitting() ? 'جاري التحقق...' : 'تسجيل الدخول' }}
          </button>
        </form>

        <div class="back-link">
          <a routerLink="/menu">← العودة إلى المنيو العام</a>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .login-page {
      min-height: 100vh;
      display: grid;
      place-items: center;
      padding: 1.25rem;
      background: linear-gradient(160deg, #f5ede1 0%, #faf7f2 60%, #efe4d3 100%);
    }
    .login-card {
      width: 100%;
      max-width: 420px;
      padding: 1.75rem 1.5rem;
    }
    .login-head {
      text-align: center;
      margin-bottom: 1.4rem;
      h1 { margin: 0.4rem 0 0.25rem; font-size: 1.4rem; color: var(--espresso); }
      p { margin: 0; color: var(--text-muted); font-size: 0.94rem; }
    }
    .login-logo {
      width: 58px;
      height: 58px;
      margin: 0 auto;
      border-radius: 16px;
      background: var(--espresso);
      color: #fff;
      display: grid;
      place-items: center;
      font-size: 1.7rem;
    }
    .remember-row {
      display: flex;
      align-items: center;
      gap: 0.5rem;
      margin-bottom: 1.15rem;
      cursor: pointer;
      color: var(--text-muted);
      font-size: 0.92rem;
    }
    .submit-btn { width: 100%; }
    .back-link {
      margin-top: 1.2rem;
      text-align: center;
      a { color: var(--mocha); font-weight: 700; font-size: 0.92rem; }
    }
  `]
})
export class AdminLoginComponent {
  readonly submitting = signal(false);
  readonly error = signal<string | null>(null);
  readonly form;

  constructor(
    private fb: FormBuilder,
    private auth: AuthService,
    private api: MenuApiService,
    private router: Router
  ) {
    this.form = this.fb.nonNullable.group({
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required]],
      rememberMe: [true]
    });
  }

  async submit(): Promise<void> {
    if (this.submitting()) return;
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.submitting.set(true);
    this.error.set(null);

    try {
      const { email, password, rememberMe } = this.form.getRawValue();
      await this.auth.login(email.trim(), password, rememberMe);
      await this.router.navigateByUrl('/admin');
    } catch (err) {
      this.error.set(this.api.extractError(err, 'تعذر تسجيل الدخول. يرجى التحقق من البيانات.'));
    } finally {
      this.submitting.set(false);
    }
  }
}

