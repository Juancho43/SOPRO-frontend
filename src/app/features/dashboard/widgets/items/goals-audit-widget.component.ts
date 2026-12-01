import { Component, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { DailyGoalsHttp } from '../../../finance/logic/daily-goals-http';
import { GoalsAuditResponse } from '../../../finance/logic/tactical-goals.model';

@Component({
  selector: 'app-goals-audit-widget',
  imports: [RouterLink],
  template: `
    <div class="w-card">
      <div class="w-head">
        <div class="w-title-wrap">
          <span class="material-symbols-outlined w-icon">insights</span>
          <div>
            <h3>Auditoría de Metas</h3>
            <span class="w-sub">Últimos 30 días</span>
          </div>
        </div>
        <a routerLink="/streaks/goals-audit" class="w-link">Abrir</a>
      </div>

      @if (audit(); as data) {
        <div class="kpi-row">
          <div class="kpi-box">
            <span class="kpi-label">Cumplidas</span>
            <strong>{{ data.summary.completedGoals }} / {{ data.summary.totalGoals }}</strong>
          </div>
          <div class="kpi-box">
            <span class="kpi-label">Efectividad</span>
            <strong class="accent">{{ data.summary.completionRatePercentage }}%</strong>
          </div>
        </div>
      } @else {
        <p class="w-empty">Cargando resumen de efectividad...</p>
      }
    </div>
  `,
  styles: `
    .w-card {
      display: flex;
      flex-direction: column;
      gap: 12px;
      color: var(--md-sys-color-on-surface);
    }
    .w-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
    }
    .w-title-wrap {
      display: flex;
      align-items: center;
      gap: 10px;
      h3 {
        margin: 0;
        font-size: 0.96rem;
        font-weight: 700;
      }
    }
    .w-icon {
      color: var(--md-sys-color-primary);
      font-size: 22px;
    }
    .w-sub {
      font-size: 0.74rem;
      color: var(--md-sys-color-on-surface-variant);
    }
    .w-link {
      font-size: 0.76rem;
      font-weight: 600;
      color: var(--md-sys-color-primary);
      text-decoration: none;
    }
    .kpi-row {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 8px;
    }
    .kpi-box {
      background: var(--md-sys-color-surface-container);
      border: 1px solid var(--md-sys-color-outline-variant);
      border-radius: 12px;
      padding: 10px;
      display: flex;
      flex-direction: column;
      gap: 2px;
      strong {
        font-size: 1.1rem;
        font-weight: 800;
      }
      .accent {
        color: var(--md-sys-color-primary);
      }
    }
    .kpi-label {
      font-size: 0.72rem;
      color: var(--md-sys-color-on-surface-variant);
    }
    .w-empty {
      margin: 0;
      font-size: 0.82rem;
      color: var(--md-sys-color-on-surface-variant);
    }
  `,
})
export class GoalsAuditWidgetComponent implements OnInit {
  private readonly dailyGoalsHttp = inject(DailyGoalsHttp);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly audit = signal<GoalsAuditResponse | null>(null);

  ngOnInit(): void {
    const now = new Date();
    const fromDate = new Date(now.getTime() - 30 * 86400000);
    const fmt = (d: Date) => {
      const offset = d.getTimezoneOffset() * 60000;
      return new Date(d.getTime() - offset).toISOString().split('T')[0];
    };

    this.dailyGoalsHttp
      .getGoalsByClassification({
        status: 'ALL',
        from: fmt(fromDate),
        to: fmt(now),
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => this.audit.set(res),
        error: () => this.audit.set(null),
      });
  }
}
