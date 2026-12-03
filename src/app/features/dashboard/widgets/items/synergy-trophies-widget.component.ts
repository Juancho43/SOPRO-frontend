import { Component, computed, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { ShowcaseTrophy } from '../../../streak/logic/Trophy';
import { TrophyHTTP } from '../../../streak/logic/trophy-http';

@Component({
  selector: 'app-synergy-trophies-widget',
  imports: [RouterLink],
  template: `
    <div class="w-card">
      <div class="w-head">
        <div class="w-title-wrap">
          <span class="material-symbols-outlined w-icon">auto_awesome</span>
          <div>
            <h3>Trofeos de Sinergia</h3>
            <span class="w-sub">HU 2.4 · {{ unlockedCount() }}/{{ synergies().length }} logrados</span>
          </div>
        </div>
        <a routerLink="/streaks/trophies" [queryParams]="{ filter: 'synergies' }" class="w-link">Sinergias</a>
      </div>

      @if (preview().length > 0) {
        <div class="syn-list">
          @for (s of preview(); track s.id) {
            <div class="syn-row" [class.unlocked]="s.unlocked || s.isUnlocked">
              <span class="material-symbols-outlined syn-icon">{{ s.icon || 'auto_awesome' }}</span>
              <span class="syn-name">{{ s.name || s.title }}</span>
              <span class="syn-badge">
                {{ s.unlocked || s.isUnlocked ? 'Logrado' : 'En curso' }}
              </span>
            </div>
          }
        </div>
      } @else {
        <p class="w-empty">No tenés trofeos compuestos de sinergia configurados.</p>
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
    .syn-list { display: flex; flex-direction: column; gap: 6px; }
    .syn-row {
      display: flex; align-items: center; gap: 8px; min-width: 0;
      background: var(--md-sys-color-surface-container);
      border: 1px solid var(--md-sys-color-outline-variant);
      border-radius: 12px; padding: 8px 10px;
      &.unlocked {
        border-color: var(--md-sys-color-primary);
        .syn-icon { color: #ffab00; }
      }
    }
    .syn-icon { font-size: 20px; flex-shrink: 0; color: var(--md-sys-color-on-surface-variant); }
    .syn-name {
      flex: 1; font-size: 0.84rem; font-weight: 600;
      overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
    }
    .syn-badge {
      font-size: 0.7rem; font-weight: 700; padding: 2px 8px; border-radius: 999px;
      background: var(--md-sys-color-surface-container-high);
      color: var(--md-sys-color-on-surface-variant);
    }
    .syn-row.unlocked .syn-badge {
      background: var(--md-sys-color-primary-container);
      color: var(--md-sys-color-on-primary-container);
    }
    .w-empty { margin: 0; font-size: 0.82rem; color: var(--md-sys-color-on-surface-variant); }
  `,
})
export class SynergyTrophiesWidgetComponent implements OnInit {
  private readonly trophyHttp = inject(TrophyHTTP);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly synergies = signal<ShowcaseTrophy[]>([]);
  protected readonly unlockedCount = computed(
    () => this.synergies().filter((s) => s.unlocked || s.isUnlocked).length
  );
  protected readonly preview = computed(() => this.synergies().slice(0, 3));

  ngOnInit(): void {
    this.trophyHttp
      .listTrophies({ limit: 50 })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => {
          const list = (res.trophies ?? []).filter(
            (t) => t.target_type === 'synergy' || Boolean(t.isSynergy)
          );
          this.synergies.set(list);
        },
        error: () => this.synergies.set([]),
      });
  }
}
