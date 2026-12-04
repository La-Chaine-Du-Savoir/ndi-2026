import { Component, computed, inject, signal } from '@angular/core';
import { BOOSTER_COST, ChipsService } from '../../services/chips.service';
import { MuseumService } from '../../services/museum.service';
import { openOrBuyBooster } from './booster-shop';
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
        class="fixed inset-0 z-[90] flex items-center justify-center overflow-y-auto bg-abyss/90 p-4 backdrop-blur-sm lore:bg-mist/90"
        (click)="tcgService.closeBooster()"
      >
        <div
          class="my-auto w-full max-w-5xl border-2 border-mist/20 bg-abyss p-5 text-mist sm:p-8 lore:border-abyss lore:bg-white lore:text-abyss"
          (click)="$event.stopPropagation()"
        >
          <!-- En-tête -->
          <div
            class="mb-8 flex flex-col gap-4 border-b border-mist/15 pb-5 sm:flex-row sm:items-end sm:justify-between lore:border-abyss/15"
          >
            <div>
              <span class="font-mono text-xs uppercase tracking-[0.2em] text-lagoon lore:text-stamp">
                Ouverture de booster · {{ cards.length }} cartes
              </span>
              <h2
                id="booster-modal-title"
                class="mt-2 font-display text-3xl font-black text-white sm:text-4xl lore:font-mono lore:font-semibold lore:text-abyss"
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

            <div class="flex flex-wrap items-center gap-3 font-mono text-xs font-semibold uppercase tracking-wider">
              @if (tcgService.boosterStage() === 'stepping') {
                <button
                  type="button"
                  (click)="tcgService.skipToBoosterSummary()"
                  class="bg-mist px-4 py-2 text-abyss transition-colors hover:bg-foam focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lagoon lore:bg-abyss lore:text-mist lore:hover:bg-ocean"
                >
                  Voir les {{ cards.length }} cartes
                </button>
              }
              <button
                type="button"
                (click)="tcgService.closeBooster()"
                class="border-2 border-mist/40 px-4 py-1.5 text-mist transition-colors hover:border-mist hover:bg-mist hover:text-abyss focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lagoon lore:border-abyss/40 lore:text-abyss lore:hover:border-abyss lore:hover:bg-abyss lore:hover:text-mist"
              >
                Fermer
              </button>
            </div>
          </div>

          <!-- ÉTAPE 1 : paquet scellé à déchirer -->
          @if (tcgService.boosterStage() === 'sealed') {
            <div class="flex flex-col items-center py-4">
              <p class="mb-8 text-center font-mono text-sm text-mist/75 lore:text-abyss/75">
                Maintenez le clic et <strong class="text-white lore:text-abyss">glissez</strong> sur la bande du haut pour
                déchirer le booster.
              </p>

              <!-- Paquet -->
              <div
                class="booster-pack relative flex w-72 select-none flex-col justify-between overflow-hidden border-2 border-lagoon/60 sm:w-80"
                [style.transform]="'scale(' + (1 + tearProgress() * 0.0005) + ')'"
              >
                <div class="booster-foil-sheen pointer-events-none absolute inset-0"></div>

                <!-- Bande à déchirer -->
                <div
                  role="slider"
                  tabindex="0"
                  aria-label="Zone à glisser pour déchirer le booster. Entrée pour l'ouvrir directement."
                  [attr.aria-valuemin]="0"
                  [attr.aria-valuemax]="100"
                  [attr.aria-valuenow]="tearProgress()"
                  (pointerdown)="onTearPointerDown($event)"
                  (pointermove)="onTearPointerMove($event)"
                  (pointerup)="onTearPointerUp($event)"
                  (pointercancel)="onTearPointerUp($event)"
                  (keydown.enter)="completeTear()"
                  (keydown.space)="completeTear()"
                  class="relative z-20 cursor-grab touch-none border-b-2 border-dashed border-foam/80 bg-abyss/70 transition-transform duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lagoon active:cursor-grabbing"
                  [style.transform]="'translateY(' + -(tearProgress() * 0.14) + 'px) rotate(' + -(tearProgress() * 0.04) + 'deg)'"
                >
                  <div class="booster-crimp h-3 w-full opacity-70"></div>
                  <div class="relative flex items-center justify-between px-4 py-3.5 font-mono text-xs font-semibold uppercase tracking-wider">
                    <span class="text-foam">✂ Glisser ici</span>
                    <span class="text-mist/70">{{ tearProgress() }}%</span>
                  </div>
                  <div
                    aria-hidden="true"
                    class="pointer-events-none absolute bottom-0 left-0 h-1 bg-gradient-to-r from-lagoon via-white to-foam transition-[width] duration-75"
                    [style.width.%]="tearProgress()"
                  ></div>
                </div>

                <!-- Corps du paquet -->
                <div class="relative z-10 flex flex-col items-center px-6 py-12 text-center">
                  <span class="font-mono text-[11px] uppercase tracking-[0.25em] text-foam">Musée 2046 · Édition 1</span>

                  <div class="my-7 flex h-24 w-24 items-center justify-center border-2 border-mist/70">
                    <span class="font-display text-4xl font-black text-white">TCG</span>
                  </div>

                  <h3 class="font-display text-2xl font-black tracking-tight text-white">Booster scellé</h3>
                  <p class="mt-2 font-mono text-xs text-mist/70">{{ cards.length }} cartes · 1 Rare+ garantie au fond</p>
                </div>

                <div class="booster-crimp relative z-10 h-3 w-full opacity-70"></div>
              </div>

              <!-- Progression + ouverture sans glisser -->
              <div class="mt-8 flex flex-col items-center gap-3">
                <div class="h-1.5 w-56 bg-mist/15 lore:bg-abyss/15">
                  <div class="h-full bg-lagoon transition-[width] duration-75 lore:bg-stamp" [style.width.%]="tearProgress()"></div>
                </div>
                <button
                  type="button"
                  (click)="completeTear()"
                  class="font-mono text-xs text-mist/60 underline decoration-mist/30 underline-offset-4 transition-colors hover:text-mist lore:text-abyss/60 lore:decoration-abyss/30 lore:hover:text-abyss"
                >
                  Ou ouvrir directement (clavier / sans glisser)
                </button>
              </div>
            </div>
          }

          <!-- ÉTAPE 2 : cartes une à une -->
          @if (tcgService.boosterStage() === 'stepping') {
            @if (tcgService.currentBoosterCard(); as current) {
              <div class="flex flex-col items-center py-2">
                <div class="mb-8 flex items-center gap-2" aria-label="Progression dans le paquet">
                  @for (slot of cards; track $index) {
                    <span
                      class="h-1.5 transition-all"
                      [class]="
                        $index === tcgService.boosterCardIndex()
                          ? 'w-8 bg-lagoon lore:bg-stamp'
                          : $index < tcgService.boosterCardIndex()
                            ? 'w-4 bg-mist/60 lore:bg-abyss/60'
                            : 'w-4 bg-mist/15 lore:bg-abyss/15'
                      "
                    ></span>
                  }
                </div>

                <div class="relative w-full max-w-xs pb-3">
                  @if (remainingCardsCount() >= 2) {
                    <div
                      aria-hidden="true"
                      class="pointer-events-none absolute inset-x-4 bottom-0 top-4 translate-y-2 border-2 border-mist/15 bg-night lore:border-abyss/15 lore:bg-mist"
                    ></div>
                  }
                  @if (remainingCardsCount() >= 1) {
                    <div
                      aria-hidden="true"
                      class="pointer-events-none absolute inset-x-2 bottom-1 top-2 translate-y-1 border-2 border-mist/25 bg-night lore:border-abyss/25 lore:bg-mist"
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

                <p class="mt-8 text-center font-mono text-xs uppercase tracking-wider text-mist/60 lore:text-abyss/60">
                  @if (remainingCardsCount() > 0) {
                    Cliquez sur la carte pour passer à la suivante ({{ remainingCardsCount() }} restante{{
                      remainingCardsCount() > 1 ? 's' : ''
                    }})
                  } @else {
                    Dernière carte, la plus rare ! Cliquez dessus pour le récapitulatif
                  }
                </p>
              </div>
            }
          }

          <!-- ÉTAPE 3 : récapitulatif -->
          @if (tcgService.boosterStage() === 'summary') {
            <div class="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4">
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
              class="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-mist/15 pt-5 font-mono text-sm text-mist/70 lore:border-abyss/15 lore:text-abyss/70"
            >
              <p>Toutes les cartes ont été ajoutées à votre collection.</p>

              @if (tcgService.boostersAvailable() > 0 || chips.balance() >= boosterCost) {
                <button
                  type="button"
                  (click)="onOpenAnotherBooster()"
                  class="bg-mist px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-abyss transition-colors hover:bg-foam focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lagoon lore:bg-abyss lore:text-mist lore:hover:bg-ocean"
                >
                  @if (tcgService.boostersAvailable() > 0) {
                    Ouvrir le booster offert suivant
                  } @else {
                    Rejouer · {{ boosterCost }} jetons ({{ chips.balance() }} en poche)
                  }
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
  readonly chips = inject(ChipsService);
  readonly boosterCost = BOOSTER_COST;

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
    openOrBuyBooster(this.tcgService, this.chips);
  }

  onEscape(): void {
    if (this.tcgService.activeBooster()) {
      this.tearProgress.set(0);
      this.tcgService.closeBooster();
    }
  }
}
