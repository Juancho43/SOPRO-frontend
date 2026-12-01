import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { RitualHelper } from '../../../rituals/logic/ritual-helper';
import { RitualAccordion } from '../../../rituals/ritual-accordion/ritual-accordion';

@Component({
  selector: 'app-ritual-widget',
  imports: [RitualAccordion, RouterLink],
  template: `
    @if (todayRitual(); as ritual) {
      <app-ritual-accordion [ritual]="ritual" />
    } @else {
      <div class="ritual-empty">
        <div class="left">
          <span class="material-symbols-outlined">flag</span>
          <span>Aún no completaste tu ritual de hoy</span>
        </div>
        <a routerLink="/rituals/form" class="cta">Completar</a>
      </div>
    }
  `,
  styles: `
    :host ::ng-deep .accordion-wrapper {
      background-color: transparent;
      box-shadow: none;
      border-radius: 0;
    }
    :host ::ng-deep .accordion-header {
      padding: 4px 0;
    }
    :host ::ng-deep .accordion-wrapper.expanded .accordion-content {
      padding: 8px 0 0 0;
    }
    .ritual-empty {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      color: var(--md-sys-color-on-surface-variant);
      font-size: 0.86rem;
    }
    .left {
      display: flex;
      align-items: center;
      gap: 8px;
    }
    .cta {
      padding: 6px 12px;
      border-radius: 999px;
      background: var(--md-sys-color-primary-container);
      color: var(--md-sys-color-on-primary-container);
      text-decoration: none;
      font-weight: 600;
      font-size: 0.78rem;
      white-space: nowrap;
    }
  `,
})
export class RitualWidgetComponent {
  private readonly ritualHelper = inject(RitualHelper);
  protected readonly todayRitual = computed(() => this.ritualHelper.getRitualByDate());
}
