import { Component, computed, effect, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import {
  generateSmartCombination,
  outfitHasLaundryGarments,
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
  imports: [FormsModule],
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

        <!-- ZONA 2: MEDIO (PANTALONES + CALZONES) -->
        <div class="zone-pair">
          <!-- Pantalones -->
          <div
            class="slot-card"
            [class.active-zone]="activeCategory() === 'pants'"
            (click)="activeCategory.set('pants')"
          >
            <div class="slot-head">
              <span class="material-symbols-outlined">styler</span>
              <span>Medio · Pantalones</span>
              @if (selectedPants(); as p) {
                <button type="button" class="slot-remove inline" (click)="clearSlot($event, 'pants')">
                  <span class="material-symbols-outlined">close</span>
                </button>
              }
            </div>
            @if (selectedPants(); as p) {
              <div class="slot-media">
                @if (imgSrc(p.image_url)) {
                  <img [src]="imgSrc(p.image_url)" [alt]="p.name" />
                } @else {
                  <span class="material-symbols-outlined fallback">styler</span>
                }
              </div>
              <span class="slot-caption">{{ p.name }}</span>
            } @else {
              <div class="empty-slot">
                <span class="material-symbols-outlined">add</span>
                <span>Elegir pantalón</span>
              </div>
            }
          </div>

          <!-- Calzones -->
          <div
            class="slot-card"
            [class.active-zone]="activeCategory() === 'underwear'"
            (click)="activeCategory.set('underwear')"
          >
            <div class="slot-head">
              <span class="material-symbols-outlined">dry_cleaning</span>
              <span>Medio · Calzones</span>
              @if (selectedUnderwear(); as u) {
                <button type="button" class="slot-remove inline" (click)="clearSlot($event, 'underwear')">
                  <span class="material-symbols-outlined">close</span>
                </button>
              }
            </div>
            @if (selectedUnderwear(); as u) {
              <div class="slot-media">
                @if (imgSrc(u.image_url)) {
                  <img [src]="imgSrc(u.image_url)" [alt]="u.name" />
                } @else {
                  <span class="material-symbols-outlined fallback">dry_cleaning</span>
                }
              </div>
              <span class="slot-caption">{{ u.name }}</span>
            } @else {
              <div class="empty-slot">
                <span class="material-symbols-outlined">add</span>
                <span>Elegir calzón</span>
              </div>
            }
          </div>
        </div>

        <!-- ZONA 3: ABAJO (ZAPAS + MEDIAS) -->
        <div class="zone-pair">
          <!-- Zapas -->
          <div
            class="slot-card"
            [class.active-zone]="activeCategory() === 'shoes'"
            (click)="activeCategory.set('shoes')"
          >
            <div class="slot-head">
              <span class="material-symbols-outlined">steps</span>
              <span>Abajo · Zapas</span>
              @if (selectedShoes(); as s) {
                <button type="button" class="slot-remove inline" (click)="clearSlot($event, 'shoes')">
                  <span class="material-symbols-outlined">close</span>
                </button>
              }
            </div>
            @if (selectedShoes(); as s) {
              <div class="slot-media">
                @if (imgSrc(s.image_url)) {
                  <img [src]="imgSrc(s.image_url)" [alt]="s.name" />
                } @else {
                  <span class="material-symbols-outlined fallback">steps</span>
                }
              </div>
              <span class="slot-caption">{{ s.name }}</span>
            } @else {
              <div class="empty-slot">
                <span class="material-symbols-outlined">add</span>
                <span>Elegir zapas</span>
              </div>
            }
          </div>

          <!-- Medias -->
          <div
            class="slot-card"
            [class.active-zone]="activeCategory() === 'socks'"
            (click)="activeCategory.set('socks')"
          >
            <div class="slot-head">
              <span class="material-symbols-outlined">footprint</span>
              <span>Abajo · Medias</span>
              @if (selectedSocks(); as k) {
                <button type="button" class="slot-remove inline" (click)="clearSlot($event, 'socks')">
                  <span class="material-symbols-outlined">close</span>
                </button>
              }
            </div>
            @if (selectedSocks(); as k) {
              <div class="slot-media">
                @if (imgSrc(k.image_url)) {
                  <img [src]="imgSrc(k.image_url)" [alt]="k.name" />
                } @else {
                  <span class="material-symbols-outlined fallback">footprint</span>
                }
              </div>
              <span class="slot-caption">{{ k.name }}</span>
            } @else {
              <div class="empty-slot">
                <span class="material-symbols-outlined">add</span>
                <span>Elegir medias</span>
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
                · Selección múltiple
              }
            </span>
            <label class="laundry-toggle">
              <input
                type="checkbox"
                [ngModel]="showLaundryInPicker()"
                (ngModelChange)="showLaundryInPicker.set($event)"
              />
              <span>Mostrar en lavado</span>
            </label>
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

        <!-- OUTFITS GUARDADOS -->
        <section class="saved-card">
          <header class="saved-header">
            <h3>Outfits guardados ({{ helper.outfits().length }})</h3>
          </header>

          @if (helper.outfits().length === 0) {
            <p class="saved-empty">
              Todavía no guardaste ningún outfit. Combiná tus prendas en el lienzo y dale un nombre.
            </p>
          } @else {
            <div class="saved-list">
              @for (outfit of helper.outfits(); track outfit.id) {
                <article class="saved-outfit-row">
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
                      <button type="button" class="btn-mini primary" (click)="loadOutfit(outfit)">
                        <span class="material-symbols-outlined">edit</span>
                        <span>Cargar</span>
                      </button>
                      <button type="button" class="btn-mini" (click)="planOutfit(outfit)">
                        <span class="material-symbols-outlined">event</span>
                        <span>Planificar</span>
                      </button>
                      <button
                        type="button"
                        class="btn-mini icon danger"
                        (click)="deleteOutfit(outfit)"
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
  `,
  styles: `
    .studio-layout {
      max-width: 1208px;
      margin: 0 auto;
      display: grid;
      grid-template-columns: 1fr;
      gap: 16px;

      @media (min-width: 960px) {
        grid-template-columns: minmax(0, 1.35fr) minmax(320px, 0.95fr);
        align-items: start;
      }
    }

    .canvas-card,
    .picker-card,
    .saved-card {
      border-radius: 20px;
      padding: 16px;
      background: var(--md-sys-color-surface-container-low);
      border: 1px solid var(--md-sys-color-outline-variant);
      display: flex;
      flex-direction: column;
      gap: 12px;
    }

    .studio-side {
      display: flex;
      flex-direction: column;
      gap: 16px;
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
      display: grid;
      grid-template-columns: 1fr 140px;
      gap: 8px;

      @media (max-width: 520px) {
        grid-template-columns: 1fr;
      }

      input,
      select {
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
      grid-template-columns: repeat(3, 1fr);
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

    .laundry-tag {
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
    .saved-header h3 {
      margin: 0;
      font-size: 0.96rem;
      font-weight: 800;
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
  `,
})
export class StudioPanelComponent {
  protected readonly helper = inject(WardrobeHelper);
  private readonly router = inject(Router);

  protected readonly categories = WARDROBE_CATEGORIES;
  protected readonly seasons = WARDROBE_SEASONS;

  protected readonly activeCategory = signal<GarmentCategory>('top');
  protected readonly showLaundryInPicker = signal(false);

  // Estado del lienzo
  protected readonly topLayers = signal<Garment[]>([]);
  protected readonly selectedPants = signal<Garment | null>(null);
  protected readonly selectedUnderwear = signal<Garment | null>(null);
  protected readonly selectedShoes = signal<Garment | null>(null);
  protected readonly selectedSocks = signal<Garment | null>(null);
  protected readonly selectedAccessories = signal<Garment[]>([]);

  protected readonly editingOutfitId = signal<string | null>(null);
  protected readonly outfitName = signal('');
  protected readonly outfitSeason = signal<GarmentSeason>('all_year');

  protected readonly activeCategoryMeta = computed(
    () => WARDROBE_CATEGORY_MAP[this.activeCategory()]
  );

  protected readonly allSelectedGarments = computed<Garment[]>(() => {
    const list: Garment[] = [...this.topLayers()];
    if (this.selectedPants()) list.push(this.selectedPants()!);
    if (this.selectedUnderwear()) list.push(this.selectedUnderwear()!);
    if (this.selectedShoes()) list.push(this.selectedShoes()!);
    if (this.selectedSocks()) list.push(this.selectedSocks()!);
    list.push(...this.selectedAccessories());
    return list;
  });

  protected readonly selectedCount = computed(() => this.allSelectedGarments().length);

  protected readonly pickerGarments = computed(() => {
    const cat = this.activeCategory();
    const includeLaundry = this.showLaundryInPicker();
    return this.helper
      .garments()
      .filter((g) => g.category === cat && (includeLaundry || g.status === 'available'));
  });

  constructor() {
    effect(() => {
      const pending = this.helper.studioOutfitToLoad();
      if (pending) {
        this.loadOutfit(pending);
        this.helper.studioOutfitToLoad.set(null);
      }
    });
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
      case 'pants':
        return this.selectedPants()?.id === garment.id;
      case 'underwear':
        return this.selectedUnderwear()?.id === garment.id;
      case 'shoes':
        return this.selectedShoes()?.id === garment.id;
      case 'socks':
        return this.selectedSocks()?.id === garment.id;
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
      case 'pants':
        this.selectedPants.set(this.selectedPants()?.id === garment.id ? null : garment);
        break;
      case 'underwear':
        this.selectedUnderwear.set(this.selectedUnderwear()?.id === garment.id ? null : garment);
        break;
      case 'shoes':
        this.selectedShoes.set(this.selectedShoes()?.id === garment.id ? null : garment);
        break;
      case 'socks':
        this.selectedSocks.set(this.selectedSocks()?.id === garment.id ? null : garment);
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

  protected clearSlot(event: Event, slot: 'pants' | 'underwear' | 'shoes' | 'socks'): void {
    event.stopPropagation();
    if (slot === 'pants') this.selectedPants.set(null);
    if (slot === 'underwear') this.selectedUnderwear.set(null);
    if (slot === 'shoes') this.selectedShoes.set(null);
    if (slot === 'socks') this.selectedSocks.set(null);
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
    this.selectedPants.set(null);
    this.selectedUnderwear.set(null);
    this.selectedShoes.set(null);
    this.selectedSocks.set(null);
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
    this.selectedPants.set(garments.find((g) => g.category === 'pants') ?? null);
    this.selectedUnderwear.set(garments.find((g) => g.category === 'underwear') ?? null);
    this.selectedShoes.set(garments.find((g) => g.category === 'shoes') ?? null);
    this.selectedSocks.set(garments.find((g) => g.category === 'socks') ?? null);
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
