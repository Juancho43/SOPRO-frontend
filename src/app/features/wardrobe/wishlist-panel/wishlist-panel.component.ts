import { CurrencyPipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { WardrobeCategoryChipsComponent } from '../category-chips/category-chips.component';
import { GarmentFormModalComponent } from '../garment-form-modal/garment-form-modal.component';
import { SizeProfileModalComponent } from '../size-profile-modal/size-profile-modal.component';
import { filterGarments, resolveGarmentImageUrl } from '../logic/wardrobe-engine';
import { WardrobeHelper } from '../logic/wardrobe-helper';
import {
  Garment,
  GarmentCategory,
  WARDROBE_CATEGORIES,
  WARDROBE_CATEGORY_MAP,
} from '../logic/wardrobe.model';

@Component({
  selector: 'app-wishlist-panel',
  imports: [
    CurrencyPipe,
    GarmentFormModalComponent,
    WardrobeCategoryChipsComponent,
    SizeProfileModalComponent,
  ],
  template: `
    <div class="wishlist-container">
      <!-- Resumen de presupuesto estimado -->
      <section class="summary-card">
        <div>
          <span class="summary-label">Lista de Deseados</span>
          <h2>{{ helper.wishlistGarments().length }} productos</h2>
        </div>
        <div class="summary-budget">
          <span class="summary-label">Presupuesto est.</span>
          <strong>{{ helper.wishlistTotalPrice() | currency: 'ARS' : 'symbol-narrow' : '1.0-0' }}</strong>
        </div>
      </section>

      <!-- Filtros por categoría (reutilizado con arrastre y rueda de mouse) -->
      <app-wardrobe-category-chips
        [selected]="selectedCategory()"
        [counts]="helper.wishlistCategoryCounts()"
        [totalCount]="helper.wishlistGarments().length"
        allLabel="Todos"
        (selectedChange)="selectedCategory.set($event)"
      />

      @if (filteredWishlist().length === 0) {
        <div class="empty-state">
          <span class="material-symbols-outlined hero-icon">shopping_bag</span>
          <h3>Tu lista de deseados está vacía</h3>
          <p>
            Guardá prendas que querés comprar con su precio y enlace para probarlas en el Vestidor
            antes de comprar.
          </p>
          <button type="button" class="cta-btn" (click)="openCreateModal()">
            <span class="material-symbols-outlined">add</span>
            <span>Agregar primer deseado</span>
          </button>
        </div>
      } @else {
        <div class="wishlist-list">
          @for (item of filteredWishlist(); track item.id) {
            <article class="wish-card">
              <div class="wish-top">
                <div class="wish-thumb" (click)="openEditModal(item)">
                  @if (imgSrc(item.image_url)) {
                    <img [src]="imgSrc(item.image_url)" [alt]="item.name" loading="lazy" />
                  } @else {
                    <span class="material-symbols-outlined">{{ categoryIcon(item.category) }}</span>
                  }
                </div>

                <div class="wish-info">
                  <div class="wish-title-row">
                    <h3>{{ item.name }}</h3>
                    <div class="wish-icons">
                      <button type="button" class="mini-icon" (click)="openEditModal(item)" title="Editar">
                        <span class="material-symbols-outlined">edit</span>
                      </button>
                      <button
                        type="button"
                        class="mini-icon danger"
                        (click)="deleteItem(item)"
                        title="Eliminar"
                      >
                        <span class="material-symbols-outlined">delete</span>
                      </button>
                    </div>
                  </div>

                  <span class="wish-meta">
                    <span class="dot" [style.background]="item.color_hex"></span>
                    {{ categoryLabel(item.category) }}
                    @if (item.size) {
                      · Talle {{ item.size }}
                    }
                    · {{ item.color_name }}
                  </span>

                  <div class="wish-price-row">
                    <strong class="price">
                      {{ item.price > 0 ? (item.price | currency: 'ARS' : 'symbol-narrow' : '1.0-0') : 'Sin precio' }}
                    </strong>
                    @if (item.purchase_url) {
                      <a
                        class="store-link"
                        [href]="item.purchase_url"
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <span class="material-symbols-outlined">open_in_new</span>
                        <span>Ver tienda</span>
                      </a>
                    }
                  </div>
                </div>
              </div>

              <div class="wish-actions">
                <button type="button" class="btn-action" (click)="tryInStudio(item)">
                  <span class="material-symbols-outlined">style</span>
                  <span>Probar en Vestidor</span>
                </button>
                <button type="button" class="btn-action primary" (click)="markPurchased(item)">
                  <span class="material-symbols-outlined">shopping_cart_checkout</span>
                  <span>Comprado</span>
                </button>
              </div>
            </article>
          }
        </div>
      }
    </div>

    <button type="button" class="fab-add" (click)="openCreateModal()">
      <span class="material-symbols-outlined">add</span>
      <span>Nuevo deseado</span>
    </button>

    @if (modalOpen()) {
      <app-garment-form-modal
        [garment]="editingGarment()"
        [wishlistMode]="true"
        [defaultCategory]="selectedCategory() === 'all' ? 'top' : $any(selectedCategory())"
        (closed)="closeModal()"
        (saved)="closeModal()"
      />
    }

    @if (sizesModalOpen()) {
      <app-size-profile-modal (closed)="sizesModalOpen.set(false)" />
    }
  `,
  styles: `
    .wishlist-container {
      width: 100%;
      display: flex;
      flex-direction: column;
      gap: 12px;
    }

    .summary-card {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 14px 16px;
      border-radius: 18px;
      background: var(--md-sys-color-surface-container-low);
      border: 1px solid var(--md-sys-color-outline-variant);

      h2 {
        margin: 2px 0 0;
        font-size: 1.05rem;
        font-weight: 800;
      }
    }

    .summary-label {
      font-size: 0.72rem;
      color: var(--md-sys-color-on-surface-variant);
      font-weight: 600;
    }

    .summary-budget {
      text-align: right;
      display: flex;
      flex-direction: column;

      strong {
        font-size: 1.08rem;
        font-weight: 800;
        color: var(--md-sys-color-primary);
      }
    }

    .category-chips {
      display: flex;
      gap: 8px;
      overflow-x: auto;
      scrollbar-width: none;
      &::-webkit-scrollbar {
        display: none;
      }
    }

    .cat-chip {
      flex-shrink: 0;
      display: inline-flex;
      align-items: center;
      gap: 5px;
      padding: 6px 11px;
      border-radius: 10px;
      border: 1px solid var(--md-sys-color-outline-variant);
      background: var(--md-sys-color-surface-container-low);
      color: var(--md-sys-color-on-surface);
      font-size: 0.78rem;
      font-weight: 600;
      cursor: pointer;

      .material-symbols-outlined {
        font-size: 15px;
      }

      &.active {
        background: var(--md-sys-color-secondary-container);
        color: var(--md-sys-color-on-secondary-container);
        border-color: var(--md-sys-color-primary);
      }
    }

    .wishlist-list {
      display: flex;
      flex-direction: column;
      gap: 10px;
    }

    .wish-card {
      border-radius: 18px;
      padding: 12px;
      background: var(--md-sys-color-surface-container-low);
      border: 1px solid var(--md-sys-color-outline-variant);
      display: flex;
      flex-direction: column;
      gap: 10px;
    }

    .wish-top {
      display: grid;
      grid-template-columns: 76px 1fr;
      gap: 12px;
      align-items: center;
    }

    .wish-thumb {
      width: 76px;
      height: 84px;
      border-radius: 12px;
      overflow: hidden;
      background: var(--md-sys-color-surface-container-high);
      display: grid;
      place-items: center;
      cursor: pointer;

      img {
        width: 100%;
        height: 100%;
        object-fit: cover;
      }

      .material-symbols-outlined {
        font-size: 28px;
        color: var(--md-sys-color-on-surface-variant);
      }
    }

    .wish-info {
      min-width: 0;
      display: flex;
      flex-direction: column;
      gap: 5px;
    }

    .wish-title-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 6px;

      h3 {
        margin: 0;
        font-size: 0.92rem;
        font-weight: 800;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
    }

    .wish-icons {
      display: inline-flex;
      gap: 2px;
    }

    .mini-icon {
      border: 0;
      width: 26px;
      height: 26px;
      border-radius: 8px;
      background: transparent;
      color: var(--md-sys-color-on-surface-variant);
      display: grid;
      place-items: center;
      cursor: pointer;

      .material-symbols-outlined {
        font-size: 16px;
      }

      &.danger:hover {
        color: var(--md-sys-color-error);
      }
    }

    .wish-meta {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      font-size: 0.74rem;
      color: var(--md-sys-color-on-surface-variant);
    }

    .dot {
      width: 9px;
      height: 9px;
      border-radius: 50%;
      border: 1px solid rgba(148, 163, 184, 0.5);
    }

    .wish-price-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
    }

    .price {
      font-size: 0.92rem;
      color: var(--md-sys-color-primary);
    }

    .store-link {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      font-size: 0.74rem;
      font-weight: 700;
      color: var(--md-sys-color-secondary);
      text-decoration: none;

      .material-symbols-outlined {
        font-size: 15px;
      }
    }

    .wish-actions {
      display: grid;
      grid-template-columns: 1.2fr 1fr;
      gap: 8px;
    }

    .btn-action {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 5px;
      border: 1px solid var(--md-sys-color-outline-variant);
      border-radius: 12px;
      height: 38px;
      background: var(--md-sys-color-surface-container);
      color: var(--md-sys-color-on-surface);
      font-size: 0.78rem;
      font-weight: 700;
      cursor: pointer;

      .material-symbols-outlined {
        font-size: 16px;
      }

      &.primary {
        border-color: transparent;
        background: var(--md-sys-color-primary-container);
        color: var(--md-sys-color-on-primary-container);
      }
    }

    .empty-state {
      margin: 18px auto;
      padding: 28px 20px;
      border-radius: 22px;
      background: var(--md-sys-color-surface-container-low);
      border: 1px dashed var(--md-sys-color-outline-variant);
      text-align: center;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 10px;

      .hero-icon {
        font-size: 44px;
        color: var(--md-sys-color-primary);
      }
      h3 {
        margin: 0;
        font-size: 1rem;
      }
      p {
        margin: 0;
        font-size: 0.82rem;
        color: var(--md-sys-color-on-surface-variant);
      }
    }

    .cta-btn {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      border: 0;
      border-radius: 14px;
      padding: 10px 16px;
      background: var(--md-sys-color-primary);
      color: var(--md-sys-color-on-primary);
      font-size: 0.84rem;
      font-weight: 700;
      cursor: pointer;
    }

    .fab-add {
      position: fixed;
      right: max(16px, calc(50% - 196px));
      bottom: calc(100px + env(safe-area-inset-bottom, 0px));
      z-index: 40;
      display: inline-flex;
      align-items: center;
      gap: 12px;
      height: 56px;
      border: 0;
      border-radius: 16px;
      padding: 0 20px 0 16px;
      background: var(--md-sys-color-primary-container);
      color: var(--md-sys-color-on-primary-container);
      font-size: 0.875rem;
      font-weight: 600;
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.28);
      cursor: pointer;
    }
  `,
})
export class WishlistPanelComponent {
  protected readonly helper = inject(WardrobeHelper);
  private readonly router = inject(Router);

  protected readonly categories = WARDROBE_CATEGORIES;
  protected readonly selectedCategory = signal<GarmentCategory | 'all'>('all');
  protected readonly modalOpen = signal(false);
  protected readonly sizesModalOpen = signal(false);
  protected readonly editingGarment = signal<Garment | null>(null);

  protected readonly filteredWishlist = computed(() =>
    filterGarments(this.helper.wishlistGarments(), {
      category: this.selectedCategory(),
    })
  );

  protected imgSrc(url: string): string {
    return resolveGarmentImageUrl(url);
  }

  protected categoryIcon(cat: GarmentCategory): string {
    return WARDROBE_CATEGORY_MAP[cat]?.icon ?? 'checkroom';
  }

  protected categoryLabel(cat: GarmentCategory): string {
    return WARDROBE_CATEGORY_MAP[cat]?.label ?? cat;
  }

  protected openCreateModal(): void {
    this.editingGarment.set(null);
    this.modalOpen.set(true);
  }

  protected openEditModal(item: Garment): void {
    this.editingGarment.set(item);
    this.modalOpen.set(true);
  }

  protected closeModal(): void {
    this.modalOpen.set(false);
    this.editingGarment.set(null);
  }

  protected tryInStudio(item: Garment): void {
    this.helper.studioGarmentToAdd.set(item);
    void this.router.navigate(['/wardrobe/studio']);
  }

  protected async markPurchased(item: Garment): Promise<void> {
    await this.helper.markWishlistPurchased(item);
  }

  protected async deleteItem(item: Garment): Promise<void> {
    if (!confirm(`¿Eliminar "${item.name}" de tu lista de deseados?`)) return;
    await this.helper.deleteGarment(item);
  }
}
