import { Injectable } from '@angular/core';
import {
  BudgetItem,
  BudgetOverview,
  CreateBudgetItemDto,
  CreateMonthlyGoalDto,
  MonthlyGoal,
  MonthlyGoalStatus,
  UpdateBudgetItemDto,
  UpdateMonthlyGoalDto,
} from './finance.model';
import {
  calculateBudgetSummary,
  getCurrentPeriod,
  roundMoney,
  shiftMonth,
} from './finance-engine';

interface FinancePersistedState {
  goals: MonthlyGoal[];
  budgetItems: BudgetItem[];
}

const STORAGE_KEY = 'sopro_epic4_finance_fallback_v1';
const DEMO_USER_ID = 'local-player';

function createId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

function buildInitialState(): FinancePersistedState {
  const now = new Date();
  const nowIso = now.toISOString();
  const current = getCurrentPeriod(now);
  const previous = shiftMonth(current, -1);

  const goals: MonthlyGoal[] = [
    {
      id: 'mg-cur-1',
      user_id: DEMO_USER_ID,
      year: current.year,
      month: current.month,
      title: 'Completar Épica 4 del SOP (Finanzas y Metas)',
      description: 'Integrar panel táctico mensual y punto de equilibrio en frontend + desktop.',
      annual_goal_reference_id: '1',
      status: 'IN_PROGRESS',
      achieved_at: null,
      created_at: nowIso,
      updated_at: nowIso,
    },
    {
      id: 'mg-cur-2',
      user_id: DEMO_USER_ID,
      year: current.year,
      month: current.month,
      title: 'Sostener racha de 30 días de Ritual Diario',
      description: 'Escribir gratitud y las 10 metas cada mañana sin excepciones.',
      annual_goal_reference_id: '2',
      status: 'ACHIEVED',
      achieved_at: nowIso,
      created_at: nowIso,
      updated_at: nowIso,
    },
    {
      id: 'mg-cur-3',
      user_id: DEMO_USER_ID,
      year: current.year,
      month: current.month,
      title: 'Ahorrar 20% de los ingresos netos del mes',
      description: 'Separar fondo operativo apenas cierren los pagos fijos.',
      annual_goal_reference_id: '4',
      status: 'PENDING',
      achieved_at: null,
      created_at: nowIso,
      updated_at: nowIso,
    },
    {
      id: 'mg-prev-1',
      user_id: DEMO_USER_ID,
      year: previous.year,
      month: previous.month,
      title: 'Desplegar backend en Go con soporte SQLite',
      description: 'Empaquetar sidecar para la app de escritorio Tauri.',
      annual_goal_reference_id: '1',
      status: 'ACHIEVED',
      achieved_at: nowIso,
      created_at: nowIso,
      updated_at: nowIso,
    },
    {
      id: 'mg-prev-2',
      user_id: DEMO_USER_ID,
      year: previous.year,
      month: previous.month,
      title: 'Entrenar 4 veces por semana durante todo el mes',
      description: 'Cumplir el split de fuerza y registrar cada sesión.',
      annual_goal_reference_id: '3',
      status: 'ACHIEVED',
      achieved_at: nowIso,
      created_at: nowIso,
      updated_at: nowIso,
    },
  ];

  const budgetItems: BudgetItem[] = [
    {
      id: 'bi-cur-1',
      user_id: DEMO_USER_ID,
      year: current.year,
      month: current.month,
      type: 'INCOME',
      expense_category: null,
      concept: 'Ingreso Principal',
      amount: 650000,
      currency: 'ARS',
      created_at: nowIso,
    },
    {
      id: 'bi-cur-2',
      user_id: DEMO_USER_ID,
      year: current.year,
      month: current.month,
      type: 'INCOME',
      expense_category: null,
      concept: 'Consultoría / Freelance',
      amount: 180000,
      currency: 'ARS',
      created_at: nowIso,
    },
    {
      id: 'bi-cur-3',
      user_id: DEMO_USER_ID,
      year: current.year,
      month: current.month,
      type: 'EXPENSE',
      expense_category: 'FIXED',
      concept: 'Alquiler y expensas',
      amount: 320000,
      currency: 'ARS',
      created_at: nowIso,
    },
    {
      id: 'bi-cur-4',
      user_id: DEMO_USER_ID,
      year: current.year,
      month: current.month,
      type: 'EXPENSE',
      expense_category: 'FIXED',
      concept: 'Gimnasio (GYM)',
      amount: 40000,
      currency: 'ARS',
      created_at: nowIso,
    },
    {
      id: 'bi-cur-5',
      user_id: DEMO_USER_ID,
      year: current.year,
      month: current.month,
      type: 'EXPENSE',
      expense_category: 'FIXED',
      concept: 'Focusmate + Servidores',
      amount: 47000,
      currency: 'ARS',
      created_at: nowIso,
    },
    {
      id: 'bi-cur-6',
      user_id: DEMO_USER_ID,
      year: current.year,
      month: current.month,
      type: 'EXPENSE',
      expense_category: 'VARIABLE',
      concept: 'Peluquería',
      amount: 20000,
      currency: 'ARS',
      created_at: nowIso,
    },
    {
      id: 'bi-cur-7',
      user_id: DEMO_USER_ID,
      year: current.year,
      month: current.month,
      type: 'EXPENSE',
      expense_category: 'VARIABLE',
      concept: 'Indumentaria y salidas',
      amount: 68000,
      currency: 'ARS',
      created_at: nowIso,
    },
    // Mes anterior (para probar navegación histórica)
    {
      id: 'bi-prev-1',
      user_id: DEMO_USER_ID,
      year: previous.year,
      month: previous.month,
      type: 'INCOME',
      expense_category: null,
      concept: 'Ingreso Principal',
      amount: 620000,
      currency: 'ARS',
      created_at: nowIso,
    },
    {
      id: 'bi-prev-2',
      user_id: DEMO_USER_ID,
      year: previous.year,
      month: previous.month,
      type: 'EXPENSE',
      expense_category: 'FIXED',
      concept: 'Alquiler y servicios',
      amount: 310000,
      currency: 'ARS',
      created_at: nowIso,
    },
    {
      id: 'bi-prev-3',
      user_id: DEMO_USER_ID,
      year: previous.year,
      month: previous.month,
      type: 'EXPENSE',
      expense_category: 'FIXED',
      concept: 'Gimnasio + Focusmate',
      amount: 60000,
      currency: 'ARS',
      created_at: nowIso,
    },
  ];

  return { goals, budgetItems };
}

@Injectable({
  providedIn: 'root',
})
export class FinanceMockStore {
  private loadState(): FinancePersistedState {
    try {
      const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(STORAGE_KEY) : null;
      if (raw) {
        const parsed = JSON.parse(raw) as FinancePersistedState;
        if (Array.isArray(parsed?.goals) && Array.isArray(parsed?.budgetItems)) {
          return parsed;
        }
      }
    } catch {
      // Ignorar errores de almacenamiento o JSON corrupto
    }
    const fresh = buildInitialState();
    this.saveState(fresh);
    return fresh;
  }

  private saveState(state: FinancePersistedState): void {
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      }
    } catch {
      // Ignorar errores de cuota
    }
  }

  public resetDemo(): void {
    this.saveState(buildInitialState());
  }

  // --- HU 4.1: Metas Mensuales ---
  public listMonthlyGoals(year: number, month: number): MonthlyGoal[] {
    return this.loadState().goals.filter((g) => g.year === year && g.month === month);
  }

  public createMonthlyGoal(dto: CreateMonthlyGoalDto): MonthlyGoal {
    const state = this.loadState();
    const nowIso = new Date().toISOString();
    const goal: MonthlyGoal = {
      id: createId('mg'),
      user_id: DEMO_USER_ID,
      year: dto.year,
      month: dto.month,
      title: dto.title.trim(),
      description: dto.description?.trim() || '',
      annual_goal_reference_id: dto.annual_goal_reference_id || null,
      status: 'PENDING',
      achieved_at: null,
      created_at: nowIso,
      updated_at: nowIso,
    };
    state.goals = [goal, ...state.goals];
    this.saveState(state);
    return goal;
  }

  public updateMonthlyGoal(id: string, dto: UpdateMonthlyGoalDto): MonthlyGoal {
    const state = this.loadState();
    const nowIso = new Date().toISOString();
    const index = state.goals.findIndex((g) => g.id === id);
    if (index === -1) {
      throw new Error('Meta mensual no encontrada');
    }
    const updated: MonthlyGoal = {
      ...state.goals[index],
      title: dto.title.trim(),
      description: dto.description?.trim() ?? state.goals[index].description,
      annual_goal_reference_id:
        dto.annual_goal_reference_id !== undefined
          ? dto.annual_goal_reference_id
          : state.goals[index].annual_goal_reference_id,
      updated_at: nowIso,
    };
    state.goals[index] = updated;
    this.saveState(state);
    return updated;
  }

  public updateMonthlyGoalStatus(id: string, status: MonthlyGoalStatus): MonthlyGoal {
    const state = this.loadState();
    const nowIso = new Date().toISOString();
    const index = state.goals.findIndex((g) => g.id === id);
    if (index === -1) {
      throw new Error('Meta mensual no encontrada');
    }
    const updated: MonthlyGoal = {
      ...state.goals[index],
      status,
      achieved_at: status === 'ACHIEVED' ? nowIso : null,
      updated_at: nowIso,
    };
    state.goals[index] = updated;
    this.saveState(state);
    return updated;
  }

  public deleteMonthlyGoal(id: string): void {
    const state = this.loadState();
    state.goals = state.goals.filter((g) => g.id !== id);
    this.saveState(state);
  }

  // --- HU 4.2: Presupuesto Mensual ---
  public getMonthlyBudget(year: number, month: number): BudgetOverview {
    const items = this.loadState().budgetItems.filter(
      (item) => item.year === year && item.month === month
    );
    const summary = calculateBudgetSummary(items, year, month);
    return {
      ...summary,
      items,
      summary,
    };
  }

  public createBudgetItem(dto: CreateBudgetItemDto): BudgetItem {
    const state = this.loadState();
    const nowIso = new Date().toISOString();
    const item: BudgetItem = {
      id: createId('bi'),
      user_id: DEMO_USER_ID,
      year: dto.year,
      month: dto.month,
      type: dto.type,
      expense_category: dto.type === 'EXPENSE' ? (dto.expense_category ?? 'FIXED') : null,
      concept: dto.concept.trim(),
      amount: roundMoney(Math.max(0, dto.amount)),
      currency: dto.currency || 'ARS',
      created_at: nowIso,
      updated_at: nowIso,
    };
    state.budgetItems = [item, ...state.budgetItems];
    this.saveState(state);
    return item;
  }

  public updateBudgetItem(id: string, dto: UpdateBudgetItemDto): BudgetItem {
    const state = this.loadState();
    const nowIso = new Date().toISOString();
    const index = state.budgetItems.findIndex((item) => item.id === id);
    if (index === -1) {
      throw new Error('Partida presupuestaria no encontrada');
    }
    const existing = state.budgetItems[index];
    const nextType = dto.type ?? existing.type;
    const updated: BudgetItem = {
      ...existing,
      type: nextType,
      expense_category:
        nextType === 'INCOME'
          ? null
          : (dto.expense_category ?? existing.expense_category ?? 'FIXED'),
      concept: dto.concept !== undefined ? dto.concept.trim() : existing.concept,
      amount: dto.amount !== undefined ? roundMoney(Math.max(0, dto.amount)) : existing.amount,
      currency: dto.currency ?? existing.currency,
      updated_at: nowIso,
    };
    state.budgetItems[index] = updated;
    this.saveState(state);
    return updated;
  }

  public deleteBudgetItem(id: string): void {
    const state = this.loadState();
    state.budgetItems = state.budgetItems.filter((item) => item.id !== id);
    this.saveState(state);
  }
}
