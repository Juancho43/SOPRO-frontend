import { Injectable, signal } from '@angular/core';
import { Observable, of } from 'rxjs';

export interface DomainOption {
  id: string;
  name: string;
  color: string;
}

export interface HabitOption {
  id: string;
  name: string;
  domainId: string;
  domainName: string;
  domainColor: string;
  currentStreak: number;
}

export interface HabitLogMock {
  id: string;
  habitId: string;
  date: string; // "YYYY-MM-DD"
  source: 'MANUAL' | 'AUTO_GOAL';
  triggeredByGoalId?: string;
  completedAt: string;
}

export interface HabitSyncFeedback {
  habitUpdated: boolean;
  habitId?: string;
  habitName?: string;
  autoMarked?: boolean;
  reverted?: boolean;
  currentStreak?: number;
  toastMessage?: string;
}

export interface GoalByHabitOrDomainItem {
  goalId: string;
  title: string;
  date: string;
  isCompleted: boolean;
  completedAt?: string;
  monthlyGoal?: {
    id: string;
    title: string;
  };
  habit: {
    id: string;
    name: string;
  };
  domain: {
    id: string;
    name: string;
    color: string;
  };
}

export interface GoalsAuditResponse {
  filters: {
    domainId?: string;
    habitId?: string;
    from?: string;
    to?: string;
    status: 'COMPLETED' | 'PENDING' | 'ALL';
  };
  summary: {
    totalGoals: number;
    completedGoals: number;
    completionRatePercentage: number;
    breakdownByHabit: {
      habitId: string;
      habitName: string;
      completedCount: number;
    }[];
  };
  items: GoalByHabitOrDomainItem[];
}

interface StoredGoalRecord {
  goalId: string;
  title: string;
  date: string;
  isCompleted: boolean;
  completedAt?: string;
  monthlyGoalId?: string;
  monthlyGoalTitle?: string;
  habitId: string;
}

interface HabitSyncState {
  habits: HabitOption[];
  habitLogs: HabitLogMock[];
  goalHabitMap: Record<string, string>; // dailyGoalId -> habitId
  auditRecords: StoredGoalRecord[];
}

const STORAGE_KEY = 'sopro_epic4_habit_goal_sync_mock_v1';

const SEED_DOMAINS: readonly DomainOption[] = [
  { id: 'dom_tech', name: 'Arquitectura Go / TDD', color: '#4f6bed' },
  { id: 'dom_lang', name: 'Idiomas', color: '#0d9488' },
  { id: 'dom_body', name: 'Salud Física', color: '#d97706' },
  { id: 'dom_fin', name: 'Finanzas', color: '#9333ea' },
];

function daysAgo(n: number): string {
  const d = new Date(Date.now() - n * 86400000);
  const offset = d.getTimezoneOffset() * 60000;
  return new Date(d.getTime() - offset).toISOString().split('T')[0];
}

function buildInitialState(): HabitSyncState {
  const habits: HabitOption[] = [
    {
      id: 'hab_go',
      name: 'Programar 1 hora en Go',
      domainId: 'dom_tech',
      domainName: 'Arquitectura Go / TDD',
      domainColor: '#4f6bed',
      currentStreak: 14,
    },
    {
      id: 'hab_it',
      name: 'Practicar Italiano 30 min',
      domainId: 'dom_lang',
      domainName: 'Idiomas',
      domainColor: '#0d9488',
      currentStreak: 9,
    },
    {
      id: 'hab_gym',
      name: 'Entrenamiento de Fuerza',
      domainId: 'dom_body',
      domainName: 'Salud Física',
      domainColor: '#d97706',
      currentStreak: 6,
    },
    {
      id: 'hab_fin',
      name: 'Auditoría de Flujo de Caja',
      domainId: 'dom_fin',
      domainName: 'Finanzas',
      domainColor: '#9333ea',
      currentStreak: 4,
    },
  ];

  const auditRecords: StoredGoalRecord[] = [
    {
      goalId: 'dg_hist_1',
      title: 'Implementar tests unitarios del servicio de metas mensuales',
      date: daysAgo(1),
      isCompleted: true,
      completedAt: new Date().toISOString(),
      monthlyGoalId: 'mg_1',
      monthlyGoalTitle: 'Completar Épica 4 del SOP',
      habitId: 'hab_go',
    },
    {
      goalId: 'dg_hist_2',
      title: 'Refactorizar repositorios SQLite del EnvironmentPlugin',
      date: daysAgo(3),
      isCompleted: true,
      completedAt: new Date().toISOString(),
      monthlyGoalId: 'mg_1',
      monthlyGoalTitle: 'Completar Épica 4 del SOP',
      habitId: 'hab_go',
    },
    {
      goalId: 'dg_hist_3',
      title: 'Memorizar 30 verbos irregulares en italiano',
      date: daysAgo(2),
      isCompleted: true,
      completedAt: new Date().toISOString(),
      monthlyGoalId: 'mg_2',
      monthlyGoalTitle: '30 Verbo italiano por día',
      habitId: 'hab_it',
    },
    {
      goalId: 'dg_hist_4',
      title: 'Completar sesión Empuje + registrar volumen',
      date: daysAgo(4),
      isCompleted: true,
      completedAt: new Date().toISOString(),
      habitId: 'hab_gym',
    },
    {
      goalId: 'dg_hist_5',
      title: 'Actualizar presupuesto y revisar punto de equilibrio',
      date: daysAgo(5),
      isCompleted: false,
      habitId: 'hab_fin',
    },
  ];

  return {
    habits,
    habitLogs: [],
    goalHabitMap: {},
    auditRecords,
  };
}

@Injectable({
  providedIn: 'root',
})
export class HabitGoalSyncMockService {
  public readonly domains: readonly DomainOption[] = SEED_DOMAINS;
  public readonly habitsSignal = signal<HabitOption[]>([]);
  public readonly goalHabitMapSignal = signal<Record<string, string>>({});

  constructor() {
    const state = this.loadState();
    this.habitsSignal.set(state.habits);
    this.goalHabitMapSignal.set(state.goalHabitMap);
  }

  private loadState(): HabitSyncState {
    try {
      const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(STORAGE_KEY) : null;
      if (raw) {
        const parsed = JSON.parse(raw) as HabitSyncState;
        if (Array.isArray(parsed?.habits) && parsed?.goalHabitMap) {
          return parsed;
        }
      }
    } catch {
      // Fall back to seed
    }
    const fresh = buildInitialState();
    this.saveState(fresh);
    return fresh;
  }

  private saveState(state: HabitSyncState): void {
    this.habitsSignal.set(state.habits);
    this.goalHabitMapSignal.set({ ...state.goalHabitMap });
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      }
    } catch {
      // Ignore storage quota errors
    }
  }

  public getHabitForGoal(dailyGoalId: string): HabitOption | null {
    const habitId = this.goalHabitMapSignal()[dailyGoalId];
    if (!habitId) return null;
    return this.habitsSignal().find((h) => h.id === habitId) ?? null;
  }

  public linkDailyGoalToHabit(
    dailyGoal: {
      id: string;
      title: string;
      date: string;
      isCompleted: boolean;
      monthlyGoalId?: string;
      monthlyGoalTitle?: string;
    },
    habitId: string | null
  ): void {
    const state = this.loadState();
    if (!habitId) {
      delete state.goalHabitMap[dailyGoal.id];
      state.auditRecords = state.auditRecords.filter((r) => r.goalId !== dailyGoal.id);
    } else {
      state.goalHabitMap[dailyGoal.id] = habitId;
      const existingIdx = state.auditRecords.findIndex((r) => r.goalId === dailyGoal.id);
      const record: StoredGoalRecord = {
        goalId: dailyGoal.id,
        title: dailyGoal.title,
        date: dailyGoal.date,
        isCompleted: dailyGoal.isCompleted,
        monthlyGoalId: dailyGoal.monthlyGoalId,
        monthlyGoalTitle: dailyGoal.monthlyGoalTitle,
        habitId,
      };
      if (existingIdx >= 0) state.auditRecords[existingIdx] = record;
      else state.auditRecords = [record, ...state.auditRecords];
    }

    this.saveState(state);
    console.log(`[Mock API HU 4.7] Link DailyGoal ${dailyGoal.id} -> habitId=${habitId}`);
  }

  public syncOnDailyGoalToggled(goal: {
    id: string;
    title: string;
    date: string;
    isCompleted: boolean;
    monthlyGoalId?: string;
    monthlyGoalTitle?: string;
  }): HabitSyncFeedback {
    const state = this.loadState();
    const habitId = state.goalHabitMap[goal.id];
    if (!habitId) {
      return { habitUpdated: false };
    }

    const habitIdx = state.habits.findIndex((h) => h.id === habitId);
    if (habitIdx === -1) return { habitUpdated: false };
    const habit = state.habits[habitIdx];

    // Actualiza registro de auditoría
    const recIdx = state.auditRecords.findIndex((r) => r.goalId === goal.id);
    const updatedRec: StoredGoalRecord = {
      goalId: goal.id,
      title: goal.title,
      date: goal.date,
      isCompleted: goal.isCompleted,
      completedAt: goal.isCompleted ? new Date().toISOString() : undefined,
      monthlyGoalId: goal.monthlyGoalId,
      monthlyGoalTitle: goal.monthlyGoalTitle,
      habitId,
    };
    if (recIdx >= 0) state.auditRecords[recIdx] = updatedRec;
    else state.auditRecords = [updatedRec, ...state.auditRecords];

    const existingLogIdx = state.habitLogs.findIndex(
      (l) => l.habitId === habitId && l.date === goal.date
    );

    if (goal.isCompleted) {
      if (existingLogIdx === -1) {
        state.habitLogs.push({
          id: `hlog_${Date.now().toString(36)}`,
          habitId,
          date: goal.date,
          source: 'AUTO_GOAL',
          triggeredByGoalId: goal.id,
          completedAt: new Date().toISOString(),
        });
        const newStreak = habit.currentStreak + 1;
        state.habits[habitIdx] = { ...habit, currentStreak: newStreak };
        this.saveState(state);

        const feedback: HabitSyncFeedback = {
          habitUpdated: true,
          habitId,
          habitName: habit.name,
          autoMarked: true,
          currentStreak: newStreak,
          toastMessage: `✅ Meta cumplida y racha de ${habit.name} actualizada (🔥 ${newStreak} días)`,
        };
        console.log('[Mock API HU 4.7] Auto-marked Habit Tracker', feedback);
        return feedback;
      }
      this.saveState(state);
      return { habitUpdated: false };
    } else {
      const otherCompleted = state.auditRecords.filter(
        (r) =>
          r.habitId === habitId &&
          r.date === goal.date &&
          r.goalId !== goal.id &&
          r.isCompleted
      ).length;

      if (
        otherCompleted === 0 &&
        existingLogIdx >= 0 &&
        state.habitLogs[existingLogIdx].source === 'AUTO_GOAL'
      ) {
        state.habitLogs.splice(existingLogIdx, 1);
        const revertedStreak = Math.max(0, habit.currentStreak - 1);
        state.habits[habitIdx] = { ...habit, currentStreak: revertedStreak };
        this.saveState(state);

        const feedback: HabitSyncFeedback = {
          habitUpdated: true,
          habitId,
          habitName: habit.name,
          reverted: true,
          currentStreak: revertedStreak,
          toastMessage: `↩️ Racha de ${habit.name} revertida (${revertedStreak} días)`,
        };
        console.log('[Mock API HU 4.7] Reverted AUTO_GOAL HabitLog', feedback);
        return feedback;
      }
      this.saveState(state);
      return { habitUpdated: false };
    }
  }

  // --- HU 4.8: GET /api/v1/daily-goals/by-classification ---
  public getGoalsByClassification(filters: {
    domainId?: string;
    habitId?: string;
    status?: 'COMPLETED' | 'PENDING' | 'ALL';
    from?: string;
    to?: string;
  }): Observable<GoalsAuditResponse> {
    const state = this.loadState();
    const habitById = new Map(state.habits.map((h) => [h.id, h]));
    const status = filters.status ?? 'COMPLETED';

    const items: GoalByHabitOrDomainItem[] = [];
    const breakdownMap = new Map<string, { habitId: string; habitName: string; completedCount: number }>();

    for (const rec of state.auditRecords) {
      const habit = habitById.get(rec.habitId);
      if (!habit) continue;

      if (filters.domainId && habit.domainId !== filters.domainId) continue;
      if (filters.habitId && habit.id !== filters.habitId) continue;
      if (filters.from && rec.date < filters.from) continue;
      if (filters.to && rec.date > filters.to) continue;
      if (status === 'COMPLETED' && !rec.isCompleted) continue;
      if (status === 'PENDING' && rec.isCompleted) continue;

      items.push({
        goalId: rec.goalId,
        title: rec.title,
        date: rec.date,
        isCompleted: rec.isCompleted,
        completedAt: rec.completedAt,
        monthlyGoal: rec.monthlyGoalId
          ? { id: rec.monthlyGoalId, title: rec.monthlyGoalTitle ?? 'Meta Mensual' }
          : undefined,
        habit: { id: habit.id, name: habit.name },
        domain: { id: habit.domainId, name: habit.domainName, color: habit.domainColor },
      });

      const prev = breakdownMap.get(habit.id) ?? {
        habitId: habit.id,
        habitName: habit.name,
        completedCount: 0,
      };
      if (rec.isCompleted) prev.completedCount++;
      breakdownMap.set(habit.id, prev);
    }

    items.sort((a, b) => b.date.localeCompare(a.date));

    const totalGoals = items.length;
    const completedGoals = items.filter((i) => i.isCompleted).length;
    const completionRatePercentage =
      totalGoals > 0 ? Math.round((completedGoals / totalGoals) * 100) : 0;

    const response: GoalsAuditResponse = {
      filters: {
        domainId: filters.domainId,
        habitId: filters.habitId,
        from: filters.from,
        to: filters.to,
        status,
      },
      summary: {
        totalGoals,
        completedGoals,
        completionRatePercentage,
        breakdownByHabit: Array.from(breakdownMap.values()),
      },
      items,
    };

    console.log('[Mock API] GET /api/v1/daily-goals/by-classification', {
      params: filters,
      response,
    });
    return of(response);
  }
}
