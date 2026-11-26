import { Injectable } from '@angular/core';
import { Observable, of } from 'rxjs';
import { MonthlyGoalStatus } from '../../finance/logic/finance.model';

export type GoalLevel = 'ANNUAL' | 'MONTHLY' | 'DAILY';

export interface ChallengeGoalLink {
  id: string;
  challengeId: string;
  goalId: string;
  goalLevel: GoalLevel;
  goalTitle: string;
  goalStatus: MonthlyGoalStatus;
  goalPeriod?: string;
  focusmateMinutes: number;
  linkedAt: string;
}

export interface ManualTimeLog {
  id: string;
  userId: string;
  challengeId: string;
  goalId?: string;
  goalLevel?: GoalLevel;
  durationMinutes: number;
  date: string; // "YYYY-MM-DD"
  notes?: string;
  createdAt: string;
}

export interface ChallengeLinkedGoalItem {
  linkId: string;
  id: string;
  title: string;
  level: GoalLevel;
  period?: string;
  status: MonthlyGoalStatus;
  hoursDedicated: number;
}

export interface ChallengeDashboardDetail {
  challengeId: string;
  linkedGoals: ChallengeLinkedGoalItem[];
  completionPercent: number;
  timeMetrics: {
    focusmateMinutes: number;
    manualMinutes: number;
    totalMinutes: number;
    totalHoursFormatted: string;
  };
  manualLogs: ManualTimeLog[];
}

export interface LinkChallengeGoalDto {
  goalId: string;
  goalLevel: GoalLevel;
  goalTitle: string;
  goalStatus?: MonthlyGoalStatus;
  goalPeriod?: string;
}

export interface CreateManualTimeLogDto {
  goalId?: string;
  goalLevel?: GoalLevel;
  durationMinutes: number;
  date: string;
  notes?: string;
}

interface ChallengeDashboardState {
  links: ChallengeGoalLink[];
  manualLogs: ManualTimeLog[];
}

const STORAGE_KEY = 'sopro_epic4_challenge_dashboard_mock_v1';

function createId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
}

function formatHours(minutes: number): string {
  const hours = Math.round((minutes / 60) * 10) / 10;
  return `${hours} h`;
}

function todayIso(): string {
  const now = new Date();
  const offset = now.getTimezoneOffset() * 60000;
  return new Date(now.getTime() - offset).toISOString().split('T')[0];
}

@Injectable({
  providedIn: 'root',
})
export class ChallengeDashboardMockService {
  private loadState(challengeId: string): ChallengeDashboardState {
    try {
      const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(STORAGE_KEY) : null;
      if (raw) {
        const parsed = JSON.parse(raw) as ChallengeDashboardState;
        if (Array.isArray(parsed?.links) && Array.isArray(parsed?.manualLogs)) {
          if (parsed.links.some((l) => l.challengeId === challengeId)) {
            return parsed;
          }
          return this.seedForChallenge(parsed, challengeId);
        }
      }
    } catch {
      // Fall back to seed
    }
    return this.seedForChallenge({ links: [], manualLogs: [] }, challengeId);
  }

  private seedForChallenge(
    state: ChallengeDashboardState,
    challengeId: string
  ): ChallengeDashboardState {
    const nowIso = new Date().toISOString();
    const today = todayIso();

    const seedLinks: ChallengeGoalLink[] = [
      {
        id: createId('cgl'),
        challengeId,
        goalId: '1',
        goalLevel: 'ANNUAL',
        goalTitle: 'Dominar arquitectura full-stack y lanzar SOPRO v1',
        goalStatus: 'IN_PROGRESS',
        goalPeriod: '2026',
        focusmateMinutes: 150,
        linkedAt: nowIso,
      },
      {
        id: createId('cgl'),
        challengeId,
        goalId: 'mg_seed_1',
        goalLevel: 'MONTHLY',
        goalTitle: 'Completar Épica 4: Finanzas y Metas Tácticas',
        goalStatus: 'IN_PROGRESS',
        goalPeriod: 'Noviembre 2026',
        focusmateMinutes: 125,
        linkedAt: nowIso,
      },
      {
        id: createId('cgl'),
        challengeId,
        goalId: 'dg_seed_1',
        goalLevel: 'DAILY',
        goalTitle: 'Implementar endpoints y panel de retos con horas',
        goalStatus: 'ACHIEVED',
        goalPeriod: today,
        focusmateMinutes: 50,
        linkedAt: nowIso,
      },
    ];

    const seedLogs: ManualTimeLog[] = [
      {
        id: createId('mtl'),
        userId: 'local-player',
        challengeId,
        goalId: 'mg_seed_1',
        goalLevel: 'MONTHLY',
        durationMinutes: 90,
        date: today,
        notes: 'Sesión de diseño de arquitectura offline sin Focusmate',
        createdAt: nowIso,
      },
    ];

    const next: ChallengeDashboardState = {
      links: [...state.links, ...seedLinks],
      manualLogs: [...state.manualLogs, ...seedLogs],
    };
    this.saveState(next);
    return next;
  }

  private saveState(state: ChallengeDashboardState): void {
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      }
    } catch {
      // Ignore storage quota errors
    }
  }

  public getChallengeDashboard(challengeId: string): Observable<ChallengeDashboardDetail> {
    const state = this.loadState(challengeId);
    const links = state.links.filter((l) => l.challengeId === challengeId);
    const logs = state.manualLogs
      .filter((l) => l.challengeId === challengeId)
      .sort((a, b) => b.date.localeCompare(a.date));

    const manualByGoal = new Map<string, number>();
    let manualMinutes = 0;
    for (const log of logs) {
      manualMinutes += log.durationMinutes;
      if (log.goalId) {
        manualByGoal.set(log.goalId, (manualByGoal.get(log.goalId) ?? 0) + log.durationMinutes);
      }
    }

    const focusmateMinutes = links.reduce((sum, l) => sum + l.focusmateMinutes, 0);
    const totalMinutes = focusmateMinutes + manualMinutes;

    const linkedGoals: ChallengeLinkedGoalItem[] = links.map((l) => {
      const mins = l.focusmateMinutes + (manualByGoal.get(l.goalId) ?? 0);
      return {
        linkId: l.id,
        id: l.goalId,
        title: l.goalTitle,
        level: l.goalLevel,
        period: l.goalPeriod,
        status: l.goalStatus,
        hoursDedicated: Math.round((mins / 60) * 10) / 10,
      };
    });

    const achieved = linkedGoals.filter((g) => g.status === 'ACHIEVED').length;
    const completionPercent =
      linkedGoals.length > 0 ? Math.round((achieved / linkedGoals.length) * 100) : 0;

    const detail: ChallengeDashboardDetail = {
      challengeId,
      linkedGoals,
      completionPercent,
      timeMetrics: {
        focusmateMinutes,
        manualMinutes,
        totalMinutes,
        totalHoursFormatted: formatHours(totalMinutes),
      },
      manualLogs: logs,
    };

    console.log(`[Mock API] GET /api/v1/challenges/${challengeId}/dashboard`, { response: detail });
    return of(detail);
  }

  public linkGoalToChallenge(
    challengeId: string,
    dto: LinkChallengeGoalDto
  ): Observable<ChallengeGoalLink> {
    const state = this.loadState(challengeId);
    const created: ChallengeGoalLink = {
      id: createId('cgl'),
      challengeId,
      goalId: dto.goalId,
      goalLevel: dto.goalLevel,
      goalTitle: dto.goalTitle,
      goalStatus: dto.goalStatus ?? 'IN_PROGRESS',
      goalPeriod: dto.goalPeriod,
      focusmateMinutes: 0,
      linkedAt: new Date().toISOString(),
    };

    state.links = [...state.links, created];
    this.saveState(state);

    console.log(`[Mock API] POST /api/v1/challenges/${challengeId}/goals`, {
      body: { goalId: dto.goalId, goalLevel: dto.goalLevel },
      response: created,
    });
    return of(created);
  }

  public unlinkGoalFromChallenge(challengeId: string, linkId: string): Observable<void> {
    const state = this.loadState(challengeId);
    state.links = state.links.filter((l) => l.id !== linkId);
    this.saveState(state);

    console.log(`[Mock API] DELETE /api/v1/challenges/${challengeId}/goals/${linkId}`, {
      response: { deleted: true },
    });
    return of(undefined);
  }

  public logManualTime(
    challengeId: string,
    dto: CreateManualTimeLogDto
  ): Observable<ManualTimeLog> {
    const state = this.loadState(challengeId);
    const created: ManualTimeLog = {
      id: createId('mtl'),
      userId: 'local-player',
      challengeId,
      goalId: dto.goalId || undefined,
      goalLevel: dto.goalLevel,
      durationMinutes: Math.max(1, Math.round(dto.durationMinutes)),
      date: dto.date,
      notes: dto.notes?.trim() || undefined,
      createdAt: new Date().toISOString(),
    };

    state.manualLogs = [created, ...state.manualLogs];
    this.saveState(state);

    console.log(`[Mock API] POST /api/v1/challenges/${challengeId}/time-logs`, {
      body: dto,
      response: created,
    });
    return of(created);
  }
}
