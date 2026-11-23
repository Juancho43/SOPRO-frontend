import { Routes } from '@angular/router';
import { View } from './view/view';

export const RITUALS_ROUTES: Routes = [
  {
    path: '',
    component: View,
    children: [
      {
        path: '',
        redirectTo: 'ritual',
        pathMatch: 'full',
      },
      {
        path: 'ritual',
        loadComponent: () =>
          import('./calendar/calendar').then((m) => m.CalendarComponent),
        title: 'SOP - Ritual Histórico',
      },
      {
        path: 'goals',
        loadComponent: () =>
          import('./monthly-goals-tab/monthly-goals-tab.component').then(
            (m) => m.MonthlyGoalsTabComponent
          ),
        title: 'SOP - Metas del Mes',
      },
    ],
  },
];
