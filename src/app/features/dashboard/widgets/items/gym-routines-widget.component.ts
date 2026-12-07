import { DatePipe } from '@angular/common';
import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { calculateRoutineCycleProgress } from '../../../gym/logic/gym-engine';
import { GymHelper } from '../../../gym/logic/gym-helper';

@Component({
  selector: 'app-gym-routines-widget',
  imports: [RouterLink, DatePipe],
  template: `
    <div class="w-card">
      <div class="w-head">
        <div class="w-title-wrap">
          <span class="material-symbols-outlined w-icon">calendar_month</span>
          <div>
            <h3>Rutina Activa (2 Meses)</h3>
            <span class="w-sub">HU 5.2 · Plan de Entrenamiento</span>
          </div>
        </div>
        @if (activeRoutine(); as rt) {
          <span class="pill">{{ rt.days.length }} días</span>
        }
      </div>

      @if (activeRoutine(); as rt) {
        <div class="rt-box">
          <strong>{{ rt.name }}</strong>
          <div class="cycle-row">
            <span>{{ rt.startDate | date: 'dd/MM' }} → {{ rt.endDate | date: 'dd/MM/yy' }}</span>
            <strong>{{ cycle().isExpired ? 'Cumplido' : cycle().daysRemaining + 'd restantes' }}</strong>
          </div>
          <div class="bar"><div class="fill" [style.width.%]="cycle().progressPercent"></div></div>
        </div>
      } @else {
        <p class="empty-copy">Todavía no creaste tu rutina de 2 meses.</p>
      }

      <div class="flow-row">
        <span>{{ activeRoutine() ? activeRoutine()!.totalExercises + ' ejercicios configurados' : 'Sin rutina activa' }}</span>
        <a routerLink="/gym/routines" class="w-link">Abrir</a>
      </div>
    </div>
  `,
  styles: `
    .w-card { display: flex; flex-direction: column; gap: 10px; color: var(--md-sys-color-on-surface); }
    .w-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
    .w-title-wrap { display: flex; align-items: center; gap: 10px; h3 { margin: 0; font-size: 0.96rem; font-weight: 700; } }
    .w-icon { color: var(--md-sys-color-primary); font-size: 22px; }
    .w-sub { font-size: 0.74rem; color: var(--md-sys-color-on-surface-variant); }
    .pill { font-size: 0.72rem; font-weight: 800; padding: 3px 10px; border-radius: 999px; background: var(--md-sys-color-secondary-container); color: var(--md-sys-color-on-secondary-container); }
    .rt-box { background: var(--md-sys-color-surface-container); border: 1px solid var(--md-sys-color-outline-variant); border-radius: 12px; padding: 10px; display: flex; flex-direction: column; gap: 6px; strong { font-size: 0.88rem; } }
    .cycle-row { display: flex; justify-content: space-between; font-size: 0.72rem; color: var(--md-sys-color-on-surface-variant); strong { color: var(--md-sys-color-primary); font-size: 0.72rem; } }
    .bar { height: 6px; border-radius: 999px; background: var(--md-sys-color-surface-container-highest); overflow: hidden; }
    .fill { height: 100%; border-radius: 999px; background: var(--md-sys-color-primary); }
    .empty-copy { margin: 0; font-size: 0.78rem; color: var(--md-sys-color-on-surface-variant); background: var(--md-sys-color-surface-container); padding: 10px; border-radius: 10px; }
    .flow-row { display: flex; align-items: center; justify-content: space-between; font-size: 0.74rem; color: var(--md-sys-color-on-surface-variant); }
    .w-link { font-weight: 700; color: var(--md-sys-color-primary); text-decoration: none; }
  `,
})
export class GymRoutinesWidgetComponent {
  private readonly gymHelper = inject(GymHelper);
  protected readonly activeRoutine = this.gymHelper.activeRoutine;
  protected readonly cycle = computed(() => {
    const rt = this.activeRoutine();
    return rt
      ? calculateRoutineCycleProgress(rt.startDate, rt.endDate)
      : { daysRemaining: 0, progressPercent: 0, isExpired: false };
  });
}
