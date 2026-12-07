import { Component, computed, input, output, signal } from '@angular/core';
import {
  DASHBOARD_EPIC_LABELS,
  DASHBOARD_EPIC_SHORT_LABELS,
  DashboardWidgetDefinition,
  DashboardWidgetEpic,
  DashboardWidgetId,
} from '../widget.model';

type EpicFilter = 'ALL' | DashboardWidgetEpic;

interface WidgetEpicGroup {
  epic: DashboardWidgetEpic;
  label: string;
  widgets: DashboardWidgetDefinition[];
}

const EPIC_ORDER: readonly DashboardWidgetEpic[] = ['epic-1', 'epic-2', 'epic-3', 'epic-4', 'epic-5', 'epic-6'];

@Component({
  selector: 'app-widget-catalog-modal',
  imports: [],
  templateUrl: './widget-catalog-modal.component.html',
  styleUrl: './widget-catalog-modal.component.scss',
  host: {
    '(document:keydown.escape)': 'closed.emit()',
  },
})
export class WidgetCatalogModalComponent {
  public readonly availableWidgets = input.required<readonly DashboardWidgetDefinition[]>();

  public readonly selectWidget = output<DashboardWidgetId>();
  public readonly resetDefault = output<void>();
  public readonly closed = output<void>();

  protected readonly selectedEpic = signal<EpicFilter>('ALL');

  protected readonly epicFilters: readonly { id: EpicFilter; label: string }[] = [
    { id: 'ALL', label: 'Todas' },
    ...EPIC_ORDER.map((epic) => ({ id: epic as EpicFilter, label: DASHBOARD_EPIC_SHORT_LABELS[epic] })),
  ];

  protected readonly groups = computed<WidgetEpicGroup[]>(() => {
    const filter = this.selectedEpic();
    const list = this.availableWidgets();
    const epicsToShow = filter === 'ALL' ? EPIC_ORDER : [filter];

    return epicsToShow
      .map((epic) => ({
        epic,
        label: DASHBOARD_EPIC_LABELS[epic],
        widgets: list.filter((w) => w.epic === epic),
      }))
      .filter((g) => g.widgets.length > 0);
  });

  protected countForFilter(filter: EpicFilter): number {
    const list = this.availableWidgets();
    return filter === 'ALL' ? list.length : list.filter((w) => w.epic === filter).length;
  }

  protected onBackdropClick(event: MouseEvent): void {
    if (event.target === event.currentTarget) {
      this.closed.emit();
    }
  }
}
