import { Component, computed, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { TacticalGoalsHelper } from '../../../finance/logic/tactical-goals-helper';
import { DailyGoalViewModel } from '../../../finance/logic/tactical-goals.model';
import { HabitWithStreak } from '../../../streak/logic/Habit';
import { HabitHTTP } from '../../../streak/logic/habit-http';

@Component({
  selector: 'app-habit-goal-sync-widget',
  imports: [RouterLink],
  template: `
    <div class="w-card">
      <div class="w-head">
        <div class="w-title-wrap">
          <span class="material-symbols-outlined w-icon">sync</span>
          <div>
            <h3>Sincronía Metas ↔ Hábitos</h3>
            <span class="w-sub">HU 4.7 · Auto-marcado de racha</span>
          </div>
        </div>
        <a routerLink="/rituals/daily" class="w-link">Hoy</a>
      </div>

      @if (toast(); as msg) {
        <div class="sync-toast" role="status">{{ msg }}</div>
      }

      @if (linkedGoals().length > 0) {
        <div class="sync-list">
          @for (goal of linkedGoals(); track goal.id) {
            <button
              type="button"
              class="sync-row"
              [class.done]="goal.isCompleted"
              (click)="toggleGoal(goal)"
            >
              <span class="material-symbols-outlined check-icon">
                {{ goal.isCompleted ? 'check_circle' : 'radio_button_unchecked' }}
              </span>
              <span class="sync-info">
                <span class="sync-title">{{ goal.title }}</span>
                <span class="sync-habit">🔥 {{ habitName(goal.habitId) }}</span>
              </span>
            </button>
          }
        </div>
      } @else {
        <p class="w-empty">No tenés metas diarias de hoy vinculadas a un hábito todavía.</p>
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
    .sync-toast {
      font-size: 0.76rem; font-weight: 600; padding: 7px 10px; border-radius: 10px;
      background: var(--md-sys-color-primary-container);
      color: var(--md-sys-color-on-primary-container);
    }
    .sync-list { display: flex; flex-direction: column; gap: 6px; }
    .sync-row {
      display: flex; align-items: center; gap: 8px; width: 100%; text-align: left;
      background: var(--md-sys-color-surface-container);
      border: 1px solid var(--md-sys-color-outline-variant);
      border-radius: 12px; padding: 8px 10px; color: inherit; cursor: pointer;
      &.done { opacity: 0.68; .check-icon { color: var(--md-sys-color-primary); } }
    }
    .check-icon { font-size: 18px; color: var(--md-sys-color-outline); flex-shrink: 0; }
    .sync-info { min-width: 0; display: flex; flex-direction: column; gap: 1px; }
    .sync-title { font-size: 0.84rem; font-weight: 600; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .sync-habit { font-size: 0.72rem; color: var(--md-sys-color-primary); font-weight: 600; }
    .w-empty { margin: 0; font-size: 0.82rem; color: var(--md-sys-color-on-surface-variant); }
  `,
})
export class HabitGoalSyncWidgetComponent implements OnInit {
  private readonly tacticalHelper = inject(TacticalGoalsHelper);
  private readonly habitHttp = inject(HabitHTTP);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly habits = signal<HabitWithStreak[]>([]);
  protected readonly toast = signal<string | null>(null);

  protected readonly linkedGoals = computed(() =>
    this.tacticalHelper
      .todayDailyGoals()
      .filter((g) => Boolean(g.habitId))
      .slice(0, 4)
  );

  ngOnInit(): void {
    this.habitHttp
      .listHabits()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (list) => this.habits.set(list ?? []),
        error: () => this.habits.set([]),
      });
  }

  protected habitName(habitId?: string): string {
    if (!habitId) return 'Hábito';
    return this.habits().find((h) => h.id === habitId)?.name ?? 'Hábito vinculado';
  }

  protected toggleGoal(goal: DailyGoalViewModel): void {
    this.tacticalHelper
      .toggleDailyGoal(goal.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((res) => {
        const sync = res.habit_sync ?? res.habitSync;
        const msg = sync?.toast_message ?? sync?.toastMessage;
        if (msg) {
          this.toast.set(msg);
          setTimeout(() => this.toast.set(null), 3500);
        }
      });
  }
}
