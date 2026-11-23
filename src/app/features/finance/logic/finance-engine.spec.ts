import { describe, expect, it } from 'vitest';
import {
  calculateBreakEvenCoverage,
  calculateBudgetSummary,
  calculateMonthlyGoalsStats,
  formatMonthLabel,
  shiftMonth,
} from './finance-engine';
import { BudgetItem, MonthlyGoal } from './finance.model';

describe('finance-engine (HU 4.1 y HU 4.2)', () => {
  describe('HU 4.2 - Presupuesto Mensual y Punto de Equilibrio', () => {
    it('calculates break-even (fixed), total expenses, net balance and green solvency when income >= expenses', () => {
      const items: BudgetItem[] = [
        {
          id: '1',
          user_id: 'u1',
          year: 2026,
          month: 11,
          type: 'INCOME',
          concept: 'Sueldo',
          amount: 1000,
          currency: 'USD',
          created_at: '',
        },
        {
          id: '2',
          user_id: 'u1',
          year: 2026,
          month: 11,
          type: 'EXPENSE',
          expense_category: 'FIXED',
          concept: 'Alquiler',
          amount: 600,
          currency: 'USD',
          created_at: '',
        },
        {
          id: '3',
          user_id: 'u1',
          year: 2026,
          month: 11,
          type: 'EXPENSE',
          expense_category: 'VARIABLE',
          concept: 'Salidas',
          amount: 250,
          currency: 'USD',
          created_at: '',
        },
      ];

      const summary = calculateBudgetSummary(items, 2026, 11);
      expect(summary.total_income).toBe(1000);
      expect(summary.total_fixed_expenses).toBe(600);
      expect(summary.total_variable_expenses).toBe(250);
      expect(summary.total_expenses).toBe(850);
      expect(summary.net_balance).toBe(150);
      expect(summary.is_solvent).toBe(true);
      expect(summary.deficit_gap).toBe(0);
      expect(summary.break_even_gap).toBe(0);
      expect(calculateBreakEvenCoverage(summary)).toBe(100);
    });

    it('detects red deficit state and computes both total deficit gap and break-even gap', () => {
      const items: BudgetItem[] = [
        {
          id: '1',
          user_id: 'u1',
          year: 2026,
          month: 11,
          type: 'INCOME',
          concept: 'Freelance',
          amount: 500,
          currency: 'USD',
          created_at: '',
        },
        {
          id: '2',
          user_id: 'u1',
          year: 2026,
          month: 11,
          type: 'EXPENSE',
          expense_category: 'FIXED',
          concept: 'Alquiler + Gym',
          amount: 700,
          currency: 'USD',
          created_at: '',
        },
        {
          id: '3',
          user_id: 'u1',
          year: 2026,
          month: 11,
          type: 'EXPENSE',
          expense_category: 'VARIABLE',
          concept: 'Ocio',
          amount: 100,
          currency: 'USD',
          created_at: '',
        },
      ];

      const summary = calculateBudgetSummary(items, 2026, 11);
      expect(summary.total_expenses).toBe(800);
      expect(summary.net_balance).toBe(-300);
      expect(summary.is_solvent).toBe(false);
      expect(summary.deficit_gap).toBe(300);
      expect(summary.break_even_gap).toBe(200);
      expect(calculateBreakEvenCoverage(summary)).toBe(71);
    });
  });

  describe('HU 4.1 - Metas Mensuales y Períodos', () => {
    it('computes monthly completion percentage and covered annual goal IDs', () => {
      const goals: MonthlyGoal[] = [
        {
          id: 'g1',
          user_id: 'u1',
          year: 2026,
          month: 11,
          title: 'Meta 1',
          annual_goal_reference_id: '1',
          status: 'ACHIEVED',
          created_at: '',
          updated_at: '',
        },
        {
          id: 'g2',
          user_id: 'u1',
          year: 2026,
          month: 11,
          title: 'Meta 2',
          annual_goal_reference_id: '3',
          status: 'IN_PROGRESS',
          created_at: '',
          updated_at: '',
        },
        {
          id: 'g3',
          user_id: 'u1',
          year: 2026,
          month: 11,
          title: 'Meta 3',
          annual_goal_reference_id: '1',
          status: 'PENDING',
          created_at: '',
          updated_at: '',
        },
        {
          id: 'g4',
          user_id: 'u1',
          year: 2026,
          month: 11,
          title: 'Meta 4',
          annual_goal_reference_id: null,
          status: 'ACHIEVED',
          created_at: '',
          updated_at: '',
        },
      ];

      const stats = calculateMonthlyGoalsStats(goals);
      expect(stats.total).toBe(4);
      expect(stats.achieved).toBe(2);
      expect(stats.inProgress).toBe(1);
      expect(stats.pending).toBe(1);
      expect(stats.completionPercent).toBe(50);
      expect(stats.coveredAnnualGoalIds).toEqual(['1', '3']);
    });

    it('shifts months cleanly across year boundaries and formats Spanish labels', () => {
      expect(shiftMonth({ year: 2026, month: 1 }, -1)).toEqual({ year: 2025, month: 12 });
      expect(shiftMonth({ year: 2026, month: 12 }, 1)).toEqual({ year: 2027, month: 1 });
      expect(formatMonthLabel(2026, 11)).toBe('Noviembre 2026');
    });
  });
});
