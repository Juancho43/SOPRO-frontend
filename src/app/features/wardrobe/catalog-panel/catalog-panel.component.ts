import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { WardrobeCategoryChipsComponent } from '../category-chips/category-chips.component';
import { GarmentFormModalComponent } from '../garment-form-modal/garment-form-modal.component';
import { SizeProfileModalComponent } from '../size-profile-modal/size-profile-modal.component';
import { filterGarments, resolveGarmentImageUrl } from '../logic/wardrobe-engine';
import { WardrobeHelper } from '../logic/wardrobe-helper';
import {
  Garment,
  GarmentCategory,
  GarmentSeason,
  GarmentStatus,
  WARDROBE_CATEGORIES,
  WARDROBE_CATEGORY_MAP,
  WARDROBE_SEASON_LABELS,
  WARDROBE_SEASONS,
} from '../logic/wardrobe.model';

@Component({
  selector: 'app-catalog-panel',
  imports: [
    FormsModule,
    GarmentFormModalComponent,
    WardrobeCategoryChipsComponent,
    SizeProfileModalComponent,
  ],
  template: `
    <div class="catalog-container">
      <!-- Barra de búsqueda y botón Filtros -->
      <div class="search-row">
        <div class="search-box">
          <span class="material-symbols-outlined">search</span>
          <input
            type="search"
            [ngModel]="searchQuery()"
            (ngModelChange)="searchQuery.set($event)"
            placeholder="Buscar prendas por nombre o color..."
            aria-label="Buscar prendas"
          />
          @if (searchQuery()) {
            <button type="button" class="clear-btn" (click)="searchQuery.set('')" aria-label="Limpiar búsqueda">
              <span class="material-symbols-outlined">close</span>
            </button>
          }
        </div>

        <button
          type="button"
          class="filters-toggle"
          [class.active]="showFilters() || hasSecondaryFilters()"
          (click)="showFilters.set(!showFilters())"
        >
          <span class="material-symbols-outlined">tune</span>
          <span>Filtros</span>
          @if (hasSecondaryFilters()) {
            <span class="dot"></span>
          }
        </button>
      </div>

      <!-- Panel desplegable de filtros secundarios (temporada, disponibilidad, color) -->
      @if (showFilters()) {
        <div class="secondary-filters">
          <div class="filter-block">
            <span class="filter-label">Disponibilidad</span>
            <div class="mini-chips">
              <button type="button" [class.active]="selectedStatus() === 'all'" (click)="selectedStatus.set('all')">
                Todas
              </button>
              <button
                type="button"
                [class.active]="selectedStatus() === 'available'"
                (click)="selectedStatus.set('available')"
              >
                Disponibles ({{ helper.availableGarmentsCount() }})
              </button>
              <button
                type="button"
                [class.active]="selectedStatus() === 'laundry'"
                (click)="selectedStatus.set('laundry')"
              >
                En lavado ({{ helper.laundryGarmentsCount() }})
              </button>
            </div>
          </div>

          <div class="filter-block">
            <span class="filter-label">Temporada</span>
            <div class="mini-chips">
              <button type="button" [class.active]="selectedSeason() === 'all'" (click)="selectedSeason.set('all')">
                Todas
              </button>
              @for (s of seasons; track s.id) {
                <button type="button" [class.active]="selectedSeason() === s.id" (click)="selectedSeason.set(s.id)">
                  {{ s.label }}
                </button>
              }
            </div>
          </div>

          <div class="filter-block">
            <span class="filter-label">Talle compatible (HU 6.3)</span>
            <div class="mini-chips">
              <button
                type="button"
                [class.active]="onlyCompatibleSize()"
                (click)="onlyCompatibleSize.set(!onlyCompatibleSize())"
              >
                Solo mi talle
              </button>
              <button type="button" (click)="sizesModalOpen.set(true)">
                Configurar mis talles
              </button>
            </div>
          </div>

          @if (hasSecondaryFilters()) {
            <button type="button" class="reset-filters" (click)="resetSecondaryFilters()">
              Limpiar filtros
            </button>
          }
        </div>
      }

      <!-- Chips interactivos por categoría (arrastre + rueda de mouse) -->
      <app-wardrobe-category-chips
        [selected]="selectedCategory()"
        [counts]="helper.categoryCounts()"
        [totalCount]="helper.ownedGarments().length"
        allLabel="Todas"
        (selectedChange)="selectedCategory.set($event)"
      />

      <!-- Contador + acceso rápido a Mis Talles -->
      <div class="results-meta">
        <span>Mostrando {{ filteredGarments().length }} de {{ helper.ownedGarments().length }} prendas</span>
        <button type="button" class="sizes-link" (click)="sizesModalOpen.set(true)">
          <span class="material-symbols-outlined">straighten</span>
          <span>Mis talles</span>
        </button>
      </div>

      <!-- Grilla responsive -->
      @if (helper.loading() && helper.ownedGarments().length === 0) {
        <div class="empty-state">
          <span class="material-symbols-outlined spin">progress_activity</span>
          <p>Cargando tu ropero...</p>
        </div>
      } @else if (helper.ownedGarments().length === 0) {
        <div class="empty-state">
          <span class="material-symbols-outlined hero-icon">checkroom</span>
          <h3>Tu Ropero Virtual está vacío</h3>
          <p>
            Subí fotos de tus prendas (Arriba, Abajo, Accesorios y Calzados) para armar outfits y
            planificar tu semana.
          </p>
          <button type="button" class="cta-btn" (click)="openCreateModal()">
            <span class="material-symbols-outlined">add</span>
            <span>Agregar primera prenda</span>
          </button>
        </div>
      } @else if (filteredGarments().length === 0) {
        <div class="empty-state compact">
          <span class="material-symbols-outlined">filter_list_off</span>
          <p>No hay prendas que coincidan con los filtros actuales.</p>
          <button type="button" class="reset-filters" (click)="clearAllFilters()">Ver todas</button>
        </div>
      } @else {
        <div class="garments-grid">
          @for (item of filteredGarments(); track item.id) {
            <article class="garment-card" [class.in-laundry]="item.status === 'laundry'">
              <div class="media-wrap" (click)="openEditModal(item)">
                @if (imgSrc(item.image_url)) {
                  <img [src]="imgSrc(item.image_url)" [alt]="item.name" loading="lazy" />
                } @else {
                  <div class="placeholder-art" [style.--accent]="item.color_hex">
                    <span class="material-symbols-outlined">{{ categoryMeta(item.category).icon }}</span>
                  </div>
                }

                <button
                  type="button"
                  class="status-pill"
                  [class.laundry]="item.status === 'laundry'"
                  (click)="onToggleStatus($event, item)"
                  [title]="item.status === 'available' ? 'Marcar En lavado' : 'Marcar Disponible'"
                >
                  <span class="material-symbols-outlined">
                    {{ item.status === 'available' ? 'check_circle' : 'local_laundry_service' }}
                  </span>
                  <span>{{ item.status === 'available' ? 'Disponible' : 'En lavado' }}</span>
                </button>
              </div>

              <div class="card-body">
                <div class="card-title-row">
                  <h3 [title]="item.name">{{ item.name }}</h3>
                  <div class="card-actions">
                    <button
                      type="button"
                      class="mini-icon"
                      (click)="openEditModal(item)"
                      title="Editar prenda"
                    >
                      <span class="material-symbols-outlined">edit</span>
                    </button>
                    <button
                      type="button"
                      class="mini-icon danger"
                      (click)="onDeleteGarment(item)"
                      title="Eliminar prenda"
                    >
                      <span class="material-symbols-outlined">delete</span>
                    </button>
                  </div>
                </div>

                <div class="card-meta">
                  <span class="color-dot" [style.background]="item.color_hex"></span>
                  <span>
                    {{ categoryMeta(item.category).label }}
                    @if (item.size) {
                      · Talle {{ item.size }}
                    }
                    · {{ item.color_name }} · {{ seasonLabel(item.season) }}
                  </span>
                </div>
              </div>
            </article>
          }
        </div>
      }
    </div>

    <!-- FAB + Nueva prenda -->
    <button type="button" class="fab-add" (click)="openCreateModal()">
      <span class="material-symbols-outlined">add</span>
      <span>Nueva prenda</span>
    </button>

    @if (modalOpen()) {
      <app-garment-form-modal
        [garment]="editingGarment()"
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
    .catalog-container {
      width: 100%;
      display: flex;
      flex-direction: column;
      gap: 10px;
    }

    .search-row {
      display: flex;
      gap: 8px;
      align-items: center;
    }

    .search-box {
      flex: 1;
      display: flex;
      align-items: center;
      gap: 8px;
      height: 44px;
      padding: 0 14px;
      border-radius: 22px;
      background: var(--md-sys-color-surface-container);
      border: 1px solid var(--md-sys-color-outline-variant);

      .material-symbols-outlined {
        font-size: 20px;
        color: var(--md-sys-color-on-surface-variant);
      }

      input {
        flex: 1;
        min-width: 0;
        border: 0;
        background: transparent;
        color: var(--md-sys-color-on-surface);
        font-size: 0.88rem;
        outline: none;
      }

      .clear-btn {
        border: 0;
        background: transparent;
        color: var(--md-sys-color-on-surface-variant);
        cursor: pointer;
        display: grid;
        place-items: center;
        padding: 0;
      }
    }

    .filters-toggle {
      position: relative;
      display: inline-flex;
      align-items: center;
      gap: 6px;
      height: 44px;
      padding: 0 14px;
      border-radius: 22px;
      border: 1px solid var(--md-sys-color-outline-variant);
      background: var(--md-sys-color-surface-container);
      color: var(--md-sys-color-on-surface);
      font-size: 0.82rem;
      font-weight: 600;
      cursor: pointer;

      &.active {
        background: var(--md-sys-color-secondary-container);
        color: var(--md-sys-color-on-secondary-container);
        border-color: transparent;
      }

      .dot {
        width: 7px;
        height: 7px;
        border-radius: 50%;
        background: var(--md-sys-color-primary);
      }
    }

    .secondary-filters {
      display: flex;
      flex-direction: column;
      gap: 10px;
      padding: 12px 14px;
      border-radius: 16px;
      background: var(--md-sys-color-surface-container-low);
      border: 1px solid var(--md-sys-color-outline-variant);
    }

    .filter-block {
      display: flex;
      flex-direction: column;
      gap: 6px;
    }

    .filter-label {
      font-size: 0.72rem;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      color: var(--md-sys-color-on-surface-variant);
    }

    .mini-chips {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;

      button {
        border: 1px solid var(--md-sys-color-outline-variant);
        border-radius: 999px;
        padding: 5px 11px;
        background: var(--md-sys-color-surface-container);
        color: var(--md-sys-color-on-surface);
        font-size: 0.76rem;
        font-weight: 600;
        cursor: pointer;

        &.active {
          border-color: var(--md-sys-color-primary);
          background: var(--md-sys-color-primary-container);
          color: var(--md-sys-color-on-primary-container);
        }
      }
    }

    .reset-filters {
      align-self: flex-start;
      border: 0;
      border-radius: 10px;
      padding: 6px 12px;
      background: var(--md-sys-color-surface-container-high);
      color: var(--md-sys-color-primary);
      font-size: 0.78rem;
      font-weight: 700;
      cursor: pointer;
    }

    .category-chips {
      display: flex;
      gap: 8px;
      overflow-x: auto;
      padding-bottom: 2px;
      scrollbar-width: none;
      cursor: grab;
      user-select: none;

      &.dragging {
        cursor: grabbing;
      }

      &::-webkit-scrollbar {
        display: none;
      }
    }

    .cat-chip {
      flex-shrink: 0;
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 7px 12px;
      border-radius: 10px;
      border: 1px solid var(--md-sys-color-outline-variant);
      background: var(--md-sys-color-surface-container-low);
      color: var(--md-sys-color-on-surface);
      font-size: 0.8rem;
      font-weight: 600;
      cursor: pointer;
      transition: all 0.15s ease;

      .material-symbols-outlined {
        font-size: 16px;
      }

      &.active {
        background: var(--md-sys-color-secondary-container);
        color: var(--md-sys-color-on-secondary-container);
        border-color: var(--md-sys-color-primary);
      }
    }

    .results-meta {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      font-size: 0.76rem;
      color: var(--md-sys-color-on-surface-variant);
    }

    .sizes-link {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      border: 1px solid var(--md-sys-color-outline-variant);
      border-radius: 999px;
      padding: 4px 10px;
      background: var(--md-sys-color-surface-container-low);
      color: var(--md-sys-color-primary);
      font-size: 0.72rem;
      font-weight: 700;
      cursor: pointer;

      .material-symbols-outlined {
        font-size: 14px;
      }
    }

    .garments-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 10px;
    }

    .garment-card {
      border-radius: 18px;
      overflow: hidden;
      background: var(--md-sys-color-surface-container-low);
      border: 1px solid var(--md-sys-color-outline-variant);
      display: flex;
      flex-direction: column;
      transition: transform 0.16s ease, border-color 0.16s ease;

      &:hover {
        border-color: var(--md-sys-color-primary);
      }

      &.in-laundry {
        opacity: 0.82;

        .media-wrap img {
          filter: grayscale(0.45);
        }
      }
    }

    .media-wrap {
      position: relative;
      aspect-ratio: 4 / 5;
      background: var(--md-sys-color-surface-container);
      cursor: pointer;
      overflow: hidden;

      img {
        width: 100%;
        height: 100%;
        object-fit: cover;
        display: block;
      }
    }

    .placeholder-art {
      width: 100%;
      height: 100%;
      display: grid;
      place-items: center;
      background: radial-gradient(circle at 30% 20%, color-mix(in srgb, var(--accent, #64748b) 28%, transparent), transparent 72%),
        var(--md-sys-color-surface-container-high);

      .material-symbols-outlined {
        font-size: 52px;
        color: var(--md-sys-color-on-surface-variant);
        opacity: 0.75;
      }
    }

    .status-pill {
      position: absolute;
      top: 8px;
      left: 8px;
      display: inline-flex;
      align-items: center;
      gap: 4px;
      border: 0;
      border-radius: 999px;
      padding: 4px 9px;
      font-size: 0.68rem;
      font-weight: 700;
      cursor: pointer;
      backdrop-filter: blur(8px);
      background: rgba(15, 23, 42, 0.74);
      color: #e2e8f0;

      .material-symbols-outlined {
        font-size: 13px;
        color: #4ade80;
      }

      &.laundry {
        background: rgba(124, 45, 18, 0.88);
        color: #ffedd5;

        .material-symbols-outlined {
          color: #fdba74;
        }
      }
    }

    .card-body {
      padding: 10px 12px 12px;
      display: flex;
      flex-direction: column;
      gap: 5px;
    }

    .card-title-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 6px;

      h3 {
        margin: 0;
        font-size: 0.9rem;
        font-weight: 700;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
    }

    .card-actions {
      display: inline-flex;
      gap: 2px;
      flex-shrink: 0;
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

      &:hover {
        background: var(--md-sys-color-surface-container-high);
        color: var(--md-sys-color-on-surface);
      }

      &.danger:hover {
        color: var(--md-sys-color-error);
      }
    }

    .card-meta {
      display: flex;
      align-items: center;
      gap: 6px;
      font-size: 0.72rem;
      color: var(--md-sys-color-on-surface-variant);

      span:last-child {
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
    }

    .color-dot {
      width: 10px;
      height: 10px;
      border-radius: 50%;
      border: 1px solid rgba(148, 163, 184, 0.5);
      flex-shrink: 0;
    }

    .empty-state {
      margin: 24px auto;
      max-width: 440px;
      padding: 32px 24px;
      border-radius: 22px;
      background: var(--md-sys-color-surface-container-low);
      border: 1px dashed var(--md-sys-color-outline-variant);
      text-align: center;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 10px;

      .hero-icon {
        font-size: 48px;
        color: var(--md-sys-color-primary);
      }

      h3 {
        margin: 0;
        font-size: 1.05rem;
      }

      p {
        margin: 0;
        font-size: 0.84rem;
        color: var(--md-sys-color-on-surface-variant);
        line-height: 1.45;
      }

      &.compact {
        padding: 24px;
      }
    }

    .cta-btn {
      margin-top: 6px;
      display: inline-flex;
      align-items: center;
      gap: 6px;
      border: 0;
      border-radius: 14px;
      padding: 11px 18px;
      background: var(--md-sys-color-primary);
      color: var(--md-sys-color-on-primary);
      font-size: 0.86rem;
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
      letter-spacing: 0.01em;
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.28), 0 1px 3px rgba(0, 0, 0, 0.2);
      cursor: pointer;
      transition: transform 0.15s ease, box-shadow 0.15s ease;

      &:hover {
        transform: translateY(-2px);
        box-shadow: 0 6px 16px rgba(0, 0, 0, 0.34);
      }
    }

    .spin {
      animation: spin 1s linear infinite;
    }

    @keyframes spin {
      to {
        transform: rotate(360deg);
      }
    }
  `,
})
export class CatalogPanelComponent {
  protected readonly helper = inject(WardrobeHelper);

  protected readonly categories = WARDROBE_CATEGORIES;
  protected readonly seasons = WARDROBE_SEASONS;

  protected readonly searchQuery = signal('');
  protected readonly selectedCategory = signal<GarmentCategory | 'all'>('all');
  protected readonly selectedSeason = signal<GarmentSeason | 'all'>('all');
  protected readonly selectedStatus = signal<GarmentStatus | 'all'>('all');
  protected readonly onlyCompatibleSize = signal(false);
  protected readonly showFilters = signal(false);

  protected readonly modalOpen = signal(false);
  protected readonly sizesModalOpen = signal(false);
  protected readonly editingGarment = signal<Garment | null>(null);
  protected readonly isDraggingChips = signal(false);

  private chipsPointerDown = false;
  private chipsDragged = false;
  private chipsStartX = 0;
  private chipsStartScrollLeft = 0;

  protected readonly hasSecondaryFilters = computed(
    () =>
      this.selectedSeason() !== 'all' ||
      this.selectedStatus() !== 'all' ||
      this.onlyCompatibleSize()
  );

  protected readonly filteredGarments = computed(() =>
    filterGarments(this.helper.ownedGarments(), {
      query: this.searchQuery(),
      category: this.selectedCategory(),
      season: this.selectedSeason(),
      status: this.selectedStatus(),
      onlyCompatibleSize: this.onlyCompatibleSize(),
      sizeProfile: this.helper.sizeProfile(),
    })
  );

  protected categoryMeta(cat: GarmentCategory) {
    return WARDROBE_CATEGORY_MAP[cat];
  }

  protected seasonLabel(season: GarmentSeason): string {
    return WARDROBE_SEASON_LABELS[season] ?? season;
  }

  protected imgSrc(url: string): string {
    return resolveGarmentImageUrl(url);
  }

  protected openCreateModal(): void {
    this.editingGarment.set(null);
    this.modalOpen.set(true);
  }

  protected openEditModal(garment: Garment): void {
    this.editingGarment.set(garment);
    this.modalOpen.set(true);
  }

  protected closeModal(): void {
    this.modalOpen.set(false);
    this.editingGarment.set(null);
  }

  protected async onToggleStatus(event: Event, garment: Garment): Promise<void> {
    event.stopPropagation();
    await this.helper.toggleGarmentStatus(garment);
  }

  protected async onDeleteGarment(garment: Garment): Promise<void> {
    if (!confirm(`¿Eliminar "${garment.name}" de tu ropero?`)) return;
    await this.helper.deleteGarment(garment);
  }

  protected resetSecondaryFilters(): void {
    this.selectedSeason.set('all');
    this.selectedStatus.set('all');
    this.onlyCompatibleSize.set(false);
  }

  protected clearAllFilters(): void {
    this.searchQuery.set('');
    this.selectedCategory.set('all');
    this.resetSecondaryFilters();
  }

  protected selectCategory(category: GarmentCategory | 'all'): void {
    if (this.chipsDragged) {
      this.chipsDragged = false;
      return;
    }
    this.selectedCategory.set(category);
  }

  protected onChipsMouseDown(event: MouseEvent): void {
    if (event.button !== 0) return;
    const el = event.currentTarget as HTMLElement;
    this.chipsPointerDown = true;
    this.chipsDragged = false;
    this.chipsStartX = event.pageX - el.offsetLeft;
    this.chipsStartScrollLeft = el.scrollLeft;
    this.isDraggingChips.set(true);
  }

  protected onChipsMouseMove(event: MouseEvent): void {
    if (!this.chipsPointerDown) return;
    const el = event.currentTarget as HTMLElement;
    const x = event.pageX - el.offsetLeft;
    const walk = x - this.chipsStartX;
    if (Math.abs(walk) > 5) {
      this.chipsDragged = true;
      event.preventDefault();
    }
    el.scrollLeft = this.chipsStartScrollLeft - walk;
  }

  protected onChipsMouseUp(): void {
    this.chipsPointerDown = false;
    this.isDraggingChips.set(false);
  }

  protected onChipsWheel(event: WheelEvent): void {
    const el = event.currentTarget as HTMLElement;
    if (el.scrollWidth <= el.clientWidth) return;
    if (Math.abs(event.deltaY) > Math.abs(event.deltaX)) {
      event.preventDefault();
      el.scrollLeft += event.deltaY;
    }
  }
}
