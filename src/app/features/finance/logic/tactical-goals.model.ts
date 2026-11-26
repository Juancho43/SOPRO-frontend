import { MonthlyGoalStatus } from './finance.model';

// --- HU 4.3: Metas Diarias (contrato backend snake_case) ---
export interface DailyGoal {
  id: string;
  user_id: string;
  date: string; // "YYYY-MM-DD"
  title: string;
  monthly_goal_id?: string | null;
  monthly_goal_title?: string;
  monthly_goal_status?: MonthlyGoalStatus;
  is_completed: boolean;
  completed_at?: string | null;
  order_index: number;
  total_focus_minutes: number;
  created_at: string;
  updated_at: string;
}

export interface CreateDailyGoalDto {
  date: string;
  title: string;
  monthly_goal_id?: string;
  order_index?: number;
}

export interface UpdateDailyGoalDto {
  title?: string;
  date?: string;
  monthly_goal_id?: string;
  clear_monthly_goal?: boolean;
  order_index?: number;
}

export interface MonthlyGoalDailyProgress {
  monthlyGoalId: string;
  totalTasks: number;
  completedTasks: number;
  completionPercentage: number;
}

export interface ToggleDailyGoalResponse {
  daily_goal: DailyGoal;
  monthly_goal_progress?: {
    monthly_goal_id: string;
    total_tasks: number;
    completed_tasks: number;
    completion_percentage: number;
  };
}

export interface DailyGoalViewModel {
  id: string;
  userId: string;
  date: string;
  title: string;
  monthlyGoalId?: string;
  monthlyGoalTitle?: string;
  monthlyGoalColor?: string;
  isCompleted: boolean;
  completedAt?: string;
  orderIndex: number;
  totalMinutes: number;
  totalHoursFormatted: string;
}

// --- HU 4.4: Vista Jerárquica de Metas (contrato backend snake_case) ---
export type HierarchyStatusFilter = 'ALL' | MonthlyGoalStatus;

export interface HierarchyDailyGoalApi {
  id: string;
  title: string;
  date: string;
  is_completed: boolean;
  total_focus_minutes: number;
}

export interface HierarchyMonthlyGoalApi {
  id: string;
  title: string;
  status: MonthlyGoalStatus;
  month: number;
  year: number;
  total_focus_minutes: number;
  daily_goals_summary: {
    total: number;
    completed: number;
  };
  daily_goals: HierarchyDailyGoalApi[];
}

export interface GoalHierarchyNodeApi {
  annual_goal_id: string;
  annual_goal_title: string;
  order_index: number;
  has_coverage: boolean;
  completion_percentage: number;
  total_focus_minutes: number;
  active_challenge?: {
    id: string;
    title: string;
    end_date: string;
    progress_percentage: number;
  } | null;
  monthly_goals: HierarchyMonthlyGoalApi[];
}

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
export interface LinkFocusmateSessionRequest {
  daily_goal_ids: string[];
  session_date: string;
  session_duration_minutes: number;
  status: 'booked' | 'completed' | 'cancelled';
}

export interface LinkFocusmateSessionResponse {
  success: boolean;
  focusmate_session_id: string;
  linked_daily_goals: string[];
}

export interface DailyGoalTimeStats {
  daily_goal_id: string;
  daily_goal_title: string;
  date: string;
  monthly_goal_id?: string | null;
  annual_goal_id?: string | null;
  total_minutes: number;
  total_hours_formatted: string;
  session_count: number;
}

export interface FocusmateTimeStatsResponse {
  from: string;
  to: string;
  daily_stats: DailyGoalTimeStats[];
  rollup_by_monthly_goal: unknown[];
  rollup_by_annual_goal: unknown[];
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
