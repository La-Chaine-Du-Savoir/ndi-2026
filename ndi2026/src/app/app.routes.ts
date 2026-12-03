import { Routes } from '@angular/router';

export const routes: Routes = [
  // Exemple : si votre collègue a mis le musée 3D sur l'accueil
  // { path: '', component: MuseumCanvasComponent },
  // { path: 'landing', loadComponent: () => import('./pages/landing/landing.component').then(m => m.LandingComponent) },
  {
    path: 'viewer',
    loadComponent: () =>
      import('./features/viewer/viewer.component').then((module) => module.ViewerComponent),
  },
];
