import { Injectable, computed, effect, signal } from '@angular/core';

export type PinguLevel = 0 | 1 | 2 | 3;

export const PINGU_LEVELS: readonly { label: string; hint: string }[] = [
  { label: 'Discrète', hint: 'Parle seulement quand on lui parle ou quand c’est vraiment utile.' },
  { label: 'Normale', hint: 'Un conseil de temps en temps, se balade un peu.' },
  { label: 'Bavarde', hint: 'Parle souvent, grimpe partout, vole des boutons.' },
  { label: 'Mode Clippy', hint: 'Insupportable. Vous l’aurez voulu.' },
];

export interface PinguSettings {
  minimized: boolean;
  muted: boolean;
  level: PinguLevel;
}

/** Fréquence et probabilités des actions spontanées selon le niveau. */
export interface LevelConfig {
  tickMs: number; // intervalle entre deux "décisions"
  idleMs: number; // inactivité avant réaction (0 = jamais)
  chatter: number; // probabilité de parler à chaque tick
  wander: number; // probabilité de se balader
  climb: number; // probabilité de grimper sur un élément
  steal: number; // probabilité de voler un bouton
}

export const LEVEL_CONFIG: Record<PinguLevel, LevelConfig> = {
  0: { tickMs: 20000, idleMs: 0, chatter: 0, wander: 0, climb: 0, steal: 0 },
  1: { tickMs: 14000, idleMs: 60000, chatter: 0.25, wander: 0.35, climb: 0.25, steal: 0 },
  2: { tickMs: 8000, idleMs: 30000, chatter: 0.4, wander: 0.2, climb: 0.25, steal: 0.15 },
  3: { tickMs: 3500, idleMs: 10000, chatter: 0.55, wander: 0.1, climb: 0.15, steal: 0.2 },
};

/**
 * - reply   : réponse à l'utilisateur (toujours affichée)
 * - help    : aide utile (affichée sauf si Pingu est muet ou réduit)
 * - context : réaction à l'état de l'appli (niveau ≥ 1)
 * - chatter : bavardage (niveau ≥ 1, n'écrase jamais un autre message)
 */
export type PinguMessageKind = 'reply' | 'help' | 'context' | 'chatter';

export interface PinguMessage {
  id: number;
  text: string;
  kind: PinguMessageKind;
}

const STORAGE_KEY = 'pingu-settings-v1';
const DEFAULTS: PinguSettings = { minimized: false, muted: false, level: 1 };

@Injectable({ providedIn: 'root' })
export class PinguService {
  readonly settings = signal<PinguSettings>(this.load());
  readonly level = computed(() => this.settings().level);
  readonly config = computed(() => LEVEL_CONFIG[this.level()]);

  readonly message = signal<PinguMessage | null>(null);

  /** 0 = zen, 10 = fou furieux. Redescend tout seul avec le temps. */
  readonly anger = signal(0);
  readonly isMad = computed(() => this.anger() >= 6);

  readonly reducedMotion = signal(false);

  private hideTimer?: ReturnType<typeof setTimeout>;
  private seq = 0;

  constructor() {
    effect(() => {
      const s = this.settings();
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(s));
      } catch {
        /* navigation privée, quota… tant pis */
      }
    });

    if (typeof matchMedia !== 'undefined') {
      const mq = matchMedia('(prefers-reduced-motion: reduce)');
      this.reducedMotion.set(mq.matches);
      mq.addEventListener?.('change', (e) => this.reducedMotion.set(e.matches));
    }

    setInterval(() => this.anger.update((a) => Math.max(0, a - 1)), 5000);
  }

  update(patch: Partial<PinguSettings>): void {
    this.settings.update((s) => ({ ...s, ...patch }));
  }

  /** Renvoie true si le message a bien été affiché. */
  say(text: string, kind: PinguMessageKind = 'chatter', durationMs?: number): boolean {
    const s = this.settings();
    if (kind !== 'reply') {
      if (s.minimized || s.muted) return false;
      if (s.level === 0 && (kind === 'context' || kind === 'chatter')) return false;
    }
    const current = this.message();
    if (current && kind === 'chatter' && current.kind !== 'chatter') return false;

    const finalText = this.isMad() && kind !== 'help' ? text.toUpperCase() : text;
    this.message.set({ id: ++this.seq, text: finalText, kind });

    clearTimeout(this.hideTimer);
    const ms = durationMs ?? Math.min(14000, 3500 + finalText.length * 55);
    this.hideTimer = setTimeout(() => this.message.set(null), ms);
    return true;
  }

  clearMessage(): void {
    clearTimeout(this.hideTimer);
    this.message.set(null);
  }

  annoy(amount = 1): void {
    this.anger.update((a) => Math.min(10, a + amount));
  }

  calm(): void {
    this.anger.set(0);
  }

  private load(): PinguSettings {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return { ...DEFAULTS };
      const parsed = JSON.parse(raw) as Partial<PinguSettings>;
      const level = [0, 1, 2, 3].includes(parsed.level as number) ? (parsed.level as PinguLevel) : DEFAULTS.level;
      return {
        minimized: !!parsed.minimized,
        muted: !!parsed.muted,
        level,
      };
    } catch {
      return { ...DEFAULTS };
    }
  }
}
