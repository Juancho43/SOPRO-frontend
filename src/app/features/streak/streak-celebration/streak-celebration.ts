import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { RitualHelper } from '../../rituals/logic/ritual-helper';
import { Router } from '@angular/router';

export interface StreakCelebrationState {
  habitName: string;
  currentStreak: number;
  goalTitle?: string;
  unlockedTrophies?: string[];
  returnUrl?: string;
}

@Component({
  selector: 'app-streak-celebration',
  imports: [],
  templateUrl: './streak-celebration.html',
  styleUrl: './streak-celebration.scss',
})
export class StreakCelebration implements OnInit {
  private ritualHelper = inject(RitualHelper);
  private router = inject(Router);

  protected customState = signal<StreakCelebrationState | null>(null);
  protected ritualStreak = computed(() => this.ritualHelper.ritualStreak());

  protected streakCount = computed(() => {
    const custom = this.customState();
    if (custom) {
      return Math.max(1, Number(custom.currentStreak) || 1);
    }
    const val = this.ritualStreak()?.CurrentStreak;
    return typeof val === 'number' && val > 0 ? val : 1;
  });

  protected habitName = computed(() => {
    const custom = this.customState();
    if (custom?.habitName) return custom.habitName;
    return this.ritualStreak()?.HabitName || 'Ritual Diario';
  });

  protected unlockedTrophies = computed(() => this.customState()?.unlockedTrophies ?? []);
  protected goalTitle = computed(() => this.customState()?.goalTitle ?? null);

  constructor() {
    const navState = this.router.getCurrentNavigation()?.extras?.state as
      | Partial<StreakCelebrationState>
      | undefined;
    const browserState =
      typeof history !== 'undefined'
        ? (history.state as Partial<StreakCelebrationState> | undefined)
        : undefined;
    const candidate = navState?.habitName ? navState : browserState?.habitName ? browserState : null;

    if (candidate?.habitName) {
      this.customState.set({
        habitName: candidate.habitName,
        currentStreak: Number(candidate.currentStreak ?? 1),
        goalTitle: candidate.goalTitle,
        unlockedTrophies: Array.isArray(candidate.unlockedTrophies)
          ? candidate.unlockedTrophies
          : [],
        returnUrl: candidate.returnUrl,
      });
    }
  }

  ngOnInit() {
    if (!this.customState()) {
      this.ritualHelper.refreshStreak();
    }
  }

  onContinueClicked() {
    const target = this.customState()?.returnUrl || '/home';
    this.router.navigateByUrl(target);
  }
}
