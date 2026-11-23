// --- HU 4.1: Panel de Metas Mensuales ---
export type MonthlyGoalStatus = 'PENDING' | 'IN_PROGRESS' | 'ACHIEVED';

export interface MonthlyGoal {
  id: string;
  user_id: string;
  year: number;
  month: number; // 1 - 12
  title: string;
  description?: string;
  annual_goal_reference_id?: string | null;
  status: MonthlyGoalStatus;
  achieved_at?: string | null;
  created_at: string;
  updated_at: string;
}

export interface MonthlyGoalsSummary {
  year: number;
  month: number;
  total_goals: number;
  pending_goals: number;
  in_progress_goals: number;
  achieved_goals: number;
  completion_percent: number;
}

export interface MonthlyGoalsResponse {
  goals: MonthlyGoal[];
  summary: MonthlyGoalsSummary;
}

export interface CreateMonthlyGoalDto {
  year: number;
  month: number;
  title: string;
  description?: string;
  annual_goal_reference_id?: string;
}

export interface UpdateMonthlyGoalDto {
  year?: number;
  month?: number;
  title?: string;
  description?: string;
  annual_goal_reference_id?: string;
}

export interface AnnualGoalOption {
  id: string; // '1'..'10'
  index: number;
  label: string;
}

export interface MonthlyGoalsStats {
  total: number;
  pending: number;
  inProgress: number;
  achieved: number;
  completionPercent: number;
  coveredAnnualGoalIds: string[];
}

// --- HU 4.2: Presupuesto Mensual y Punto de Equilibrio ---
export type BudgetItemType = 'INCOME' | 'EXPENSE';
export type ExpenseCategory = 'FIXED' | 'VARIABLE';
export type BudgetStatus = 'GREEN' | 'RED';
export type CurrencyCode = 'ARS' | 'USD' | 'EUR';

export interface BudgetItem {
  id: string;
  user_id: string;
  year: number;
  month: number; // 1 - 12
  type: BudgetItemType;
  expense_category?: ExpenseCategory | null;
  concept: string;
  amount: number;
  currency: string;
  created_at: string;
  updated_at?: string;
}

export interface BudgetSummary {
  year: number;
  month: number;
  currency: string;
  total_income: number;
  total_fixed_expenses: number; // Punto de equilibrio base
  total_variable_expenses: number;
  total_expenses: number;
  net_balance: number;
  break_even_gap: number; // Brecha monetaria para cubrir gastos fijos
  deficit_gap: number; // Brecha monetaria para cubrir gastos totales
  is_solvent: boolean; // true si net_balance >= 0
  status: BudgetStatus; // 'GREEN' | 'RED'
}

export interface BudgetResponse {
  items: BudgetItem[];
  summary: BudgetSummary;
}

export interface CreateBudgetItemDto {
  year: number;
  month: number;
  type: BudgetItemType;
  expense_category?: ExpenseCategory;
  concept: string;
  amount: number;
  currency: string;
}

export interface UpdateBudgetItemDto {
  year?: number;
  month?: number;
  type?: BudgetItemType;
  expense_category?: ExpenseCategory;
  concept?: string;
  amount?: number;
  currency?: string;
}

export interface MonthPeriod {
  year: number;
  month: number; // 1 - 12
}
