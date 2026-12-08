import { Routes } from '@angular/router';
import { authGuard } from './features/login/logic/auth-guard';
import { GuestGuard } from './features/login/logic/guest-guard';
import { FocusLayout } from './core/focus-layout/focus-layout';
import { MainLayout } from './core/main-layout/main-layout';

export const routes: Routes = [
  {
    path: '',
    redirectTo: 'home',
    pathMatch: 'full',
  },
  {
    path: '',
    component: FocusLayout,
    children: [
      {
        path: 'login',
        canActivate: [GuestGuard],
        loadComponent: () => import('./features/login/login').then((m) => m.Login),
      },
      {
        path: 'rituals/form',
        canActivate: [authGuard],
        loadComponent: () =>
          import('./features/rituals/ritual-form/ritual-form').then((m) => m.RitualForm),
      },
      {
        path: 'streaks/celebration',
        canActivate: [authGuard],
        loadComponent: () =>
          import('./features/streak/streak-celebration/streak-celebration').then(
            (m) => m.StreakCelebration
          ),
      },
    ],
  },
  {
    path: '',
    component: MainLayout,
    children: [
      {
        path: 'home',
        loadComponent: () => import('./features/dashboard/dashboard').then((m) => m.Dashboard),
        canActivate: [authGuard],
      },
      {
        path: 'rituals',
        canActivate: [authGuard],
        loadChildren: () =>
          import('./features/rituals/rituals.routes').then((m) => m.RITUALS_ROUTES),
      },
      {
        path: 'streaks',
        canActivate: [authGuard],
        loadChildren: () =>
          import('./features/streak/streak.routes').then((m) => m.STREAKS_ROUTES),
      },
      {
        path: 'challenges',
        canActivate: [authGuard],
        loadChildren: () =>
          import('./features/challenges/challenges.routes').then((m) => m.CHALLENGES_ROUTES),
      },
      {
        path: 'finances',
        canActivate: [authGuard],
        loadChildren: () =>
          import('./features/finance/finance.routes').then((m) => m.FINANCE_ROUTES),
      },
      {
        path: 'gym',
        canActivate: [authGuard],
        loadChildren: () =>
          import('./features/gym/gym.routes').then((m) => m.GYM_ROUTES),
      },
      {
        path: 'wardrobe',
        canActivate: [authGuard],
        loadChildren: () =>
          import('./features/wardrobe/wardrobe.routes').then((m) => m.WARDROBE_ROUTES),
      },
      {
        path: 'menu',
        canActivate: [authGuard],
        loadComponent: () => import('./features/menu/view/view').then((m) => m.View),
      },
    ],
  },
  {
    path: '**',
    redirectTo: 'home',
  },
];
