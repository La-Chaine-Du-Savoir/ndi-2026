import { Routes } from '@angular/router';

export const routes: Routes = [

  {
    path: 'landing',
    loadComponent: () =>
      import('./pages/landing/landing.component').then((m) => m.LandingComponent),
  },
  {
    path: 'viewer',
    loadComponent: () =>
      import('./features/viewer/viewer.component').then((module) => module.ViewerComponent),
  },
];
