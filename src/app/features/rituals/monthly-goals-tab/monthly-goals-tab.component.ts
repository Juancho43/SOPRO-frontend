import { Component, inject } from '@angular/core';
import { FinanceHelper } from '../../finance/logic/finance-helper';
import { MonthSelectorComponent } from '../../finance/month-selector/month-selector.component';
import { MonthlyGoalsComponent } from '../../finance/monthly-goals/monthly-goals.component';

@Component({
  selector: 'app-monthly-goals-tab',
  imports: [MonthSelectorComponent, MonthlyGoalsComponent],
  templateUrl: './monthly-goals-tab.component.html',
  styleUrl: './monthly-goals-tab.component.scss',
})
export class MonthlyGoalsTabComponent {
  private financeHelper = inject(FinanceHelper);

  protected readonly periodLabel = this.financeHelper.periodLabel;
  protected readonly isCurrentMonth = this.financeHelper.isCurrentMonth;

  protected onPreviousMonth(): void {
    this.financeHelper.previousMonth();
  }

  protected onNextMonth(): void {
    this.financeHelper.nextMonth();
  }

  protected onResetToday(): void {
    this.financeHelper.goToCurrentMonth();
  }
}
