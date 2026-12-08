import { Component, inject, OnInit, Signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { MatTabsModule } from '@angular/material/tabs';
import { ActivatedRoute, NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { filter, map, startWith } from 'rxjs';
import { WardrobeHelper } from '../logic/wardrobe-helper';

@Component({
  selector: 'app-wardrobe-shell',
  imports: [MatTabsModule, RouterOutlet],
  template: `
    <nav class="top-navbar" aria-label="Navegación del Ropero Virtual">
      <mat-tab-group
        mat-stretch-tabs="true"
        [selectedIndex]="activeTabIndex()"
        (selectedTabChange)="onTabChange($event)"
      >
        <mat-tab label="Catálogo" />
        <mat-tab label="Vestidor" />
        <mat-tab label="Calendario" />
        <mat-tab label="Deseados" />
      </mat-tab-group>
    </nav>

    <section class="content-container">
      @if (helper.error(); as err) {
        <div class="error-banner" role="alert">
          <span class="material-symbols-outlined">error</span>
          <span>{{ err }}</span>
          <button type="button" class="retry-btn" (click)="helper.refreshAll()">Reintentar</button>
        </div>
      }
      <router-outlet />
    </section>

    @if (helper.toast(); as message) {
      <div class="wardrobe-toast" role="status" aria-live="polite">
        <span class="material-symbols-outlined">check_circle</span>
        <span>{{ message }}</span>
      </div>
    }
  `,
  styles: `
    :host {
      display: flex;
      flex-direction: column;
      width: 100%;
      height: 100%;
      overflow: hidden;
    }

    .top-navbar {
      flex-shrink: 0;
      z-index: 20;
      background-color: var(--md-sys-color-surface);
      border-bottom: 1px solid var(--md-sys-color-outline-variant);
      width: 100%;
      max-width: 100%;
      overflow: hidden;
    }

    .content-container {
      flex: 1;
      min-height: 0;
      width: 100%;
      overflow-y: auto;
      overflow-x: hidden;
      scrollbar-width: none;
      -ms-overflow-style: none;
      padding: 12px 12px 84px;
      box-sizing: border-box;

      &::-webkit-scrollbar {
        display: none;
        width: 0;
        height: 0;
      }
    }

    ::ng-deep .top-navbar .mat-mdc-tab-group {
      width: 100%;
      max-width: 100%;

      .mat-mdc-tab-header {
        width: 100%;
        max-width: 100%;
      }
      .mat-mdc-tab-body-wrapper {
        display: none;
      }

      .mdc-tab {
        height: 46px !important;
        min-width: 0 !important;
        padding: 0 4px !important;
        flex: 1 1 0 !important;
      }

      .mdc-tab__text-label {
        font-family: 'Roboto', sans-serif !important;
        font-size: 13px !important;
        color: var(--md-sys-color-on-surface-variant) !important;
        font-weight: 500;
      }

      .mdc-tab--active .mdc-tab__text-label {
        color: var(--md-sys-color-primary) !important;
      }

      .mdc-tab-indicator__content--underline {
        border-color: var(--md-sys-color-primary) !important;
        border-top-width: 3px !important;
        border-top-left-radius: 3px !important;
        border-top-right-radius: 3px !important;
      }
    }

    .error-banner {
      margin-bottom: 12px;
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 10px 12px;
      border-radius: 12px;
      background: var(--md-sys-color-error-container);
      color: var(--md-sys-color-on-error-container);
      font-size: 0.8rem;

      .retry-btn {
        margin-left: auto;
        border: 0;
        border-radius: 8px;
        padding: 5px 10px;
        font-size: 0.74rem;
        font-weight: 700;
        cursor: pointer;
        background: var(--md-sys-color-error);
        color: var(--md-sys-color-on-error);
      }
    }

    .wardrobe-toast {
      position: fixed;
      left: 50%;
      bottom: 84px;
      transform: translateX(-50%);
      z-index: 950;
      display: inline-flex;
      align-items: center;
      gap: 8px;
      padding: 9px 14px;
      border-radius: 999px;
      background: var(--md-sys-color-inverse-surface);
      color: var(--md-sys-color-inverse-on-surface);
      font-size: 0.8rem;
      font-weight: 600;
      box-shadow: 0 6px 20px rgba(0, 0, 0, 0.28);
      max-width: calc(100vw - 32px);

      .material-symbols-outlined {
        font-size: 17px;
        color: var(--md-sys-color-inverse-primary);
      }
    }
  `,
})
export class WardrobeShellComponent implements OnInit {
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  protected readonly helper = inject(WardrobeHelper);

  private readonly childRoutes = ['catalog', 'studio', 'calendar', 'wishlist'] as const;

  protected readonly activeTabIndex: Signal<number> = toSignal(
    this.router.events.pipe(
      filter((event): event is NavigationEnd => event instanceof NavigationEnd),
      map((event) => this.getTabIndex(event.urlAfterRedirects)),
      startWith(this.getTabIndex(this.router.url))
    ),
    { initialValue: 0 }
  );

  ngOnInit(): void {
    void this.helper.ensureLoaded();
  }

  private getTabIndex(url: string): number {
    if (url.includes('/wardrobe/studio')) return 1;
    if (url.includes('/wardrobe/calendar')) return 2;
    if (url.includes('/wardrobe/wishlist')) return 3;
    return 0;
  }

  protected onTabChange(event: { index: number }): void {
    const target = this.childRoutes[event.index] ?? 'catalog';
    void this.router.navigate([target], { relativeTo: this.route });
  }
}
