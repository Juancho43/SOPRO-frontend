import { Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { formatMoney } from '../logic/finance-engine';
import { FinanceHelper } from '../logic/finance-helper';

@Component({
  selector: 'app-finance-dashboard-card',
  imports: [],
  templateUrl: './finance-dashboard-card.component.html',
  styleUrl: './finance-dashboard-card.component.scss',
})
export class FinanceDashboardCardComponent {
  private financeHelper = inject(FinanceHelper);
  private router = inject(Router);

  protected readonly summary = this.financeHelper.budgetSummary;
  protected readonly goalsStats = this.financeHelper.goalsStats;
  protected readonly periodLabel = this.financeHelper.periodLabel;
  protected readonly currency = this.financeHelper.displayCurrency;

  protected formatAmount(amount: number): string {
    return formatMoney(amount, this.currency());
  }

  protected openBudget(): void {
    this.router.navigate(['/finances/budget']);
  }

  protected openGoals(): void {
    this.router.navigate(['/rituals'], { fragment: 'monthly-goals' });
  }
}
