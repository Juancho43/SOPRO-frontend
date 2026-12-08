import { DatePipe, DecimalPipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AnatomicalBodySvgComponent } from '../anatomical-body-svg/anatomical-body-svg.component';
import { getMuscleInfo } from '../logic/gym-engine';
import { GymHelper } from '../logic/gym-helper';
import { MuscleGroup, MuscleState } from '../logic/gym.model';

@Component({
  selector: 'app-progress-panel',
  imports: [DecimalPipe, DatePipe, RouterLink, AnatomicalBodySvgComponent],
  templateUrl: './progress-panel.component.html',
  styleUrl: './progress-panel.component.scss',
})
export class ProgressPanelComponent {
  protected readonly gymHelper = inject(GymHelper);

  protected readonly anatomySide = signal<'FRONT' | 'BACK'>('FRONT');
  protected readonly selectedMuscle = signal<MuscleGroup | null>(null);

  protected readonly glowingMuscleKeys = computed<MuscleGroup[]>(() =>
    (this.gymHelper.bodyProgress()?.muscles ?? [])
      .filter((m) => m.isGlowing)
      .map((m) => m.muscleGroup)
  );

  protected readonly highlightedKeys = computed<MuscleGroup[]>(() => {
    const sel = this.selectedMuscle();
    return sel ? [sel] : [];
  });

  protected readonly frontMuscles = computed<MuscleState[]>(() =>
    (this.gymHelper.bodyProgress()?.muscles ?? []).filter(
      (m) => getMuscleInfo(m.muscleGroup).region === 'FRONT'
    )
  );

  protected readonly backMuscles = computed<MuscleState[]>(() =>
    (this.gymHelper.bodyProgress()?.muscles ?? []).filter(
      (m) => getMuscleInfo(m.muscleGroup).region === 'BACK'
    )
  );

  protected readonly selectedMuscleState = computed<MuscleState | null>(() => {
    const key = this.selectedMuscle();
    if (!key) return null;
    return (
      this.gymHelper.bodyProgress()?.muscles.find((m) => m.muscleGroup === key) ?? null
    );
  });

  protected onSelectMuscle(muscle: MuscleGroup): void {
    this.selectedMuscle.update((cur) => (cur === muscle ? null : muscle));
    const region = getMuscleInfo(muscle).region;
    this.anatomySide.set(region);
  }
}
