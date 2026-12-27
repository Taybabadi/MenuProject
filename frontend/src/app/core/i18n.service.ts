import { Injectable, computed, signal } from '@angular/core';

export type AppLang = 'ar' | 'en';

const STORAGE_KEY = 'angham_lang';

const DICTIONARY: Record<AppLang, Record<string, string>> = {
  ar: {
    brandFallback: 'أنغام الجوري',
    menuTitleSuffix: 'المنيو',
    sudaneseTag: 'ضيافة سودانية أصيلة',
    signaturesTitle: 'مختارات أنغام الجوري',
    signaturesSub: 'أشهر إبداعاتنا المحضّرة بعناية يوميًا',
    searchPlaceholder: 'ابحث عن جبنة، كركديه، مشروب أو حلى...',
    searchAria: 'ابحث باسم الصنف',
    clearSearch: 'مسح البحث',
    allCategories: 'الكل',
    featured: 'مميز',
    unavailableNow: 'غير متوفر حاليًا',
    unavailableShort: 'غير متوفر',
    startingFrom: 'يبدأ من',
    sizesCount: 'أحجام',
    priceLabel: 'السعر',
    sizesAndPrices: 'الأحجام والأسعار',
    close: 'إغلاق',
    loadingMenu: 'جاري تحميل المنيو',
    errorTitle: 'تعذر تحميل المنيو',
    errorBody: 'تعذر تحميل المنيو حاليًا. يرجى التحقق من الاتصال والمحاولة مجددًا.',
    retry: 'إعادة المحاولة',
    emptyTitle: 'المنيو قيد التحديث',
    emptyBody: 'لا توجد أصناف معروضة حاليًا. حبابكم عشرة ويسعدنا زيارتكم قريبًا.',
    noResultsTitle: 'لا توجد نتائج مطابقة',
    noResultsBody: 'لم نجد أصنافًا تطابق بحثك.',
    showAll: 'عرض كل الأصناف',
    workingHours: 'ساعات العمل',
    location: 'الموقع',
    viewOnMaps: 'عرض على الخرائط ↗',
    contact: 'التواصل',
    whatsapp: 'واتساب',
    instagram: 'إنستغرام',
    snapchat: 'سناب شات',
    tiktok: 'تيك توك',
    switchLang: 'English',
    adminPanel: 'لوحة الإدارة',
    openPublicMenu: 'فتح المنيو العام ↗',
    logout: 'تسجيل الخروج',
    navDashboard: 'الرئيسية',
    navCategories: 'الأقسام',
    navItems: 'الأصناف',
    navSettings: 'إعدادات الكافيه و QR',
    navSecurity: 'كلمة المرور والأمان'
  },
  en: {
    brandFallback: 'Angham Al-Jouri',
    menuTitleSuffix: 'Menu',
    sudaneseTag: 'Authentic Sudanese Hospitality',
    signaturesTitle: 'House Signatures',
    signaturesSub: 'Our most loved creations, crafted fresh daily',
    searchPlaceholder: 'Search Jabana, Karkadeh, drinks or sweets...',
    searchAria: 'Search menu items',
    clearSearch: 'Clear search',
    allCategories: 'All',
    featured: 'Featured',
    unavailableNow: 'Currently Unavailable',
    unavailableShort: 'Unavailable',
    startingFrom: 'From',
    sizesCount: 'sizes',
    priceLabel: 'Price',
    sizesAndPrices: 'Sizes & Prices',
    close: 'Close',
    loadingMenu: 'Loading menu',
    errorTitle: 'Unable to load menu',
    errorBody: 'We could not load the menu right now. Please check your connection and try again.',
    retry: 'Try Again',
    emptyTitle: 'Menu Coming Soon',
    emptyBody: 'No items are currently listed. We look forward to welcoming you soon.',
    noResultsTitle: 'No matching items',
    noResultsBody: 'No items matched your search.',
    showAll: 'Show all items',
    workingHours: 'Working Hours',
    location: 'Location',
    viewOnMaps: 'Open in Maps ↗',
    contact: 'Contact',
    whatsapp: 'WhatsApp',
    instagram: 'Instagram',
    snapchat: 'Snapchat',
    tiktok: 'TikTok',
    switchLang: 'عربي',
    adminPanel: 'Admin Panel',
    openPublicMenu: 'Open Public Menu ↗',
    logout: 'Sign Out',
    navDashboard: 'Dashboard',
    navCategories: 'Categories',
    navItems: 'Menu Items',
    navSettings: 'Cafe Settings & QR',
    navSecurity: 'Password & Security'
  }
};

@Injectable({ providedIn: 'root' })
export class I18nService {
  private readonly _lang = signal<AppLang>(this.readInitialLang());
  readonly lang = this._lang.asReadonly();
  readonly isRtl = computed(() => this._lang() === 'ar');

  constructor() {
    this.applyDocumentDirection(this._lang());
  }

  private readInitialLang(): AppLang {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored === 'en' || stored === 'ar') return stored;
    } catch {
      // Ignore storage errors
    }
    return 'ar';
  }

  setLang(lang: AppLang): void {
    this._lang.set(lang);
    this.applyDocumentDirection(lang);
    try {
      localStorage.setItem(STORAGE_KEY, lang);
    } catch {
      // Ignore storage errors
    }
  }

  toggle(): void {
    this.setLang(this._lang() === 'ar' ? 'en' : 'ar');
  }

  t(key: string): string {
    return DICTIONARY[this._lang()][key] ?? key;
  }

  pick(ar: string | null | undefined, en: string | null | undefined): string {
    if (this._lang() === 'en') {
      return (en && en.trim()) || (ar && ar.trim()) || '';
    }
    return (ar && ar.trim()) || (en && en.trim()) || '';
  }

  formatPrice(price: number | null | undefined, currency = 'SAR'): string {
    if (price === null || price === undefined) return '';
    const formatted = Number.isInteger(price) ? price.toString() : price.toFixed(2);
    if (this._lang() === 'ar') {
      const label = currency === 'SAR' ? 'ر.س' : currency;
      return `${formatted} ${label}`;
    }
    return `${formatted} ${currency}`;
  }

  private applyDocumentDirection(lang: AppLang): void {
    if (typeof document === 'undefined') return;
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  }
}

