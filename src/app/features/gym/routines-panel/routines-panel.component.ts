import { CdkDragDrop, DragDropModule, moveItemInArray } from '@angular/cdk/drag-drop';
import { DatePipe } from '@angular/common';
import { Component, computed, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { AnatomicalBodySvgComponent } from '../anatomical-body-svg/anatomical-body-svg.component';
import {
  addMonthsIsoDate,
  calculateRoutineCycleProgress,
  formatMuscleLabel,
  formatWeekdayLabel,
  getMuscleInfo,
  getTodayIsoDate,
} from '../logic/gym-engine';
import { GymHelper } from '../logic/gym-helper';
import {
  MUSCLE_CATALOG,
  MuscleGroup,
  RoutineDay,
  RoutineExercise,
  UpsertRoutineDto,
  WEEKDAY_OPTIONS,
  WorkoutRoutine,
} from '../logic/gym.model';

@Component({
  selector: 'app-routines-panel',
  imports: [FormsModule, DatePipe, DragDropModule, AnatomicalBodySvgComponent],
  templateUrl: './routines-panel.component.html',
  styleUrl: './routines-panel.component.scss',
})
export class RoutinesPanelComponent {
  private readonly destroyRef = inject(DestroyRef);
  protected readonly gymHelper = inject(GymHelper);

  protected readonly catalog = MUSCLE_CATALOG;
  protected readonly weekdayOptions = WEEKDAY_OPTIONS;

  // Modos de vista: listado vs creación/edición
  protected readonly mode = signal<'LIST' | 'EDITOR'>('LIST');
  protected readonly editingRoutineId = signal<string | null>(null);
  protected readonly confirmDeleteId = signal<string | null>(null);
  protected readonly selectedPreviewDayByRoutine = signal<Record<string, number>>({});

  // Estado del formulario de rutina (ciclo de 2 meses)
  protected readonly routineName = signal<string>('');
  protected readonly routineDescription = signal<string>('');
  protected readonly startDate = signal<string>(getTodayIsoDate());
  protected readonly durationMonths = signal<number>(2);
  protected readonly isActive = signal<boolean>(true);
  protected readonly draftDays = signal<RoutineDay[]>([this.createEmptyDay(1)]);
  protected readonly activeDayIndex = signal<number>(0);

  // Estado del SVG interactivo y nuevo ejercicio
  protected readonly anatomySide = signal<'FRONT' | 'BACK'>('FRONT');
  protected readonly exName = signal<string>('');
  protected readonly exTargetMuscle = signal<MuscleGroup>('CHEST');
  protected readonly exTargetSets = signal<number>(3);
  protected readonly exTargetReps = signal<string>('8-12');
  protected readonly exTargetWeight = signal<number | null>(null);
  protected readonly exRestSeconds = signal<number>(90);

  protected readonly isSaving = signal<boolean>(false);
  protected readonly feedbackMessage = signal<string | null>(null);
  protected readonly errorMessage = signal<string | null>(null);

  protected readonly computedEndDate = computed<string>(() =>
    addMonthsIsoDate(this.startDate(), this.durationMonths())
  );

  protected readonly currentDraftDay = computed<RoutineDay | null>(() => {
    const days = this.draftDays();
    const idx = this.activeDayIndex();
    return days[idx] ?? days[0] ?? null;
  });

  protected readonly currentDayMuscles = computed<MuscleGroup[]>(() => {
    const day = this.currentDraftDay();
    if (!day) return [this.exTargetMuscle()];
    const set = new Set<MuscleGroup>(day.exercises.map((e) => e.targetMuscle));
    set.add(this.exTargetMuscle());
    return Array.from(set);
  });

  protected readonly quickExerciseSuggestions = computed<readonly string[]>(
    () => getMuscleInfo(this.exTargetMuscle()).quickExercises
  );

  private createEmptyDay(dayNumber: number): RoutineDay {
    return {
      dayNumber,
      name: `Día ${dayNumber}`,
      weekday: null,
      notes: '',
      exercises: [],
    };
  }

  protected openCreateRoutine(): void {
    this.editingRoutineId.set(null);
    this.routineName.set('');
    this.routineDescription.set('');
    this.startDate.set(getTodayIsoDate());
    this.durationMonths.set(2);
    this.isActive.set(true);
    this.draftDays.set([this.createEmptyDay(1)]);
    this.activeDayIndex.set(0);
    this.resetExerciseInputs('CHEST');
    this.errorMessage.set(null);
    this.feedbackMessage.set(null);
    this.mode.set('EDITOR');
  }

  protected loadStarterTemplate(): void {
    this.editingRoutineId.set(null);
    this.routineName.set('Empuje · Tracción · Piernas');
    this.routineDescription.set('Ciclo base de 2 meses dividido en 3 días');
    this.startDate.set(getTodayIsoDate());
    this.durationMonths.set(2);
    this.isActive.set(true);
    this.draftDays.set([
      {
        dayNumber: 1,
        name: 'Día 1 · Empuje',
        weekday: 1,
        notes: '',
        exercises: [
          { name: 'Press de Banca Plano', targetMuscle: 'CHEST', order: 1, targetSets: 4, targetReps: '8-10', targetWeightKg: null, restSeconds: 90 },
          { name: 'Press Militar', targetMuscle: 'SHOULDERS', order: 2, targetSets: 3, targetReps: '8-12', targetWeightKg: null, restSeconds: 90 },
          { name: 'Extensión en Polea', targetMuscle: 'TRICEPS', order: 3, targetSets: 3, targetReps: '10-12', targetWeightKg: null, restSeconds: 60 },
        ],
      },
      {
        dayNumber: 2,
        name: 'Día 2 · Tracción',
        weekday: 3,
        notes: '',
        exercises: [
          { name: 'Dominadas o Jalón al Pecho', targetMuscle: 'BACK', order: 1, targetSets: 4, targetReps: '8-10', targetWeightKg: null, restSeconds: 90 },
          { name: 'Remo con Barra', targetMuscle: 'BACK', order: 2, targetSets: 3, targetReps: '8-12', targetWeightKg: null, restSeconds: 90 },
          { name: 'Curl con Barra', targetMuscle: 'BICEPS', order: 3, targetSets: 3, targetReps: '10-12', targetWeightKg: null, restSeconds: 60 },
        ],
      },
      {
        dayNumber: 3,
        name: 'Día 3 · Piernas y Core',
        weekday: 5,
        notes: '',
        exercises: [
          { name: 'Sentadilla Libre', targetMuscle: 'QUADS', order: 1, targetSets: 4, targetReps: '6-10', targetWeightKg: null, restSeconds: 120 },
          { name: 'Peso Muerto Rumano', targetMuscle: 'HAMSTRINGS', order: 2, targetSets: 3, targetReps: '8-10', targetWeightKg: null, restSeconds: 90 },
          { name: 'Elevación de Talones de Pie', targetMuscle: 'CALVES', order: 3, targetSets: 4, targetReps: '12-15', targetWeightKg: null, restSeconds: 60 },
        ],
      },
    ]);
    this.activeDayIndex.set(0);
    this.resetExerciseInputs('CHEST');
    this.errorMessage.set(null);
    this.mode.set('EDITOR');
  }

  protected openEditRoutine(routine: WorkoutRoutine): void {
    this.editingRoutineId.set(routine.id);
    this.routineName.set(routine.name);
    this.routineDescription.set(routine.description || '');
    this.startDate.set(routine.startDate);
    this.durationMonths.set(routine.durationMonths || 2);
    this.isActive.set(routine.isActive);
    const clonedDays: RoutineDay[] =
      routine.days.length > 0
        ? routine.days.map((d, idx) => ({
            ...d,
            dayNumber: idx + 1,
            exercises: d.exercises.map((ex, eIdx) => ({ ...ex, order: eIdx + 1 })),
          }))
        : [this.createEmptyDay(1)];
    this.draftDays.set(clonedDays);
    this.activeDayIndex.set(0);
    this.resetExerciseInputs(clonedDays[0]?.exercises[0]?.targetMuscle ?? 'CHEST');
    this.errorMessage.set(null);
    this.feedbackMessage.set(null);
    this.mode.set('EDITOR');
  }

  protected cancelEditor(): void {
    this.mode.set('LIST');
    this.errorMessage.set(null);
  }

  protected selectDayTab(index: number): void {
    this.activeDayIndex.set(index);
  }

  protected readonly maxDays = 7;

  protected readonly canAddDay = computed<boolean>(
    () => this.draftDays().length < this.maxDays
  );

  protected addDay(): void {
    const current = this.draftDays();
    if (current.length >= this.maxDays) return;
    const nextNumber = current.length + 1;
    this.draftDays.update((days) => [...days, this.createEmptyDay(nextNumber)]);
    this.activeDayIndex.set(nextNumber - 1);
  }

  protected removeDayAt(index: number, event?: Event): void {
    event?.stopPropagation();
    const days = this.draftDays();
    if (days.length <= 1 || index < 0 || index >= days.length) return;
    const active = this.activeDayIndex();
    const filtered = days
      .filter((_, i) => i !== index)
      .map((d, i) => ({
        ...d,
        dayNumber: i + 1,
        name: /^Día \d+$/.test(d.name.trim()) ? `Día ${i + 1}` : d.name,
      }));
    this.draftDays.set(filtered);
    if (active >= filtered.length) {
      this.activeDayIndex.set(filtered.length - 1);
    } else if (index < active) {
      this.activeDayIndex.set(active - 1);
    }
  }

  protected removeCurrentDay(): void {
    this.removeDayAt(this.activeDayIndex());
  }

  protected updateCurrentDayName(name: string): void {
    const idx = this.activeDayIndex();
    this.draftDays.update((days) =>
      days.map((d, i) => (i === idx ? { ...d, name } : d))
    );
  }

  protected updateCurrentDayWeekday(weekday: number | null): void {
    const idx = this.activeDayIndex();
    this.draftDays.update((days) =>
      days.map((d, i) => (i === idx ? { ...d, weekday } : d))
    );
  }

  protected onSelectMuscle(muscle: MuscleGroup): void {
    this.exTargetMuscle.set(muscle);
    const region = getMuscleInfo(muscle).region;
    this.anatomySide.set(region);
  }

  protected applySuggestion(suggestion: string): void {
    this.exName.set(suggestion);
  }

  protected addExerciseToDay(): void {
    const trimmed = this.exName().trim();
    if (!trimmed) {
      this.errorMessage.set('Ingresá el nombre del ejercicio para agregarlo al día.');
      return;
    }

    const idx = this.activeDayIndex();
    const sets = Math.max(1, Math.min(30, Math.round(Number(this.exTargetSets()) || 3)));
    const reps = this.exTargetReps().trim() || '8-12';
    const rest = Math.max(15, Math.round(Number(this.exRestSeconds()) || 90));
    const rawW = this.exTargetWeight();
    const weight =
      rawW !== null && rawW !== undefined && String(rawW) !== '' && Number(rawW) >= 0
        ? Number(rawW)
        : null;

    this.draftDays.update((days) =>
      days.map((d, i) => {
        if (i !== idx) return d;
        const newEx: RoutineExercise = {
          name: trimmed,
          targetMuscle: this.exTargetMuscle(),
          order: d.exercises.length + 1,
          targetSets: sets,
          targetReps: reps,
          targetWeightKg: weight,
          restSeconds: rest,
        };
        return { ...d, exercises: [...d.exercises, newEx] };
      })
    );

    this.errorMessage.set(null);
    this.exName.set('');
    this.exTargetWeight.set(null);
  }

  protected removeExercise(exIndex: number): void {
    const dayIdx = this.activeDayIndex();
    this.draftDays.update((days) =>
      days.map((d, i) => {
        if (i !== dayIdx) return d;
        const next = d.exercises
          .filter((_, idx) => idx !== exIndex)
          .map((ex, idx) => ({ ...ex, order: idx + 1 }));
        return { ...d, exercises: next };
      })
    );
  }

  protected moveExercise(exIndex: number, direction: -1 | 1): void {
    const dayIdx = this.activeDayIndex();
    const day = this.currentDraftDay();
    if (!day) return;
    const targetIdx = exIndex + direction;
    if (targetIdx < 0 || targetIdx >= day.exercises.length) return;

    const copy = [...day.exercises];
    moveItemInArray(copy, exIndex, targetIdx);
    const reordered = copy.map((ex, idx) => ({ ...ex, order: idx + 1 }));

    this.draftDays.update((days) =>
      days.map((d, i) => (i === dayIdx ? { ...d, exercises: reordered } : d))
    );
  }

  protected onDropExercise(event: CdkDragDrop<RoutineExercise[]>): void {
    if (event.previousIndex === event.currentIndex) return;
    const dayIdx = this.activeDayIndex();
    const day = this.currentDraftDay();
    if (!day) return;

    const copy = [...day.exercises];
    moveItemInArray(copy, event.previousIndex, event.currentIndex);
    const reordered = copy.map((ex, idx) => ({ ...ex, order: idx + 1 }));

    this.draftDays.update((days) =>
      days.map((d, i) => (i === dayIdx ? { ...d, exercises: reordered } : d))
    );
  }

  protected saveRoutine(): void {
    this.errorMessage.set(null);
    const name = this.routineName().trim();
    if (!name) {
      this.errorMessage.set('Asignale un nombre a tu rutina antes de guardar.');
      return;
    }

    const days = this.draftDays();
    const totalEx = days.reduce((acc, d) => acc + d.exercises.length, 0);
    if (totalEx === 0) {
      this.errorMessage.set('Agregá al menos un ejercicio en alguno de los días de la rutina.');
      return;
    }

    for (const d of days) {
      if (!d.name.trim()) {
        this.errorMessage.set('Todos los días de la rutina deben tener nombre.');
        return;
      }
    }

    const dto: UpsertRoutineDto = {
      name,
      description: this.routineDescription().trim(),
      startDate: this.startDate(),
      endDate: this.computedEndDate(),
      durationMonths: this.durationMonths(),
      isActive: this.isActive(),
      days: days.map((d, idx) => ({
        dayNumber: idx + 1,
        name: d.name.trim(),
        weekday: d.weekday ?? null,
        notes: d.notes ?? '',
        exercises: d.exercises.map((ex, eIdx) => ({
          ...ex,
          order: eIdx + 1,
        })),
      })),
    };

    this.isSaving.set(true);
    const editId = this.editingRoutineId();
    const req$ = editId
      ? this.gymHelper.updateRoutine(editId, dto)
      : this.gymHelper.createRoutine(dto);

    req$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => {
        this.isSaving.set(false);
        this.mode.set('LIST');
        this.feedbackMessage.set(
          editId ? 'Rutina actualizada correctamente.' : 'Rutina de 2 meses guardada correctamente.'
        );
      },
      error: (err) => {
        this.isSaving.set(false);
        this.errorMessage.set(err?.error?.error || 'No se pudo guardar la rutina.');
      },
    });
  }

  protected activateRoutine(routine: WorkoutRoutine): void {
    this.gymHelper
      .activateRoutine(routine.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe();
  }

  protected askDelete(id: string): void {
    this.confirmDeleteId.set(id);
  }

  protected cancelDelete(): void {
    this.confirmDeleteId.set(null);
  }

  protected confirmDelete(id: string): void {
    this.gymHelper
      .deleteRoutine(id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.confirmDeleteId.set(null);
        },
      });
  }

  protected getPreviewDayIndex(routineId: string): number {
    return this.selectedPreviewDayByRoutine()[routineId] ?? 0;
  }

  protected getPreviewDay(routine: WorkoutRoutine): RoutineDay | null {
    const idx = this.getPreviewDayIndex(routine.id);
    return routine.days.at(idx) ?? routine.days.at(0) ?? null;
  }

  protected setPreviewDayIndex(routineId: string, idx: number): void {
    this.selectedPreviewDayByRoutine.update((prev) => ({ ...prev, [routineId]: idx }));
  }

  protected getCycleInfo(routine: WorkoutRoutine) {
    return calculateRoutineCycleProgress(routine.startDate, routine.endDate);
  }

  protected muscleLabel(muscle: MuscleGroup): string {
    return formatMuscleLabel(muscle);
  }

  protected weekdayLabel(weekday?: number | null): string {
    return formatWeekdayLabel(weekday);
  }

  private resetExerciseInputs(muscle: MuscleGroup): void {
    this.exName.set('');
    this.exTargetMuscle.set(muscle);
    this.exTargetSets.set(3);
    this.exTargetReps.set('8-12');
    this.exTargetWeight.set(null);
    this.exRestSeconds.set(90);
    this.anatomySide.set(getMuscleInfo(muscle).region);
  }
}
