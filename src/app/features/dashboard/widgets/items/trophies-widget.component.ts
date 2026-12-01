import { Component, computed, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { ShowcaseTrophy } from '../../../streak/logic/Trophy';
import { TrophyHTTP } from '../../../streak/logic/trophy-http';

@Component({
  selector: 'app-trophies-widget',
  imports: [RouterLink],
  template: `
    <div class="w-card">
      <div class="w-head">
        <div class="w-title-wrap">
          <span class="material-symbols-outlined w-icon">military_tech</span>
          <div>
            <h3>Vitrina de Trofeos</h3>
            <span class="w-sub">HU 2.2 · {{ unlockedCount() }}/{{ trophies().length }} desbloqueados</span>
          </div>
        </div>
        <a routerLink="/streaks/trophies" class="w-link">Vitrina</a>
      </div>

      @if (preview().length > 0) {
        <div class="trophy-grid">
          @for (t of preview(); track t.id) {
            <div class="trophy-chip" [class.unlocked]="t.unlocked || t.isUnlocked">
              <span class="material-symbols-outlined t-icon">{{ t.icon || 'emoji_events' }}</span>
              <div class="t-meta">
                <span class="t-name">{{ t.name || t.title }}</span>
                <span class="t-req">{{ t.required_streak_days ?? t.targetValue ?? 0 }}d</span>
              </div>
            </div>
          }
        </div>
      } @else {
        <p class="w-empty">Todavía no creaste trofeos individuales.</p>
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
    .trophy-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
    .trophy-chip {
      display: flex; align-items: center; gap: 8px; min-width: 0; overflow: hidden;
      background: var(--md-sys-color-surface-container);
      border: 1px solid var(--md-sys-color-outline-variant);
      border-radius: 12px; padding: 8px 10px; opacity: 0.65;
      &.unlocked {
        opacity: 1;
        border-color: var(--md-sys-color-primary);
        .t-icon { color: #ffab00; }
      }
    }
    .t-icon { font-size: 20px; flex-shrink: 0; color: var(--md-sys-color-on-surface-variant); }
    .t-meta { min-width: 0; display: flex; flex-direction: column; }
    .t-name {
      font-size: 0.78rem; font-weight: 700;
      overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
    }
    .t-req { font-size: 0.7rem; color: var(--md-sys-color-on-surface-variant); }
    .w-empty { margin: 0; font-size: 0.82rem; color: var(--md-sys-color-on-surface-variant); }
  `,
})
export class TrophiesWidgetComponent implements OnInit {
  private readonly trophyHttp = inject(TrophyHTTP);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly trophies = signal<ShowcaseTrophy[]>([]);
  protected readonly unlockedCount = computed(
    () => this.trophies().filter((t) => t.unlocked || t.isUnlocked).length
  );
  protected readonly preview = computed(() => this.trophies().slice(0, 4));

  ngOnInit(): void {
    this.trophyHttp
      .listTrophies({ limit: 50 })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => {
          const solo = (res.trophies ?? []).filter(
            (t) => t.target_type !== 'synergy' && !t.isSynergy
          );
          this.trophies.set(solo);
        },
        error: () => this.trophies.set([]),
      });
  }
}
