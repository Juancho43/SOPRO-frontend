import { Component, computed, DestroyRef, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { FinanceHelper } from '../../../finance/logic/finance-helper';
import { MonthlyGoal, MonthlyGoalStatus } from '../../../finance/logic/finance.model';

const NEXT_STATUS: Record<MonthlyGoalStatus, MonthlyGoalStatus> = {
  PENDING: 'IN_PROGRESS',
  IN_PROGRESS: 'ACHIEVED',
  ACHIEVED: 'PENDING',
};

const STATUS_LABEL: Record<MonthlyGoalStatus, string> = {
  PENDING: 'Pendiente',
  IN_PROGRESS: 'En curso',
  ACHIEVED: 'Lograda',
};

@Component({
  selector: 'app-monthly-goals-widget',
  imports: [RouterLink],
  template: `
    <div class="w-card">
      <div class="w-head">
        <div class="w-title-wrap">
          <span class="material-symbols-outlined w-icon">calendar_view_month</span>
          <div>
            <h3>Metas Mensuales</h3>
            <span class="w-sub">
              HU 4.1 · {{ periodLabel() }} · {{ stats().achieved }}/{{ stats().total }} ({{ stats().completionPercent }}%)
            </span>
          </div>
        </div>
        <a routerLink="/rituals/goals" class="w-link">Panel</a>
      </div>

      <div class="progress-track">
        <div class="progress-fill" [style.width.%]="stats().completionPercent"></div>
      </div>

      @if (preview().length > 0) {
        <div class="mg-list">
          @for (goal of preview(); track goal.id) {
            <div class="mg-row">
              <span class="mg-title" [class.done]="goal.status === 'ACHIEVED'">{{ goal.title }}</span>
              <button
                type="button"
                class="status-pill"
                [class.in-progress]="goal.status === 'IN_PROGRESS'"
                [class.achieved]="goal.status === 'ACHIEVED'"
                [attr.aria-label]="'Cambiar estado de ' + goal.title"
                (click)="cycleStatus(goal)"
              >
                {{ labelFor(goal.status) }}
              </button>
            </div>
          }
        </div>
      } @else {
        <p class="w-empty">Todavía no creaste metas para {{ periodLabel() }}.</p>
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
    .progress-track { height: 6px; border-radius: 999px; background: var(--md-sys-color-surface-container-highest); overflow: hidden; }
    .progress-fill { height: 100%; background: var(--md-sys-color-primary); border-radius: 999px; transition: width 0.25s ease; }
    .mg-list { display: flex; flex-direction: column; gap: 6px; }
    .mg-row {
      display: flex; align-items: center; justify-content: space-between; gap: 8px;
      background: var(--md-sys-color-surface-container);
      border: 1px solid var(--md-sys-color-outline-variant);
      border-radius: 12px; padding: 8px 10px;
    }
    .mg-title {
      font-size: 0.84rem; font-weight: 600; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
      &.done { text-decoration: line-through; opacity: 0.65; }
    }
    .status-pill {
      flex-shrink: 0; border-radius: 999px; padding: 3px 9px; font-size: 0.7rem; font-weight: 700;
      border: 1px solid var(--md-sys-color-outline-variant);
      background: var(--md-sys-color-surface-container-high);
      color: var(--md-sys-color-on-surface-variant); cursor: pointer;
      &.in-progress { border-color: #f59e0b; color: #fbbf24; }
      &.achieved {
        background: var(--md-sys-color-primary-container);
        color: var(--md-sys-color-on-primary-container);
        border-color: var(--md-sys-color-primary);
      }
    }
    .w-empty { margin: 0; font-size: 0.82rem; color: var(--md-sys-color-on-surface-variant); }
  `,
})
export class MonthlyGoalsWidgetComponent {
  private readonly financeHelper = inject(FinanceHelper);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly periodLabel = this.financeHelper.periodLabel;
  protected readonly stats = this.financeHelper.goalsStats;
  protected readonly preview = computed(() => this.financeHelper.goals().slice(0, 4));

  protected labelFor(status: MonthlyGoalStatus): string {
    return STATUS_LABEL[status];
  }

  protected cycleStatus(goal: MonthlyGoal): void {
    this.financeHelper
      .updateMonthlyGoalStatus(goal.id, NEXT_STATUS[goal.status])
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe();
  }
}
