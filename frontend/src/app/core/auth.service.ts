import { Injectable, signal, computed } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { AuthUser } from './models';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly _user = signal<AuthUser | null>(null);
  private readonly _checked = signal(false);
  private csrfToken: string | null = null;

  readonly user = this._user.asReadonly();
  readonly isAuthenticated = computed(() => this._user() !== null);
  readonly authChecked = this._checked.asReadonly();

  constructor(private http: HttpClient) {}

  async getCsrfToken(forceRefresh = false): Promise<string> {
    if (this.csrfToken && !forceRefresh) {
      return this.csrfToken;
    }
    const res = await firstValueFrom(
      this.http.get<{ token: string }>('/api/auth/csrf', { withCredentials: true })
    );
    this.csrfToken = res.token;
    return this.csrfToken;
  }

  clearCsrfToken(): void {
    this.csrfToken = null;
  }

  async checkSession(): Promise<boolean> {
    try {
      const user = await firstValueFrom(
        this.http.get<AuthUser>('/api/auth/me', { withCredentials: true })
      );
      this._user.set(user);
      this._checked.set(true);
      await this.getCsrfToken(true);
      return true;
    } catch {
      this._user.set(null);
      this._checked.set(true);
      return false;
    }
  }

  async login(email: string, password: string, rememberMe: boolean): Promise<AuthUser> {
    await this.getCsrfToken(true);
    const user = await firstValueFrom(
      this.http.post<AuthUser>(
        '/api/auth/login',
        { email, password, rememberMe },
        { withCredentials: true }
      )
    );
    this._user.set(user);
    this._checked.set(true);
    await this.getCsrfToken(true);
    return user;
  }

  async logout(): Promise<void> {
    try {
      await firstValueFrom(
        this.http.post('/api/auth/logout', {}, { withCredentials: true })
      );
    } finally {
      this._user.set(null);
      this.csrfToken = null;
    }
  }

  async changePassword(currentPassword: string, newPassword: string): Promise<void> {
    await firstValueFrom(
      this.http.post(
        '/api/auth/change-password',
        { currentPassword, newPassword },
        { withCredentials: true }
      )
    );
    await this.getCsrfToken(true);
  }
}

