import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { DialogHelper } from '../../../core/helpers/dialog-helper';
import { calculateBudgetSummary } from '../logic/finance-engine';
import { FinanceHelper } from '../logic/finance-helper';
import { BudgetItem } from '../logic/finance.model';
import { BudgetPanelComponent } from './budget-panel.component';

describe('BudgetPanelComponent (HU 4.2)', () => {
  let fixture: ComponentFixture<BudgetPanelComponent>;
  const itemsSig = signal<BudgetItem[]>([]);

  const mockHelper = {
    budgetItems: itemsSig,
    isLoadingBudget: signal(false),
    budgetError: signal<string | null>(null),
    displayCurrency: signal('ARS'),
    budgetSummary: () => calculateBudgetSummary(itemsSig(), 2026, 11),
    breakEvenCoveragePercent: () => {
      const s = calculateBudgetSummary(itemsSig(), 2026, 11);
      return s.total_fixed_expenses > 0
        ? Math.min(100, Math.round((s.total_income / s.total_fixed_expenses) * 100))
        : 100;
    },
    reloadBudget: vi.fn(),
    deleteBudgetItem: vi.fn().mockReturnValue(of(undefined)),
  };

  beforeEach(async () => {
    itemsSig.set([
      {
        id: '1',
        user_id: 'u1',
        year: 2026,
        month: 11,
        type: 'INCOME',
        concept: 'Sueldo',
        amount: 500000,
        currency: 'ARS',
        created_at: '',
      },
      {
        id: '2',
        user_id: 'u1',
        year: 2026,
        month: 11,
        type: 'EXPENSE',
        expense_category: 'FIXED',
        concept: 'Alquiler',
        amount: 300000,
        currency: 'ARS',
        created_at: '',
      },
    ]);

    await TestBed.configureTestingModule({
      imports: [BudgetPanelComponent],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: FinanceHelper, useValue: mockHelper },
        { provide: DialogHelper, useValue: { open: vi.fn() } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(BudgetPanelComponent);
    fixture.detectChanges();
  });

  it('displays green solvency indicator when projected income >= total expenses', () => {
    const el = fixture.nativeElement as HTMLElement;
    const hero = el.querySelector('.solvency-hero');
    expect(hero?.classList.contains('is-solvent')).toBe(true);
    expect(el.querySelector('.deficit-alert')).toBeNull();
    expect(el.textContent).toContain('SOLVENTE');
  });

  it('switches to red deficit indicator with monetary gap alert when expenses exceed income', () => {
    itemsSig.set([
      {
        id: '1',
        user_id: 'u1',
        year: 2026,
        month: 11,
        type: 'INCOME',
        concept: 'Ingreso',
        amount: 200000,
        currency: 'ARS',
        created_at: '',
      },
      {
        id: '2',
        user_id: 'u1',
        year: 2026,
        month: 11,
        type: 'EXPENSE',
        expense_category: 'FIXED',
        concept: 'Alquiler',
        amount: 350000,
        currency: 'ARS',
        created_at: '',
      },
    ]);
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    const hero = el.querySelector('.solvency-hero');
    expect(hero?.classList.contains('is-deficit')).toBe(true);
    const alert = el.querySelector('.deficit-alert');
    expect(alert).toBeTruthy();
    expect(alert?.textContent).toContain('150.000');
  });
});
