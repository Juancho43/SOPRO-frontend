import { CurrencyPipe } from '@angular/common';
import { Component, computed, effect, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import {
  filterOutfits,
  generateSmartCombination,
  outfitHasLaundryGarments,
  outfitHasWishlistGarments,
  outfitWishlistTotal,
  resolveGarmentImageUrl,
} from '../logic/wardrobe-engine';
import { WardrobeHelper } from '../logic/wardrobe-helper';
import {
  Garment,
  GarmentCategory,
  GarmentSeason,
  Outfit,
  UpsertOutfitDto,
  WARDROBE_CATEGORIES,
  WARDROBE_CATEGORY_MAP,
  WARDROBE_SEASON_LABELS,
  WARDROBE_SEASONS,
} from '../logic/wardrobe.model';

@Component({
  selector: 'app-studio-panel',
  imports: [CurrencyPipe, FormsModule],
  template: `
    <div class="studio-layout">
      <!-- COLUMNA IZQUIERDA: LIENZO DE OUTFIT -->
      <section class="canvas-card">
        <header class="canvas-header">
          <div>
            <h2>Lienzo de outfit</h2>
            <p>
              {{ selectedCount() }} prendas combinadas · Tocá una zona para elegir prendas
              @if (editingOutfitId()) {
                <span class="editing-badge">Editando</span>
              }
            </p>
          </div>
          <div class="canvas-actions">
            <button
              type="button"
              class="btn-combine"
              (click)="combineRandomly()"
              [disabled]="helper.availableGarmentsCount() === 0"
              title="Armar combinación automática con prendas disponibles"
            >
              <span class="material-symbols-outlined">auto_awesome</span>
              <span>Combinar</span>
            </button>
            <button
              type="button"
              class="btn-ghost"
              (click)="clearCanvas()"
              [disabled]="selectedCount() === 0 && !editingOutfitId()"
            >
              Limpiar
            </button>
          </div>
        </header>

        <!-- ZONA 1: ARRIBA (MULTI-CAPA) -->
        <div
          class="zone-box"
          [class.active-zone]="activeCategory() === 'top'"
          (click)="activeCategory.set('top')"
        >
          <div class="zone-head">
            <div class="zone-title">
              <span class="material-symbols-outlined">checkroom</span>
              <span>Arriba · Capas ({{ topLayers().length }})</span>
            </div>
            <span class="zone-hint">Podés apilar remera, camisa, buzo o campera</span>
          </div>

          @if (topLayers().length === 0) {
            <div class="empty-slot wide">
              <span class="material-symbols-outlined">add_circle</span>
              <span>Elegí una o varias prendas de Arriba</span>
            </div>
          } @else {
            <div class="layers-row">
              @for (item of topLayers(); track item.id; let idx = $index; let last = $last) {
                <div class="layer-card">
                  <span class="layer-badge">Capa {{ idx + 1 }}</span>
                  <button
                    type="button"
                    class="slot-remove"
                    (click)="removeLayer($event, item.id)"
                    title="Quitar capa"
                  >
                    <span class="material-symbols-outlined">close</span>
                  </button>
                  <div class="slot-img">
                    @if (imgSrc(item.image_url)) {
                      <img [src]="imgSrc(item.image_url)" [alt]="item.name" />
                    } @else {
                      <span class="material-symbols-outlined fallback">checkroom</span>
                    }
                  </div>
                  <div class="slot-footer">
                    <span class="slot-name" [title]="item.name">{{ item.name }}</span>
                    @if (topLayers().length > 1) {
                      <div class="order-btns">
                        <button
                          type="button"
                          [disabled]="idx === 0"
                          (click)="moveTopLayer($event, idx, -1)"
                          title="Mover antes"
                        >
                          <span class="material-symbols-outlined">arrow_back</span>
                        </button>
                        <button
                          type="button"
                          [disabled]="last"
                          (click)="moveTopLayer($event, idx, 1)"
                          title="Mover después"
                        >
                          <span class="material-symbols-outlined">arrow_forward</span>
                        </button>
                      </div>
                    }
                  </div>
                </div>
              }
            </div>
          }
        </div>

        <!-- ZONA 2: ABAJO + CALZADOS -->
        <div class="zone-pair">
          <!-- Abajo -->
          <div
            class="slot-card"
            [class.active-zone]="activeCategory() === 'bottom'"
            (click)="activeCategory.set('bottom')"
          >
            <div class="slot-head">
              <span class="material-symbols-outlined">styler</span>
              <span>Abajo</span>
              @if (selectedBottom(); as b) {
                <button type="button" class="slot-remove inline" (click)="clearSlot($event, 'bottom')">
                  <span class="material-symbols-outlined">close</span>
                </button>
              }
            </div>
            @if (selectedBottom(); as b) {
              <div class="slot-media">
                @if (imgSrc(b.image_url)) {
                  <img [src]="imgSrc(b.image_url)" [alt]="b.name" />
                } @else {
                  <span class="material-symbols-outlined fallback">styler</span>
                }
              </div>
              <span class="slot-caption">{{ b.name }}</span>
            } @else {
              <div class="empty-slot">
                <span class="material-symbols-outlined">add</span>
                <span>Elegir abajo</span>
              </div>
            }
          </div>

          <!-- Calzados -->
          <div
            class="slot-card"
            [class.active-zone]="activeCategory() === 'footwear'"
            (click)="activeCategory.set('footwear')"
          >
            <div class="slot-head">
              <span class="material-symbols-outlined">steps</span>
              <span>Calzados</span>
              @if (selectedFootwear(); as f) {
                <button type="button" class="slot-remove inline" (click)="clearSlot($event, 'footwear')">
                  <span class="material-symbols-outlined">close</span>
                </button>
              }
            </div>
            @if (selectedFootwear(); as f) {
              <div class="slot-media">
                @if (imgSrc(f.image_url)) {
                  <img [src]="imgSrc(f.image_url)" [alt]="f.name" />
                } @else {
                  <span class="material-symbols-outlined fallback">steps</span>
                }
              </div>
              <span class="slot-caption">{{ f.name }}</span>
            } @else {
              <div class="empty-slot">
                <span class="material-symbols-outlined">add</span>
                <span>Elegir calzado</span>
              </div>
            }
          </div>
        </div>

        <!-- ZONA 4: ACCESORIOS (OPCIONAL MULTI-ÍTEM) -->
        <div
          class="zone-box compact"
          [class.active-zone]="activeCategory() === 'accessories'"
          (click)="activeCategory.set('accessories')"
        >
          <div class="zone-head">
            <div class="zone-title">
              <span class="material-symbols-outlined">watch</span>
              <span>Accesorios opcionales ({{ selectedAccessories().length }})</span>
            </div>
            <span class="zone-hint">Reloj, gorra, lentes...</span>
          </div>

          @if (selectedAccessories().length > 0) {
            <div class="accessories-strip">
              @for (acc of selectedAccessories(); track acc.id) {
                <div class="acc-chip">
                  @if (imgSrc(acc.image_url)) {
                    <img [src]="imgSrc(acc.image_url)" [alt]="acc.name" />
                  } @else {
                    <span class="material-symbols-outlined">watch</span>
                  }
                  <span>{{ acc.name }}</span>
                  <button type="button" (click)="removeAccessory($event, acc.id)" title="Quitar">
                    <span class="material-symbols-outlined">close</span>
                  </button>
                </div>
              }
            </div>
          } @else {
            <span class="acc-empty">Tocá para agregar accesorios (opcional)</span>
          }
        </div>

        <!-- FORMULARIO DE GUARDADO DEL OUTFIT -->
        <form class="save-bar" (ngSubmit)="saveOutfit()">
          <div class="save-inputs">
            <input
              type="text"
              name="outfitName"
              [ngModel]="outfitName()"
              (ngModelChange)="outfitName.set($event)"
              placeholder="Nombre del outfit (ej. Formal Trabajo, Casual Fin de Semana)"
              required
            />
            <select
              name="outfitSeason"
              [ngModel]="outfitSeason()"
              (ngModelChange)="outfitSeason.set($event)"
              aria-label="Temporada del outfit"
            >
              @for (s of seasons; track s.id) {
                <option [value]="s.id">{{ s.label }}</option>
              }
            </select>
          </div>
          <div class="save-actions">
            @if (editingOutfitId()) {
              <button
                type="button"
                class="btn-secondary"
                (click)="saveOutfit(true)"
                [disabled]="helper.saving() || selectedCount() === 0 || !outfitName().trim()"
              >
                Guardar como nuevo
              </button>
            }
            <button
              type="submit"
              class="btn-primary"
              [disabled]="helper.saving() || selectedCount() === 0 || !outfitName().trim()"
            >
              <span class="material-symbols-outlined">bookmark_added</span>
              <span>{{ editingOutfitId() ? 'Actualizar outfit' : 'Guardar outfit' }}</span>
            </button>
          </div>
        </form>
      </section>

      <!-- COLUMNA DERECHA: SELECTOR DE PRENDAS + OUTFITS GUARDADOS -->
      <aside class="studio-side">
        <!-- SELECTOR DE PRENDAS POR CATEGORÍA -->
        <section class="picker-card">
          <div class="picker-tabs">
            @for (cat of categories; track cat.id) {
              <button
                type="button"
                class="picker-tab"
                [class.active]="activeCategory() === cat.id"
                (click)="activeCategory.set(cat.id)"
              >
                <span class="material-symbols-outlined">{{ cat.icon }}</span>
                <span>{{ cat.shortLabel }}</span>
              </button>
            }
          </div>

          <div class="picker-toolbar">
            <span class="picker-meta">
              {{ activeCategoryMeta().label }}
              @if (activeCategoryMeta().allowsMultiple) {
                · Múltiple
              }
            </span>
            <div class="picker-toggles">
              <label class="laundry-toggle">
                <input
                  type="checkbox"
                  [ngModel]="includeWishlistInPicker()"
                  (ngModelChange)="includeWishlistInPicker.set($event)"
                />
                <span>Deseados</span>
              </label>
              <label class="laundry-toggle">
                <input
                  type="checkbox"
                  [ngModel]="showLaundryInPicker()"
                  (ngModelChange)="showLaundryInPicker.set($event)"
                />
                <span>En lavado</span>
              </label>
            </div>
          </div>

          @if (pickerGarments().length === 0) {
            <div class="picker-empty">
              <span class="material-symbols-outlined">{{ activeCategoryMeta().icon }}</span>
              <p>No hay prendas disponibles en {{ activeCategoryMeta().label }}.</p>
              <button type="button" class="link-btn" (click)="goToCatalog()">Ir al Catálogo</button>
            </div>
          } @else {
            <div class="picker-grid">
              @for (item of pickerGarments(); track item.id) {
                <button
                  type="button"
                  class="picker-item"
                  [class.selected]="isGarmentSelected(item)"
                  [class.laundry]="item.status === 'laundry'"
                  (click)="toggleGarment(item)"
                >
                  <div class="picker-thumb">
                    @if (imgSrc(item.image_url)) {
                      <img [src]="imgSrc(item.image_url)" [alt]="item.name" />
                    } @else {
                      <span class="material-symbols-outlined fallback">
                        {{ activeCategoryMeta().icon }}
                      </span>
                    }

                    @if (isGarmentSelected(item)) {
                      <span class="check-badge">
                        @if (layerNumberFor(item); as layerNum) {
                          {{ layerNum }}
                        } @else {
                          <span class="material-symbols-outlined">check</span>
                        }
                      </span>
                    }

                    @if (item.status === 'laundry') {
                      <span class="laundry-tag">En lavado</span>
                    } @else if (item.status === 'wishlist') {
                      <span class="wishlist-tag">Deseado</span>
                    }
                  </div>
                  <div class="picker-info">
                    <span class="name">{{ item.name }}</span>
                    <span class="color">{{ item.color_name }}</span>
                  </div>
                </button>
              }
            </div>
          }
        </section>

        <!-- OUTFITS GUARDADOS (HU 6.4: Tarjetas / Lista + Buscador + Filtros por categoría) -->
        <section class="saved-card">
          <header class="saved-header">
            <h3>Outfits guardados ({{ filteredOutfits().length }})</h3>
            <div class="view-toggle" role="group" aria-label="Modo de visualización de outfits">
              <button
                type="button"
                [class.active]="outfitsViewMode() === 'cards'"
                (click)="outfitsViewMode.set('cards')"
                title="Vista tarjetas"
              >
                <span class="material-symbols-outlined">grid_view</span>
              </button>
              <button
                type="button"
                [class.active]="outfitsViewMode() === 'list'"
                (click)="outfitsViewMode.set('list')"
                title="Vista lista"
              >
                <span class="material-symbols-outlined">format_list_bulleted</span>
              </button>
            </div>
          </header>

          @if (helper.outfits().length > 0) {
            <div class="outfits-search">
              <span class="material-symbols-outlined">search</span>
              <input
                type="search"
                [ngModel]="outfitSearchQuery()"
                (ngModelChange)="outfitSearchQuery.set($event)"
                placeholder="Buscar outfits por nombre o prenda..."
                aria-label="Buscar outfits"
              />
            </div>

            <div class="outfits-cat-chips">
              <button
                type="button"
                [class.active]="outfitFilterCategory() === 'all'"
                (click)="outfitFilterCategory.set('all')"
              >
                Todos
              </button>
              @for (cat of categories; track cat.id) {
                <button
                  type="button"
                  [class.active]="outfitFilterCategory() === cat.id"
                  (click)="outfitFilterCategory.set(cat.id)"
                >
                  {{ cat.label }}
                </button>
              }
            </div>
          }

          @if (helper.outfits().length === 0) {
            <p class="saved-empty">
              Todavía no guardaste ningún outfit. Combiná tus prendas en el lienzo y dale un nombre.
            </p>
          } @else if (filteredOutfits().length === 0) {
            <p class="saved-empty">No hay outfits que coincidan con la búsqueda o filtro.</p>
          } @else if (outfitsViewMode() === 'list') {
            <div class="saved-list-mode">
              @for (outfit of filteredOutfits(); track outfit.id) {
                <article class="outfit-list-row clickable" (click)="openOutfitDetail(outfit)">
                  <div class="list-row-head">
                    <div class="saved-title-row">
                      <strong>{{ outfit.name }}</strong>
                      @if (hasWishlist(outfit)) {
                        <span class="wish-badge">
                          Deseado
                          @if (wishlistTotal(outfit) > 0) {
                            · {{ wishlistTotal(outfit) | currency: 'ARS' : 'symbol-narrow' : '1.0-0' }}
                          }
                        </span>
                      }
                      @if (hasLaundry(outfit)) {
                        <span class="warn-badge">En lavado</span>
                      }
                    </div>
                    <span class="saved-meta">{{ seasonLabel(outfit.season) }}</span>
                  </div>

                  <ul class="garments-bullet-list">
                    @for (it of outfit.items; track it.garment_id) {
                      @if (it.garment; as g) {
                        <li>
                          <span class="material-symbols-outlined">{{ categoryIcon(g.category) }}</span>
                          <span>{{ g.name }}</span>
                          @if (g.status === 'wishlist') {
                            <span class="inline-tag wish">Deseado</span>
                          } @else if (g.status === 'laundry') {
                            <span class="inline-tag laundry">Lavado</span>
                          }
                        </li>
                      }
                    }
                  </ul>

                  <div class="saved-actions">
                    <button
                      type="button"
                      class="btn-mini primary"
                      (click)="$event.stopPropagation(); loadOutfit(outfit)"
                    >
                      <span class="material-symbols-outlined">edit</span>
                      <span>Cargar</span>
                    </button>
                    <button
                      type="button"
                      class="btn-mini"
                      (click)="$event.stopPropagation(); planOutfit(outfit)"
                    >
                      <span class="material-symbols-outlined">event</span>
                      <span>Planificar</span>
                    </button>
                    <button
                      type="button"
                      class="btn-mini icon danger"
                      (click)="$event.stopPropagation(); deleteOutfit(outfit)"
                      title="Eliminar outfit"
                    >
                      <span class="material-symbols-outlined">delete</span>
                    </button>
                  </div>
                </article>
              }
            </div>
          } @else {
            <div class="saved-list">
              @for (outfit of filteredOutfits(); track outfit.id) {
                <article class="saved-outfit-row clickable" (click)="openOutfitDetail(outfit)">
                  <div class="collage-2x2">
                    @for (thumb of collageThumbs(outfit); track $index) {
                      @if (thumb) {
                        <img [src]="thumb" alt="" />
                      } @else {
                        <div class="collage-ph">
                          <span class="material-symbols-outlined">checkroom</span>
                        </div>
                      }
                    }
                  </div>

                  <div class="saved-info">
                    <div class="saved-title-row">
                      <strong>{{ outfit.name }}</strong>
                      @if (hasWishlist(outfit)) {
                        <span class="wish-badge">Deseado</span>
                      }
                      @if (hasLaundry(outfit)) {
                        <span class="warn-badge" title="Contiene prendas actualmente en lavado">
                          En lavado
                        </span>
                      }
                    </div>
                    <span class="saved-meta">
                      {{ seasonLabel(outfit.season) }} · {{ outfit.items.length }} prendas
                    </span>
                    <div class="saved-actions">
                      <button
                        type="button"
                        class="btn-mini primary"
                        (click)="$event.stopPropagation(); loadOutfit(outfit)"
                      >
                        <span class="material-symbols-outlined">edit</span>
                        <span>Cargar</span>
                      </button>
                      <button
                        type="button"
                        class="btn-mini"
                        (click)="$event.stopPropagation(); planOutfit(outfit)"
                      >
                        <span class="material-symbols-outlined">event</span>
                        <span>Planificar</span>
                      </button>
                      <button
                        type="button"
                        class="btn-mini icon danger"
                        (click)="$event.stopPropagation(); deleteOutfit(outfit)"
                        title="Eliminar outfit"
                      >
                        <span class="material-symbols-outlined">delete</span>
                      </button>
                    </div>
                  </div>
                </article>
              }
            </div>
          }
        </section>
      </aside>
    </div>

    <!-- Modal detalle de prendas del outfit -->
    @if (detailOutfit(); as outfit) {
      <div class="detail-backdrop" (click)="onDetailBackdropClick($event)">
        <div class="detail-sheet" role="dialog" aria-modal="true" [attr.aria-label]="outfit.name">
          <header class="detail-head">
            <div>
              <h3>{{ outfit.name }}</h3>
              <p>
                {{ seasonLabel(outfit.season) }} · {{ outfit.items.length }} prendas
                @if (wishlistTotal(outfit) > 0) {
                  · Deseados: {{ wishlistTotal(outfit) | currency: 'ARS' : 'symbol-narrow' : '1.0-0' }}
                }
              </p>
            </div>
            <button type="button" class="detail-close" (click)="closeOutfitDetail()" aria-label="Cerrar">
              <span class="material-symbols-outlined">close</span>
            </button>
          </header>

          <div class="detail-body">
            @if (outfit.items.length === 0) {
              <p class="saved-empty">Este outfit no tiene prendas asociadas.</p>
            } @else {
              <div class="detail-garments-list">
                @for (it of outfit.items; track it.garment_id) {
                  @if (it.garment; as g) {
                    <div class="detail-garment-item">
                      <div class="detail-thumb">
                        @if (imgSrc(g.image_url)) {
                          <img [src]="imgSrc(g.image_url)" [alt]="g.name" />
                        } @else {
                          <span class="material-symbols-outlined">{{ categoryIcon(g.category) }}</span>
                        }
                      </div>

                      <div class="detail-garment-info">
                        <div class="detail-name-row">
                          <strong>{{ g.name }}</strong>
                          @if (g.status === 'wishlist') {
                            <span class="inline-tag wish">Deseado</span>
                          } @else if (g.status === 'laundry') {
                            <span class="inline-tag laundry">En lavado</span>
                          }
                        </div>
                        <span class="detail-meta">
                          <span class="detail-dot" [style.background]="g.color_hex"></span>
                          {{ categoryLabel(g.category) }} · {{ g.color_name }}
                        </span>
                        @if (g.status === 'wishlist' && (g.price > 0 || g.purchase_url)) {
                          <div class="detail-wish-row">
                            @if (g.price > 0) {
                              <span class="detail-price">
                                {{ g.price | currency: 'ARS' : 'symbol-narrow' : '1.0-0' }}
                              </span>
                            }
                            @if (g.purchase_url) {
                              <a
                                [href]="g.purchase_url"
                                target="_blank"
                                rel="noopener noreferrer"
                                class="detail-store-link"
                              >
                                Ver tienda
                                <span class="material-symbols-outlined">open_in_new</span>
                              </a>
                            }
                          </div>
                        }
                      </div>
                    </div>
                  }
                }
              </div>
            }
          </div>

          <footer class="detail-footer">
            <button
              type="button"
              class="btn-secondary"
              (click)="loadOutfit(outfit); closeOutfitDetail()"
            >
              <span class="material-symbols-outlined">edit</span>
              <span>Cargar</span>
            </button>
            <button
              type="button"
              class="btn-primary"
              (click)="planOutfit(outfit); closeOutfitDetail()"
            >
              <span class="material-symbols-outlined">event</span>
              <span>Planificar</span>
            </button>
          </footer>
        </div>
      </div>
    }
  `,
  styles: `
    .studio-layout {
      width: 100%;
      display: flex;
      flex-direction: column;
      gap: 12px;
    }

    .canvas-card,
    .picker-card,
    .saved-card {
      border-radius: 18px;
      padding: 14px;
      background: var(--md-sys-color-surface-container-low);
      border: 1px solid var(--md-sys-color-outline-variant);
      display: flex;
      flex-direction: column;
      gap: 12px;
      box-sizing: border-box;
      width: 100%;
    }

    .studio-side {
      display: flex;
      flex-direction: column;
      gap: 12px;
      width: 100%;
    }

    .canvas-header {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: 12px;
      flex-wrap: wrap;

      h2 {
        margin: 0;
        font-size: 1.08rem;
        font-weight: 800;
      }

      p {
        margin: 3px 0 0;
        font-size: 0.76rem;
        color: var(--md-sys-color-on-surface-variant);
        display: flex;
        align-items: center;
        gap: 6px;
        flex-wrap: wrap;
      }
    }

    .editing-badge {
      padding: 2px 8px;
      border-radius: 999px;
      background: var(--md-sys-color-tertiary-container);
      color: var(--md-sys-color-on-tertiary-container);
      font-size: 0.68rem;
      font-weight: 700;
    }

    .canvas-actions {
      display: flex;
      gap: 8px;
      align-items: center;
    }

    .btn-combine {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      border: 0;
      border-radius: 12px;
      padding: 8px 14px;
      background: var(--md-sys-color-secondary-container);
      color: var(--md-sys-color-on-secondary-container);
      font-size: 0.8rem;
      font-weight: 700;
      cursor: pointer;

      .material-symbols-outlined {
        font-size: 17px;
      }

      &:disabled {
        opacity: 0.5;
        cursor: not-allowed;
      }
    }

    .btn-ghost {
      border: 1px solid var(--md-sys-color-outline-variant);
      border-radius: 12px;
      padding: 8px 12px;
      background: transparent;
      color: var(--md-sys-color-on-surface-variant);
      font-size: 0.8rem;
      font-weight: 600;
      cursor: pointer;

      &:disabled {
        opacity: 0.45;
        cursor: not-allowed;
      }
    }

    .zone-box,
    .slot-card {
      border-radius: 16px;
      padding: 12px;
      background: var(--md-sys-color-surface-container);
      border: 1.5px solid var(--md-sys-color-outline-variant);
      cursor: pointer;
      transition: border-color 0.15s ease;

      &.active-zone {
        border-color: var(--md-sys-color-primary);
      }
    }

    .zone-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      margin-bottom: 10px;
      flex-wrap: wrap;
    }

    .zone-title {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      font-size: 0.82rem;
      font-weight: 700;

      .material-symbols-outlined {
        font-size: 18px;
        color: var(--md-sys-color-primary);
      }
    }

    .zone-hint {
      font-size: 0.7rem;
      color: var(--md-sys-color-on-surface-variant);
    }

    .layers-row {
      display: flex;
      gap: 10px;
      overflow-x: auto;
      padding-bottom: 4px;
    }

    .layer-card {
      position: relative;
      flex: 0 0 132px;
      border-radius: 14px;
      overflow: hidden;
      background: var(--md-sys-color-surface-container-low);
      border: 1px solid var(--md-sys-color-outline-variant);
      display: flex;
      flex-direction: column;
    }

    .layer-badge {
      position: absolute;
      top: 6px;
      left: 6px;
      z-index: 2;
      padding: 2px 7px;
      border-radius: 999px;
      background: var(--md-sys-color-primary);
      color: var(--md-sys-color-on-primary);
      font-size: 0.65rem;
      font-weight: 800;
    }

    .slot-remove {
      position: absolute;
      top: 6px;
      right: 6px;
      z-index: 2;
      border: 0;
      width: 24px;
      height: 24px;
      border-radius: 50%;
      background: rgba(15, 23, 42, 0.72);
      color: #fff;
      display: grid;
      place-items: center;
      cursor: pointer;

      .material-symbols-outlined {
        font-size: 14px;
      }

      &.inline {
        position: static;
        margin-left: auto;
        background: var(--md-sys-color-surface-container-highest);
        color: var(--md-sys-color-on-surface);
      }
    }

    .slot-img {
      height: 124px;
      background: var(--md-sys-color-surface-container-high);
      display: grid;
      place-items: center;
      overflow: hidden;

      img {
        width: 100%;
        height: 100%;
        object-fit: cover;
      }
    }

    .slot-footer {
      padding: 6px 8px;
      display: flex;
      flex-direction: column;
      gap: 4px;
    }

    .slot-name {
      font-size: 0.74rem;
      font-weight: 700;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .order-btns {
      display: flex;
      gap: 4px;

      button {
        flex: 1;
        border: 1px solid var(--md-sys-color-outline-variant);
        border-radius: 6px;
        background: var(--md-sys-color-surface-container);
        color: var(--md-sys-color-on-surface);
        height: 22px;
        display: grid;
        place-items: center;
        cursor: pointer;

        .material-symbols-outlined {
          font-size: 13px;
        }

        &:disabled {
          opacity: 0.35;
          cursor: not-allowed;
        }
      }
    }

    .zone-pair {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 10px;
    }

    .slot-card {
      display: flex;
      flex-direction: column;
      gap: 8px;
    }

    .slot-head {
      display: flex;
      align-items: center;
      gap: 6px;
      font-size: 0.76rem;
      font-weight: 700;
      color: var(--md-sys-color-on-surface-variant);

      .material-symbols-outlined {
        font-size: 16px;
        color: var(--md-sys-color-primary);
      }
    }

    .slot-media {
      aspect-ratio: 4 / 3;
      border-radius: 12px;
      overflow: hidden;
      background: var(--md-sys-color-surface-container-high);
      display: grid;
      place-items: center;

      img {
        width: 100%;
        height: 100%;
        object-fit: cover;
      }
    }

    .fallback {
      font-size: 36px;
      color: var(--md-sys-color-on-surface-variant);
      opacity: 0.65;
    }

    .slot-caption {
      font-size: 0.78rem;
      font-weight: 700;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .empty-slot {
      min-height: 92px;
      border-radius: 12px;
      border: 1px dashed var(--md-sys-color-outline-variant);
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 4px;
      color: var(--md-sys-color-on-surface-variant);
      font-size: 0.75rem;

      &.wide {
        min-height: 76px;
        flex-direction: row;
        gap: 8px;
      }
    }

    .accessories-strip {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
    }

    .acc-chip {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 4px 8px 4px 4px;
      border-radius: 999px;
      background: var(--md-sys-color-surface-container-high);
      border: 1px solid var(--md-sys-color-outline-variant);
      font-size: 0.76rem;
      font-weight: 600;

      img {
        width: 24px;
        height: 24px;
        border-radius: 50%;
        object-fit: cover;
      }

      button {
        border: 0;
        background: transparent;
        color: var(--md-sys-color-on-surface-variant);
        display: grid;
        place-items: center;
        cursor: pointer;
        padding: 0;

        .material-symbols-outlined {
          font-size: 15px;
        }
      }
    }

    .acc-empty {
      font-size: 0.75rem;
      color: var(--md-sys-color-on-surface-variant);
    }

    .save-bar {
      display: flex;
      flex-direction: column;
      gap: 10px;
      padding-top: 8px;
      border-top: 1px solid var(--md-sys-color-outline-variant);
    }

    .save-inputs {
      display: flex;
      flex-direction: column;
      gap: 8px;

      input,
      select {
        width: 100%;
        box-sizing: border-box;
        border-radius: 12px;
        border: 1px solid var(--md-sys-color-outline-variant);
        background: var(--md-sys-color-surface-container);
        color: var(--md-sys-color-on-surface);
        padding: 10px 12px;
        font-size: 0.84rem;
        outline: none;

        &:focus {
          border-color: var(--md-sys-color-primary);
        }
      }
    }

    .save-actions {
      display: flex;
      justify-content: flex-end;
      gap: 8px;
      flex-wrap: wrap;
    }

    .btn-primary,
    .btn-secondary {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      border: 0;
      border-radius: 12px;
      padding: 10px 16px;
      font-size: 0.82rem;
      font-weight: 700;
      cursor: pointer;

      .material-symbols-outlined {
        font-size: 17px;
      }

      &:disabled {
        opacity: 0.5;
        cursor: not-allowed;
      }
    }

    .btn-primary {
      background: var(--md-sys-color-primary);
      color: var(--md-sys-color-on-primary);
    }

    .btn-secondary {
      background: var(--md-sys-color-surface-container-high);
      color: var(--md-sys-color-on-surface);
    }

    /* PICKER */
    .picker-tabs {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 6px;
    }

    .picker-tab {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 3px;
      padding: 8px 4px;
      border-radius: 12px;
      border: 1px solid var(--md-sys-color-outline-variant);
      background: var(--md-sys-color-surface-container);
      color: var(--md-sys-color-on-surface-variant);
      font-size: 0.72rem;
      font-weight: 700;
      cursor: pointer;

      .material-symbols-outlined {
        font-size: 18px;
      }

      &.active {
        border-color: var(--md-sys-color-primary);
        background: var(--md-sys-color-secondary-container);
        color: var(--md-sys-color-on-secondary-container);
      }
    }

    .picker-toolbar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      font-size: 0.74rem;
      color: var(--md-sys-color-on-surface-variant);
    }

    .picker-toggles {
      display: inline-flex;
      align-items: center;
      gap: 10px;
    }

    .laundry-toggle {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      cursor: pointer;
    }

    .picker-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 10px;
      max-height: 360px;
      overflow-y: auto;
      padding-right: 2px;
    }

    .picker-item {
      text-align: left;
      padding: 0;
      border-radius: 14px;
      overflow: hidden;
      border: 1.5px solid var(--md-sys-color-outline-variant);
      background: var(--md-sys-color-surface-container);
      color: var(--md-sys-color-on-surface);
      cursor: pointer;
      display: flex;
      flex-direction: column;

      &.selected {
        border-color: var(--md-sys-color-primary);
        box-shadow: 0 0 0 1px var(--md-sys-color-primary);
      }

      &.laundry {
        opacity: 0.65;
      }
    }

    .picker-thumb {
      position: relative;
      aspect-ratio: 4 / 3;
      background: var(--md-sys-color-surface-container-high);
      display: grid;
      place-items: center;
      overflow: hidden;

      img {
        width: 100%;
        height: 100%;
        object-fit: cover;
      }
    }

    .check-badge {
      position: absolute;
      top: 6px;
      right: 6px;
      width: 24px;
      height: 24px;
      border-radius: 50%;
      background: var(--md-sys-color-primary);
      color: var(--md-sys-color-on-primary);
      font-size: 0.72rem;
      font-weight: 800;
      display: grid;
      place-items: center;

      .material-symbols-outlined {
        font-size: 15px;
      }
    }

    .laundry-tag,
    .wishlist-tag {
      position: absolute;
      bottom: 6px;
      left: 6px;
      padding: 2px 7px;
      border-radius: 999px;
      background: rgba(124, 45, 18, 0.9);
      color: #ffedd5;
      font-size: 0.64rem;
      font-weight: 700;
    }

    .wishlist-tag {
      background: var(--md-sys-color-secondary-container);
      color: var(--md-sys-color-on-secondary-container);
    }

    .picker-info {
      padding: 7px 9px;
      display: flex;
      flex-direction: column;
      gap: 2px;

      .name {
        font-size: 0.76rem;
        font-weight: 700;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .color {
        font-size: 0.68rem;
        color: var(--md-sys-color-on-surface-variant);
      }
    }

    .picker-empty {
      padding: 22px 12px;
      text-align: center;
      color: var(--md-sys-color-on-surface-variant);
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 6px;

      p {
        margin: 0;
        font-size: 0.78rem;
      }
    }

    .link-btn {
      border: 0;
      background: transparent;
      color: var(--md-sys-color-primary);
      font-size: 0.8rem;
      font-weight: 700;
      cursor: pointer;
    }

    /* SAVED OUTFITS */
    .saved-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;

      h3 {
        margin: 0;
        font-size: 0.96rem;
        font-weight: 800;
      }
    }

    .view-toggle {
      display: inline-flex;
      gap: 4px;
      padding: 3px;
      border-radius: 10px;
      background: var(--md-sys-color-surface-container);
      border: 1px solid var(--md-sys-color-outline-variant);

      button {
        border: 0;
        width: 30px;
        height: 28px;
        border-radius: 7px;
        background: transparent;
        color: var(--md-sys-color-on-surface-variant);
        display: grid;
        place-items: center;
        cursor: pointer;

        .material-symbols-outlined {
          font-size: 17px;
        }

        &.active {
          background: var(--md-sys-color-secondary-container);
          color: var(--md-sys-color-on-secondary-container);
        }
      }
    }

    .outfits-search {
      display: flex;
      align-items: center;
      gap: 6px;
      height: 38px;
      padding: 0 12px;
      border-radius: 19px;
      background: var(--md-sys-color-surface-container);
      border: 1px solid var(--md-sys-color-outline-variant);

      .material-symbols-outlined {
        font-size: 18px;
        color: var(--md-sys-color-on-surface-variant);
      }

      input {
        flex: 1;
        min-width: 0;
        border: 0;
        background: transparent;
        color: var(--md-sys-color-on-surface);
        font-size: 0.82rem;
        outline: none;
      }
    }

    .outfits-cat-chips {
      display: flex;
      gap: 6px;
      overflow-x: auto;
      scrollbar-width: none;
      &::-webkit-scrollbar {
        display: none;
      }

      button {
        flex-shrink: 0;
        border: 1px solid var(--md-sys-color-outline-variant);
        border-radius: 999px;
        padding: 4px 10px;
        background: var(--md-sys-color-surface-container);
        color: var(--md-sys-color-on-surface);
        font-size: 0.72rem;
        font-weight: 600;
        cursor: pointer;

        &.active {
          border-color: var(--md-sys-color-primary);
          background: var(--md-sys-color-primary-container);
          color: var(--md-sys-color-on-primary-container);
        }
      }
    }

    .saved-list-mode {
      display: flex;
      flex-direction: column;
      gap: 10px;
    }

    .outfit-list-row {
      padding: 12px;
      border-radius: 14px;
      background: var(--md-sys-color-surface-container);
      border: 1px solid var(--md-sys-color-outline-variant);
      display: flex;
      flex-direction: column;
      gap: 8px;
    }

    .list-row-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
    }

    .garments-bullet-list {
      margin: 0;
      padding: 0;
      list-style: none;
      display: flex;
      flex-direction: column;
      gap: 5px;

      li {
        display: flex;
        align-items: center;
        gap: 6px;
        font-size: 0.78rem;
        color: var(--md-sys-color-on-surface);

        .material-symbols-outlined {
          font-size: 15px;
          color: var(--md-sys-color-primary);
        }
      }
    }

    .inline-tag {
      padding: 1px 6px;
      border-radius: 999px;
      font-size: 0.64rem;
      font-weight: 700;

      &.wish {
        background: var(--md-sys-color-secondary-container);
        color: var(--md-sys-color-on-secondary-container);
      }

      &.laundry {
        background: var(--md-sys-color-tertiary-container);
        color: var(--md-sys-color-on-tertiary-container);
      }
    }

    .wish-badge {
      flex-shrink: 0;
      padding: 1px 7px;
      border-radius: 999px;
      font-size: 0.65rem;
      font-weight: 700;
      background: var(--md-sys-color-secondary-container);
      color: var(--md-sys-color-on-secondary-container);
    }

    .saved-empty {
      margin: 0;
      font-size: 0.8rem;
      color: var(--md-sys-color-on-surface-variant);
    }

    .saved-list {
      display: flex;
      flex-direction: column;
      gap: 10px;
    }

    .saved-outfit-row {
      display: grid;
      grid-template-columns: 68px 1fr;
      gap: 12px;
      padding: 10px;
      border-radius: 14px;
      background: var(--md-sys-color-surface-container);
      border: 1px solid var(--md-sys-color-outline-variant);
      align-items: center;
    }

    .collage-2x2 {
      width: 68px;
      height: 68px;
      border-radius: 10px;
      overflow: hidden;
      display: grid;
      grid-template-columns: 1fr 1fr;
      grid-template-rows: 1fr 1fr;
      gap: 2px;
      background: var(--md-sys-color-surface-container-highest);

      img {
        width: 100%;
        height: 100%;
        object-fit: cover;
      }
    }

    .collage-ph {
      display: grid;
      place-items: center;
      background: var(--md-sys-color-surface-container-high);

      .material-symbols-outlined {
        font-size: 14px;
        color: var(--md-sys-color-on-surface-variant);
      }
    }

    .saved-info {
      min-width: 0;
      display: flex;
      flex-direction: column;
      gap: 4px;
    }

    .saved-title-row {
      display: flex;
      align-items: center;
      gap: 6px;

      strong {
        font-size: 0.88rem;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
    }

    .warn-badge {
      flex-shrink: 0;
      padding: 1px 7px;
      border-radius: 999px;
      font-size: 0.65rem;
      font-weight: 700;
      background: var(--md-sys-color-tertiary-container);
      color: var(--md-sys-color-on-tertiary-container);
    }

    .saved-meta {
      font-size: 0.72rem;
      color: var(--md-sys-color-on-surface-variant);
    }

    .saved-actions {
      display: flex;
      gap: 6px;
      margin-top: 2px;
      flex-wrap: wrap;
    }

    .btn-mini {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      border: 1px solid var(--md-sys-color-outline-variant);
      border-radius: 8px;
      padding: 4px 9px;
      background: var(--md-sys-color-surface-container-high);
      color: var(--md-sys-color-on-surface);
      font-size: 0.72rem;
      font-weight: 700;
      cursor: pointer;

      .material-symbols-outlined {
        font-size: 14px;
      }

      &.primary {
        border-color: transparent;
        background: var(--md-sys-color-secondary-container);
        color: var(--md-sys-color-on-secondary-container);
      }

      &.icon {
        padding: 4px 6px;
      }

      &.danger:hover {
        color: var(--md-sys-color-error);
      }
    }
    .clickable {
      cursor: pointer;
      transition: border-color 0.15s ease;

      &:hover {
        border-color: var(--md-sys-color-primary);
      }
    }

    /* MODAL DETALLE DE OUTFIT */
    .detail-backdrop {
      position: fixed;
      inset: 0;
      z-index: 1000;
      background: rgba(0, 0, 0, 0.58);
      display: flex;
      align-items: flex-end;
      justify-content: center;
    }

    .detail-sheet {
      width: 100%;
      max-width: 420px;
      max-height: 86vh;
      border-radius: 28px 28px 0 0;
      background: var(--md-sys-color-surface-container-low);
      border: 1px solid var(--md-sys-color-outline-variant);
      border-bottom: 0;
      display: flex;
      flex-direction: column;
      overflow: hidden;
    }

    .detail-head {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: 10px;
      padding: 18px 18px 12px;
      border-bottom: 1px solid var(--md-sys-color-outline-variant);

      h3 {
        margin: 0;
        font-size: 1.05rem;
        font-weight: 800;
      }

      p {
        margin: 3px 0 0;
        font-size: 0.76rem;
        color: var(--md-sys-color-on-surface-variant);
      }
    }

    .detail-close {
      border: 0;
      width: 34px;
      height: 34px;
      border-radius: 50%;
      background: var(--md-sys-color-surface-container-high);
      color: var(--md-sys-color-on-surface);
      display: grid;
      place-items: center;
      cursor: pointer;
    }

    .detail-body {
      overflow-y: auto;
      padding: 14px 18px;
    }

    .detail-garments-list {
      display: flex;
      flex-direction: column;
      gap: 10px;
    }

    .detail-garment-item {
      display: grid;
      grid-template-columns: 56px 1fr;
      gap: 12px;
      align-items: center;
      padding: 8px;
      border-radius: 14px;
      background: var(--md-sys-color-surface-container);
      border: 1px solid var(--md-sys-color-outline-variant);
    }

    .detail-thumb {
      width: 56px;
      height: 56px;
      border-radius: 10px;
      overflow: hidden;
      background: var(--md-sys-color-surface-container-high);
      display: grid;
      place-items: center;

      img {
        width: 100%;
        height: 100%;
        object-fit: cover;
      }

      .material-symbols-outlined {
        font-size: 22px;
        color: var(--md-sys-color-on-surface-variant);
      }
    }

    .detail-garment-info {
      min-width: 0;
      display: flex;
      flex-direction: column;
      gap: 4px;
    }

    .detail-name-row {
      display: flex;
      align-items: center;
      gap: 6px;

      strong {
        font-size: 0.88rem;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
    }

    .detail-meta {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      font-size: 0.74rem;
      color: var(--md-sys-color-on-surface-variant);
    }

    .detail-dot {
      width: 9px;
      height: 9px;
      border-radius: 50%;
      border: 1px solid rgba(148, 163, 184, 0.5);
    }

    .detail-wish-row {
      display: flex;
      align-items: center;
      gap: 10px;
      font-size: 0.74rem;
    }

    .detail-price {
      font-weight: 800;
      color: var(--md-sys-color-primary);
    }

    .detail-store-link {
      display: inline-flex;
      align-items: center;
      gap: 3px;
      color: var(--md-sys-color-secondary);
      font-weight: 700;
      text-decoration: none;

      .material-symbols-outlined {
        font-size: 14px;
      }
    }

    .detail-footer {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 10px;
      padding: 12px 18px 18px;
      border-top: 1px solid var(--md-sys-color-outline-variant);

      button {
        justify-content: center;
        height: 42px;
      }
    }
  `,
})
export class StudioPanelComponent {
  protected readonly helper = inject(WardrobeHelper);
  private readonly router = inject(Router);

  protected readonly categories = WARDROBE_CATEGORIES;
  protected readonly seasons = WARDROBE_SEASONS;

  protected readonly activeCategory = signal<GarmentCategory>('top');
  protected readonly showLaundryInPicker = signal(false);
  protected readonly includeWishlistInPicker = signal(true);

  // HU 6.4: Vista de outfits guardados (Tarjetas / Lista) + Buscador y filtro + Modal detalle
  protected readonly outfitsViewMode = signal<'cards' | 'list'>('cards');
  protected readonly outfitSearchQuery = signal('');
  protected readonly outfitFilterCategory = signal<GarmentCategory | 'all'>('all');
  protected readonly detailOutfit = signal<Outfit | null>(null);

  protected readonly filteredOutfits = computed(() =>
    filterOutfits(this.helper.outfits(), {
      query: this.outfitSearchQuery(),
      category: this.outfitFilterCategory(),
    })
  );

  // Estado del lienzo
  protected readonly topLayers = signal<Garment[]>([]);
  protected readonly selectedBottom = signal<Garment | null>(null);
  protected readonly selectedFootwear = signal<Garment | null>(null);
  protected readonly selectedAccessories = signal<Garment[]>([]);

  protected readonly editingOutfitId = signal<string | null>(null);
  protected readonly outfitName = signal('');
  protected readonly outfitSeason = signal<GarmentSeason>('all_year');

  protected readonly activeCategoryMeta = computed(
    () => WARDROBE_CATEGORY_MAP[this.activeCategory()]
  );

  protected readonly allSelectedGarments = computed<Garment[]>(() => {
    const list: Garment[] = [...this.topLayers()];
    if (this.selectedBottom()) list.push(this.selectedBottom()!);
    if (this.selectedFootwear()) list.push(this.selectedFootwear()!);
    list.push(...this.selectedAccessories());
    return list;
  });

  protected readonly selectedCount = computed(() => this.allSelectedGarments().length);

  protected readonly pickerGarments = computed(() => {
    const cat = this.activeCategory();
    const includeLaundry = this.showLaundryInPicker();
    const includeWishlist = this.includeWishlistInPicker();
    return this.helper.garments().filter((g) => {
      if (g.category !== cat) return false;
      if (g.status === 'available') return true;
      if (g.status === 'laundry') return includeLaundry;
      if (g.status === 'wishlist') return includeWishlist;
      return false;
    });
  });

  constructor() {
    effect(() => {
      const pending = this.helper.studioOutfitToLoad();
      if (pending) {
        this.loadOutfit(pending);
        this.helper.studioOutfitToLoad.set(null);
      }
    });

    effect(() => {
      const wishItem = this.helper.studioGarmentToAdd();
      if (wishItem) {
        this.includeWishlistInPicker.set(true);
        this.activeCategory.set(wishItem.category);
        if (!this.isGarmentSelected(wishItem)) {
          this.toggleGarment(wishItem);
        }
        this.helper.studioGarmentToAdd.set(null);
      }
    });
  }

  protected categoryIcon(cat: GarmentCategory): string {
    return WARDROBE_CATEGORY_MAP[cat]?.icon ?? 'checkroom';
  }

  protected categoryLabel(cat: GarmentCategory): string {
    return WARDROBE_CATEGORY_MAP[cat]?.label ?? cat;
  }

  protected openOutfitDetail(outfit: Outfit): void {
    this.detailOutfit.set(outfit);
  }

  protected closeOutfitDetail(): void {
    this.detailOutfit.set(null);
  }

  protected onDetailBackdropClick(event: MouseEvent): void {
    if (event.target === event.currentTarget) {
      this.closeOutfitDetail();
    }
  }

  protected hasWishlist(outfit: Outfit): boolean {
    return outfitHasWishlistGarments(outfit);
  }

  protected wishlistTotal(outfit: Outfit): number {
    return outfitWishlistTotal(outfit);
  }

  protected imgSrc(url: string): string {
    return resolveGarmentImageUrl(url);
  }

  protected seasonLabel(season: GarmentSeason): string {
    return WARDROBE_SEASON_LABELS[season] ?? season;
  }

  protected hasLaundry(outfit: Outfit): boolean {
    return outfitHasLaundryGarments(outfit);
  }

  protected collageThumbs(outfit: Outfit): string[] {
    const urls = outfit.items.slice(0, 4).map((i) => resolveGarmentImageUrl(i.garment?.image_url));
    while (urls.length < 4) urls.push('');
    return urls;
  }

  protected isGarmentSelected(garment: Garment): boolean {
    switch (garment.category) {
      case 'top':
        return this.topLayers().some((g) => g.id === garment.id);
      case 'bottom':
        return this.selectedBottom()?.id === garment.id;
      case 'footwear':
        return this.selectedFootwear()?.id === garment.id;
      case 'accessories':
        return this.selectedAccessories().some((g) => g.id === garment.id);
    }
  }

  protected layerNumberFor(garment: Garment): number | null {
    if (garment.category !== 'top') return null;
    const idx = this.topLayers().findIndex((g) => g.id === garment.id);
    return idx >= 0 ? idx + 1 : null;
  }

  protected toggleGarment(garment: Garment): void {
    switch (garment.category) {
      case 'top': {
        const exists = this.topLayers().some((g) => g.id === garment.id);
        this.topLayers.update((list) =>
          exists ? list.filter((g) => g.id !== garment.id) : [...list, garment]
        );
        break;
      }
      case 'bottom':
        this.selectedBottom.set(this.selectedBottom()?.id === garment.id ? null : garment);
        break;
      case 'footwear':
        this.selectedFootwear.set(this.selectedFootwear()?.id === garment.id ? null : garment);
        break;
      case 'accessories': {
        const exists = this.selectedAccessories().some((g) => g.id === garment.id);
        this.selectedAccessories.update((list) =>
          exists ? list.filter((g) => g.id !== garment.id) : [...list, garment]
        );
        break;
      }
    }
  }

  protected removeLayer(event: Event, garmentId: string): void {
    event.stopPropagation();
    this.topLayers.update((list) => list.filter((g) => g.id !== garmentId));
  }

  protected moveTopLayer(event: Event, index: number, delta: number): void {
    event.stopPropagation();
    const target = index + delta;
    this.topLayers.update((list) => {
      if (target < 0 || target >= list.length) return list;
      const copy = [...list];
      [copy[index], copy[target]] = [copy[target], copy[index]];
      return copy;
    });
  }

  protected clearSlot(event: Event, slot: 'bottom' | 'footwear'): void {
    event.stopPropagation();
    if (slot === 'bottom') this.selectedBottom.set(null);
    if (slot === 'footwear') this.selectedFootwear.set(null);
  }

  protected removeAccessory(event: Event, garmentId: string): void {
    event.stopPropagation();
    this.selectedAccessories.update((list) => list.filter((g) => g.id !== garmentId));
  }

  protected combineRandomly(): void {
    const previousIds = this.allSelectedGarments().map((g) => g.id);
    const combo = generateSmartCombination(this.helper.garments(), {
      season: this.outfitSeason() === 'all_year' ? 'all' : this.outfitSeason(),
      previousIds,
    });
    this.applyGarmentsToCanvas(combo);
  }

  protected clearCanvas(): void {
    this.topLayers.set([]);
    this.selectedBottom.set(null);
    this.selectedFootwear.set(null);
    this.selectedAccessories.set([]);
    this.editingOutfitId.set(null);
    this.outfitName.set('');
    this.outfitSeason.set('all_year');
  }

  protected loadOutfit(outfit: Outfit): void {
    const sorted = [...outfit.items].sort((a, b) => a.layer_order - b.layer_order);
    const garments = sorted
      .map((item) => item.garment ?? this.helper.garments().find((g) => g.id === item.garment_id))
      .filter((g): g is Garment => !!g);
    this.applyGarmentsToCanvas(garments);
    this.editingOutfitId.set(outfit.id);
    this.outfitName.set(outfit.name);
    this.outfitSeason.set(outfit.season);
  }

  private applyGarmentsToCanvas(garments: Garment[]): void {
    this.topLayers.set(garments.filter((g) => g.category === 'top'));
    this.selectedBottom.set(garments.find((g) => g.category === 'bottom') ?? null);
    this.selectedFootwear.set(garments.find((g) => g.category === 'footwear') ?? null);
    this.selectedAccessories.set(garments.filter((g) => g.category === 'accessories'));
  }

  protected async saveOutfit(asNew = false): Promise<void> {
    const name = this.outfitName().trim();
    const selected = this.allSelectedGarments();
    if (!name || selected.length === 0) return;

    const dto: UpsertOutfitDto = {
      name,
      season: this.outfitSeason(),
      items: selected.map((g, index) => ({
        garment_id: g.id,
        layer_order: index,
      })),
    };

    const existingId = asNew ? null : this.editingOutfitId();
    if (existingId) {
      const updated = await this.helper.updateOutfit(existingId, dto);
      this.editingOutfitId.set(updated.id);
    } else {
      const created = await this.helper.createOutfit(dto);
      this.editingOutfitId.set(created.id);
    }
  }

  protected planOutfit(outfit: Outfit): void {
    this.helper.calendarOutfitToPlan.set(outfit);
    void this.router.navigate(['/wardrobe/calendar']);
  }

  protected async deleteOutfit(outfit: Outfit): Promise<void> {
    if (!confirm(`¿Eliminar el outfit "${outfit.name}"?`)) return;
    await this.helper.deleteOutfit(outfit);
    if (this.editingOutfitId() === outfit.id) {
      this.editingOutfitId.set(null);
    }
  }

  protected goToCatalog(): void {
    void this.router.navigate(['/wardrobe/catalog']);
  }
}
