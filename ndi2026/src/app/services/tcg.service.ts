import { computed, signal, Service } from '@angular/core';
import {
  BOOSTER_SIZE,
  BoosterPullCard,
  CARD_RARITIES,
  CardRarity,
  RARITY_META,
  TCG_CARDS,
  TcgCard,
  makeCardVariantKey,
  parseCardVariantKey,
} from '../data/tcg-cards.data';

export interface CardVariantEntry {
  card: TcgCard;
  rarity: CardRarity;
}

export interface OwnedCardEntry extends CardVariantEntry {
  count: number;
}

export interface OwnedRarityVariant {
  rarity: CardRarity;
  count: number;
}

export interface OwnedCardStack {
  card: TcgCard;
  topRarity: CardRarity;
  topCount: number;
  totalCount: number;
  variants: OwnedRarityVariant[];
}

export type BoosterStage = 'sealed' | 'stepping' | 'summary';

interface PersistedTcgState {
  boostersAvailable: number;
  ownedCounts: Record<string, number>;
  totalBoostersOpened: number;
}

const STORAGE_KEY = 'ndi2026_tcg_state_v3';
const INITIAL_BOOSTERS = 1;

/** Starter demo collection containing one card of each rarity plus a multi-rarity stack. */
function createInitialDemoOwnedCounts(): Record<string, number> {
  return {
    [makeCardVariantKey('tcg-001', 'commune')]: 1,
    [makeCardVariantKey('tcg-005', 'commune')]: 1,
    [makeCardVariantKey('tcg-005', 'peu_commune')]: 1,
    [makeCardVariantKey('tcg-009', 'rare')]: 1,
    [makeCardVariantKey('tcg-006', 'epique')]: 1,
    [makeCardVariantKey('tcg-007', 'legendaire')]: 1,
  };
}

@Service()
export class TcgService {
  readonly allCards = TCG_CARDS;
  readonly allVariants: CardVariantEntry[] = TCG_CARDS.flatMap((card) =>
    CARD_RARITIES.map((rarity) => ({ card, rarity })),
  );
  readonly boosterSize = BOOSTER_SIZE;

  private readonly initialState = this.loadState();

  readonly boostersAvailable = signal<number>(this.initialState.boostersAvailable);
  readonly ownedCounts = signal<Record<string, number>>(this.initialState.ownedCounts);
  readonly totalBoostersOpened = signal<number>(this.initialState.totalBoostersOpened);

  readonly activeBooster = signal<BoosterPullCard[] | null>(null);
  readonly boosterStage = signal<BoosterStage>('sealed');
  readonly boosterCardIndex = signal<number>(0);

  readonly currentBoosterCard = computed<BoosterPullCard | null>(() => {
    const booster = this.activeBooster();
    const index = this.boosterCardIndex();
    if (!booster || index < 0 || index >= booster.length) {
      return null;
    }
    return booster[index];
  });

  readonly ownedEntries = computed<OwnedCardEntry[]>(() => {
    const counts = this.ownedCounts();
    return this.allVariants
      .filter((variant) => (counts[makeCardVariantKey(variant.card.id, variant.rarity)] ?? 0) > 0)
      .map((variant) => ({
        ...variant,
        count: counts[makeCardVariantKey(variant.card.id, variant.rarity)] ?? 0,
      }));
  });

  /** Groups owned rarities of the same card together, displaying the rarest one on top. */
  readonly ownedCardStacks = computed<OwnedCardStack[]>(() => {
    const counts = this.ownedCounts();
    const stacks: OwnedCardStack[] = [];

    for (const card of this.allCards) {
      const variants: OwnedRarityVariant[] = [];

      for (const rarity of CARD_RARITIES) {
        const count = counts[makeCardVariantKey(card.id, rarity)] ?? 0;
        if (count > 0) {
          variants.push({ rarity, count });
        }
      }

      if (variants.length === 0) continue;

      variants.sort((a, b) => RARITY_META[b.rarity].rank - RARITY_META[a.rarity].rank);
      const top = variants[0];
      const totalCount = variants.reduce((sum, v) => sum + v.count, 0);

      stacks.push({
        card,
        topRarity: top.rarity,
        topCount: top.count,
        totalCount,
        variants,
      });
    }

    return stacks;
  });

  readonly uniqueOwnedCount = computed(() => this.ownedEntries().length);

  readonly totalOwnedCards = computed(() =>
    Object.values(this.ownedCounts()).reduce((sum, count) => sum + count, 0),
  );

  getOwnedCount(cardId: string, rarity: CardRarity): number {
    return this.ownedCounts()[makeCardVariantKey(cardId, rarity)] ?? 0;
  }

  openBooster(): BoosterPullCard[] | null {
    if (this.boostersAvailable() <= 0) {
      return null;
    }

    const previousCounts = this.ownedCounts();
    const nextCounts: Record<string, number> = { ...previousCounts };
    const pulled: BoosterPullCard[] = [];

    // 3 emplacements standards + 1 emplacement garanti Rare minimum (avec chance d'Épique / Légendaire)
    for (let i = 0; i < BOOSTER_SIZE; i++) {
      const isGuaranteedRareSlot = i === BOOSTER_SIZE - 1;
      const card = this.drawRandomCard();
      const rarity = this.rollRarity(isGuaranteedRareSlot);
      const key = makeCardVariantKey(card.id, rarity);
      const wasAlreadyOwned = (nextCounts[key] ?? 0) > 0;
      nextCounts[key] = (nextCounts[key] ?? 0) + 1;
      pulled.push({
        card,
        rarity,
        isNew: !wasAlreadyOwned,
      });
    }

    // La carte la plus rare est toujours placée tout au fond du paquet (dernier index)
    pulled.sort((a, b) => RARITY_META[a.rarity].rank - RARITY_META[b.rarity].rank);

    this.boostersAvailable.update((n) => Math.max(0, n - 1));
    this.ownedCounts.set(nextCounts);
    this.totalBoostersOpened.update((n) => n + 1);
    this.activeBooster.set(pulled);
    this.boosterStage.set('sealed');
    this.boosterCardIndex.set(0);
    this.saveState();

    return pulled;
  }

  tearOpenBooster(): void {
    if (!this.activeBooster()) return;
    this.boosterCardIndex.set(0);
    this.boosterStage.set('stepping');
  }

  advanceBoosterCard(): void {
    const booster = this.activeBooster();
    if (!booster) return;

    const nextIndex = this.boosterCardIndex() + 1;
    if (nextIndex < booster.length) {
      this.boosterCardIndex.set(nextIndex);
    } else {
      this.boosterStage.set('summary');
    }
  }

  skipToBoosterSummary(): void {
    if (!this.activeBooster()) return;
    this.boosterStage.set('summary');
  }

  closeBooster(): void {
    this.activeBooster.set(null);
    this.boosterStage.set('sealed');
    this.boosterCardIndex.set(0);
  }

  /** Temporary helper for v1: grants +1 booster to open immediately. */
  grantTemporaryBooster(): void {
    this.boostersAvailable.update((n) => n + 1);
    this.saveState();
  }

  private drawRandomCard(): TcgCard {
    const index = Math.floor(Math.random() * this.allCards.length);
    return this.allCards[index];
  }

  private rollRarity(guaranteedRareOrHigher: boolean): CardRarity {
    const getWeight = (rarity: CardRarity) =>
      guaranteedRareOrHigher ? RARITY_META[rarity].guaranteedWeight : RARITY_META[rarity].weight;

    const totalWeight = CARD_RARITIES.reduce((sum, r) => sum + getWeight(r), 0);
    let roll = Math.random() * totalWeight;

    for (const rarity of CARD_RARITIES) {
      const weight = getWeight(rarity);
      if (weight <= 0) continue;
      roll -= weight;
      if (roll <= 0) {
        return rarity;
      }
    }

    return guaranteedRareOrHigher ? 'rare' : 'commune';
  }

  private loadState(): PersistedTcgState {
    const defaultCounts = createInitialDemoOwnedCounts();

    if (typeof window === 'undefined' || !window.localStorage) {
      return {
        boostersAvailable: INITIAL_BOOSTERS,
        ownedCounts: defaultCounts,
        totalBoostersOpened: 0,
      };
    }

    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        return {
          boostersAvailable: INITIAL_BOOSTERS,
          ownedCounts: defaultCounts,
          totalBoostersOpened: 0,
        };
      }

      const parsed = JSON.parse(raw) as Partial<PersistedTcgState>;
      const validIds = new Set(this.allCards.map((c) => c.id));
      const sanitizedCounts: Record<string, number> = {};

      if (parsed.ownedCounts && typeof parsed.ownedCounts === 'object') {
        for (const [key, value] of Object.entries(parsed.ownedCounts)) {
          const parsedKey = parseCardVariantKey(key);
          if (
            parsedKey &&
            validIds.has(parsedKey.cardId) &&
            typeof value === 'number' &&
            Number.isInteger(value) &&
            value > 0
          ) {
            sanitizedCounts[key] = value;
          }
        }
      }

      return {
        boostersAvailable:
          typeof parsed.boostersAvailable === 'number' && parsed.boostersAvailable >= 0
            ? Math.floor(parsed.boostersAvailable)
            : INITIAL_BOOSTERS,
        ownedCounts: Object.keys(sanitizedCounts).length > 0 ? sanitizedCounts : defaultCounts,
        totalBoostersOpened:
          typeof parsed.totalBoostersOpened === 'number' && parsed.totalBoostersOpened >= 0
            ? Math.floor(parsed.totalBoostersOpened)
            : 0,
      };
    } catch {
      return {
        boostersAvailable: INITIAL_BOOSTERS,
        ownedCounts: defaultCounts,
        totalBoostersOpened: 0,
      };
    }
  }

  private saveState(): void {
    if (typeof window === 'undefined' || !window.localStorage) {
      return;
    }

    try {
      const state: PersistedTcgState = {
        boostersAvailable: this.boostersAvailable(),
        ownedCounts: this.ownedCounts(),
        totalBoostersOpened: this.totalBoostersOpened(),
      };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota or privacy-mode errors gracefully.
    }
  }
}
