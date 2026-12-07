import { DatePipe, DecimalPipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { formatMuscleLabel } from '../logic/gym-engine';
import { GymHelper } from '../logic/gym-helper';
import { MuscleGroup, WorkoutSession } from '../logic/gym.model';

interface MonthGroup {
  key: string;
  label: string;
  sessions: WorkoutSession[];
  totalVolume: number;
  totalXp: number;
}

const MONTHS = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];

@Component({
  selector: 'app-training-history',
  imports: [DatePipe, DecimalPipe],
  templateUrl: './training-history.component.html',
  styleUrl: './training-history.component.scss',
})
export class TrainingHistoryComponent {
  protected readonly gymHelper = inject(GymHelper);
  protected readonly expandedId = signal<string | null>(null);
  protected readonly dayFilter = signal<string>('ALL');

  protected readonly dayOptions = computed<string[]>(() => {
    const set = new Set(this.gymHelper.trainingHistory().map((s) => s.dayName));
    return Array.from(set).sort();
  });

  protected readonly filtered = computed<WorkoutSession[]>(() => {
    const f = this.dayFilter();
    const list = this.gymHelper.trainingHistory();
    return f === 'ALL' ? list : list.filter((s) => s.dayName === f);
  });

  protected readonly summary = computed(() => {
    const list = this.filtered();
    return {
      count: list.length,
      volume: list.reduce((a, s) => a + s.totalVolumeKg, 0),
      xp: list.reduce((a, s) => a + s.totalXpGained, 0),
    };
  });

  protected readonly monthGroups = computed<MonthGroup[]>(() => {
    const map = new Map<string, MonthGroup>();
    for (const s of this.filtered()) {
      const [y, m] = s.date.split('-');
      const key = `${y}-${m}`;
      if (!map.has(key)) {
        map.set(key, { key, label: `${MONTHS[Number(m) - 1]} ${y}`, sessions: [], totalVolume: 0, totalXp: 0 });
      }
      const g = map.get(key)!;
      g.sessions.push(s);
      g.totalVolume += s.totalVolumeKg;
      g.totalXp += s.totalXpGained;
    }
    return Array.from(map.values()).sort((a, b) => b.key.localeCompare(a.key));
  });

  protected toggle(id: string): void {
    this.expandedId.update((cur) => (cur === id ? null : id));
  }

  protected muscleLabel(m: MuscleGroup): string {
    return formatMuscleLabel(m);
  }

  protected sessionMuscles(s: WorkoutSession): string {
    const set = new Set(s.exercises.map((e) => formatMuscleLabel(e.targetMuscle)));
    return Array.from(set).join(' · ');
  }

  protected totalSets(s: WorkoutSession): number {
    return s.exercises.reduce((a, e) => a + e.sets.filter((st) => st.isCompleted).length, 0);
  }
}
