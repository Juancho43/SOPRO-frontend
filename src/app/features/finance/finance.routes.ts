import { Routes } from '@angular/router';
import { View } from './view/view';

export const FINANCE_ROUTES: Routes = [
  {
    path: '',
    component: View,
    children: [
      {
        path: '',
        redirectTo: 'budget',
        pathMatch: 'full',
      },
      {
        path: 'budget',
        loadComponent: () =>
          import('./budget-panel/budget-panel.component').then(
            (m) => m.BudgetPanelComponent
          ),
        title: 'SOP - Presupuesto y Equilibrio',
      },
      {
        path: 'goals',
        loadComponent: () =>
          import('./monthly-goals/monthly-goals.component').then(
            (m) => m.MonthlyGoalsComponent
          ),
        title: 'SOP - Metas Mensuales',
      },
    ],
  },
];
