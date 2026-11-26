import { HttpClient, HttpHeaders } from '@angular/common/http';
import { computed, inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { AuthHelper } from '../../login/logic/auth-helper';
import {
  CreateDailyGoalDto,
  DailyGoal,
  FocusmateTimeStatsResponse,
  GoalHierarchyNodeApi,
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
}
