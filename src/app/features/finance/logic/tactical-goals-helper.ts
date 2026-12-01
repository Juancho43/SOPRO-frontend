import { computed, effect, inject, Injectable, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { Observable, tap } from 'rxjs';
import { addLocalDays, getLocalDateString } from '../../../core/logic/date-utils';
import { DailyGoalsHttp } from './daily-goals-http';
import { FinanceHelper } from './finance-helper';
import {
  DailyGoal,
  DailyGoalViewModel,
  FocusmateTimeStatsResponse,
  formatMinutesToDuration,
  getMonthlyGoalColor,
  GoalHierarchyNode,
  GoalHierarchyNodeApi,
  HierarchyStatusFilter,
  LinkFocusmateSessionResponse,
  MonthlyGoalDailyProgress,
  ToggleDailyGoalResponse,
} from './tactical-goals.model';

function getTodayISO(): string {
  return getLocalDateString();
}

function getMonthDateRange(year: number, month: number): { from: string; to: string } {
  const mm = String(month).padStart(2, '0');
  const lastDay = new Date(year, month, 0).getDate();
  return {
    from: `${year}-${mm}-01`,
    to: `${year}-${mm}-${String(lastDay).padStart(2, '0')}`,
  };
}

@Injectable({
  providedIn: 'root',
})
export class TacticalGoalsHelper {
  private http = inject(DailyGoalsHttp);
  private financeHelper = inject(FinanceHelper);

  public readonly selectedDate = signal<string>(getTodayISO());
  public readonly hierarchyStatusFilter = signal<HierarchyStatusFilter>('ALL');
  public readonly linkedGoalIdsBySession = signal<Record<string, string[]>>({});

  private readonly todayDate = signal<string>(getTodayISO());

  // --- Recursos Reactivos conectados al backend ---
  private dailyGoalsResource = rxResource<DailyGoal[], string>({
    params: () => this.selectedDate(),
    stream: ({ params }) => this.http.getDailyGoalsByDate(params),
  });

  private todayDailyGoalsResource = rxResource<DailyGoal[], string>({
    params: () => this.todayDate(),
    stream: ({ params }) => this.http.getDailyGoalsByDate(params),
  });

  private hierarchyResource = rxResource<
    GoalHierarchyNodeApi[],
    { year: number; month: number; status: HierarchyStatusFilter }
  >({
    params: () => ({
      ...this.financeHelper.selectedPeriod(),
      status: this.hierarchyStatusFilter(),
    }),
    stream: ({ params }) =>
      this.http.getGoalHierarchy(params.year, params.month, params.status),
  });

  private focusmateStatsResource = rxResource<
    FocusmateTimeStatsResponse,
    { from: string; to: string }
  >({
    params: () => {
      const { year, month } = this.financeHelper.selectedPeriod();
      return getMonthDateRange(year, month);
    },
    stream: ({ params }) => this.http.getFocusmateStatsByDailyGoal(params.from, params.to),
  });

  private focusmateLinksResource = rxResource<Record<string, string[]>, void>({
    stream: () => this.http.getFocusmateSessionLinks(),
  });

  constructor() {
    effect(() => {
      const hydrated = this.focusmateLinksResource.value();
      if (hydrated) {
        this.linkedGoalIdsBySession.set(hydrated);
      }
    });
  }

  // --- Mapeo de DailyGoal -> DailyGoalViewModel ---
  private mapDailyGoals(raw: readonly DailyGoal[]): DailyGoalViewModel[] {
    const monthlyById = new Map(this.financeHelper.goals().map((m) => [m.id, m]));
    return [...raw]
      .sort((a, b) => a.order_index - b.order_index)
      .map((g) => {
        const monthlyId = g.monthly_goal_id ?? undefined;
        const parent = monthlyId ? monthlyById.get(monthlyId) : undefined;
        const minutes = g.total_focus_minutes ?? 0;
        return {
          id: g.id,
          userId: g.user_id,
          date: g.date,
          title: g.title,
          monthlyGoalId: monthlyId,
          monthlyGoalTitle: g.monthly_goal_title || parent?.title,
          monthlyGoalColor: monthlyId ? getMonthlyGoalColor(monthlyId) : undefined,
          habitId: g.habit_id ?? undefined,
          isCompleted: g.is_completed,
          completedAt: g.completed_at ?? undefined,
          orderIndex: g.order_index,
          totalMinutes: minutes,
          totalHoursFormatted: formatMinutesToDuration(minutes),
        };
      });
  }

  public readonly dailyGoalsForSelectedDate = computed<DailyGoalViewModel[]>(() => {
    if (this.dailyGoalsResource.isLoading() || this.dailyGoalsResource.error()) {
      return [];
    }
    return this.mapDailyGoals(this.dailyGoalsResource.value() ?? []);
  });

  public readonly todayDailyGoals = computed<DailyGoalViewModel[]>(() => {
    if (this.todayDailyGoalsResource.isLoading() || this.todayDailyGoalsResource.error()) {
      return [];
    }
    return this.mapDailyGoals(this.todayDailyGoalsResource.value() ?? []);
  });

  // --- HU 4.5: Tiempo Focusmate acumulado ---
  public readonly totalDeepWorkMinutes = computed<number>(() => {
    if (this.focusmateStatsResource.isLoading() || this.focusmateStatsResource.error()) {
      return 0;
    }
    const stats = this.focusmateStatsResource.value()?.daily_stats ?? [];
    return stats.reduce((sum, item) => sum + (item.total_minutes || 0), 0);
  });

  public readonly totalDeepWorkFormatted = computed<string>(() =>
    formatMinutesToDuration(this.totalDeepWorkMinutes())
  );

  // --- HU 4.4: Árbol Jerárquico (Anual -> Mensual -> Diaria) ---
  public readonly hierarchyNodes = computed<GoalHierarchyNode[]>(() => {
    if (this.hierarchyResource.isLoading() || this.hierarchyResource.error()) {
      return [];
    }
    const rawNodes = this.hierarchyResource.value() ?? [];
    return rawNodes.map((node) => ({
      annualGoalId: node.annual_goal_id,
      annualGoalTitle: node.annual_goal_title,
      orderIndex: node.order_index,
      activeChallenge: node.active_challenge
        ? {
            id: node.active_challenge.id,
            title: node.active_challenge.title,
            endDate: node.active_challenge.end_date,
            progressPercentage: Math.round(node.active_challenge.progress_percentage),
          }
        : undefined,
      isOrphan: !node.has_coverage,
      completionPercentage: Math.round(node.completion_percentage),
      totalMinutes: node.total_focus_minutes ?? 0,
      totalHoursFormatted: formatMinutesToDuration(node.total_focus_minutes ?? 0),
      monthlyGoals: (node.monthly_goals ?? []).map((mg) => {
        const total = mg.daily_goals_summary?.total ?? 0;
        const completed = mg.daily_goals_summary?.completed ?? 0;
        return {
          id: mg.id,
          title: mg.title,
          status: mg.status,
          month: mg.month,
          year: mg.year,
          dailyGoalsSummary: {
            total,
            completed,
            percentage: total > 0 ? Math.round((completed / total) * 100) : 0,
          },
          totalMinutes: mg.total_focus_minutes ?? 0,
          totalHoursFormatted: formatMinutesToDuration(mg.total_focus_minutes ?? 0),
          dailyGoals: (mg.daily_goals ?? []).map((dg) => ({
            id: dg.id,
            title: dg.title,
            date: dg.date,
            isCompleted: dg.is_completed,
            totalMinutes: dg.total_focus_minutes ?? 0,
            totalHoursFormatted: formatMinutesToDuration(dg.total_focus_minutes ?? 0),
          })),
        };
      }),
    }));
  });

  // --- HU 4.3 Escenario 2: Progreso de acciones diarias por Meta Mensual ---
  public readonly monthlyDailyProgressMap = computed<Record<string, MonthlyGoalDailyProgress>>(() => {
    const result: Record<string, MonthlyGoalDailyProgress> = {};
    for (const node of this.hierarchyNodes()) {
      for (const mg of node.monthlyGoals) {
        if (mg.dailyGoalsSummary.total > 0) {
          result[mg.id] = {
            monthlyGoalId: mg.id,
            totalTasks: mg.dailyGoalsSummary.total,
            completedTasks: mg.dailyGoalsSummary.completed,
            completionPercentage: mg.dailyGoalsSummary.percentage,
          };
        }
      }
    }
    return result;
  });

  // --- Navegación y Recarga ---
  public shiftSelectedDate(deltaDays: number): void {
    this.selectedDate.set(addLocalDays(this.selectedDate(), deltaDays));
  }

  public goToToday(): void {
    this.selectedDate.set(getTodayISO());
  }

  public reloadAll(): void {
    this.dailyGoalsResource.reload();
    this.todayDailyGoalsResource.reload();
    this.hierarchyResource.reload();
    this.focusmateStatsResource.reload();
    this.focusmateLinksResource.reload();
  }

  // --- Mutaciones conectadas al backend real ---
  public createDailyGoal(input: {
    date: string;
    title: string;
    monthlyGoalId?: string;
    habitId?: string;
  }): Observable<DailyGoal> {
    return this.http
      .createDailyGoal({
        date: input.date,
        title: input.title,
        monthly_goal_id: input.monthlyGoalId || undefined,
        habit_id: input.habitId || undefined,
      })
      .pipe(tap(() => this.reloadAll()));
  }

  public toggleDailyGoal(id: string): Observable<ToggleDailyGoalResponse> {
    return this.http.toggleDailyGoal(id).pipe(tap(() => this.reloadAll()));
  }

  public updateDailyGoal(
    id: string,
    input: { title?: string; monthlyGoalId?: string | null; habitId?: string | null }
  ): Observable<DailyGoal> {
    const payload: Record<string, unknown> = {
      title: input.title,
    };
    if (input.monthlyGoalId === null) {
      payload['clear_monthly_goal'] = true;
    } else if (input.monthlyGoalId !== undefined) {
      payload['monthly_goal_id'] = input.monthlyGoalId || undefined;
    }
    if (input.habitId === null) {
      payload['clear_habit'] = true;
    } else if (input.habitId !== undefined) {
      payload['habit_id'] = input.habitId || undefined;
    }

    return this.http.updateDailyGoal(id, payload).pipe(tap(() => this.reloadAll()));
  }

  public deleteDailyGoal(id: string): Observable<void> {
    return this.http.deleteDailyGoal(id).pipe(tap(() => this.reloadAll()));
  }

  public linkFocusmateSession(
    sessionId: string,
    dailyGoalIds: readonly string[],
    durationMinutes: number,
    sessionDate: string
  ): Observable<LinkFocusmateSessionResponse> {
    return this.http
      .linkFocusmateSession(sessionId, {
        daily_goal_ids: [...dailyGoalIds],
        session_duration_minutes: durationMinutes,
        session_date: sessionDate,
        status: 'completed',
      })
      .pipe(
        tap((res) => {
          this.linkedGoalIdsBySession.update((map) => ({
            ...map,
            [sessionId]: res.linked_daily_goals ?? [...dailyGoalIds],
          }));
          this.reloadAll();
        })
      );
  }
}
