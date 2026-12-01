import { Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { FormField, form, min, required } from '@angular/forms/signals';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { HabitWithStreak } from '../logic/Habit';
import { TrophyHTTP } from '../logic/trophy-http';
import { HabitHTTP } from '../logic/habit-http';
import { CreateTrophyPayload, ShowcaseTrophy } from '../logic/Trophy';

export interface TrophyFormDialogData {
  mode?: 'create' | 'edit';
  trophy?: ShowcaseTrophy;
}

interface TrophyFormModel {
  name: string;
  description: string;
  icon: string;
  targetValue: number;
  targetHabitId: string;
}

@Component({
  selector: 'app-trophy-form',
  imports: [FormsModule, FormField],
  templateUrl: './trophy-form.html',
  styleUrl: './trophy-form.scss',
})
export class TrophyForm implements OnInit {
  private trophyService = inject(TrophyHTTP);
  private habitService = inject(HabitHTTP);
  private dialogRef = inject(MatDialogRef<TrophyForm>, { optional: true });
  private dialogData = inject<TrophyFormDialogData | null>(MAT_DIALOG_DATA, { optional: true });

  public readonly isEdit = this.dialogData?.mode === 'edit' && Boolean(this.dialogData?.trophy?.id);
  private readonly editingTrophy = this.dialogData?.trophy;

  public habits = signal<HabitWithStreak[]>([]);
  public isSubmitting = signal(false);
  public errorMessage = signal<string | null>(null);

  public trophyModel = signal<TrophyFormModel>({
    name: this.editingTrophy?.name || this.editingTrophy?.title || '',
    description: this.editingTrophy?.description || 'Logro por consistencia',
    icon: this.editingTrophy?.icon || 'emoji_events',
    targetValue: this.editingTrophy?.required_streak_days || this.editingTrophy?.targetValue || 7,
    targetHabitId: this.editingTrophy?.habit_id || this.editingTrophy?.targetHabitIds?.[0] || '',
  });

  public trophyForm = form(this.trophyModel, (t) => {
    required(t.name, { message: 'El nombre del trofeo es obligatorio.' });
    required(t.icon, { message: 'El icono es obligatorio.' });
    required(t.targetValue, { message: 'El umbral de días es obligatorio.' });
    min(t.targetValue, 1, { message: 'El umbral debe ser al menos 1 día.' });
    required(t.targetHabitId, { message: 'Debes seleccionar un hábito.' });
  });

  ngOnInit() {
    this.habitService.listHabits().subscribe({
      next: (res) => this.habits.set(res || []),
      error: (err: unknown) => console.error('Error al listar hábitos:', err),
    });
  }

  submit() {
    if (this.trophyForm().invalid() || this.isSubmitting()) {
      return;
    }

    const raw = this.trophyForm().value();
    const payload: CreateTrophyPayload = {
      name: raw.name,
      title: raw.name,
      description: raw.description,
      icon: raw.icon,
      color: this.editingTrophy?.color || '#FFD700',
      target_type: 'habit',
      isSynergy: false,
      habit_id: raw.targetHabitId,
      required_streak_days: Number(raw.targetValue),
    };
    this.isSubmitting.set(true);
    this.errorMessage.set(null);

    const request$ =
      this.isEdit && this.editingTrophy
        ? this.trophyService.updateTrophy(this.editingTrophy.id, payload)
        : this.trophyService.createTrophy(payload);

    request$.subscribe({
      next: (res) => {
        this.isSubmitting.set(false);
        this.dialogRef?.close(res);
      },
      error: (err: any) => {
        this.isSubmitting.set(false);
        this.errorMessage.set(
          err?.error?.error || err?.message || 'No se pudo guardar el trofeo. Intentá nuevamente.'
        );
        console.error('Error al guardar trofeo:', err);
      },
    });
  }
}
