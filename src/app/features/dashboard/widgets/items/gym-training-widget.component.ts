import { DatePipe, DecimalPipe } from '@angular/common';
import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { GymHelper } from '../../../gym/logic/gym-helper';

@Component({
  selector: 'app-gym-training-widget',
  imports: [RouterLink, DatePipe, DecimalPipe],
  template: `
    <div class="w-card">
      <div class="w-head">
        <div class="w-title-wrap">
          <span class="material-symbols-outlined w-icon">exercise</span>
          <div>
            <h3>Entrenamiento y Racha</h3>
            <span class="w-sub">HU 5.3 · Auto-marca racha Gym</span>
          </div>
        </div>
        <span class="pill" [class.live]="!!inProgress()">
          {{ inProgress() ? 'En curso' : 'Listo' }}
        </span>
      </div>

      @if (inProgress(); as active) {
        <div class="box">
          <strong>{{ active.dayName }}</strong>
          <span>{{ active.totalVolumeKg | number: '1.0-0' }} kg acumulados · {{ active.exercises.length }} ejercicios</span>
        </div>
      } @else if (lastCompleted(); as last) {
        <div class="box">
          <strong>Último: {{ last.dayName }}</strong>
          <span>{{ last.date | date: 'dd/MM/yyyy' }} · {{ last.totalVolumeKg | number: '1.0-0' }} kg · +{{ last.totalXpGained }} XP</span>
        </div>
      } @else {
        <p class="empty-copy">Iniciá un día de tu rutina para sumar XP y marcar tu racha de Gym.</p>
      }

      <div class="flow-row">
        <a routerLink="/gym/history" class="w-sub-link">Ver historial</a>
        <a routerLink="/gym/train" class="w-link">{{ inProgress() ? 'Continuar' : 'Entrenar' }}</a>
      </div>
    </div>
  `,
  styles: `
    .w-card { display: flex; flex-direction: column; gap: 10px; color: var(--md-sys-color-on-surface); }
    .w-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
    .w-title-wrap { display: flex; align-items: center; gap: 10px; h3 { margin: 0; font-size: 0.96rem; font-weight: 700; } }
    .w-icon { color: var(--md-sys-color-primary); font-size: 22px; }
    .w-sub { font-size: 0.74rem; color: var(--md-sys-color-on-surface-variant); }
    .pill { font-size: 0.72rem; font-weight: 800; padding: 3px 10px; border-radius: 999px; background: var(--md-sys-color-secondary-container); color: var(--md-sys-color-on-secondary-container); &.live { background: rgba(34, 197, 94, 0.16); color: #22c55e; } }
    .box { background: var(--md-sys-color-surface-container); border: 1px solid var(--md-sys-color-outline-variant); border-radius: 12px; padding: 10px; display: flex; flex-direction: column; gap: 3px; strong { font-size: 0.86rem; } span { font-size: 0.72rem; color: var(--md-sys-color-on-surface-variant); } }
    .empty-copy { margin: 0; font-size: 0.78rem; color: var(--md-sys-color-on-surface-variant); background: var(--md-sys-color-surface-container); padding: 10px; border-radius: 10px; }
    .flow-row { display: flex; align-items: center; justify-content: space-between; font-size: 0.74rem; }
    .w-sub-link { color: var(--md-sys-color-on-surface-variant); text-decoration: none; font-weight: 600; }
    .w-link { font-weight: 700; color: var(--md-sys-color-primary); text-decoration: none; }
  `,
})
export class GymTrainingWidgetComponent {
  private readonly gymHelper = inject(GymHelper);
  protected readonly inProgress = this.gymHelper.inProgressSession;
  protected readonly lastCompleted = computed(() => this.gymHelper.completedSessions()[0] ?? null);
}
