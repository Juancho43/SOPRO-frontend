import { DashboardWidgetDefinition, DashboardWidgetId } from './widget.model';

export const DASHBOARD_WIDGET_REGISTRY: Partial<Record<DashboardWidgetId, DashboardWidgetDefinition>> = {
};

export const ALL_DASHBOARD_WIDGETS: readonly DashboardWidgetDefinition[] = Object.values(
  DASHBOARD_WIDGET_REGISTRY
).filter((def): def is DashboardWidgetDefinition => Boolean(def));

export function isValidWidgetId(value: unknown): value is DashboardWidgetId {
  return typeof value === 'string' && value in DASHBOARD_WIDGET_REGISTRY;
}
