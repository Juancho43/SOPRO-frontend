import { DatePipe, DecimalPipe } from '@angular/common';
import { Component, computed, DestroyRef, effect, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import {
  calculateDensityMultiplier,
  calculateEstimatedXp,
  calculateHabitMultiplier,
  calculateSetVolumeKg,
  formatDensityLabel,
  formatMuscleLabel,
} from '../logic/gym-engine';
import { GymHelper } from '../logic/gym-helper';
import {
  MUSCLE_CATALOG,
  MuscleGroup,
  RoutineDay,
  UpdateSessionDto,
  WorkoutExerciseLog,
  WorkoutRoutine,
  WorkoutSession,
  WorkoutSet,
} from '../logic/gym.model';

@Component({
  selector: 'app-training-panel',
  imports: [FormsModule, DecimalPipe, DatePipe, RouterLink],
  templateUrl: './training-panel.component.html',
  styleUrl: './training-panel.component.scss',
})
export class TrainingPanelComponent {
  private readonly destroyRef = inject(DestroyRef);
  protected readonly gymHelper = inject(GymHelper);
  protected readonly catalog = MUSCLE_CATALOG;

  // Selector de rutina cuando no hay entrenamiento activo
  protected readonly selectedRoutineId = signal<string | null>(null);

  // Estado local editable del entrenamiento en curso
  protected readonly activeSessionId = signal<string | null>(null);
  protected readonly sessionTitle = signal<string>('');
  protected readonly routineSubtitle = signal<string>('');
  protected readonly avgRestSeconds = signal<number>(90);
  protected readonly durationMinutes = signal<number>(45);
  protected readonly creatineTaken = signal<boolean>(false);
  protected readonly draftExercises = signal<WorkoutExerciseLog[]>([]);

  // Agregar ejercicio adicional durante el entrenamiento
  protected readonly extraExName = signal<string>('');
  protected readonly extraExMuscle = signal<MuscleGroup>('CHEST');

  // Cronómetro integrado de descanso entre series
  protected readonly timerTargetSec = signal<number>(90);
  protected readonly timerRemainingSec = signal<number>(90);
  protected readonly isTimerRunning = signal<boolean>(false);
  private timerIntervalId: ReturnType<typeof setInterval> | null = null;

  // Estados de acción y mensajes
  protected readonly isBusy = signal<boolean>(false);
  protected readonly feedbackMessage = signal<string | null>(null);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly confirmDiscard = signal<boolean>(false);

  protected readonly selectedRoutine = computed<WorkoutRoutine | null>(() => {
    const routines = this.gymHelper.routines();
    const explicitId = this.selectedRoutineId();
    if (explicitId) {
      const found = routines.find((r) => r.id === explicitId);
      if (found) return found;
    }
    return this.gymHelper.activeRoutine();
  });

  protected readonly currentMh = computed<number>(() =>
    calculateHabitMultiplier(this.creatineTaken())
  );

  protected readonly currentMd = computed<number>(() =>
    calculateDensityMultiplier(Number(this.avgRestSeconds()) || 90)
  );

  protected readonly densityText = computed<string>(() =>
    formatDensityLabel(Number(this.avgRestSeconds()) || 90)
  );

  protected readonly liveTotalVolumeKg = computed<number>(() => {
    const sum = this.draftExercises().reduce(
      (acc, ex) => acc + this.getExerciseVolume(ex),
      0
    );
    return Math.round(sum * 100) / 100;
  });

  protected readonly liveEstimatedXp = computed<number>(() =>
    calculateEstimatedXp(
      this.liveTotalVolumeKg(),
      this.gymHelper.currentMb(),
      this.creatineTaken(),
      Number(this.avgRestSeconds()) || 90
    )
  );

  protected readonly formattedTimer = computed<string>(() => {
    const total = Math.max(0, this.timerRemainingSec());
    const mins = Math.floor(total / 60);
    const secs = String(total % 60).padStart(2, '0');
    return `${mins}:${secs}`;
  });

  constructor() {
    this.destroyRef.onDestroy(() => this.stopTimerInterval());

    effect(() => {
      const inProg = this.gymHelper.inProgressSession();
      if (inProg && this.activeSessionId() !== inProg.id) {
        this.hydrateFromSession(inProg);
      } else if (!inProg && this.activeSessionId() !== null) {
        this.activeSessionId.set(null);
      }
    });
  }

  private hydrateFromSession(session: WorkoutSession): void {
    this.activeSessionId.set(session.id);
    this.sessionTitle.set(session.dayName || 'Entrenamiento libre');
    this.routineSubtitle.set(session.routineName || 'Sesión personalizada');
    this.avgRestSeconds.set(session.avgRestSeconds || 90);
    this.durationMinutes.set(session.durationMinutes || 45);
    this.creatineTaken.set(Boolean(session.creatineTaken));
    this.draftExercises.set(
      (session.exercises ?? []).map((ex, idx) => ({
        ...ex,
        order: idx + 1,
        sets: (ex.sets ?? []).map((s, sIdx) => ({
          ...s,
          setNumber: sIdx + 1,
          repWeights: s.repWeights ? [...s.repWeights] : undefined,
        })),
      }))
    );
    this.confirmDiscard.set(false);
  }

  protected onSelectRoutineChange(routineId: string): void {
    this.selectedRoutineId.set(routineId);
  }

  protected startDaySession(routine: WorkoutRoutine, day: RoutineDay): void {
    if (this.isBusy()) return;
    this.isBusy.set(true);
    this.errorMessage.set(null);
    this.feedbackMessage.set(null);

    this.gymHelper
      .startSession({
        routineId: routine.id,
        routineDayId: day.id ?? null,
        avgRestSeconds: 90,
        creatineTaken: false,
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (created) => {
          this.isBusy.set(false);
          this.hydrateFromSession(created);
        },
        error: (err) => {
          this.isBusy.set(false);
          this.errorMessage.set(err?.error?.error || 'No se pudo iniciar el día de entrenamiento.');
        },
      });
  }

  protected startFreeSession(): void {
    if (this.isBusy()) return;
    this.isBusy.set(true);
    this.errorMessage.set(null);
    this.feedbackMessage.set(null);

    this.gymHelper
      .startSession({
        avgRestSeconds: 90,
        creatineTaken: false,
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (created) => {
          this.isBusy.set(false);
          this.hydrateFromSession(created);
        },
        error: (err) => {
          this.isBusy.set(false);
          this.errorMessage.set(err?.error?.error || 'No se pudo iniciar el entrenamiento libre.');
        },
      });
  }

  // --- Gestión de Series, Repeticiones y Peso ---

  protected addSet(exIndex: number): void {
    this.draftExercises.update((list) =>
      list.map((ex, idx) => {
        if (idx !== exIndex) return ex;
        const last = ex.sets.at(-1);
        const nextSet: WorkoutSet = {
          setNumber: ex.sets.length + 1,
          reps: last ? last.reps : 10,
          weightKg: last ? last.weightKg : 0,
          isCompleted: true,
        };
        return { ...ex, sets: [...ex.sets, nextSet] };
      })
    );
  }

  protected removeSet(exIndex: number, setIndex: number): void {
    this.draftExercises.update((list) =>
      list.map((ex, idx) => {
        if (idx !== exIndex || ex.sets.length <= 1) return ex;
        const nextSets = ex.sets
          .filter((_, sIdx) => sIdx !== setIndex)
          .map((s, sIdx) => ({ ...s, setNumber: sIdx + 1 }));
        return { ...ex, sets: nextSets };
      })
    );
  }

  protected updateSetReps(exIndex: number, setIndex: number, rawReps: number): void {
    const reps = Math.max(0, Math.min(500, Math.round(Number(rawReps) || 0)));
    this.draftExercises.update((list) =>
      list.map((ex, idx) => {
        if (idx !== exIndex) return ex;
        const nextSets = ex.sets.map((s, sIdx) => {
          if (sIdx !== setIndex) return s;
          if (s.repWeights && s.repWeights.length > 0) {
            const count = Math.max(1, Math.min(30, reps));
            const nextRepWeights = Array.from(
              { length: count },
              (_, rIdx) => s.repWeights?.[rIdx] ?? s.weightKg ?? 0
            );
            return { ...s, reps: count, repWeights: nextRepWeights };
          }
          return { ...s, reps };
        });
        return { ...ex, sets: nextSets };
      })
    );
  }

  protected updateSetWeight(exIndex: number, setIndex: number, rawWeight: number): void {
    const weightKg = Math.max(0, Math.round((Number(rawWeight) || 0) * 100) / 100);
    this.draftExercises.update((list) =>
      list.map((ex, idx) => {
        if (idx !== exIndex) return ex;
        const nextSets = ex.sets.map((s, sIdx) =>
          sIdx === setIndex ? { ...s, weightKg } : s
        );
        return { ...ex, sets: nextSets };
      })
    );
  }

  protected toggleSetCompleted(exIndex: number, setIndex: number): void {
    this.draftExercises.update((list) =>
      list.map((ex, idx) => {
        if (idx !== exIndex) return ex;
        const nextSets = ex.sets.map((s, sIdx) =>
          sIdx === setIndex ? { ...s, isCompleted: !s.isCompleted } : s
        );
        return { ...ex, sets: nextSets };
      })
    );
  }

  protected togglePerRepMode(exIndex: number, setIndex: number): void {
    this.draftExercises.update((list) =>
      list.map((ex, idx) => {
        if (idx !== exIndex) return ex;
        const nextSets = ex.sets.map((s, sIdx) => {
          if (sIdx !== setIndex) return s;
          if (s.repWeights && s.repWeights.length > 0) {
            const avg =
              Math.round(
                (s.repWeights.reduce((a, b) => a + b, 0) / s.repWeights.length) * 10
              ) / 10;
            return { ...s, weightKg: avg, repWeights: undefined };
          }
          const count = Math.max(1, Math.min(25, s.reps || 8));
          return {
            ...s,
            reps: count,
            repWeights: Array.from({ length: count }, () => s.weightKg || 0),
          };
        });
        return { ...ex, sets: nextSets };
      })
    );
  }

  protected updateSingleRepWeight(
    exIndex: number,
    setIndex: number,
    repIndex: number,
    rawWeight: number
  ): void {
    const val = Math.max(0, Math.round((Number(rawWeight) || 0) * 100) / 100);
    this.draftExercises.update((list) =>
      list.map((ex, idx) => {
        if (idx !== exIndex) return ex;
        const nextSets = ex.sets.map((s, sIdx) => {
          if (sIdx !== setIndex || !s.repWeights) return s;
          const nextRw = s.repWeights.map((w, rIdx) => (rIdx === repIndex ? val : w));
          return { ...s, repWeights: nextRw };
        });
        return { ...ex, sets: nextSets };
      })
    );
  }

  protected addExtraExercise(): void {
    const name = this.extraExName().trim();
    if (!name) return;
    this.draftExercises.update((list) => [
      ...list,
      {
        exerciseName: name,
        targetMuscle: this.extraExMuscle(),
        order: list.length + 1,
        totalVolume: 0,
        sets: [{ setNumber: 1, reps: 10, weightKg: 0, isCompleted: true }],
      },
    ]);
    this.extraExName.set('');
  }

  protected removeExercise(exIndex: number): void {
    this.draftExercises.update((list) =>
      list.filter((_, idx) => idx !== exIndex).map((ex, idx) => ({ ...ex, order: idx + 1 }))
    );
  }

  // --- Cronómetro de Descanso ---

  protected selectRestPreset(seconds: number): void {
    this.avgRestSeconds.set(seconds);
    this.timerTargetSec.set(seconds);
    this.stopTimerInterval();
    this.timerRemainingSec.set(seconds);
  }

  protected toggleTimer(): void {
    if (this.isTimerRunning()) {
      this.stopTimerInterval();
      return;
    }
    if (this.timerRemainingSec() <= 0) {
      this.timerRemainingSec.set(this.timerTargetSec());
    }
    this.isTimerRunning.set(true);
    this.timerIntervalId = setInterval(() => {
      const next = this.timerRemainingSec() - 1;
      if (next <= 0) {
        this.timerRemainingSec.set(0);
        this.stopTimerInterval();
      } else {
        this.timerRemainingSec.set(next);
      }
    }, 1000);
  }

  protected resetTimer(): void {
    this.stopTimerInterval();
    this.timerRemainingSec.set(this.timerTargetSec());
  }

  private stopTimerInterval(): void {
    this.isTimerRunning.set(false);
    if (this.timerIntervalId !== null) {
      clearInterval(this.timerIntervalId);
      this.timerIntervalId = null;
    }
  }

  // --- Persistencia y Finalización ---

  private buildUpdatePayload(): UpdateSessionDto {
    return {
      durationMinutes: Math.max(0, Math.round(Number(this.durationMinutes()) || 0)),
      avgRestSeconds: Math.max(0, Math.round(Number(this.avgRestSeconds()) || 90)),
      creatineTaken: this.creatineTaken(),
      exercises: this.draftExercises().map((ex, idx) => ({
        routineExerciseId: ex.routineExerciseId ?? null,
        exerciseName: ex.exerciseName,
        targetMuscle: ex.targetMuscle,
        order: idx + 1,
        sets: ex.sets.map((s, sIdx) => ({
          setNumber: sIdx + 1,
          reps: s.repWeights?.length ? s.repWeights.length : Number(s.reps) || 0,
          weightKg: Number(s.weightKg) || 0,
          repWeights: s.repWeights && s.repWeights.length > 0 ? s.repWeights : undefined,
          isCompleted: s.isCompleted,
        })),
      })),
    };
  }

  protected saveDraft(): void {
    const id = this.activeSessionId();
    if (!id || this.isBusy()) return;
    this.isBusy.set(true);
    this.errorMessage.set(null);
    this.feedbackMessage.set(null);

    this.gymHelper
      .saveSessionDraft(id, this.buildUpdatePayload())
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.isBusy.set(false);
          this.feedbackMessage.set('Borrador guardado.');
        },
        error: (err) => {
          this.isBusy.set(false);
          this.errorMessage.set(err?.error?.error || 'No se pudo guardar el borrador.');
        },
      });
  }

  protected finishTraining(): void {
    const id = this.activeSessionId();
    if (!id || this.isBusy()) return;
    this.errorMessage.set(null);
    this.feedbackMessage.set(null);

    if (this.liveTotalVolumeKg() <= 0) {
      this.errorMessage.set('Cargá al menos una serie completada con peso mayor a 0 kg antes de finalizar.');
      return;
    }

    this.isBusy.set(true);
    this.gymHelper
      .completeSession(id, this.buildUpdatePayload())
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => {
          this.isBusy.set(false);
          this.stopTimerInterval();
          this.activeSessionId.set(null);
          this.feedbackMessage.set(
            `Entrenamiento finalizado · ${res.totalVolumeKg} kg movidos (+${res.totalXpGained} XP)`
          );
        },
        error: (err) => {
          this.isBusy.set(false);
          this.errorMessage.set(err?.error?.error || 'No se pudo finalizar el entrenamiento.');
        },
      });
  }

  protected confirmDiscardSession(): void {
    const id = this.activeSessionId();
    if (!id || this.isBusy()) return;
    this.isBusy.set(true);

    this.gymHelper
      .discardSession(id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.isBusy.set(false);
          this.stopTimerInterval();
          this.activeSessionId.set(null);
          this.confirmDiscard.set(false);
        },
        error: () => {
          this.isBusy.set(false);
        },
      });
  }

  protected getSetVolume(set: WorkoutSet): number {
    return calculateSetVolumeKg(set);
  }

  protected getExerciseVolume(ex: WorkoutExerciseLog): number {
    const sum = ex.sets.reduce((acc, s) => acc + calculateSetVolumeKg(s), 0);
    return Math.round(sum * 100) / 100;
  }

  protected muscleLabel(muscle: MuscleGroup): string {
    return formatMuscleLabel(muscle);
  }
}
