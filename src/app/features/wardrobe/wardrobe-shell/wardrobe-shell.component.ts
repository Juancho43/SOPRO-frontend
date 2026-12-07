import { Component, computed, inject, OnInit, Signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { filter, map, startWith } from 'rxjs';
import { WardrobeHelper } from '../logic/wardrobe-helper';

type WardrobeTab = 'catalog' | 'studio' | 'calendar';

@Component({
  selector: 'app-wardrobe-shell',
  imports: [RouterOutlet],
  template: `
    <header class="wardrobe-header">
      <div class="header-main">
        <div class="title-block">
          <h1>Ropero Virtual</h1>
          <p class="subtitle">
            {{ helper.garments().length }} prendas · {{ helper.outfits().length }} outfits ·
            {{ plannedCount() }} días planificados
            @if (helper.laundryGarmentsCount() > 0) {
              <span class="laundry-chip">
                <span class="material-symbols-outlined">local_laundry_service</span>
                {{ helper.laundryGarmentsCount() }} en lavado
              </span>
            }
          </p>
        </div>

        <button
          type="button"
          class="today-pill"
          [class.has-outfit]="!!helper.todaySchedule()"
          (click)="goToTab('calendar')"
        >
          <span class="material-symbols-outlined">event</span>
          @if (helper.todaySchedule(); as sched) {
            <span>Hoy: {{ sched.outfit?.name ?? 'Outfit asignado' }}</span>
          } @else {
            <span>Hoy: Sin planificar</span>
          }
        </button>
      </div>

      <nav class="segmented-tabs" aria-label="Secciones del Ropero Virtual">
        <button
          type="button"
          class="seg-tab"
          [class.active]="activeTab() === 'catalog'"
          (click)="goToTab('catalog')"
        >
          <span class="material-symbols-outlined">checkroom</span>
          <span>Catálogo</span>
        </button>
        <button
          type="button"
          class="seg-tab"
          [class.active]="activeTab() === 'studio'"
          (click)="goToTab('studio')"
        >
          <span class="material-symbols-outlined">style</span>
          <span>Vestidor</span>
        </button>
        <button
          type="button"
          class="seg-tab"
          [class.active]="activeTab() === 'calendar'"
          (click)="goToTab('calendar')"
        >
          <span class="material-symbols-outlined">calendar_month</span>
          <span>Calendario</span>
        </button>
      </nav>
    </header>

    <section class="wardrobe-content">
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
      background: var(--md-sys-color-surface);
      color: var(--md-sys-color-on-surface);
    }

    .wardrobe-header {
      flex-shrink: 0;
      padding: 12px 16px 10px;
      display: flex;
      flex-direction: column;
      gap: 12px;
      background: var(--md-sys-color-surface);
      border-bottom: 1px solid var(--md-sys-color-outline-variant);
      max-width: 1240px;
      width: 100%;
      margin: 0 auto;
      box-sizing: border-box;
    }

    .header-main {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: 12px;
      flex-wrap: wrap;
    }

    .title-block {
      h1 {
        margin: 0;
        font-size: 1.35rem;
        font-weight: 800;
        letter-spacing: -0.02em;
      }
      .subtitle {
        margin: 4px 0 0;
        font-size: 0.78rem;
        color: var(--md-sys-color-on-surface-variant);
        display: flex;
        align-items: center;
        flex-wrap: wrap;
        gap: 6px;
      }
    }

    .laundry-chip {
      display: inline-flex;
      align-items: center;
      gap: 3px;
      padding: 2px 8px;
      border-radius: 999px;
      font-size: 0.7rem;
      font-weight: 700;
      background: var(--md-sys-color-tertiary-container);
      color: var(--md-sys-color-on-tertiary-container);

      .material-symbols-outlined {
        font-size: 13px;
      }
    }

    .today-pill {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      border: 1px solid var(--md-sys-color-outline-variant);
      background: var(--md-sys-color-surface-container-high);
      color: var(--md-sys-color-on-surface);
      padding: 7px 12px;
      border-radius: 12px;
      font-size: 0.78rem;
      font-weight: 600;
      cursor: pointer;
      transition: background 0.15s ease, border-color 0.15s ease;

      .material-symbols-outlined {
        font-size: 17px;
      }

      &.has-outfit {
        background: var(--md-sys-color-secondary-container);
        color: var(--md-sys-color-on-secondary-container);
        border-color: transparent;
      }

      &:hover {
        filter: brightness(1.06);
      }
    }

    .segmented-tabs {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 4px;
      padding: 4px;
      border-radius: 14px;
      background: var(--md-sys-color-surface-container);
      border: 1px solid var(--md-sys-color-outline-variant);
    }

    .seg-tab {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 6px;
      height: 38px;
      border: 0;
      border-radius: 10px;
      background: transparent;
      color: var(--md-sys-color-on-surface-variant);
      font-size: 0.82rem;
      font-weight: 600;
      cursor: pointer;
      transition: all 0.18s ease;

      .material-symbols-outlined {
        font-size: 18px;
      }

      &.active {
        background: var(--md-sys-color-surface-container-highest);
        color: var(--md-sys-color-primary);
        box-shadow: 0 1px 4px rgba(0, 0, 0, 0.16);
      }
    }

    .wardrobe-content {
      flex: 1;
      min-height: 0;
      width: 100%;
      overflow-y: auto;
      overflow-x: hidden;
      padding: 14px 16px 88px;
      box-sizing: border-box;
      scrollbar-width: thin;
    }

    .error-banner {
      max-width: 1208px;
      margin: 0 auto 12px;
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 10px 14px;
      border-radius: 12px;
      background: var(--md-sys-color-error-container);
      color: var(--md-sys-color-on-error-container);
      font-size: 0.82rem;

      .retry-btn {
        margin-left: auto;
        border: 0;
        border-radius: 8px;
        padding: 5px 10px;
        font-size: 0.76rem;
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
      padding: 10px 16px;
      border-radius: 999px;
      background: var(--md-sys-color-inverse-surface);
      color: var(--md-sys-color-inverse-on-surface);
      font-size: 0.82rem;
      font-weight: 600;
      box-shadow: 0 6px 20px rgba(0, 0, 0, 0.28);

      .material-symbols-outlined {
        font-size: 18px;
        color: var(--md-sys-color-inverse-primary);
      }
    }
  `,
})
export class WardrobeShellComponent implements OnInit {
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  protected readonly helper = inject(WardrobeHelper);

  protected readonly plannedCount = computed(
    () => this.helper.summary()?.planned_days_count ?? this.helper.weekSchedules().length
  );

  protected readonly activeTab: Signal<WardrobeTab> = toSignal(
    this.router.events.pipe(
      filter((event): event is NavigationEnd => event instanceof NavigationEnd),
      map((event) => this.resolveTab(event.urlAfterRedirects)),
      startWith(this.resolveTab(this.router.url))
    ),
    { initialValue: 'catalog' }
  );

  ngOnInit(): void {
    void this.helper.ensureLoaded();
  }

  private resolveTab(url: string): WardrobeTab {
    if (url.includes('/wardrobe/studio')) return 'studio';
    if (url.includes('/wardrobe/calendar')) return 'calendar';
    return 'catalog';
  }

  protected goToTab(tab: WardrobeTab): void {
    void this.router.navigate([tab], { relativeTo: this.route });
  }
}
