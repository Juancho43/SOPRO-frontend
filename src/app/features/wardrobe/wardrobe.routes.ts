import { Routes } from '@angular/router';
import { WardrobeShellComponent } from './wardrobe-shell/wardrobe-shell.component';

export const WARDROBE_ROUTES: Routes = [
  {
    path: '',
    component: WardrobeShellComponent,
    children: [
      {
        path: '',
        redirectTo: 'catalog',
        pathMatch: 'full',
      },
      {
        path: 'catalog',
        loadComponent: () =>
          import('./catalog-panel/catalog-panel.component').then((m) => m.CatalogPanelComponent),
      },
      {
        path: 'studio',
        loadComponent: () =>
          import('./studio-panel/studio-panel.component').then((m) => m.StudioPanelComponent),
      },
      {
        path: 'calendar',
        loadComponent: () =>
          import('./calendar-panel/calendar-panel.component').then((m) => m.CalendarPanelComponent),
      },
      {
        path: 'wishlist',
        loadComponent: () =>
          import('./wishlist-panel/wishlist-panel.component').then((m) => m.WishlistPanelComponent),
      },
    ],
  },
];
