import { Component, computed, inject, signal } from '@angular/core';
import { MuseumService } from '../../services/museum.service';
import { TcgService } from '../../services/tcg.service';
import { TcgCardComponent } from './tcg-card.component';

@Component({
  selector: 'app-booster-modal',
  imports: [TcgCardComponent],
  styleUrl: './booster-modal.component.css',
  host: {
    '(document:keydown.escape)': 'onEscape()',
  },
  template: `
    @if (tcgService.activeBooster(); as cards) {
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="booster-modal-title"
        class="fixed inset-0 z-[90] flex items-center justify-center overflow-y-auto bg-slate-950/90 p-4 backdrop-blur-md"
        (click)="tcgService.closeBooster()"
      >
        <div
          class="my-auto w-full max-w-5xl rounded-2xl border border-slate-700/80 bg-slate-900 p-5 shadow-2xl sm:p-8"
          (click)="$event.stopPropagation()"
        >
          <!-- En-tête commun -->
          <div
            class="mb-6 flex flex-col gap-4 border-b border-slate-800 pb-4 sm:flex-row sm:items-center sm:justify-between"
          >
            <div>
              <span
                class="font-mono text-xs font-semibold uppercase tracking-widest text-amber-300"
              >
                Ouverture de booster · {{ cards.length }} cartes
              </span>
              <h2
                id="booster-modal-title"
                class="mt-1 font-display text-2xl font-bold text-white sm:text-3xl"
              >
                @switch (tcgService.boosterStage()) {
                  @case ('sealed') {
                    Déchirez le paquet !
                  }
                  @case ('stepping') {
                    Carte {{ tcgService.boosterCardIndex() + 1 }} sur {{ cards.length }}
                  }
                  @case ('summary') {
                    Récapitulatif du booster
                  }
                }
              </h2>
            </div>

            <div class="flex flex-wrap items-center gap-3">
              @if (tcgService.boosterStage() === 'stepping') {
                <button
                  type="button"
                  (click)="tcgService.skipToBoosterSummary()"
                  class="rounded-xl border border-amber-400/50 bg-amber-500/15 px-4 py-2 text-sm font-semibold text-amber-200 transition-colors hover:bg-amber-500/25 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
                >
                  Voir les 4 cartes
                </button>
              }
              <button
                type="button"
                (click)="tcgService.closeBooster()"
                class="rounded-xl border border-slate-700 bg-slate-800 px-4 py-2 text-sm font-semibold text-slate-200 transition-colors hover:bg-slate-700 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-400"
              >
                Fermer
              </button>
            </div>
          </div>

          <!-- ÉTAPE 1 : Paquet scellé à déchirer avec la souris -->
          @if (tcgService.boosterStage() === 'sealed') {
            <div class="flex flex-col items-center py-4">
              <p class="mb-6 text-center text-sm text-slate-300">
                Maintenez le clic gauche et
                <strong class="text-white">glissez la souris</strong> sur la bande du haut pour
                déchirer le booster.
              </p>

              <!-- Paquet de booster stylisé -->
              <div
                class="booster-pack relative flex w-72 select-none flex-col justify-between overflow-hidden rounded-2xl border-2 border-cyan-300/40 sm:w-80"
                [style.transform]="'scale(' + (1 + tearProgress() * 0.0005) + ')'"
              >
                <div class="booster-foil-sheen pointer-events-none absolute inset-0"></div>

                <!-- Zone supérieure à déchirer à la souris -->
                <div
                  role="slider"
                  tabindex="0"
                  aria-label="Zone à glisser avec la souris pour déchirer le booster"
                  [attr.aria-valuemin]="0"
                  [attr.aria-valuemax]="100"
                  [attr.aria-valuenow]="tearProgress()"
                  (pointerdown)="onTearPointerDown($event)"
                  (pointermove)="onTearPointerMove($event)"
                  (pointerup)="onTearPointerUp($event)"
                  (pointercancel)="onTearPointerUp($event)"
                  (keydown.enter)="completeTear()"
                  (keydown.space)="completeTear()"
                  class="relative z-20 cursor-grab touch-none border-b-2 border-dashed border-amber-300/80 bg-slate-950/60 transition-transform duration-150 active:cursor-grabbing"
                  [style.transform]="
                    'translateY(' +
                    -(tearProgress() * 0.14) +
                    'px) rotate(' +
                    -(tearProgress() * 0.04) +
                    'deg)'
                  "
                >
                  <div class="booster-crimp h-3 w-full opacity-70"></div>
                  <div class="relative flex items-center justify-between px-4 py-3.5">
                    <span
                      class="font-mono text-xs font-bold uppercase tracking-wider text-amber-300"
                    >
                      ✂ Glisser ici
                    </span>
                    <span class="font-mono text-xs font-semibold text-cyan-200">
                      {{ tearProgress() }}%
                    </span>
                  </div>

                  <!-- Lueur de déchirure qui progresse -->
                  <div
                    aria-hidden="true"
                    class="pointer-events-none absolute bottom-0 left-0 h-1 bg-gradient-to-r from-amber-300 via-white to-cyan-300 shadow-[0_0_12px_rgba(251,191,36,0.9)] transition-[width] duration-75"
                    [style.width.%]="tearProgress()"
                  ></div>
                </div>

                <!-- Corps du booster -->
                <div class="relative z-10 flex flex-col items-center px-6 py-12 text-center">
                  <span
                    class="rounded-full border border-cyan-300/40 bg-cyan-400/15 px-3 py-1 font-mono text-[11px] font-semibold uppercase tracking-widest text-cyan-200"
                  >
                    Musée 2046 · Édition 1
                  </span>

                  <div
                    class="my-6 flex h-24 w-24 items-center justify-center rounded-2xl border-2 border-amber-300/60 bg-slate-950/60 shadow-inner"
                  >
                    <span class="font-display text-4xl font-black text-amber-300">TCG</span>
                  </div>

                  <h3 class="font-display text-2xl font-black tracking-tight text-white">
                    Booster Scellé
                  </h3>
                  <p class="mt-2 font-mono text-xs text-slate-300">
                    4 cartes · 1 Rare+ garantie au fond
                  </p>
                </div>

                <div class="booster-crimp relative z-10 h-3 w-full opacity-70"></div>
              </div>

              <!-- Barre de progression visuelle + fallback clic/clavier discret -->
              <div class="mt-6 flex flex-col items-center gap-3">
                <div class="h-2 w-56 overflow-hidden rounded-full bg-slate-800">
                  <div
                    class="h-full rounded-full bg-gradient-to-r from-amber-400 to-cyan-300 transition-[width] duration-75"
                    [style.width.%]="tearProgress()"
                  ></div>
                </div>
                <button
                  type="button"
                  (click)="completeTear()"
                  class="font-mono text-xs text-slate-400 underline decoration-slate-600 underline-offset-4 transition-colors hover:text-slate-200"
                >
                  Ou ouvrir directement (clavier / sans glisser)
                </button>
              </div>
            </div>
          }

          <!-- ÉTAPE 2 : Cartes une à une déjà retournées, clic pour avancer -->
          @if (tcgService.boosterStage() === 'stepping') {
            @if (tcgService.currentBoosterCard(); as current) {
              <div class="flex flex-col items-center py-2">
                <!-- Indicateur de progression des 4 cartes -->
                <div class="mb-6 flex items-center gap-2" aria-label="Progression dans le paquet">
                  @for (slot of cards; track $index) {
                    <span
                      class="h-2 rounded-full transition-all"
                      [class]="
                        $index === tcgService.boosterCardIndex()
                          ? 'w-8 bg-amber-400'
                          : $index < tcgService.boosterCardIndex()
                            ? 'w-4 bg-lagoon'
                            : 'w-4 bg-slate-700'
                      "
                    ></span>
                  }
                </div>

                <!-- Pile visuelle : cartes restantes derrière + carte active devant -->
                <div class="relative w-full max-w-xs pb-3">
                  @if (remainingCardsCount() >= 2) {
                    <div
                      aria-hidden="true"
                      class="pointer-events-none absolute inset-x-4 bottom-0 top-4 translate-y-2 rounded-2xl border border-slate-700 bg-slate-800/80"
                    ></div>
                  }
                  @if (remainingCardsCount() >= 1) {
                    <div
                      aria-hidden="true"
                      class="pointer-events-none absolute inset-x-2 bottom-1 top-2 translate-y-1 rounded-2xl border border-slate-600 bg-slate-800/95"
                    ></div>
                  }

                  @for (slot of [current]; track tcgService.boosterCardIndex()) {
                    <div class="booster-card-enter relative z-10">
                      <app-tcg-card
                        [card]="slot.card"
                        [rarity]="slot.rarity"
                        [isNew]="slot.isNew"
                        [count]="tcgService.getOwnedCount(slot.card.id, slot.rarity)"
                        [loreMode]="museumService.loreMode()"
                        (cardClick)="tcgService.advanceBoosterCard()"
                      />
                    </div>
                  }
                </div>

                <p
                  class="mt-6 text-center font-mono text-xs uppercase tracking-wider text-slate-300"
                >
                  @if (remainingCardsCount() > 0) {
                    Cliquez sur la carte pour passer à la suivante ({{
                      remainingCardsCount()
                    }}
                    restante{{ remainingCardsCount() > 1 ? 's' : '' }})
                  } @else {
                    Dernière carte du paquet (la plus rare) ! Cliquez dessus pour le récapitulatif
                  }
                </p>
              </div>
            }
          }

          <!-- ÉTAPE 3 : Récapitulatif des 4 cartes -->
          @if (tcgService.boosterStage() === 'summary') {
            <div class="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
              @for (slot of cards; track $index) {
                <app-tcg-card
                  [card]="slot.card"
                  [rarity]="slot.rarity"
                  [isNew]="slot.isNew"
                  [count]="tcgService.getOwnedCount(slot.card.id, slot.rarity)"
                  [loreMode]="museumService.loreMode()"
                />
              }
            </div>

            <div
              class="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-slate-800 pt-4 text-sm text-slate-300"
            >
              <p>Toutes les cartes ont été ajoutées à votre collection.</p>

              @if (tcgService.boostersAvailable() > 0) {
                <button
                  type="button"
                  (click)="onOpenAnotherBooster()"
                  class="rounded-xl bg-amber-400 px-5 py-2.5 text-sm font-bold text-slate-950 transition-colors hover:bg-amber-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
                >
                  Ouvrir un autre booster ({{ tcgService.boostersAvailable() }} restant)
                </button>
              }
            </div>
          }
        </div>
      </div>
    }
  `,
})
export class BoosterModalComponent {
  readonly tcgService = inject(TcgService);
  readonly museumService = inject(MuseumService);

  readonly tearProgress = signal<number>(0);

  private isDraggingTear = false;
  private dragStartX = 0;
  private dragZoneWidth = 240;

  readonly remainingCardsCount = computed(() => {
    const booster = this.tcgService.activeBooster();
    if (!booster) return 0;
    return Math.max(0, booster.length - 1 - this.tcgService.boosterCardIndex());
  });

  onTearPointerDown(event: PointerEvent): void {
    const target = event.currentTarget as HTMLElement | null;
    if (!target) return;

    this.isDraggingTear = true;
    this.dragStartX = event.clientX;
    this.dragZoneWidth = Math.max(140, target.getBoundingClientRect().width);
    target.setPointerCapture?.(event.pointerId);
  }

  onTearPointerMove(event: PointerEvent): void {
    if (!this.isDraggingTear) return;

    const deltaX = Math.abs(event.clientX - this.dragStartX);
    const threshold = this.dragZoneWidth * 0.68;
    const progress = Math.min(100, Math.round((deltaX / threshold) * 100));
    this.tearProgress.set(progress);

    if (progress >= 100) {
      this.isDraggingTear = false;
      this.completeTear();
    }
  }

  onTearPointerUp(event: PointerEvent): void {
    if (!this.isDraggingTear) return;
    const target = event.currentTarget as HTMLElement | null;
    target?.releasePointerCapture?.(event.pointerId);
    this.isDraggingTear = false;

    if (this.tearProgress() < 100) {
      this.tearProgress.set(0);
    }
  }

  completeTear(): void {
    this.isDraggingTear = false;
    this.tearProgress.set(0);
    this.tcgService.tearOpenBooster();
  }

  onOpenAnotherBooster(): void {
    this.tearProgress.set(0);
    this.tcgService.openBooster();
  }

  onEscape(): void {
    if (this.tcgService.activeBooster()) {
      this.tearProgress.set(0);
      this.tcgService.closeBooster();
    }
  }
}
