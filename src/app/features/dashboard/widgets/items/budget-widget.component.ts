import { CurrencyPipe } from '@angular/common';
import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { FinanceHelper } from '../../../finance/logic/finance-helper';

@Component({
  selector: 'app-budget-widget',
  imports: [RouterLink, CurrencyPipe],
  template: `
    <div class="w-card">
      <div class="w-head">
        <div class="w-title-wrap">
          <span class="material-symbols-outlined w-icon">account_balance_wallet</span>
          <div>
            <h3>Presupuesto y Equilibrio</h3>
            <span class="w-sub">HU 4.2 · {{ periodLabel() }}</span>
          </div>
        </div>
        <span class="solvency-pill" [class.deficit]="isDeficit()">
          {{ isDeficit() ? 'Déficit' : 'Solvente' }}
        </span>
      </div>

      <div class="kpi-grid">
        <div class="kpi">
          <span class="kpi-label">Balance Neto</span>
          <strong [class.neg]="summary().net_balance < 0">
            {{ summary().net_balance | currency: currency() : 'symbol-narrow' : '1.0-0' }}
          </strong>
        </div>
        <div class="kpi">
          <span class="kpi-label">Cobertura Fija</span>
          <strong>{{ breakEvenPercent() }}%</strong>
        </div>
      </div>

      <div class="flow-row">
        <span>Ingresos: {{ summary().total_income | currency: currency() : 'symbol-narrow' : '1.0-0' }}</span>
        <span>Egresos: {{ summary().total_expenses | currency: currency() : 'symbol-narrow' : '1.0-0' }}</span>
        <a routerLink="/finances" class="w-link">Abrir</a>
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
    .solvency-pill {
      font-size: 0.72rem; font-weight: 700; padding: 3px 10px; border-radius: 999px;
      background: rgba(34, 197, 94, 0.16); color: #4ade80; border: 1px solid rgba(34, 197, 94, 0.35);
      &.deficit {
        background: rgba(239, 68, 68, 0.16); color: #f87171; border-color: rgba(239, 68, 68, 0.4);
      }
    }
    .kpi-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
    .kpi {
      background: var(--md-sys-color-surface-container);
      border: 1px solid var(--md-sys-color-outline-variant);
      border-radius: 12px; padding: 10px; display: flex; flex-direction: column; gap: 2px;
      strong { font-size: 1.05rem; font-weight: 800; &.neg { color: #f87171; } }
    }
    .kpi-label { font-size: 0.72rem; color: var(--md-sys-color-on-surface-variant); }
    .flow-row {
      display: flex; align-items: center; justify-content: space-between; gap: 8px;
      font-size: 0.74rem; color: var(--md-sys-color-on-surface-variant);
    }
    .w-link { font-weight: 700; color: var(--md-sys-color-primary); text-decoration: none; }
  `,
})
export class BudgetWidgetComponent {
  private readonly financeHelper = inject(FinanceHelper);

  protected readonly periodLabel = this.financeHelper.periodLabel;
  protected readonly summary = this.financeHelper.budgetSummary;
  protected readonly currency = this.financeHelper.displayCurrency;
  protected readonly breakEvenPercent = computed(() =>
    Math.min(100, Math.round(this.financeHelper.breakEvenCoveragePercent()))
  );
  protected readonly isDeficit = computed(
    () => !this.summary().is_solvent || this.summary().net_balance < 0
  );
}
