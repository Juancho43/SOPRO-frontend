import { Component, inject, Signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { MatTabsModule } from '@angular/material/tabs';
import { ActivatedRoute, NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { filter, map, startWith } from 'rxjs';
import { FinanceHelper } from '../logic/finance-helper';
import { MonthSelectorComponent } from '../month-selector/month-selector.component';

@Component({
  selector: 'app-view',
  imports: [MatTabsModule, RouterOutlet, MonthSelectorComponent],
  templateUrl: './view.html',
  styleUrl: './view.scss',
})
export class View {
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  private financeHelper = inject(FinanceHelper);

  private readonly childRoutes = ['budget', 'goals'] as const;

  protected readonly periodLabel = this.financeHelper.periodLabel;
  protected readonly isCurrentMonth = this.financeHelper.isCurrentMonth;
  protected readonly isUsingLocalFallback = this.financeHelper.isUsingLocalFallback;

  protected readonly activeTabIndex: Signal<number> = toSignal(
    this.router.events.pipe(
      filter((event): event is NavigationEnd => event instanceof NavigationEnd),
      map((event) => this.getTabIndex(event.urlAfterRedirects)),
      startWith(this.getTabIndex(this.router.url))
    ),
    { initialValue: 0 }
  );

  private getTabIndex(url: string): number {
    if (url.includes('/finances/goals')) return 1;
    return 0;
  }

  protected onTabChange(event: { index: number }): void {
    const target = this.childRoutes[event.index] ?? 'budget';
    this.router.navigate([target], { relativeTo: this.route });
  }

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
