import { Component, computed, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';
import { FinanceHelper } from '../../finance/logic/finance-helper';
import { TacticalGoalsHelper } from '../../finance/logic/tactical-goals-helper';
import { DailyGoalViewModel, getMonthlyGoalColor } from '../../finance/logic/tactical-goals.model';
import { HabitWithStreak } from '../../streak/logic/Habit';
import { HabitHTTP } from '../../streak/logic/habit-http';
import { StreakCelebrationState } from '../../streak/streak-celebration/streak-celebration';

@Component({
  selector: 'app-daily-goals',
  imports: [],
  templateUrl: './daily-goals.component.html',
  styleUrl: './daily-goals.component.scss',
})
export class DailyGoalsComponent implements OnInit {
  private tacticalHelper = inject(TacticalGoalsHelper);
  private financeHelper = inject(FinanceHelper);
  private habitHttp = inject(HabitHTTP);
  private router = inject(Router);
  private destroyRef = inject(DestroyRef);

  protected readonly selectedDate = this.tacticalHelper.selectedDate;
  protected readonly dailyGoals = this.tacticalHelper.dailyGoalsForSelectedDate;
  protected readonly monthlyGoals = this.financeHelper.goals;
  protected readonly activeHabits = signal<HabitWithStreak[]>([]);
  protected readonly totalDeepWorkFormatted = this.tacticalHelper.totalDeepWorkFormatted;

  ngOnInit(): void {
    this.habitHttp
      .listHabits()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((habits) => this.activeHabits.set(habits.filter((h) => !h.archived)));
  }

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

  protected reassignHabit(goal: DailyGoalViewModel, event: Event): void {
    const nextHabitId = (event.target as HTMLSelectElement).value || null;
    this.tacticalHelper
      .updateDailyGoal(goal.id, { habitId: nextHabitId })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe();
  }

  protected addDailyGoal(): void {
    const title = this.draftTitle().trim();
    if (title.length < 2) return;

    const monthlyGoalId = this.draftMonthlyGoalId() || undefined;
    const habitId = this.draftHabitId() || undefined;
    this.tacticalHelper
      .createDailyGoal({
        date: this.selectedDate(),
        title,
        monthlyGoalId,
        habitId,
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => {
        this.draftTitle.set('');
        this.draftHabitId.set('');
      });
  }

  protected toggleGoal(goal: DailyGoalViewModel): void {
    const wasCompleted = goal.isCompleted;
    this.tacticalHelper
      .toggleDailyGoal(goal.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((res) => {
        const resAny = res as Record<string, any>;
        const updatedGoal = resAny['daily_goal'] ?? resAny['dailyGoal'];
        const isNowCompleted = Boolean(
          updatedGoal?.is_completed ?? updatedGoal?.isCompleted ?? !wasCompleted
        );
        const sync = (res.habit_sync ?? res.habitSync) as Record<string, any> | undefined;
        const reverted = Boolean(sync?.['reverted']);

        if (!wasCompleted && isNowCompleted && !reverted && (sync || goal.habitId)) {
          const habit = this.activeHabits().find((h) => h.id === goal.habitId);
          const habitName =
            sync?.['habit_name'] ?? sync?.['habitName'] ?? habit?.name ?? 'Hábito';
          const currentStreak = Number(
            sync?.['current_streak'] ?? sync?.['currentStreak'] ?? habit?.currentStreak ?? 1
          );
          const unlockedTrophies = (sync?.['unlocked_trophies'] ??
            sync?.['unlockedTrophies'] ??
            []) as string[];
          const state: StreakCelebrationState = {
            habitName,
            currentStreak: Math.max(1, currentStreak),
            goalTitle: goal.title,
            unlockedTrophies,
            returnUrl: '/rituals/daily',
          };
          this.router.navigate(['/streaks/celebration'], { state });
          return;
        }

        const toast = sync?.['toast_message'] ?? sync?.['toastMessage'];
        const updated =
          sync?.['auto_marked'] ??
          sync?.['autoMarked'] ??
          reverted ??
          sync?.['habit_updated'] ??
          sync?.['habitUpdated'];
        if (toast) {
          this.showToast(toast);
        } else if (updated) {
          const name = sync?.['habit_name'] ?? sync?.['habitName'] ?? 'hábito';
          const streak = sync?.['current_streak'] ?? sync?.['currentStreak'];
          const msg = reverted
            ? `↩️ Racha de ${name} revertida${streak !== undefined ? ` (${streak} días)` : ''}`
            : `✅ Meta cumplida y racha de ${name} actualizada${streak !== undefined ? ` (🔥 ${streak} días)` : ''}`;
          this.showToast(msg);
        }
      });
  }

  private showToast(message: string): void {
    this.habitToastMessage.set(message);
    setTimeout(() => this.habitToastMessage.set(null), 4000);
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
