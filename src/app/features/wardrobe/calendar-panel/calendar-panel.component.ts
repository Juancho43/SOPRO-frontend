import { Component, computed, effect, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import {
  formatLocalDate,
  getWeekDays,
  groupOutfitItemsByZone,
  resolveGarmentImageUrl,
  WeekDaySlot,
} from '../logic/wardrobe-engine';
import { WardrobeHelper } from '../logic/wardrobe-helper';
import {
  Outfit,
  OutfitSchedule,
  ScheduleStatus,
  WARDROBE_SEASON_LABELS,
} from '../logic/wardrobe.model';

@Component({
  selector: 'app-calendar-panel',
  imports: [FormsModule],
  template: `
    <div class="calendar-container">
      <!-- Banner contextual si venimos desde "Planificar" en el Vestidor -->
      @if (preselectedOutfit(); as pre) {
        <div class="plan-banner">
          <span class="material-symbols-outlined">event_available</span>
          <span>
            Elegí un día de la semana para asignar <strong>{{ pre.name }}</strong>
          </span>
          <button type="button" (click)="preselectedOutfit.set(null)">Cancelar</button>
        </div>
      }

      <!-- Barra de navegación semanal -->
      <header class="week-toolbar">
        <div class="nav-group">
          <button type="button" class="nav-btn" (click)="helper.navigateWeek(-1)" aria-label="Semana anterior">
            <span class="material-symbols-outlined">chevron_left</span>
          </button>
          <span class="week-range">{{ weekRangeLabel() }}</span>
          <button type="button" class="nav-btn" (click)="helper.navigateWeek(1)" aria-label="Semana siguiente">
            <span class="material-symbols-outlined">chevron_right</span>
          </button>
        </div>

        <button type="button" class="today-btn" (click)="helper.goToCurrentWeek()">
          <span class="material-symbols-outlined">today</span>
          <span>Hoy</span>
        </button>
      </header>

      <!-- Grilla semanal (Lunes a Domingo) -->
      <div class="week-grid">
        @for (day of weekDays(); track day.dateStr) {
          @let sched = scheduleFor(day.dateStr);
          <article class="day-card" [class.is-today]="day.isToday" [class.has-plan]="!!sched">
            <header class="day-head">
              <div class="day-label">
                <span class="day-short">{{ day.dayShort }}</span>
                <strong>{{ day.dayNum }} {{ day.monthShort }}</strong>
                @if (day.isToday) {
                  <span class="today-tag">Hoy</span>
                }
              </div>

              @if (sched) {
                <button
                  type="button"
                  class="status-chip"
                  [class.worn]="sched.status === 'worn'"
                  (click)="helper.toggleScheduleStatus(sched)"
                  title="Cambiar entre Planificado y Usado"
                >
                  <span class="material-symbols-outlined">
                    {{ sched.status === 'worn' ? 'check_circle' : 'schedule' }}
                  </span>
                  <span>{{ sched.status === 'worn' ? 'Usado' : 'Planificado' }}</span>
                </button>
              }
            </header>

            @if (sched && sched.outfit) {
              <div class="assigned-body">
                <div class="outfit-thumbs">
                  @for (thumb of outfitThumbs(sched.outfit); track $index) {
                    @if (thumb) {
                      <img [src]="thumb" alt="" />
                    } @else {
                      <div class="thumb-ph">
                        <span class="material-symbols-outlined">checkroom</span>
                      </div>
                    }
                  }
                </div>

                <div class="assigned-info">
                  <h3>{{ sched.outfit.name }}</h3>
                  <p class="pieces-summary">{{ outfitSummaryText(sched.outfit) }}</p>
                  @if (sched.notes) {
                    <p class="day-note">
                      <span class="material-symbols-outlined">notes</span>
                      <span>{{ sched.notes }}</span>
                    </p>
                  }
                </div>
              </div>

              <footer class="day-actions">
                <button type="button" class="btn-mini" (click)="openAssignModal(day, sched)">
                  <span class="material-symbols-outlined">swap_horiz</span>
                  <span>Cambiar</span>
                </button>
                <button type="button" class="btn-mini" (click)="openInStudio(sched.outfit)">
                  <span class="material-symbols-outlined">style</span>
                  <span>Vestidor</span>
                </button>
                <button
                  type="button"
                  class="btn-mini danger"
                  (click)="removePlan(day.dateStr)"
                  title="Quitar del día"
                >
                  <span class="material-symbols-outlined">delete</span>
                </button>
              </footer>
            } @else {
              <button type="button" class="assign-empty" (click)="onEmptyDayClick(day)">
                <span class="material-symbols-outlined">add_circle</span>
                <span>
                  {{ preselectedOutfit() ? 'Asignar "' + preselectedOutfit()!.name + '"' : 'Asignar outfit' }}
                </span>
              </button>
            }
          </article>
        }
      </div>
    </div>

    <!-- Modal de asignación de outfit a un día -->
    @if (assigningDay(); as day) {
      <div class="modal-backdrop" (click)="onBackdropClick($event)">
        <div class="modal-box" role="dialog" aria-modal="true" aria-label="Asignar outfit">
          <header class="modal-head">
            <div>
              <h3>{{ day.dayName }} {{ day.dayNum }} {{ day.monthShort }}</h3>
              <p>Elegí un outfit guardado para este día.</p>
            </div>
            <button type="button" class="close-btn" (click)="closeAssignModal()">
              <span class="material-symbols-outlined">close</span>
            </button>
          </header>

          @if (helper.outfits().length === 0) {
            <div class="no-outfits">
              <p>Todavía no tenés outfits guardados.</p>
              <button type="button" class="btn-primary" (click)="goToStudio()">
                Crear outfit en el Vestidor
              </button>
            </div>
          } @else {
            <div class="modal-body">
              <div class="outfit-picker-list">
                @for (o of helper.outfits(); track o.id) {
                  <button
                    type="button"
                    class="outfit-option"
                    [class.selected]="selectedOutfitId() === o.id"
                    (click)="selectedOutfitId.set(o.id)"
                  >
                    <div class="opt-collage">
                      @for (t of outfitThumbs(o); track $index) {
                        @if (t) {
                          <img [src]="t" alt="" />
                        } @else {
                          <div class="thumb-ph">
                            <span class="material-symbols-outlined">checkroom</span>
                          </div>
                        }
                      }
                    </div>
                    <div class="opt-meta">
                      <strong>{{ o.name }}</strong>
                      <span>{{ seasonLabel(o.season) }} · {{ o.items.length }} prendas</span>
                    </div>
                    @if (selectedOutfitId() === o.id) {
                      <span class="material-symbols-outlined check-icon">check_circle</span>
                    }
                  </button>
                }
              </div>

              <div class="modal-field">
                <label for="plan-note">Nota del día (opcional)</label>
                <input
                  id="plan-note"
                  type="text"
                  [ngModel]="planNotes()"
                  (ngModelChange)="planNotes.set($event)"
                  placeholder="Ej: Reunión con cliente, cena, facultad..."
                />
              </div>

              <div class="modal-field">
                <label>Estado</label>
                <div class="state-toggle">
                  <button
                    type="button"
                    [class.active]="planStatus() === 'planned'"
                    (click)="planStatus.set('planned')"
                  >
                    Planificado
                  </button>
                  <button
                    type="button"
                    class="worn"
                    [class.active]="planStatus() === 'worn'"
                    (click)="planStatus.set('worn')"
                  >
                    Usado
                  </button>
                </div>
              </div>
            </div>

            <footer class="modal-footer">
              <button type="button" class="btn-secondary" (click)="closeAssignModal()">Cancelar</button>
              <button
                type="button"
                class="btn-primary"
                [disabled]="!selectedOutfitId() || helper.saving()"
                (click)="confirmAssign()"
              >
                {{ helper.saving() ? 'Guardando...' : 'Confirmar' }}
              </button>
            </footer>
          }
        </div>
      </div>
    }
  `,
  styles: `
    .calendar-container {
      max-width: 1208px;
      margin: 0 auto;
      display: flex;
      flex-direction: column;
      gap: 14px;
    }

    .plan-banner {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 10px 14px;
      border-radius: 14px;
      background: var(--md-sys-color-primary-container);
      color: var(--md-sys-color-on-primary-container);
      font-size: 0.84rem;

      button {
        margin-left: auto;
        border: 0;
        border-radius: 8px;
        padding: 5px 10px;
        background: rgba(0, 0, 0, 0.14);
        color: inherit;
        font-size: 0.76rem;
        font-weight: 700;
        cursor: pointer;
      }
    }

    .week-toolbar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      flex-wrap: wrap;
      padding: 10px 14px;
      border-radius: 16px;
      background: var(--md-sys-color-surface-container-low);
      border: 1px solid var(--md-sys-color-outline-variant);
    }

    .nav-group {
      display: flex;
      align-items: center;
      gap: 8px;
    }

    .nav-btn {
      border: 1px solid var(--md-sys-color-outline-variant);
      width: 34px;
      height: 34px;
      border-radius: 10px;
      background: var(--md-sys-color-surface-container);
      color: var(--md-sys-color-on-surface);
      display: grid;
      place-items: center;
      cursor: pointer;
    }

    .week-range {
      font-size: 0.9rem;
      font-weight: 700;
      min-width: 150px;
      text-align: center;
    }

    .today-btn {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      border: 0;
      border-radius: 10px;
      padding: 7px 12px;
      background: var(--md-sys-color-secondary-container);
      color: var(--md-sys-color-on-secondary-container);
      font-size: 0.8rem;
      font-weight: 700;
      cursor: pointer;

      .material-symbols-outlined {
        font-size: 16px;
      }
    }

    .week-grid {
      display: grid;
      grid-template-columns: 1fr;
      gap: 12px;

      @media (min-width: 720px) {
        grid-template-columns: repeat(2, minmax(0, 1fr));
      }

      @media (min-width: 1080px) {
        grid-template-columns: repeat(3, minmax(0, 1fr));
      }
    }

    .day-card {
      border-radius: 18px;
      padding: 14px;
      background: var(--md-sys-color-surface-container-low);
      border: 1px solid var(--md-sys-color-outline-variant);
      display: flex;
      flex-direction: column;
      gap: 12px;

      &.is-today {
        border-color: var(--md-sys-color-primary);
        box-shadow: 0 0 0 1px var(--md-sys-color-primary);
      }
    }

    .day-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
    }

    .day-label {
      display: flex;
      align-items: center;
      gap: 6px;

      .day-short {
        font-size: 0.74rem;
        font-weight: 700;
        text-transform: uppercase;
        color: var(--md-sys-color-on-surface-variant);
      }

      strong {
        font-size: 0.92rem;
      }
    }

    .today-tag {
      padding: 2px 7px;
      border-radius: 999px;
      background: var(--md-sys-color-primary);
      color: var(--md-sys-color-on-primary);
      font-size: 0.65rem;
      font-weight: 800;
    }

    .status-chip {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      border: 0;
      border-radius: 999px;
      padding: 4px 10px;
      background: var(--md-sys-color-surface-container-highest);
      color: var(--md-sys-color-on-surface);
      font-size: 0.72rem;
      font-weight: 700;
      cursor: pointer;

      .material-symbols-outlined {
        font-size: 14px;
      }

      &.worn {
        background: rgba(34, 197, 94, 0.18);
        color: #22c55e;
      }
    }

    .assigned-body {
      display: grid;
      grid-template-columns: 76px 1fr;
      gap: 12px;
      align-items: start;
    }

    .outfit-thumbs,
    .opt-collage {
      width: 76px;
      height: 76px;
      border-radius: 12px;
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

    .opt-collage {
      width: 52px;
      height: 52px;
      flex-shrink: 0;
    }

    .thumb-ph {
      display: grid;
      place-items: center;
      background: var(--md-sys-color-surface-container-high);

      .material-symbols-outlined {
        font-size: 14px;
        color: var(--md-sys-color-on-surface-variant);
      }
    }

    .assigned-info {
      min-width: 0;
      display: flex;
      flex-direction: column;
      gap: 4px;

      h3 {
        margin: 0;
        font-size: 0.94rem;
        font-weight: 800;
      }
    }

    .pieces-summary {
      margin: 0;
      font-size: 0.75rem;
      color: var(--md-sys-color-on-surface-variant);
      line-height: 1.35;
    }

    .day-note {
      margin: 2px 0 0;
      display: inline-flex;
      align-items: center;
      gap: 4px;
      font-size: 0.74rem;
      color: var(--md-sys-color-primary);

      .material-symbols-outlined {
        font-size: 14px;
      }
    }

    .day-actions {
      display: flex;
      gap: 6px;
      margin-top: auto;
    }

    .btn-mini {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      border: 1px solid var(--md-sys-color-outline-variant);
      border-radius: 10px;
      padding: 6px 10px;
      background: var(--md-sys-color-surface-container);
      color: var(--md-sys-color-on-surface);
      font-size: 0.74rem;
      font-weight: 700;
      cursor: pointer;

      .material-symbols-outlined {
        font-size: 15px;
      }

      &.danger {
        margin-left: auto;
        padding: 6px 8px;

        &:hover {
          color: var(--md-sys-color-error);
        }
      }
    }

    .assign-empty {
      min-height: 92px;
      border-radius: 14px;
      border: 1.5px dashed var(--md-sys-color-outline-variant);
      background: transparent;
      color: var(--md-sys-color-on-surface-variant);
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 6px;
      font-size: 0.8rem;
      font-weight: 600;
      cursor: pointer;
      transition: all 0.15s ease;

      &:hover {
        border-color: var(--md-sys-color-primary);
        color: var(--md-sys-color-primary);
      }
    }

    /* MODAL */
    .modal-backdrop {
      position: fixed;
      inset: 0;
      z-index: 1000;
      background: rgba(0, 0, 0, 0.58);
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 16px;
    }

    .modal-box {
      width: 100%;
      max-width: 460px;
      max-height: 88vh;
      border-radius: 22px;
      background: var(--md-sys-color-surface-container-low);
      border: 1px solid var(--md-sys-color-outline-variant);
      display: flex;
      flex-direction: column;
      overflow: hidden;
    }

    .modal-head {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      padding: 16px 18px 12px;
      border-bottom: 1px solid var(--md-sys-color-outline-variant);

      h3 {
        margin: 0;
        font-size: 1.02rem;
        font-weight: 800;
      }
      p {
        margin: 3px 0 0;
        font-size: 0.76rem;
        color: var(--md-sys-color-on-surface-variant);
      }
    }

    .close-btn {
      border: 0;
      width: 32px;
      height: 32px;
      border-radius: 50%;
      background: var(--md-sys-color-surface-container-high);
      color: var(--md-sys-color-on-surface);
      display: grid;
      place-items: center;
      cursor: pointer;
    }

    .modal-body {
      padding: 14px 18px;
      overflow-y: auto;
      display: flex;
      flex-direction: column;
      gap: 12px;
    }

    .outfit-picker-list {
      display: flex;
      flex-direction: column;
      gap: 8px;
      max-height: 260px;
      overflow-y: auto;
    }

    .outfit-option {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 8px;
      border-radius: 12px;
      border: 1.5px solid var(--md-sys-color-outline-variant);
      background: var(--md-sys-color-surface-container);
      color: var(--md-sys-color-on-surface);
      text-align: left;
      cursor: pointer;

      &.selected {
        border-color: var(--md-sys-color-primary);
        background: var(--md-sys-color-secondary-container);
        color: var(--md-sys-color-on-secondary-container);
      }

      .check-icon {
        margin-left: auto;
        color: var(--md-sys-color-primary);
      }
    }

    .opt-meta {
      min-width: 0;
      display: flex;
      flex-direction: column;
      gap: 2px;

      strong {
        font-size: 0.86rem;
      }
      span {
        font-size: 0.72rem;
        opacity: 0.8;
      }
    }

    .modal-field {
      display: flex;
      flex-direction: column;
      gap: 5px;

      label {
        font-size: 0.76rem;
        font-weight: 700;
        color: var(--md-sys-color-on-surface-variant);
      }

      input {
        border-radius: 12px;
        border: 1px solid var(--md-sys-color-outline-variant);
        background: var(--md-sys-color-surface-container);
        color: var(--md-sys-color-on-surface);
        padding: 9px 12px;
        font-size: 0.84rem;
        outline: none;
      }
    }

    .state-toggle {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 6px;

      button {
        border: 1px solid var(--md-sys-color-outline-variant);
        border-radius: 10px;
        padding: 8px;
        background: var(--md-sys-color-surface-container);
        color: var(--md-sys-color-on-surface);
        font-size: 0.78rem;
        font-weight: 700;
        cursor: pointer;

        &.active {
          border-color: var(--md-sys-color-primary);
          background: var(--md-sys-color-primary);
          color: var(--md-sys-color-on-primary);
        }

        &.worn.active {
          border-color: #22c55e;
          background: #22c55e;
          color: #052e16;
        }
      }
    }

    .no-outfits {
      padding: 24px 18px;
      text-align: center;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 10px;
    }

    .modal-footer {
      display: flex;
      justify-content: flex-end;
      gap: 8px;
      padding: 12px 18px 16px;
      border-top: 1px solid var(--md-sys-color-outline-variant);
    }

    .btn-primary,
    .btn-secondary {
      border: 0;
      border-radius: 12px;
      padding: 9px 16px;
      font-size: 0.82rem;
      font-weight: 700;
      cursor: pointer;
    }

    .btn-primary {
      background: var(--md-sys-color-primary);
      color: var(--md-sys-color-on-primary);

      &:disabled {
        opacity: 0.5;
        cursor: not-allowed;
      }
    }

    .btn-secondary {
      background: var(--md-sys-color-surface-container-high);
      color: var(--md-sys-color-on-surface);
    }
  `,
})
export class CalendarPanelComponent {
  protected readonly helper = inject(WardrobeHelper);
  private readonly router = inject(Router);

  protected readonly preselectedOutfit = signal<Outfit | null>(null);
  protected readonly assigningDay = signal<WeekDaySlot | null>(null);
  protected readonly selectedOutfitId = signal<string>('');
  protected readonly planNotes = signal<string>('');
  protected readonly planStatus = signal<ScheduleStatus>('planned');

  protected readonly weekDays = computed(() =>
    getWeekDays(this.helper.weekMonday(), formatLocalDate(new Date()))
  );

  protected readonly weekRangeLabel = computed(() => {
    const days = this.weekDays();
    if (days.length < 7) return '';
    const first = days[0];
    const last = days[6];
    return `${first.dayNum} ${first.monthShort} – ${last.dayNum} ${last.monthShort}`;
  });

  constructor() {
    effect(() => {
      const pending = this.helper.calendarOutfitToPlan();
      if (pending) {
        this.preselectedOutfit.set(pending);
        this.helper.calendarOutfitToPlan.set(null);
      }
    });
  }

  protected scheduleFor(dateStr: string): OutfitSchedule | undefined {
    return this.helper.schedulesByDate()[dateStr];
  }

  protected seasonLabel(season: keyof typeof WARDROBE_SEASON_LABELS): string {
    return WARDROBE_SEASON_LABELS[season] ?? season;
  }

  protected outfitThumbs(outfit: Outfit): string[] {
    const urls = outfit.items.slice(0, 4).map((i) => resolveGarmentImageUrl(i.garment?.image_url));
    while (urls.length < 4) urls.push('');
    return urls;
  }

  protected outfitSummaryText(outfit: Outfit): string {
    const grouped = groupOutfitItemsByZone(outfit.items);
    const parts: string[] = [];
    if (grouped.top.length > 0) {
      parts.push(grouped.top.map((t) => t.garment?.name).filter(Boolean).join(' + '));
    }
    if (grouped.pants?.garment) parts.push(grouped.pants.garment.name);
    if (grouped.shoes?.garment) parts.push(grouped.shoes.garment.name);
    return parts.join(' · ') || `${outfit.items.length} prendas`;
  }

  protected async onEmptyDayClick(day: WeekDaySlot): Promise<void> {
    const pre = this.preselectedOutfit();
    if (pre) {
      await this.helper.assignOutfitToDate(day.dateStr, {
        outfit_id: pre.id,
        status: 'planned',
      });
      this.preselectedOutfit.set(null);
      return;
    }
    this.openAssignModal(day, undefined);
  }

  protected openAssignModal(day: WeekDaySlot, existing?: OutfitSchedule): void {
    this.assigningDay.set(day);
    this.selectedOutfitId.set(
      existing?.outfit_id ?? this.preselectedOutfit()?.id ?? this.helper.outfits()[0]?.id ?? ''
    );
    this.planNotes.set(existing?.notes ?? '');
    this.planStatus.set(existing?.status ?? 'planned');
  }

  protected closeAssignModal(): void {
    this.assigningDay.set(null);
  }

  protected async confirmAssign(): Promise<void> {
    const day = this.assigningDay();
    const outfitId = this.selectedOutfitId();
    if (!day || !outfitId) return;

    await this.helper.assignOutfitToDate(day.dateStr, {
      outfit_id: outfitId,
      status: this.planStatus(),
      notes: this.planNotes().trim(),
    });
    this.preselectedOutfit.set(null);
    this.closeAssignModal();
  }

  protected async removePlan(dateStr: string): Promise<void> {
    await this.helper.removeSchedule(dateStr);
  }

  protected openInStudio(outfit: Outfit): void {
    this.helper.studioOutfitToLoad.set(outfit);
    void this.router.navigate(['/wardrobe/studio']);
  }

  protected goToStudio(): void {
    this.closeAssignModal();
    void this.router.navigate(['/wardrobe/studio']);
  }

  protected onBackdropClick(event: MouseEvent): void {
    if (event.target === event.currentTarget) {
      this.closeAssignModal();
    }
  }
}
