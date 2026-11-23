import { Component, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { FinanceHelper } from '../logic/finance-helper';
import { MonthlyGoal } from '../logic/finance.model';

export interface MonthlyGoalFormData {
  mode: 'create' | 'edit';
  goal?: MonthlyGoal;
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
    const annualRef = raw.annualGoalReferenceId?.trim() || null;
    this.isSubmitting.set(true);

    if (this.data.mode === 'edit' && this.data.goal) {
      this.financeHelper
        .updateMonthlyGoal(this.data.goal.id, {
          title: (raw.title ?? '').trim(),
          description: raw.description?.trim() || '',
          annual_goal_reference_id: annualRef,
        })
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe({
          next: (updated) => {
            this.isSubmitting.set(false);
            this.dialogRef.close(updated);
          },
          error: () => this.isSubmitting.set(false),
        });
      return;
    }

    const period = this.financeHelper.selectedPeriod();
    this.financeHelper
      .createMonthlyGoal({
        year: period.year,
        month: period.month,
        title: (raw.title ?? '').trim(),
        description: raw.description?.trim() || '',
        annual_goal_reference_id: annualRef,
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (created) => {
          this.isSubmitting.set(false);
          this.dialogRef.close(created);
        },
        error: () => this.isSubmitting.set(false),
      });
  }
}
