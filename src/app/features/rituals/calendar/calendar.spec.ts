import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { FinanceHelper } from '../../finance/logic/finance-helper';
import { RitualHttp } from '../logic/ritual-http';
import { CalendarComponent } from './calendar';

describe('CalendarComponent (Ritual tab)', () => {
  let fixture: ComponentFixture<CalendarComponent>;
  let component: CalendarComponent;

  const setPeriodSpy = vi.fn();

  const mockFinanceHelper = {
    setPeriod: setPeriodSpy,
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
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(CalendarComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  });

  it('renders the historical daily ritual accordion', () => {
    expect(component).toBeTruthy();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('app-calendar-input')).toBeTruthy();
    expect(el.querySelector('app-ritual-accordion')).toBeTruthy();
  });

  it('syncs monthly goals period when user selects a different date', () => {
    component.selectedDate.set('2026-09-14');
    fixture.detectChanges();

    expect(setPeriodSpy).toHaveBeenCalledWith(2026, 9);
  });
});
