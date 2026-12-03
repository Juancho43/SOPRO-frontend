import { Component, computed, DestroyRef, inject, input, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FocusmateSession } from '../logic/focumateSession';
import { DatePipe } from '@angular/common';
import { getLocalDateString } from '../../../core/logic/date-utils';
import { TacticalGoalsHelper } from '../../finance/logic/tactical-goals-helper';

@Component({
  selector: 'app-sessions-accordion',
  imports: [DatePipe],
  templateUrl: './sessions-accordion.html',
  styleUrl: './sessions-accordion.scss',
})
export class SessionsAccordion {
  private tacticalHelper = inject(TacticalGoalsHelper);
  private destroyRef = inject(DestroyRef);

  public sessions = input<FocusmateSession[]>([]);

  // HU 4.5: Metas diarias de hoy y vínculos de Focusmate
  protected readonly todayDailyGoals = this.tacticalHelper.todayDailyGoals;
  protected readonly linkedGoalIdsBySession = this.tacticalHelper.linkedGoalIdsBySession;
  protected readonly linkingSessionId = signal<string | null>(null);
  
  // Estado reactivo del acordeón
  public isExpanded = signal<boolean>(false);

  // Orden cronológico innegociable
  public sortedSessions = computed(() => {
    return [...this.sessions()].sort((a, b) => 
      new Date(a.start_time).getTime() - new Date(b.start_time).getTime()
    );
  });

  // El foco absoluto: tu próxima victoria
  public nextSession = computed(() => {
    const now = new Date().getTime();
    return this.sortedSessions().find(s => new Date(s.end_time).getTime() > now) || null;
  });

  // Vista resumida: solo las que siguen
  public upcomingSessions = computed(() => {
    const next = this.nextSession();
    if (!next) return [];
    return this.sortedSessions().filter(s => 
      new Date(s.start_time).getTime() > new Date(next.start_time).getTime()
    );
  });

  public totalToday = computed(() => this.sessions().length);
  public completedToday = computed(() => {
    const now = new Date().getTime();
    return this.sessions().filter(s => new Date(s.end_time).getTime() <= now).length;
  });

  public getDuration(session: FocusmateSession): number {
    const start = new Date(session.start_time).getTime();
    const end = new Date(session.end_time).getTime();
    return Math.round((end - start) / 60000);
  }

  // Alternar el panel
  public toggleAccordion(): void {
    this.isExpanded.update(v => !v);
  }

  // Clasificador de estado para la línea de tiempo
  public getSessionStatus(session: FocusmateSession): 'past' | 'next' | 'future' {
    const now = new Date().getTime();
    const end = new Date(session.end_time).getTime();
    const next = this.nextSession();

    if (end <= now) return 'past';
    if (next && session.id === next.id) return 'next';
    return 'future';
  }

  protected getLinkedGoalIds(sessionId: string): string[] {
    return this.linkedGoalIdsBySession()[sessionId] ?? [];
  }

  protected getLinkedGoalTitles(sessionId: string): string[] {
    const ids = new Set(this.getLinkedGoalIds(sessionId));
    return this.todayDailyGoals()
      .filter((g) => ids.has(g.id))
      .map((g) => g.title);
  }

  protected getLinkableGoalsForSession(sessionId: string) {
    const linked = new Set(this.getLinkedGoalIds(sessionId));
    return this.todayDailyGoals().filter((g) => !g.isCompleted || linked.has(g.id));
  }

  protected toggleLinkPicker(sessionId: string, event: Event): void {
    event.stopPropagation();
    this.linkingSessionId.update((cur) => (cur === sessionId ? null : sessionId));
  }

  protected toggleGoalForSession(session: FocusmateSession, dailyGoalId: string): void {
    const current = new Set(this.getLinkedGoalIds(session.id));
    if (current.has(dailyGoalId)) {
      current.delete(dailyGoalId);
    } else {
      const target = this.todayDailyGoals().find((g) => g.id === dailyGoalId);
      if (target?.isCompleted) return;
      current.add(dailyGoalId);
    }

    const sessionDate = getLocalDateString(new Date(session.start_time));
    this.tacticalHelper
      .linkFocusmateSession(
        session.id,
        Array.from(current),
        this.getDuration(session),
        sessionDate
      )
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe();
  }
}
