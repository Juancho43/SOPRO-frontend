import { Component, computed, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router } from '@angular/router';
import { filter } from 'rxjs';
import { SystemInfoService } from '../logic/system-info.service';
import { ThemePicker } from '../logic/theme-picker';

@Component({
  selector: 'app-topbar',
  imports: [],
  templateUrl: './topbar.html',
  styleUrl: './topbar.scss',
})
export class Topbar {
  private router = inject(Router);
  private destroyRef = inject(DestroyRef);
  protected themePicker = inject(ThemePicker);
  protected systemInfo = inject(SystemInfoService);

  public currentTitle = signal<string>('Inicio');
  public isMenuOpen = signal<boolean>(false);

  protected readonly formattedDbSize = computed(() => {
    const bytes = this.systemInfo.info()?.db_size_bytes ?? 0;
    if (bytes <= 0) return '0 KB';
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  });

  protected readonly formattedLastBackup = computed(() => {
    const raw = this.systemInfo.info()?.last_backup_at;
    if (!raw) return 'Sin respaldos aún';
    const d = new Date(raw);
    if (Number.isNaN(d.getTime())) return raw;
    return d.toLocaleString('es-AR', {
      day: '2-digit',
      month: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
  });

  private routeMap: Record<string, string> = {
    '/home': 'Inicio',
    '/streaks': 'Rachas',
    '/challenges': 'Retos',
    '/finances': 'Finanzas',
    '/gym': 'Entrenamiento',
    '/wardrobe': 'Ropero Virtual',
    '/rituals': 'Roadmap',
    '/menu': 'Menu',
  };

  constructor() {
    this.updateTitle(this.router.url);

    this.router.events
      .pipe(
        filter((event): event is NavigationEnd => event instanceof NavigationEnd),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe((event) => {
        this.updateTitle(event.urlAfterRedirects);
        this.isMenuOpen.set(false);
      });
  }

  protected toggleMenu(): void {
    const next = !this.isMenuOpen();
    this.isMenuOpen.set(next);
    if (next) {
      void this.systemInfo.loadInfo();
    }
  }

  protected closeMenu(): void {
    this.isMenuOpen.set(false);
  }

  protected toggleTheme(): void {
    this.themePicker.toggleTheme();
  }

  protected createBackupNow(): void {
    if (this.systemInfo.isBackingUp()) return;
    this.systemInfo
      .triggerBackup()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({ error: () => undefined });
  }

  private updateTitle(url: string) {
    const basePath = url.split('?')[0];
    const matchedKey = Object.keys(this.routeMap).find(
      (key) => basePath === key || basePath.startsWith(`${key}/`)
    );
    const newTitle = matchedKey ? this.routeMap[matchedKey] : 'SOPRO';
    this.currentTitle.set(newTitle);
  }
}
