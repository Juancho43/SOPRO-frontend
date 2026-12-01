import { DOCUMENT, Injectable, Renderer2, RendererFactory2, inject, signal } from '@angular/core';

const THEME_STORAGE_KEY = 'sopro_theme';

@Injectable({
  providedIn: 'root',
})
export class ThemePicker {
  private document = inject(DOCUMENT);
  private rendererFactory = inject(RendererFactory2);
  private renderer: Renderer2;

  public readonly isDark = signal<boolean>(false);

  constructor() {
    this.renderer = this.rendererFactory.createRenderer(null, null);

    const saved = this.readSavedTheme();
    const initialDark =
      saved !== null
        ? saved === 'dark'
        : typeof window !== 'undefined' &&
          typeof window.matchMedia === 'function' &&
          window.matchMedia('(prefers-color-scheme: dark)').matches;

    this.isDark.set(initialDark);
    this.applyTheme(initialDark ? 'dark' : 'light');
  }

  toggleTheme(): void {
    const nextDark = !this.isDark();
    this.isDark.set(nextDark);
    const theme = nextDark ? 'dark' : 'light';
    this.applyTheme(theme);
    this.saveTheme(theme);
  }

  private applyTheme(theme: 'dark' | 'light'): void {
    if (theme === 'dark') {
      this.renderer.setAttribute(this.document.documentElement, 'data-theme', 'dark');
    } else {
      this.renderer.removeAttribute(this.document.documentElement, 'data-theme');
    }
  }

  private readSavedTheme(): 'dark' | 'light' | null {
    try {
      if (typeof localStorage === 'undefined') return null;
      const val = localStorage.getItem(THEME_STORAGE_KEY);
      return val === 'dark' || val === 'light' ? val : null;
    } catch {
      return null;
    }
  }

  private saveTheme(theme: 'dark' | 'light'): void {
    try {
      if (typeof localStorage === 'undefined') return;
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Ignore storage errors
    }
  }
}
