import { Component, input, output, signal } from '@angular/core';
import { GarmentCategory, WARDROBE_CATEGORIES } from '../logic/wardrobe.model';

@Component({
  selector: 'app-wardrobe-category-chips',
  template: `
    <div
      class="category-chips"
      [class.dragging]="isDragging()"
      role="tablist"
      aria-label="Filtrar por categoría"
      (mousedown)="onMouseDown($event)"
      (mousemove)="onMouseMove($event)"
      (mouseup)="onMouseUp()"
      (mouseleave)="onMouseUp()"
      (wheel)="onWheel($event)"
    >
      <button
        type="button"
        class="cat-chip"
        [class.active]="selected() === 'all'"
        (click)="pick('all')"
      >
        @if (selected() === 'all') {
          <span class="material-symbols-outlined">check</span>
        }
        <span>{{ allLabel() }} ({{ totalCount() }})</span>
      </button>

      @for (cat of categories; track cat.id) {
        <button
          type="button"
          class="cat-chip"
          [class.active]="selected() === cat.id"
          (click)="pick(cat.id)"
        >
          <span class="material-symbols-outlined">{{ cat.icon }}</span>
          <span>{{ cat.label }} ({{ counts()[cat.id] ?? 0 }})</span>
        </button>
      }
    </div>
  `,
  styles: `
    .category-chips {
      display: flex;
      gap: 8px;
      overflow-x: auto;
      padding-bottom: 2px;
      scrollbar-width: none;
      cursor: grab;
      user-select: none;

      &.dragging {
        cursor: grabbing;
      }

      &::-webkit-scrollbar {
        display: none;
      }
    }

    .cat-chip {
      flex-shrink: 0;
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 7px 12px;
      border-radius: 10px;
      border: 1px solid var(--md-sys-color-outline-variant);
      background: var(--md-sys-color-surface-container-low);
      color: var(--md-sys-color-on-surface);
      font-size: 0.8rem;
      font-weight: 600;
      cursor: inherit;
      transition: all 0.15s ease;

      .material-symbols-outlined {
        font-size: 16px;
      }

      &.active {
        background: var(--md-sys-color-secondary-container);
        color: var(--md-sys-color-on-secondary-container);
        border-color: var(--md-sys-color-primary);
      }
    }
  `,
})
export class WardrobeCategoryChipsComponent {
  public readonly selected = input.required<GarmentCategory | 'all'>();
  public readonly counts = input.required<Record<GarmentCategory, number>>();
  public readonly totalCount = input.required<number>();
  public readonly allLabel = input<string>('Todas');
  public readonly selectedChange = output<GarmentCategory | 'all'>();

  protected readonly categories = WARDROBE_CATEGORIES;
  protected readonly isDragging = signal(false);

  private pointerDown = false;
  private dragged = false;
  private startX = 0;
  private startScrollLeft = 0;

  protected pick(category: GarmentCategory | 'all'): void {
    if (this.dragged) {
      this.dragged = false;
      return;
    }
    this.selectedChange.emit(category);
  }

  protected onMouseDown(event: MouseEvent): void {
    if (event.button !== 0) return;
    const el = event.currentTarget as HTMLElement;
    this.pointerDown = true;
    this.dragged = false;
    this.startX = event.pageX - el.offsetLeft;
    this.startScrollLeft = el.scrollLeft;
    this.isDragging.set(true);
  }

  protected onMouseMove(event: MouseEvent): void {
    if (!this.pointerDown) return;
    const el = event.currentTarget as HTMLElement;
    const x = event.pageX - el.offsetLeft;
    const walk = x - this.startX;
    if (Math.abs(walk) > 5) {
      this.dragged = true;
      event.preventDefault();
    }
    el.scrollLeft = this.startScrollLeft - walk;
  }

  protected onMouseUp(): void {
    this.pointerDown = false;
    this.isDragging.set(false);
  }

  protected onWheel(event: WheelEvent): void {
    const el = event.currentTarget as HTMLElement;
    if (el.scrollWidth <= el.clientWidth) return;
    if (Math.abs(event.deltaY) > Math.abs(event.deltaX)) {
      event.preventDefault();
      el.scrollLeft += event.deltaY;
    }
  }
}
