import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import {
  AdminCafeSettings,
  AdminCategory,
  AdminItemVariant,
  AdminMenuItem,
  DashboardSummary,
  ImageUploadResponse,
  PricingType,
  PublicMenuItem,
  PublicMenuResponse
} from './models';

export interface SaveCategoryPayload {
  name: string;
  nameEn?: string | null;
  displayOrder: number;
  isVisible: boolean;
}

export interface SaveMenuItemPayload {
  categoryId: number;
  name: string;
  nameEn?: string | null;
  description: string | null;
  descriptionEn?: string | null;
  imageUrl: string | null;
  thumbnailUrl: string | null;
  pricingType: PricingType;
  singlePrice: number | null;
  isAvailable: boolean;
  isVisible: boolean;
  isFeatured: boolean;
  displayOrder: number;
  variants: AdminItemVariant[];
}

export interface QuickUpdateItemPayload {
  singlePrice?: number;
  isAvailable?: boolean;
  isVisible?: boolean;
}

export interface UpdateCafeSettingsPayload {
  cafeName: string;
  cafeNameEn?: string | null;
  shortDescription: string | null;
  shortDescriptionEn?: string | null;
  logoUrl: string | null;
  coverImageUrl: string | null;
  contactPhone: string | null;
  address: string | null;
  addressEn?: string | null;
  mapsUrl: string | null;
  instagramUrl: string | null;
  twitterUrl: string | null;
  snapchatUrl: string | null;
  tikTokUrl: string | null;
  whatsAppNumber: string | null;
  workingHours: string | null;
  workingHoursEn?: string | null;
  currency: string;
  footerNote: string | null;
  footerNoteEn?: string | null;
  publicMenuUrl: string | null;
}

@Injectable({ providedIn: 'root' })
export class MenuApiService {
  constructor(private http: HttpClient) {}

  // Public
  getPublicMenu(): Promise<PublicMenuResponse> {
    return firstValueFrom(this.http.get<PublicMenuResponse>('/api/menu'));
  }

  getPublicItem(id: number): Promise<PublicMenuItem> {
    return firstValueFrom(this.http.get<PublicMenuItem>(`/api/menu/items/${id}`));
  }

  // Dashboard
  getDashboard(): Promise<DashboardSummary> {
    return firstValueFrom(this.http.get<DashboardSummary>('/api/admin/dashboard'));
  }

  // Categories
  getCategories(): Promise<AdminCategory[]> {
    return firstValueFrom(this.http.get<AdminCategory[]>('/api/admin/categories'));
  }

  createCategory(payload: SaveCategoryPayload): Promise<AdminCategory> {
    return firstValueFrom(this.http.post<AdminCategory>('/api/admin/categories', payload));
  }

  updateCategory(id: number, payload: SaveCategoryPayload): Promise<AdminCategory> {
    return firstValueFrom(this.http.put<AdminCategory>(`/api/admin/categories/${id}`, payload));
  }

  toggleCategoryVisibility(id: number, isVisible: boolean): Promise<AdminCategory> {
    return firstValueFrom(
      this.http.patch<AdminCategory>(`/api/admin/categories/${id}/visibility`, { isVisible })
    );
  }

  reorderCategories(items: { id: number; displayOrder: number }[]): Promise<void> {
    return firstValueFrom(this.http.patch<void>('/api/admin/categories/reorder', { items }));
  }

  deleteCategory(id: number): Promise<void> {
    return firstValueFrom(this.http.delete<void>(`/api/admin/categories/${id}`));
  }

  // Items
  getItems(filters?: {
    search?: string;
    categoryId?: number | null;
    availability?: string;
    includeArchived?: boolean;
  }): Promise<AdminMenuItem[]> {
    let params = new HttpParams();
    if (filters?.search?.trim()) params = params.set('search', filters.search.trim());
    if (filters?.categoryId) params = params.set('categoryId', String(filters.categoryId));
    if (filters?.availability && filters.availability !== 'all') {
      params = params.set('availability', filters.availability);
    }
    if (filters?.includeArchived) params = params.set('includeArchived', 'true');

    return firstValueFrom(this.http.get<AdminMenuItem[]>('/api/admin/items', { params }));
  }

  getItem(id: number): Promise<AdminMenuItem> {
    return firstValueFrom(this.http.get<AdminMenuItem>(`/api/admin/items/${id}`));
  }

  createItem(payload: SaveMenuItemPayload): Promise<AdminMenuItem> {
    return firstValueFrom(this.http.post<AdminMenuItem>('/api/admin/items', payload));
  }

  updateItem(id: number, payload: SaveMenuItemPayload): Promise<AdminMenuItem> {
    return firstValueFrom(this.http.put<AdminMenuItem>(`/api/admin/items/${id}`, payload));
  }

  quickUpdateItem(id: number, payload: QuickUpdateItemPayload): Promise<AdminMenuItem> {
    return firstValueFrom(this.http.patch<AdminMenuItem>(`/api/admin/items/${id}/quick`, payload));
  }

  archiveItem(id: number): Promise<void> {
    return firstValueFrom(this.http.patch<void>(`/api/admin/items/${id}/archive`, {}));
  }

  restoreItem(id: number): Promise<void> {
    return firstValueFrom(this.http.patch<void>(`/api/admin/items/${id}/restore`, {}));
  }

  // Settings
  getSettings(): Promise<AdminCafeSettings> {
    return firstValueFrom(this.http.get<AdminCafeSettings>('/api/admin/settings'));
  }

  updateSettings(payload: UpdateCafeSettingsPayload): Promise<AdminCafeSettings> {
    return firstValueFrom(this.http.put<AdminCafeSettings>('/api/admin/settings', payload));
  }

  // Uploads
  uploadImage(file: File): Promise<ImageUploadResponse> {
    const formData = new FormData();
    formData.append('file', file);
    return firstValueFrom(this.http.post<ImageUploadResponse>('/api/admin/uploads', formData));
  }

  // Price formatting helper
  formatPrice(price: number | null | undefined, currency = 'SAR'): string {
    if (price === null || price === undefined) return '';
    const formatted = Number.isInteger(price) ? price.toString() : price.toFixed(2);
    const label = currency === 'SAR' ? 'ر.س' : currency;
    return `${formatted} ${label}`;
  }

  extractError(err: unknown, fallback = 'حدث خطأ أثناء تنفيذ العملية. يرجى المحاولة مرة أخرى.'): string {
    if (err && typeof err === 'object' && 'error' in err) {
      const e = (err as { error?: { message?: string; errors?: Record<string, string[]> } }).error;
      if (e?.errors) {
        const first = Object.values(e.errors).flat()[0];
        if (first) return first;
      }
      if (e?.message) return e.message;
    }
    return fallback;
  }
}

