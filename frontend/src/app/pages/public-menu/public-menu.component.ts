import { Component, HostListener, OnInit, computed, effect, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Title } from '@angular/platform-browser';
import { I18nService } from '../../core/i18n.service';
import { MenuApiService } from '../../core/menu-api.service';
import { PublicCafeSettings, PublicCategory, PublicMenuItem } from '../../core/models';

@Component({
  selector: 'app-public-menu',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './public-menu.component.html',
  styleUrl: './public-menu.component.scss'
})
export class PublicMenuComponent implements OnInit {
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  readonly cafe = signal<PublicCafeSettings | null>(null);
  readonly categories = signal<PublicCategory[]>([]);
  readonly searchQuery = signal('');
  readonly activeCategoryId = signal<number | null>(null);
  readonly selectedItem = signal<PublicMenuItem | null>(null);

  readonly featuredItems = computed(() => {
    const items: PublicMenuItem[] = [];
    for (const cat of this.categories()) {
      for (const item of cat.items) {
        if (item.isFeatured && item.isEffectivelyAvailable) {
          items.push(item);
        }
      }
    }
    return items.slice(0, 8);
  });

  readonly showSignatures = computed(
    () =>
      this.activeCategoryId() === null &&
      this.searchQuery().trim() === '' &&
      this.featuredItems().length > 0
  );

  readonly filteredCategories = computed(() => {
    const q = this.searchQuery().trim().toLowerCase();
    const activeCat = this.activeCategoryId();
    const cats = this.categories();

    return cats
      .filter((c) => !activeCat || c.id === activeCat)
      .map((c) => ({
        ...c,
        items: q
          ? c.items.filter(
              (i) =>
                i.name.toLowerCase().includes(q) ||
                (i.nameEn && i.nameEn.toLowerCase().includes(q)) ||
                (i.description && i.description.toLowerCase().includes(q)) ||
                (i.descriptionEn && i.descriptionEn.toLowerCase().includes(q))
            )
          : c.items
      }))
      .filter((c) => c.items.length > 0);
  });

  readonly hasAnyItems = computed(() => this.categories().some((c) => c.items.length > 0));

  readonly hasContactFooter = computed(() => {
    const c = this.cafe();
    if (!c) return false;
    return Boolean(
      c.contactPhone ||
        c.address ||
        c.addressEn ||
        c.mapsUrl ||
        c.workingHours ||
        c.workingHoursEn ||
        c.instagramUrl ||
        c.twitterUrl ||
        c.snapchatUrl ||
        c.tikTokUrl ||
        c.whatsAppNumber ||
        c.footerNote ||
        c.footerNoteEn
    );
  });

  constructor(
    public api: MenuApiService,
    public i18n: I18nService,
    private title: Title
  ) {
    effect(() => {
      const c = this.cafe();
      const lang = this.i18n.lang();
      const name = c ? this.i18n.pick(c.cafeName, c.cafeNameEn) : this.i18n.t('brandFallback');
      this.title.setTitle(`${name} — ${this.i18n.t('menuTitleSuffix')}`);
      void lang;
    });
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.selectedItem()) {
      this.closeItem();
    }
  }

  ngOnInit(): void {
    this.loadMenu();
  }

  async loadMenu(): Promise<void> {
    this.loading.set(true);
    this.error.set(null);
    try {
      const data = await this.api.getPublicMenu();
      this.cafe.set(data.cafe);
      this.categories.set(data.categories);
    } catch {
      this.error.set(this.i18n.t('errorBody'));
    } finally {
      this.loading.set(false);
    }
  }

  selectCategory(categoryId: number | null): void {
    this.activeCategoryId.set(categoryId);
  }

  openItem(item: PublicMenuItem): void {
    this.selectedItem.set(item);
  }

  closeItem(): void {
    this.selectedItem.set(null);
  }

  clearFilters(): void {
    this.searchQuery.set('');
    this.activeCategoryId.set(null);
  }

  formatPrice(price: number | null | undefined): string {
    return this.i18n.formatPrice(price, this.cafe()?.currency || 'SAR');
  }

  whatsAppLink(phone: string): string {
    const digits = phone.replace(/[^\d]/g, '');
    return `https://wa.me/${digits}`;
  }
}
