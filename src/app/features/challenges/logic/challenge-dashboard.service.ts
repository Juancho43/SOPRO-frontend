import { HttpClient, HttpHeaders } from '@angular/common/http';
import { computed, inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { MonthlyGoalStatus } from '../../finance/logic/finance.model';
import { AuthHelper } from '../../login/logic/auth-helper';

export type GoalLevel = 'ANNUAL' | 'MONTHLY' | 'DAILY';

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
  goalTitle?: string;
  goalPeriod?: string;
}

export interface CreateManualTimeLogDto {
  goalId?: string;
  goalLevel?: GoalLevel;
  durationMinutes: number;
  date: string;
  notes?: string;
}

function formatHours(minutes: number): string {
  const hours = Math.round((minutes / 60) * 10) / 10;
  return `${hours} h`;
}

@Injectable({
  providedIn: 'root',
})
export class ChallengeDashboardService {
  private readonly http = inject(HttpClient);
  private readonly authHelper = inject(AuthHelper);
  private readonly baseUrl = `${environment.apiUrl}/v1/challenges`;
  private readonly token = computed(() => this.authHelper.getToken());

  private getHeaders(): HttpHeaders {
    return new HttpHeaders({
      Authorization: `Bearer ${this.token() || ''}`,
      'Content-Type': 'application/json',
    });
  }

  public getChallengeDashboard(challengeId: string): Observable<ChallengeDashboardDetail> {
    return this.http
      .get<Record<string, unknown>>(`${this.baseUrl}/${challengeId}/dashboard`, {
        headers: this.getHeaders(),
      })
      .pipe(map((raw) => this.mapDashboard(challengeId, raw ?? {})));
  }

  public linkGoalToChallenge(
    challengeId: string,
    dto: LinkChallengeGoalDto
  ): Observable<unknown> {
    const payload = {
      goal_id: dto.goalId,
      goal_level: dto.goalLevel,
    };
    return this.http.post<unknown>(`${this.baseUrl}/${challengeId}/goals`, payload, {
      headers: this.getHeaders(),
    });
  }

  public unlinkGoalFromChallenge(challengeId: string, linkId: string): Observable<void> {
    return this.http
      .delete<unknown>(`${this.baseUrl}/${challengeId}/goals/${linkId}`, {
        headers: this.getHeaders(),
      })
      .pipe(map(() => undefined));
  }

  public logManualTime(
    challengeId: string,
    dto: CreateManualTimeLogDto
  ): Observable<unknown> {
    const payload = {
      goal_id: dto.goalId || undefined,
      goal_level: dto.goalLevel || undefined,
      duration_minutes: dto.durationMinutes,
      date: dto.date,
      notes: dto.notes || undefined,
    };
    return this.http.post<unknown>(`${this.baseUrl}/${challengeId}/time-logs`, payload, {
      headers: this.getHeaders(),
    });
  }

  private mapDashboard(
    challengeId: string,
    raw: Record<string, unknown>
  ): ChallengeDashboardDetail {
    const rawGoals = (raw['linked_goals'] ?? raw['linkedGoals'] ?? []) as Record<string, unknown>[];
    const linkedGoals: ChallengeLinkedGoalItem[] = rawGoals.map((g) => ({
      linkId: String(g['link_id'] ?? g['linkId'] ?? g['id'] ?? ''),
      id: String(g['goal_id'] ?? g['id'] ?? ''),
      title: String(g['title'] ?? g['goal_title'] ?? ''),
      level: String(g['level'] ?? g['goal_level'] ?? 'MONTHLY') as GoalLevel,
      period: g['period'] ? String(g['period']) : g['goal_period'] ? String(g['goal_period']) : undefined,
      status: (String(g['status'] ?? g['goal_status'] ?? 'PENDING').toUpperCase() === 'COMPLETED'
        ? 'ACHIEVED'
        : String(g['status'] ?? g['goal_status'] ?? 'PENDING').toUpperCase()) as MonthlyGoalStatus,
      hoursDedicated: Number(g['hours_dedicated'] ?? g['hoursDedicated'] ?? 0),
    }));

    const rawMetrics = (raw['time_metrics'] ?? raw['timeMetrics'] ?? {}) as Record<string, unknown>;
    const focusmateMinutes = Number(
      rawMetrics['focusmate_minutes'] ?? rawMetrics['focusmateMinutes'] ?? 0
    );
    const manualMinutes = Number(rawMetrics['manual_minutes'] ?? rawMetrics['manualMinutes'] ?? 0);
    const totalMinutes = Number(
      rawMetrics['total_minutes'] ?? rawMetrics['totalMinutes'] ?? focusmateMinutes + manualMinutes
    );
    const totalHoursFormatted = String(
      rawMetrics['total_hours_formatted'] ??
        rawMetrics['totalHoursFormatted'] ??
        formatHours(totalMinutes)
    );

    const rawLogs = (raw['manual_logs'] ?? raw['manualLogs'] ?? []) as Record<string, unknown>[];
    const manualLogs: ManualTimeLog[] = rawLogs.map((l) => ({
      id: String(l['id'] ?? ''),
      userId: String(l['user_id'] ?? l['userId'] ?? ''),
      challengeId: String(l['challenge_id'] ?? l['challengeId'] ?? challengeId),
      goalId: l['goal_id'] ? String(l['goal_id']) : l['goalId'] ? String(l['goalId']) : undefined,
      goalLevel: (l['goal_level'] ?? l['goalLevel']) as GoalLevel | undefined,
      durationMinutes: Number(l['duration_minutes'] ?? l['durationMinutes'] ?? 0),
      date: String(l['date'] ?? ''),
      notes: l['notes'] ? String(l['notes']) : undefined,
      createdAt: String(l['created_at'] ?? l['createdAt'] ?? ''),
    }));

    const completedCount = linkedGoals.filter((g) => g.status === 'ACHIEVED').length;
    const fallbackPct =
      linkedGoals.length > 0 ? Math.round((completedCount / linkedGoals.length) * 100) : 0;

    return {
      challengeId: String(raw['challenge_id'] ?? raw['challengeId'] ?? challengeId),
      linkedGoals,
      completionPercent: Number(
        raw['completion_percent'] ?? raw['completionPercent'] ?? fallbackPct
      ),
      timeMetrics: {
        focusmateMinutes,
        manualMinutes,
        totalMinutes,
        totalHoursFormatted,
      },
      manualLogs,
    };
  }
}
