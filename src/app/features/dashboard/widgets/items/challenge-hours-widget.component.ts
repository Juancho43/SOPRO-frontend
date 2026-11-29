import { Component, computed, DestroyRef, effect, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import {
  ChallengeDashboardDetail,
  ChallengeDashboardService,
} from '../../../challenges/logic/challenge-dashboard.service';
import { ChallengeHelper } from '../../../challenges/logic/challenge-helper';

@Component({
  selector: 'app-challenge-hours-widget',
  imports: [RouterLink],
  template: `
    <div class="w-card">
      <div class="w-head">
        <div class="w-title-wrap">
          <span class="material-symbols-outlined w-icon">schedule</span>
          <div>
            <h3>Horas en Reto</h3>
            <span class="w-sub">HU 4.6 · Focusmate + Manual</span>
          </div>
        </div>
        @if (selectedChallengeId(); as cid) {
          <a [routerLink]="['/challenges', cid]" class="w-link">Detalle</a>
        }
      </div>

      @if (activeChallenges().length > 0) {
        <select
          class="ch-select"
          aria-label="Seleccionar reto activo"
          [value]="selectedChallengeId()"
          (change)="onSelectChallenge($event)"
        >
          @for (ch of activeChallenges(); track ch.id) {
            <option [value]="ch.id">{{ ch.title }}</option>
          }
        </select>

        @if (dashboard(); as d) {
          <div class="kpi-grid">
            <div class="kpi">
              <span class="kpi-label">Horas Totales</span>
              <strong class="accent">{{ d.timeMetrics.totalHoursFormatted }}</strong>
            </div>
            <div class="kpi">
              <span class="kpi-label">Metas Vinculadas</span>
              <strong>{{ d.completionPercent }}% ({{ d.linkedGoals.length }})</strong>
            </div>
          </div>
          <div class="split-row">
            <span>Focusmate: {{ formatMins(d.timeMetrics.focusmateMinutes) }}</span>
            <span>Manual: {{ formatMins(d.timeMetrics.manualMinutes) }}</span>
          </div>
        } @else {
          <p class="w-empty">Cargando métricas del reto...</p>
        }
      } @else {
        <p class="w-empty">Creá un reto activo para medir horas dedicadas y metas vinculadas.</p>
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
    .ch-select {
      width: 100%; border-radius: 10px; padding: 7px 10px; font-size: 0.82rem; font-weight: 600;
      background: var(--md-sys-color-surface-container);
      color: var(--md-sys-color-on-surface);
      border: 1px solid var(--md-sys-color-outline-variant);
    }
    .kpi-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
    .kpi {
      background: var(--md-sys-color-surface-container);
      border: 1px solid var(--md-sys-color-outline-variant);
      border-radius: 12px; padding: 10px; display: flex; flex-direction: column; gap: 2px;
      strong { font-size: 1rem; font-weight: 800; &.accent { color: var(--md-sys-color-primary); } }
    }
    .kpi-label { font-size: 0.72rem; color: var(--md-sys-color-on-surface-variant); }
    .split-row {
      display: flex; justify-content: space-between; font-size: 0.74rem;
      color: var(--md-sys-color-on-surface-variant);
    }
    .w-empty { margin: 0; font-size: 0.82rem; color: var(--md-sys-color-on-surface-variant); }
  `,
})
export class ChallengeHoursWidgetComponent {
  private readonly challengeHelper = inject(ChallengeHelper);
  private readonly dashboardService = inject(ChallengeDashboardService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly activeChallenges = computed(() =>
    this.challengeHelper.challenges().filter((c) => c.status === 'ACTIVE')
  );
  protected readonly manualSelectedId = signal<string>('');
  protected readonly selectedChallengeId = computed(
    () => this.manualSelectedId() || this.activeChallenges()[0]?.id || ''
  );
  protected readonly dashboard = signal<ChallengeDashboardDetail | null>(null);

  constructor() {
    effect(() => {
      const id = this.selectedChallengeId();
      if (!id) {
        this.dashboard.set(null);
        return;
      }
      this.dashboardService
        .getChallengeDashboard(id)
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe({
          next: (res) => this.dashboard.set(res),
          error: () => this.dashboard.set(null),
        });
    });
  }

  protected onSelectChallenge(event: Event): void {
    this.manualSelectedId.set((event.target as HTMLSelectElement).value);
  }

  protected formatMins(mins: number): string {
    const h = Math.round((mins / 60) * 10) / 10;
    return `${h} h`;
  }
}
