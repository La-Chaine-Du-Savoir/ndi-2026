import {
  Component,
  ElementRef,
  HostListener,
  OnDestroy,
  computed,
  effect,
  inject,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { NavigationEnd, Router } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { filter } from 'rxjs';
import { MuseumService } from '../../services/museum.service';
import { ChipsService } from '../../services/chips.service';
import { MUSEUM_EXHIBITS, MuseumExhibit } from '../../data/museum.data';
import { PINGU_LEVELS, PinguLevel, PinguService } from './pingu.service';
import { BrainAction, LINES, TradeState, pageLine, pick, reply } from './pingu-brain';

const W = 72; // largeur de Pingu (px)
const H = 84; // hauteur de Pingu (px)
const MAX_STOLEN = 3;

interface Stolen {
  el: HTMLElement;
  label: string;
}

@Component({
  selector: 'app-pingu',
  standalone: true,
  templateUrl: './pingu.component.html',
  styles: `
    @keyframes pingu-bob { 0%, 100% { transform: translateY(0) } 50% { transform: translateY(-4px) } }
    @keyframes pingu-shake { 0%, 100% { transform: translateX(0) } 25% { transform: translateX(-3px) rotate(-3deg) } 75% { transform: translateX(3px) rotate(3deg) } }
    @keyframes pingu-flap { 0%, 100% { transform: rotate(0) } 50% { transform: rotate(-18deg) } }
    .pingu-bob { animation: pingu-bob 0.35s ease-in-out infinite; }
    .pingu-shake { animation: pingu-shake 0.18s linear infinite; }
    .pingu-flap-l { transform-origin: 18px 46px; animation: pingu-flap 0.3s ease-in-out infinite; }
    .pingu-flap-r { transform-origin: 62px 46px; animation: pingu-flap 0.3s ease-in-out infinite reverse; }
    @media (prefers-reduced-motion: reduce) {
      .pingu-bob, .pingu-shake, .pingu-flap-l, .pingu-flap-r { animation: none !important; }
    }
  `,
})
export class PinguComponent implements OnDestroy {
  readonly pingu = inject(PinguService);
  readonly museum = inject(MuseumService);
  private readonly chips = inject(ChipsService);
  private readonly router = inject(Router);
  private readonly host = inject(ElementRef).nativeElement as HTMLElement;

  readonly levels = PINGU_LEVELS;
  readonly settings = this.pingu.settings;
  readonly message = this.pingu.message;
  readonly isMad = this.pingu.isMad;

  readonly pinguBtn = viewChild<ElementRef<HTMLButtonElement>>('pinguBtn');
  readonly chatField = viewChild<ElementRef<HTMLInputElement>>('chatField');

  // --- Position / animation ---
  readonly pos = signal({ x: this.vw() - W - 150, y: this.floorY() });
  readonly moveMs = signal(0);
  readonly easing = signal<'linear' | 'ease-in'>('linear');
  readonly facing = signal<1 | -1>(-1);
  readonly walking = signal(false);
  readonly dragging = signal(false);

  readonly transform = computed(() => `translate3d(${this.pos().x}px, ${this.pos().y}px, 0)`);
  readonly transition = computed(() => (this.moveMs() > 0 ? `transform ${this.moveMs()}ms ${this.easing()}` : 'none'));
  readonly bubbleBelow = computed(() => this.pos().y < 190);
  readonly bubbleAlignRight = computed(() => this.pos().x > this.vw() / 2);

  // --- UI ---
  readonly chatOpen = signal(false);
  readonly panelOpen = signal(false);
  readonly stolen = signal<Stolen[]>([]);
  readonly talking = computed(() => !!this.message());

  // --- État interne ---
  private perch: { el: Element; dx: number } | null = null;
  private trade: TradeState = 'idle';
  private quiz: MuseumExhibit | null = null;
  private refusals = 0;
  private walkTimer?: ReturnType<typeof setTimeout>;
  private tickTimer?: ReturnType<typeof setTimeout>;
  private idleTimer?: ReturnType<typeof setInterval>;
  private lastActivity = Date.now();
  private idleWarned = false;
  private clickTimes: number[] = [];
  private drag: { startX: number; startY: number; offX: number; offY: number; lastX: number; lastY: number; lastT: number; vx: number; vy: number; moved: boolean } | null = null;
  private justDragged = false;
  private readonly onError = () => this.pingu.say(pick(LINES.error), 'context');

  constructor() {
    // Arrivée sur une page
    this.router.events
      .pipe(
        filter((e): e is NavigationEnd => e instanceof NavigationEnd),
        takeUntilDestroyed(),
      )
      .subscribe((e) => {
        this.returnAll(true);
        this.perch = null;
        this.fall();
        const line = pageLine(e.urlAfterRedirects);
        if (line && this.once('page:' + e.urlAfterRedirects.split(/[?#]/)[0])) {
          setTimeout(() => this.pingu.say(line.text, line.kind), 600);
        }
      });

    // Mode lore activé / désactivé
    let firstLore = true;
    effect(() => {
      const lore = this.museum.loreMode();
      if (firstLore) {
        firstLore = false;
        return;
      }
      untracked(() => this.pingu.say(pick(lore ? LINES.loreOn : LINES.loreOff), 'context'));
    });

    // Modale d'avertissement ouverte / annulée
    let prevModal = false;
    effect(() => {
      const open = this.museum.warningModalOpen();
      untracked(() => {
        if (open && !prevModal) this.pingu.say(pick(LINES.modalOpen), 'context');
        if (!open && prevModal && !this.museum.loreMode()) this.pingu.say(pick(LINES.modalCancel), 'context');
      });
      prevModal = open;
    });

    // Changement d'aile
    let firstWing = true;
    effect(() => {
      const wing = this.museum.selectedWing();
      if (firstWing) {
        firstWing = false;
        return;
      }
      untracked(() => this.pingu.say(LINES.wing[wing], 'chatter'));
    });

    // Niveau qui baisse → Pingu rend ce qu'il a volé
    effect(() => {
      const level = this.pingu.level();
      untracked(() => {
        if (level <= 1) this.returnAll(true);
      });
    });

    // Pingu se calme
    let wasMad = false;
    effect(() => {
      const mad = this.isMad();
      untracked(() => {
        if (wasMad && !mad) this.pingu.say(LINES.calmedDown, 'context');
        if (mad && !wasMad) this.tryStealOrNot(true);
      });
      wasMad = mad;
    });

    // Pingu annonce les jetons gagnés (sans couper une réponse en cours)
    effect(() => {
      const gain = this.chips.lastGain();
      if (!gain) return;
      untracked(() => {
        if (this.message()?.kind === 'reply') return;
        const s = gain.amount > 1 ? 's' : '';
        this.pingu.say(`+${gain.amount} jeton${s} : ${gain.reason}. Total : ${this.chips.balance()}.`, 'context', 5000);
      });
    });

    window.addEventListener('error', this.onError);
    window.addEventListener('unhandledrejection', this.onError);

    // Première visite
    try {
      if (!localStorage.getItem('pingu-met')) {
        localStorage.setItem('pingu-met', '1');
        setTimeout(() => this.pingu.say(LINES.intro, 'help', 12000), 1200);
      }
    } catch {
      /* ignore */
    }

    this.scheduleTick();
    this.idleTimer = setInterval(() => this.checkIdle(), 2000);
  }

  ngOnDestroy(): void {
    clearTimeout(this.tickTimer);
    clearTimeout(this.walkTimer);
    clearInterval(this.idleTimer);
    window.removeEventListener('error', this.onError);
    window.removeEventListener('unhandledrejection', this.onError);
    this.returnAll(true);
  }

  // ============================================================
  //  Boucle de décision
  // ============================================================

  private scheduleTick(): void {
    const base = this.pingu.config().tickMs;
    const ms = (this.isMad() ? base / 2 : base) * (0.7 + Math.random() * 0.6);
    this.tickTimer = setTimeout(() => {
      this.tick();
      this.scheduleTick();
    }, ms);
  }

  private tick(): void {
    const s = this.settings();
    if (s.minimized || this.dragging() || this.chatOpen() || this.panelOpen() || this.museum.warningModalOpen()) return;
    const cfg = this.pingu.config();
    const mad = this.isMad();
    const r = Math.random();

    if (mad && s.level >= 1 && r < 0.5) {
      if (!this.tryStealOrNot(true)) this.wander();
      return;
    }

    let acc = cfg.steal;
    if (r < acc) {
      if (this.tryStealOrNot()) return;
    }
    acc += cfg.climb;
    if (r < acc) {
      this.climbSomething();
      return;
    }
    acc += cfg.wander;
    if (r < acc) {
      this.wander();
      return;
    }
    acc += cfg.chatter;
    if (r < acc) {
      if (s.level === 3) {
        this.pingu.say(pick(LINES.clippy), 'chatter');
        this.walkTo(this.vw() / 2 - W / 2 + (Math.random() - 0.5) * 200, this.floorY());
      } else if (mad) {
        this.pingu.say(pick(LINES.mad), 'chatter');
      } else {
        this.pingu.say(pick(this.museum.loreMode() ? LINES.chatterLore : LINES.chatterOfficial), 'chatter');
      }
    }
  }

  // ============================================================
  //  Déplacements
  // ============================================================

  private vw(): number {
    return typeof window !== 'undefined' ? window.innerWidth : 1280;
  }

  private floorY(): number {
    return (typeof window !== 'undefined' ? window.innerHeight : 800) - H - 8;
  }

  private walkTo(x: number, y: number, opts: { ms?: number; easing?: 'linear' | 'ease-in' } = {}): Promise<void> {
    const tx = Math.max(8, Math.min(this.vw() - W - 8, x));
    const ty = Math.max(8, Math.min(this.floorY(), y));
    const { x: cx, y: cy } = this.pos();
    const dist = Math.hypot(tx - cx, ty - cy);
    const speed = this.isMad() ? 1.6 : 3.2; // ms par pixel
    const ms = this.pingu.reducedMotion() ? 0 : (opts.ms ?? Math.min(2600, dist * speed));

    if (Math.abs(tx - cx) > 2) this.facing.set(tx < cx ? -1 : 1);
    this.easing.set(opts.easing ?? 'linear');
    this.moveMs.set(ms);
    this.pos.set({ x: tx, y: ty });
    this.walking.set(ms > 0);

    clearTimeout(this.walkTimer);
    return new Promise((resolve) => {
      this.walkTimer = setTimeout(() => {
        this.walking.set(false);
        resolve();
      }, ms);
    });
  }

  private fall(): void {
    this.perch = null;
    const { x, y } = this.pos();
    const floor = this.floorY();
    if (y >= floor - 1) return;
    this.walkTo(x, floor, { ms: Math.min(700, 200 + (floor - y) * 0.8), easing: 'ease-in' });
  }

  private wander(): void {
    this.perch = null;
    this.walkTo(Math.random() * (this.vw() - W), this.floorY());
  }

  /** Éléments sur lesquels Pingu peut grimper. */
  private climbables(): HTMLElement[] {
    const els = Array.from(
      document.querySelectorAll<HTMLElement>('main h1, main h2, main article, main button, main img, main li, header a'),
    );
    return els.filter((el) => {
      if (this.host.contains(el) || el.closest('[role="dialog"]')) return false;
      const r = el.getBoundingClientRect();
      return r.width >= W && r.height > 10 && r.top > H + 20 && r.bottom < window.innerHeight - 10 && r.top < window.innerHeight;
    });
  }

  private async climbSomething(): Promise<void> {
    const el = pick(this.climbables());
    if (!el) return this.wander();
    await this.perchOn(el);
  }

  private async perchOn(el: Element): Promise<void> {
    const r = el.getBoundingClientRect();
    const dx = Math.random() * Math.max(0, r.width - W);
    this.perch = null;
    await this.walkTo(r.left + dx, r.top - H + 6);
    if (el.isConnected) this.perch = { el, dx };
  }

  /** Pingu reste "posé" sur son élément quand la page défile. */
  @HostListener('window:scroll')
  onScroll(): void {
    this.markActivity();
    if (this.perch && !this.walking() && !this.dragging()) {
      const { el, dx } = this.perch;
      if (!el.isConnected) return this.fall();
      const r = el.getBoundingClientRect();
      if (r.top - H < 0 || r.top > window.innerHeight) return this.fall();
      this.moveMs.set(0);
      this.pos.set({ x: r.left + dx, y: r.top - H + 6 });
    }
    // A-t-on lu toute la frise ?
    if (
      window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 40 &&
      document.querySelector('[data-years]') &&
      this.once('read-all')
    ) {
      this.pingu.say(LINES.readAll, 'context');
    }
  }

  @HostListener('window:resize')
  onResize(): void {
    this.perch = null;
    const { x, y } = this.pos();
    this.moveMs.set(0);
    this.pos.set({ x: Math.min(x, this.vw() - W - 8), y: Math.min(y, this.floorY()) });
  }

  // ============================================================
  //  Vol de boutons
  // ============================================================

  /** Renvoie true si Pingu est parti voler quelque chose. */
  private tryStealOrNot(force = false): boolean {
    const s = this.settings();
    if (s.minimized || s.muted || s.level === 0 || (!force && s.level < 2)) return false;
    if (this.museum.warningModalOpen() || this.stolen().length >= MAX_STOLEN) return false;

    const taken = new Set(this.stolen().map((x) => x.el));
    const candidates = Array.from(document.querySelectorAll<HTMLElement>('main button, main a, header button')).filter((el) => {
      if (taken.has(el) || this.host.contains(el) || el.closest('[role="dialog"]')) return false;
      const r = el.getBoundingClientRect();
      return r.width > 0 && r.height > 0 && r.top > 0 && r.bottom < window.innerHeight && getComputedStyle(el).visibility !== 'hidden';
    });
    const target = pick(candidates);
    if (!target) return false;

    const r = target.getBoundingClientRect();
    this.perch = null;
    this.walkTo(r.left + r.width / 2 - W / 2, r.top - H / 2).then(() => {
      if (!target.isConnected || this.settings().minimized) return;
      const label = (target.getAttribute('aria-label') || target.textContent || 'un bouton').trim().replace(/\s+/g, ' ').slice(0, 40);
      target.style.visibility = 'hidden';
      this.stolen.update((list) => [...list, { el: target, label }]);
      this.pingu.say(LINES.stole(label), 'context');
      setTimeout(() => this.fall(), 400);
    });
    return true;
  }

  returnAll(silent = false): void {
    const list = this.stolen();
    if (!list.length) return;
    for (const { el } of list) if (el.isConnected) el.style.visibility = '';
    this.stolen.set([]);
    if (!silent) this.pingu.say(LINES.returned(list.length), 'reply');
  }

  // ============================================================
  //  Interactions avec Pingu (souris, tactile, clavier)
  // ============================================================

  onPointerDown(e: PointerEvent): void {
    if (e.button !== 0) return;
    const { x, y } = this.pos();
    this.drag = {
      startX: e.clientX,
      startY: e.clientY,
      offX: e.clientX - x,
      offY: e.clientY - y,
      lastX: e.clientX,
      lastY: e.clientY,
      lastT: performance.now(),
      vx: 0,
      vy: 0,
      moved: false,
    };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  }

  onPointerMove(e: PointerEvent): void {
    const d = this.drag;
    if (!d) return;
    if (!d.moved && Math.hypot(e.clientX - d.startX, e.clientY - d.startY) < 6) return;
    if (!d.moved) {
      d.moved = true;
      this.dragging.set(true);
      this.perch = null;
      clearTimeout(this.walkTimer);
      this.walking.set(false);
      this.pingu.say(pick(LINES.dragged), 'chatter');
    }
    const now = performance.now();
    const dt = Math.max(1, now - d.lastT);
    const dx = e.clientX - d.lastX;
    d.vx = dx / dt;
    d.vy = (e.clientY - d.lastY) / dt;
    d.lastX = e.clientX;
    d.lastY = e.clientY;
    d.lastT = now;

    if (Math.abs(dx) > 1) this.facing.set(dx < 0 ? -1 : 1);
    this.moveMs.set(0);
    this.pos.set({
      x: Math.max(0, Math.min(this.vw() - W, e.clientX - d.offX)),
      y: Math.max(0, Math.min(this.floorY(), e.clientY - d.offY)),
    });
  }

  onPointerUp(): void {
    const d = this.drag;
    this.drag = null;
    if (!d?.moved) return;
    this.dragging.set(false);
    this.justDragged = true;

    const speed = Math.hypot(d.vx, d.vy);
    this.pingu.annoy(speed > 1.5 ? 3 : 1);
    if (speed > 1.5) this.pingu.say(pick(LINES.thrown), 'chatter');

    // Lâché au-dessus d'un élément ? Pingu s'y pose.
    const { x, y } = this.pos();
    const under = document
      .elementsFromPoint(x + W / 2, y + H + 4)
      .find(
        (el) =>
          !this.host.contains(el) &&
          el !== document.documentElement &&
          el !== document.body &&
          el.tagName !== 'MAIN' &&
          el.getBoundingClientRect().height < window.innerHeight * 0.6,
      );
    if (under) {
      const r = under.getBoundingClientRect();
      if (r.top - H >= 0) {
        this.moveMs.set(this.pingu.reducedMotion() ? 0 : 150);
        this.pos.set({ x, y: r.top - H + 6 });
        this.perch = { el: under, dx: x - r.left };
        return;
      }
    }
    this.fall();
  }

  /** Clic souris, Entrée ou Espace sur Pingu. */
  onActivate(): void {
    if (this.justDragged) {
      this.justDragged = false;
      return;
    }
    const now = Date.now();
    this.clickTimes = [...this.clickTimes.filter((t) => now - t < 1500), now];
    if (this.clickTimes.length >= 4) {
      this.clickTimes = [];
      this.pingu.annoy(3);
      this.pingu.say(pick(LINES.clickSpam), 'reply');
      return;
    }
    if (this.stolen().length) {
      this.returnAll();
      return;
    }
    this.toggleChat();
  }

  onPinguKeydown(e: KeyboardEvent): void {
    const step = e.shiftKey ? 60 : 20;
    const moves: Record<string, [number, number]> = {
      ArrowLeft: [-step, 0],
      ArrowRight: [step, 0],
      ArrowUp: [0, -step],
      ArrowDown: [0, step],
    };
    const m = moves[e.key];
    if (!m) return;
    e.preventDefault();
    this.perch = null;
    const { x, y } = this.pos();
    this.walkTo(x + m[0], y + m[1], { ms: this.pingu.reducedMotion() ? 0 : 120 });
  }

  // ============================================================
  //  Chat
  // ============================================================

  toggleChat(force?: boolean): void {
    const open = force ?? !this.chatOpen();
    this.chatOpen.set(open);
    if (open) {
      this.pingu.clearMessage();
      setTimeout(() => this.chatField()?.nativeElement.focus(), 0);
    }
  }

  send(e: Event): void {
    e.preventDefault();
    const field = this.chatField()?.nativeElement;
    if (!field) return;
    const text = field.value;
    field.value = '';
    this.markActivity();

    if (this.quiz && this.answerQuiz(text)) return;

    const result = reply(text, { lore: this.museum.loreMode(), trade: this.trade, refusals: this.refusals });
    for (const action of result.actions) this.apply(action);
    if (result.text) this.pingu.say(result.text, 'reply');
  }

  private apply(a: BrainAction): void {
    switch (a.type) {
      case 'goto':
        this.goToYear(a.year);
        break;
      case 'mute':
        this.chatOpen.set(false);
        setTimeout(() => this.pingu.update({ muted: true }), 2500);
        break;
      case 'level':
        this.pingu.update({ level: a.level });
        break;
      case 'anger':
        this.pingu.annoy(a.amount);
        break;
      case 'calm':
        this.pingu.calm();
        break;
      case 'trade':
        this.trade = a.state;
        this.refusals = a.refusals;
        break;
      case 'quiz':
        this.startQuiz();
        break;
    }
  }

  /** Quiz : Pingu pose une question sur la frise, une bonne réponse rapporte 2 jetons. */
  private startQuiz(): void {
    const pool = MUSEUM_EXHIBITS.filter((e) => !this.chips.hasEarned('quiz:' + e.id));
    if (!pool.length) {
      this.pingu.say('Tu as répondu à toutes les questions. Pingu n’a plus de jetons à donner.', 'reply');
      return;
    }
    const exhibit = pick(pool);
    this.quiz = exhibit;
    const title = this.museum.loreMode() ? exhibit.titleLore : exhibit.titleOfficial;
    this.pingu.say(`Question à 2 jetons : en quelle année « ${title} » ? (ou « passe »)`, 'reply', 20000);
  }

  /** Renvoie true si le message était une réponse au quiz. */
  private answerQuiz(text: string): boolean {
    const exhibit = this.quiz;
    if (!exhibit) return false;
    const t = text.toLowerCase();

    if (/passe|annule|stop|sais pas/.test(t)) {
      this.quiz = null;
      this.pingu.say(`C’était ${exhibit.year}. Pingu garde ses jetons.`, 'reply');
      return true;
    }
    const match = t.match(/\b(20\d{2})\b/);
    if (!match) {
      this.pingu.say('Réponds par une année (ex. 2021). Ou écris « passe ».', 'reply');
      return true;
    }

    this.quiz = null;
    const year = parseInt(match[1], 10);
    const [start, end] = exhibit.id.split('-').map((n) => parseInt(n, 10));
    const correct = year >= start && year <= (Number.isNaN(end) || end === undefined ? start : end);

    if (correct) {
      this.pingu.say(`Exact : ${exhibit.year} ! +2 jetons. Encore ? Écris « quiz ».`, 'reply');
      this.chips.earnOnce('quiz:' + exhibit.id, 2, 'bonne réponse au quiz');
    } else {
      this.pingu.annoy(1);
      this.pingu.say(`Non. C’était ${exhibit.year}. Pingu garde les jetons. Réessaie avec « quiz ».`, 'reply');
    }
    return true;
  }

  /** Aide concrète : fait défiler la frise jusqu'à l'année demandée. */
  private goToYear(year: number, retry = 0): void {
    const items = Array.from(document.querySelectorAll<HTMLElement>('[data-years]'));

    if (!items.length) {
      if (retry === 0) {
        this.router.navigateByUrl('/landing');
        setTimeout(() => this.goToYear(year, 1), 400);
      } else {
        this.pingu.say('Pingu ne trouve pas la frise. Pingu est perdu.', 'reply');
      }
      return;
    }

    const ranges = items.map((el) => {
      const [a, b] = (el.dataset['years'] ?? '').split('-').map((n) => parseInt(n, 10));
      return { el, start: a, end: Number.isNaN(b) ? a : b };
    });
    const exact = ranges.find((r) => year >= r.start && year <= r.end);

    // L'année est peut-être masquée par le filtre d'aile
    if (!exact && this.museum.selectedWing() !== 'all' && retry < 2) {
      this.museum.selectWing('all');
      setTimeout(() => this.goToYear(year, retry + 1), 80);
      return;
    }

    const target =
      exact ?? ranges.reduce((best, r) => (Math.abs(r.start - year) < Math.abs(best.start - year) ? r : best));
    const el = target.el;
    const smooth = !this.pingu.reducedMotion();

    el.scrollIntoView({ behavior: smooth ? 'smooth' : 'auto', block: 'center' });
    el.setAttribute('tabindex', '-1');
    el.focus({ preventScroll: true });
    el.style.outline = '3px solid #D62839';
    el.style.outlineOffset = '8px';
    setTimeout(() => {
      el.style.outline = '';
      el.style.outlineOffset = '';
    }, 2500);

    this.pingu.say(
      exact ? `Voilà ${year}. Pingu est un guide formidable.` : `Rien en ${year}. Pingu t’emmène au plus proche : ${target.start}.`,
      'reply',
    );

    const card = el.querySelector('article') ?? el;
    setTimeout(() => this.perchOn(card), smooth ? 700 : 50);
  }

  // ============================================================
  //  Inactivité et raccourcis globaux
  // ============================================================

  @HostListener('window:pointermove')
  @HostListener('window:pointerdown')
  markActivity(): void {
    this.lastActivity = Date.now();
    this.idleWarned = false;
  }

  private checkIdle(): void {
    const idleMs = this.pingu.config().idleMs;
    if (!idleMs || this.idleWarned || document.hidden) return;
    if (Date.now() - this.lastActivity > idleMs) {
      this.idleWarned = true;
      // L'inactivité déclenche un conseil utile : on le montre même hors bavardage
      this.pingu.say(pick(LINES.idle), 'help');
      if (this.pingu.level() === 3) this.walkTo(this.vw() / 2 - W / 2, window.innerHeight / 2 - H / 2);
    }
  }

  @HostListener('window:keydown', ['$event'])
  onGlobalKey(e: KeyboardEvent): void {
    this.markActivity();
    // Alt+P : parler à Pingu
    if (e.altKey && (e.key === 'p' || e.key === 'P' || e.code === 'KeyP')) {
      e.preventDefault();
      if (this.settings().minimized) this.pingu.update({ minimized: false });
      setTimeout(() => this.toggleChat(true), 0);
      return;
    }
    if (e.key === 'Escape') {
      if (this.chatOpen()) {
        this.chatOpen.set(false);
        this.pinguBtn()?.nativeElement.focus();
      }
      if (this.panelOpen()) this.panelOpen.set(false);
    }
  }

  // ============================================================
  //  Réglages
  // ============================================================

  setLevel(value: string): void {
    const level = Math.max(0, Math.min(3, parseInt(value, 10) || 0)) as PinguLevel;
    this.pingu.update({ level });
    if (level === 3) this.pingu.say('Mode Clippy. Pingu sera là. Toujours.', 'reply');
  }

  setMuted(muted: boolean): void {
    this.pingu.update({ muted });
    if (muted) {
      this.pingu.clearMessage();
      this.returnAll(true);
    } else {
      this.pingu.say('Pingu peut reparler. Merci.', 'reply');
    }
  }

  toggleMinimized(): void {
    const minimized = !this.settings().minimized;
    this.pingu.update({ minimized });
    if (minimized) {
      this.returnAll(true);
      this.chatOpen.set(false);
      this.pingu.clearMessage();
    }
  }

  // ============================================================
  //  Utilitaires
  // ============================================================

  /** true la première fois qu'on l'appelle avec cette clé dans la session. */
  private once(key: string): boolean {
    try {
      const k = 'pingu-once:' + key;
      if (sessionStorage.getItem(k)) return false;
      sessionStorage.setItem(k, '1');
    } catch {
      /* ignore */
    }
    return true;
  }
}
