import { Component, HostListener, inject } from '@angular/core';
import { MuseumService } from '../../services/museum.service';

@Component({
  selector: 'app-lore-warning-modal',
  standalone: true,
  template: `
    @if (museumService.warningModalOpen()) {
      <div
        class="fixed inset-0 z-[100] flex items-center justify-center bg-abyss/85 p-4 backdrop-blur-sm"
        (click)="museumService.cancelLoreMode()"
      >
        <!-- Fiche papier -->
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="lore-warning-title"
          class="relative w-full max-w-lg rotate-[-0.6deg] border border-abyss/20 bg-white font-mono text-abyss shadow-[0_30px_60px_-20px_rgba(0,0,0,0.6)]"
          (click)="$event.stopPropagation()"
        >
          <!-- Tampon -->
          <span
            class="pointer-events-none absolute -right-3 -top-4 rotate-[8deg] border-[3px] border-stamp bg-white px-3 py-1 text-sm font-bold uppercase tracking-[0.25em] text-stamp"
          >
            Top secret
          </span>

          <!-- En-tête du dossier -->
          <div class="flex items-center justify-between border-b border-dashed border-abyss/30 px-6 py-3 text-[11px] uppercase tracking-wider text-ocean sm:px-8">
            <span>Réf. AT-0001 / Archives An-Toine</span>
            <span>Niveau 5</span>
          </div>

          <div class="px-6 pb-7 pt-6 sm:px-8">
            <p class="text-[11px] font-semibold uppercase tracking-[0.2em] text-stamp">Accès restreint</p>
            <h2 id="lore-warning-title" class="mt-2 text-2xl font-semibold leading-tight">
              Avertissement de choc mémoriel
            </h2>

            <p class="mt-5 text-sm leading-relaxed text-abyss/80">
              Vous vous apprêtez à lever le voile sur la vérité soigneusement cachée au reste du monde.
              Le présent document contient des informations sur
              <span class="bg-abyss px-1 text-abyss select-none" aria-label="information censurée">██████████</span>
              et sur la véritable identité d’Antoine.
            </p>

            <p class="mt-3 text-sm leading-relaxed text-abyss/80">
              En poursuivant, vous acceptez d’encaisser un choc psychologique majeur.
              L’Antoinité décline toute responsabilité.
            </p>

            <!-- Accusé de lecture -->
            <div class="mt-6 flex items-end gap-3 text-[11px] uppercase tracking-wider text-abyss/50">
              <span>Lu et approuvé :</span>
              <span class="flex-1 border-b border-abyss/40"></span>
            </div>

            <!-- Boutons -->
            <div class="mt-7 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <button
                type="button"
                (click)="museumService.cancelLoreMode()"
                class="border-2 border-abyss/25 px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-abyss/70 transition-colors hover:border-abyss hover:text-abyss"
              >
                Rester dans l’ignorance
              </button>
              <button
                type="button"
                (click)="museumService.confirmLoreMode()"
                class="inline-flex items-center justify-center gap-3 border-2 border-stamp bg-stamp px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-white transition-colors hover:bg-white hover:text-stamp"
              >
                <span class="inline-block h-2.5 w-6 bg-current"></span>
                Lever la censure
              </button>
            </div>
          </div>
        </div>
      </div>
    }
  `,
})
export class LoreWarningModalComponent {
  readonly museumService = inject(MuseumService);

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.museumService.warningModalOpen()) {
      this.museumService.cancelLoreMode();
    }
  }
}
