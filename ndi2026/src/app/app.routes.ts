import { Routes } from '@angular/router';

export const routes: Routes = [
  // Exemple : si votre collègue a mis le musée 3D sur l'accueil
  {
    path: 'landing',
    loadComponent: () =>
      import('./pages/landing/landing.component').then((m) => m.LandingComponent),
  },
];