import { computed, inject, Injectable, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { Observable, tap } from 'rxjs';
import { RitualHelper } from '../../rituals/logic/ritual-helper';
import {
  AnnualGoalOption,
  BudgetItem,
  BudgetOverview,
  BudgetSummary,
  CreateBudgetItemDto,
  CreateMonthlyGoalDto,
  CurrencyCode,
  MonthPeriod,
  MonthlyGoal,
  MonthlyGoalStatus,
  MonthlyGoalsStats,
  UpdateBudgetItemDto,
  UpdateMonthlyGoalDto,
} from './finance.model';
import {
  calculateBreakEvenCoverage,
  calculateBudgetSummary,
  calculateMonthlyGoalsStats,
  calculateTotalCoverage,
  formatMonthLabel,
  getCurrentPeriod,
  shiftMonth,
} from './finance-engine';
import { FinanceHttp } from './finance-http';

const CURRENCY_STORAGE_KEY = 'sopro_finance_currency';

function loadSavedCurrency(): CurrencyCode {
  try {
    const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(CURRENCY_STORAGE_KEY) : null;
    if (raw === 'ARS' || raw === 'USD' || raw === 'EUR') {
      return raw;
    }
  } catch {
    // Usar valor por defecto
  }
  return 'ARS';
}

@Injectable({
  providedIn: 'root',
})
export class FinanceHelper {
  private service = inject(FinanceHttp);
  private ritualHelper = inject(RitualHelper);

  // Período compartido por HU 4.1 (Metas Mensuales) y HU 4.2 (Presupuesto)
  public readonly selectedPeriod = signal<MonthPeriod>(getCurrentPeriod());
  public readonly selectedCurrency = signal<CurrencyCode>(loadSavedCurrency());
  public readonly isUsingLocalFallback = this.service.isUsingLocalFallback;

  public readonly periodLabel = computed<string>(() => {
    const { year, month } = this.selectedPeriod();
    return formatMonthLabel(year, month);
  });

  public readonly isCurrentMonth = computed<boolean>(() => {
    const now = getCurrentPeriod();
    const sel = this.selectedPeriod();
    return now.year === sel.year && now.month === sel.month;
  });

  // --- Recursos Reactivos ---
  private monthlyGoalsResource = rxResource<MonthlyGoal[], MonthPeriod>({
    params: () => this.selectedPeriod(),
    stream: ({ params }) => this.service.listMonthlyGoals(params.year, params.month),
  });

  private budgetResource = rxResource<BudgetOverview, MonthPeriod>({
    params: () => this.selectedPeriod(),
    stream: ({ params }) => this.service.getMonthlyBudget(params.year, params.month),
  });

  // --- Señales Públicas HU 4.1 (Metas Mensuales) ---
  public readonly goals = computed<MonthlyGoal[]>(() =>
    this.monthlyGoalsResource.isLoading() || this.monthlyGoalsResource.error()
      ? []
      : (this.monthlyGoalsResource.value() ?? [])
  );

  public readonly isLoadingGoals = computed<boolean>(() => this.monthlyGoalsResource.isLoading());

  public readonly goalsStats = computed<MonthlyGoalsStats>(() =>
    calculateMonthlyGoalsStats(this.goals())
  );

  /**
   * Obtiene las 10 metas anuales desde el Ritual Diario activo del usuario,
   * o provee referencias numeradas del 1 al 10 si aún no se cargó el ritual del día.
   */
  public readonly annualGoalOptions = computed<AnnualGoalOption[]>(() => {
    const ritual = this.ritualHelper.getRitualByDate();
    const ritualGoals = ritual?.goals ?? [];
    return Array.from({ length: 10 }, (_, idx) => {
      const text = ritualGoals[idx]?.trim();
      return {
        id: String(idx + 1),
        index: idx + 1,
        label: text ? `${idx + 1}. ${text}` : `Meta Anual #${idx + 1}`,
      };
    });
  });

  // --- Señales Públicas HU 4.2 (Presupuesto y Punto de Equilibrio) ---
  public readonly isLoadingBudget = computed<boolean>(() => this.budgetResource.isLoading());

  public readonly budgetItems = computed<BudgetItem[]>(() =>
    this.budgetResource.isLoading() || this.budgetResource.error()
      ? []
      : (this.budgetResource.value()?.items ?? [])
  );

  public readonly budgetSummary = computed<BudgetSummary>(() => {
    const { year, month } = this.selectedPeriod();
    const overview = this.budgetResource.value();
    if (!this.budgetResource.isLoading() && !this.budgetResource.error() && overview) {
      return overview.summary ?? overview;
    }
    return calculateBudgetSummary([], year, month);
  });

  public readonly incomeItems = computed<BudgetItem[]>(() =>
    this.budgetItems().filter((item) => item.type === 'INCOME')
  );

  public readonly fixedExpenseItems = computed<BudgetItem[]>(() =>
    this.budgetItems().filter(
      (item) => item.type === 'EXPENSE' && item.expense_category === 'FIXED'
    )
  );

  public readonly variableExpenseItems = computed<BudgetItem[]>(() =>
    this.budgetItems().filter(
      (item) => item.type === 'EXPENSE' && item.expense_category !== 'FIXED'
    )
  );

  public readonly breakEvenCoveragePercent = computed<number>(() =>
    calculateBreakEvenCoverage(this.budgetSummary())
  );

  public readonly totalCoveragePercent = computed<number>(() =>
    calculateTotalCoverage(this.budgetSummary())
  );

  public readonly displayCurrency = computed<string>(() => {
    const firstItemCurrency = this.budgetItems()[0]?.currency;
    return firstItemCurrency || this.selectedCurrency();
  });

  // --- Navegación de Períodos y Configuración ---
  public previousMonth(): void {
    this.selectedPeriod.update((p) => shiftMonth(p, -1));
  }

  public nextMonth(): void {
    this.selectedPeriod.update((p) => shiftMonth(p, 1));
  }

  public goToCurrentMonth(): void {
    this.selectedPeriod.set(getCurrentPeriod());
  }

  public setCurrency(currency: CurrencyCode): void {
    this.selectedCurrency.set(currency);
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(CURRENCY_STORAGE_KEY, currency);
      }
    } catch {
      // Ignorar errores de almacenamiento
    }
  }

  public reloadAll(): void {
    this.monthlyGoalsResource.reload();
    this.budgetResource.reload();
  }

  // --- Mutaciones HU 4.1 ---
  public createMonthlyGoal(dto: CreateMonthlyGoalDto): Observable<MonthlyGoal> {
    return this.service.createMonthlyGoal(dto).pipe(
      tap(() => this.monthlyGoalsResource.reload())
    );
  }

  public updateMonthlyGoal(id: string, dto: UpdateMonthlyGoalDto): Observable<MonthlyGoal> {
    return this.service.updateMonthlyGoal(id, dto).pipe(
      tap(() => this.monthlyGoalsResource.reload())
    );
  }

  public updateMonthlyGoalStatus(id: string, status: MonthlyGoalStatus): Observable<MonthlyGoal> {
    return this.service.updateMonthlyGoalStatus(id, status).pipe(
      tap(() => this.monthlyGoalsResource.reload())
    );
  }

  public deleteMonthlyGoal(id: string): Observable<void> {
    return this.service.deleteMonthlyGoal(id).pipe(
      tap(() => this.monthlyGoalsResource.reload())
    );
  }

  // --- Mutaciones HU 4.2 ---
  public createBudgetItem(dto: CreateBudgetItemDto): Observable<BudgetItem> {
    return this.service.createBudgetItem(dto).pipe(
      tap(() => this.budgetResource.reload())
    );
  }

  public updateBudgetItem(id: string, dto: UpdateBudgetItemDto): Observable<BudgetItem> {
    return this.service.updateBudgetItem(id, dto).pipe(
      tap(() => this.budgetResource.reload())
    );
  }

  public deleteBudgetItem(id: string): Observable<void> {
    return this.service.deleteBudgetItem(id).pipe(
      tap(() => this.budgetResource.reload())
    );
  }

  public resetDemoData(): void {
    this.service.resetDemoData();
    this.reloadAll();
  }
}
