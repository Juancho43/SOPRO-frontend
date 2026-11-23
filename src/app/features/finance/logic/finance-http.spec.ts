import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { environment } from '../../../../environments/environment';
import { AuthHelper } from '../../login/logic/auth-helper';
import { FinanceHttp } from './finance-http';

describe('FinanceHttp (HU 4.1 & HU 4.2 API Contracts)', () => {
  let service: FinanceHttp;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        {
          provide: AuthHelper,
          useValue: { getToken: () => 'jwt-epic4' },
        },
      ],
    });
    service = TestBed.inject(FinanceHttp);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
    localStorage.clear();
  });

  it('calls GET /api/v1/monthly-goals with year & month and Authorization header', () => {
    service.listMonthlyGoals(2026, 11).subscribe((goals) => {
      expect(goals.length).toBe(1);
      expect(goals[0].title).toBe('Cerrar Épica 4');
      expect(service.isUsingLocalFallback()).toBe(false);
    });

    const req = httpMock.expectOne(`${environment.apiUrl}/v1/monthly-goals?year=2026&month=11`);
    expect(req.request.method).toBe('GET');
    expect(req.request.headers.get('Authorization')).toBe('Bearer jwt-epic4');
    req.flush([
      {
        id: 'mg-1',
        user_id: 'u1',
        year: 2026,
        month: 11,
        title: 'Cerrar Épica 4',
        status: 'IN_PROGRESS',
        created_at: '2026-11-01T00:00:00Z',
        updated_at: '2026-11-01T00:00:00Z',
      },
    ]);
  });

  it('calls PATCH /api/v1/monthly-goals/:id/status for state transitions', () => {
    service.updateMonthlyGoalStatus('mg-1', 'ACHIEVED').subscribe((goal) => {
      expect(goal.status).toBe('ACHIEVED');
    });

    const req = httpMock.expectOne(`${environment.apiUrl}/v1/monthly-goals/mg-1/status`);
    expect(req.request.method).toBe('PATCH');
    expect(req.request.body).toEqual({ status: 'ACHIEVED' });
    req.flush({
      id: 'mg-1',
      user_id: 'u1',
      year: 2026,
      month: 11,
      title: 'Cerrar Épica 4',
      status: 'ACHIEVED',
      created_at: '2026-11-01T00:00:00Z',
      updated_at: '2026-11-01T00:00:00Z',
    });
  });

  it('calls GET /api/v1/budget and falls back gracefully to local store on 404', () => {
    service.getMonthlyBudget(2026, 11).subscribe((overview) => {
      expect(overview.items.length).toBeGreaterThan(0);
      expect(overview.total_fixed_expenses).toBeGreaterThan(0);
      expect(service.isUsingLocalFallback()).toBe(true);
    });

    const req = httpMock.expectOne(`${environment.apiUrl}/v1/budget?year=2026&month=11`);
    req.flush('Not Found', { status: 404, statusText: 'Not Found' });
  });
});
