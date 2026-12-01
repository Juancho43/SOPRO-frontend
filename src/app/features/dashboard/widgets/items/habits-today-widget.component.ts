import { Component, computed, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { HabitWithStreak } from '../../../streak/logic/Habit';
import { HabitHTTP } from '../../../streak/logic/habit-http';

@Component({
  selector: 'app-habits-today-widget',
  imports: [RouterLink],
  template: `
    <div class="w-card">
      <div class="w-head">
        <div class="w-title-wrap">
          <span class="material-symbols-outlined w-icon">local_fire_department</span>
          <div>
            <h3>Hábitos de Hoy</h3>
            <span class="w-sub">{{ doneCount() }}/{{ habits().length }} marcados</span>
          </div>
        </div>
        <a routerLink="/streaks/habits" class="w-link">Ver rachas</a>
      </div>

      @if (habits().length > 0) {
        <div class="w-list">
          @for (habit of previewHabits(); track habit.id) {
            <button
              type="button"
              class="habit-row"
              [class.done]="habit.completedToday"
              [disabled]="checkingId() === habit.id"
              [title]="habit.completedToday ? 'Clic para deshacer check-in de hoy' : 'Marcar hábito hoy'"
              (click)="toggleCheckIn(habit)"
            >
              <span class="material-symbols-outlined check-icon">
                {{ habit.completedToday ? 'check_circle' : 'radio_button_unchecked' }}
              </span>
              <span class="habit-name">{{ habit.name }}</span>
              <span class="streak-pill">🔥 {{ habit.currentStreak }}</span>
            </button>
          }
        </div>
      } @else {
        <p class="w-empty">No tenés hábitos activos cargados.</p>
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
    .habit-row {
      display: flex;
      align-items: center;
      gap: 8px;
      width: 100%;
      background: var(--md-sys-color-surface-container);
      border: 1px solid var(--md-sys-color-outline-variant);
      border-radius: 12px;
      padding: 8px 10px;
      color: inherit;
      cursor: pointer;
      text-align: left;
      &.done {
        opacity: 0.82;
        cursor: pointer;
        .check-icon {
          color: var(--md-sys-color-primary);
        }
      }
    }
    .check-icon {
      font-size: 18px;
      color: var(--md-sys-color-outline);
      flex-shrink: 0;
    }
    .habit-name {
      flex: 1;
      font-size: 0.84rem;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .streak-pill {
      font-size: 0.74rem;
      font-weight: 700;
      color: var(--md-sys-color-on-surface-variant);
      white-space: nowrap;
    }
    .w-empty {
      margin: 0;
      font-size: 0.82rem;
      color: var(--md-sys-color-on-surface-variant);
    }
  `,
})
export class HabitsTodayWidgetComponent implements OnInit {
  private readonly habitHttp = inject(HabitHTTP);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly habits = signal<HabitWithStreak[]>([]);
  protected readonly checkingId = signal<string | null>(null);

  protected readonly doneCount = computed(
    () => this.habits().filter((h) => h.completedToday).length
  );
  protected readonly previewHabits = computed(() => this.habits().slice(0, 4));

  ngOnInit(): void {
    this.habitHttp
      .listHabits()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (list) => this.habits.set(list.filter((h) => !h.archived)),
        error: () => this.habits.set([]),
      });
  }

  protected toggleCheckIn(habit: HabitWithStreak): void {
    this.checkingId.set(habit.id);
    const req$ = habit.completedToday
      ? this.habitHttp.undoCheckInHabit(habit.id)
      : this.habitHttp.checkInHabit(habit.id);

    req$
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => {
          const completed = !habit.completedToday;
          const nextStreak = res.currentStreak ?? res.newStreak ?? (completed ? habit.currentStreak + 1 : 0);
          this.habits.update((list) =>
            list.map((item) =>
              item.id === habit.id
                ? {
                    ...item,
                    completedToday: completed,
                    completed_today: completed,
                    currentStreak: nextStreak,
                    current_streak: nextStreak,
                  }
                : item
            )
          );
          this.checkingId.set(null);
        },
        error: () => this.checkingId.set(null),
      });
  }
}
