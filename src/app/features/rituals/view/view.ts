import { Component, inject, Signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { MatTabsModule } from '@angular/material/tabs';
import { ActivatedRoute, NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { filter, map, startWith } from 'rxjs';

@Component({
  selector: 'app-view',
  imports: [MatTabsModule, RouterOutlet],
  templateUrl: './view.html',
  styleUrl: './view.scss',
})
export class View {
  private router = inject(Router);
  private route = inject(ActivatedRoute);

  private readonly childRoutes = ['ritual', 'daily', 'goals', 'hierarchy'] as const;

  protected readonly activeTabIndex: Signal<number> = toSignal(
    this.router.events.pipe(
      filter((event): event is NavigationEnd => event instanceof NavigationEnd),
      map((event) => this.getTabIndex(event.urlAfterRedirects)),
      startWith(this.getTabIndex(this.router.url))
    ),
    { initialValue: 0 }
  );

  private getTabIndex(url: string): number {
    if (url.includes('/rituals/daily')) return 1;
    if (url.includes('/rituals/goals')) return 2;
    if (url.includes('/rituals/hierarchy')) return 3;
    return 0;
  }

  protected onTabChange(event: { index: number }): void {
    const target = this.childRoutes[event.index] ?? 'ritual';
    this.router.navigate([target], { relativeTo: this.route });
  }
}
