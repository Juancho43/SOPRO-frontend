import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import {
  M3SplitButtonComponent,
  SplitButtonAction,
} from '../../../core/components/m3-split-button/m3-split-button.component';
import { DialogHelper } from '../../../core/helpers/dialog-helper';
import { ChallengeFormComponent } from '../../challenges/challenge-form/challenge-form.component';

@Component({
  selector: 'app-view',
  imports: [CommonModule, M3SplitButtonComponent],
  templateUrl: './view.html',
  styleUrl: './view.scss',
})
export class View {
  private router = inject(Router);
  private dialogHelper = inject(DialogHelper);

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
      label: 'Historial y Calendario',
      icon: 'calendar_month',
    },
  ];

  public financeActions: SplitButtonAction[] = [
    {
      id: 'overview',
      label: 'Resumen Financiero',
      icon: 'monitoring',
    },
  ];

  navigateToChallenges() {
    this.router.navigate(['/challenges']);
  }

  onChallengeActionSelected(action: SplitButtonAction) {
    if (action.id === 'create_new') {
      this.dialogHelper.open(ChallengeFormComponent, {
        data: { mode: 'create' },
      });
    } else {
      this.router.navigate(['/challenges']);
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
      this.router.navigate(['/streaks/compound-trophies']);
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
    } else {
      this.router.navigate(['/rituals']);
    }
  }

  navigateToFinances() {
    this.router.navigate(['/finances']);
  }

  onFinanceActionSelected(action: SplitButtonAction) {
    this.router.navigate(['/finances']);
  }
}
