import { Component, inject, Signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { MatTabsModule } from '@angular/material/tabs';
import { ActivatedRoute, NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { filter, map, startWith } from 'rxjs';
import { GymHelper } from '../logic/gym-helper';

@Component({
  selector: 'app-gym-shell',
  imports: [MatTabsModule, RouterOutlet],
  template: `
    <nav class="top-navbar" aria-label="Navegación de Entrenamiento">
      <mat-tab-group
        mat-stretch-tabs="true"
        [selectedIndex]="activeTabIndex()"
        (selectedTabChange)="onTabChange($event)"
      >
        <mat-tab label="Progreso" />
        <mat-tab label="Entrenar" />
        <mat-tab label="Historial" />
        <mat-tab label="Rutinas" />
        <mat-tab label="Biometría" />
      </mat-tab-group>
    </nav>

    <section class="content-container">
      <router-outlet />
    </section>

    @if (gymHelper.pendingLevelUps().length > 0) {
      <div class="levelup-backdrop" (click)="gymHelper.dismissLevelUps()">
        <div class="levelup-modal" (click)="$event.stopPropagation()">
          <span class="material-symbols-outlined trophy-icon">trending_up</span>
          <h3>¡Subida de Nivel!</h3>
          <div class="levelup-list">
            @for (ev of gymHelper.pendingLevelUps(); track ev.muscleGroup) {
              <div class="levelup-item">
                <strong>{{ ev.title }}</strong>
              </div>
            }
          </div>
          <div class="levelup-actions">
            <button type="button" class="btn-secondary" (click)="gymHelper.dismissLevelUps()">Cerrar</button>
            <button type="button" class="btn-primary" (click)="goToProgress()">Ver progreso</button>
          </div>
        </div>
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
      padding-bottom: 24px;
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

      .mat-mdc-tab-header { width: 100%; max-width: 100%; }
      .mat-mdc-tab-body-wrapper { display: none; }

      .mdc-tab {
        height: 46px !important;
        min-width: 0 !important;
        padding: 0 4px !important;
        flex: 1 1 0 !important;
      }

      .mdc-tab__text-label {
        font-family: 'Roboto', sans-serif !important;
        font-size: 12px !important;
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

    .levelup-backdrop {
      position: fixed; inset: 0; z-index: 1000;
      background: rgba(0, 0, 0, 0.6);
      display: flex; align-items: center; justify-content: center; padding: 20px;
    }
    .levelup-modal {
      width: 100%; max-width: 340px; border-radius: 24px; padding: 22px;
      background: var(--md-sys-color-surface-container-low);
      border: 1.5px solid #22c55e; color: var(--md-sys-color-on-surface);
      display: flex; flex-direction: column; align-items: center; gap: 14px; text-align: center;
      h3 { margin: 0; font-size: 1.1rem; font-weight: 800; }
    }
    .trophy-icon { font-size: 38px; color: #22c55e; }
    .levelup-list { width: 100%; display: flex; flex-direction: column; gap: 8px; }
    .levelup-item {
      padding: 10px 12px; border-radius: 12px; background: rgba(34, 197, 94, 0.14);
      color: #22c55e; font-size: 0.86rem;
    }
    .levelup-actions { width: 100%; display: grid; grid-template-columns: 1fr 1.2fr; gap: 10px; }
    .btn-primary, .btn-secondary {
      border: 0; border-radius: 12px; padding: 10px 12px; font-size: 0.82rem; font-weight: 700; cursor: pointer;
    }
    .btn-primary { background: var(--md-sys-color-primary); color: var(--md-sys-color-on-primary); }
    .btn-secondary { background: var(--md-sys-color-surface-container-high); color: var(--md-sys-color-on-surface); }
  `,
})
export class GymShellComponent {
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  protected readonly gymHelper = inject(GymHelper);

  private readonly childRoutes = ['progress', 'train', 'history', 'routines', 'biometrics'] as const;

  protected readonly activeTabIndex: Signal<number> = toSignal(
    this.router.events.pipe(
      filter((event): event is NavigationEnd => event instanceof NavigationEnd),
      map((event) => this.getTabIndex(event.urlAfterRedirects)),
      startWith(this.getTabIndex(this.router.url))
    ),
    { initialValue: 0 }
  );

  private getTabIndex(url: string): number {
    if (url.includes('/gym/train')) return 1;
    if (url.includes('/gym/history')) return 2;
    if (url.includes('/gym/routines')) return 3;
    if (url.includes('/gym/biometrics')) return 4;
    return 0;
  }

  protected onTabChange(event: { index: number }): void {
    const target = this.childRoutes[event.index] ?? 'progress';
    this.router.navigate([target], { relativeTo: this.route });
  }

  protected goToProgress(): void {
    this.gymHelper.dismissLevelUps();
    this.router.navigate(['progress'], { relativeTo: this.route });
  }
}
