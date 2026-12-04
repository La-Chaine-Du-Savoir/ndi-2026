import { Component, computed, input, output, signal } from '@angular/core';
import { CardRarity, RARITY_META, TcgCard, WING_META } from '../../data/tcg-cards.data';

export interface TcgCardSelection {
  card: TcgCard;
  rarity: CardRarity;
}

/**
 * Couleurs de rareté dans la palette du site.
 * Les classes `lore:` s'appliquent en mode archives (fond papier).
 */
export const RARITY_STYLE: Record<CardRarity, { frame: string; tag: string; dot: string }> = {
  commune: {
    frame: 'border-mist/25 lore:border-abyss/25',
    tag: 'border-mist/40 text-mist/80 lore:border-abyss/40 lore:text-abyss/70',
    dot: 'bg-mist/60 lore:bg-abyss/40',
  },
  peu_commune: {
    frame: 'border-foam/70 lore:border-ocean/60',
    tag: 'border-foam text-foam lore:border-ocean lore:text-ocean',
    dot: 'bg-foam lore:bg-ocean',
  },
  rare: {
    frame: 'border-lagoon',
    tag: 'border-lagoon bg-lagoon text-abyss',
    dot: 'bg-lagoon',
  },
  epique: {
    frame: 'border-epic',
    tag: 'border-epic bg-epic text-abyss',
    dot: 'bg-epic',
  },
  legendaire: {
    frame: 'border-gold',
    tag: 'border-gold bg-gold text-abyss',
    dot: 'bg-gold',
  },
};

@Component({
  selector: 'app-tcg-card',
  styleUrl: './tcg-card.component.css',
  template: `
    @if (locked() && card().imageUrl) {
      <!-- ======== CARTE NON POSSÉDÉE (silhouette floutée) ======== -->
      <div
        class="relative h-full overflow-hidden border-2 border-dashed border-mist/20 bg-night lore:border-abyss/25 lore:bg-white"
        [attr.aria-label]="'Carte numéro ' + formattedNumber() + ' (' + rarityMeta().label + ') non possédée'"
      >
        <img
          [src]="card().imageUrl"
          alt=""
          loading="lazy"
          decoding="async"
          class="block h-auto w-full scale-110 opacity-20 blur-md grayscale"
        />
        <div class="absolute inset-0 flex flex-col items-center justify-center gap-3 font-mono">
          <span class="bg-abyss/90 p-0.5 lore:bg-white/90">
            <span class="block border px-1.5 py-px text-[10px] font-semibold uppercase tracking-wider" [class]="style().tag">
              {{ rarityMeta().label }}
            </span>
          </span>
          <span class="bg-abyss px-2 py-0.5 text-[10px] uppercase tracking-[0.25em] text-mist/70 lore:bg-mist lore:text-abyss/70">
            Verrouillée
          </span>
          <span class="text-[11px] uppercase tracking-wider text-mist/60 lore:text-abyss/60">N° {{ formattedNumber() }}</span>
        </div>
      </div>
    } @else if (locked()) {
      <!-- ======== CARTE NON POSSÉDÉE ======== -->
      <div
        class="flex h-full flex-col justify-between border-2 border-dashed border-mist/20 p-4 font-mono text-mist/50 lore:border-abyss/25 lore:text-abyss/50"
        [attr.aria-label]="'Carte numéro ' + formattedNumber() + ' (' + rarityMeta().label + ') non possédée'"
      >
        <div class="mb-3 flex items-center justify-between gap-2 text-[11px] uppercase tracking-wider">
          <span>N° {{ formattedNumber() }}</span>
          <span class="border px-1.5 py-px text-[10px] font-semibold opacity-60" [class]="style().tag">
            {{ rarityMeta().label }}
          </span>
        </div>

        <div
          class="tcg-locked-pattern mb-4 flex aspect-[4/3] w-full items-center justify-center border border-mist/10 lore:border-abyss/15"
        >
          <span class="bg-abyss px-2 py-0.5 text-[10px] uppercase tracking-[0.25em] text-mist/60 lore:bg-mist lore:text-abyss/60">
            Verrouillée
          </span>
        </div>

        <div>
          <h3 class="text-sm font-semibold text-mist/70 lore:text-abyss/70">{{ card().name }}</h3>
          <p class="mt-1 text-xs">Variante {{ rarityMeta().label }} non encore obtenue.</p>
        </div>
      </div>
    } @else {
      <div class="tcg-card-shell h-full">
        <!-- Cartes empilées derrière quand plusieurs raretés sont possédées -->
        @if (stackedRarities().length > 2) {
          <div
            aria-hidden="true"
            class="pointer-events-none absolute inset-0 translate-x-2.5 translate-y-2.5 border-2 bg-night lore:bg-white"
            [class]="styleOf(stackedRarities()[2]).frame"
          ></div>
        }
        @if (stackedRarities().length > 1) {
          <div
            aria-hidden="true"
            class="pointer-events-none absolute inset-0 translate-x-1.5 translate-y-1.5 border-2 bg-night lore:bg-white"
            [class]="styleOf(stackedRarities()[1]).frame"
          ></div>
        }

        <!-- Étoiles des cartes Légendaires -->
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
          [attr.aria-label]="card().name + ', ' + rarityMeta().label + (count() > 0 ? ', possédée ' + count() + ' fois' : '')"
          [style.--mx]="mouseX()"
          [style.--my]="mouseY()"
          [style.--sheen-opacity]="isHovered() ? 1 : 0"
          class="group relative flex h-full w-full flex-col justify-between overflow-hidden border-2 bg-night text-left transition-transform duration-200 hover:-translate-y-1 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-lagoon motion-reduce:hover:translate-y-0 lore:bg-white lore:focus-visible:outline-stamp"
          [class]="style().frame + (card().imageUrl ? '' : ' p-4')"
        >
          <!-- Reflet métallique (Rare = lagon, Épique = violet, Légendaire = or) -->
          @if (metallicType() !== 'none') {
            <span
              aria-hidden="true"
              class="tcg-metallic-overlay z-[5]"
              [class.tcg-on-art]="!!card().imageUrl"
              [class]="
                metallicType() === 'blue'
                  ? 'tcg-metallic-rare'
                  : metallicType() === 'purple'
                    ? 'tcg-metallic-purple'
                    : 'tcg-metallic-gold'
              "
            ></span>
          }

          @if (card().imageUrl; as imgSrc) {
            <!-- ======== CARTE COMPLÈTE (image) ======== -->
            <span class="relative block w-full" [style.background-color]="card().templateColor">
              <img [src]="imgSrc" alt="" loading="lazy" decoding="async" class="block h-auto w-full" />
              <span class="absolute right-2 top-2 z-10 bg-abyss/85 p-0.5 lore:bg-white/90">
                <span class="block border px-1.5 py-px font-mono text-[10px] font-semibold uppercase tracking-wider" [class]="style().tag">
                  {{ rarityMeta().label }}
                </span>
              </span>
            </span>
          } @else {
          <div class="relative z-10">
            <!-- En-tête : numéro + rareté -->
            <div class="mb-3 flex items-center justify-between gap-2 font-mono text-[11px] uppercase tracking-wider">
              <span class="text-mist/70 lore:text-abyss/60">N° {{ formattedNumber() }} · {{ card().year }}</span>
              <span class="border px-1.5 py-px text-[10px] font-semibold" [class]="style().tag">
                {{ rarityMeta().label }}
              </span>
            </div>

            <!-- Illustration -->
            <div
              class="relative mb-4 aspect-[4/3] w-full overflow-hidden border border-mist/15 lore:border-abyss/15"
              [style.background-color]="card().templateColor"
            >
              <span
                class="absolute bottom-2 left-2 bg-abyss/85 px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider text-mist"
              >
                Illustration à venir
              </span>
            </div>

            <!-- Aile, titre, texte -->
            <p class="font-mono text-[10px] uppercase tracking-wider text-lagoon lore:text-ocean">{{ wingMeta().label }}</p>
            <h3
              class="mt-1 font-display text-lg font-bold leading-snug text-white lore:font-mono lore:text-base lore:font-semibold lore:text-abyss"
            >
              {{ card().name }}
            </h3>
            <p class="mt-2 line-clamp-3 text-xs leading-relaxed text-mist/70 lore:font-mono lore:text-abyss/75">
              {{ loreMode() ? card().loreNote : card().description }}
            </p>
          </div>
          }

          <!-- Pied : paquet + exemplaires -->
          @if (count() > 0 || stackedRarities().length > 1) {
            <div
              class="relative z-10 flex items-center gap-2 border-t border-mist/10 font-mono text-xs lore:border-abyss/15"
              [class]="(isNew() ? 'justify-start' : 'justify-between') + (card().imageUrl ? ' px-3 py-2.5' : ' mt-4 pt-3')"
            >
              @if (stackedRarities().length > 1) {
                <span class="flex items-center gap-2 text-mist/80 lore:text-abyss/75">
                  <span class="flex items-center gap-1" aria-hidden="true">
                    @for (stackRarity of stackedRarities(); track stackRarity) {
                      <span class="h-2 w-2 rotate-45" [class]="styleOf(stackRarity).dot"></span>
                    }
                  </span>
                  <span>{{ stackedRarities().length }} raretés</span>
                </span>
              } @else {
                <span class="uppercase tracking-wider text-mist/45 lore:text-abyss/45">Collection</span>
              }
              @if (count() > 0) {
                <span class="border border-mist/30 px-1.5 py-px font-semibold text-white lore:border-abyss/30 lore:text-abyss">
                  ×{{ count() }}
                </span>
              }
            </div>
          }
        </button>

        @if (isNew()) {
          <span
            class="tcg-promo-badge pointer-events-none absolute -bottom-3 -right-2 z-30 border-2 border-stamp bg-white px-2 py-0.5 font-mono text-[11px] font-bold uppercase tracking-[0.2em] text-stamp"
          >
            Nouveau !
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
  readonly style = computed(() => RARITY_STYLE[this.rarity()]);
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

  styleOf(rarity: CardRarity) {
    return RARITY_STYLE[rarity];
  }

  /** Conservé pour compatibilité avec le reste du code. */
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
