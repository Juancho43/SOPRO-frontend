import { Component, inject, OnInit, signal } from '@angular/core';
import { FormField, form, min, required } from '@angular/forms/signals';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { HabitWithStreak } from '../logic/Habit';
import { TrophyHTTP } from '../logic/trophy-http';
import { HabitHTTP } from '../logic/habit-http';
import { FormsModule } from '@angular/forms';
import { CreateTrophyPayload, ShowcaseTrophy } from '../logic/Trophy';

export interface CompoundTrophyFormDialogData {
  mode?: 'create' | 'edit';
  trophy?: ShowcaseTrophy;
  habitIds?: string[];
}

interface CompoundTrophyFormModel {
  name: string;
  description: string;
  icon: string;
  conditionType: string;
  targetValue: number;
}

@Component({
  selector: 'app-compound-trophy-form',
  imports: [FormField, FormsModule],
  templateUrl: './compound-trophy-form.html',
  styleUrl: './compound-trophy-form.scss',
})
export class CompoundTrophyForm implements OnInit {
  private trophyService = inject(TrophyHTTP);
  private habitService = inject(HabitHTTP);
  private dialogRef = inject(MatDialogRef<CompoundTrophyForm>, { optional: true });
  private dialogData = inject<CompoundTrophyFormDialogData | null>(MAT_DIALOG_DATA, { optional: true });

  public readonly isEdit = this.dialogData?.mode === 'edit' && Boolean(this.dialogData?.trophy?.id);
  private readonly editingTrophy = this.dialogData?.trophy;

  public habits = signal<HabitWithStreak[]>([]);
  public selectedHabitIds = signal<string[]>(this.resolveInitialHabitIds());
  public isSubmitting = signal(false);

  public trophyModel = signal<CompoundTrophyFormModel>({
    name: this.editingTrophy?.name || this.editingTrophy?.title || '',
    description: this.editingTrophy?.description || 'Sinergia de alto rendimiento',
    icon: this.editingTrophy?.icon || 'hub',
    conditionType: 'synergy',
    targetValue: this.editingTrophy?.required_streak_days || this.editingTrophy?.targetValue || 30,
  });

  public trophyForm = form(this.trophyModel, (t) => {
    required(t.name, { message: 'El nombre de la sinergia es obligatorio.' });
    required(t.icon, { message: 'El icono es obligatorio.' });
    required(t.targetValue, { message: 'Los días de racha son obligatorios.' });
    min(t.targetValue, 1, { message: 'El objetivo debe ser al menos 1 día.' });
  });

  private resolveInitialHabitIds(): string[] {
    if (this.dialogData?.habitIds && this.dialogData.habitIds.length > 0) {
      return [...this.dialogData.habitIds];
    }
    if (this.editingTrophy?.conditions && this.editingTrophy.conditions.length > 0) {
      return this.editingTrophy.conditions.map((c) => c.habit_id);
    }
    if (this.editingTrophy?.targetHabitIds && this.editingTrophy.targetHabitIds.length > 0) {
      return [...this.editingTrophy.targetHabitIds];
    }
    return [];
  }

  ngOnInit() {
    this.habitService.listHabits().subscribe({
      next: (res) => this.habits.set(res || []),
      error: (err: unknown) => console.error('Error al listar hábitos:', err),
    });
  }

  onHabitsSelectionChange(event: Event) {
    const select = event.target as HTMLSelectElement;
    const selected = Array.from(select.selectedOptions).map((opt) => opt.value);
    this.selectedHabitIds.set(selected);
  }

  submit() {
    if (this.trophyForm().invalid() || this.selectedHabitIds().length < 2 || this.isSubmitting()) {
      return;
    }

    const val = this.trophyForm().value();
    const threshold = Number(val.targetValue);
    const payload: CreateTrophyPayload = {
      name: val.name,
      title: val.name,
      description: val.description,
      icon: val.icon,
      color: this.editingTrophy?.color || '#3B82F6',
      target_type: 'synergy',
      isSynergy: true,
      required_streak_days: threshold,
      conditions: this.selectedHabitIds().map((hId) => ({
        habit_id: hId,
        required_streak_days: threshold,
      })),
    };
    this.isSubmitting.set(true);

    const request$ =
      this.isEdit && this.editingTrophy
        ? this.trophyService.updateTrophy(this.editingTrophy.id, payload)
        : this.trophyService.createTrophy(payload);

    request$.subscribe({
      next: (res) => {
        this.isSubmitting.set(false);
        this.dialogRef?.close(res);
      },
      error: (err: unknown) => {
        this.isSubmitting.set(false);
        console.error('Error al guardar sinergia:', err);
      },
    });
  }
}
