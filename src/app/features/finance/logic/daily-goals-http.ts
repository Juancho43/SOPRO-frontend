import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { computed, inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { AuthHelper } from '../../login/logic/auth-helper';
import {
  CreateDailyGoalDto,
  DailyGoal,
  FocusmateTimeStatsResponse,
  GoalByHabitOrDomainItem,
  GoalHierarchyNodeApi,
  GoalsAuditResponse,
  HierarchyStatusFilter,
  LinkFocusmateSessionRequest,
  LinkFocusmateSessionResponse,
  ToggleDailyGoalResponse,
  UpdateDailyGoalDto,
} from './tactical-goals.model';

@Injectable({
  providedIn: 'root',
})
export class DailyGoalsHttp {
  private http = inject(HttpClient);
  private authHelper = inject(AuthHelper);

  private readonly dailyGoalsBaseUrl = `${environment.apiUrl}/v1/daily-goals`;
  private readonly hierarchyUrl = `${environment.apiUrl}/v1/goals/hierarchy`;
  private readonly focusmateBaseUrl = `${environment.apiUrl}/v1/integrations/focusmate`;
  private readonly token = computed(() => this.authHelper.getToken());

  private getHeaders(): HttpHeaders {
    return new HttpHeaders({
      Authorization: `Bearer ${this.token() || ''}`,
      'Content-Type': 'application/json',
    });
  }

  // --- HU 4.3: Metas Diarias ---
  public getDailyGoalsByDate(date: string): Observable<DailyGoal[]> {
    return this.http
      .get<DailyGoal[] | null>(`${this.dailyGoalsBaseUrl}?date=${date}`, {
        headers: this.getHeaders(),
      })
      .pipe(map((list) => list ?? []));
  }

  public createDailyGoal(dto: CreateDailyGoalDto): Observable<DailyGoal> {
    return this.http.post<DailyGoal>(this.dailyGoalsBaseUrl, dto, {
      headers: this.getHeaders(),
    });
  }

  public toggleDailyGoal(id: string): Observable<ToggleDailyGoalResponse> {
    return this.http.patch<ToggleDailyGoalResponse>(
      `${this.dailyGoalsBaseUrl}/${id}/toggle`,
      {},
      { headers: this.getHeaders() }
    );
  }

  public updateDailyGoal(id: string, dto: UpdateDailyGoalDto): Observable<DailyGoal> {
    return this.http.put<DailyGoal>(`${this.dailyGoalsBaseUrl}/${id}`, dto, {
      headers: this.getHeaders(),
    });
  }

  public deleteDailyGoal(id: string): Observable<void> {
    return this.http
      .delete<unknown>(`${this.dailyGoalsBaseUrl}/${id}`, {
        headers: this.getHeaders(),
      })
      .pipe(map(() => undefined));
  }

  // --- HU 4.4: Vista Jerárquica de Metas ---
  public getGoalHierarchy(
    year: number,
    month: number,
    status: HierarchyStatusFilter = 'ALL'
  ): Observable<GoalHierarchyNodeApi[]> {
    const query = `year=${year}&month=${month}&status=${status}`;
    return this.http
      .get<GoalHierarchyNodeApi[] | null>(`${this.hierarchyUrl}?${query}`, {
        headers: this.getHeaders(),
      })
      .pipe(map((nodes) => nodes ?? []));
  }

  // --- HU 4.5: Vinculación con Focusmate y Estadísticas de Tiempo ---
  public linkFocusmateSession(
    sessionId: string,
    payload: LinkFocusmateSessionRequest
  ): Observable<LinkFocusmateSessionResponse> {
    return this.http.post<LinkFocusmateSessionResponse>(
      `${this.focusmateBaseUrl}/sessions/${sessionId}/link-daily-goals`,
      payload,
      { headers: this.getHeaders() }
    );
  }

  public getFocusmateStatsByDailyGoal(
    from: string,
    to: string
  ): Observable<FocusmateTimeStatsResponse> {
    return this.http
      .get<FocusmateTimeStatsResponse | null>(
        `${this.focusmateBaseUrl}/stats/by-daily-goal?from=${from}&to=${to}`,
        { headers: this.getHeaders() }
      )
      .pipe(
        map(
          (res) =>
            res ?? {
              from,
              to,
              daily_stats: [],
              rollup_by_monthly_goal: [],
              rollup_by_annual_goal: [],
            }
        )
      );
  }

  // --- HU 4.8: Historial de Metas por Hábito y Dominio ---
  public getGoalsByClassification(filters: {
    domainId?: string;
    habitId?: string;
    status?: 'COMPLETED' | 'PENDING' | 'ALL';
    from?: string;
    to?: string;
  }): Observable<GoalsAuditResponse> {
    let params = new HttpParams();
    if (filters.domainId) params = params.set('domainId', filters.domainId);
    if (filters.habitId) params = params.set('habitId', filters.habitId);
    if (filters.status) params = params.set('status', filters.status);
    if (filters.from) params = params.set('from', filters.from);
    if (filters.to) params = params.set('to', filters.to);

    return this.http
      .get<Record<string, unknown>>(`${this.dailyGoalsBaseUrl}/by-classification`, {
        headers: this.getHeaders(),
        params,
      })
      .pipe(map((raw) => this.mapAuditResponse(raw ?? {}, filters)));
  }

  private mapAuditResponse(
    raw: Record<string, unknown>,
    filters: {
      domainId?: string;
      habitId?: string;
      status?: 'COMPLETED' | 'PENDING' | 'ALL';
      from?: string;
      to?: string;
    }
  ): GoalsAuditResponse {
    const rawItems = (raw['items'] ?? []) as Record<string, unknown>[];
    const items: GoalByHabitOrDomainItem[] = rawItems.map((it) => {
      const mg = (it['monthly_goal'] ?? it['monthlyGoal']) as Record<string, unknown> | undefined;
      const hab = (it['habit'] ?? {}) as Record<string, unknown>;
      const dom = (it['domain'] ?? {}) as Record<string, unknown>;
      return {
        goalId: String(it['goal_id'] ?? it['goalId'] ?? it['id'] ?? ''),
        title: String(it['title'] ?? ''),
        date: String(it['date'] ?? ''),
        isCompleted: Boolean(it['is_completed'] ?? it['isCompleted'] ?? false),
        completedAt: it['completed_at']
          ? String(it['completed_at'])
          : it['completedAt']
            ? String(it['completedAt'])
            : undefined,
        monthlyGoal: mg
          ? { id: String(mg['id'] ?? ''), title: String(mg['title'] ?? '') }
          : undefined,
        habit: {
          id: String(hab['id'] ?? ''),
          name: String(hab['name'] ?? ''),
        },
        domain: {
          id: String(dom['id'] ?? ''),
          name: String(dom['name'] ?? ''),
          color: String(dom['color'] ?? dom['color_hex'] ?? '#4f6bed'),
        },
      };
    });

    const rawSummary = (raw['summary'] ?? {}) as Record<string, unknown>;
    const rawBreakdown = (rawSummary['breakdown_by_habit'] ??
      rawSummary['breakdownByHabit'] ??
      []) as Record<string, unknown>[];

    const totalGoals = Number(
      rawSummary['total_goals'] ?? rawSummary['totalGoals'] ?? items.length
    );
    const completedGoals = Number(
      rawSummary['completed_goals'] ??
        rawSummary['completedGoals'] ??
        items.filter((i) => i.isCompleted).length
    );
    const completionRatePercentage = Number(
      rawSummary['completion_rate_percentage'] ??
        rawSummary['completionRatePercentage'] ??
        (totalGoals > 0 ? Math.round((completedGoals / totalGoals) * 100) : 0)
    );

    return {
      filters: {
        domainId: filters.domainId,
        habitId: filters.habitId,
        from: filters.from,
        to: filters.to,
        status: filters.status ?? 'ALL',
      },
      summary: {
        totalGoals,
        completedGoals,
        completionRatePercentage,
        breakdownByHabit: rawBreakdown.map((b) => ({
          habitId: String(b['habit_id'] ?? b['habitId'] ?? ''),
          habitName: String(b['habit_name'] ?? b['habitName'] ?? ''),
          completedCount: Number(b['completed_count'] ?? b['completedCount'] ?? 0),
        })),
      },
      items,
    };
  }
}
