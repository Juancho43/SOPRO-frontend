import { Component, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { DailyRitual } from '../../../rituals/logic/DailyRitual';
import { RitualHttp } from '../../../rituals/logic/ritual-http';

function shiftDaysIso(daysOffset: number): string {
  const d = new Date(Date.now() + daysOffset * 86400000);
  const offset = d.getTimezoneOffset() * 60000;
  return new Date(d.getTime() - offset).toISOString().split('T')[0];
}

@Component({
  selector: 'app-ritual-history-widget',
  imports: [RouterLink],
  template: `
    <div class="w-card">
      <div class="w-head">
        <div class="w-title-wrap">
          <span class="material-symbols-outlined w-icon">history</span>
          <div>
            <h3>Historial de Rituales</h3>
            <span class="w-sub">HU 1.4 · {{ selectedDate() }}</span>
          </div>
        </div>
        <a routerLink="/rituals/ritual" class="w-link">Calendario</a>
      </div>

      <div class="date-nav">
        <button type="button" class="nav-btn" aria-label="Día anterior" (click)="shiftDay(-1)">
          <span class="material-symbols-outlined">chevron_left</span>
        </button>
        <span class="date-pill">{{ daysAgoLabel() }}</span>
        <button
          type="button"
          class="nav-btn"
          aria-label="Día siguiente"
          [disabled]="dayOffset() >= -1"
          (click)="shiftDay(1)"
        >
          <span class="material-symbols-outlined">chevron_right</span>
        </button>
      </div>

      @if (loading()) {
        <p class="w-empty">Consultando entrada...</p>
      } @else if (ritual(); as r) {
        <div class="entry-box">
          @if (r.grateful_for) {
            <p class="gratitude">“{{ r.grateful_for }}”</p>
          }
          <span class="goals-count">{{ r.goals.length }} metas registradas</span>
        </div>
      } @else {
        <p class="w-empty">No hay ritual registrado para {{ selectedDate() }}.</p>
      }
    </div>
  `,
  styles: `
    .w-card { display: flex; flex-direction: column; gap: 10px; color: var(--md-sys-color-on-surface); }
    .w-head { display: flex; align-items: center; justify-content: space-between; }
    .w-title-wrap {
      display: flex; align-items: center; gap: 10px;
      h3 { margin: 0; font-size: 0.96rem; font-weight: 700; }
    }
    .w-icon { color: var(--md-sys-color-primary); font-size: 22px; }
    .w-sub { font-size: 0.74rem; color: var(--md-sys-color-on-surface-variant); }
    .w-link { font-size: 0.76rem; font-weight: 600; color: var(--md-sys-color-primary); text-decoration: none; }
    .date-nav {
      display: flex; align-items: center; justify-content: space-between;
      background: var(--md-sys-color-surface-container);
      border: 1px solid var(--md-sys-color-outline-variant);
      border-radius: 12px; padding: 4px 8px;
    }
    .nav-btn {
      display: inline-flex; align-items: center; justify-content: center;
      width: 28px; height: 28px; border-radius: 999px; border: none;
      background: transparent; color: var(--md-sys-color-on-surface); cursor: pointer;
      &:disabled { opacity: 0.35; cursor: not-allowed; }
    }
    .date-pill { font-size: 0.8rem; font-weight: 600; }
    .entry-box {
      background: var(--md-sys-color-surface-container);
      border: 1px solid var(--md-sys-color-outline-variant);
      border-radius: 12px; padding: 10px 12px;
      display: flex; flex-direction: column; gap: 6px;
    }
    .gratitude {
      margin: 0; font-size: 0.84rem; font-style: italic;
      display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden;
    }
    .goals-count { font-size: 0.74rem; color: var(--md-sys-color-primary); font-weight: 600; }
    .w-empty { margin: 0; font-size: 0.82rem; color: var(--md-sys-color-on-surface-variant); }
  `,
})
export class RitualHistoryWidgetComponent implements OnInit {
  private readonly ritualHttp = inject(RitualHttp);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly dayOffset = signal(-1);
  protected readonly selectedDate = signal(shiftDaysIso(-1));
  protected readonly ritual = signal<DailyRitual | null>(null);
  protected readonly loading = signal(true);

  ngOnInit(): void {
    this.fetchEntry();
  }

  protected daysAgoLabel(): string {
    const off = this.dayOffset();
    if (off === -1) return 'Ayer';
    return `Hace ${Math.abs(off)} días`;
  }

  protected shiftDay(delta: number): void {
    const next = Math.min(-1, this.dayOffset() + delta);
    this.dayOffset.set(next);
    this.selectedDate.set(shiftDaysIso(next));
    this.fetchEntry();
  }

  private fetchEntry(): void {
    this.loading.set(true);
    this.ritualHttp
      .getRitualByDate(this.selectedDate())
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (r) => {
          this.ritual.set(r ?? null);
          this.loading.set(false);
        },
        error: () => {
          this.ritual.set(null);
          this.loading.set(false);
        },
      });
  }
}
