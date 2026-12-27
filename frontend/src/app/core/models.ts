export type PricingType = 0 | 1; // 0 = Single, 1 = MultiVariant

export interface PublicCafeSettings {
  cafeName: string;
  cafeNameEn: string | null;
  shortDescription: string | null;
  shortDescriptionEn: string | null;
  logoUrl: string | null;
  coverImageUrl: string | null;
  contactPhone: string | null;
  address: string | null;
  addressEn: string | null;
  mapsUrl: string | null;
  instagramUrl: string | null;
  twitterUrl: string | null;
  snapchatUrl: string | null;
  tikTokUrl: string | null;
  whatsAppNumber: string | null;
  workingHours: string | null;
  workingHoursEn: string | null;
  currency: string;
  footerNote: string | null;
  footerNoteEn: string | null;
}

export interface PublicItemVariant {
  id: number;
  name: string;
  nameEn: string | null;
  price: number;
  isAvailable: boolean;
  displayOrder: number;
}

export interface PublicMenuItem {
  id: number;
  categoryId: number;
  categoryName: string;
  categoryNameEn: string | null;
  name: string;
  nameEn: string | null;
  description: string | null;
  descriptionEn: string | null;
  imageUrl: string | null;
  thumbnailUrl: string | null;
  pricingType: PricingType;
  singlePrice: number | null;
  startingPrice: number | null;
  isEffectivelyAvailable: boolean;
  isFeatured: boolean;
  displayOrder: number;
  variants: PublicItemVariant[];
}

export interface PublicCategory {
  id: number;
  name: string;
  nameEn: string | null;
  displayOrder: number;
  items: PublicMenuItem[];
}

export interface PublicMenuResponse {
  cafe: PublicCafeSettings;
  categories: PublicCategory[];
}

export interface AuthUser {
  id: string;
  email: string;
  displayName: string;
  roles: string[];
}

export interface DashboardSummary {
  categoriesCount: number;
  itemsCount: number;
  unavailableItemsCount: number;
  hiddenItemsCount: number;
  archivedItemsCount: number;
  publicMenuUrl: string | null;
  cafeName: string;
}

export interface AdminCategory {
  id: number;
  name: string;
  nameEn: string | null;
  displayOrder: number;
  isVisible: boolean;
  itemsCount: number;
  createdAtUtc: string;
  updatedAtUtc: string;
}

export interface AdminItemVariant {
  id?: number | null;
  name: string;
  nameEn?: string | null;
  price: number;
  isAvailable: boolean;
  displayOrder: number;
}

export interface AdminMenuItem {
  id: number;
  categoryId: number;
  categoryName: string;
  categoryNameEn: string | null;
  name: string;
  nameEn: string | null;
  description: string | null;
  descriptionEn: string | null;
  imageUrl: string | null;
  thumbnailUrl: string | null;
  pricingType: PricingType;
  singlePrice: number | null;
  startingPrice: number | null;
  isAvailable: boolean;
  isEffectivelyAvailable: boolean;
  isVisible: boolean;
  isFeatured: boolean;
  isArchived: boolean;
  displayOrder: number;
  createdAtUtc: string;
  updatedAtUtc: string;
  variants: AdminItemVariant[];
}

export interface AdminCafeSettings extends PublicCafeSettings {
  id: number;
  publicMenuUrl: string | null;
  updatedAtUtc: string;
}

export interface ImageUploadResponse {
  imageUrl: string;
  thumbnailUrl: string;
  width: number;
  height: number;
}
