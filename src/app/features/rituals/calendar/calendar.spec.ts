import { computed, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { DialogHelper } from '../../../core/helpers/dialog-helper';
import { calculateMonthlyGoalsStats } from '../../finance/logic/finance-engine';
import { FinanceHelper } from '../../finance/logic/finance-helper';
import { AnnualGoalOption, MonthlyGoal } from '../../finance/logic/finance.model';
import { RitualHttp } from '../logic/ritual-http';
import { CalendarComponent } from './calendar';

describe('CalendarComponent (Ritual + Metas del Mes)', () => {
  let fixture: ComponentFixture<CalendarComponent>;
  let component: CalendarComponent;

  const setPeriodSpy = vi.fn();
  const goalsSig = signal<MonthlyGoal[]>([
    {
      id: 'mg-1',
      user_id: 'u1',
      year: 2026,
      month: 11,
      title: '30 Verbo italiano por día',
      annual_goal_reference_id: '1',
      status: 'IN_PROGRESS',
      created_at: '',
      updated_at: '',
    },
  ]);

  const annualOptions: AnnualGoalOption[] = Array.from({ length: 10 }, (_, idx) => ({
    id: String(idx + 1),
    index: idx + 1,
    label: `Meta Anual #${idx + 1}`,
  }));

  const mockFinanceHelper = {
    periodLabel: signal('Noviembre 2026'),
    isCurrentMonth: signal(true),
    goals: goalsSig,
    goalsStats: computed(() => calculateMonthlyGoalsStats(goalsSig())),
    annualGoalOptions: signal(annualOptions),
    isLoadingGoals: signal(false),
    goalsError: signal<string | null>(null),
    setPeriod: setPeriodSpy,
    previousMonth: vi.fn(),
    nextMonth: vi.fn(),
    goToCurrentMonth: vi.fn(),
    reloadGoals: vi.fn(),
    updateMonthlyGoalStatus: vi.fn().mockReturnValue(of({})),
    deleteMonthlyGoal: vi.fn().mockReturnValue(of(undefined)),
  };

  const mockRitualHttp = {
    getRitualByDate: vi.fn().mockReturnValue(
      of({
        grateful_for: 'Agradecido por el progreso diario',
        goals: ['Hablar italiano', 'Lanzar SOPRO'],
        user_id: 'u1',
      })
    ),
  };

  beforeEach(async () => {
    setPeriodSpy.mockClear();
    await TestBed.configureTestingModule({
      imports: [CalendarComponent],
      providers: [
        { provide: RitualHttp, useValue: mockRitualHttp },
        { provide: FinanceHelper, useValue: mockFinanceHelper },
        { provide: DialogHelper, useValue: { open: vi.fn() } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(CalendarComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  });

  it('renders daily ritual first and monthly tactical goals right below', () => {
    expect(component).toBeTruthy();
    const el = fixture.nativeElement as HTMLElement;
    const ritualSection = el.querySelector('.content-area');
    const goalsSection = el.querySelector('.monthly-goals-section');

    expect(ritualSection).toBeTruthy();
    expect(goalsSection).toBeTruthy();
    expect(el.querySelector('app-ritual-accordion')).toBeTruthy();
    expect(el.querySelector('app-monthly-goals')).toBeTruthy();
    expect(goalsSection?.textContent).toContain('30 Verbo italiano por día');
  });

  it('syncs monthly goals period when user selects a different date in the calendar', () => {
    component.selectedDate.set('2026-09-14');
    fixture.detectChanges();

    expect(setPeriodSpy).toHaveBeenCalledWith(2026, 9);
  });
});
