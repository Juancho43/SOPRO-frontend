import { DecimalPipe } from '@angular/common';
import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { GymHelper } from '../../../gym/logic/gym-helper';

@Component({
  selector: 'app-gym-progress-widget',
  imports: [RouterLink, DecimalPipe],
  template: `
    <div class="w-card">
      <div class="w-head">
        <div class="w-title-wrap">
          <span class="material-symbols-outlined w-icon">monitoring</span>
          <div>
            <h3>Progreso Muscular</h3>
            <span class="w-sub">HU 5.4 · Niveles y Actividad 7d</span>
          </div>
        </div>
        @if (status(); as st) {
          <span class="lvl-pill">Nv. {{ st.totalBodyLevel }}</span>
        }
      </div>

      @if (status(); as st) {
        <div class="bar"><div class="fill" [style.width.%]="st.bodyPercentageProgress"></div></div>
        <div class="kpi-grid">
          <div class="kpi">
            <span class="kpi-label">XP Total</span>
            <strong>{{ st.totalBodyXp | number: '1.0-0' }}</strong>
          </div>
          <div class="kpi">
            <span class="kpi-label">Activos (7d)</span>
            <strong class="glow">{{ st.glowingMusclesCount }} / 11</strong>
          </div>
        </div>
      }

      <div class="flow-row">
        <span>{{ status()?.completedSessionsCount ?? 0 }} entrenamientos completados</span>
        <a routerLink="/gym/progress" class="w-link">Ver mapa</a>
      </div>
    </div>
  `,
  styles: `
    .w-card { display: flex; flex-direction: column; gap: 10px; color: var(--md-sys-color-on-surface); }
    .w-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
    .w-title-wrap { display: flex; align-items: center; gap: 10px; h3 { margin: 0; font-size: 0.96rem; font-weight: 700; } }
    .w-icon { color: var(--md-sys-color-primary); font-size: 22px; }
    .w-sub { font-size: 0.74rem; color: var(--md-sys-color-on-surface-variant); }
    .lvl-pill { font-size: 0.72rem; font-weight: 800; padding: 3px 10px; border-radius: 999px; background: var(--md-sys-color-primary-container); color: var(--md-sys-color-on-primary-container); }
    .bar { height: 7px; border-radius: 999px; background: var(--md-sys-color-surface-container-highest); overflow: hidden; }
    .fill { height: 100%; border-radius: 999px; background: #22c55e; transition: width 0.4s ease; }
    .kpi-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
    .kpi { background: var(--md-sys-color-surface-container); border: 1px solid var(--md-sys-color-outline-variant); border-radius: 12px; padding: 10px; display: flex; flex-direction: column; gap: 2px; strong { font-size: 1rem; font-weight: 800; &.glow { color: #22c55e; } } }
    .kpi-label { font-size: 0.72rem; color: var(--md-sys-color-on-surface-variant); }
    .flow-row { display: flex; align-items: center; justify-content: space-between; font-size: 0.74rem; color: var(--md-sys-color-on-surface-variant); }
    .w-link { font-weight: 700; color: var(--md-sys-color-primary); text-decoration: none; }
  `,
})
export class GymProgressWidgetComponent {
  private readonly gymHelper = inject(GymHelper);
  protected readonly status = this.gymHelper.bodyProgress;
}
