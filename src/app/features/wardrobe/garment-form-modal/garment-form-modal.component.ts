import { Component, computed, inject, input, OnInit, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { resolveGarmentImageUrl } from '../logic/wardrobe-engine';
import { WardrobeHelper } from '../logic/wardrobe-helper';
import {
  Garment,
  GarmentCategory,
  GarmentSeason,
  GarmentStatus,
  UpsertGarmentDto,
  WARDROBE_CATEGORIES,
  WARDROBE_COLOR_PRESETS,
  WARDROBE_SEASONS,
} from '../logic/wardrobe.model';

@Component({
  selector: 'app-garment-form-modal',
  imports: [FormsModule],
  host: {
    '(document:keydown.escape)': 'dismissPreservingDraft()',
  },
  template: `
    <div class="modal-backdrop" (click)="onBackdropClick($event)">
      <div class="modal-sheet" role="dialog" aria-modal="true" [attr.aria-label]="modalTitle()">
        <header class="sheet-header">
          <div>
            <h2>{{ modalTitle() }}</h2>
            <p>Registrá la foto y etiquetas para tu ropero digital.</p>
          </div>
          <button type="button" class="icon-btn" (click)="dismissPreservingDraft()" aria-label="Cerrar">
            <span class="material-symbols-outlined">close</span>
          </button>
        </header>

        <form class="sheet-body" (ngSubmit)="submit()">
          <!-- Foto de la prenda -->
          <div class="photo-section">
            <div class="photo-preview" [style.border-color]="colorHex()">
              @if (previewSrc()) {
                <img [src]="previewSrc()" [alt]="name() || 'Vista previa de prenda'" />
                <button
                  type="button"
                  class="remove-photo-btn"
                  (click)="clearImage()"
                  title="Quitar imagen"
                >
                  <span class="material-symbols-outlined">delete</span>
                </button>
              } @else {
                <div class="photo-placeholder">
                  <span class="material-symbols-outlined">{{ selectedCategoryIcon() }}</span>
                  <span>Sin foto aún</span>
                </div>
              }
            </div>

            <div class="photo-controls">
              <label class="upload-btn" [class.disabled]="uploading()">
                <span class="material-symbols-outlined">photo_camera</span>
                <span>{{ uploading() ? 'Subiendo...' : 'Subir foto o cámara' }}</span>
                <input
                  type="file"
                  accept="image/*"
                  (change)="onFileSelected($event)"
                  [disabled]="uploading()"
                  hidden
                />
              </label>

              <div class="url-field">
                <span class="material-symbols-outlined">link</span>
                <input
                  type="url"
                  name="imageUrl"
                  [ngModel]="imageUrl()"
                  (ngModelChange)="imageUrl.set($event)"
                  placeholder="O pegá una URL de imagen (opcional)"
                />
              </div>
              <span class="hint">Formatos JPG, PNG, WEBP o GIF (máx. 10 MB).</span>
            </div>
          </div>

          <!-- Nombre -->
          <div class="field-group">
            <label for="garment-name">Nombre de la prenda *</label>
            <input
              id="garment-name"
              type="text"
              name="name"
              required
              [ngModel]="name()"
              (ngModelChange)="name.set($event)"
              [placeholder]="selectedCategoryPlaceholder()"
            />
          </div>

          <!-- Categoría -->
          <div class="field-group">
            <label>Categoría *</label>
            <div class="category-grid">
              @for (cat of categories; track cat.id) {
                <button
                  type="button"
                  class="cat-option"
                  [class.selected]="category() === cat.id"
                  (click)="category.set(cat.id)"
                >
                  <span class="material-symbols-outlined">{{ cat.icon }}</span>
                  <span>{{ cat.label }}</span>
                </button>
              }
            </div>
          </div>

          <!-- Color -->
          <div class="field-group">
            <label>Color</label>
            <div class="color-swatches">
              @for (preset of colorPresets; track preset.hex) {
                <button
                  type="button"
                  class="swatch-btn"
                  [class.selected]="colorHex().toUpperCase() === preset.hex.toUpperCase()"
                  [title]="preset.name"
                  (click)="selectColorPreset(preset.name, preset.hex)"
                >
                  <span class="swatch-dot" [style.background]="preset.hex"></span>
                  <span>{{ preset.name }}</span>
                </button>
              }
            </div>
            <div class="custom-color-row">
              <input
                type="color"
                name="colorHex"
                [ngModel]="colorHex()"
                (ngModelChange)="colorHex.set($event)"
                aria-label="Selector de color personalizado"
              />
              <input
                type="text"
                name="colorName"
                [ngModel]="colorName()"
                (ngModelChange)="colorName.set($event)"
                placeholder="Nombre del color (ej. Azul marino)"
              />
            </div>
          </div>

          <!-- Talle (HU 6.3) -->
          <div class="field-group">
            <label for="garment-size">Talle (opcional)</label>
            <input
              id="garment-size"
              type="text"
              name="size"
              [ngModel]="size()"
              (ngModelChange)="size.set($event)"
              placeholder="Ej: S, M, L, XL, 42, 9.5 US..."
            />
          </div>

          <!-- Temporada y Estado -->
          <div class="two-col">
            <div class="field-group">
              <label for="garment-season">Temporada</label>
              <select
                id="garment-season"
                name="season"
                [ngModel]="season()"
                (ngModelChange)="season.set($event)"
              >
                @for (s of seasons; track s.id) {
                  <option [value]="s.id">{{ s.label }}</option>
                }
              </select>
            </div>

            <div class="field-group">
              <label>Estado</label>
              <div class="status-toggle" [class.three-col]="true">
                <button
                  type="button"
                  [class.active]="status() === 'available'"
                  (click)="status.set('available')"
                >
                  Disponible
                </button>
                <button
                  type="button"
                  class="laundry"
                  [class.active]="status() === 'laundry'"
                  (click)="status.set('laundry')"
                >
                  En lavado
                </button>
                <button
                  type="button"
                  class="wishlist"
                  [class.active]="status() === 'wishlist'"
                  (click)="status.set('wishlist')"
                >
                  Deseado
                </button>
              </div>
            </div>
          </div>

          @if (status() === 'wishlist' || wishlistMode()) {
            <div class="field-group">
              <label for="garment-price">Precio estimado</label>
              <input
                id="garment-price"
                type="number"
                min="0"
                step="0.01"
                name="price"
                [ngModel]="price()"
                (ngModelChange)="price.set(+$event || 0)"
                placeholder="Ej: 45000"
              />
            </div>

            <div class="field-group">
              <label for="garment-purchase-url">Link del producto</label>
              <input
                id="garment-purchase-url"
                type="url"
                name="purchaseUrl"
                [ngModel]="purchaseUrl()"
                (ngModelChange)="purchaseUrl.set($event)"
                placeholder="https://tienda.com/producto..."
              />
            </div>
          }

          <!-- Notas -->
          <div class="field-group">
            <label for="garment-notes">Notas (opcional)</label>
            <textarea
              id="garment-notes"
              name="notes"
              rows="2"
              [ngModel]="notes()"
              (ngModelChange)="notes.set($event)"
              placeholder="Ej: Oversize, algodón pesado, ideal para capas..."
            ></textarea>
          </div>

          @if (formError(); as err) {
            <p class="form-error">{{ err }}</p>
          }

          <footer class="sheet-footer">
            <button type="button" class="btn-secondary" (click)="cancelAndClearDraft()">Cancelar</button>
            <button
              type="submit"
              class="btn-primary"
              [disabled]="saving() || uploading() || !name().trim()"
            >
              {{ saving() ? 'Guardando...' : garment() ? 'Guardar cambios' : 'Agregar prenda' }}
            </button>
          </footer>
        </form>
      </div>
    </div>
  `,
  styles: `
    .modal-backdrop {
      position: fixed;
      inset: 0;
      z-index: 1000;
      background: rgba(0, 0, 0, 0.58);
      display: flex;
      align-items: flex-end;
      justify-content: center;
      padding: 0;
    }

    .modal-sheet {
      width: 100%;
      max-width: 420px;
      max-height: 90vh;
      display: flex;
      flex-direction: column;
      border-radius: 28px 28px 0 0;
      background: var(--md-sys-color-surface-container-low);
      color: var(--md-sys-color-on-surface);
      border: 1px solid var(--md-sys-color-outline-variant);
      border-bottom: 0;
      overflow: hidden;
    }

    .sheet-header {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: 12px;
      padding: 18px 20px 12px;
      border-bottom: 1px solid var(--md-sys-color-outline-variant);

      h2 {
        margin: 0;
        font-size: 1.1rem;
        font-weight: 800;
      }
      p {
        margin: 3px 0 0;
        font-size: 0.78rem;
        color: var(--md-sys-color-on-surface-variant);
      }
    }

    .icon-btn {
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

    .sheet-body {
      overflow-y: auto;
      padding: 16px 20px 20px;
      display: flex;
      flex-direction: column;
      gap: 14px;
    }

    .photo-section {
      display: grid;
      grid-template-columns: 92px 1fr;
      gap: 12px;
      align-items: center;
    }

    .photo-preview {
      position: relative;
      width: 92px;
      height: 108px;
      border-radius: 14px;
      overflow: hidden;
      background: var(--md-sys-color-surface-container);
      border: 2px solid var(--md-sys-color-outline-variant);
      display: grid;
      place-items: center;

      img {
        width: 100%;
        height: 100%;
        object-fit: cover;
      }
    }

    .photo-placeholder {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 4px;
      color: var(--md-sys-color-on-surface-variant);
      font-size: 0.7rem;

      .material-symbols-outlined {
        font-size: 28px;
      }
    }

    .remove-photo-btn {
      position: absolute;
      top: 6px;
      right: 6px;
      border: 0;
      width: 28px;
      height: 28px;
      border-radius: 50%;
      background: rgba(0, 0, 0, 0.65);
      color: #fff;
      display: grid;
      place-items: center;
      cursor: pointer;

      .material-symbols-outlined {
        font-size: 16px;
      }
    }

    .photo-controls {
      display: flex;
      flex-direction: column;
      gap: 8px;
      min-width: 0;
    }

    .upload-btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      padding: 10px 14px;
      border-radius: 12px;
      background: var(--md-sys-color-primary-container);
      color: var(--md-sys-color-on-primary-container);
      font-size: 0.82rem;
      font-weight: 700;
      cursor: pointer;

      &.disabled {
        opacity: 0.6;
        pointer-events: none;
      }

      .material-symbols-outlined {
        font-size: 18px;
      }
    }

    .url-field {
      display: flex;
      align-items: center;
      gap: 6px;
      padding: 0 10px;
      border-radius: 10px;
      background: var(--md-sys-color-surface-container);
      border: 1px solid var(--md-sys-color-outline-variant);

      .material-symbols-outlined {
        font-size: 16px;
        color: var(--md-sys-color-on-surface-variant);
      }

      input {
        flex: 1;
        min-width: 0;
        border: 0;
        background: transparent;
        color: var(--md-sys-color-on-surface);
        padding: 8px 0;
        font-size: 0.78rem;
        outline: none;
      }
    }

    .hint {
      font-size: 0.7rem;
      color: var(--md-sys-color-on-surface-variant);
    }

    .field-group {
      display: flex;
      flex-direction: column;
      gap: 6px;

      label {
        font-size: 0.78rem;
        font-weight: 700;
        color: var(--md-sys-color-on-surface-variant);
      }

      input[type='text'],
      input[type='number'],
      input[type='url'],
      select,
      textarea {
        width: 100%;
        box-sizing: border-box;
        border-radius: 12px;
        border: 1px solid var(--md-sys-color-outline-variant);
        background: var(--md-sys-color-surface-container);
        color: var(--md-sys-color-on-surface);
        padding: 10px 12px;
        font-size: 0.86rem;
        font-family: inherit;
        outline: none;

        &:focus {
          border-color: var(--md-sys-color-primary);
        }
      }
    }

    .category-grid {
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: 8px;
    }

    .cat-option {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 4px;
      padding: 9px 6px;
      border-radius: 12px;
      border: 1px solid var(--md-sys-color-outline-variant);
      background: var(--md-sys-color-surface-container);
      color: var(--md-sys-color-on-surface);
      font-size: 0.76rem;
      font-weight: 600;
      cursor: pointer;

      .material-symbols-outlined {
        font-size: 20px;
      }

      &.selected {
        border-color: var(--md-sys-color-primary);
        background: var(--md-sys-color-primary-container);
        color: var(--md-sys-color-on-primary-container);
      }
    }

    .color-swatches {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
    }

    .swatch-btn {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      padding: 5px 9px;
      border-radius: 999px;
      border: 1px solid var(--md-sys-color-outline-variant);
      background: var(--md-sys-color-surface-container);
      color: var(--md-sys-color-on-surface);
      font-size: 0.72rem;
      font-weight: 600;
      cursor: pointer;

      &.selected {
        border-color: var(--md-sys-color-primary);
        background: var(--md-sys-color-secondary-container);
        color: var(--md-sys-color-on-secondary-container);
      }
    }

    .swatch-dot {
      width: 12px;
      height: 12px;
      border-radius: 50%;
      border: 1px solid rgba(128, 128, 128, 0.45);
      flex-shrink: 0;
    }

    .custom-color-row {
      display: grid;
      grid-template-columns: 44px 1fr;
      gap: 8px;
      align-items: center;

      input[type='color'] {
        width: 44px;
        height: 38px;
        border: 1px solid var(--md-sys-color-outline-variant);
        border-radius: 10px;
        background: transparent;
        padding: 2px;
        cursor: pointer;
      }
    }

    .two-col {
      display: flex;
      flex-direction: column;
      gap: 12px;
    }

    .status-toggle {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 4px;
      padding: 3px;
      border-radius: 12px;
      background: var(--md-sys-color-surface-container);
      border: 1px solid var(--md-sys-color-outline-variant);

      button {
        border: 0;
        border-radius: 9px;
        padding: 8px 4px;
        background: transparent;
        color: var(--md-sys-color-on-surface-variant);
        font-size: 0.74rem;
        font-weight: 700;
        cursor: pointer;

        &.active {
          background: var(--md-sys-color-primary);
          color: var(--md-sys-color-on-primary);
        }

        &.laundry.active {
          background: var(--md-sys-color-tertiary);
          color: var(--md-sys-color-on-tertiary);
        }

        &.wishlist.active {
          background: var(--md-sys-color-secondary);
          color: var(--md-sys-color-on-secondary);
        }
      }
    }

    .form-error {
      margin: 0;
      padding: 8px 12px;
      border-radius: 10px;
      background: var(--md-sys-color-error-container);
      color: var(--md-sys-color-on-error-container);
      font-size: 0.78rem;
      font-weight: 600;
    }

    .sheet-footer {
      display: grid;
      grid-template-columns: 1fr 1.4fr;
      gap: 10px;
      padding-top: 8px;
    }

    .btn-primary,
    .btn-secondary {
      border: 0;
      border-radius: 14px;
      height: 44px;
      padding: 0 16px;
      font-size: 0.86rem;
      font-weight: 700;
      cursor: pointer;
    }

    .btn-primary {
      background: var(--md-sys-color-primary);
      color: var(--md-sys-color-on-primary);

      &:disabled {
        opacity: 0.55;
        cursor: not-allowed;
      }
    }

    .btn-secondary {
      background: var(--md-sys-color-surface-container-high);
      color: var(--md-sys-color-on-surface);
    }
  `,
})
export class GarmentFormModalComponent implements OnInit {
  private readonly helper = inject(WardrobeHelper);

  public readonly garment = input<Garment | null>(null);
  public readonly defaultCategory = input<GarmentCategory>('top');
  public readonly wishlistMode = input<boolean>(false);
  public readonly closed = output<void>();
  public readonly saved = output<Garment>();

  protected readonly categories = WARDROBE_CATEGORIES;
  protected readonly seasons = WARDROBE_SEASONS;
  protected readonly colorPresets = WARDROBE_COLOR_PRESETS;

  protected readonly name = signal('');
  protected readonly category = signal<GarmentCategory>('top');
  protected readonly colorName = signal('Negro');
  protected readonly colorHex = signal('#111827');
  protected readonly season = signal<GarmentSeason>('all_year');
  protected readonly status = signal<GarmentStatus>('available');
  protected readonly size = signal('');
  protected readonly imageUrl = signal('');
  protected readonly purchaseUrl = signal('');
  protected readonly price = signal<number>(0);
  protected readonly notes = signal('');

  protected readonly uploading = signal(false);
  protected readonly saving = signal(false);
  protected readonly formError = signal<string | null>(null);

  protected readonly modalTitle = computed(() => {
    if (this.garment()) {
      return this.status() === 'wishlist' ? 'Editar deseado' : 'Editar prenda';
    }
    return this.wishlistMode() ? 'Nuevo producto deseado' : 'Nueva prenda';
  });

  protected readonly previewSrc = computed(() => resolveGarmentImageUrl(this.imageUrl()));

  protected readonly selectedCategoryIcon = computed(
    () => this.categories.find((c) => c.id === this.category())?.icon ?? 'checkroom'
  );

  protected readonly selectedCategoryPlaceholder = computed(
    () =>
      this.categories.find((c) => c.id === this.category())?.placeholder ?? 'Nombre de la prenda'
  );

  ngOnInit(): void {
    const existing = this.garment();
    if (existing) {
      this.name.set(existing.name);
      this.category.set(existing.category);
      this.colorName.set(existing.color_name || 'Neutro');
      this.colorHex.set(existing.color_hex || '#64748B');
      this.season.set(existing.season);
      this.status.set(existing.status);
      this.size.set(existing.size || '');
      this.imageUrl.set(existing.image_url || '');
      this.purchaseUrl.set(existing.purchase_url || '');
      this.price.set(existing.price || 0);
      this.notes.set(existing.notes || '');
      return;
    }

    const draft = this.helper.getGarmentDraft(this.draftMode());
    if (draft) {
      this.name.set(draft.name);
      this.category.set(draft.category);
      this.colorName.set(draft.color_name || 'Negro');
      this.colorHex.set(draft.color_hex || '#111827');
      this.season.set(draft.season);
      this.status.set(draft.status ?? (this.wishlistMode() ? 'wishlist' : 'available'));
      this.size.set(draft.size || '');
      this.imageUrl.set(draft.image_url || '');
      this.purchaseUrl.set(draft.purchase_url || '');
      this.price.set(draft.price || 0);
      this.notes.set(draft.notes || '');
    } else {
      this.category.set(this.defaultCategory());
      if (this.wishlistMode()) {
        this.status.set('wishlist');
      }
    }
  }

  private draftMode(): 'catalog' | 'wishlist' {
    return this.wishlistMode() ? 'wishlist' : 'catalog';
  }

  private buildCurrentDraft(): UpsertGarmentDto {
    return {
      name: this.name(),
      category: this.category(),
      color_name: this.colorName(),
      color_hex: this.colorHex(),
      season: this.season(),
      status: this.status(),
      size: this.size(),
      image_url: this.imageUrl(),
      purchase_url: this.purchaseUrl(),
      price: Math.max(0, Number(this.price()) || 0),
      notes: this.notes(),
    };
  }

  protected dismissPreservingDraft(): void {
    if (!this.garment()) {
      const draft = this.buildCurrentDraft();
      const hasData =
        !!draft.name.trim() ||
        !!draft.image_url.trim() ||
        !!(draft.purchase_url ?? '').trim() ||
        (draft.price ?? 0) > 0 ||
        !!(draft.notes ?? '').trim();
      if (hasData) {
        this.helper.saveGarmentDraft(this.draftMode(), draft);
      }
    }
    this.closed.emit();
  }

  protected cancelAndClearDraft(): void {
    if (!this.garment()) {
      this.helper.clearGarmentDraft(this.draftMode());
    }
    this.closed.emit();
  }

  protected selectColorPreset(name: string, hex: string): void {
    this.colorName.set(name);
    this.colorHex.set(hex);
  }

  protected clearImage(): void {
    this.imageUrl.set('');
  }

  protected async onFileSelected(event: Event): Promise<void> {
    const inputEl = event.target as HTMLInputElement;
    const file = inputEl.files?.[0];
    if (!file) return;

    this.uploading.set(true);
    this.formError.set(null);
    try {
      const uploadedUrl = await this.helper.uploadGarmentImage(file);
      this.imageUrl.set(uploadedUrl);
    } catch {
      this.formError.set('No se pudo subir la foto. Verificá que sea JPG/PNG/WEBP menor a 10 MB.');
    } finally {
      this.uploading.set(false);
      inputEl.value = '';
    }
  }

  protected async submit(): Promise<void> {
    const trimmedName = this.name().trim();
    if (!trimmedName) {
      this.formError.set('Ingresá un nombre para la prenda.');
      return;
    }

    const dto: UpsertGarmentDto = {
      name: trimmedName,
      category: this.category(),
      color_name: this.colorName().trim() || 'Neutro',
      color_hex: this.colorHex() || '#64748B',
      season: this.season(),
      status: this.status(),
      size: this.size().trim(),
      image_url: this.imageUrl().trim(),
      purchase_url: this.purchaseUrl().trim(),
      price: Math.max(0, Number(this.price()) || 0),
      notes: this.notes().trim(),
    };

    this.saving.set(true);
    this.formError.set(null);
    try {
      const existing = this.garment();
      const result = existing
        ? await this.helper.updateGarment(existing.id, dto)
        : await this.helper.createGarment(dto);
      if (!existing) {
        this.helper.clearGarmentDraft(this.draftMode());
      }
      this.saved.emit(result);
    } catch {
      this.formError.set('Error al guardar la prenda. Intentá de nuevo.');
    } finally {
      this.saving.set(false);
    }
  }

  protected onBackdropClick(event: MouseEvent): void {
    if (event.target === event.currentTarget) {
      this.dismissPreservingDraft();
    }
  }
}
