import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { FinanceHelper } from '../logic/finance-helper';
import { View } from './view';

describe('Finance View Shell', () => {
  let component: View;
  let fixture: ComponentFixture<View>;

  const mockHelper = {
    periodLabel: signal('Noviembre 2026'),
    isCurrentMonth: signal(true),
    isUsingLocalFallback: signal(false),
    previousMonth: vi.fn(),
    nextMonth: vi.fn(),
    goToCurrentMonth: vi.fn(),
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [View],
      providers: [
        provideRouter([]),
        { provide: FinanceHelper, useValue: mockHelper },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(View);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create with period selector and tabs', () => {
    expect(component).toBeTruthy();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('app-month-selector')).toBeTruthy();
    expect(el.querySelector('mat-tab-group')).toBeTruthy();
  });
});
