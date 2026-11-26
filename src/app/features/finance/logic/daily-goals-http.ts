import { Injectable } from '@angular/core';
import { Observable, of } from 'rxjs';
import {
  AnnualGoalOption,
  MonthlyGoal,
} from './finance.model';
import {
  AnnualGoalTimeRollup,
  CreateDailyGoalDto,
  DailyGoal,
  DailyGoalTimeStats,
  FocusmateDailyGoalLink,
  FocusmateStatsResponse,
  formatMinutesToDuration,
  GoalHierarchyNode,
  HierarchyStatusFilter,
  LinkFocusmateSessionResponse,
  MonthlyGoalDailyProgress,
  ToggleDailyGoalResponse,
  UpdateDailyGoalDto,
} from './tactical-goals.model';

interface TacticalMockState {
  dailyGoals: DailyGoal[];
  focusmateLinks: FocusmateDailyGoalLink[];
}

const STORAGE_KEY = 'sopro_epic4_tactical_goals_mock_v1';
const MOCK_USER_ID = 'local-player';

function todayIso(): string {
  const now = new Date();
  const offset = now.getTimezoneOffset() * 60000;
  return new Date(now.getTime() - offset).toISOString().split('T')[0];
}

function createId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
}

function buildInitialState(seedMonthlyGoalIds: readonly string[]): TacticalMockState {
  const today = todayIso();
  const nowIso = new Date().toISOString();
  const firstMonthlyId = seedMonthlyGoalIds[0] || 'mg-mock-1';
  const secondMonthlyId = seedMonthlyGoalIds[1] || 'mg-mock-2';

  const dailyGoals: DailyGoal[] = [
    {
      id: 'dg_seed_1',
      userId: MOCK_USER_ID,
      date: today,
      title: 'Practicar 30 verbos irregulares en italiano (bloque mañana)',
      monthlyGoalId: firstMonthlyId,
      isCompleted: true,
      completedAt: nowIso,
      orderIndex: 1,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'dg_seed_2',
      userId: MOCK_USER_ID,
      date: today,
      title: 'Diseñar endpoints y servicios de metas diarias en SOPRO',
      monthlyGoalId: firstMonthlyId,
      isCompleted: false,
      orderIndex: 2,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'dg_seed_3',
      userId: MOCK_USER_ID,
      date: today,
      title: 'Revisar presupuesto y flujo de caja de la semana',
      monthlyGoalId: secondMonthlyId,
      isCompleted: false,
      orderIndex: 3,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'dg_seed_4',
      userId: MOCK_USER_ID,
      date: today,
      title: 'Ordenar escritorio y preparar bloque de foco de mañana',
      isCompleted: false,
      orderIndex: 4,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
  ];

  const focusmateLinks: FocusmateDailyGoalLink[] = [
    {
      id: 'fml_seed_1',
      userId: MOCK_USER_ID,
      focusmateSessionId: 'fm_demo_1',
      dailyGoalId: 'dg_seed_1',
      sessionDurationMinutes: 50,
      sessionDate: today,
      status: 'completed',
      createdAt: nowIso,
    },
    {
      id: 'fml_seed_2',
      userId: MOCK_USER_ID,
      focusmateSessionId: 'fm_demo_2',
      dailyGoalId: 'dg_seed_2',
      sessionDurationMinutes: 50,
      sessionDate: today,
      status: 'completed',
      createdAt: nowIso,
    },
    {
      id: 'fml_seed_3',
      userId: MOCK_USER_ID,
      focusmateSessionId: 'fm_demo_3',
      dailyGoalId: 'dg_seed_2',
      sessionDurationMinutes: 25,
      sessionDate: today,
      status: 'completed',
      createdAt: nowIso,
    },
  ];

  return { dailyGoals, focusmateLinks };
}

@Injectable({
  providedIn: 'root',
})
export class DailyGoalsHttp {
  private loadState(seedMonthlyGoalIds: readonly string[] = []): TacticalMockState {
    try {
      const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(STORAGE_KEY) : null;
      if (raw) {
        const parsed = JSON.parse(raw) as TacticalMockState;
        if (Array.isArray(parsed?.dailyGoals) && Array.isArray(parsed?.focusmateLinks)) {
          return parsed;
        }
      }
    } catch {
      // Fall back to seed data
    }
    const fresh = buildInitialState(seedMonthlyGoalIds);
    this.saveState(fresh);
    return fresh;
  }

  private saveState(state: TacticalMockState): void {
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      }
    } catch {
      // Ignore storage quota errors
    }
  }

  // --- HU 4.3: Metas Diarias ---
  public getDailyGoalsByDate(
    date: string,
    seedMonthlyGoalIds: readonly string[] = []
  ): Observable<DailyGoal[]> {
    const state = this.loadState(seedMonthlyGoalIds);
    const result = state.dailyGoals
      .filter((g) => g.date === date)
      .sort((a, b) => a.orderIndex - b.orderIndex);

    console.log(`[Mock API] GET /api/v1/daily-goals?date=${date}`, { response: result });
    return of(result);
  }

  public getAllDailyGoals(seedMonthlyGoalIds: readonly string[] = []): Observable<DailyGoal[]> {
    const state = this.loadState(seedMonthlyGoalIds);
    return of([...state.dailyGoals]);
  }

  public createDailyGoal(dto: CreateDailyGoalDto): Observable<DailyGoal> {
    const state = this.loadState();
    const nowIso = new Date().toISOString();
    const sameDayCount = state.dailyGoals.filter((g) => g.date === dto.date).length;

    const created: DailyGoal = {
      id: createId('dg'),
      userId: MOCK_USER_ID,
      date: dto.date,
      title: dto.title.trim(),
      monthlyGoalId: dto.monthlyGoalId || undefined,
      isCompleted: false,
      orderIndex: sameDayCount + 1,
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    state.dailyGoals = [...state.dailyGoals, created];
    this.saveState(state);

    console.log('[Mock API] POST /api/v1/daily-goals', { body: dto, response: created });
    return of(created);
  }

  public toggleDailyGoal(id: string): Observable<ToggleDailyGoalResponse> {
    const state = this.loadState();
    const nowIso = new Date().toISOString();
    const index = state.dailyGoals.findIndex((g) => g.id === id);

    if (index === -1) {
      throw new Error('Meta diaria no encontrada');
    }

    const existing = state.dailyGoals[index];
    const nextCompleted = !existing.isCompleted;
    const updated: DailyGoal = {
      ...existing,
      isCompleted: nextCompleted,
      completedAt: nextCompleted ? nowIso : undefined,
      updatedAt: nowIso,
    };

    state.dailyGoals[index] = updated;
    this.saveState(state);

    let monthlyGoalProgress: MonthlyGoalDailyProgress | undefined;
    if (updated.monthlyGoalId) {
      const linked = state.dailyGoals.filter((g) => g.monthlyGoalId === updated.monthlyGoalId);
      const completedTasks = linked.filter((g) => g.isCompleted).length;
      const totalTasks = linked.length;
      monthlyGoalProgress = {
        monthlyGoalId: updated.monthlyGoalId,
        totalTasks,
        completedTasks,
        completionPercentage: totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0,
      };
    }

    const response: ToggleDailyGoalResponse = {
      dailyGoal: updated,
      monthlyGoalProgress,
    };

    console.log(`[Mock API] PATCH /api/v1/daily-goals/${id}/toggle`, { response });
    return of(response);
  }

  public updateDailyGoal(id: string, dto: UpdateDailyGoalDto): Observable<DailyGoal> {
    const state = this.loadState();
    const nowIso = new Date().toISOString();
    const index = state.dailyGoals.findIndex((g) => g.id === id);

    if (index === -1) {
      throw new Error('Meta diaria no encontrada');
    }

    const existing = state.dailyGoals[index];
    const updated: DailyGoal = {
      ...existing,
      title: dto.title !== undefined ? dto.title.trim() : existing.title,
      monthlyGoalId:
        dto.monthlyGoalId === null
          ? undefined
          : dto.monthlyGoalId !== undefined
            ? dto.monthlyGoalId || undefined
            : existing.monthlyGoalId,
      updatedAt: nowIso,
    };

    state.dailyGoals[index] = updated;
    this.saveState(state);

    console.log(`[Mock API] PUT /api/v1/daily-goals/${id}`, { body: dto, response: updated });
    return of(updated);
  }

  public deleteDailyGoal(id: string): Observable<void> {
    const state = this.loadState();
    state.dailyGoals = state.dailyGoals.filter((g) => g.id !== id);
    state.focusmateLinks = state.focusmateLinks.filter((l) => l.dailyGoalId !== id);
    this.saveState(state);

    console.log(`[Mock API] DELETE /api/v1/daily-goals/${id}`, { response: { deleted: true } });
    return of(undefined);
  }

  // --- HU 4.5: Vinculación con Sesiones de Focusmate ---
  public getFocusmateLinks(): Observable<FocusmateDailyGoalLink[]> {
    const state = this.loadState();
    return of([...state.focusmateLinks]);
  }

  public linkFocusmateSession(
    sessionId: string,
    dailyGoalIds: readonly string[],
    sessionDurationMinutes: number = 50,
    sessionDate: string = todayIso(),
    status: 'booked' | 'completed' | 'cancelled' = 'completed'
  ): Observable<LinkFocusmateSessionResponse> {
    const state = this.loadState();
    const nowIso = new Date().toISOString();

    // Reemplaza los vínculos previos de esta sesión
    const remaining = state.focusmateLinks.filter((l) => l.focusmateSessionId !== sessionId);
    const created: FocusmateDailyGoalLink[] = dailyGoalIds.map((dailyGoalId) => ({
      id: createId('fml'),
      userId: MOCK_USER_ID,
      focusmateSessionId: sessionId,
      dailyGoalId,
      sessionDurationMinutes,
      sessionDate,
      status,
      createdAt: nowIso,
    }));

    state.focusmateLinks = [...remaining, ...created];
    this.saveState(state);

    const response: LinkFocusmateSessionResponse = {
      success: true,
      linkedDailyGoals: [...dailyGoalIds],
    };

    console.log(
      `[Mock API] POST /api/v1/integrations/focusmate/sessions/${sessionId}/link-daily-goals`,
      { body: { dailyGoalIds }, response }
    );
    return of(response);
  }

  public getFocusmateStatsByDailyGoal(
    from: string,
    to: string,
    monthlyGoals: readonly MonthlyGoal[],
    annualGoals: readonly AnnualGoalOption[]
  ): Observable<FocusmateStatsResponse> {
    const state = this.loadState();
    const monthlyById = new Map(monthlyGoals.map((m) => [m.id, m]));
    const annualById = new Map(annualGoals.map((a) => [a.id, a]));

    const validLinks = state.focusmateLinks.filter(
      (l) => l.status !== 'cancelled' && l.sessionDate >= from && l.sessionDate <= to
    );

    const statsByDaily = new Map<string, { minutes: number; count: number }>();
    for (const link of validLinks) {
      const prev = statsByDaily.get(link.dailyGoalId) ?? { minutes: 0, count: 0 };
      statsByDaily.set(link.dailyGoalId, {
        minutes: prev.minutes + link.sessionDurationMinutes,
        count: prev.count + 1,
      });
    }

    const dailyStats: DailyGoalTimeStats[] = [];
    const rollupMap = new Map<string, { minutes: number; count: number }>();
    let totalDeepWorkMinutes = 0;

    for (const dg of state.dailyGoals) {
      const agg = statsByDaily.get(dg.id);
      if (!agg) continue;

      const parentMonthly = dg.monthlyGoalId ? monthlyById.get(dg.monthlyGoalId) : undefined;
      const annualGoalId = parentMonthly?.annual_goal_reference_id ?? undefined;
      totalDeepWorkMinutes += agg.minutes;

      dailyStats.push({
        dailyGoalId: dg.id,
        dailyGoalTitle: dg.title,
        date: dg.date,
        monthlyGoalId: dg.monthlyGoalId,
        annualGoalId,
        totalMinutes: agg.minutes,
        totalHoursFormatted: formatMinutesToDuration(agg.minutes),
        sessionCount: agg.count,
      });

      if (annualGoalId) {
        const prevAnnual = rollupMap.get(annualGoalId) ?? { minutes: 0, count: 0 };
        rollupMap.set(annualGoalId, {
          minutes: prevAnnual.minutes + agg.minutes,
          count: prevAnnual.count + agg.count,
        });
      }
    }

    const rollupByAnnualGoal: AnnualGoalTimeRollup[] = Array.from(rollupMap.entries()).map(
      ([annualGoalId, agg]) => ({
        annualGoalId,
        annualGoalTitle: annualById.get(annualGoalId)?.label ?? `Meta Anual #${annualGoalId}`,
        totalMinutes: agg.minutes,
        totalHoursFormatted: formatMinutesToDuration(agg.minutes),
        sessionCount: agg.count,
      })
    );

    const response: FocusmateStatsResponse = {
      dailyStats,
      rollupByAnnualGoal,
      totalDeepWorkMinutes,
      totalDeepWorkFormatted: formatMinutesToDuration(totalDeepWorkMinutes),
    };

    console.log(
      `[Mock API] GET /api/v1/integrations/focusmate/stats/by-daily-goal?from=${from}&to=${to}`,
      { response }
    );
    return of(response);
  }

  // --- HU 4.4: Vista Jerárquica de Metas ---
  public getGoalHierarchy(
    year: number,
    month: number,
    statusFilter: HierarchyStatusFilter,
    annualGoals: readonly AnnualGoalOption[],
    monthlyGoals: readonly MonthlyGoal[]
  ): Observable<GoalHierarchyNode[]> {
    const state = this.loadState(monthlyGoals.map((m) => m.id));
    const minutesByDaily = new Map<string, number>();

    for (const link of state.focusmateLinks) {
      if (link.status === 'cancelled') continue;
      minutesByDaily.set(
        link.dailyGoalId,
        (minutesByDaily.get(link.dailyGoalId) ?? 0) + link.sessionDurationMinutes
      );
    }

    const nodes: GoalHierarchyNode[] = annualGoals.map((annual) => {
      const linkedMonthly = monthlyGoals
        .filter((m) => m.annual_goal_reference_id === annual.id)
        .filter((m) => statusFilter === 'ALL' || m.status === statusFilter);

      let annualMinutes = 0;

      const monthlyItems = linkedMonthly.map((m) => {
        const dailies = state.dailyGoals
          .filter((d) => d.monthlyGoalId === m.id)
          .sort((a, b) => b.date.localeCompare(a.date));

        const completed = dailies.filter((d) => d.isCompleted).length;
        const total = dailies.length;
        const monthlyMinutes = dailies.reduce(
          (sum, d) => sum + (minutesByDaily.get(d.id) ?? 0),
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
            const mins = minutesByDaily.get(d.id) ?? 0;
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

      const allMonthlyForAnnual = monthlyGoals.filter(
        (m) => m.annual_goal_reference_id === annual.id
      );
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

    console.log(
      `[Mock API] GET /api/v1/goals/hierarchy?year=${year}&month=${month}&status=${statusFilter}`,
      { nodesCount: nodes.length, response: nodes }
    );
    return of(nodes);
  }
}
