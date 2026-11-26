import { Component, computed, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FinanceHelper } from '../../finance/logic/finance-helper';
import {
  HabitGoalSyncMockService,
  HabitOption,
} from '../../finance/logic/habit-goal-sync-mock.service';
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
  private habitSync = inject(HabitGoalSyncMockService);
  private destroyRef = inject(DestroyRef);

  protected readonly selectedDate = this.tacticalHelper.selectedDate;
  protected readonly dailyGoals = this.tacticalHelper.dailyGoalsForSelectedDate;
  protected readonly monthlyGoals = this.financeHelper.goals;
  protected readonly activeHabits = this.habitSync.habitsSignal;
  protected readonly totalDeepWorkFormatted = this.tacticalHelper.totalDeepWorkFormatted;

  protected readonly draftTitle = signal('');
  protected readonly draftMonthlyGoalId = signal<string>('');
  protected readonly draftHabitId = signal<string>('');
  protected readonly habitToastMessage = signal<string | null>(null);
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

  protected onDraftHabitChange(event: Event): void {
    this.draftHabitId.set((event.target as HTMLSelectElement).value);
  }

  protected getHabitForGoal(goalId: string): HabitOption | null {
    return this.habitSync.getHabitForGoal(goalId);
  }

  protected reassignHabit(goal: DailyGoalViewModel, event: Event): void {
    const nextHabitId = (event.target as HTMLSelectElement).value || null;
    this.habitSync.linkDailyGoalToHabit(goal, nextHabitId);
  }

  protected addDailyGoal(): void {
    const title = this.draftTitle().trim();
    if (title.length < 2) return;

    const monthlyGoalId = this.draftMonthlyGoalId() || undefined;
    const habitId = this.draftHabitId() || null;
    this.tacticalHelper
      .createDailyGoal({
        date: this.selectedDate(),
        title,
        monthlyGoalId,
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((created) => {
        if (habitId && created?.id) {
          this.habitSync.linkDailyGoalToHabit(
            {
              id: created.id,
              title: created.title,
              date: created.date,
              isCompleted: false,
              monthlyGoalId,
            },
            habitId
          );
        }
        this.draftTitle.set('');
        this.draftHabitId.set('');
      });
  }

  protected toggleGoal(goal: DailyGoalViewModel): void {
    const nextCompleted = !goal.isCompleted;
    this.tacticalHelper
      .toggleDailyGoal(goal.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => {
        const sync = this.habitSync.syncOnDailyGoalToggled({
          id: goal.id,
          title: goal.title,
          date: goal.date,
          isCompleted: nextCompleted,
          monthlyGoalId: goal.monthlyGoalId,
          monthlyGoalTitle: goal.monthlyGoalTitle,
        });
        if (sync.toastMessage) {
          this.habitToastMessage.set(sync.toastMessage);
          setTimeout(() => this.habitToastMessage.set(null), 4000);
        }
      });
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
