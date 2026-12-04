import { TestBed } from '@angular/core/testing';
import { BOOSTER_SIZE, CARD_RARITIES, RARITY_META } from '../data/tcg-cards.data';
import { TcgService } from './tcg.service';

describe('TcgService', () => {
  beforeEach(() => {
    window.localStorage.clear();
    TestBed.configureTestingModule({});
  });

  it('starts with 1 available booster, all 5 rarities, and groups multiple rarities of the same card', () => {
    const service = TestBed.inject(TcgService);
    expect(service.boostersAvailable()).toBe(1);
    expect(service.uniqueOwnedCount()).toBe(6);
    expect(service.totalOwnedCards()).toBe(6);

    const stacks = service.ownedCardStacks();
    expect(stacks.length).toBe(5);

    const screenStack = stacks.find((stack) => stack.card.id === 'tcg-005');
    expect(screenStack).toBeDefined();
    expect(screenStack?.topRarity).toBe('peu_commune');
    expect(screenStack?.variants.map((v) => v.rarity)).toEqual(['peu_commune', 'commune']);

    const ownedRarities = new Set(service.ownedEntries().map((entry) => entry.rarity));
    for (const rarity of CARD_RARITIES) {
      expect(ownedRarities.has(rarity)).toBe(true);
    }
  });

  it('always draws 4 cards with at least 1 Rare+ and puts the rarest card at the bottom', () => {
    const service = TestBed.inject(TcgService);

    for (let run = 0; run < 20; run++) {
      service.grantTemporaryBooster();
      const pulled = service.openBooster();

      expect(pulled).not.toBeNull();
      expect(pulled?.length).toBe(BOOSTER_SIZE);

      if (!pulled) continue;
      for (let i = 1; i < pulled.length; i++) {
        expect(RARITY_META[pulled[i].rarity].rank).toBeGreaterThanOrEqual(
          RARITY_META[pulled[i - 1].rarity].rank,
        );
      }
      expect(RARITY_META[pulled[pulled.length - 1].rarity].rank).toBeGreaterThanOrEqual(
        RARITY_META.rare.rank,
      );
      service.closeBooster();
    }
  });

  it('does not open a booster when none are available', () => {
    const service = TestBed.inject(TcgService);
    service.openBooster();
    const secondAttempt = service.openBooster();

    expect(secondAttempt).toBeNull();
    expect(service.totalOwnedCards()).toBe(6 + BOOSTER_SIZE);
  });

  it('progresses through sealed, stepping one-by-one, and summary stages', () => {
    const service = TestBed.inject(TcgService);
    service.openBooster();

    expect(service.boosterStage()).toBe('sealed');

    service.tearOpenBooster();
    expect(service.boosterStage()).toBe('stepping');
    expect(service.boosterCardIndex()).toBe(0);

    service.advanceBoosterCard();
    expect(service.boosterCardIndex()).toBe(1);

    service.advanceBoosterCard();
    expect(service.boosterCardIndex()).toBe(2);

    service.advanceBoosterCard();
    expect(service.boosterCardIndex()).toBe(3);

    service.advanceBoosterCard();
    expect(service.boosterStage()).toBe('summary');
  });
});
