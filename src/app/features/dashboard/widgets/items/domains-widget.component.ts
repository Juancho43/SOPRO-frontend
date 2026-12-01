import { Component, computed, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { DomainEffortPoint } from '../../../streak/logic/Domain';
import { DomainHTTP } from '../../../streak/logic/domain-http';

@Component({
  selector: 'app-domains-widget',
  imports: [RouterLink],
  template: `
    <div class="w-card">
      <div class="w-head">
        <div class="w-title-wrap">
          <span class="material-symbols-outlined w-icon">radar</span>
          <div>
            <h3>Dominios de Excelencia</h3>
            <span class="w-sub">HU 2.3 · Balance de esfuerzo</span>
          </div>
        </div>
        <a routerLink="/streaks/domains" class="w-link">Radar</a>
      </div>

      @if (points().length > 0) {
        <div class="bars">
          @for (d of preview(); track d.domainId) {
            <div class="bar-item">
              <div class="bar-top">
                <span class="dom-name">
                  <span class="dot" [style.background]="d.color || 'var(--md-sys-color-primary)'"></span>
                  {{ d.domainName }}
                </span>
                <span class="dom-score">{{ d.effortScore }}%</span>
              </div>
              <div class="track">
                <div
                  class="fill"
                  [style.width.%]="clamp(d.effortScore)"
                  [style.background]="d.color || 'var(--md-sys-color-primary)'"
                ></div>
              </div>
            </div>
          }
        </div>
      } @else {
        <p class="w-empty">Aún no tenés dominios con actividad registrada.</p>
      }
    </div>
  `,
  styles: `
    .w-card { display: flex; flex-direction: column; gap: 12px; color: var(--md-sys-color-on-surface); }
    .w-head { display: flex; align-items: center; justify-content: space-between; }
    .w-title-wrap {
      display: flex; align-items: center; gap: 10px;
      h3 { margin: 0; font-size: 0.96rem; font-weight: 700; }
    }
    .w-icon { color: var(--md-sys-color-primary); font-size: 22px; }
    .w-sub { font-size: 0.74rem; color: var(--md-sys-color-on-surface-variant); }
    .w-link { font-size: 0.76rem; font-weight: 600; color: var(--md-sys-color-primary); text-decoration: none; }
    .bars { display: flex; flex-direction: column; gap: 8px; }
    .bar-item { display: flex; flex-direction: column; gap: 4px; }
    .bar-top { display: flex; justify-content: space-between; font-size: 0.8rem; }
    .dom-name { display: inline-flex; align-items: center; gap: 6px; font-weight: 600; }
    .dot { width: 8px; height: 8px; border-radius: 50%; }
    .dom-score { font-weight: 700; color: var(--md-sys-color-on-surface-variant); }
    .track { height: 6px; border-radius: 999px; background: var(--md-sys-color-surface-container-highest); overflow: hidden; }
    .fill { height: 100%; border-radius: 999px; }
    .w-empty { margin: 0; font-size: 0.82rem; color: var(--md-sys-color-on-surface-variant); }
  `,
})
export class DomainsWidgetComponent implements OnInit {
  private readonly domainHttp = inject(DomainHTTP);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly points = signal<DomainEffortPoint[]>([]);
  protected readonly preview = computed(() =>
    [...this.points()].sort((a, b) => b.effortScore - a.effortScore).slice(0, 4)
  );

  ngOnInit(): void {
    this.domainHttp
      .getRadarMetrics()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (list) => this.points.set(list ?? []),
        error: () => this.points.set([]),
      });
  }

  protected clamp(val: number): number {
    return Math.min(100, Math.max(0, Math.round(val)));
  }
}
