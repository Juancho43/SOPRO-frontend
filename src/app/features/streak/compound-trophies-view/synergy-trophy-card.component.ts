import { Component, input, output, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { SynergyStatus } from '../logic/Trophy';

export interface SynergyTrophyModel {
  id: string;
  name: string;
  description?: string;
  rarity?: 'Epic' | 'Legendary' | 'Rare';
  icon?: string;
  requiredStreakDays: number;
}

@Component({
  selector: 'app-synergy-trophy-card',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div 
      class="synergy-card" 
      [class.unlocked]="isUnlocked()"
      (click)="cardClick.emit(trophy())"
      tabindex="0"
      role="button"
      (keydown.enter)="cardClick.emit(trophy())"
      (keydown.space)="cardClick.emit(trophy())"
    >
      <div class="card-top">
        <div class="rarity-badge">{{ rarityLabel() }}</div>
        <div class="lock-indicator" *ngIf="!isUnlocked()">
          <span class="material-symbols-outlined lock-icon">lock</span>
        </div>
      </div>

      <div class="card-main">
        <div class="trophy-illustration">
          <div class="halo-circle" [class.glowing]="isUnlocked()">
            <span class="material-symbols-outlined trophy-large">{{ trophyIcon() }}</span>
          </div>
        </div>

        <div class="trophy-details">
          <h3 class="synergy-title">{{ trophy().name }}</h3>
          
          <!-- Combo pill -->
          <div class="combo-pill">
            <span class="combo-label">Combo:</span>
            <span class="combo-text">{{ comboText() }}</span>
          </div>

          <!-- Racha combinada y barra de progreso -->
          <div class="progress-section">
            <div class="progress-info">
              <span>Racha combinada: {{ currentCombinedStreak() }}/{{ trophy().requiredStreakDays }} días</span>
              <span class="progress-pct">{{ progressPercentage() }}%</span>
            </div>
            <div class="progress-bar">
              <div class="progress-fill" [style.width.%]="progressPercentage()"></div>
            </div>
          </div>
        </div>
      </div>

      <!-- Chips de hábitos que componen la sinergia -->
      <div class="habits-combo-chips">
        @for (item of status()?.habitProgress || []; track item.habitId) {
          <div class="habit-check-chip" [class.done]="item.currentStreak >= item.requiredStreak">
            <span class="habit-chip-name">{{ item.habitName }}</span>
            <span class="material-symbols-outlined status-icon">
              {{ item.currentStreak >= item.requiredStreak ? 'check' : 'hourglass_top' }}
            </span>
          </div>
        }
      </div>

      <!-- Footer estado -->
      <div class="card-footer">
        @if (isUnlocked()) {
          <div class="status-footer active">
            <span class="material-symbols-outlined icon-status">military_tech</span>
            <span>Activo - Nivel {{ level() }}</span>
          </div>
        } @else {
          <div class="status-footer locked">
            <span class="material-symbols-outlined icon-status">lock</span>
            <span>Bloqueado</span>
          </div>
        }
      </div>
    </div>
  `,
  styles: [`
    .synergy-card {
      background: var(--md-sys-color-surface-container-low);
      border-radius: 20px;
      padding: 18px;
      border: 1px solid var(--md-sys-color-outline-variant);
      box-shadow: 0 2px 10px rgba(0, 0, 0, 0.08);
      display: flex;
      flex-direction: column;
      gap: 14px;
      position: relative;
      cursor: pointer;
      transition: transform 0.2s ease, box-shadow 0.2s ease, border-color 0.2s ease;

      &:hover {
        transform: translateY(-2px);
        border-color: var(--md-sys-color-primary);
        box-shadow: 0 6px 18px rgba(0, 0, 0, 0.14);
      }
    }

    .synergy-card.unlocked {
      border-color: color-mix(in srgb, var(--md-sys-color-primary) 50%, var(--md-sys-color-outline-variant));
      background: linear-gradient(
        180deg,
        color-mix(in srgb, var(--md-sys-color-primary) 10%, var(--md-sys-color-surface-container-low)) 0%,
        var(--md-sys-color-surface-container-low) 100%
      );
    }

    .card-top {
      display: flex;
      justify-content: space-between;
      align-items: center;
    }

    .rarity-badge {
      font-size: 0.75rem;
      font-weight: 600;
      color: var(--md-sys-color-primary);
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }

    .lock-icon {
      font-size: 16px;
      color: var(--md-sys-color-on-surface-variant);
    }

    .card-main {
      display: flex;
      gap: 16px;
      align-items: center;
    }

    .trophy-illustration {
      flex-shrink: 0;
    }

    .halo-circle {
      width: 76px;
      height: 76px;
      border-radius: 20px;
      background: var(--md-sys-color-surface-container-high);
      display: flex;
      align-items: center;
      justify-content: center;
    }

    .halo-circle.glowing {
      background: radial-gradient(circle, color-mix(in srgb, var(--md-sys-color-primary) 24%, transparent) 0%, transparent 70%);
      box-shadow: 0 0 18px color-mix(in srgb, var(--md-sys-color-primary) 30%, transparent);
    }

    .trophy-large {
      font-size: 44px;
      color: var(--md-sys-color-on-surface-variant);
    }

    .unlocked .trophy-large {
      color: var(--md-sys-color-primary);
    }

    .trophy-details {
      display: flex;
      flex-direction: column;
      gap: 6px;
      flex: 1;
    }

    .synergy-title {
      font-size: 1.1rem;
      font-weight: 700;
      color: var(--md-sys-color-on-surface);
      margin: 0;
    }

    .combo-pill {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      font-size: 0.78rem;
      flex-wrap: wrap;
    }

    .combo-label {
      color: var(--md-sys-color-on-surface-variant);
    }

    .combo-text {
      background: var(--md-sys-color-surface-container-high);
      border: 1px solid var(--md-sys-color-outline-variant);
      padding: 2px 8px;
      border-radius: 12px;
      color: var(--md-sys-color-on-surface);
      font-weight: 500;
    }

    .progress-section {
      display: flex;
      flex-direction: column;
      gap: 4px;
      margin-top: 4px;
    }

    .progress-info {
      display: flex;
      justify-content: space-between;
      font-size: 0.75rem;
      color: var(--md-sys-color-on-surface-variant);
    }

    .progress-pct {
      font-weight: 600;
      color: var(--md-sys-color-on-surface);
    }

    .progress-bar {
      width: 100%;
      height: 6px;
      background: var(--md-sys-color-surface-container-highest);
      border-radius: 3px;
      overflow: hidden;
    }

    .progress-fill {
      height: 100%;
      background: linear-gradient(90deg, var(--md-sys-color-primary) 0%, #f59e0b 100%);
      border-radius: 3px;
      transition: width 0.4s ease;
    }

    .habits-combo-chips {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
    }

    .habit-check-chip {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 6px 12px;
      border-radius: 16px;
      background: var(--md-sys-color-surface-container-high);
      border: 1px solid var(--md-sys-color-outline-variant);
      font-size: 0.78rem;
      color: var(--md-sys-color-on-surface-variant);

      &.done {
        background: var(--md-sys-color-secondary-container);
        border-color: var(--md-sys-color-primary);
        color: var(--md-sys-color-on-secondary-container);

        .status-icon {
          color: var(--md-sys-color-primary);
        }
      }

      .status-icon {
        font-size: 14px;
      }
    }

    .card-footer {
      display: flex;
      justify-content: flex-end;
      border-top: 1px solid var(--md-sys-color-outline-variant);
      padding-top: 10px;
    }

    .status-footer {
      display: flex;
      align-items: center;
      gap: 4px;
      font-size: 0.78rem;
      font-weight: 600;

      &.active {
        color: #d97706;
      }

      &.locked {
        color: var(--md-sys-color-on-surface-variant);
      }

      .icon-status {
        font-size: 16px;
      }
    }
  `]
})
export class SynergyTrophyCardComponent {
  trophy = input.required<SynergyTrophyModel>();
  status = input<SynergyStatus | null>(null);
  cardClick = output<SynergyTrophyModel>();

  isUnlocked = computed(() => {
    const st = this.status();
    return st?.isCompleted ?? st?.unlocked ?? st?.isUnlocked ?? false;
  });

  trophyIcon = computed(() => {
    return this.trophy().icon || 'workspace_premium';
  });

  rarityLabel = computed(() => {
    const r = this.trophy().rarity || 'Epic';
    return `${r} / ${r === 'Epic' ? 'Épico' : 'Legendario'}`;
  });

  comboText = computed(() => {
    const st = this.status();
    if (st?.habitProgress && st.habitProgress.length > 0) {
      return st.habitProgress.map((item) => item.habitName).join(' + ');
    }
    if (st?.progress && st.progress.length > 0) {
      return st.progress.map((item) => item.habit_name).join(' + ');
    }
    if (st?.requirements && st.requirements.length > 0) {
      return st.requirements.map((item) => item.habitName || item.habitId).join(' + ');
    }
    return this.trophy().description || 'Hábito A + Hábito B';
  });

  currentCombinedStreak = computed(() => {
    const st = this.status();
    if (st?.habitProgress && st.habitProgress.length > 0) {
      return Math.min(...st.habitProgress.map((h) => h.currentStreak));
    }
    if (st?.progress && st.progress.length > 0) {
      return Math.min(...st.progress.map((h) => h.current_streak));
    }
    if (st?.requirements && st.requirements.length > 0) {
      return Math.min(...st.requirements.map((r) => r.currentStreak || 0));
    }
    return 0;
  });

  progressPercentage = computed(() => {
    const target = this.trophy().requiredStreakDays || 1;
    return Math.min(Math.round((this.currentCombinedStreak() / target) * 100), 100);
  });

  level = computed(() => {
    return Math.max(1, Math.floor(this.currentCombinedStreak() / 7) + 1);
  });
}
