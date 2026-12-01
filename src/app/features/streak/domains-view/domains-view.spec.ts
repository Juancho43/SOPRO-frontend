import { ComponentFixture, TestBed } from '@angular/core/testing';

import { DomainsView } from './domains-view';

describe('DomainsView', () => {
  let component: DomainsView;
  let fixture: ComponentFixture<DomainsView>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DomainsView],
    }).compileComponents();

    fixture = TestBed.createComponent(DomainsView);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('does not invent balance score or weekly trend when there are no logs', () => {
    component.domains.set([{ id: 'd1', name: 'Salud', color: '#22c55e', habitCount: 1 }]);
    component.radarMetrics.set([
      {
        domainId: 'd1',
        domainName: 'Salud',
        color: '#22c55e',
        completedCount: 0,
        effortScore: 0,
        previousCompletedCount: 0,
        previousEffortScore: 0,
      },
    ]);

    expect(component.averageScore()).toBe(0);
    expect(component.hasCurrentActivity()).toBe(false);
    expect(component.hasPreviousWeekData()).toBe(false);
    expect(component.trendText()).toBe('Sin registros todavía esta semana');
  });

  it('computes real weekly delta when previous week has data', () => {
    component.domains.set([{ id: 'd1', name: 'Salud', color: '#22c55e', habitCount: 1 }]);
    component.radarMetrics.set([
      {
        domainId: 'd1',
        domainName: 'Salud',
        color: '#22c55e',
        completedCount: 5,
        effortScore: 71.4,
        previousCompletedCount: 3,
        previousEffortScore: 42.9,
      },
    ]);

    expect(component.averageScore()).toBe(71);
    expect(component.previousAverageScore()).toBe(43);
    expect(component.weeklyDelta()).toBe(28);
    expect(component.trendText()).toBe('+28% vs la semana pasada');
  });
});
