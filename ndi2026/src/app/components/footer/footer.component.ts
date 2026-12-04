import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MuseumService } from '../../services/museum.service';

interface TeamMember {
  name: string;
  role: string;
  linkedin: string; // URL complète du profil
}

/** ✏️ Remplacez par vos vrais noms, rôles et liens LinkedIn */
const TEAM: TeamMember[] = [
  { name: 'ARGAILLOT Antoine', role: 'Three.js & Lore', linkedin: 'https://www.linkedin.com/in/antoine-argaillot/' },
  { name: 'CUENCA Corentin', role: 'Modélisateur 3D', linkedin: 'https://www.linkedin.com/in/corentin-cuenca/' },
  { name: 'FERRACUTI Filippo', role: 'Illustrations, TCG & Lore', linkedin: 'https://www.linkedin.com/in/filippo-ferracuti/' },
  { name: 'FRANÇOIS Norman', role: 'Minimalisation image Docker', linkedin: 'https://www.linkedin.com/in/norman-francois/' },
  { name: 'SCOTO DI SUOCCIO Thibaut', role: 'Front, TCG & Lore', linkedin: 'https://www.linkedin.com/in/thibaut-scoto-di-suoccio/' },
];

@Component({
  selector: 'app-footer',
  standalone: true,
  imports: [RouterLink],
  template: `
    <footer
      class="border-t border-mist/10 bg-abyss text-mist transition-colors duration-500 lore:border-abyss/15 lore:bg-mist lore:text-abyss"
    >
      <div class="mx-auto max-w-7xl px-5 py-14 sm:px-8">
        <div class="flex flex-col gap-10 lg:flex-row lg:justify-between">
          <!-- Marque -->
          <div class="max-w-xs">
            <p class="font-display text-2xl font-black tracking-tight text-white lore:font-mono lore:text-xl lore:text-abyss">
              @if (museumService.loreMode()) {
                Archives An-Toine
              } @else {
                Musée <span class="text-lagoon">2046</span>
              }
            </p>
            <p class="mt-3 text-sm leading-relaxed text-mist/60 lore:font-mono lore:text-xs lore:text-abyss/60">
              Projet réalisé en une nuit pour la Nuit de l’Info 2026 par une équipe d’étudiants de Polytech Montpellier.
            </p>
            <nav class="mt-5 flex flex-wrap gap-x-5 gap-y-2 font-mono text-xs uppercase tracking-wider" aria-label="Liens du pied de page">
              <a routerLink="/" class="text-mist/60 hover:text-white lore:text-abyss/60 lore:hover:text-abyss">Accueil</a>
              <a routerLink="/viewer" class="text-mist/60 hover:text-white lore:text-abyss/60 lore:hover:text-abyss">Viewer 3D</a>
              <a routerLink="/tcg" class="text-mist/60 hover:text-white lore:text-abyss/60 lore:hover:text-abyss">Cartes</a>
            </nav>
          </div>

          <!-- Équipe -->
          <div class="flex-1 lg:max-w-4xl">
            <div class="mb-5 flex items-center gap-4 font-mono text-xs uppercase tracking-[0.18em] text-lagoon lore:text-stamp">
              <span class="h-px w-10 bg-current" aria-hidden="true"></span>
              <span>
                {{ museumService.loreMode() ? 'Les agents de l’Antoinité' : 'L’équipe' }} - La Chaîne du Savoir - Polytech Montpellier
              </span>
            </div>

            <ul class="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
              @for (member of team; track $index) {
                <li>
                  <a
                    [href]="member.linkedin"
                    target="_blank"
                    rel="noopener noreferrer"
                    [attr.aria-label]="'Profil LinkedIn de ' + member.name + ' (nouvel onglet)'"
                    class="group flex h-full flex-col justify-between gap-4 border border-mist/15 p-4 transition-colors hover:border-lagoon focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lagoon lore:border-abyss/20 lore:bg-white lore:hover:border-abyss lore:focus-visible:outline-stamp"
                  >
                    <span>
                      <span class="block text-sm font-semibold text-white lore:font-mono lore:text-abyss">{{ member.name }}</span>
                      <span class="mt-1 block font-mono text-[11px] uppercase tracking-wider text-mist/50 lore:text-abyss/50">
                        {{ member.role }}
                      </span>
                    </span>
                    <span
                      class="font-mono text-[11px] font-semibold uppercase tracking-wider text-lagoon transition-transform group-hover:translate-x-0.5 lore:text-ocean"
                    >
                      LinkedIn ↗
                    </span>
                  </a>
                </li>
              }
            </ul>
          </div>
        </div>

        <!-- Mentions -->
        <div
          class="mt-12 flex flex-col gap-2 border-t border-mist/10 pt-6 font-mono text-[11px] text-mist/45 sm:flex-row sm:items-center sm:justify-between lore:border-abyss/15 lore:text-abyss/50"
        >
          <p>© 2026 · Nuit de l’Info · Polytech Montpellier</p>
          <p>Aucun argent réel n’a été misé dans ce casino. Pingu, lui, a tout perdu.</p>
        </div>
      </div>
    </footer>
  `,
})
export class FooterComponent {
  readonly museumService = inject(MuseumService);
  readonly team = TEAM;
}
