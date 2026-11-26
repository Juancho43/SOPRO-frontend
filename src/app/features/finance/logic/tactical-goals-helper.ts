import { computed, inject, Injectable, signal } from '@angular/core';
import { Observable, tap } from 'rxjs';
import { DailyGoalsHttp } from './daily-goals-http';
import { FinanceHelper } from './finance-helper';
import {
  CreateDailyGoalDto,
  DailyGoal,
  DailyGoalViewModel,
  FocusmateDailyGoalLink,
  formatMinutesToDuration,
  getMonthlyGoalColor,
  GoalHierarchyNode,
  HierarchyStatusFilter,
  LinkFocusmateSessionResponse,
  MonthlyGoalDailyProgress,
  ToggleDailyGoalResponse,
  UpdateDailyGoalDto,
} from './tactical-goals.model';

function getTodayISO(): string {
  const now = new Date();
  const offset = now.getTimezoneOffset() * 60000;
  return new Date(now.getTime() - offset).toISOString().split('T')[0];
}

@Injectable({
  providedIn: 'root',
})
export class TacticalGoalsHelper {
  private http = inject(DailyGoalsHttp);
  private financeHelper = inject(FinanceHelper);

  public readonly selectedDate = signal<string>(getTodayISO());
  public readonly hierarchyStatusFilter = signal<HierarchyStatusFilter>('ALL');

  private readonly allDailyGoalsState = signal<DailyGoal[]>([]);
  private readonly focusmateLinksState = signal<FocusmateDailyGoalLink[]>([]);

  constructor() {
    this.refreshState();
  }

  public refreshState(): void {
    const seedIds = this.financeHelper.goals().map((g) => g.id);
    this.http.getAllDailyGoals(seedIds).subscribe((goals) => {
      this.allDailyGoalsState.set(goals);
    });
    this.http.getFocusmateLinks().subscribe((links) => {
      this.focusmateLinksState.set(links);
    });
  }

  // --- Tiempo acumulado de Focusmate por meta diaria ---
  public readonly focusmateByDailyGoal = computed<
    Record<string, { minutes: number; sessionCount: number }>
  >(() => {
    const acc: Record<string, { minutes: number; sessionCount: number }> = {};
    for (const link of this.focusmateLinksState()) {
      if (link.status === 'cancelled') continue;
      const prev = acc[link.dailyGoalId] ?? { minutes: 0, sessionCount: 0 };
      acc[link.dailyGoalId] = {
        minutes: prev.minutes + link.sessionDurationMinutes,
        sessionCount: prev.sessionCount + 1,
      };
    }
    return acc;
  });

  public readonly totalDeepWorkMinutes = computed<number>(() =>
    this.focusmateLinksState()
      .filter((l) => l.status !== 'cancelled')
      .reduce((sum, l) => sum + l.sessionDurationMinutes, 0)
  );

  public readonly totalDeepWorkFormatted = computed<string>(() =>
    formatMinutesToDuration(this.totalDeepWorkMinutes())
  );

  public readonly linkedGoalIdsBySession = computed<Record<string, string[]>>(() => {
    const map: Record<string, string[]> = {};
    for (const link of this.focusmateLinksState()) {
      if (link.status === 'cancelled') continue;
      map[link.focusmateSessionId] = [...(map[link.focusmateSessionId] ?? []), link.dailyGoalId];
    }
    return map;
  });

  // --- HU 4.3: Metas diarias del día seleccionado con datos populados ---
  public readonly dailyGoalsForSelectedDate = computed<DailyGoalViewModel[]>(() => {
    const date = this.selectedDate();
    const monthlyById = new Map(this.financeHelper.goals().map((m) => [m.id, m]));
    const timeMap = this.focusmateByDailyGoal();

    return this.allDailyGoalsState()
      .filter((g) => g.date === date)
      .sort((a, b) => a.orderIndex - b.orderIndex)
      .map((g) => {
        const parent = g.monthlyGoalId ? monthlyById.get(g.monthlyGoalId) : undefined;
        const time = timeMap[g.id] ?? { minutes: 0, sessionCount: 0 };
        return {
          ...g,
          monthlyGoalTitle: parent?.title,
          monthlyGoalColor: g.monthlyGoalId ? getMonthlyGoalColor(g.monthlyGoalId) : undefined,
          totalMinutes: time.minutes,
          totalHoursFormatted: formatMinutesToDuration(time.minutes),
          sessionCount: time.sessionCount,
        };
      });
  });

  public readonly todayDailyGoals = computed<DailyGoalViewModel[]>(() => {
    const today = getTodayISO();
    const monthlyById = new Map(this.financeHelper.goals().map((m) => [m.id, m]));
    const timeMap = this.focusmateByDailyGoal();

    return this.allDailyGoalsState()
      .filter((g) => g.date === today)
      .sort((a, b) => a.orderIndex - b.orderIndex)
      .map((g) => {
        const parent = g.monthlyGoalId ? monthlyById.get(g.monthlyGoalId) : undefined;
        const time = timeMap[g.id] ?? { minutes: 0, sessionCount: 0 };
        return {
          ...g,
          monthlyGoalTitle: parent?.title,
          monthlyGoalColor: g.monthlyGoalId ? getMonthlyGoalColor(g.monthlyGoalId) : undefined,
          totalMinutes: time.minutes,
          totalHoursFormatted: formatMinutesToDuration(time.minutes),
          sessionCount: time.sessionCount,
        };
      });
  });

  // --- HU 4.3 Escenario 2: Progreso diario acumulado por cada Meta Mensual ---
  public readonly monthlyDailyProgressMap = computed<Record<string, MonthlyGoalDailyProgress>>(() => {
    const grouped: Record<string, { total: number; completed: number }> = {};
    for (const dg of this.allDailyGoalsState()) {
      if (!dg.monthlyGoalId) continue;
      const prev = grouped[dg.monthlyGoalId] ?? { total: 0, completed: 0 };
      grouped[dg.monthlyGoalId] = {
        total: prev.total + 1,
        completed: prev.completed + (dg.isCompleted ? 1 : 0),
      };
    }

    const result: Record<string, MonthlyGoalDailyProgress> = {};
    for (const [monthlyGoalId, counts] of Object.entries(grouped)) {
      result[monthlyGoalId] = {
        monthlyGoalId,
        totalTasks: counts.total,
        completedTasks: counts.completed,
        completionPercentage:
          counts.total > 0 ? Math.round((counts.completed / counts.total) * 100) : 0,
      };
    }
    return result;
  });

  // --- HU 4.4: Árbol Jerárquico (Anual -> Mensual -> Diaria) ---
  public readonly hierarchyNodes = computed<GoalHierarchyNode[]>(() => {
    const annualGoals = this.financeHelper.annualGoalOptions();
    const monthlyGoals = this.financeHelper.goals();
    const allDailies = this.allDailyGoalsState();
    const statusFilter = this.hierarchyStatusFilter();
    const timeMap = this.focusmateByDailyGoal();

    return annualGoals.map((annual) => {
      const allMonthlyForAnnual = monthlyGoals.filter(
        (m) => m.annual_goal_reference_id === annual.id
      );
      const filteredMonthly = allMonthlyForAnnual.filter(
        (m) => statusFilter === 'ALL' || m.status === statusFilter
      );

      let annualMinutes = 0;

      const monthlyItems = filteredMonthly.map((m) => {
        const dailies = allDailies
          .filter((d) => d.monthlyGoalId === m.id)
          .sort((a, b) => b.date.localeCompare(a.date));

        const completed = dailies.filter((d) => d.isCompleted).length;
        const total = dailies.length;
        const monthlyMinutes = dailies.reduce(
          (sum, d) => sum + (timeMap[d.id]?.minutes ?? 0),
          0
        );
        annualMinutes += monthlyMinutes;

        return {
          id: m.id,
          title: m.title,
          status: m.status,
          month: m.month,
          year: m.year,
          dailyGoalsSummary: {
            total,
            completed,
            percentage: total > 0 ? Math.round((completed / total) * 100) : 0,
          },
          totalMinutes: monthlyMinutes,
          totalHoursFormatted: formatMinutesToDuration(monthlyMinutes),
          dailyGoals: dailies.map((d) => {
            const mins = timeMap[d.id]?.minutes ?? 0;
            return {
              id: d.id,
              title: d.title,
              date: d.date,
              isCompleted: d.isCompleted,
              totalMinutes: mins,
              totalHoursFormatted: formatMinutesToDuration(mins),
            };
          }),
        };
      });

      const achievedCount = allMonthlyForAnnual.filter((m) => m.status === 'ACHIEVED').length;
      const completionPercentage =
        allMonthlyForAnnual.length > 0
          ? Math.round((achievedCount / allMonthlyForAnnual.length) * 100)
          : 0;

      return {
        annualGoalId: annual.id,
        annualGoalTitle: annual.label,
        orderIndex: annual.index,
        isOrphan: allMonthlyForAnnual.length === 0,
        completionPercentage,
        totalMinutes: annualMinutes,
        totalHoursFormatted: formatMinutesToDuration(annualMinutes),
        monthlyGoals: monthlyItems,
      };
    });
  });

  // --- Acciones ---
  public shiftSelectedDate(deltaDays: number): void {
    const [y, m, d] = this.selectedDate().split('-').map(Number);
    const next = new Date(y, m - 1, d + deltaDays);
    const offset = next.getTimezoneOffset() * 60000;
    this.selectedDate.set(new Date(next.getTime() - offset).toISOString().split('T')[0]);
  }

  public goToToday(): void {
    this.selectedDate.set(getTodayISO());
  }

  public createDailyGoal(dto: CreateDailyGoalDto): Observable<DailyGoal> {
    return this.http.createDailyGoal(dto).pipe(
      tap(() => this.refreshState())
    );
  }

  public toggleDailyGoal(id: string): Observable<ToggleDailyGoalResponse> {
    return this.http.toggleDailyGoal(id).pipe(
      tap(() => this.refreshState())
    );
  }

  public updateDailyGoal(id: string, dto: UpdateDailyGoalDto): Observable<DailyGoal> {
    return this.http.updateDailyGoal(id, dto).pipe(
      tap(() => this.refreshState())
    );
  }

  public deleteDailyGoal(id: string): Observable<void> {
    return this.http.deleteDailyGoal(id).pipe(
      tap(() => this.refreshState())
    );
  }

  public linkFocusmateSession(
    sessionId: string,
    dailyGoalIds: readonly string[],
    durationMinutes: number,
    sessionDate: string
  ): Observable<LinkFocusmateSessionResponse> {
    return this.http
      .linkFocusmateSession(sessionId, dailyGoalIds, durationMinutes, sessionDate, 'completed')
      .pipe(tap(() => this.refreshState()));
  }
}
