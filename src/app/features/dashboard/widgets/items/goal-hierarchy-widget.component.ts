import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TacticalGoalsHelper } from '../../../finance/logic/tactical-goals-helper';

@Component({
  selector: 'app-goal-hierarchy-widget',
  imports: [RouterLink],
  template: `
    <div class="w-card">
      <div class="w-head">
        <div class="w-title-wrap">
          <span class="material-symbols-outlined w-icon">account_tree</span>
          <div>
            <h3>Árbol Jerárquico</h3>
            <span class="w-sub">HU 4.4 · Cobertura Anual → Mensual</span>
          </div>
        </div>
        <a routerLink="/rituals/hierarchy" class="w-link">Árbol</a>
      </div>

      @if (nodes().length > 0) {
        <div class="kpi-row">
          <div class="kpi">
            <span class="kpi-label">Con cobertura</span>
            <strong>{{ coveredCount() }} / {{ nodes().length }}</strong>
          </div>
          <div class="kpi">
            <span class="kpi-label">Huérfanas</span>
            <strong [class.warn]="orphanNodes().length > 0">{{ orphanNodes().length }}</strong>
          </div>
        </div>

        @if (orphanNodes().length > 0) {
          <div class="orphan-box">
            <span class="orphan-kicker">Sin meta mensual este mes:</span>
            @for (node of orphanNodes().slice(0, 2); track node.annualGoalId) {
              <span class="orphan-item">• {{ node.annualGoalTitle }}</span>
            }
          </div>
        }
      } @else {
        <p class="w-empty">Todavía no hay metas anuales vinculadas para este período.</p>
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
    .kpi-row { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
    .kpi {
      background: var(--md-sys-color-surface-container);
      border: 1px solid var(--md-sys-color-outline-variant);
      border-radius: 12px; padding: 10px; display: flex; flex-direction: column; gap: 2px;
      strong { font-size: 1.05rem; font-weight: 800; &.warn { color: #fbbf24; } }
    }
    .kpi-label { font-size: 0.72rem; color: var(--md-sys-color-on-surface-variant); }
    .orphan-box {
      display: flex; flex-direction: column; gap: 3px;
      background: rgba(245, 158, 11, 0.1); border: 1px solid rgba(245, 158, 11, 0.3);
      border-radius: 12px; padding: 8px 10px; font-size: 0.76rem;
    }
    .orphan-kicker { font-weight: 700; color: #fbbf24; }
    .orphan-item { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .w-empty { margin: 0; font-size: 0.82rem; color: var(--md-sys-color-on-surface-variant); }
  `,
})
export class GoalHierarchyWidgetComponent {
  private readonly tacticalHelper = inject(TacticalGoalsHelper);

  protected readonly nodes = this.tacticalHelper.hierarchyNodes;
  protected readonly orphanNodes = computed(() => this.nodes().filter((n) => n.isOrphan));
  protected readonly coveredCount = computed(() => this.nodes().filter((n) => !n.isOrphan).length);
}
