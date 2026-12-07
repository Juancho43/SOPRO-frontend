import { Component, computed, inject, OnInit } from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  groupOutfitItemsByZone,
  resolveGarmentImageUrl,
} from '../../../wardrobe/logic/wardrobe-engine';
import { WardrobeHelper } from '../../../wardrobe/logic/wardrobe-helper';

@Component({
  selector: 'app-wardrobe-today-widget',
  imports: [RouterLink],
  template: `
    <div class="w-card">
      <div class="w-head">
        <div class="w-title-wrap">
          <span class="material-symbols-outlined w-icon">style</span>
          <div>
            <h3>Outfit de Hoy</h3>
            <span class="w-sub">HU 6.2 · Vestidor y Planificador</span>
          </div>
        </div>

        @if (todaySchedule(); as sched) {
          <button
            type="button"
            class="status-pill"
            [class.worn]="sched.status === 'worn'"
            (click)="helper.toggleScheduleStatus(sched)"
          >
            {{ sched.status === 'worn' ? 'Usado' : 'Planificado' }}
          </button>
        }
      </div>

      @if (todaySchedule(); as sched) {
        @if (sched.outfit; as outfit) {
          <div class="today-box">
            <div class="collage">
              @for (thumb of thumbs(); track $index) {
                @if (thumb) {
                  <img [src]="thumb" alt="" />
                } @else {
                  <div class="ph"><span class="material-symbols-outlined">checkroom</span></div>
                }
              }
            </div>
            <div class="today-meta">
              <strong>{{ outfit.name }}</strong>
              <p>{{ summaryText() }}</p>
              @if (sched.notes) {
                <span class="note">{{ sched.notes }}</span>
              }
            </div>
          </div>
        }
      } @else {
        <p class="empty-copy">
          Todavía no planificaste tu outfit para hoy. Armalo en el Vestidor o asignalo en el Calendario.
        </p>
      }

      <div class="flow-row">
        <span>{{ helper.outfits().length }} outfits guardados</span>
        <div class="links">
          <a routerLink="/wardrobe/studio" class="w-link">Vestidor</a>
          <a routerLink="/wardrobe/calendar" class="w-link">Calendario</a>
        </div>
      </div>
    </div>
  `,
  styles: `
    .w-card {
      display: flex;
      flex-direction: column;
      gap: 10px;
      color: var(--md-sys-color-on-surface);
    }
    .w-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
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
    .status-pill {
      border: 0;
      border-radius: 999px;
      padding: 4px 10px;
      font-size: 0.72rem;
      font-weight: 800;
      cursor: pointer;
      background: var(--md-sys-color-secondary-container);
      color: var(--md-sys-color-on-secondary-container);

      &.worn {
        background: rgba(34, 197, 94, 0.18);
        color: #22c55e;
      }
    }
    .today-box {
      display: grid;
      grid-template-columns: 64px 1fr;
      gap: 12px;
      align-items: center;
      padding: 10px;
      border-radius: 12px;
      background: var(--md-sys-color-surface-container);
      border: 1px solid var(--md-sys-color-outline-variant);
    }
    .collage {
      width: 64px;
      height: 64px;
      border-radius: 10px;
      overflow: hidden;
      display: grid;
      grid-template-columns: 1fr 1fr;
      grid-template-rows: 1fr 1fr;
      gap: 2px;
      background: var(--md-sys-color-surface-container-highest);
      img {
        width: 100%;
        height: 100%;
        object-fit: cover;
      }
    }
    .ph {
      display: grid;
      place-items: center;
      background: var(--md-sys-color-surface-container-high);
      .material-symbols-outlined {
        font-size: 13px;
        color: var(--md-sys-color-on-surface-variant);
      }
    }
    .today-meta {
      min-width: 0;
      display: flex;
      flex-direction: column;
      gap: 3px;
      strong {
        font-size: 0.9rem;
      }
      p {
        margin: 0;
        font-size: 0.74rem;
        color: var(--md-sys-color-on-surface-variant);
      }
      .note {
        font-size: 0.72rem;
        color: var(--md-sys-color-primary);
        font-weight: 600;
      }
    }
    .empty-copy {
      margin: 0;
      font-size: 0.78rem;
      color: var(--md-sys-color-on-surface-variant);
      background: var(--md-sys-color-surface-container);
      padding: 10px;
      border-radius: 10px;
    }
    .flow-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      font-size: 0.74rem;
      color: var(--md-sys-color-on-surface-variant);
    }
    .links {
      display: flex;
      gap: 12px;
    }
    .w-link {
      font-weight: 700;
      color: var(--md-sys-color-primary);
      text-decoration: none;
    }
  `,
})
export class WardrobeTodayWidgetComponent implements OnInit {
  protected readonly helper = inject(WardrobeHelper);
  protected readonly todaySchedule = this.helper.todaySchedule;

  protected readonly thumbs = computed(() => {
    const outfit = this.todaySchedule()?.outfit;
    const urls = (outfit?.items ?? [])
      .slice(0, 4)
      .map((i) => resolveGarmentImageUrl(i.garment?.image_url));
    while (urls.length < 4) urls.push('');
    return urls;
  });

  protected readonly summaryText = computed(() => {
    const outfit = this.todaySchedule()?.outfit;
    if (!outfit) return '';
    const grouped = groupOutfitItemsByZone(outfit.items);
    const parts: string[] = [];
    if (grouped.top.length > 0) {
      parts.push(grouped.top.map((t) => t.garment?.name).filter(Boolean).join(' + '));
    }
    if (grouped.bottom?.garment) parts.push(grouped.bottom.garment.name);
    if (grouped.footwear?.garment) parts.push(grouped.footwear.garment.name);
    return parts.join(' · ') || `${outfit.items.length} prendas`;
  });

  ngOnInit(): void {
    void this.helper.ensureLoaded();
  }
}
