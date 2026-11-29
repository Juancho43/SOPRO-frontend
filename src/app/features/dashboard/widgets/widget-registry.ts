import { RitualWidgetComponent } from './items/ritual-widget.component';
import { DashboardWidgetDefinition, DashboardWidgetId } from './widget.model';

export const DASHBOARD_WIDGET_REGISTRY: Partial<Record<DashboardWidgetId, DashboardWidgetDefinition>> = {
  ritual: {
    id: 'ritual',
    huCode: 'HU 1.2',
    epic: 'epic-1',
    title: 'Ritual Diario (Mis 10 Metas)',
    description: 'Resumen desplegable del agradecimiento y las 10 metas de hoy.',
    icon: 'flag',
    component: RitualWidgetComponent,
  },
};

export const ALL_DASHBOARD_WIDGETS: readonly DashboardWidgetDefinition[] = Object.values(
  DASHBOARD_WIDGET_REGISTRY
).filter((def): def is DashboardWidgetDefinition => Boolean(def));

export function isValidWidgetId(value: unknown): value is DashboardWidgetId {
  return typeof value === 'string' && value in DASHBOARD_WIDGET_REGISTRY;
}
