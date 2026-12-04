import { BOOSTER_SIZE, CARD_RARITIES, CardRarity, RARITY_META } from '../../data/tcg-cards.data';
import { BOOSTER_COST, ChipsService } from '../../services/chips.service';
import { TcgService } from '../../services/tcg.service';

/** Ouvre un booster offert s'il en reste, sinon en achète un avec des jetons. */
export function openOrBuyBooster(tcg: TcgService, chips: ChipsService): boolean {
  if (tcg.boostersAvailable() > 0) return !!tcg.openBooster();
  if (!chips.spend(BOOSTER_COST)) return false;
  tcg.grantTemporaryBooster(); // crédite le booster payé…
  return !!tcg.openBooster(); // …et l'ouvre aussitôt
}

export interface RarityOdds {
  rarity: CardRarity;
  label: string;
  /** Probabilité qu'une carte normale soit de cette rareté */
  perCard: number;
  /** Probabilité que la carte garantie (la dernière) soit de cette rareté */
  guaranteed: number;
  /** Probabilité d'obtenir AU MOINS une carte de cette rareté OU MIEUX dans un booster */
  atLeastOneOrBetter: number;
}

/**
 * Probabilités réelles du tirage, calculées à partir des poids de RARITY_META
 * (mêmes poids que TcgService.rollRarity) : BOOSTER_SIZE - 1 cartes normales + 1 carte garantie.
 */
export function computeBoosterOdds(): RarityOdds[] {
  const total = CARD_RARITIES.reduce((s, r) => s + RARITY_META[r].weight, 0);
  const gTotal = CARD_RARITIES.reduce((s, r) => s + RARITY_META[r].guaranteedWeight, 0);

  return CARD_RARITIES.map((rarity) => {
    const rank = RARITY_META[rarity].rank;
    const orBetter = CARD_RARITIES.filter((r) => RARITY_META[r].rank >= rank);
    const pNormal = orBetter.reduce((s, r) => s + RARITY_META[r].weight, 0) / total;
    const pGuaranteed = orBetter.reduce((s, r) => s + RARITY_META[r].guaranteedWeight, 0) / gTotal;
    const none = Math.pow(1 - pNormal, BOOSTER_SIZE - 1) * (1 - pGuaranteed);

    return {
      rarity,
      label: RARITY_META[rarity].label,
      perCard: RARITY_META[rarity].weight / total,
      guaranteed: RARITY_META[rarity].guaranteedWeight / gTotal,
      atLeastOneOrBetter: 1 - none,
    };
  });
}

/** 0.0312 → « 3,1 % » ; 0.45 → « 45 % » */
export function formatPercent(p: number): string {
  const v = p * 100;
  if (v === 0) return '0 %';
  return (v < 10 ? v.toFixed(1) : Math.round(v).toString()).replace('.', ',') + ' %';
}
