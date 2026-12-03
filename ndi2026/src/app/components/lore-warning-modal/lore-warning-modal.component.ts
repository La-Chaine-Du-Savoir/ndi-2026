import { Component, inject } from '@angular/core';
import { MuseumService } from '../../services/museum.service';

@Component({
  selector: 'app-lore-warning-modal',
  standalone: true,
  template: `
    @if (museumService.warningModalOpen()) {
      <div
        class="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-md"
        (click)="museumService.cancelLoreMode()"
      >
        <div
          class="relative w-full max-w-lg overflow-hidden rounded-2xl border border-fuchsia-500/40 bg-slate-900 shadow-2xl shadow-fuchsia-950/60"
          (click)="$event.stopPropagation()"
        >
          <!-- Barre de dégradé supérieure -->
          <div class="h-1.5 w-full bg-gradient-to-r from-amber-400 via-fuchsia-500 to-purple-600"></div>

          <div class="p-6 sm:p-8">
            <!-- Icône d'alerte + Badge -->
            <div class="mb-5 flex items-center gap-3">
              <div class="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-fuchsia-500/40 bg-fuchsia-500/15 text-fuchsia-400">
                <svg class="h-6 w-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z" />
                  <path d="M12 9v4" />
                  <path d="M12 17h.01" />
                </svg>
              </div>
              <div>
                <span class="text-[11px] font-bold tracking-widest text-fuchsia-400 uppercase">
                  Accès restreint • Archives classifiées
                </span>
                <h2 class="text-xl font-extrabold text-white">
                  Avertissement de choc mémoriel
                </h2>
              </div>
            </div>

            <!-- Texte d'avertissement -->
            <p class="text-sm leading-relaxed text-slate-300 sm:text-base">
              <strong class="text-white">ATTENTION :</strong> vous vous apprêtez à lever le voile sur la vérité qui a été soigneusement cachée au reste du monde.
            </p>
            <p class="mt-3 text-sm leading-relaxed text-slate-400">
              En cliquant sur <span class="font-semibold text-fuchsia-300">VOIR LA VÉRITÉ</span>, vous acceptez d’encaisser un choc psychologique majeur en découvrant l’histoire réelle autour d’Antoine.
            </p>

            <!-- Boutons -->
            <div class="mt-8 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <button
                type="button"
                (click)="museumService.cancelLoreMode()"
                class="rounded-xl border border-slate-700 bg-slate-800/80 px-5 py-2.5 text-sm font-semibold text-slate-300 transition-colors hover:bg-slate-800 hover:text-white"
              >
                Rester dans l’ignorance
              </button>
              <button
                type="button"
                (click)="museumService.confirmLoreMode()"
                class="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-fuchsia-500 to-purple-600 px-6 py-2.5 text-sm font-bold text-white shadow-lg shadow-fuchsia-500/25 transition-all hover:scale-[1.02] hover:from-fuchsia-400 hover:to-purple-500 active:scale-95"
              >
                <svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z" />
                  <circle cx="12" cy="12" r="3" />
                </svg>
                <span>VOIR LA VÉRITÉ</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    }
  `
})
export class LoreWarningModalComponent {
  readonly museumService = inject(MuseumService);
}