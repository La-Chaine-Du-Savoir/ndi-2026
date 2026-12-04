import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./pages/landing/landing.component').then((m) => m.LandingComponent),
  },
  { path: 'landing', redirectTo: '', pathMatch: 'full' },
  {
    path: 'viewer',
    loadComponent: () =>
      import('./features/viewer/viewer.component').then((module) => module.ViewerComponent),
  },
  {
    path: 'tcg',
    loadComponent: () => import('./features/tcg/tcg.component').then((m) => m.TcgComponent),
  },
];
