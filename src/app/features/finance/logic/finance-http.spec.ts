import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { environment } from '../../../../environments/environment';
import { AuthHelper } from '../../login/logic/auth-helper';
import { authInterceptor } from '../../login/logic/auth.interceptor';
import { FinanceHttp } from './finance-http';

describe('FinanceHttp (Real Backend EnvironmentPlugin Contracts)', () => {
  let service: FinanceHttp;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([authInterceptor])),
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
  });

  it('calls GET /api/v1/monthly-goals and parses { goals, summary } from EnvironmentHandler', () => {
    service.listMonthlyGoals(2026, 11).subscribe((res) => {
      expect(res.goals.length).toBe(1);
      expect(res.goals[0].title).toBe('Cerrar Épica 4');
      expect(res.summary.total_goals).toBe(1);
      expect(res.summary.completion_percent).toBe(0);
    });

    const req = httpMock.expectOne(`${environment.apiUrl}/v1/monthly-goals?year=2026&month=11`);
    expect(req.request.method).toBe('GET');
    expect(req.request.headers.get('Authorization')).toBe('Bearer jwt-epic4');
    req.flush({
      goals: [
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
      ],
      summary: {
        year: 2026,
        month: 11,
        total_goals: 1,
        pending_goals: 0,
        in_progress_goals: 1,
        achieved_goals: 0,
        completion_percent: 0,
      },
    });
  });

  it('calls POST/PUT/PATCH/DELETE on /api/v1/monthly-goals with exact Go command fields', () => {
    service
      .createMonthlyGoal({
        year: 2026,
        month: 11,
        title: 'Backend Go',
        annual_goal_reference_id: '1',
      })
      .subscribe((goal) => expect(goal.status).toBe('PENDING'));

    const postReq = httpMock.expectOne(`${environment.apiUrl}/v1/monthly-goals`);
    expect(postReq.request.method).toBe('POST');
    expect(postReq.request.body).toEqual({
      year: 2026,
      month: 11,
      title: 'Backend Go',
      annual_goal_reference_id: '1',
    });
    postReq.flush({
      id: 'mg-2',
      user_id: 'u1',
      year: 2026,
      month: 11,
      title: 'Backend Go',
      annual_goal_reference_id: '1',
      status: 'PENDING',
      created_at: '2026-11-01T00:00:00Z',
      updated_at: '2026-11-01T00:00:00Z',
    });

    service
      .updateMonthlyGoal('mg-2', { title: 'Backend Go v2', annual_goal_reference_id: '' })
      .subscribe((goal) => expect(goal.title).toBe('Backend Go v2'));

    const putReq = httpMock.expectOne(`${environment.apiUrl}/v1/monthly-goals/mg-2`);
    expect(putReq.request.method).toBe('PUT');
    expect(putReq.request.body).toEqual({ title: 'Backend Go v2', annual_goal_reference_id: '' });
    putReq.flush({
      id: 'mg-2',
      user_id: 'u1',
      year: 2026,
      month: 11,
      title: 'Backend Go v2',
      status: 'PENDING',
      created_at: '2026-11-01T00:00:00Z',
      updated_at: '2026-11-01T00:00:00Z',
    });

    service.updateMonthlyGoalStatus('mg-2', 'ACHIEVED').subscribe((goal) => {
      expect(goal.status).toBe('ACHIEVED');
    });

    const patchReq = httpMock.expectOne(`${environment.apiUrl}/v1/monthly-goals/mg-2/status`);
    expect(patchReq.request.method).toBe('PATCH');
    expect(patchReq.request.body).toEqual({ status: 'ACHIEVED' });
    patchReq.flush({
      id: 'mg-2',
      user_id: 'u1',
      year: 2026,
      month: 11,
      title: 'Backend Go v2',
      status: 'ACHIEVED',
      created_at: '2026-11-01T00:00:00Z',
      updated_at: '2026-11-01T00:00:00Z',
    });

    service.deleteMonthlyGoal('mg-2').subscribe((res) => expect(res).toBeUndefined());
    const delReq = httpMock.expectOne(`${environment.apiUrl}/v1/monthly-goals/mg-2`);
    expect(delReq.request.method).toBe('DELETE');
    delReq.flush({ message: 'Meta mensual eliminada correctamente' });
  });

  it('calls GET/POST/PUT/DELETE on /api/v1/budget and reads { items, summary } from backend', () => {
    service.getMonthlyBudget(2026, 11).subscribe((res) => {
      expect(res.items.length).toBe(1);
      expect(res.summary.is_solvent).toBe(true);
      expect(res.summary.status).toBe('GREEN');
      expect(res.summary.currency).toBe('ARS');
    });

    const getReq = httpMock.expectOne(`${environment.apiUrl}/v1/budget?year=2026&month=11`);
    expect(getReq.request.method).toBe('GET');
    getReq.flush({
      items: [
        {
          id: 'bi-1',
          user_id: 'u1',
          year: 2026,
          month: 11,
          type: 'INCOME',
          concept: 'Sueldo',
          amount: 500000,
          currency: 'ARS',
          created_at: '2026-11-01T00:00:00Z',
        },
      ],
      summary: {
        year: 2026,
        month: 11,
        currency: 'ARS',
        total_income: 500000,
        total_fixed_expenses: 0,
        total_variable_expenses: 0,
        total_expenses: 0,
        net_balance: 500000,
        break_even_gap: 0,
        deficit_gap: 0,
        is_solvent: true,
        status: 'GREEN',
      },
    });

    service
      .createBudgetItem({
        year: 2026,
        month: 11,
        type: 'EXPENSE',
        expense_category: 'FIXED',
        concept: 'GYM',
        amount: 40000,
        currency: 'ARS',
      })
      .subscribe((item) => expect(item.concept).toBe('GYM'));

    const postReq = httpMock.expectOne(`${environment.apiUrl}/v1/budget/items`);
    expect(postReq.request.method).toBe('POST');
    postReq.flush({
      id: 'bi-2',
      user_id: 'u1',
      year: 2026,
      month: 11,
      type: 'EXPENSE',
      expense_category: 'FIXED',
      concept: 'GYM',
      amount: 40000,
      currency: 'ARS',
      created_at: '2026-11-01T00:00:00Z',
    });

    service.deleteBudgetItem('bi-2').subscribe((res) => expect(res).toBeUndefined());
    const delReq = httpMock.expectOne(`${environment.apiUrl}/v1/budget/items/bi-2`);
    expect(delReq.request.method).toBe('DELETE');
    delReq.flush({ message: 'Partida presupuestaria eliminada correctamente' });
  });
});
