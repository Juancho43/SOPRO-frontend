import { CdkDrag, CdkDragDrop, CdkDropList, CdkDropListGroup } from '@angular/cdk/drag-drop';
import { Component, computed, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { DialogHelper } from '../../../core/helpers/dialog-helper';
import { FinanceHelper } from '../logic/finance-helper';
import { MonthlyGoal, MonthlyGoalStatus } from '../logic/finance.model';
import { TacticalGoalsHelper } from '../logic/tactical-goals-helper';
import { MonthlyGoalDailyProgress } from '../logic/tactical-goals.model';
import {
  MonthlyGoalFormComponent,
  MonthlyGoalFormData,
} from '../monthly-goal-form/monthly-goal-form.component';

interface KanbanColumn {
  status: MonthlyGoalStatus;
  label: string;
  icon: string;
}

@Component({
  selector: 'app-monthly-goals',
  imports: [CdkDropListGroup, CdkDropList, CdkDrag],
  templateUrl: './monthly-goals.component.html',
  styleUrl: './monthly-goals.component.scss',
})
export class MonthlyGoalsComponent {
  private financeHelper = inject(FinanceHelper);
  private tacticalHelper = inject(TacticalGoalsHelper);
  private dialogHelper = inject(DialogHelper);
  private destroyRef = inject(DestroyRef);

  protected readonly goals = this.financeHelper.goals;
  protected readonly stats = this.financeHelper.goalsStats;
  protected readonly annualGoalOptions = this.financeHelper.annualGoalOptions;
  protected readonly isLoading = this.financeHelper.isLoadingGoals;
  protected readonly loadError = this.financeHelper.goalsError;
  protected readonly dailyProgressMap = this.tacticalHelper.monthlyDailyProgressMap;

  protected readonly viewMode = signal<'list' | 'kanban'>('list');
  protected readonly selectedAnnualFilter = signal<string | null>(null);
  protected readonly confirmDeleteId = signal<string | null>(null);

  protected readonly columns: readonly KanbanColumn[] = [
    { status: 'PENDING', label: 'Pendiente', icon: 'radio_button_unchecked' },
    { status: 'IN_PROGRESS', label: 'En Progreso', icon: 'pending' },
    { status: 'ACHIEVED', label: 'Logrado', icon: 'check_circle' },
  ];

  protected readonly coveredAnnualSet = computed(
    () => new Set(this.stats().coveredAnnualGoalIds)
  );

  protected readonly filteredGoals = computed<MonthlyGoal[]>(() => {
    const annualFilter = this.selectedAnnualFilter();
    const list = this.goals();
    if (!annualFilter) return list;
    return list.filter((g) => g.annual_goal_reference_id === annualFilter);
  });

  protected readonly goalsByColumn = computed<Record<MonthlyGoalStatus, MonthlyGoal[]>>(() => {
    const buckets: Record<MonthlyGoalStatus, MonthlyGoal[]> = {
      PENDING: [],
      IN_PROGRESS: [],
      ACHIEVED: [],
    };
    for (const goal of this.filteredGoals()) {
      buckets[goal.status]?.push(goal);
    }
    return buckets;
  });

  protected getDailyProgress(monthlyGoalId: string): MonthlyGoalDailyProgress | null {
    return this.dailyProgressMap()[monthlyGoalId] ?? null;
  }

  protected getAnnualGoalLabel(refId: string | null | undefined): string | null {
    if (!refId) return null;
    const found = this.annualGoalOptions().find((opt) => opt.id === refId);
    return found ? found.label : `Meta Anual #${refId}`;
  }

  protected toggleAnnualFilter(annualId: string): void {
    this.selectedAnnualFilter.update((current) => (current === annualId ? null : annualId));
  }

  protected setViewMode(mode: 'list' | 'kanban'): void {
    this.viewMode.set(mode);
  }

  protected openCreateModal(): void {
    const data: MonthlyGoalFormData = { mode: 'create' };
    this.dialogHelper.open(MonthlyGoalFormComponent, { data });
  }

  protected openEditModal(goal: MonthlyGoal): void {
    const data: MonthlyGoalFormData = { mode: 'edit', goal };
    this.dialogHelper.open(MonthlyGoalFormComponent, { data });
  }

  protected changeStatus(goal: MonthlyGoal, nextStatus: MonthlyGoalStatus): void {
    if (goal.status === nextStatus) return;
    this.financeHelper
      .updateMonthlyGoalStatus(goal.id, nextStatus)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe();
  }

  protected onKanbanDrop(
    event: CdkDragDrop<MonthlyGoal[]>,
    targetStatus: MonthlyGoalStatus
  ): void {
    const movedGoal = event.item.data as MonthlyGoal | undefined;
    if (!movedGoal || movedGoal.status === targetStatus) return;
    this.changeStatus(movedGoal, targetStatus);
  }

  protected requestDelete(id: string): void {
    this.confirmDeleteId.set(id);
  }

  protected cancelDelete(): void {
    this.confirmDeleteId.set(null);
  }

  protected reload(): void {
    this.financeHelper.reloadGoals();
  }

  protected confirmDelete(id: string): void {
    this.financeHelper
      .deleteMonthlyGoal(id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => {
        this.confirmDeleteId.set(null);
      });
  }
}
