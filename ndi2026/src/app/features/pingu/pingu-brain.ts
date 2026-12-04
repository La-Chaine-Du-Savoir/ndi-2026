/**
 * Le "cerveau" de Pingu. Pingu est un AI. (Pingu est des expressions régulières.)
 * Fonctions pures : aucune dépendance Angular, facile à tester et à enrichir.
 */
import { MuseumWing } from '../../data/museum.data';
import { PinguLevel } from './pingu.service';
import { computeBoosterOdds, formatPercent } from '../tcg/booster-shop';
import { BOOSTER_COST } from '../../services/chips.service';

export const pick = <T>(arr: readonly T[]): T => arr[Math.floor(Math.random() * arr.length)];

// ============================================================
//  Répliques
// ============================================================

export const LINES = {
  intro:
    'Pingu. Clique sur Pingu pour lui parler, glisse-le pour le déplacer. Au clavier : Alt+P. Pour faire taire Pingu : ⚙ en bas à droite.',

  chatterOfficial: [
    'Pingu.',
    'Juste. Pingu.',
    'Tout ici est vrai. Officiellement.',
    'Pingu trouve cette frise très… officielle.',
    'Il manque des choses dans cette histoire. Pingu dit rien.',
    'Tu savais que 2006, c’est l’an 1 ? Non ? Normal.',
    'Pingu a lu toute la frise. Deux fois. Pingu s’ennuie.',
  ],
  chatterLore: [
    'Pingu porte la même chemise qu’Antoine. Coïncidence ? Non.',
    'Demande à Pingu « qui est Nosman ? ». Pingu sait.',
    'Pingu a un avis sur le langage R. Il est négatif.',
    'La chaussure droite d’Antoine sent encore les bonnes ondes.',
    'Pingu.',
    'Pingu n’a rien à voir avec l’empire Pingu. Rien. Du tout.',
  ],
  clippy: [
    'Il semble que vous essayiez de lire une frise. Voulez-vous de l’aide ?',
    'Il semble que vous bougiez la souris. Voulez-vous que Pingu la bouge pour vous ?',
    'Astuce : vous pouvez cliquer sur des choses.',
    'Pingu est toujours là. Pingu sera toujours là.',
    'Voulez-vous rédiger une lettre ? Non ? Pingu demandera encore dans 4 secondes.',
    'Pingu a remarqué que vous ne parlez pas à Pingu. Pingu est triste.',
  ],
  mad: [
    'PINGU EST FÂCHÉ.',
    'NE TOUCHE PLUS PINGU.',
    'PINGU VA VOLER TOUS TES BOUTONS.',
    'GRRRRR.',
    'PINGU SE SOUVIENDRA DE ÇA.',
  ],
  calmedDown: 'Pingu… s’est calmé. Pour l’instant.',
  idle: [
    'Tu es encore là ? Pingu s’ennuie. Tape une année (ex. « 2035 ») et Pingu t’y emmène.',
    'Pingu croit que tu dors. Pingu en profite pour regarder tes boutons.',
    'Perdu ? Clique sur Pingu et écris « aide ».',
    'Tu veux des jetons ? Clique sur Pingu et écris « quiz ». Pingu pose des questions, Pingu paie.',
  ],
  dragged: ['Hé !', 'Pingu marche tout seul.', 'Lâche Pingu.', 'Pingu a le vertige.'],
  thrown: ['AÏE.', 'Pingu va s’en souvenir.', 'On ne lance pas Pingu.'],
  clickSpam: ['Arrête de cliquer sur Pingu.', 'Pingu n’est pas un bouton. Enfin si. Mais non.'],
  stole: (label: string) => `Pingu a pris « ${label} ». Clique sur Pingu pour le récupérer.`,
  returned: (n: number) =>
    n > 1 ? `Bon. Pingu rend les ${n} boutons. Pour cette fois.` : 'Bon. Pingu rend le bouton. Pour cette fois.',
  error: [
    'Pingu a vu une erreur dans la console. C’est pas Pingu.',
    'Une erreur JavaScript ! Pingu accuse Nosman.',
  ],
  loreOn: ['Tu as levé la censure. Pingu t’avait prévenu.', 'Bienvenue dans les vraies archives. Pingu savait tout.'],
  loreOff: ['Retour à l’histoire officielle. Lâche.', 'Ignorance retrouvée. Pingu respecte.'],
  modalOpen: ['Hésite pas. Ou si. Pingu juge.', 'Choc mémoriel garanti. Pingu a testé.'],
  modalCancel: ['Peureux.', 'Pingu note : « a eu peur de la vérité ».'],
  readAll: 'Tu as tout lu ? Même 2029 ? Pingu est impressionné.',
  wing: {
    all: 'Toutes les ailes. Ambitieux.',
    reliques: 'L’aile des reliques. Il y a deux chaussures. Pingu a compté.',
    tech: 'L’aile tech. Pingu est un AI. Pingu est dans l’aile tech.',
    ecologie: 'L’aile écologie. Pingu aime la banquise. Il en reste un peu.',
    spatial: 'L’aile spatiale. Pingu préfère ne pas parler de 2039.',
  } satisfies Record<MuseumWing, string>,
} as const;

/** Réaction à l'arrivée sur une page. `help` = utile, montré même en mode discret. */
export function pageLine(url: string): { text: string; kind: 'help' | 'context' } | null {
  const path = url.split(/[?#]/)[0];
  if (path === '/' || path.startsWith('/landing')) {
    return {
      kind: 'help',
      text: 'Bienvenue au musée. Cherche une date ? Clique sur Pingu et tape l’année : Pingu t’y emmène.',
    };
  }
  if (path.startsWith('/viewer')) {
    return {
      kind: 'help',
      text: 'Viewer 3D : glisser pour tourner, molette pour zoomer, clic droit pour déplacer. Pingu a testé.',
    };
  }
  if (path.startsWith('/tcg')) {
    return {
      kind: 'help',
      text: `Bienvenue au casino du musée. Un booster coûte ${BOOSTER_COST} jetons. Pour en gagner : visite le musée 3D, lis les archives, ou écris « quiz » à Pingu.`,
    };
  }
  return null;
}

// ============================================================
//  Dialogue
// ============================================================

export type TradeState = 'idle' | 'asking';

export interface BrainContext {
  lore: boolean;
  trade: TradeState;
  refusals: number;
}

export type BrainAction =
  | { type: 'goto'; year: number }
  | { type: 'mute' }
  | { type: 'level'; level: PinguLevel }
  | { type: 'anger'; amount: number }
  | { type: 'calm' }
  | { type: 'trade'; state: TradeState; refusals: number }
  | { type: 'quiz' };

export interface BrainResult {
  text: string;
  actions: BrainAction[];
}

const normalize = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim();

const LORE: { re: RegExp; text: string }[] = [
  {
    re: /\bnosman\b/,
    text: 'Nosman. Arrivé en 2009. Aime les manèges, la barbe à papa et l’over-engineering. Fils de l’empire DO. Parti pour toujours en 2045. Peepo sad.',
  },
  {
    re: /thi&?bo|thibo/,
    text: 'Thi&Bo. Ami d’Antoine depuis 2016, inventeur du nom « An-Toine ». Créateur d’AntoinAI en 2030. Pingu respecte.',
  },
  {
    re: /\bpere\b|stephane|arnaud|andres/,
    text: 'Le vrai père d’Antoine ? Stéphane, Arnaud ou Andres… Réponse en 2046. Pingu spoile pas. (C’est Stéphane.)',
  },
  {
    re: /tigre|bengale|guitare/,
    text: 'Le Tigre. Pas un tigre : un gouverneur de secte avec une guitare. Devenu prophète en 2044.',
  },
  {
    re: /rodaiz|empereur/,
    text: 'L’Empereur Rodaiz. A brisé le moral de Thi&Bo en 2023. Détruit par AntoinAI en 2030. Bien fait.',
  },
  {
    re: /chaussure|relique/,
    text: 'Deux reliques : la chaussure gauche (2006, perdue au combat) et la droite (2025, donnée à Thi&Bo). Pingu cherche encore les lacets.',
  },
  {
    re: /raton|ko ?rant|faux rai/,
    text: 'Ko RanT1, roi des ratons-laveurs de la Faux Rai. A retrouvé Antoine en criant sous un plaid. Méthode validée par Pingu.',
  },
  {
    re: /europa|bourgogne|\beu\b/,
    text: 'Europa Universalis. 262 800 heures. Une dernière run sur la Bourgogne. Antoine est parti heureux.',
  },
  {
    re: /langage r\b|\ben r\b|\ble r\b/,
    text: 'Le R. Interdit dans Andromède. A déclenché une guerre en 2039. Pingu code en Pingu.',
  },
  {
    re: /empire pingu|pingu gang|andromede/,
    text: 'L’empire Pingu ? Jamais entendu parler. Pingu est un AI. Pingu est innocent.',
  },
  {
    re: /antoinai|\bia\b/,
    text: 'AntoinAI : l’IA la plus puissante du marché, sortie en 2030. Tourne avec une ampoule LED. Pingu est jaloux.',
  },
  {
    re: /antoine/,
    text: 'Antoine. Arrivé en 2006 (an 1 AA), chemise bleue, lunettes. A sauvé le monde, perdu une chaussure, joué 262 800 h à Europa Universalis.',
  },
];

const GOOD_CARD = /legendaire|legendary|rare|holo|shiny|antoine|chaussure|relique|\bgold\b|\bor\b|secrete/;

export function reply(raw: string, ctx: BrainContext): BrainResult {
  const t = normalize(raw);
  const say = (text: string, ...actions: BrainAction[]): BrainResult => ({ text, actions });

  if (!t) return say('Pingu attend.');

  // --- Échange de cartes en cours ---
  if (ctx.trade === 'asking') {
    if (/annule|laisse tomber|non merci|stop/.test(t)) {
      return say('Tant pis. Pingu garde ses cartes.', { type: 'trade', state: 'idle', refusals: 0 });
    }
    if (GOOD_CARD.test(t)) {
      return say(
        `« ${raw.trim()} »… Hmm. Marché conclu. Pingu te donne en échange : « Nosman en maillot de bain » (commune). Pingu pas con.`,
        { type: 'trade', state: 'idle', refusals: 0 },
      );
    }
    const refusals = ctx.refusals + 1;
    if (refusals >= 3) {
      return say('TROIS CARTES NULLES. PINGU EST VEXÉ.', { type: 'trade', state: 'idle', refusals: 0 }, { type: 'anger', amount: 6 });
    }
    return say(
      pick(['Non. Carte nulle. Pingu pas con.', 'Tu crois que Pingu est né hier ? Non.', 'Pingu préfère manger la carte.']) +
        ' Une autre ?',
      { type: 'trade', state: 'asking', refusals },
      { type: 'anger', amount: 1 },
    );
  }

  // --- Insultes ---
  if (/\b(nul|con|conne|idiot|debile|tg|ta gueule|moche|stupide|nique)\b/.test(t)) {
    return say(pick(LINES.mad), { type: 'anger', amount: 4 });
  }

  // --- Excuses ---
  if (/pardon|desole|excuse|calme/.test(t)) {
    return say('Pingu pardonne. Cette fois.', { type: 'calm' });
  }

  // --- Contrôle par la voix (enfin, le clavier) ---
  if (/tais|chut|silence|ferme la|tg pingu/.test(t)) {
    return say('D’accord. Pingu se tait. (⚙ en bas à droite pour le réveiller.)', { type: 'mute' });
  }
  if (/clippy|insupportable/.test(t)) {
    return say('Mode Clippy activé. Tu l’auras voulu.', { type: 'level', level: 3 });
  }
  if (/discret|moins|calme toi/.test(t)) {
    return say('Pingu sera discret. Presque.', { type: 'level', level: 0 });
  }
  if (/bavard/.test(t)) {
    return say('Pingu va parler. Beaucoup.', { type: 'level', level: 2 });
  }

  // --- Aide ---
  if (/^aide|help|^\?$|que faire|quoi faire|raccourci|commande/.test(t)) {
    return say(
      'Pingu sait faire : « quiz » → question à 2 jetons. « probas » → chances des boosters. « 2035 » → t’emmène à cette année. « 2030 en AA » → convertit. « Qui est Nosman ? » → archives (mode lore). « échange » → cartes TCG. « chut » → silence. Alt+P → parler à Pingu, Échap → fermer.',
    );
  }

  // --- Casino : quiz, jetons, probabilités ---
  if (/^quiz|question/.test(t)) {
    return say('', { type: 'quiz' });
  }
  if (/jeton/.test(t)) {
    return say(
      `Jetons : +1 par œuvre approchée dans le musée 3D, +1 par dossier lu en mode lore, +2 par bonne réponse au quiz, +3 à la première levée de censure. Un booster coûte ${BOOSTER_COST} jetons. Écris « quiz » pour commencer.`,
    );
  }
  if (/proba|chance|taux|pourcent|%/.test(t)) {
    const odds = computeBoosterOdds();
    const epic = odds.find((o) => o.rarity === 'epique');
    const legend = odds.find((o) => o.rarity === 'legendaire');
    return say(
      `Pingu a fait les calculs. Par booster : ${formatPercent(epic?.atLeastOneOrBetter ?? 0)} de chances d’avoir au moins une Épique ou mieux, ${formatPercent(legend?.atLeastOneOrBetter ?? 0)} pour une Légendaire. La banque gagne toujours. Sauf contre Antoine.`,
    );
  }

  // --- Calendrier AA ---
  const aaToYear = t.match(/(?:an\s*)?(-?\d{1,2})\s*(?:aa|apres antoine)\b/);
  const fourDigits = t.match(/\b(19\d{2}|20\d{2})\b/);
  if (aaToYear && !fourDigits) {
    const n = parseInt(aaToYear[1], 10);
    const year = n > 0 ? n + 2005 : 2005;
    return say(`L’an ${n} AA, c’est ${year}. Pingu t’y emmène.`, { type: 'goto', year });
  }
  if (fourDigits && /\baa\b|an-?toine|antoine|convert/.test(t)) {
    const year = parseInt(fourDigits[1], 10);
    const aa = year - 2005;
    return say(aa >= 1 ? `${year} = an ${aa} AA (année − 2005).` : `${year}, c’est avant Antoine : an ${aa - 1} BA. Les temps sombres.`);
  }

  // --- Aller à une année ---
  if (fourDigits) {
    const year = parseInt(fourDigits[1], 10);
    if (year < 2005 || year > 2046) return say('Pingu connaît seulement 2005 à 2046. Le reste n’est pas archivé.');
    return say('', { type: 'goto', year });
  }

  // --- Échange de cartes ---
  if (/echang|trade|carte|tcg/.test(t)) {
    return say('Pingu veut bien échanger. Écris le nom de ta carte. Pingu veut des BONNES cartes.', {
      type: 'trade',
      state: 'asking',
      refusals: 0,
    });
  }

  // --- Questions sur le lore ---
  const lore = LORE.find((l) => l.re.test(t));
  if (lore) {
    if (!ctx.lore) {
      return say('Dossier classifié. Pingu sait rien. Officiellement. (Indice : le bouton « Lever la censure ».)');
    }
    return say(lore.text);
  }

  // --- Divers ---
  if (/^(salut|bonjour|coucou|yo|hello|wesh)/.test(t)) return say(pick(['Pingu.', 'Salut. Pingu.', 'Pingu te salue.']));
  if (/qui es|t'es qui|tu es qui|c'est quoi pingu|^pingu\b/.test(t)) {
    return say('Pingu est un AI. Pingu sait tout. Pingu dit pas tout.');
  }
  if (/merci/.test(t)) return say('Pingu accepte les remerciements. Et les cartes rares.');

  return say(
    pick([
      'Pingu.',
      'Juste. Pingu.',
      'Pingu n’a pas compris. Pingu fait semblant : oui.',
      'Pingu est un AI. Pingu réfléchit… Non.',
      'Essaie « aide ». Pingu est patient. Un peu.',
    ]),
  );
}
