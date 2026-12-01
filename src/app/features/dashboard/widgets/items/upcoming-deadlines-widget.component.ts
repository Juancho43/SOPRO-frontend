import { Component, computed, DestroyRef, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { ChallengeHelper } from '../../../challenges/logic/challenge-helper';
import { ChallengeHttp } from '../../../challenges/logic/challenge-http';

interface UpcomingDeadlineItem {
  id: string;
  challengeId: string;
  title: string;
  challengeTitle: string;
  dueDate: string;
}

@Component({
  selector: 'app-upcoming-deadlines-widget',
  imports: [RouterLink],
  template: `
    <div class="w-card">
      <div class="w-head">
        <div class="w-title-wrap">
          <span class="material-symbols-outlined w-icon">event_upcoming</span>
          <div>
            <h3>Próximos Hitos</h3>
            <span class="w-sub">HU 3.2 · Deadlines de los próximos 3 días</span>
          </div>
        </div>
        <a routerLink="/challenges" class="w-link">Retos</a>
      </div>

      @if (deadlines().length > 0) {
        <div class="dl-list">
          @for (item of deadlines(); track item.id) {
            <div class="dl-row">
              <button
                type="button"
                class="check-btn"
                [attr.aria-label]="'Completar hito ' + item.title"
                (click)="completeMilestone(item)"
              >
                <span class="material-symbols-outlined">radio_button_unchecked</span>
              </button>
              <a [routerLink]="['/challenges', item.challengeId]" class="dl-info">
                <span class="dl-title">{{ item.title }}</span>
                <span class="dl-sub">{{ item.challengeTitle }} · {{ item.dueDate }}</span>
              </a>
            </div>
          }
        </div>
      } @else {
        <p class="w-empty">Sin hitos próximos a vencer en los próximos 3 días.</p>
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
    .dl-list { display: flex; flex-direction: column; gap: 6px; }
    .dl-row {
      display: flex; align-items: center; gap: 8px;
      background: var(--md-sys-color-surface-container);
      border: 1px solid var(--md-sys-color-outline-variant);
      border-radius: 12px; padding: 8px 10px;
    }
    .check-btn {
      display: inline-flex; border: none; background: transparent; padding: 0;
      color: var(--md-sys-color-outline); cursor: pointer;
      &:hover { color: var(--md-sys-color-primary); }
    }
    .dl-info {
      flex: 1; min-width: 0; text-decoration: none; color: inherit;
      display: flex; flex-direction: column; gap: 1px;
    }
    .dl-title { font-size: 0.84rem; font-weight: 600; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .dl-sub { font-size: 0.72rem; color: var(--md-sys-color-on-surface-variant); }
    .w-empty { margin: 0; font-size: 0.82rem; color: var(--md-sys-color-on-surface-variant); }
  `,
})
export class UpcomingDeadlinesWidgetComponent {
  private readonly challengeHelper = inject(ChallengeHelper);
  private readonly challengeHttp = inject(ChallengeHttp);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly deadlines = computed<UpcomingDeadlineItem[]>(() => {
    const raw = this.challengeHelper.upcomingDeadlines() as Record<string, unknown>[];
    return raw.slice(0, 4).map((m) => ({
      id: String(m['id'] ?? m['milestone_id'] ?? ''),
      challengeId: String(m['challenge_id'] ?? m['challengeId'] ?? ''),
      title: String(m['title'] ?? m['milestone_title'] ?? 'Hito'),
      challengeTitle: String(m['challenge_title'] ?? m['challengeTitle'] ?? 'Reto'),
      dueDate: String(m['due_date'] ?? m['dueDate'] ?? '').slice(0, 10),
    }));
  });

  protected completeMilestone(item: UpcomingDeadlineItem): void {
    if (!item.challengeId || !item.id) return;
    this.challengeHttp
      .updateMilestone(item.challengeId, item.id, { is_completed: true })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.challengeHelper.reloadChallenges());
  }
}
