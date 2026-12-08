import { DecimalPipe } from '@angular/common';
import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { GymHelper } from '../../../gym/logic/gym-helper';

@Component({
  selector: 'app-gym-biometrics-widget',
  imports: [RouterLink, DecimalPipe],
  template: `
    <div class="w-card">
      <div class="w-head">
        <div class="w-title-wrap">
          <span class="material-symbols-outlined w-icon">fitness_center</span>
          <div>
            <h3>Entrenamiento · Biometría</h3>
            <span class="w-sub">HU 5.1 · {{ statusText() }}</span>
          </div>
        </div>
        <span class="mb-pill">{{ gymHelper.currentMb() | number: '1.2-2' }}x MB</span>
      </div>

      @if (gymHelper.biometricProfile(); as profile) {
        @if (profile.configured) {
          <div class="kpi-grid">
            <div class="kpi">
              <span class="kpi-label">Peso Corporal</span>
              <strong>{{ profile.weightKg | number: '1.1-1' }} kg</strong>
            </div>
            <div class="kpi">
              <span class="kpi-label">Masa Magra</span>
              <strong>{{ profile.leanBodyMassKg | number: '1.1-1' }} kg</strong>
            </div>
          </div>
        } @else {
          <p class="empty-copy">
            Registrá tu altura, peso y composición para activar tu multiplicador personalizado.
          </p>
        }
      }

      <div class="flow-row">
        <span>{{ historyCountText() }}</span>
        <a routerLink="/gym/biometrics" class="w-link">Abrir</a>
      </div>
    </div>
  `,
  styles: `
    .w-card { display: flex; flex-direction: column; gap: 10px; color: var(--md-sys-color-on-surface); }
    .w-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
    .w-title-wrap {
      display: flex; align-items: center; gap: 10px;
      h3 { margin: 0; font-size: 0.96rem; font-weight: 700; }
    }
    .w-icon { color: var(--md-sys-color-primary); font-size: 22px; }
    .w-sub { font-size: 0.74rem; color: var(--md-sys-color-on-surface-variant); }
    .mb-pill {
      font-size: 0.72rem; font-weight: 800; padding: 3px 10px; border-radius: 999px;
      background: var(--md-sys-color-primary-container);
      color: var(--md-sys-color-on-primary-container);
    }
    .kpi-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
    .kpi {
      background: var(--md-sys-color-surface-container);
      border: 1px solid var(--md-sys-color-outline-variant);
      border-radius: 12px; padding: 10px; display: flex; flex-direction: column; gap: 2px;
      strong { font-size: 1.02rem; font-weight: 800; }
    }
    .kpi-label { font-size: 0.72rem; color: var(--md-sys-color-on-surface-variant); }
    .empty-copy {
      margin: 0; font-size: 0.78rem; color: var(--md-sys-color-on-surface-variant);
      background: var(--md-sys-color-surface-container); padding: 10px; border-radius: 10px;
    }
    .flow-row {
      display: flex; align-items: center; justify-content: space-between; gap: 8px;
      font-size: 0.74rem; color: var(--md-sys-color-on-surface-variant);
    }
    .w-link { font-weight: 700; color: var(--md-sys-color-primary); text-decoration: none; }
  `,
})
export class GymBiometricsWidgetComponent {
  protected readonly gymHelper = inject(GymHelper);

  protected readonly statusText = computed(() =>
    this.gymHelper.isBiometricsConfigured() ? 'Perfil activo' : 'Pendiente de carga'
  );

  protected readonly historyCountText = computed(() => {
    const count = this.gymHelper.biometricHistory().length;
    return count === 1 ? '1 medición registrada' : `${count} mediciones registradas`;
  });
}
