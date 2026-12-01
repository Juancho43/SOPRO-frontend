import { Component, computed, DestroyRef, effect, inject, input, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { getLocalDateString } from '../../../core/logic/date-utils';
import { FinanceHelper } from '../../finance/logic/finance-helper';
import { TacticalGoalsHelper } from '../../finance/logic/tactical-goals-helper';
import {
  ChallengeDashboardDetail,
  ChallengeDashboardService,
  ChallengeLinkedGoalItem,
  GoalLevel,
} from '../logic/challenge-dashboard.service';

@Component({
  selector: 'app-challenge-goals-panel',
  imports: [],
  templateUrl: './challenge-goals-panel.component.html',
  styleUrl: './challenge-goals-panel.component.scss',
})
export class ChallengeGoalsPanelComponent {
  private dashboardService = inject(ChallengeDashboardService);
  private financeHelper = inject(FinanceHelper);
  private tacticalHelper = inject(TacticalGoalsHelper);
  private destroyRef = inject(DestroyRef);

  public challengeId = input.required<string>();

  protected readonly detail = signal<ChallengeDashboardDetail | null>(null);
  protected readonly showLinkForm = signal(false);
  protected readonly showTimeForm = signal(false);

  // Formulario de vinculación de meta
  protected readonly selectedLevel = signal<GoalLevel>('MONTHLY');
  protected readonly selectedGoalId = signal<string>('');

  // Formulario de registro manual de horas
  protected readonly manualMinutes = signal<number>(60);
  protected readonly manualDate = signal<string>(getLocalDateString());
  protected readonly manualNotes = signal<string>('');
  protected readonly manualGoalId = signal<string>('');

  protected readonly annualGoals = computed<ChallengeLinkedGoalItem[]>(
    () => this.detail()?.linkedGoals.filter((g) => g.level === 'ANNUAL') ?? []
  );

  protected readonly monthlyGoals = computed<ChallengeLinkedGoalItem[]>(
    () => this.detail()?.linkedGoals.filter((g) => g.level === 'MONTHLY') ?? []
  );

  protected readonly dailyGoals = computed<ChallengeLinkedGoalItem[]>(
    () => this.detail()?.linkedGoals.filter((g) => g.level === 'DAILY') ?? []
  );

  protected readonly availableGoalsForLevel = computed(() => {
    const level = this.selectedLevel();
    if (level === 'ANNUAL') {
      return this.financeHelper.annualGoalOptions().map((a) => ({
        id: a.id,
        title: a.label,
        period: String(new Date().getFullYear()),
      }));
    }
    if (level === 'MONTHLY') {
      return this.financeHelper.goals().map((m) => ({
        id: m.id,
        title: m.title,
        period: `${m.month}/${m.year}`,
      }));
    }
    return this.tacticalHelper.todayDailyGoals().map((d) => ({
      id: d.id,
      title: d.title,
      period: d.date,
    }));
  });

  constructor() {
    effect(() => {
      const id = this.challengeId();
      if (id) {
        this.loadDashboard(id);
      }
    });
  }

  private loadDashboard(id: string): void {
    this.dashboardService
      .getChallengeDashboard(id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((res) => this.detail.set(res));
  }

  protected formatMins(mins: number): string {
    const h = Math.round((mins / 60) * 10) / 10;
    return `${h} h`;
  }

  protected onLevelChange(event: Event): void {
    this.selectedLevel.set((event.target as HTMLSelectElement).value as GoalLevel);
    this.selectedGoalId.set('');
  }

  protected onGoalSelectChange(event: Event): void {
    this.selectedGoalId.set((event.target as HTMLSelectElement).value);
  }

  protected submitLinkGoal(): void {
    const goalId = this.selectedGoalId();
    if (!goalId) return;
    const found = this.availableGoalsForLevel().find((g) => g.id === goalId);
    if (!found) return;

    this.dashboardService
      .linkGoalToChallenge(this.challengeId(), {
        goalId: found.id,
        goalLevel: this.selectedLevel(),
        goalTitle: found.title,
        goalPeriod: found.period,
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => {
        this.showLinkForm.set(false);
        this.selectedGoalId.set('');
        this.loadDashboard(this.challengeId());
      });
  }

  protected unlinkGoal(linkId: string): void {
    this.dashboardService
      .unlinkGoalFromChallenge(this.challengeId(), linkId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.loadDashboard(this.challengeId()));
  }

  protected onManualMinutesInput(event: Event): void {
    this.manualMinutes.set(Math.max(1, Number((event.target as HTMLInputElement).value) || 0));
  }

  protected onManualDateInput(event: Event): void {
    this.manualDate.set((event.target as HTMLInputElement).value);
  }

  protected onManualNotesInput(event: Event): void {
    this.manualNotes.set((event.target as HTMLInputElement).value);
  }

  protected onManualGoalChange(event: Event): void {
    this.manualGoalId.set((event.target as HTMLSelectElement).value);
  }

  protected submitManualTime(): void {
    const mins = this.manualMinutes();
    if (mins <= 0) return;
    const goalId = this.manualGoalId() || undefined;
    const goalLevel = this.detail()?.linkedGoals.find((g) => g.id === goalId)?.level;

    this.dashboardService
      .logManualTime(this.challengeId(), {
        durationMinutes: mins,
        date: this.manualDate(),
        notes: this.manualNotes(),
        goalId,
        goalLevel,
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => {
        this.showTimeForm.set(false);
        this.manualNotes.set('');
        this.manualGoalId.set('');
        this.loadDashboard(this.challengeId());
      });
  }
}
