import { Component, inject, OnInit, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { WardrobeHelper } from '../logic/wardrobe-helper';
import { STANDARD_TOP_SIZES, UpsertSizeProfileDto } from '../logic/wardrobe.model';

@Component({
  selector: 'app-size-profile-modal',
  imports: [FormsModule],
  host: {
    '(document:keydown.escape)': 'closed.emit()',
  },
  template: `
    <div class="modal-backdrop" (click)="onBackdropClick($event)">
      <div class="modal-sheet" role="dialog" aria-modal="true" aria-label="Mis Talles y Medidas">
        <header class="sheet-header">
          <div>
            <h2>Mis Talles y Medidas</h2>
            <p>Guardá tus talles para filtrar ropa compatible y comprar sin dudar.</p>
          </div>
          <button type="button" class="icon-btn" (click)="closed.emit()" aria-label="Cerrar">
            <span class="material-symbols-outlined">close</span>
          </button>
        </header>

        <form class="sheet-body" (ngSubmit)="submit()">
          <!-- Talles estándar -->
          <div class="section-title">Talles estándar</div>

          <div class="field-group">
            <label>Arriba (Remeras, Camisas, Buzos)</label>
            <div class="size-chips">
              @for (s of standardSizes; track s) {
                <button
                  type="button"
                  [class.active]="topSize().toUpperCase() === s"
                  (click)="topSize.set(s)"
                >
                  {{ s }}
                </button>
              }
            </div>
            <input
              type="text"
              name="topSize"
              [ngModel]="topSize()"
              (ngModelChange)="topSize.set($event)"
              placeholder="O escribí otro talle (ej. M/L)"
            />
          </div>

          <div class="pair-row">
            <div class="field-group">
              <label for="bottom-size">Abajo (Pantalón / Short)</label>
              <input
                id="bottom-size"
                type="text"
                name="bottomSize"
                [ngModel]="bottomSize()"
                (ngModelChange)="bottomSize.set($event)"
                placeholder="Ej: 42, 32, M"
              />
            </div>

            <div class="field-group">
              <label for="footwear-size">Calzado</label>
              <input
                id="footwear-size"
                type="text"
                name="footwearSize"
                [ngModel]="footwearSize()"
                (ngModelChange)="footwearSize.set($event)"
                placeholder="Ej: 42, 9.5 US"
              />
            </div>
          </div>

          <!-- Medidas corporales -->
          <div class="section-title">Medidas corporales (cm · opcional)</div>

          <div class="pair-row">
            <div class="field-group">
              <label for="chest-cm">Pecho (cm)</label>
              <input
                id="chest-cm"
                type="number"
                min="0"
                step="0.5"
                name="chestCm"
                [ngModel]="chestCm()"
                (ngModelChange)="chestCm.set($event)"
                placeholder="Ej: 100"
              />
            </div>

            <div class="field-group">
              <label for="waist-cm">Cintura (cm)</label>
              <input
                id="waist-cm"
                type="number"
                min="0"
                step="0.5"
                name="waistCm"
                [ngModel]="waistCm()"
                (ngModelChange)="waistCm.set($event)"
                placeholder="Ej: 82"
              />
            </div>
          </div>

          <div class="pair-row">
            <div class="field-group">
              <label for="hips-cm">Cadera (cm)</label>
              <input
                id="hips-cm"
                type="number"
                min="0"
                step="0.5"
                name="hipsCm"
                [ngModel]="hipsCm()"
                (ngModelChange)="hipsCm.set($event)"
                placeholder="Ej: 96"
              />
            </div>

            <div class="field-group">
              <label for="foot-cm">Largo de pie (cm)</label>
              <input
                id="foot-cm"
                type="number"
                min="0"
                step="0.1"
                name="footLengthCm"
                [ngModel]="footLengthCm()"
                (ngModelChange)="footLengthCm.set($event)"
                placeholder="Ej: 27"
              />
            </div>
          </div>

          <div class="field-group">
            <label for="fit-notes">Notas de calce (opcional)</label>
            <textarea
              id="fit-notes"
              name="fitNotes"
              rows="2"
              [ngModel]="fitNotes()"
              (ngModelChange)="fitNotes.set($event)"
              placeholder="Ej: Prefiero corte oversize arriba, regular en pantalón..."
            ></textarea>
          </div>

          <footer class="sheet-footer">
            <button type="button" class="btn-secondary" (click)="closed.emit()">Cerrar</button>
            <button type="submit" class="btn-primary" [disabled]="helper.saving()">
              {{ helper.saving() ? 'Guardando...' : 'Guardar talles' }}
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
    }

    .modal-sheet {
      width: 100%;
      max-width: 420px;
      max-height: 90vh;
      border-radius: 28px 28px 0 0;
      background: var(--md-sys-color-surface-container-low);
      color: var(--md-sys-color-on-surface);
      border: 1px solid var(--md-sys-color-outline-variant);
      border-bottom: 0;
      display: flex;
      flex-direction: column;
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
        font-size: 1.08rem;
        font-weight: 800;
      }

      p {
        margin: 3px 0 0;
        font-size: 0.76rem;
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
      gap: 12px;
    }

    .section-title {
      font-size: 0.74rem;
      font-weight: 800;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      color: var(--md-sys-color-primary);
      margin-top: 2px;
    }

    .field-group {
      display: flex;
      flex-direction: column;
      gap: 5px;

      label {
        font-size: 0.76rem;
        font-weight: 700;
        color: var(--md-sys-color-on-surface-variant);
      }

      input,
      textarea {
        width: 100%;
        box-sizing: border-box;
        border-radius: 12px;
        border: 1px solid var(--md-sys-color-outline-variant);
        background: var(--md-sys-color-surface-container);
        color: var(--md-sys-color-on-surface);
        padding: 9px 12px;
        font-size: 0.84rem;
        font-family: inherit;
        outline: none;

        &:focus {
          border-color: var(--md-sys-color-primary);
        }
      }
    }

    .size-chips {
      display: grid;
      grid-template-columns: repeat(6, 1fr);
      gap: 6px;

      button {
        border: 1px solid var(--md-sys-color-outline-variant);
        border-radius: 10px;
        height: 34px;
        background: var(--md-sys-color-surface-container);
        color: var(--md-sys-color-on-surface);
        font-size: 0.76rem;
        font-weight: 700;
        cursor: pointer;

        &.active {
          border-color: var(--md-sys-color-primary);
          background: var(--md-sys-color-primary-container);
          color: var(--md-sys-color-on-primary-container);
        }
      }
    }

    .pair-row {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 10px;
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
export class SizeProfileModalComponent implements OnInit {
  protected readonly helper = inject(WardrobeHelper);
  public readonly closed = output<void>();

  protected readonly standardSizes = STANDARD_TOP_SIZES;

  protected readonly topSize = signal('');
  protected readonly bottomSize = signal('');
  protected readonly footwearSize = signal('');
  protected readonly chestCm = signal<string>('');
  protected readonly waistCm = signal<string>('');
  protected readonly hipsCm = signal<string>('');
  protected readonly footLengthCm = signal<string>('');
  protected readonly fitNotes = signal('');

  ngOnInit(): void {
    const p = this.helper.sizeProfile();
    if (!p) return;
    this.topSize.set(p.top_size || '');
    this.bottomSize.set(p.bottom_size || '');
    this.footwearSize.set(p.footwear_size || '');
    this.chestCm.set(p.chest_cm != null ? String(p.chest_cm) : '');
    this.waistCm.set(p.waist_cm != null ? String(p.waist_cm) : '');
    this.hipsCm.set(p.hips_cm != null ? String(p.hips_cm) : '');
    this.footLengthCm.set(p.foot_length_cm != null ? String(p.foot_length_cm) : '');
    this.fitNotes.set(p.fit_notes || '');
  }

  private parseOptionalNumber(raw: string | number | null): number | null {
    if (raw === null || raw === undefined) return null;
    const str = String(raw).trim();
    if (!str) return null;
    const n = Number(str);
    return Number.isFinite(n) && n > 0 ? n : null;
  }

  protected async submit(): Promise<void> {
    const dto: UpsertSizeProfileDto = {
      top_size: this.topSize().trim(),
      bottom_size: this.bottomSize().trim(),
      footwear_size: this.footwearSize().trim(),
      chest_cm: this.parseOptionalNumber(this.chestCm()),
      waist_cm: this.parseOptionalNumber(this.waistCm()),
      hips_cm: this.parseOptionalNumber(this.hipsCm()),
      foot_length_cm: this.parseOptionalNumber(this.footLengthCm()),
      fit_notes: this.fitNotes().trim(),
    };
    await this.helper.saveSizeProfile(dto);
    this.closed.emit();
  }

  protected onBackdropClick(event: MouseEvent): void {
    if (event.target === event.currentTarget) {
      this.closed.emit();
    }
  }
}
