import {
  BudgetItem,
  BudgetSummary,
  MonthPeriod,
  MonthlyGoal,
  MonthlyGoalsStats,
  MonthlyGoalsSummary,
} from './finance.model';

const MONTH_NAMES_ES = [
  'Enero',
  'Febrero',
  'Marzo',
  'Abril',
  'Mayo',
  'Junio',
  'Julio',
  'Agosto',
  'Septiembre',
  'Octubre',
  'Noviembre',
  'Diciembre',
] as const;

export function roundMoney(value: number): number {
  return Math.round(value * 100) / 100;
}

/**
 * HU 4.2: Calcula el Punto de Equilibrio (Gastos Fijos), Requerimiento Total,
 * Balance Neto Proyectado, estado de solvencia (GREEN/RED) y brechas monetarias.
 */
export function calculateBudgetSummary(
  items: readonly BudgetItem[],
  year: number,
  month: number,
  defaultCurrency: string = 'ARS'
): BudgetSummary {
  let totalIncome = 0;
  let totalFixed = 0;
  let totalVariable = 0;
  const currency = items[0]?.currency || defaultCurrency;

  for (const item of items) {
    const amount = Math.max(0, Number(item.amount) || 0);
    if (item.type === 'INCOME') {
      totalIncome += amount;
    } else if (item.expense_category === 'FIXED') {
      totalFixed += amount;
    } else {
      totalVariable += amount;
    }
  }

  totalIncome = roundMoney(totalIncome);
  totalFixed = roundMoney(totalFixed);
  totalVariable = roundMoney(totalVariable);

  const totalExpenses = roundMoney(totalFixed + totalVariable);
  const netBalance = roundMoney(totalIncome - totalExpenses);
  const isSolvent = netBalance >= 0;
  const deficitGap = netBalance < 0 ? roundMoney(Math.abs(netBalance)) : 0;
  const breakEvenGap = totalIncome < totalFixed ? roundMoney(totalFixed - totalIncome) : 0;

  return {
    year,
    month,
    currency,
    total_income: totalIncome,
    total_fixed_expenses: totalFixed,
    total_variable_expenses: totalVariable,
    total_expenses: totalExpenses,
    net_balance: netBalance,
    break_even_gap: breakEvenGap,
    deficit_gap: deficitGap,
    is_solvent: isSolvent,
    status: isSolvent ? 'GREEN' : 'RED',
  };
}

/**
 * Porcentaje de cobertura del Punto de Equilibrio (Ingresos / Gastos Fijos).
 */
export function calculateBreakEvenCoverage(summary: BudgetSummary): number {
  if (summary.total_fixed_expenses <= 0) {
    return summary.total_income > 0 ? 100 : 0;
  }
  return Math.min(100, Math.round((summary.total_income / summary.total_fixed_expenses) * 100));
}

/**
 * Porcentaje de cobertura del Requerimiento Total (Ingresos / Total Gastos).
 */
export function calculateTotalCoverage(summary: BudgetSummary): number {
  if (summary.total_expenses <= 0) {
    return summary.total_income > 0 ? 100 : 0;
  }
  return Math.min(100, Math.round((summary.total_income / summary.total_expenses) * 100));
}

/**
 * HU 4.1: Calcula métricas de éxito mensual y cobertura de metas anuales,
 * respetando el resumen devuelto por el backend si está disponible.
 */
export function calculateMonthlyGoalsStats(
  goals: readonly MonthlyGoal[],
  backendSummary?: MonthlyGoalsSummary | null
): MonthlyGoalsStats {
  const coveredSet = new Set<string>();
  let pending = 0;
  let inProgress = 0;
  let achieved = 0;

  for (const goal of goals) {
    if (goal.status === 'ACHIEVED') achieved++;
    else if (goal.status === 'IN_PROGRESS') inProgress++;
    else pending++;

    if (goal.annual_goal_reference_id) {
      coveredSet.add(goal.annual_goal_reference_id);
    }
  }

  if (backendSummary) {
    return {
      total: backendSummary.total_goals,
      pending: backendSummary.pending_goals,
      inProgress: backendSummary.in_progress_goals,
      achieved: backendSummary.achieved_goals,
      completionPercent: Math.round(backendSummary.completion_percent),
      coveredAnnualGoalIds: Array.from(coveredSet),
    };
  }

  const total = goals.length;
  const completionPercent = total === 0 ? 0 : Math.round((achieved / total) * 100);

  return {
    total,
    pending,
    inProgress,
    achieved,
    completionPercent,
    coveredAnnualGoalIds: Array.from(coveredSet),
  };
}

export function formatMonthLabel(year: number, month: number): string {
  const safeIndex = Math.max(0, Math.min(11, month - 1));
  return `${MONTH_NAMES_ES[safeIndex]} ${year}`;
}

export function shiftMonth(period: MonthPeriod, delta: number): MonthPeriod {
  const totalMonths = period.year * 12 + (period.month - 1) + delta;
  const year = Math.floor(totalMonths / 12);
  const month = (((totalMonths % 12) + 12) % 12) + 1;
  return { year, month };
}

export function getCurrentPeriod(referenceDate: Date = new Date()): MonthPeriod {
  return {
    year: referenceDate.getFullYear(),
    month: referenceDate.getMonth() + 1,
  };
}

export function formatMoney(amount: number, currency: string = 'ARS'): string {
  const symbolMap: Record<string, string> = {
    ARS: '$',
    USD: 'US$',
    EUR: '€',
  };
  const symbol = symbolMap[currency] ?? `${currency} `;
  const sign = amount < 0 ? '-' : '';
  const abs = Math.abs(amount);
  const formatted = new Intl.NumberFormat('es-AR', {
    minimumFractionDigits: abs % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(abs);
  return `${sign}${symbol}${formatted}`;
}
