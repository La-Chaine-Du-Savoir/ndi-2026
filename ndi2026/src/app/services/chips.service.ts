import { Injectable, signal } from '@angular/core';

/** Prix d'un booster en jetons */
export const BOOSTER_COST = 5;

export interface ChipGain {
  id: number;
  amount: number;
  reason: string;
}

interface PersistedChips {
  balance: number;
  earned: string[];
}

const STORAGE_KEY = 'ndi2026_chips_v1';

/**
 * Jetons du « casino du musée » : on les gagne en explorant le site
 * (œuvres visitées en 3D, archives lues, quiz de Pingu…) et on les dépense en boosters.
 * Chaque source ne rapporte qu'une fois : `earnOnce('museum:2021', …)`.
 */
@Injectable({ providedIn: 'root' })
export class ChipsService {
  private readonly initial = this.load();
  private readonly earned = new Set<string>(this.initial.earned);
  private seq = 0;

  readonly balance = signal(this.initial.balance);
  /** Dernier gain (pour les animations et les réactions de Pingu) */
  readonly lastGain = signal<ChipGain | null>(null);

  hasEarned(key: string): boolean {
    return this.earned.has(key);
  }

  /** Crédite `amount` jetons la première fois seulement. Renvoie true si crédité. */
  earnOnce(key: string, amount: number, reason: string): boolean {
    if (this.earned.has(key)) return false;
    this.earned.add(key);
    this.balance.update((b) => b + amount);
    this.lastGain.set({ id: ++this.seq, amount, reason });
    this.save();
    return true;
  }

  /** Débite si le solde suffit. Renvoie true si le paiement a eu lieu. */
  spend(amount: number): boolean {
    if (this.balance() < amount) return false;
    this.balance.update((b) => b - amount);
    this.save();
    return true;
  }

  private load(): PersistedChips {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return { balance: 0, earned: [] };
      const parsed = JSON.parse(raw) as Partial<PersistedChips>;
      return {
        balance: typeof parsed.balance === 'number' && parsed.balance >= 0 ? Math.floor(parsed.balance) : 0,
        earned: Array.isArray(parsed.earned) ? parsed.earned.filter((k): k is string => typeof k === 'string') : [],
      };
    } catch {
      return { balance: 0, earned: [] };
    }
  }

  private save(): void {
    try {
      const state: PersistedChips = { balance: this.balance(), earned: [...this.earned] };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      /* navigation privée, quota… */
    }
  }
}
