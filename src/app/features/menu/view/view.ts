import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import {
  M3SplitButtonComponent,
  SplitButtonAction,
} from '../../../core/components/m3-split-button/m3-split-button.component';
import { DialogHelper } from '../../../core/helpers/dialog-helper';
import { ChallengeFormComponent } from '../../challenges/challenge-form/challenge-form.component';
import { BudgetItemFormComponent } from '../../finance/budget-item-form/budget-item-form.component';
import { MonthlyGoalFormComponent } from '../../finance/monthly-goal-form/monthly-goal-form.component';

@Component({
  selector: 'app-view',
  imports: [CommonModule, M3SplitButtonComponent],
  templateUrl: './view.html',
  styleUrl: './view.scss',
})
export class View {
  private router = inject(Router);
  private dialogHelper = inject(DialogHelper);

  public wardrobeActions: SplitButtonAction[] = [
    {
      id: 'catalog',
      label: 'Catálogo de Prendas',
      icon: 'checkroom',
    },
    {
      id: 'studio',
      label: 'Vestidor Interactivo',
      icon: 'style',
    },
    {
      id: 'calendar',
      label: 'Calendario Semanal',
      icon: 'calendar_month',
    },
    {
      id: 'wishlist',
      label: 'Lista de Deseados',
      icon: 'shopping_bag',
    },
  ];

  public gymActions: SplitButtonAction[] = [
    {
      id: 'biometrics',
      label: 'Perfil Biométrico',
      icon: 'accessibility_new',
    },
    {
      id: 'routines',
      label: 'Rutinas (2 Meses)',
      icon: 'calendar_month',
    },
    {
      id: 'train',
      label: 'Registrar Entrenamiento',
      icon: 'fitness_center',
    },
    {
      id: 'progress',
      label: 'Progreso Muscular',
      icon: 'monitoring',
    },
  ];

  public challengeActions: SplitButtonAction[] = [
    {
      id: 'view_all',
      label: 'Ver todos los retos',
      icon: 'format_list_bulleted',
    },
    {
      id: 'create_new',
      label: 'Crear nuevo reto',
      icon: 'add_task',
    },
    {
      id: 'active_sprints',
      label: 'Sprints activos',
      icon: 'bolt',
    },
  ];

  public streakActions: SplitButtonAction[] = [
    {
      id: 'habits',
      label: 'Ver Hábitos',
      icon: 'check_circle',
    },
    {
      id: 'domains',
      label: 'Balance de Dominios',
      icon: 'pie_chart',
    },
    {
      id: 'trophies',
      label: 'Vitrina de Trofeos',
      icon: 'emoji_events',
    },
    {
      id: 'compound',
      label: 'Trofeos de Sinergia',
      icon: 'military_tech',
    },
  ];

  public ritualActions: SplitButtonAction[] = [
    {
      id: 'today',
      label: 'Completar Ritual de Hoy',
      icon: 'edit_calendar',
    },
    {
      id: 'calendar',
      label: 'Historial de Rituales',
      icon: 'calendar_month',
    },
    {
      id: 'goals',
      label: 'Metas del Mes',
      icon: 'track_changes',
    },
    {
      id: 'new_monthly_goal',
      label: 'Nueva Meta Mensual',
      icon: 'add_task',
    },
  ];

  public financeActions: SplitButtonAction[] = [
    {
      id: 'budget',
      label: 'Presupuesto y Equilibrio',
      icon: 'monitoring',
    },
    {
      id: 'new_budget_item',
      label: 'Registrar Partida',
      icon: 'add_card',
    },
  ];

  navigateToWardrobe() {
    this.router.navigate(['/wardrobe/catalog']);
  }

  onWardrobeActionSelected(action: SplitButtonAction) {
    if (action.id === 'studio') {
      this.router.navigate(['/wardrobe/studio']);
    } else if (action.id === 'calendar') {
      this.router.navigate(['/wardrobe/calendar']);
    } else if (action.id === 'wishlist') {
      this.router.navigate(['/wardrobe/wishlist']);
    } else {
      this.router.navigate(['/wardrobe/catalog']);
    }
  }

  navigateToGym() {
    this.router.navigate(['/gym']);
  }

  onGymActionSelected(action: SplitButtonAction) {
    if (action.id === 'biometrics') {
      this.router.navigate(['/gym/biometrics']);
    } else if (action.id === 'routines') {
      this.router.navigate(['/gym/routines']);
    } else if (action.id === 'train') {
      this.router.navigate(['/gym/train']);
    } else if (action.id === 'progress') {
      this.router.navigate(['/gym/progress']);
    } else {
      this.router.navigate(['/gym']);
    }
  }

  navigateToChallenges() {
    this.router.navigate(['/challenges']);
  }

  onChallengeActionSelected(action: SplitButtonAction) {
    if (action.id === 'create_new') {
      this.dialogHelper.open(ChallengeFormComponent, {
        data: { mode: 'create' },
      });
    } else if (action.id === 'active_sprints') {
      this.router.navigate(['/challenges'], { queryParams: { status: 'ACTIVE' } });
    } else {
      this.router.navigate(['/challenges'], { queryParams: { status: 'ALL' } });
    }
  }

  navigateToHabits() {
    this.router.navigate(['/streaks/habits']);
  }

  onStreakActionSelected(action: SplitButtonAction) {
    if (action.id === 'domains') {
      this.router.navigate(['/streaks/domains']);
    } else if (action.id === 'trophies') {
      this.router.navigate(['/streaks/trophies']);
    } else if (action.id === 'compound') {
      this.router.navigate(['/streaks/trophies'], { queryParams: { filter: 'synergies' } });
    } else {
      this.router.navigate(['/streaks/habits']);
    }
  }

  navigateToRituals() {
    this.router.navigate(['/rituals']);
  }

  onRitualActionSelected(action: SplitButtonAction) {
    if (action.id === 'today') {
      this.router.navigate(['/rituals/form']);
    } else if (action.id === 'goals') {
      this.router.navigate(['/rituals/goals']);
    } else if (action.id === 'new_monthly_goal') {
      this.dialogHelper.open(MonthlyGoalFormComponent, {
        data: { mode: 'create' },
      });
    } else {
      this.router.navigate(['/rituals/ritual']);
    }
  }

  navigateToFinances() {
    this.router.navigate(['/finances/budget']);
  }

  onFinanceActionSelected(action: SplitButtonAction) {
    if (action.id === 'new_budget_item') {
      this.dialogHelper.open(BudgetItemFormComponent, {
        data: { mode: 'create', defaultType: 'EXPENSE' },
      });
    } else {
      this.router.navigate(['/finances/budget']);
    }
  }
}
