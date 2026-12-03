import { NgOptimizedImage } from '@angular/common';
import { Component, computed, input, output, signal } from '@angular/core';
import { CardRarity, RARITY_META, TcgCard, WING_META } from '../../data/tcg-cards.data';

export interface TcgCardSelection {
  card: TcgCard;
  rarity: CardRarity;
}

@Component({
  selector: 'app-tcg-card',
  imports: [NgOptimizedImage],
  styleUrl: './tcg-card.component.css',
  template: `
    @if (locked()) {
      <div
        class="flex h-full flex-col justify-between rounded-2xl border border-dashed border-slate-700/80 bg-slate-900/50 p-3.5 text-slate-400"
        [attr.aria-label]="
          'Carte numéro ' + formattedNumber() + ' (' + rarityMeta().label + ') non possédée'
        "
      >
        <div class="mb-2.5 flex items-center justify-between gap-2 font-mono text-[11px]">
          <span class="text-slate-400">#{{ formattedNumber() }}</span>
          <span
            class="rounded-full border px-2 py-0.5 text-[10px] uppercase tracking-wide"
            [class]="rarityMeta().badgeClass"
          >
            {{ rarityMeta().label }}
          </span>
        </div>

        <!-- Template rectangle grisé pour carte non possédée -->
        <div
          class="relative mb-3 flex aspect-[4/3] w-full items-center justify-center rounded-xl border border-slate-800 bg-slate-800/70"
        >
          <span class="font-mono text-xs uppercase tracking-widest text-slate-400"
            >Verrouillée</span
          >
        </div>

        <div>
          <h3 class="text-sm font-bold text-slate-300">{{ card().name }}</h3>
          <p class="mt-1 text-xs text-slate-400">
            Variante {{ rarityMeta().label }} non encore obtenue.
          </p>
        </div>
      </div>
    } @else {
      <div class="tcg-card-shell h-full">
        <!-- Cartes empilées visibles derrière la carte principale lorsque plusieurs raretés sont possédées -->
        @if (stackedRarities().length > 2) {
          <div
            aria-hidden="true"
            class="pointer-events-none absolute inset-0 translate-x-2.5 translate-y-2.5 rounded-2xl border-2 bg-slate-900/85"
            [class]="getRarityMeta(stackedRarities()[2]).cardFrameClass"
          ></div>
        }
        @if (stackedRarities().length > 1) {
          <div
            aria-hidden="true"
            class="pointer-events-none absolute inset-0 translate-x-1.5 translate-y-1.5 rounded-2xl border-2 bg-slate-900/90"
            [class]="getRarityMeta(stackedRarities()[1]).cardFrameClass"
          ></div>
        }

        <!-- Étoiles émises pour les cartes Légendaires -->
        @if (hasStars()) {
          <div class="tcg-star-layer" aria-hidden="true">
            <span class="tcg-star tcg-star-1">✦</span>
            <span class="tcg-star tcg-star-2">★</span>
            <span class="tcg-star tcg-star-3">✦</span>
            <span class="tcg-star tcg-star-4">★</span>
            <span class="tcg-star tcg-star-5">✦</span>
            <span class="tcg-star tcg-star-6">★</span>
            <span class="tcg-star tcg-star-7">✦</span>
            <span class="tcg-star tcg-star-8">✦</span>
          </div>
        }

        <button
          type="button"
          (click)="cardClick.emit({ card: card(), rarity: rarity() })"
          (mousemove)="onPointerMove($event)"
          (mouseleave)="onPointerLeave()"
          [attr.aria-label]="
            card().name +
            ', ' +
            rarityMeta().label +
            (count() > 0 ? ', possédée ' + count() + ' fois' : '')
          "
          [style.--mx]="mouseX()"
          [style.--my]="mouseY()"
          [style.--sheen-opacity]="isHovered() ? 1 : 0"
          class="group relative flex h-full w-full flex-col justify-between overflow-hidden rounded-2xl border-2 bg-slate-900/95 p-3.5 text-left transition-all duration-200 hover:-translate-y-1 hover:bg-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lagoon"
          [class]="rarityMeta().cardFrameClass"
        >
          <!-- Reflet métallique interactif (Rare = bleu, Épique = violet, Légendaire = doré) -->
          @if (metallicType() !== 'none') {
            <span
              aria-hidden="true"
              class="tcg-metallic-overlay"
              [class]="
                metallicType() === 'blue'
                  ? 'tcg-metallic-rare'
                  : metallicType() === 'purple'
                    ? 'tcg-metallic-purple'
                    : 'tcg-metallic-gold'
              "
            ></span>
          }

          <div class="relative z-10">
            <!-- En-tête : numéro + rareté -->
            <div class="mb-2.5 flex items-center justify-between gap-2 font-mono text-[11px]">
              <span class="font-semibold text-slate-300"
                >#{{ formattedNumber() }} · {{ card().year }}</span
              >
              <span
                class="rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide"
                [class]="rarityMeta().badgeClass"
              >
                {{ rarityMeta().label }}
              </span>
            </div>

            <!-- Zone illustration : rectangle de couleur template (prêt pour imageUrl) -->
            <div
              class="relative mb-3 flex aspect-[4/3] w-full items-end justify-between overflow-hidden rounded-xl border border-white/15 p-2.5"
              [style.background-color]="card().templateColor"
            >
              @if (card().imageUrl; as imgSrc) {
                <img [ngSrc]="imgSrc" [alt]="card().name" fill class="object-cover" />
              } @else {
                <span
                  class="rounded bg-slate-950/75 px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-white"
                >
                  Template Image
                </span>
                <span
                  class="rounded bg-slate-950/75 px-1.5 py-0.5 font-mono text-[10px] text-slate-200"
                >
                  {{ card().templateColor }}
                </span>
              }
            </div>

            <!-- Titre & Aile -->
            <div class="mb-1 flex items-center justify-between gap-2">
              <span class="font-mono text-[10px] uppercase tracking-wider text-lagoon">
                {{ wingMeta().label }}
              </span>
            </div>
            <h3 class="text-base font-bold leading-snug text-white group-hover:text-foam">
              {{ card().name }}
            </h3>
            <p class="mt-1.5 line-clamp-3 text-xs leading-relaxed text-slate-300">
              {{ loreMode() ? card().loreNote : card().description }}
            </p>
          </div>

          <!-- Pied de carte : exemplaires possédés & indicateur de paquet -->
          @if (count() > 0 || stackedRarities().length > 1) {
            <div
              class="relative z-10 mt-3 flex items-center gap-2 border-t border-slate-800 pt-2.5 font-mono text-xs"
              [class]="isNew() ? 'justify-start' : 'justify-between'"
            >
              @if (stackedRarities().length > 1) {
                <span class="flex items-center gap-1.5 text-slate-200">
                  <span class="flex items-center gap-1" aria-hidden="true">
                    @for (stackRarity of stackedRarities(); track stackRarity) {
                      <span
                        class="h-2 w-2 rounded-full"
                        [class]="getRarityMeta(stackRarity).dotClass"
                      ></span>
                    }
                  </span>
                  <span>{{ stackedRarities().length }} raretés</span>
                </span>
              } @else {
                <span class="text-slate-400">Collection</span>
              }
              @if (count() > 0) {
                <span class="rounded-md bg-slate-800 px-2 py-0.5 font-bold text-white">
                  x{{ count() }}
                </span>
              }
            </div>
          }
        </button>

        @if (isNew()) {
          <span
            class="tcg-promo-badge pointer-events-none absolute -bottom-2.5 -right-2 z-30 rounded-lg border-2 border-amber-200 px-3 py-1 font-mono text-[11px] font-black uppercase tracking-wider text-white"
          >
            ★ Nouveau !
          </span>
        }
      </div>
    }
  `,
})
export class TcgCardComponent {
  readonly card = input.required<TcgCard>();
  readonly rarity = input<CardRarity>('commune');
  readonly count = input<number>(0);
  readonly locked = input<boolean>(false);
  readonly isNew = input<boolean>(false);
  readonly loreMode = input<boolean>(false);
  readonly stackedRarities = input<CardRarity[]>([]);

  readonly cardClick = output<TcgCardSelection>();

  readonly mouseX = signal<string>('50%');
  readonly mouseY = signal<string>('50%');
  readonly isHovered = signal<boolean>(false);

  readonly rarityMeta = computed(() => RARITY_META[this.rarity()]);
  readonly wingMeta = computed(() => WING_META[this.card().wing]);
  readonly formattedNumber = computed(() => String(this.card().number).padStart(3, '0'));

  readonly metallicType = computed<'none' | 'blue' | 'purple' | 'gold'>(() => {
    switch (this.rarity()) {
      case 'rare':
        return 'blue';
      case 'epique':
        return 'purple';
      case 'legendaire':
        return 'gold';
      default:
        return 'none';
    }
  });

  readonly hasStars = computed(() => this.rarity() === 'legendaire');

  getRarityMeta(rarity: CardRarity) {
    return RARITY_META[rarity];
  }

  onPointerMove(event: MouseEvent): void {
    if (this.metallicType() === 'none') return;
    const target = event.currentTarget as HTMLElement | null;
    if (!target) return;

    const rect = target.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    const x = Math.min(100, Math.max(0, ((event.clientX - rect.left) / rect.width) * 100));
    const y = Math.min(100, Math.max(0, ((event.clientY - rect.top) / rect.height) * 100));

    this.mouseX.set(`${x.toFixed(1)}%`);
    this.mouseY.set(`${y.toFixed(1)}%`);
    this.isHovered.set(true);
  }

  onPointerLeave(): void {
    this.isHovered.set(false);
    this.mouseX.set('50%');
    this.mouseY.set('50%');
  }
}
