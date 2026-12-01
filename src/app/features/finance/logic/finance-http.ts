import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import {
  BudgetItem,
  BudgetResponse,
  CreateBudgetItemDto,
  CreateMonthlyGoalDto,
  MonthlyGoal,
  MonthlyGoalsResponse,
  MonthlyGoalStatus,
  UpdateBudgetItemDto,
  UpdateMonthlyGoalDto,
} from './finance.model';
import { calculateBudgetSummary } from './finance-engine';

@Injectable({
  providedIn: 'root',
})
export class FinanceHttp {
  private http = inject(HttpClient);

  private readonly goalsBaseUrl = `${environment.apiUrl}/v1/monthly-goals`;
  private readonly budgetBaseUrl = `${environment.apiUrl}/v1/budget`;

  // --- HU 4.1: Panel de Metas Mensuales ---
  listMonthlyGoals(year: number, month: number): Observable<MonthlyGoalsResponse> {
    return this.http
      .get<MonthlyGoalsResponse | MonthlyGoal[] | null>(
        `${this.goalsBaseUrl}?year=${year}&month=${month}`
      )
      .pipe(
        map((res) => {
          if (Array.isArray(res)) {
            const goals = res;
            const achieved = goals.filter((g) => g.status === 'ACHIEVED').length;
            const inProgress = goals.filter((g) => g.status === 'IN_PROGRESS').length;
            const pending = goals.filter((g) => g.status === 'PENDING').length;
            const total = goals.length;
            return {
              goals,
              summary: {
                year,
                month,
                total_goals: total,
                pending_goals: pending,
                in_progress_goals: inProgress,
                achieved_goals: achieved,
                completion_percent: total > 0 ? Math.round((achieved / total) * 100) : 0,
              },
            };
          }

          const goals = res?.goals ?? [];
          return {
            goals,
            summary: res?.summary ?? {
              year,
              month,
              total_goals: goals.length,
              pending_goals: 0,
              in_progress_goals: 0,
              achieved_goals: 0,
              completion_percent: 0,
            },
          };
        })
      );
  }

  createMonthlyGoal(dto: CreateMonthlyGoalDto): Observable<MonthlyGoal> {
    return this.http.post<MonthlyGoal>(this.goalsBaseUrl, dto);
  }

  updateMonthlyGoal(id: string, dto: UpdateMonthlyGoalDto): Observable<MonthlyGoal> {
    return this.http.put<MonthlyGoal>(`${this.goalsBaseUrl}/${id}`, dto);
  }

  updateMonthlyGoalStatus(id: string, status: MonthlyGoalStatus): Observable<MonthlyGoal> {
    return this.http.patch<MonthlyGoal>(`${this.goalsBaseUrl}/${id}/status`, { status });
  }

  deleteMonthlyGoal(id: string): Observable<void> {
    return this.http
      .delete<{ message?: string }>(`${this.goalsBaseUrl}/${id}`)
      .pipe(map(() => undefined));
  }

  // --- HU 4.2: Presupuesto Mensual y Punto de Equilibrio ---
  getMonthlyBudget(year: number, month: number): Observable<BudgetResponse> {
    return this.http
      .get<BudgetResponse | null>(`${this.budgetBaseUrl}?year=${year}&month=${month}`)
      .pipe(
        map((res) => {
          const items = res?.items ?? [];
          const summary = res?.summary ?? calculateBudgetSummary(items, year, month);
          return { items, summary };
        })
      );
  }

  createBudgetItem(dto: CreateBudgetItemDto): Observable<BudgetItem> {
    return this.http.post<BudgetItem>(`${this.budgetBaseUrl}/items`, dto);
  }

  updateBudgetItem(id: string, dto: UpdateBudgetItemDto): Observable<BudgetItem> {
    return this.http.put<BudgetItem>(`${this.budgetBaseUrl}/items/${id}`, dto);
  }

  deleteBudgetItem(id: string): Observable<void> {
    return this.http
      .delete<{ message?: string }>(`${this.budgetBaseUrl}/items/${id}`)
      .pipe(map(() => undefined));
  }
}
