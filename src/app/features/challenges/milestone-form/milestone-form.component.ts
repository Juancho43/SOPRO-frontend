import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { FormField, form, required, maxLength } from '@angular/forms/signals';
import { MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { getLocalDateString } from '../../../core/logic/date-utils';
import { ChallengeHelper } from '../logic/challenge-helper';

interface MilestoneFormModel {
  title: string;
  dueDate: string;
}

@Component({
  selector: 'app-milestone-form',
  imports: [FormsModule, FormField],
  templateUrl: './milestone-form.component.html',
  styleUrl: './milestone-form.component.scss',
})
export class MilestoneFormComponent {
  private dialogRef = inject(MatDialogRef<MilestoneFormComponent>);
  private challengeHelper = inject(ChallengeHelper);
  public data: { challengeId: string; minDate?: string; maxDate?: string } =
    inject(MAT_DIALOG_DATA);

  public isSubmitting = signal(false);
  public errorMessage = signal<string | null>(null);

  public milestoneModel = signal<MilestoneFormModel>({
    title: '',
    dueDate: this.data.minDate || getLocalDateString(),
  });

  public milestoneForm = form(this.milestoneModel, (p) => {
    required(p.title, { message: 'El título del hito es obligatorio.' });
    maxLength(p.title, 120, { message: 'El título no puede exceder 120 caracteres.' });
    required(p.dueDate, { message: 'La fecha límite es obligatoria.' });
  });

  public isDueDateOutOfRange = computed(() => {
    const dueStr = this.milestoneModel().dueDate;
    if (!dueStr) return false;
    const due = new Date(dueStr);
    if (this.data.minDate && due < new Date(this.data.minDate)) return true;
    if (this.data.maxDate && due > new Date(this.data.maxDate)) return true;
    return false;
  });

  public isSubmitDisabled = computed(() => {
    return (
      this.milestoneForm().invalid() ||
      this.isDueDateOutOfRange() ||
      this.isSubmitting()
    );
  });

  public submit() {
    if (this.isSubmitDisabled()) return;

    const val = this.milestoneForm().value();
    const payload = {
      title: val.title,
      due_date: val.dueDate,
    };
    this.isSubmitting.set(true);
    this.errorMessage.set(null);

    this.challengeHelper.addMilestone(this.data.challengeId, payload).subscribe({
      next: (res) => {
        this.isSubmitting.set(false);
        this.dialogRef.close(res);
      },
      error: (err: any) => {
        this.isSubmitting.set(false);
        this.errorMessage.set(
          err?.error?.error || err?.message || 'No se pudo guardar el hito. Intentá nuevamente.'
        );
        console.error('Error al agregar el hito:', err);
      },
    });
  }

  public close() {
    this.dialogRef.close();
  }
}
