import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { DailyGoalsHttp } from '../../finance/logic/daily-goals-http';
import { GoalsAuditResponse } from '../../finance/logic/tactical-goals.model';
import { DomainWithHabitCount } from '../logic/Domain';
import { DomainHTTP } from '../logic/domain-http';
import { HabitWithStreak } from '../logic/Habit';
import { HabitHTTP } from '../logic/habit-http';

export type DateRangePreset = 'WEEK' | 'MONTH' | 'QUARTER' | 'ALL';
export type GoalAuditStatus = 'COMPLETED' | 'PENDING' | 'ALL';

@Component({
  selector: 'app-goals-audit',
  imports: [],
  templateUrl: './goals-audit.component.html',
  styleUrl: './goals-audit.component.scss',
})
export class GoalsAuditComponent implements OnInit {
  private readonly dailyGoalsHttp = inject(DailyGoalsHttp);
  private readonly domainHttp = inject(DomainHTTP);
  private readonly habitHttp = inject(HabitHTTP);
  private readonly destroyRef = inject(DestroyRef);

  readonly domains = signal<DomainWithHabitCount[]>([]);
  readonly allHabits = signal<HabitWithStreak[]>([]);

  readonly selectedDomainId = signal<string>('');
  readonly selectedHabitId = signal<string>('');
  readonly selectedRange = signal<DateRangePreset>('MONTH');
  readonly selectedStatus = signal<GoalAuditStatus>('ALL');

  readonly auditData = signal<GoalsAuditResponse | null>(null);

  readonly availableHabits = computed<HabitWithStreak[]>(() => {
    const domId = this.selectedDomainId();
    const list = this.allHabits();
    return domId ? list.filter((h) => (h.domainId ?? h.domain_id) === domId) : list;
  });

  readonly maxBreakdownCount = computed(() => {
    const breakdown = this.auditData()?.summary.breakdownByHabit ?? [];
    return breakdown.reduce((max, b) => Math.max(max, b.completedCount), 1);
  });

  ngOnInit(): void {
    this.domainHttp
      .listDomains()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((d) => this.domains.set(d));

    this.habitHttp
      .listHabits()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((h) => this.allHabits.set(h.filter((x) => !x.archived)));

    this.loadAudit();
  }

  onDomainChange(event: Event): void {
    const val = (event.target as HTMLSelectElement).value;
    this.selectedDomainId.set(val);
    const currentHabit = this.allHabits().find((h) => h.id === this.selectedHabitId());
    if (val && currentHabit && (currentHabit.domainId ?? currentHabit.domain_id) !== val) {
      this.selectedHabitId.set('');
    }
    this.loadAudit();
  }

  onHabitChange(event: Event): void {
    this.selectedHabitId.set((event.target as HTMLSelectElement).value);
    this.loadAudit();
  }

  setRange(range: DateRangePreset): void {
    this.selectedRange.set(range);
    this.loadAudit();
  }

  setStatus(status: GoalAuditStatus): void {
    this.selectedStatus.set(status);
    this.loadAudit();
  }

  barPercent(count: number): number {
    return Math.round((count / this.maxBreakdownCount()) * 100);
  }

  private loadAudit(): void {
    const { from, to } = this.computeDateBounds(this.selectedRange());
    this.dailyGoalsHttp
      .getGoalsByClassification({
        domainId: this.selectedDomainId() || undefined,
        habitId: this.selectedHabitId() || undefined,
        status: this.selectedStatus(),
        from,
        to,
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((res) => this.auditData.set(res));
  }

  private computeDateBounds(range: DateRangePreset): { from?: string; to?: string } {
    if (range === 'ALL') return {};
    const now = new Date();
    const days = range === 'WEEK' ? 7 : range === 'MONTH' ? 30 : 90;
    const start = new Date(now.getTime() - days * 86400000);
    return {
      from: this.formatYmd(start),
      to: this.formatYmd(now),
    };
  }

  private formatYmd(date: Date): string {
    const offset = date.getTimezoneOffset() * 60000;
    return new Date(date.getTime() - offset).toISOString().split('T')[0];
  }
}
