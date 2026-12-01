import { Component, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { extractApiErrorMessage, FinanceHelper } from '../logic/finance-helper';
import {
  BudgetItem,
  BudgetItemType,
  CurrencyCode,
  ExpenseCategory,
} from '../logic/finance.model';

export interface BudgetItemFormData {
  mode: 'create' | 'edit';
  item?: BudgetItem;
  defaultType?: BudgetItemType;
}

@Component({
  selector: 'app-budget-item-form',
  imports: [ReactiveFormsModule],
  templateUrl: './budget-item-form.component.html',
  styleUrl: './budget-item-form.component.scss',
})
export class BudgetItemFormComponent implements OnInit {
  private fb = inject(FormBuilder);
  private financeHelper = inject(FinanceHelper);
  private dialogRef = inject(MatDialogRef<BudgetItemFormComponent>);
  private destroyRef = inject(DestroyRef);
  protected readonly data = inject<BudgetItemFormData>(MAT_DIALOG_DATA, { optional: true }) ?? {
    mode: 'create',
  };

  protected readonly isSubmitting = signal(false);
  protected readonly submitError = signal<string | null>(null);
  protected readonly selectedType = signal<BudgetItemType>('EXPENSE');
  protected readonly selectedCategory = signal<ExpenseCategory>('FIXED');
  protected readonly currencies: readonly CurrencyCode[] = ['ARS', 'USD', 'EUR'];

  protected readonly form = this.fb.group({
    concept: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(255)]],
    amount: [null as number | null, [Validators.required, Validators.min(0.01)]],
    currency: [this.financeHelper.selectedCurrency() as CurrencyCode, [Validators.required]],
  });

  ngOnInit(): void {
    if (this.data.mode === 'edit' && this.data.item) {
      const item = this.data.item;
      this.selectedType.set(item.type);
      if (item.expense_category) {
        this.selectedCategory.set(item.expense_category);
      }
      this.form.patchValue({
        concept: item.concept,
        amount: item.amount,
        currency: (item.currency as CurrencyCode) || this.financeHelper.selectedCurrency(),
      });
    } else if (this.data.defaultType) {
      this.selectedType.set(this.data.defaultType);
    }
  }

  protected setType(type: BudgetItemType): void {
    this.selectedType.set(type);
  }

  protected setCategory(category: ExpenseCategory): void {
    this.selectedCategory.set(category);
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
    const type = this.selectedType();
    const expenseCategory = type === 'EXPENSE' ? this.selectedCategory() : undefined;
    const currency = (raw.currency as CurrencyCode) || this.financeHelper.selectedCurrency();
    this.financeHelper.setCurrency(currency);

    this.isSubmitting.set(true);
    this.submitError.set(null);

    if (this.data.mode === 'edit' && this.data.item) {
      this.financeHelper
        .updateBudgetItem(this.data.item.id, {
          type,
          expense_category: expenseCategory,
          concept: (raw.concept ?? '').trim(),
          amount: Number(raw.amount),
          currency,
        })
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe({
          next: (updated) => {
            this.isSubmitting.set(false);
            this.dialogRef.close(updated);
          },
          error: (err: unknown) => {
            this.isSubmitting.set(false);
            this.submitError.set(extractApiErrorMessage(err, 'No se pudo actualizar la partida.'));
          },
        });
      return;
    }

    const period = this.financeHelper.selectedPeriod();
    this.financeHelper
      .createBudgetItem({
        year: period.year,
        month: period.month,
        type,
        expense_category: expenseCategory,
        concept: (raw.concept ?? '').trim(),
        amount: Number(raw.amount),
        currency,
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (created) => {
          this.isSubmitting.set(false);
          this.dialogRef.close(created);
        },
        error: (err: unknown) => {
          this.isSubmitting.set(false);
          this.submitError.set(extractApiErrorMessage(err, 'No se pudo registrar la partida.'));
        },
      });
  }
}
