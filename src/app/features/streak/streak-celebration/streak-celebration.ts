import { Component, computed, inject, OnInit } from '@angular/core';
import { RitualHelper } from '../../rituals/logic/ritual-helper';
import { Router } from '@angular/router';

@Component({
  selector: 'app-streak-celebration',
  imports: [],
  templateUrl: './streak-celebration.html',
  styleUrl: './streak-celebration.scss',
})
export class StreakCelebration implements OnInit {
  private ritualHelper = inject(RitualHelper);
  private router = inject(Router);
  protected ritualStreak = computed(() => this.ritualHelper.ritualStreak());
  protected streakCount = computed(() => {
    const val = this.ritualStreak()?.CurrentStreak;
    return typeof val === 'number' && val > 0 ? val : 1;
  });

  ngOnInit() {
    this.ritualHelper.refreshStreak();
  }

  onContinueClicked() {
    this.router.navigate(['/home']);
  }
}
