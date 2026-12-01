import { Component, input, output, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ShowcaseTrophy } from '../logic/Trophy';

@Component({
  selector: 'app-trophy-card',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div 
      class="trophy-card" 
      [class.unlocked]="trophy().unlocked" 
      [class.locked]="!trophy().unlocked"
      (click)="cardClick.emit(trophy())"
      tabindex="0"
      role="button"
      (keydown.enter)="cardClick.emit(trophy())"
      (keydown.space)="cardClick.emit(trophy())"
    >
      <div class="top-indicator">
        <span *ngIf="!trophy().unlocked" class="material-symbols-outlined lock-icon">lock</span>
      </div>

      <div class="trophy-visual">
        <div class="icon-halo" [class.glow]="trophy().unlocked">
          <span class="material-symbols-outlined trophy-icon">{{ trophyIcon() }}</span>
        </div>
      </div>

      <div class="trophy-info">
        <h4 class="trophy-title">{{ trophy().name }}</h4>
        <div class="streak-target">
          <span class="material-symbols-outlined fire-small">local_fire_department</span>
          <span>Racha de {{ trophy().targetValue }} días</span>
        </div>

        <div class="action-status">
          <ng-container *ngIf="trophy().unlocked; else progressTpl">
            <div class="unlocked-badge">
              <span>Desbloqueado</span>
              <span class="material-symbols-outlined check-mark">check</span>
            </div>
          </ng-container>

          <ng-template #progressTpl>
            <div class="progress-container">
              <div class="progress-bar">
                <div class="progress-fill" [style.width.%]="progressPercentage()"></div>
              </div>
              <span class="progress-text">{{ currentDays() }}/{{ trophy().targetValue }} días</span>
            </div>
          </ng-template>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .trophy-card {
      background: var(--md-sys-color-surface-container-low);
      border-radius: 20px;
      padding: 16px;
      border: 1px solid var(--md-sys-color-outline-variant);
      display: flex;
      flex-direction: column;
      align-items: center;
      position: relative;
      text-align: center;
      box-shadow: 0 2px 10px rgba(0, 0, 0, 0.08);
      transition: transform 0.2s ease, box-shadow 0.2s ease, border-color 0.2s ease;
      cursor: pointer;

      &:hover {
        transform: translateY(-2px);
        border-color: var(--md-sys-color-primary);
        box-shadow: 0 6px 18px rgba(0, 0, 0, 0.14);
      }
    }

    .trophy-card.unlocked {
      background: linear-gradient(
        180deg,
        color-mix(in srgb, #f59e0b 12%, var(--md-sys-color-surface-container-low)) 0%,
        var(--md-sys-color-surface-container-low) 100%
      );
      border-color: color-mix(in srgb, #f59e0b 50%, var(--md-sys-color-outline-variant));
    }

    .top-indicator {
      position: absolute;
      top: 12px;
      right: 12px;
    }

    .lock-icon {
      font-size: 16px;
      color: var(--md-sys-color-on-surface-variant);
    }

    .trophy-visual {
      margin: 10px 0 12px 0;
      position: relative;
    }

    .icon-halo {
      width: 72px;
      height: 72px;
      border-radius: 50%;
      background: var(--md-sys-color-surface-container-high);
      display: flex;
      align-items: center;
      justify-content: center;
    }

    .icon-halo.glow {
      background: radial-gradient(circle, rgba(245, 158, 11, 0.25) 0%, rgba(245, 158, 11, 0.04) 70%);
      box-shadow: 0 0 20px rgba(245, 158, 11, 0.25);
    }

    .trophy-icon {
      font-size: 40px;
      color: var(--md-sys-color-on-surface-variant);
    }

    .unlocked .trophy-icon {
      color: #d97706;
      filter: drop-shadow(0 2px 6px rgba(245, 158, 11, 0.45));
    }

    .trophy-info {
      width: 100%;
      display: flex;
      flex-direction: column;
      gap: 6px;
    }

    .trophy-title {
      font-size: 0.95rem;
      font-weight: 600;
      color: var(--md-sys-color-on-surface);
      margin: 0;
      line-height: 1.25;
      min-height: 2.5em;
      display: flex;
      align-items: center;
      justify-content: center;
    }

    .streak-target {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 4px;
      font-size: 0.75rem;
      color: var(--md-sys-color-on-surface-variant);
    }

    .fire-small {
      font-size: 14px;
      color: #f57c00;
    }

    .action-status {
      margin-top: 8px;
      width: 100%;
    }

    .unlocked-badge {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 4px;
      padding: 6px 14px;
      border-radius: 20px;
      border: 1px solid rgba(217, 119, 6, 0.45);
      background: rgba(245, 158, 11, 0.14);
      color: #d97706;
      font-size: 0.78rem;
      font-weight: 600;
      width: 100%;
      box-sizing: border-box;
    }

    .check-mark {
      font-size: 14px;
    }

    .progress-container {
      display: flex;
      flex-direction: column;
      gap: 4px;
      width: 100%;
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
      background: var(--md-sys-color-primary);
      border-radius: 3px;
      transition: width 0.3s ease;
    }

    .progress-text {
      font-size: 0.72rem;
      color: var(--md-sys-color-on-surface-variant);
      font-weight: 500;
    }
  `]
})
export class TrophyCardComponent {
  trophy = input.required<ShowcaseTrophy>();
  currentStreak = input<number>(0);
  cardClick = output<ShowcaseTrophy>();

  trophyIcon = computed(() => {
    return this.trophy().icon || 'military_tech';
  });

  currentDays = computed(() => {
    const target = this.trophy().required_streak_days ?? this.trophy().targetValue ?? 0;
    return Math.min(this.currentStreak(), target);
  });

  progressPercentage = computed(() => {
    if (this.trophy().unlocked) return 100;
    const target = this.trophy().required_streak_days ?? this.trophy().targetValue ?? 1;
    return Math.min(Math.round((this.currentDays() / target) * 100), 100);
  });
}
