import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ChallengeHelper } from '../../../challenges/logic/challenge-helper';

@Component({
  selector: 'app-challenges-widget',
  imports: [RouterLink],
  template: `
    <div class="w-card">
      <div class="w-head">
        <div class="w-title-wrap">
          <span class="material-symbols-outlined w-icon">emoji_events</span>
          <div>
            <h3>Retos Activos</h3>
            <span class="w-sub">{{ activeChallenges().length }} en curso</span>
          </div>
        </div>
        <a routerLink="/challenges" class="w-link">Ver retos</a>
      </div>

      @if (previewChallenges().length > 0) {
        <div class="w-list">
          @for (ch of previewChallenges(); track ch.id) {
            <a [routerLink]="['/challenges', ch.id]" class="ch-row">
              <div class="ch-top">
                <span class="ch-title">{{ ch.title }}</span>
                <span class="ch-pct">{{ roundPct(ch.progress_percent) }}%</span>
              </div>
              <div class="ch-track">
                <div class="ch-fill" [style.width.%]="roundPct(ch.progress_percent)"></div>
              </div>
            </a>
          }
        </div>
      } @else {
        <p class="w-empty">No tenés retos activos en este momento.</p>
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
    .w-list {
      display: flex;
      flex-direction: column;
      gap: 8px;
    }
    .ch-row {
      display: flex;
      flex-direction: column;
      gap: 6px;
      text-decoration: none;
      color: inherit;
      background: var(--md-sys-color-surface-container);
      border: 1px solid var(--md-sys-color-outline-variant);
      border-radius: 12px;
      padding: 10px 12px;
    }
    .ch-top {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 8px;
    }
    .ch-title {
      font-size: 0.85rem;
      font-weight: 600;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .ch-pct {
      font-size: 0.76rem;
      font-weight: 700;
      color: var(--md-sys-color-primary);
    }
    .ch-track {
      height: 6px;
      border-radius: 999px;
      background: var(--md-sys-color-surface-container-highest);
      overflow: hidden;
    }
    .ch-fill {
      height: 100%;
      background: var(--md-sys-color-primary);
      border-radius: 999px;
    }
    .w-empty {
      margin: 0;
      font-size: 0.82rem;
      color: var(--md-sys-color-on-surface-variant);
    }
  `,
})
export class ChallengesWidgetComponent {
  private readonly challengeHelper = inject(ChallengeHelper);

  protected readonly activeChallenges = computed(() =>
    this.challengeHelper.challenges().filter((c) => c.status === 'ACTIVE')
  );
  protected readonly previewChallenges = computed(() => this.activeChallenges().slice(0, 3));

  protected roundPct(val?: number): number {
    return Math.min(100, Math.max(0, Math.round(val ?? 0)));
  }
}
