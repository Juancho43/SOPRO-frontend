import { Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { FinanceHelper } from '../logic/finance-helper';
import { MonthSelectorComponent } from '../month-selector/month-selector.component';

@Component({
  selector: 'app-view',
  imports: [RouterOutlet, MonthSelectorComponent],
  templateUrl: './view.html',
  styleUrl: './view.scss',
})
export class View {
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
