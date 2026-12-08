import { BudgetWidgetComponent } from './items/budget-widget.component';
import { ChallengeHoursWidgetComponent } from './items/challenge-hours-widget.component';
import { ChallengesWidgetComponent } from './items/challenges-widget.component';
import { DailyGoalsWidgetComponent } from './items/daily-goals-widget.component';
import { DomainsWidgetComponent } from './items/domains-widget.component';
import { FocusmateDeepWorkWidgetComponent } from './items/focusmate-deep-work-widget.component';
import { FocusmateWidgetComponent } from './items/focusmate-widget.component';
import { GoalHierarchyWidgetComponent } from './items/goal-hierarchy-widget.component';
import { GoalsAuditWidgetComponent } from './items/goals-audit-widget.component';
import { GymBiometricsWidgetComponent } from './items/gym-biometrics-widget.component';
import { GymProgressWidgetComponent } from './items/gym-progress-widget.component';
import { GymRoutinesWidgetComponent } from './items/gym-routines-widget.component';
import { GymTrainingWidgetComponent } from './items/gym-training-widget.component';
import { HabitGoalSyncWidgetComponent } from './items/habit-goal-sync-widget.component';
import { HabitsTodayWidgetComponent } from './items/habits-today-widget.component';
import { MonthlyGoalsWidgetComponent } from './items/monthly-goals-widget.component';
import { RitualHistoryWidgetComponent } from './items/ritual-history-widget.component';
import { RitualWidgetComponent } from './items/ritual-widget.component';
import { StreakWidgetComponent } from './items/streak-widget.component';
import { SynergyTrophiesWidgetComponent } from './items/synergy-trophies-widget.component';
import { TrophiesWidgetComponent } from './items/trophies-widget.component';
import { UpcomingDeadlinesWidgetComponent } from './items/upcoming-deadlines-widget.component';
import { WardrobeCatalogWidgetComponent } from './items/wardrobe-catalog-widget.component';
import { WardrobeTodayWidgetComponent } from './items/wardrobe-today-widget.component';
import { DashboardWidgetDefinition, DashboardWidgetId } from './widget.model';

export const DASHBOARD_WIDGET_REGISTRY: Record<DashboardWidgetId, DashboardWidgetDefinition> = {
  // --- Épica 1: Fundación ---
  ritual: {
    id: 'ritual',
    huCode: 'HU 1.2',
    epic: 'epic-1',
    title: 'Ritual Diario (Mis 10 Metas)',
    description: 'Resumen desplegable del agradecimiento y las 10 metas de hoy.',
    icon: 'flag',
    component: RitualWidgetComponent,
  },
  streak: {
    id: 'streak',
    huCode: 'HU 1.3',
    epic: 'epic-1',
    title: 'Racha Maestra',
    description: 'Contador de días consecutivos del ritual diario.',
    icon: 'local_fire_department',
    component: StreakWidgetComponent,
  },
  'ritual-history': {
    id: 'ritual-history',
    huCode: 'HU 1.4',
    epic: 'epic-1',
    title: 'Historial de Entradas',
    description: 'Navegá rápidamente por tus rituales pasados en modo lectura.',
    icon: 'history',
    component: RitualHistoryWidgetComponent,
  },
  focusmate: {
    id: 'focusmate',
    huCode: 'HU 1.5',
    epic: 'epic-1',
    title: 'Focusmate',
    description: 'Próximas sesiones de trabajo profundo y vinculación rápida.',
    icon: 'calendar_clock',
    component: FocusmateWidgetComponent,
  },

  // --- Épica 2: Rachas y Gamificación ---
  'habits-today': {
    id: 'habits-today',
    huCode: 'HU 2.1',
    epic: 'epic-2',
    title: 'Tracker de Hábitos',
    description: 'Check-in en un toque de tus hábitos individuales de hoy.',
    icon: 'bolt',
    component: HabitsTodayWidgetComponent,
  },
  trophies: {
    id: 'trophies',
    huCode: 'HU 2.2',
    epic: 'epic-2',
    title: 'Vitrina de Trofeos',
    description: 'Trofeos personalizables desbloqueados y en progreso.',
    icon: 'military_tech',
    component: TrophiesWidgetComponent,
  },
  domains: {
    id: 'domains',
    huCode: 'HU 2.3',
    epic: 'epic-2',
    title: 'Dominios de Excelencia',
    description: 'Balance de esfuerzo acumulado por cada dominio.',
    icon: 'radar',
    component: DomainsWidgetComponent,
  },
  'synergy-trophies': {
    id: 'synergy-trophies',
    huCode: 'HU 2.4',
    epic: 'epic-2',
    title: 'Trofeos de Sinergia',
    description: 'Seguimiento de logros compuestos entre varios hábitos.',
    icon: 'auto_awesome',
    component: SynergyTrophiesWidgetComponent,
  },

  // --- Épica 3: Retos Estratégicos ---
  challenges: {
    id: 'challenges',
    huCode: 'HU 3.1',
    epic: 'epic-3',
    title: 'Retos Estratégicos',
    description: 'Progreso porcentual de tus retos activos.',
    icon: 'emoji_events',
    component: ChallengesWidgetComponent,
  },
  'upcoming-deadlines': {
    id: 'upcoming-deadlines',
    huCode: 'HU 3.2',
    epic: 'epic-3',
    title: 'Hitos y Deadlines',
    description: 'Hitos próximos a vencer con completado en un toque.',
    icon: 'event_upcoming',
    component: UpcomingDeadlinesWidgetComponent,
  },

  // --- Épica 4: Dominio del Entorno ---
  'monthly-goals': {
    id: 'monthly-goals',
    huCode: 'HU 4.1',
    epic: 'epic-4',
    title: 'Panel de Metas Mensuales',
    description: 'Avance del mes y cambio rápido de estado de tus metas.',
    icon: 'calendar_view_month',
    component: MonthlyGoalsWidgetComponent,
  },
  finance: {
    id: 'finance',
    huCode: 'HU 4.2',
    epic: 'epic-4',
    title: 'Presupuesto y Equilibrio',
    description: 'Solvencia Verde/Rojo, balance neto y cobertura de gastos fijos.',
    icon: 'account_balance_wallet',
    component: BudgetWidgetComponent,
  },
  'daily-goals': {
    id: 'daily-goals',
    huCode: 'HU 4.3',
    epic: 'epic-4',
    title: 'Metas Diarias',
    description: 'Checklist interactivo de tus metas diarias vinculadas al mes.',
    icon: 'checklist',
    component: DailyGoalsWidgetComponent,
  },
  'goal-hierarchy': {
    id: 'goal-hierarchy',
    huCode: 'HU 4.4',
    epic: 'epic-4',
    title: 'Vista Jerárquica de Metas',
    description: 'Cobertura Anual → Mensual y alerta de metas anuales huérfanas.',
    icon: 'account_tree',
    component: GoalHierarchyWidgetComponent,
  },
  'focusmate-deep-work': {
    id: 'focusmate-deep-work',
    huCode: 'HU 4.5',
    epic: 'epic-4',
    title: 'Tiempo Deep Work en Metas',
    description: 'Horas de Focusmate acumuladas y distribuidas por meta anual.',
    icon: 'timer',
    component: FocusmateDeepWorkWidgetComponent,
  },
  'challenge-hours': {
    id: 'challenge-hours',
    huCode: 'HU 4.6',
    epic: 'epic-4',
    title: 'Retos: Metas y Horas',
    description: 'Horas híbridas (Focusmate + Manual) y avance por reto activo.',
    icon: 'schedule',
    component: ChallengeHoursWidgetComponent,
  },
  'habit-goal-sync': {
    id: 'habit-goal-sync',
    huCode: 'HU 4.7',
    epic: 'epic-4',
    title: 'Sincronía Metas ↔ Hábitos',
    description: 'Metas de hoy vinculadas a hábitos con auto-marcado de racha.',
    icon: 'sync',
    component: HabitGoalSyncWidgetComponent,
  },
  'goals-audit': {
    id: 'goals-audit',
    huCode: 'HU 4.8',
    epic: 'epic-4',
    title: 'Auditoría por Hábito y Dominio',
    description: 'Tasa de efectividad y metas cumplidas en los últimos 30 días.',
    icon: 'insights',
    component: GoalsAuditWidgetComponent,
  },

  // --- Épica 5: Entrenamiento ---
  'gym-biometrics': {
    id: 'gym-biometrics',
    huCode: 'HU 5.1',
    epic: 'epic-5',
    title: 'Entrenamiento · Biometría',
    description: 'Peso corporal, masa magra y multiplicador biométrico activo.',
    icon: 'accessibility_new',
    component: GymBiometricsWidgetComponent,
  },
  'gym-routines': {
    id: 'gym-routines',
    huCode: 'HU 5.2',
    epic: 'epic-5',
    title: 'Rutina Activa (2 Meses)',
    description: 'Ciclo vigente de 2 meses, días restantes y ejercicios configurados.',
    icon: 'calendar_month',
    component: GymRoutinesWidgetComponent,
  },
  'gym-training': {
    id: 'gym-training',
    huCode: 'HU 5.3',
    epic: 'epic-5',
    title: 'Entrenamiento y Racha',
    description: 'Acceso rápido a entrenar hoy y sincronización automática con la racha de Gym.',
    icon: 'fitness_center',
    component: GymTrainingWidgetComponent,
  },
  'gym-progress': {
    id: 'gym-progress',
    huCode: 'HU 5.4',
    epic: 'epic-5',
    title: 'Progreso Muscular',
    description: 'Nivel corporal total, XP acumulada y músculos activos esta semana.',
    icon: 'monitoring',
    component: GymProgressWidgetComponent,
  },

  // --- Épica 6: Ropero Virtual ---
  'wardrobe-catalog': {
    id: 'wardrobe-catalog',
    huCode: 'HU 6.1',
    epic: 'epic-6',
    title: 'Catálogo del Ropero',
    description: 'Galería rápida de prendas con filtros por categoría y disponibilidad.',
    icon: 'checkroom',
    component: WardrobeCatalogWidgetComponent,
  },
  'wardrobe-today': {
    id: 'wardrobe-today',
    huCode: 'HU 6.2',
    epic: 'epic-6',
    title: 'Outfit de Hoy',
    description: 'Previsualización del outfit planificado para hoy con acceso al Vestidor y Calendario.',
    icon: 'style',
    component: WardrobeTodayWidgetComponent,
  },
};

export const ALL_DASHBOARD_WIDGETS: readonly DashboardWidgetDefinition[] = Object.values(
  DASHBOARD_WIDGET_REGISTRY
);

export function isValidWidgetId(value: unknown): value is DashboardWidgetId {
  return typeof value === 'string' && value in DASHBOARD_WIDGET_REGISTRY;
}
