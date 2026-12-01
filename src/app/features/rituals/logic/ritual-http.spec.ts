import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';

import { RitualHttp } from './ritual-http';

describe('RitualHttp', () => {
  let service: RitualHttp;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(RitualHttp);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('normalizes snake_case streak payload from backend into HabitStreak', () => {
    let result: any;
    service.getRitualStreak().subscribe((res) => (result = res));

    const req = httpMock.expectOne((r) => r.url.includes('/streaks/habit/Ritual Diario'));
    req.flush({
      id: 's1',
      user_id: 'u1',
      habit_name: 'Ritual Diario',
      current_streak: 1,
      max_streak: 1,
      last_completed_date: '2026-12-01',
    });

    expect(result.CurrentStreak).toBe(1);
    expect(result.MaxStreak).toBe(1);
    expect(result.HabitName).toBe('Ritual Diario');
  });
});
