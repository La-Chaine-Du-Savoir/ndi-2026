import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  CARD_RARITIES,
  CardRarity,
  CardWing,
  RARITY_META,
  TcgCard,
  WING_META,
} from '../../data/tcg-cards.data';
import { BOOSTER_COST, ChipsService } from '../../services/chips.service';
import { MuseumService } from '../../services/museum.service';
import { computeBoosterOdds, formatPercent, openOrBuyBooster } from './booster-shop';
import { OwnedCardStack, TcgService } from '../../services/tcg.service';
import { BoosterModalComponent } from './booster-modal.component';
import { RARITY_STYLE, TcgCardComponent, TcgCardSelection } from './tcg-card.component';

type CollectionViewMode = 'owned' | 'album';

export interface GalleryCardItem {
  card: TcgCard;
  rarity: CardRarity;
  count: number;
  stackedRarities: CardRarity[];
  stack?: OwnedCardStack;
}

@Component({
  selector: 'app-tcg',
  imports: [TcgCardComponent, BoosterModalComponent, RouterLink],
  templateUrl: './tcg.component.html',
  host: {
    '(document:keydown.escape)': 'onEscape()',
  },
})
export class TcgComponent {
  readonly tcgService = inject(TcgService);
  readonly museumService = inject(MuseumService);
  readonly chips = inject(ChipsService);

  readonly boosterCost = BOOSTER_COST;
  readonly odds = computeBoosterOdds();
  readonly pct = formatPercent;

  /** Un booster offert à ouvrir, ou assez de jetons pour en acheter un */
  readonly canOpenBooster = computed(
    () => this.tcgService.boostersAvailable() > 0 || this.chips.balance() >= BOOSTER_COST,
  );

  readonly viewMode = signal<CollectionViewMode>('owned');
  readonly selectedWing = signal<CardWing | 'all'>('all');
  readonly selectedRarity = signal<CardRarity | 'all'>('all');
  readonly inspectedSelection = signal<TcgCardSelection | null>(null);
  readonly openedPackStack = signal<OwnedCardStack | null>(null);

  /** Couleurs de rareté partagées avec les cartes (pastilles des filtres). */
  readonly rarityStyle = RARITY_STYLE;

  readonly wingOptions: { id: CardWing | 'all'; label: string }[] = [
    { id: 'all', label: 'Toutes les ailes' },
    { id: 'reliques', label: WING_META.reliques.label },
    { id: 'tech', label: WING_META.tech.label },
    { id: 'ecologie', label: WING_META.ecologie.label },
    { id: 'spatial', label: WING_META.spatial.label },
  ];

  readonly rarityOptions: { id: CardRarity | 'all'; label: string }[] = [
    { id: 'all', label: 'Toutes raretés' },
    ...CARD_RARITIES.map((rarity) => ({
      id: rarity,
      label: RARITY_META[rarity].label,
    })),
  ];

  readonly displayedGalleryItems = computed<GalleryCardItem[]>(() => {
    const mode = this.viewMode();
    const wing = this.selectedWing();
    const rarityFilter = this.selectedRarity();

    if (mode === 'owned') {
      const items: GalleryCardItem[] = [];

      for (const stack of this.tcgService.ownedCardStacks()) {
        if (wing !== 'all' && stack.card.wing !== wing) continue;

        if (rarityFilter === 'all') {
          items.push({
            card: stack.card,
            rarity: stack.topRarity,
            count: stack.totalCount,
            stackedRarities: stack.variants.map((v) => v.rarity),
            stack,
          });
        } else {
          const matching = stack.variants.find((v) => v.rarity === rarityFilter);
          if (matching) {
            items.push({
              card: stack.card,
              rarity: matching.rarity,
              count: matching.count,
              stackedRarities: [matching.rarity],
            });
          }
        }
      }

      return items;
    }

    return this.tcgService.allVariants
      .filter((entry) => {
        const matchesWing = wing === 'all' || entry.card.wing === wing;
        const matchesRarity = rarityFilter === 'all' || entry.rarity === rarityFilter;
        return matchesWing && matchesRarity;
      })
      .map((entry) => ({
        card: entry.card,
        rarity: entry.rarity,
        count: this.tcgService.getOwnedCount(entry.card.id, entry.rarity),
        stackedRarities: [],
      }));
  });

  readonly inspectedRarityMeta = computed(() => {
    const selection = this.inspectedSelection();
    return selection ? RARITY_META[selection.rarity] : null;
  });

  readonly inspectedWingMeta = computed(() => {
    const selection = this.inspectedSelection();
    return selection ? WING_META[selection.card.wing] : null;
  });

  openBooster(): void {
    openOrBuyBooster(this.tcgService, this.chips);
  }

  onGalleryCardClick(item: GalleryCardItem): void {
    if (item.stack && item.stack.variants.length > 1) {
      this.openedPackStack.set(item.stack);
      return;
    }
    this.inspectedSelection.set({ card: item.card, rarity: item.rarity });
  }

  closePack(): void {
    this.openedPackStack.set(null);
  }

  closeInspect(): void {
    this.inspectedSelection.set(null);
  }

  onEscape(): void {
    if (this.openedPackStack()) {
      this.closePack();
      return;
    }
    if (this.inspectedSelection()) {
      this.closeInspect();
    }
  }
}
