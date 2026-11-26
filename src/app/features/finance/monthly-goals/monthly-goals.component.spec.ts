import { computed, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { DialogHelper } from '../../../core/helpers/dialog-helper';
import { calculateMonthlyGoalsStats } from '../logic/finance-engine';
import { FinanceHelper } from '../logic/finance-helper';
import { AnnualGoalOption, MonthlyGoal } from '../logic/finance.model';
import { TacticalGoalsHelper } from '../logic/tactical-goals-helper';
import { MonthlyGoalsComponent } from './monthly-goals.component';

describe('MonthlyGoalsComponent (HU 4.1)', () => {
  let fixture: ComponentFixture<MonthlyGoalsComponent>;
  const goalsSig = signal<MonthlyGoal[]>([]);
  const updateStatusSpy = vi.fn().mockReturnValue(of({}));

  const annualOptions: AnnualGoalOption[] = Array.from({ length: 10 }, (_, idx) => ({
    id: String(idx + 1),
    index: idx + 1,
    label: `Meta Anual #${idx + 1}`,
  }));

  const mockHelper = {
    goals: goalsSig,
    goalsStats: computed(() => calculateMonthlyGoalsStats(goalsSig())),
    annualGoalOptions: signal(annualOptions),
    isLoadingGoals: signal(false),
    goalsError: signal<string | null>(null),
    reloadGoals: vi.fn(),
    updateMonthlyGoalStatus: updateStatusSpy,
    deleteMonthlyGoal: vi.fn().mockReturnValue(of(undefined)),
  };

  beforeEach(async () => {
    updateStatusSpy.mockClear();
    goalsSig.set([
      {
        id: 'mg-1',
        user_id: 'u1',
        year: 2026,
        month: 11,
        title: 'Completar Épica 4',
        annual_goal_reference_id: '1',
        status: 'PENDING',
        created_at: '',
        updated_at: '',
      },
      {
        id: 'mg-2',
        user_id: 'u1',
        year: 2026,
        month: 11,
        title: 'Ritual 30 días',
        annual_goal_reference_id: '2',
        status: 'ACHIEVED',
        created_at: '',
        updated_at: '',
      },
    ]);

    await TestBed.configureTestingModule({
      imports: [MonthlyGoalsComponent],
      providers: [
        { provide: FinanceHelper, useValue: mockHelper },
        { provide: TacticalGoalsHelper, useValue: { monthlyDailyProgressMap: signal({}) } },
        { provide: DialogHelper, useValue: { open: vi.fn() } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(MonthlyGoalsComponent);
    fixture.detectChanges();
  });

  it('renders monthly completion progress (50%) and annual goal coverage badges', () => {
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('.hero-title')?.textContent).toContain('1 / 2 Logradas');
    expect(el.querySelector('.pct-pill')?.textContent).toContain('50%');
    expect(el.querySelectorAll('.annual-pill.covered').length).toBe(2);
  });

  it('transitions monthly goal status when user clicks a status pill', () => {
    const el = fixture.nativeElement as HTMLElement;
    const firstCard = el.querySelector('.goal-card') as HTMLElement;
    const buttons = firstCard.querySelectorAll('.status-btn');
    // Index 2 is 'Logrado' (ACHIEVED)
    (buttons[2] as HTMLButtonElement).click();

    expect(updateStatusSpy).toHaveBeenCalledWith('mg-1', 'ACHIEVED');
  });

  it('toggles into Kanban board with 3 status columns', () => {
    const el = fixture.nativeElement as HTMLElement;
    const modeBtns = el.querySelectorAll('.mode-btn');
    (modeBtns[1] as HTMLButtonElement).click();
    fixture.detectChanges();

    expect(el.querySelectorAll('.kanban-col').length).toBe(3);
  });
});
