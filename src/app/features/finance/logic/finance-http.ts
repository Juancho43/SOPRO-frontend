import { HttpClient, HttpErrorResponse, HttpHeaders } from '@angular/common/http';
import { computed, inject, Injectable, signal } from '@angular/core';
import { catchError, map, Observable, of, tap, throwError } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { AuthHelper } from '../../login/logic/auth-helper';
import {
  BudgetItem,
  BudgetOverview,
  CreateBudgetItemDto,
  CreateMonthlyGoalDto,
  MonthlyGoal,
  MonthlyGoalStatus,
  UpdateBudgetItemDto,
  UpdateMonthlyGoalDto,
} from './finance.model';
import { calculateBudgetSummary } from './finance-engine';
import { FinanceMockStore } from './finance-mock-store';

@Injectable({
  providedIn: 'root',
})
export class FinanceHttp {
  private http = inject(HttpClient);
  private authHelper = inject(AuthHelper);
  private mockStore = inject(FinanceMockStore);

  private readonly goalsBaseUrl = `${environment.apiUrl}/v1/monthly-goals`;
  private readonly budgetBaseUrl = `${environment.apiUrl}/v1/budget`;
  private readonly token = computed(() => this.authHelper.getToken());

  /**
   * Indica si las peticiones están usando el respaldo local por ausencia
   * temporal de los endpoints /api/v1/monthly-goals o /api/v1/budget en el backend activo.
   */
  public readonly isUsingLocalFallback = signal<boolean>(false);

  private getHeaders(): HttpHeaders {
    return new HttpHeaders({
      Authorization: `Bearer ${this.token() || ''}`,
      'Content-Type': 'application/json',
    });
  }

  private withFallback<T>(request$: Observable<T>, fallbackFactory: () => T): Observable<T> {
    return request$.pipe(
      tap(() => this.isUsingLocalFallback.set(false)),
      catchError((error: unknown) => {
        if (error instanceof HttpErrorResponse && error.status === 401) {
          return throwError(() => error);
        }
        this.isUsingLocalFallback.set(true);
        return of(fallbackFactory());
      })
    );
  }

  // --- HU 4.1: Panel de Metas Mensuales ---
  listMonthlyGoals(year: number, month: number): Observable<MonthlyGoal[]> {
    const req$ = this.http
      .get<MonthlyGoal[] | null>(`${this.goalsBaseUrl}?year=${year}&month=${month}`, {
        headers: this.getHeaders(),
      })
      .pipe(map((list) => list ?? []));

    return this.withFallback(req$, () => this.mockStore.listMonthlyGoals(year, month));
  }

  createMonthlyGoal(dto: CreateMonthlyGoalDto): Observable<MonthlyGoal> {
    const req$ = this.http.post<MonthlyGoal>(this.goalsBaseUrl, dto, {
      headers: this.getHeaders(),
    });
    return this.withFallback(req$, () => this.mockStore.createMonthlyGoal(dto));
  }

  updateMonthlyGoal(id: string, dto: UpdateMonthlyGoalDto): Observable<MonthlyGoal> {
    const req$ = this.http.put<MonthlyGoal>(`${this.goalsBaseUrl}/${id}`, dto, {
      headers: this.getHeaders(),
    });
    return this.withFallback(req$, () => this.mockStore.updateMonthlyGoal(id, dto));
  }

  updateMonthlyGoalStatus(id: string, status: MonthlyGoalStatus): Observable<MonthlyGoal> {
    const req$ = this.http.patch<MonthlyGoal>(
      `${this.goalsBaseUrl}/${id}/status`,
      { status },
      { headers: this.getHeaders() }
    );
    return this.withFallback(req$, () => this.mockStore.updateMonthlyGoalStatus(id, status));
  }

  deleteMonthlyGoal(id: string): Observable<void> {
    const req$ = this.http
      .delete<unknown>(`${this.goalsBaseUrl}/${id}`, { headers: this.getHeaders() })
      .pipe(map(() => undefined));

    return this.withFallback(req$, () => {
      this.mockStore.deleteMonthlyGoal(id);
      return undefined;
    });
  }

  // --- HU 4.2: Presupuesto Mensual y Punto de Equilibrio ---
  getMonthlyBudget(year: number, month: number): Observable<BudgetOverview> {
    const req$ = this.http
      .get<BudgetOverview>(`${this.budgetBaseUrl}?year=${year}&month=${month}`, {
        headers: this.getHeaders(),
      })
      .pipe(
        map((overview) => {
          const items = overview?.items ?? [];
          const summary = overview?.summary ?? calculateBudgetSummary(items, year, month);
          return {
            ...summary,
            items,
            summary,
          };
        })
      );

    return this.withFallback(req$, () => this.mockStore.getMonthlyBudget(year, month));
  }

  createBudgetItem(dto: CreateBudgetItemDto): Observable<BudgetItem> {
    const req$ = this.http.post<BudgetItem>(`${this.budgetBaseUrl}/items`, dto, {
      headers: this.getHeaders(),
    });
    return this.withFallback(req$, () => this.mockStore.createBudgetItem(dto));
  }

  updateBudgetItem(id: string, dto: UpdateBudgetItemDto): Observable<BudgetItem> {
    const req$ = this.http.put<BudgetItem>(`${this.budgetBaseUrl}/items/${id}`, dto, {
      headers: this.getHeaders(),
    });
    return this.withFallback(req$, () => this.mockStore.updateBudgetItem(id, dto));
  }

  deleteBudgetItem(id: string): Observable<void> {
    const req$ = this.http
      .delete<unknown>(`${this.budgetBaseUrl}/items/${id}`, { headers: this.getHeaders() })
      .pipe(map(() => undefined));

    return this.withFallback(req$, () => {
      this.mockStore.deleteBudgetItem(id);
      return undefined;
    });
  }

  resetDemoData(): void {
    this.mockStore.resetDemo();
  }
}
