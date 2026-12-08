import { InjectionToken, Type } from '@angular/core';

export type DashboardWidgetId =
  | 'ritual'
  | 'streak'
  | 'ritual-history'
  | 'focusmate'
  | 'habits-today'
  | 'trophies'
  | 'domains'
  | 'synergy-trophies'
  | 'challenges'
  | 'upcoming-deadlines'
  | 'monthly-goals'
  | 'finance'
  | 'daily-goals'
  | 'goal-hierarchy'
  | 'focusmate-deep-work'
  | 'challenge-hours'
  | 'habit-goal-sync'
  | 'goals-audit'
  | 'gym-biometrics'
  | 'gym-routines'
  | 'gym-training'
  | 'gym-progress'
  | 'wardrobe-catalog'
  | 'wardrobe-today';

export type DashboardWidgetEpic = 'epic-1' | 'epic-2' | 'epic-3' | 'epic-4' | 'epic-5' | 'epic-6';

export interface DashboardWidgetDefinition {
  id: DashboardWidgetId;
  huCode: string; // ej. "HU 1.5"
  epic: DashboardWidgetEpic;
  title: string;
  description: string;
  icon: string; // Material Symbol
  component: Type<unknown>;
}

export interface DashboardLayoutState {
  version: number;
  activeWidgetIds: DashboardWidgetId[];
}

export interface DashboardLayoutStorage {
  load(userId: string): DashboardLayoutState | null;
  save(userId: string, state: DashboardLayoutState): void;
}

export const DASHBOARD_LAYOUT_VERSION = 1;

export const DEFAULT_ACTIVE_WIDGET_IDS: readonly DashboardWidgetId[] = [
  'ritual',
  'streak',
  'habits-today',
  'daily-goals',
  'focusmate',
  'finance',
  'gym-biometrics',
];

export const DASHBOARD_EPIC_LABELS: Record<DashboardWidgetEpic, string> = {
  'epic-1': 'Épica 1 · Fundación',
  'epic-2': 'Épica 2 · Rachas',
  'epic-3': 'Épica 3 · Retos',
  'epic-4': 'Épica 4 · Entorno',
  'epic-5': 'Épica 5 · Entrenamiento',
  'epic-6': 'Épica 6 · Ropero Virtual',
};

export const DASHBOARD_EPIC_SHORT_LABELS: Record<DashboardWidgetEpic, string> = {
  'epic-1': 'Épica 1',
  'epic-2': 'Épica 2',
  'epic-3': 'Épica 3',
  'epic-4': 'Épica 4',
  'epic-5': 'Épica 5',
  'epic-6': 'Épica 6',
};

const STORAGE_PREFIX = 'sopro_dashboard_layout_v1_';

export class LocalDashboardLayoutStorage implements DashboardLayoutStorage {
  load(userId: string): DashboardLayoutState | null {
    try {
      if (typeof localStorage === 'undefined') return null;
      const raw = localStorage.getItem(`${STORAGE_PREFIX}${userId}`);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as Partial<DashboardLayoutState>;
      if (Array.isArray(parsed.activeWidgetIds)) {
        return {
          version: typeof parsed.version === 'number' ? parsed.version : DASHBOARD_LAYOUT_VERSION,
          activeWidgetIds: parsed.activeWidgetIds as DashboardWidgetId[],
        };
      }
    } catch {
      // Ignore malformed storage values and fall back to default
    }
    return null;
  }

  save(userId: string, state: DashboardLayoutState): void {
    try {
      if (typeof localStorage === 'undefined') return;
      localStorage.setItem(`${STORAGE_PREFIX}${userId}`, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }
}

export const DASHBOARD_LAYOUT_STORAGE = new InjectionToken<DashboardLayoutStorage>(
  'DASHBOARD_LAYOUT_STORAGE',
  {
    providedIn: 'root',
    factory: () => new LocalDashboardLayoutStorage(),
  }
);
