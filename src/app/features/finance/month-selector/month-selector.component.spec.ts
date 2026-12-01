import { ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { MonthSelectorComponent } from './month-selector.component';

describe('MonthSelectorComponent', () => {
  let fixture: ComponentFixture<MonthSelectorComponent>;
  let component: MonthSelectorComponent;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MonthSelectorComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(MonthSelectorComponent);
    component = fixture.componentInstance;
  });

  it('shows "Mes actual" label only when viewing the current month', () => {
    fixture.componentRef.setInput('label', 'Noviembre 2026');
    fixture.componentRef.setInput('isCurrentMonth', true);
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('.current-tag')?.textContent?.trim()).toBe('Mes actual');
    expect(el.querySelector('.back-today-btn')).toBeNull();
  });

  it('shows "Volver a hoy" action button (never "Mes actual" badge) when viewing another month', () => {
    const resetSpy = vi.fn();
    component.resetToday.subscribe(resetSpy);

    fixture.componentRef.setInput('label', 'Febrero 2027');
    fixture.componentRef.setInput('isCurrentMonth', false);
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('.current-tag')).toBeNull();
    const backBtn = el.querySelector('.back-today-btn') as HTMLButtonElement | null;
    expect(backBtn).toBeTruthy();
    expect(backBtn?.textContent).toContain('Volver a hoy');

    backBtn?.click();
    expect(resetSpy).toHaveBeenCalledTimes(1);
  });
});
