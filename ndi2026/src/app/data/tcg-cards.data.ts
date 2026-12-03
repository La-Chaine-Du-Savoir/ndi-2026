import { MuseumWing } from './museum.data';

export type CardWing = Exclude<MuseumWing, 'all'>;

export type CardRarity = 'commune' | 'peu_commune' | 'rare' | 'epique' | 'legendaire';

export const CARD_RARITIES: CardRarity[] = [
  'commune',
  'peu_commune',
  'rare',
  'epique',
  'legendaire',
];

export interface TcgCard {
  id: string;
  number: number;
  name: string;
  wing: CardWing;
  /** Solid hex color used as the artwork rectangle template until real images are added. */
  templateColor: string;
  /** Optional path/URL for future card illustration. */
  imageUrl?: string;
  year: string;
  description: string;
  loreNote: string;
}

export interface BoosterPullCard {
  card: TcgCard;
  rarity: CardRarity;
  isNew: boolean;
}

export const BOOSTER_SIZE = 4;

export function makeCardVariantKey(cardId: string, rarity: CardRarity): string {
  return `${cardId}::${rarity}`;
}

export function parseCardVariantKey(key: string): { cardId: string; rarity: CardRarity } | null {
  const separatorIndex = key.indexOf('::');
  if (separatorIndex <= 0) {
    return null;
  }

  const cardId = key.slice(0, separatorIndex);
  const rarity = key.slice(separatorIndex + 2) as CardRarity;
  if (!CARD_RARITIES.includes(rarity)) {
    return null;
  }

  return { cardId, rarity };
}

export const RARITY_META: Record<
  CardRarity,
  {
    label: string;
    rank: number;
    weight: number;
    guaranteedWeight: number;
    badgeClass: string;
    cardFrameClass: string;
    dotClass: string;
  }
> = {
  commune: {
    label: 'Commune',
    rank: 0,
    weight: 45,
    guaranteedWeight: 0,
    badgeClass: 'bg-slate-700/80 text-slate-200 border-slate-500/50',
    cardFrameClass: 'border-slate-600/80',
    dotClass: 'bg-slate-400',
  },
  peu_commune: {
    label: 'Peu commune',
    rank: 1,
    weight: 28,
    guaranteedWeight: 0,
    badgeClass: 'bg-emerald-500/20 text-emerald-200 border-emerald-400/60',
    cardFrameClass:
      'border-emerald-400/85 shadow-[0_0_24px_rgba(16,185,129,0.4)] ring-1 ring-emerald-400/35',
    dotClass: 'bg-emerald-400',
  },
  rare: {
    label: 'Rare',
    rank: 2,
    weight: 16,
    guaranteedWeight: 70,
    badgeClass: 'bg-sky-500/20 text-sky-200 border-sky-400/70',
    cardFrameClass:
      'border-sky-400/90 shadow-[0_0_28px_rgba(56,189,248,0.48)] ring-1 ring-sky-400/40',
    dotClass: 'bg-sky-400',
  },
  epique: {
    label: 'Épique',
    rank: 3,
    weight: 8,
    guaranteedWeight: 22,
    badgeClass: 'bg-purple-500/20 text-purple-200 border-purple-400/70',
    cardFrameClass:
      'border-purple-400/90 shadow-[0_0_30px_rgba(168,85,247,0.52)] ring-1 ring-purple-400/45',
    dotClass: 'bg-purple-400',
  },
  legendaire: {
    label: 'Légendaire',
    rank: 4,
    weight: 3,
    guaranteedWeight: 8,
    badgeClass: 'bg-amber-500/25 text-amber-200 border-amber-300/80',
    cardFrameClass:
      'border-amber-400 shadow-[0_0_36px_rgba(245,158,11,0.65)] ring-1 ring-amber-300/60',
    dotClass: 'bg-amber-400',
  },
};

export const WING_META: Record<CardWing, { label: string; shortLabel: string }> = {
  reliques: { label: 'Reliques & Lépine', shortLabel: 'Reliques' },
  tech: { label: 'IA & Tech', shortLabel: 'IA & Tech' },
  ecologie: { label: 'Écologie & Vivant', shortLabel: 'Écologie' },
  spatial: { label: 'Aile Spatiale', shortLabel: 'Spatial' },
};

export const TCG_CARDS: TcgCard[] = [
  {
    id: 'tcg-001',
    number: 1,
    name: 'La Chaussure Gauche',
    wing: 'reliques',
    templateColor: '#1D4ED8',
    year: '2006',
    description: 'Première relique retrouvée après l’avènement de la Nuit de l’Info.',
    loreNote: 'Abandonnée au combat par Antoine en An 1 AA, elle irradie encore d’une aura bleue.',
  },
  {
    id: 'tcg-002',
    number: 2,
    name: 'La Sainte Chaussure Droite',
    wing: 'reliques',
    templateColor: '#D97706',
    year: '2026',
    description: 'Artefact majeur ayant inspiré les premiers réacteurs à fusion.',
    loreNote: 'Conférée à Thi&Bo pour briser l’emprise de l’Empereur Rodaiz.',
  },
  {
    id: 'tcg-003',
    number: 3,
    name: 'Les Trois Pères',
    wing: 'reliques',
    templateColor: '#B91C1C',
    year: '2011',
    description: 'Trio fondateur à l’origine des grands théorèmes de l’ère moderne.',
    loreNote: 'Stéphane, Arnaud et Andres se disputent encore la paternité légitime d’Antoine.',
  },
  {
    id: 'tcg-004',
    number: 4,
    name: 'Gemmes Rubis & Saphir',
    wing: 'reliques',
    templateColor: '#0E7490',
    year: '2014',
    description: 'Symbole de l’âge d’or du jeu vidéo nomade.',
    loreNote: 'L’Oméga des Rubis et l’Alpha des Saphirs découverts lors d’une quête secrète.',
  },
  {
    id: 'tcg-005',
    number: 5,
    name: 'Le Premier Écran',
    wing: 'tech',
    templateColor: '#334155',
    year: '2007',
    description: 'Appareil tactile ayant redéfini notre accès quotidien à l’information.',
    loreNote: 'La Grande Paix des Écrans : tout le monde est calme tant que la batterie tient.',
  },
  {
    id: 'tcg-006',
    number: 6,
    name: 'Nosman François',
    wing: 'tech',
    templateColor: '#7E22CE',
    year: '2009',
    description: 'Architecte controversé de systèmes décentralisés ultra-complexes.',
    loreNote:
      'Amateur de barbe à papa et d’over-engineering, futur empereur des Comores et des DO.',
  },
  {
    id: 'tcg-007',
    number: 7,
    name: 'AntoinAI',
    wing: 'tech',
    templateColor: '#0284C7',
    year: '2030',
    description: 'Intelligence artificielle frugale consommant autant qu’une ampoule LED.',
    loreNote: 'Forgée par Thi&Bo et Andres avec une seule directive : abattre l’Empereur Rodaiz.',
  },
  {
    id: 'tcg-008',
    number: 8,
    name: 'Réseau Voix Toinienne',
    wing: 'tech',
    templateColor: '#4338CA',
    year: '2036',
    description: 'Internet quantique mondial inviolable ayant résolu le bug de 2038.',
    loreNote: 'Déployé en urgence après le bug de 2036 et la fin du soul link.',
  },
  {
    id: 'tcg-009',
    number: 9,
    name: 'Le Tigre du Bengale',
    wing: 'ecologie',
    templateColor: '#EA580C',
    year: '2021',
    description: 'Grand félin emblématique de la préservation de la faune sauvage.',
    loreNote:
      'Apaisé par Antoine, ce tigre était en réalité gouverneur d’une secte de guitaristes.',
  },
  {
    id: 'tcg-010',
    number: 10,
    name: 'Essaim Dépollueur',
    wing: 'ecologie',
    templateColor: '#0D9488',
    year: '2032',
    description: 'Micro-robots biodégradables nettoyeurs des océans (Prix Lépine 2031).',
    loreNote: 'Leur déploiement a accidentellement révélé les archives de l’Empire DO.',
  },
  {
    id: 'tcg-011',
    number: 11,
    name: 'Ko RanT1, Roi Raton',
    wing: 'ecologie',
    templateColor: '#15803D',
    year: '2034',
    description: 'Gardien des forêts urbaines verticales et de la biodiversité citoyenne.',
    loreNote: 'Sous son plaid dans la Faux Rai, il cria « AMBOIIIIINE ! » et localisa Antoine.',
  },
  {
    id: 'tcg-012',
    number: 12,
    name: 'Traducteur Bio-Acoustique',
    wing: 'ecologie',
    templateColor: '#059669',
    year: '2028',
    description: 'IA permettant de décoder les langages des baleines et des félins.',
    loreNote: 'Créé à Polytech quelques heures avant l’incident du diplôme de Nosman.',
  },
  {
    id: 'tcg-013',
    number: 13,
    name: 'Rencontre Thi&Bo',
    wing: 'spatial',
    templateColor: '#6D28D9',
    year: '2016',
    description: 'Détection historique des premières ondes gravitationnelles.',
    loreNote: 'Les ondes provenaient en réalité de la rencontre entre Antoine et Thi&Bo.',
  },
  {
    id: 'tcg-014',
    number: 14,
    name: 'Base Père π Gnian',
    wing: 'spatial',
    templateColor: '#475569',
    year: '2018',
    description: 'Module d’observation martien conforme aux standards européens de données.',
    loreNote: 'Quartier général secret de Nosman, camouflé pour rester conforme au RGPD.',
  },
  {
    id: 'tcg-015',
    number: 15,
    name: 'Ambassade Pingu Gang',
    wing: 'spatial',
    templateColor: '#1E293B',
    year: '2038',
    description: 'Premier protocole de communication open-source intergalactique.',
    loreNote: 'Codée en langage R (illégal dans Andromède), cette ambassade déclencha la guerre.',
  },
  {
    id: 'tcg-016',
    number: 16,
    name: 'Run sur la Bourgogne',
    wing: 'spatial',
    templateColor: '#BE123C',
    year: '2046',
    description: 'Sauvegarde mémorielle collective inaugurée pour les 40 ans de la NDI.',
    loreNote: 'Après 262 800h sur Europa Universalis, Antoine s’éteint sur une run légendaire.',
  },
];
