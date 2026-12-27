import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { AuthService } from '../../../core/auth.service';
import { MenuApiService } from '../../../core/menu-api.service';

@Component({
  selector: 'app-admin-security',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  template: `
    <div class="page-head">
      <h1>كلمة المرور والأمان</h1>
      <p class="subtitle">قم بتحديث كلمة مرور حساب الإدارة بشكل دوري لحماية المنيو.</p>
    </div>

    <div class="card sec-card">
      @if (error()) {
        <div class="alert alert-error" role="alert">{{ error() }}</div>
      }
      @if (success()) {
        <div class="alert alert-success" role="status">{{ success() }}</div>
      }

      <form [formGroup]="form" (ngSubmit)="submit()" novalidate>
        <div class="field">
          <label for="currentPassword">كلمة المرور الحالية *</label>
          <input id="currentPassword" type="password" class="input" formControlName="currentPassword" dir="ltr" autocomplete="current-password" />
          @if (form.controls.currentPassword.touched && form.controls.currentPassword.invalid) {
            <span class="error-text">كلمة المرور الحالية مطلوبة.</span>
          }
        </div>

        <div class="field">
          <label for="newPassword">كلمة المرور الجديدة *</label>
          <input id="newPassword" type="password" class="input" formControlName="newPassword" dir="ltr" autocomplete="new-password" />
          <span class="hint">على الأقل 8 أحرف، وتحتوي على أرقام وحروف.</span>
          @if (form.controls.newPassword.touched && form.controls.newPassword.invalid) {
            <span class="error-text">كلمة المرور الجديدة يجب ألا تقل عن 8 أحرف.</span>
          }
        </div>

        <div class="field">
          <label for="confirmPassword">تأكيد كلمة المرور الجديدة *</label>
          <input id="confirmPassword" type="password" class="input" formControlName="confirmPassword" dir="ltr" autocomplete="new-password" />
        </div>

        <button type="submit" class="btn btn-primary" [disabled]="saving()">
          {{ saving() ? 'جاري التحديث...' : 'تغيير كلمة المرور' }}
        </button>
      </form>
    </div>
  `,
  styles: [`
    .page-head {
      margin-bottom: 1.25rem;
      h1 { margin: 0; font-size: 1.4rem; color: var(--espresso); }
      .subtitle { margin: 0.25rem 0 0; color: var(--text-muted); font-size: 0.92rem; }
    }
    .sec-card { max-width: 480px; padding: 1.35rem; }
  `]
})
export class AdminSecurityComponent {
  readonly saving = signal(false);
  readonly error = signal<string | null>(null);
  readonly success = signal<string | null>(null);
  readonly form;

  constructor(
    private fb: FormBuilder,
    private auth: AuthService,
    private api: MenuApiService
  ) {
    this.form = this.fb.nonNullable.group({
      currentPassword: ['', [Validators.required]],
      newPassword: ['', [Validators.required, Validators.minLength(8)]],
      confirmPassword: ['', [Validators.required]]
    });
  }

  async submit(): Promise<void> {
    if (this.saving()) return;
    this.error.set(null);
    this.success.set(null);

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const { currentPassword, newPassword, confirmPassword } = this.form.getRawValue();
    if (newPassword !== confirmPassword) {
      this.error.set('كلمتا المرور غير متطابقتين.');
      return;
    }

    this.saving.set(true);
    try {
      await this.auth.changePassword(currentPassword, newPassword);
      this.form.reset();
      this.success.set('تم تغيير كلمة المرور بنجاح.');
    } catch (err) {
      this.error.set(this.api.extractError(err, 'تعذر تغيير كلمة المرور.'));
    } finally {
      this.saving.set(false);
    }
  }
}

