import { MonthlyGoalStatus } from './finance.model';

// --- HU 4.3: Metas Diarias Vinculadas a Metas Mensuales ---
export interface DailyGoal {
  id: string;
  userId: string;
  date: string; // "YYYY-MM-DD"
  title: string;
  monthlyGoalId?: string;
  isCompleted: boolean;
  completedAt?: string;
  orderIndex: number;
  createdAt: string;
  updatedAt: string;
}

export interface CreateDailyGoalDto {
  date: string;
  title: string;
  monthlyGoalId?: string;
}

export interface UpdateDailyGoalDto {
  title?: string;
  monthlyGoalId?: string | null;
}

export interface MonthlyGoalDailyProgress {
  monthlyGoalId: string;
  totalTasks: number;
  completedTasks: number;
  completionPercentage: number;
}

export interface ToggleDailyGoalResponse {
  dailyGoal: DailyGoal;
  monthlyGoalProgress?: MonthlyGoalDailyProgress;
}

export interface DailyGoalViewModel extends DailyGoal {
  monthlyGoalTitle?: string;
  monthlyGoalColor?: string;
  totalMinutes: number;
  totalHoursFormatted: string;
  sessionCount: number;
}

// --- HU 4.4: Vista Jerárquica de Metas (Anual, Mensual, Diaria) ---
export type HierarchyStatusFilter = 'ALL' | MonthlyGoalStatus;

export interface HierarchyDailyGoalItem {
  id: string;
  title: string;
  date: string;
  isCompleted: boolean;
  totalMinutes: number;
  totalHoursFormatted: string;
}

export interface HierarchyMonthlyGoalItem {
  id: string;
  title: string;
  status: MonthlyGoalStatus;
  month: number;
  year: number;
  dailyGoalsSummary: {
    total: number;
    completed: number;
    percentage: number;
  };
  totalMinutes: number;
  totalHoursFormatted: string;
  dailyGoals: HierarchyDailyGoalItem[];
}

export interface GoalHierarchyNode {
  annualGoalId: string;
  annualGoalTitle: string;
  orderIndex: number;
  activeChallenge?: {
    id: string;
    title: string;
    endDate: string;
    progressPercentage: number;
  };
  isOrphan: boolean;
  completionPercentage: number;
  totalMinutes: number;
  totalHoursFormatted: string;
  monthlyGoals: HierarchyMonthlyGoalItem[];
}

// --- HU 4.5: Vinculación de Metas Diarias con Focusmate ---
export interface FocusmateDailyGoalLink {
  id: string;
  userId: string;
  focusmateSessionId: string;
  dailyGoalId: string;
  sessionDurationMinutes: number;
  sessionDate: string; // "YYYY-MM-DD"
  status: 'booked' | 'completed' | 'cancelled';
  createdAt: string;
}

export interface DailyGoalTimeStats {
  dailyGoalId: string;
  dailyGoalTitle: string;
  date: string;
  monthlyGoalId?: string;
  annualGoalId?: string;
  totalMinutes: number;
  totalHoursFormatted: string;
  sessionCount: number;
}

export interface AnnualGoalTimeRollup {
  annualGoalId: string;
  annualGoalTitle: string;
  totalMinutes: number;
  totalHoursFormatted: string;
  sessionCount: number;
}

export interface FocusmateStatsResponse {
  dailyStats: DailyGoalTimeStats[];
  rollupByAnnualGoal: AnnualGoalTimeRollup[];
  totalDeepWorkMinutes: number;
  totalDeepWorkFormatted: string;
}

export interface LinkFocusmateSessionResponse {
  success: boolean;
  linkedDailyGoals: string[];
}

const MONTHLY_GOAL_PALETTE = [
  '#4f6bed',
  '#0d9488',
  '#d97706',
  '#9333ea',
  '#e11d48',
  '#0284c7',
] as const;

export function getMonthlyGoalColor(monthlyGoalId: string): string {
  let hash = 0;
  for (let i = 0; i < monthlyGoalId.length; i++) {
    hash = (hash * 31 + monthlyGoalId.charCodeAt(i)) >>> 0;
  }
  return MONTHLY_GOAL_PALETTE[hash % MONTHLY_GOAL_PALETTE.length];
}

export function formatMinutesToDuration(minutes: number): string {
  const safe = Math.max(0, Math.round(minutes));
  if (safe === 0) return '0m';
  const hrs = Math.floor(safe / 60);
  const mins = safe % 60;
  if (hrs === 0) return `${mins}m`;
  if (mins === 0) return `${hrs}h`;
  return `${hrs}h ${mins}m`;
}
