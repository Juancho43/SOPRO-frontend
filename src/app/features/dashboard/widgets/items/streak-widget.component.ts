import { Component, computed, inject } from '@angular/core';
import { RitualHelper } from '../../../rituals/logic/ritual-helper';
import { StreakCard } from '../../../streak/streak-card/streak-card';

@Component({
  selector: 'app-streak-widget',
  imports: [StreakCard],
  template: `
    @if (ritualStreak(); as streak) {
      <app-streak-card [streakValue]="streak.CurrentStreak" [streakLabel]="streak.HabitName" />
    } @else {
      <div class="widget-empty-inline">
        <span class="material-symbols-outlined">local_fire_department</span>
        <span>Sin racha registrada todavía</span>
      </div>
    }
  `,
  styles: `
    .widget-empty-inline {
      display: flex;
      align-items: center;
      gap: 10px;
      color: var(--md-sys-color-on-surface-variant);
      font-size: 0.88rem;
      padding: 4px 0;
    }
  `,
})
export class StreakWidgetComponent {
  private readonly ritualHelper = inject(RitualHelper);
  protected readonly ritualStreak = computed(() => this.ritualHelper.ritualStreak());
}
