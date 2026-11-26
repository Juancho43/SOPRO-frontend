import { Component, computed, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FinanceHelper } from '../../finance/logic/finance-helper';
import { TacticalGoalsHelper } from '../../finance/logic/tactical-goals-helper';
import { DailyGoalViewModel, getMonthlyGoalColor } from '../../finance/logic/tactical-goals.model';

@Component({
  selector: 'app-daily-goals',
  imports: [],
  templateUrl: './daily-goals.component.html',
  styleUrl: './daily-goals.component.scss',
})
export class DailyGoalsComponent {
  private tacticalHelper = inject(TacticalGoalsHelper);
  private financeHelper = inject(FinanceHelper);
  private destroyRef = inject(DestroyRef);

  protected readonly selectedDate = this.tacticalHelper.selectedDate;
  protected readonly dailyGoals = this.tacticalHelper.dailyGoalsForSelectedDate;
  protected readonly monthlyGoals = this.financeHelper.goals;
  protected readonly totalDeepWorkFormatted = this.tacticalHelper.totalDeepWorkFormatted;

  protected readonly draftTitle = signal('');
  protected readonly draftMonthlyGoalId = signal<string>('');
  protected readonly activeMonthlyFilter = signal<string>('ALL'); // 'ALL' | 'UNLINKED' | monthlyGoalId

  protected readonly completedCount = computed(
    () => this.dailyGoals().filter((g) => g.isCompleted).length
  );

  protected readonly completionPercent = computed(() => {
    const total = this.dailyGoals().length;
    return total === 0 ? 0 : Math.round((this.completedCount() / total) * 100);
  });

  protected readonly filteredGoals = computed<DailyGoalViewModel[]>(() => {
    const filter = this.activeMonthlyFilter();
    const list = this.dailyGoals();
    if (filter === 'ALL') return list;
    if (filter === 'UNLINKED') return list.filter((g) => !g.monthlyGoalId);
    return list.filter((g) => g.monthlyGoalId === filter);
  });

  protected getColor(monthlyGoalId: string): string {
    return getMonthlyGoalColor(monthlyGoalId);
  }

  protected onDraftTitleInput(event: Event): void {
    this.draftTitle.set((event.target as HTMLInputElement).value);
  }

  protected onDraftMonthlyChange(event: Event): void {
    this.draftMonthlyGoalId.set((event.target as HTMLSelectElement).value);
  }

  protected onQuickAddKeydown(event: KeyboardEvent): void {
    if (event.key === 'Enter') {
      event.preventDefault();
      this.addDailyGoal();
    }
  }

  protected addDailyGoal(): void {
    const title = this.draftTitle().trim();
    if (title.length < 2) return;

    const monthlyGoalId = this.draftMonthlyGoalId() || undefined;
    this.tacticalHelper
      .createDailyGoal({
        date: this.selectedDate(),
        title,
        monthlyGoalId,
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => {
        this.draftTitle.set('');
      });
  }

  protected toggleGoal(goal: DailyGoalViewModel): void {
    this.tacticalHelper
      .toggleDailyGoal(goal.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe();
  }

  protected reassignMonthlyGoal(goal: DailyGoalViewModel, event: Event): void {
    const nextId = (event.target as HTMLSelectElement).value;
    this.tacticalHelper
      .updateDailyGoal(goal.id, { monthlyGoalId: nextId || null })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe();
  }

  protected deleteGoal(id: string): void {
    this.tacticalHelper
      .deleteDailyGoal(id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe();
  }

  protected prevDay(): void {
    this.tacticalHelper.shiftSelectedDate(-1);
  }

  protected nextDay(): void {
    this.tacticalHelper.shiftSelectedDate(1);
  }

  protected goToday(): void {
    this.tacticalHelper.goToToday();
  }
}
