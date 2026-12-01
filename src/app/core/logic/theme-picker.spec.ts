import { TestBed } from '@angular/core/testing';
import { ThemePicker } from './theme-picker';

describe('ThemePicker', () => {
  beforeEach(() => {
    localStorage.removeItem('sopro_theme');
    document.documentElement.removeAttribute('data-theme');
    TestBed.configureTestingModule({});
  });

  it('toggles theme and persists preference in localStorage', () => {
    const picker = TestBed.inject(ThemePicker);
    const initial = picker.isDark();

    picker.toggleTheme();
    expect(picker.isDark()).toBe(!initial);
    expect(localStorage.getItem('sopro_theme')).toBe(!initial ? 'dark' : 'light');

    picker.toggleTheme();
    expect(picker.isDark()).toBe(initial);
    expect(localStorage.getItem('sopro_theme')).toBe(initial ? 'dark' : 'light');
  });
});
