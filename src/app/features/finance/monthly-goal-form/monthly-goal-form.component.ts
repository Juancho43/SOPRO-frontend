import { Component, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { extractApiErrorMessage, FinanceHelper } from '../logic/finance-helper';
import { MonthlyGoal } from '../logic/finance.model';

export interface MonthlyGoalFormData {
  mode: 'create' | 'edit';
  goal?: MonthlyGoal;
  preselectedAnnualGoalId?: string;
}

@Component({
  selector: 'app-monthly-goal-form',
  imports: [ReactiveFormsModule],
  templateUrl: './monthly-goal-form.component.html',
  styleUrl: './monthly-goal-form.component.scss',
})
export class MonthlyGoalFormComponent implements OnInit {
  private fb = inject(FormBuilder);
  private financeHelper = inject(FinanceHelper);
  private dialogRef = inject(MatDialogRef<MonthlyGoalFormComponent>);
  private destroyRef = inject(DestroyRef);

  protected readonly data = inject<MonthlyGoalFormData>(MAT_DIALOG_DATA, { optional: true }) ?? {
    mode: 'create',
  };

  protected readonly annualGoalOptions = this.financeHelper.annualGoalOptions;
  protected readonly periodLabel = this.financeHelper.periodLabel;
  protected readonly isSubmitting = signal(false);
  protected readonly submitError = signal<string | null>(null);

  protected readonly form = this.fb.group({
    title: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(255)]],
    description: ['', [Validators.maxLength(500)]],
    annualGoalReferenceId: [''],
  });

  ngOnInit(): void {
    if (this.data.mode === 'edit' && this.data.goal) {
      this.form.patchValue({
        title: this.data.goal.title,
        description: this.data.goal.description ?? '',
        annualGoalReferenceId: this.data.goal.annual_goal_reference_id ?? '',
      });
    } else if (this.data.preselectedAnnualGoalId) {
      this.form.patchValue({
        annualGoalReferenceId: this.data.preselectedAnnualGoalId,
      });
    }
  }

  protected close(): void {
    this.dialogRef.close();
  }

  protected onSubmit(): void {
    if (this.form.invalid || this.isSubmitting()) {
      this.form.markAllAsTouched();
      return;
    }

    const raw = this.form.getRawValue();
    const trimmedAnnualRef = raw.annualGoalReferenceId?.trim() ?? '';
    this.isSubmitting.set(true);
    this.submitError.set(null);

    if (this.data.mode === 'edit' && this.data.goal) {
      this.financeHelper
        .updateMonthlyGoal(this.data.goal.id, {
          title: (raw.title ?? '').trim(),
          description: raw.description?.trim() || '',
          // El backend Go limpia la referencia anual cuando recibe cadena vacía ""
          annual_goal_reference_id: trimmedAnnualRef,
        })
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe({
          next: (updated) => {
            this.isSubmitting.set(false);
            this.dialogRef.close(updated);
          },
          error: (err: unknown) => {
            this.isSubmitting.set(false);
            this.submitError.set(extractApiErrorMessage(err, 'No se pudo actualizar la meta mensual.'));
          },
        });
      return;
    }

    const period = this.financeHelper.selectedPeriod();
    this.financeHelper
      .createMonthlyGoal({
        year: period.year,
        month: period.month,
        title: (raw.title ?? '').trim(),
        description: raw.description?.trim() || undefined,
        annual_goal_reference_id: trimmedAnnualRef || undefined,
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (created) => {
          this.isSubmitting.set(false);
          this.dialogRef.close(created);
        },
        error: (err: unknown) => {
          this.isSubmitting.set(false);
          this.submitError.set(extractApiErrorMessage(err, 'No se pudo crear la meta mensual.'));
        },
      });
  }
}
