import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { beforeEach, describe, expect, it } from 'vitest';
import { View } from './view';

describe('Rituals Calendar Tabs View', () => {
  let component: View;
  let fixture: ComponentFixture<View>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [View],
      providers: [provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(View);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should render Ritual, Hoy, Mes and Árbol tabs like Rachas', () => {
    expect(component).toBeTruthy();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('mat-tab-group')).toBeTruthy();
    expect(el.textContent).toContain('Ritual');
    expect(el.textContent).toContain('Hoy');
    expect(el.textContent).toContain('Mes');
    expect(el.textContent).toContain('Árbol');
  });
});
