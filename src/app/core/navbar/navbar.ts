import { Component, DestroyRef, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router } from '@angular/router';
import { filter } from 'rxjs';

@Component({
  selector: 'app-navbar',
  imports: [],
  templateUrl: './navbar.html',
  styleUrl: './navbar.scss',
})
export class Navbar {
  private router = inject(Router);
  private destroyRef = inject(DestroyRef);

  protected currentTab = 'home';

  tabs = [
    { id: 'home', label: 'Inicio', icon: 'home' },
    { id: 'rituals', label: 'Calendario', icon: 'calendar_today' },
    { id: 'streaks', label: 'Rachas', icon: 'local_fire_department' },
    { id: 'finances', label: 'Finanzas', icon: 'wallet' },
    { id: 'menu', label: 'Menu', icon: 'menu' },
  ];

  constructor() {
    this.syncTabFromUrl(this.router.url);

    this.router.events
      .pipe(
        filter((event): event is NavigationEnd => event instanceof NavigationEnd),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe((event) => {
        this.syncTabFromUrl(event.urlAfterRedirects);
      });
  }

  selectTab(tabId: string) {
    this.currentTab = tabId;
    this.router.navigate([`/${tabId}`]);
  }

  private syncTabFromUrl(url: string): void {
    const cleanPath = url.split('?')[0].replace(/^\//, '');
    const segment = cleanPath.split('/')[0];
    if (this.tabs.some((tab) => tab.id === segment)) {
      this.currentTab = segment;
    } else if (segment === 'challenges' || segment === 'gym' || segment === 'wardrobe') {
      this.currentTab = 'menu';
    } else {
      this.currentTab = 'home';
    }
  }
}
