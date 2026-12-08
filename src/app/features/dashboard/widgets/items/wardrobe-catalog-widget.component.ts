import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { filterGarments, resolveGarmentImageUrl } from '../../../wardrobe/logic/wardrobe-engine';
import { WardrobeHelper } from '../../../wardrobe/logic/wardrobe-helper';
import {
  GarmentCategory,
  WARDROBE_CATEGORIES,
  WARDROBE_CATEGORY_MAP,
} from '../../../wardrobe/logic/wardrobe.model';

@Component({
  selector: 'app-wardrobe-catalog-widget',
  imports: [RouterLink],
  template: `
    <div class="w-card">
      <div class="w-head">
        <div class="w-title-wrap">
          <span class="material-symbols-outlined w-icon">checkroom</span>
          <div>
            <h3>Catálogo del Ropero</h3>
            <span class="w-sub">HU 6.1 · Inventario de Prendas</span>
          </div>
        </div>
        <span class="pill">{{ helper.availableGarmentsCount() }}/{{ helper.garments().length }} disp.</span>
      </div>

      <div class="chips-row">
        <button
          type="button"
          class="chip"
          [class.active]="selectedCategory() === 'all'"
          (click)="selectedCategory.set('all')"
        >
          Todas
        </button>
        @for (cat of categories; track cat.id) {
          <button
            type="button"
            class="chip"
            [class.active]="selectedCategory() === cat.id"
            (click)="selectedCategory.set(cat.id)"
          >
            {{ cat.shortLabel }} ({{ helper.categoryCounts()[cat.id] }})
          </button>
        }
      </div>

      @if (previewGarments().length > 0) {
        <div class="mini-gallery">
          @for (item of previewGarments(); track item.id) {
            <a routerLink="/wardrobe/catalog" class="mini-tile" [class.laundry]="item.status === 'laundry'">
              @if (imgSrc(item.image_url)) {
                <img [src]="imgSrc(item.image_url)" [alt]="item.name" loading="lazy" />
              } @else {
                <div class="mini-ph">
                  <span class="material-symbols-outlined">{{ categoryIcon(item.category) }}</span>
                </div>
              }
              <span class="tile-label">{{ item.name }}</span>
            </a>
          }
        </div>
      } @else {
        <p class="empty-copy">Sin prendas en esta categoría todavía.</p>
      }

      <div class="flow-row">
        <span>
          @if (helper.laundryGarmentsCount() > 0) {
            {{ helper.laundryGarmentsCount() }} en lavado
          } @else {
            Todo tu ropero listo
          }
        </span>
        <a routerLink="/wardrobe/catalog" class="w-link">Abrir catálogo</a>
      </div>
    </div>
  `,
  styles: `
    .w-card {
      display: flex;
      flex-direction: column;
      gap: 10px;
      color: var(--md-sys-color-on-surface);
    }
    .w-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
    }
    .w-title-wrap {
      display: flex;
      align-items: center;
      gap: 10px;
      h3 {
        margin: 0;
        font-size: 0.96rem;
        font-weight: 700;
      }
    }
    .w-icon {
      color: var(--md-sys-color-primary);
      font-size: 22px;
    }
    .w-sub {
      font-size: 0.74rem;
      color: var(--md-sys-color-on-surface-variant);
    }
    .pill {
      font-size: 0.72rem;
      font-weight: 800;
      padding: 3px 10px;
      border-radius: 999px;
      background: var(--md-sys-color-secondary-container);
      color: var(--md-sys-color-on-secondary-container);
    }
    .chips-row {
      display: flex;
      gap: 6px;
      overflow-x: auto;
      scrollbar-width: none;
      &::-webkit-scrollbar {
        display: none;
      }
    }
    .chip {
      flex-shrink: 0;
      border: 1px solid var(--md-sys-color-outline-variant);
      border-radius: 999px;
      padding: 4px 9px;
      background: var(--md-sys-color-surface-container);
      color: var(--md-sys-color-on-surface);
      font-size: 0.7rem;
      font-weight: 600;
      cursor: pointer;
      &.active {
        border-color: var(--md-sys-color-primary);
        background: var(--md-sys-color-primary-container);
        color: var(--md-sys-color-on-primary-container);
      }
    }
    .mini-gallery {
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      gap: 8px;
    }
    .mini-tile {
      text-decoration: none;
      color: inherit;
      border-radius: 10px;
      overflow: hidden;
      background: var(--md-sys-color-surface-container);
      border: 1px solid var(--md-sys-color-outline-variant);
      display: flex;
      flex-direction: column;
      &.laundry {
        opacity: 0.6;
      }
      img,
      .mini-ph {
        width: 100%;
        aspect-ratio: 1;
        object-fit: cover;
      }
    }
    .mini-ph {
      display: grid;
      place-items: center;
      background: var(--md-sys-color-surface-container-high);
      .material-symbols-outlined {
        font-size: 20px;
        color: var(--md-sys-color-on-surface-variant);
      }
    }
    .tile-label {
      padding: 4px 5px;
      font-size: 0.66rem;
      font-weight: 600;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .empty-copy {
      margin: 0;
      font-size: 0.78rem;
      color: var(--md-sys-color-on-surface-variant);
      background: var(--md-sys-color-surface-container);
      padding: 10px;
      border-radius: 10px;
    }
    .flow-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      font-size: 0.74rem;
      color: var(--md-sys-color-on-surface-variant);
    }
    .w-link {
      font-weight: 700;
      color: var(--md-sys-color-primary);
      text-decoration: none;
    }
  `,
})
export class WardrobeCatalogWidgetComponent implements OnInit {
  protected readonly helper = inject(WardrobeHelper);
  protected readonly categories = WARDROBE_CATEGORIES;
  protected readonly selectedCategory = signal<GarmentCategory | 'all'>('all');

  protected readonly previewGarments = computed(() =>
    filterGarments(this.helper.garments(), {
      category: this.selectedCategory(),
    }).slice(0, 4)
  );

  ngOnInit(): void {
    void this.helper.ensureLoaded();
  }

  protected imgSrc(url: string): string {
    return resolveGarmentImageUrl(url);
  }

  protected categoryIcon(cat: GarmentCategory): string {
    return WARDROBE_CATEGORY_MAP[cat]?.icon ?? 'checkroom';
  }
}
