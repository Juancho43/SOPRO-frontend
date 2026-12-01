import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TacticalGoalsHelper } from '../../../finance/logic/tactical-goals-helper';

@Component({
  selector: 'app-focusmate-deep-work-widget',
  imports: [RouterLink],
  template: `
    <div class="w-card">
      <div class="w-head">
        <div class="w-title-wrap">
          <span class="material-symbols-outlined w-icon">timer</span>
          <div>
            <h3>Tiempo Deep Work</h3>
            <span class="w-sub">HU 4.5 · Focusmate invertido en metas</span>
          </div>
        </div>
        <span class="total-pill">{{ totalFormatted() }}</span>
      </div>

      @if (topNodes().length > 0) {
        <div class="dw-list">
          @for (node of topNodes(); track node.annualGoalId) {
            <div class="dw-row">
              <span class="dw-title">{{ node.annualGoalTitle }}</span>
              <span class="dw-hours">{{ node.totalHoursFormatted }}</span>
            </div>
          }
        </div>
      } @else {
        <p class="w-empty">Vinculá tus sesiones de Focusmate a metas diarias para ver el acumulado aquí.</p>
      }

      <div class="w-foot">
        <a routerLink="/rituals/hierarchy" class="w-link">Ver desglose por meta</a>
      </div>
    </div>
  `,
  styles: `
    .w-card { display: flex; flex-direction: column; gap: 10px; color: var(--md-sys-color-on-surface); }
    .w-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
    .w-title-wrap {
      display: flex; align-items: center; gap: 10px;
      h3 { margin: 0; font-size: 0.96rem; font-weight: 700; }
    }
    .w-icon { color: var(--md-sys-color-primary); font-size: 22px; }
    .w-sub { font-size: 0.74rem; color: var(--md-sys-color-on-surface-variant); }
    .total-pill {
      padding: 4px 10px; border-radius: 999px; font-size: 0.78rem; font-weight: 800;
      background: var(--md-sys-color-primary-container);
      color: var(--md-sys-color-on-primary-container);
    }
    .dw-list { display: flex; flex-direction: column; gap: 6px; }
    .dw-row {
      display: flex; justify-content: space-between; align-items: center; gap: 8px;
      background: var(--md-sys-color-surface-container);
      border: 1px solid var(--md-sys-color-outline-variant);
      border-radius: 12px; padding: 8px 10px; font-size: 0.82rem;
    }
    .dw-title { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-weight: 600; }
    .dw-hours { font-weight: 700; color: var(--md-sys-color-primary); flex-shrink: 0; }
    .w-foot { display: flex; justify-content: flex-end; }
    .w-link { font-size: 0.76rem; font-weight: 600; color: var(--md-sys-color-primary); text-decoration: none; }
    .w-empty { margin: 0; font-size: 0.82rem; color: var(--md-sys-color-on-surface-variant); }
  `,
})
export class FocusmateDeepWorkWidgetComponent {
  private readonly tacticalHelper = inject(TacticalGoalsHelper);

  protected readonly totalFormatted = this.tacticalHelper.totalDeepWorkFormatted;
  protected readonly topNodes = computed(() =>
    [...this.tacticalHelper.hierarchyNodes()]
      .filter((n) => n.totalMinutes > 0)
      .sort((a, b) => b.totalMinutes - a.totalMinutes)
      .slice(0, 3)
  );
}
