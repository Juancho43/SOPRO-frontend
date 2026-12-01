import { Component, computed, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { DialogHelper } from '../../../core/helpers/dialog-helper';
import {
  BudgetItemFormComponent,
  BudgetItemFormData,
} from '../budget-item-form/budget-item-form.component';
import { formatMoney } from '../logic/finance-engine';
import { FinanceHelper } from '../logic/finance-helper';
import { BudgetItem, BudgetItemType } from '../logic/finance.model';

type BudgetFilter = 'ALL' | 'INCOME' | 'FIXED' | 'VARIABLE';

@Component({
  selector: 'app-budget-panel',
  imports: [],
  templateUrl: './budget-panel.component.html',
  styleUrl: './budget-panel.component.scss',
})
export class BudgetPanelComponent {
  private financeHelper = inject(FinanceHelper);
  private dialogHelper = inject(DialogHelper);
  private destroyRef = inject(DestroyRef);

  protected readonly summary = this.financeHelper.budgetSummary;
  protected readonly items = this.financeHelper.budgetItems;
  protected readonly isLoading = this.financeHelper.isLoadingBudget;
  protected readonly loadError = this.financeHelper.budgetError;
  protected readonly breakEvenCoverage = this.financeHelper.breakEvenCoveragePercent;
  protected readonly currency = this.financeHelper.displayCurrency;

  protected readonly activeFilter = signal<BudgetFilter>('ALL');
  protected readonly confirmDeleteId = signal<string | null>(null);

  protected readonly filteredItems = computed<BudgetItem[]>(() => {
    const filter = this.activeFilter();
    const list = this.items();
    if (filter === 'INCOME') return list.filter((i) => i.type === 'INCOME');
    if (filter === 'FIXED') {
      return list.filter((i) => i.type === 'EXPENSE' && i.expense_category === 'FIXED');
    }
    if (filter === 'VARIABLE') {
      return list.filter((i) => i.type === 'EXPENSE' && i.expense_category !== 'FIXED');
    }
    return list;
  });

  protected formatAmount(amount: number, currencyOverride?: string): string {
    return formatMoney(amount, currencyOverride || this.currency());
  }

  protected setFilter(filter: BudgetFilter): void {
    this.activeFilter.set(filter);
  }

  protected openCreateModal(defaultType: BudgetItemType = 'EXPENSE'): void {
    const data: BudgetItemFormData = { mode: 'create', defaultType };
    this.dialogHelper.open(BudgetItemFormComponent, { data });
  }

  protected openEditModal(item: BudgetItem): void {
    const data: BudgetItemFormData = { mode: 'edit', item };
    this.dialogHelper.open(BudgetItemFormComponent, { data });
  }

  protected requestDelete(id: string): void {
    this.confirmDeleteId.set(id);
  }

  protected cancelDelete(): void {
    this.confirmDeleteId.set(null);
  }

  protected reload(): void {
    this.financeHelper.reloadBudget();
  }

  protected confirmDelete(id: string): void {
    this.financeHelper
      .deleteBudgetItem(id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => {
        this.confirmDeleteId.set(null);
      });
  }
}
