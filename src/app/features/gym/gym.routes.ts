import { Routes } from '@angular/router';
import { GymShellComponent } from './gym-shell/gym-shell.component';

export const GYM_ROUTES: Routes = [
  {
    path: '',
    component: GymShellComponent,
    children: [
      {
        path: '',
        redirectTo: 'progress',
        pathMatch: 'full',
      },
      {
        path: 'progress',
        loadComponent: () =>
          import('./progress-panel/progress-panel.component').then(
            (m) => m.ProgressPanelComponent
          ),
        title: 'SOPRO - Progreso Muscular',
      },
      {
        path: 'train',
        loadComponent: () =>
          import('./training-panel/training-panel.component').then(
            (m) => m.TrainingPanelComponent
          ),
        title: 'SOPRO - Registrar Entrenamiento',
      },
      {
        path: 'history',
        loadComponent: () =>
          import('./training-history/training-history.component').then(
            (m) => m.TrainingHistoryComponent
          ),
        title: 'SOPRO - Historial de Entrenamientos',
      },
      {
        path: 'routines',
        loadComponent: () =>
          import('./routines-panel/routines-panel.component').then(
            (m) => m.RoutinesPanelComponent
          ),
        title: 'SOPRO - Rutinas de Entrenamiento',
      },
      {
        path: 'biometrics',
        loadComponent: () =>
          import('./biometrics-panel/biometrics-panel.component').then(
            (m) => m.BiometricsPanelComponent
          ),
        title: 'SOPRO - Perfil Biométrico',
      },
    ],
  },
];
