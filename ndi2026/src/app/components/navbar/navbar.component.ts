import { Component, inject, signal } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { MuseumService } from '../../services/museum.service';

interface NavLink {
  path: string;
  label: string;
  loreLabel: string;
  exact?: boolean;
  beta?: boolean;
}

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [RouterLink, RouterLinkActive],
  templateUrl: './navbar.component.html',
})
export class NavbarComponent {
  readonly museumService = inject(MuseumService);
  readonly mobileMenuOpen = signal(false);

  readonly links: NavLink[] = [
    { path: '/', label: 'Accueil', loreLabel: 'Hall', exact: true },
    { path: '/landing', label: 'L’Exposition', loreLabel: 'Dossiers' },
    { path: '/viewer', label: 'Viewer 3D', loreLabel: 'Pièces à conviction' },
    { path: '/tcg', label: 'TCG', loreLabel: 'Cartes', beta: true },
  ];

  toggleMobileMenu(): void {
    this.mobileMenuOpen.update((v) => !v);
  }

  closeMobileMenu(): void {
    this.mobileMenuOpen.set(false);
  }
}
