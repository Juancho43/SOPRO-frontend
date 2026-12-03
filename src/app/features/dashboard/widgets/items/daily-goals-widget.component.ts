import { Component, computed, DestroyRef, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router, RouterLink } from '@angular/router';
import { TacticalGoalsHelper } from '../../../finance/logic/tactical-goals-helper';
import { DailyGoalViewModel } from '../../../finance/logic/tactical-goals.model';
import { StreakCelebrationState } from '../../../streak/streak-celebration/streak-celebration';

@Component({
  selector: 'app-daily-goals-widget',
  imports: [RouterLink],
  template: `
    <div class="w-card">
      <div class="w-head">
        <div class="w-title-wrap">
          <span class="material-symbols-outlined w-icon">checklist</span>
          <div>
            <h3>Metas de Hoy</h3>
            <span class="w-sub">{{ completedCount() }}/{{ goals().length }} completadas</span>
          </div>
        </div>
        <a routerLink="/rituals/daily" class="w-link" aria-label="Ver todas las metas de hoy">
          Ver todo
        </a>
      </div>

      @if (goals().length > 0) {
        <div class="w-list">
          @for (goal of previewGoals(); track goal.id) {
            <button
              type="button"
              class="goal-row"
              [class.done]="goal.isCompleted"
              [attr.aria-pressed]="goal.isCompleted"
              (click)="toggleGoal(goal)"
            >
              <span class="material-symbols-outlined check-icon">
                {{ goal.isCompleted ? 'check_circle' : 'radio_button_unchecked' }}
              </span>
              <span class="goal-text">{{ goal.title }}</span>
            </button>
          }
          @if (remainingCount() > 0) {
            <a routerLink="/rituals/daily" class="more-link">
              +{{ remainingCount() }} más en Calendario
            </a>
          }
        </div>
      } @else {
        <p class="w-empty">Todavía no cargaste metas diarias para hoy.</p>
      }
    </div>
  `,
  styles: `
    .w-card {
      display: flex;
      flex-direction: column;
      gap: 12px;
      color: var(--md-sys-color-on-surface);
    }
    .w-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
    }
    .w-title-wrap {
      display: flex;
      align-items: center;
      gap: 10px;
      h3 {
        margin: 0;
        font-size: 0.96rem;
        font-weight: 700;
      }
    }
    .w-icon {
      color: var(--md-sys-color-primary);
      font-size: 22px;
    }
    .w-sub {
      font-size: 0.74rem;
      color: var(--md-sys-color-on-surface-variant);
    }
    .w-link {
      font-size: 0.76rem;
      font-weight: 600;
      color: var(--md-sys-color-primary);
      text-decoration: none;
    }
    .w-list {
      display: flex;
      flex-direction: column;
      gap: 6px;
    }
    .goal-row {
      display: flex;
      align-items: center;
      gap: 8px;
      width: 100%;
      text-align: left;
      background: var(--md-sys-color-surface-container);
      border: 1px solid var(--md-sys-color-outline-variant);
      border-radius: 12px;
      padding: 8px 10px;
      color: inherit;
      cursor: pointer;
      &.done {
        opacity: 0.65;
        .check-icon {
          color: var(--md-sys-color-primary);
        }
        .goal-text {
          text-decoration: line-through;
        }
      }
    }
    .check-icon {
      font-size: 18px;
      color: var(--md-sys-color-outline);
      flex-shrink: 0;
    }
    .goal-text {
      font-size: 0.84rem;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .more-link {
      font-size: 0.76rem;
      color: var(--md-sys-color-on-surface-variant);
      text-decoration: none;
      text-align: center;
      padding-top: 2px;
    }
    .w-empty {
      margin: 0;
      font-size: 0.82rem;
      color: var(--md-sys-color-on-surface-variant);
    }
  `,
})
export class DailyGoalsWidgetComponent {
  private readonly tacticalHelper = inject(TacticalGoalsHelper);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly goals = this.tacticalHelper.todayDailyGoals;
  protected readonly completedCount = computed(
    () => this.goals().filter((g) => g.isCompleted).length
  );
  protected readonly previewGoals = computed(() => this.goals().slice(0, 4));
  protected readonly remainingCount = computed(() => Math.max(0, this.goals().length - 4));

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
          const state: StreakCelebrationState = {
            habitName: sync?.['habit_name'] ?? sync?.['habitName'] ?? 'Hábito',
            currentStreak: Math.max(
              1,
              Number(sync?.['current_streak'] ?? sync?.['currentStreak'] ?? 1)
            ),
            goalTitle: goal.title,
            unlockedTrophies: (sync?.['unlocked_trophies'] ??
              sync?.['unlockedTrophies'] ??
              []) as string[],
            returnUrl: '/home',
          };
          this.router.navigate(['/streaks/celebration'], { state });
        }
      });
  }
}
