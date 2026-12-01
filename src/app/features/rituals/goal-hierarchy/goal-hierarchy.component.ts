import { Component, computed, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { DialogHelper } from '../../../core/helpers/dialog-helper';
import { FinanceHelper } from '../../finance/logic/finance-helper';
import { TacticalGoalsHelper } from '../../finance/logic/tactical-goals-helper';
import { HierarchyStatusFilter } from '../../finance/logic/tactical-goals.model';
import { MonthSelectorComponent } from '../../finance/month-selector/month-selector.component';
import {
  MonthlyGoalFormComponent,
  MonthlyGoalFormData,
} from '../../finance/monthly-goal-form/monthly-goal-form.component';

@Component({
  selector: 'app-goal-hierarchy',
  imports: [MonthSelectorComponent],
  templateUrl: './goal-hierarchy.component.html',
  styleUrl: './goal-hierarchy.component.scss',
})
export class GoalHierarchyComponent {
  private financeHelper = inject(FinanceHelper);
  private tacticalHelper = inject(TacticalGoalsHelper);
  private dialogHelper = inject(DialogHelper);
  private destroyRef = inject(DestroyRef);

  protected readonly periodLabel = this.financeHelper.periodLabel;
  protected readonly isCurrentMonth = this.financeHelper.isCurrentMonth;
  protected readonly nodes = this.tacticalHelper.hierarchyNodes;
  protected readonly statusFilter = this.tacticalHelper.hierarchyStatusFilter;
  protected readonly totalDeepWorkFormatted = this.tacticalHelper.totalDeepWorkFormatted;

  protected readonly expandedAnnualIds = signal<Set<string>>(new Set(['1', '2', '3']));
  protected readonly addingDailyForMonthlyId = signal<string | null>(null);
  protected readonly inlineDailyTitle = signal('');

  protected readonly orphanCount = computed(
    () => this.nodes().filter((n) => n.isOrphan).length
  );

  protected readonly visibleNodes = computed(() => {
    const filter = this.statusFilter();
    if (filter === 'ALL') return this.nodes();
    return this.nodes().filter((n) => n.monthlyGoals.length > 0);
  });

  protected setStatusFilter(filter: HierarchyStatusFilter): void {
    this.tacticalHelper.hierarchyStatusFilter.set(filter);
  }

  protected isExpanded(annualId: string): boolean {
    return this.expandedAnnualIds().has(annualId);
  }

  protected toggleAnnualNode(annualId: string): void {
    this.expandedAnnualIds.update((set) => {
      const next = new Set(set);
      if (next.has(annualId)) next.delete(annualId);
      else next.add(annualId);
      return next;
    });
  }

  protected openCreateMonthlyGoal(annualGoalId: string): void {
    const data: MonthlyGoalFormData = {
      mode: 'create',
      preselectedAnnualGoalId: annualGoalId,
    };
    const dialogRef = this.dialogHelper.open(MonthlyGoalFormComponent, { data });
    dialogRef
      .afterClosed()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => {
        this.tacticalHelper.reloadAll();
      });
  }

  protected openInlineDaily(monthlyGoalId: string): void {
    this.addingDailyForMonthlyId.set(monthlyGoalId);
    this.inlineDailyTitle.set('');
  }

  protected onInlineDailyInput(event: Event): void {
    this.inlineDailyTitle.set((event.target as HTMLInputElement).value);
  }

  protected submitInlineDaily(monthlyGoalId: string): void {
    const title = this.inlineDailyTitle().trim();
    if (title.length < 2) return;
    this.tacticalHelper
      .createDailyGoal({
        date: this.tacticalHelper.selectedDate(),
        title,
        monthlyGoalId,
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => {
        this.addingDailyForMonthlyId.set(null);
        this.inlineDailyTitle.set('');
      });
  }

  protected toggleDaily(dailyId: string): void {
    this.tacticalHelper
      .toggleDailyGoal(dailyId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe();
  }

  protected getStatusLabel(status: string): string {
    if (status === 'ACHIEVED') return 'Logrado';
    if (status === 'IN_PROGRESS') return 'En Progreso';
    return 'Pendiente';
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
