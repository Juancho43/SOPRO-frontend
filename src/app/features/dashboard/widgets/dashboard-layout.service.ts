import { computed, inject, Injectable, signal } from '@angular/core';
import { AuthHelper } from '../../login/logic/auth-helper';
import {
  DASHBOARD_LAYOUT_STORAGE,
  DASHBOARD_LAYOUT_VERSION,
  DashboardWidgetDefinition,
  DashboardWidgetId,
  DEFAULT_ACTIVE_WIDGET_IDS,
} from './widget.model';
import {
  ALL_DASHBOARD_WIDGETS,
  DASHBOARD_WIDGET_REGISTRY,
  isValidWidgetId,
} from './widget-registry';

@Injectable({
  providedIn: 'root',
})
export class DashboardLayoutService {
  private readonly storage = inject(DASHBOARD_LAYOUT_STORAGE);
  private readonly authHelper = inject(AuthHelper, { optional: true });

  private readonly activeWidgetIdsState = signal<DashboardWidgetId[]>(this.loadInitialIds());

  public readonly activeWidgetIds = this.activeWidgetIdsState.asReadonly();
  public readonly isEditMode = signal(false);
  public readonly isCatalogOpen = signal(false);

  public readonly activeWidgets = computed<DashboardWidgetDefinition[]>(() =>
    this.activeWidgetIdsState()
      .map((id) => DASHBOARD_WIDGET_REGISTRY[id])
      .filter((def): def is DashboardWidgetDefinition => Boolean(def))
  );

  public readonly availableWidgets = computed<DashboardWidgetDefinition[]>(() => {
    const activeSet = new Set(this.activeWidgetIdsState());
    return ALL_DASHBOARD_WIDGETS.filter((widget) => !activeSet.has(widget.id));
  });

  public toggleEditMode(): void {
    this.isEditMode.update((editing) => {
      if (editing) this.isCatalogOpen.set(false);
      return !editing;
    });
  }

  public setEditMode(editing: boolean): void {
    this.isEditMode.set(editing);
    if (!editing) this.isCatalogOpen.set(false);
  }

  public openCatalog(): void {
    this.isCatalogOpen.set(true);
  }

  public closeCatalog(): void {
    this.isCatalogOpen.set(false);
  }

  public addWidget(id: DashboardWidgetId): void {
    if (!isValidWidgetId(id)) return;
    const current = this.activeWidgetIdsState();
    if (current.includes(id)) return;
    this.commit([...current, id]);
  }

  public removeWidget(id: DashboardWidgetId): void {
    const next = this.activeWidgetIdsState().filter((item) => item !== id);
    this.commit(next);
  }

  public reorder(previousIndex: number, currentIndex: number): void {
    const list = [...this.activeWidgetIdsState()];
    if (
      previousIndex === currentIndex ||
      previousIndex < 0 ||
      currentIndex < 0 ||
      previousIndex >= list.length ||
      currentIndex >= list.length
    ) {
      return;
    }
    const [moved] = list.splice(previousIndex, 1);
    list.splice(currentIndex, 0, moved);
    this.commit(list);
  }

  public moveWidget(index: number, delta: -1 | 1): void {
    this.reorder(index, index + delta);
  }

  public resetToDefault(): void {
    this.commit([...DEFAULT_ACTIVE_WIDGET_IDS]);
  }

  private getCurrentUserId(): string {
    return this.authHelper?.getUserId() || 'default';
  }

  private loadInitialIds(): DashboardWidgetId[] {
    const stored = this.storage.load(this.getCurrentUserId());
    if (!stored) {
      return [...DEFAULT_ACTIVE_WIDGET_IDS];
    }
    const seen = new Set<DashboardWidgetId>();
    const valid: DashboardWidgetId[] = [];
    for (const id of stored.activeWidgetIds) {
      if (isValidWidgetId(id) && !seen.has(id)) {
        seen.add(id);
        valid.push(id);
      }
    }
    return valid;
  }

  private commit(ids: DashboardWidgetId[]): void {
    this.activeWidgetIdsState.set(ids);
    this.storage.save(this.getCurrentUserId(), {
      version: DASHBOARD_LAYOUT_VERSION,
      activeWidgetIds: ids,
    });
  }
}
