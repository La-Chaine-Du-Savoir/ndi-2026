import { MuseumWing } from './museum.data';
import { assetUrl } from '../utils/assets';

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
  /** Couleur de fond affichée pendant le chargement de l’image (ou si elle manque). */
  templateColor: string;
  /** Image de la carte complète (cadre, nom et texte inclus), servie depuis public/. */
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

/**
 * Les 38 cartes, dans l’ordre des fichiers de public/assets/cards/.
 * `description` (officiel) et `loreNote` (archives) s’affichent dans la vue agrandie.
 */
export const TCG_CARDS: TcgCard[] = [
  {
    id: 'tcg-001',
    number: 1,
    name: 'Le Tigre du Bengale',
    wing: 'ecologie',
    year: '2021',
    templateColor: '#0A0C6B',
    imageUrl: assetUrl('cards/001-2021-Tigre_du_Bengale.webp'),
    description: 'Symbole de la mobilisation mondiale pour les grands félins.',
    loreNote: 'Un tigre sème la terreur au Bengale. Antoine, qui parle aux animaux, part l’apaiser.',
  },
  {
    id: 'tcg-002',
    number: 2,
    name: 'Thi&Bo crée AntoinAI',
    wing: 'tech',
    year: '2026',
    templateColor: '#0078B8',
    imageUrl: assetUrl('cards/002-2026-Thibo_cree_AntoinAI.webp'),
    description: 'Naissance d’une IA frugale qui tourne avec une simple ampoule LED.',
    loreNote: 'Chagriné par la disparition d’Antoine, Thi&Bo crée l’IA la plus puissante du marché.',
  },
  {
    id: 'tcg-003',
    number: 3,
    name: 'Thi&Bo au fond du trou',
    wing: 'reliques',
    year: '2025',
    templateColor: '#03045F',
    imageUrl: assetUrl('cards/003-2025-Thibo_au_fond_du_trou.webp'),
    description: 'La santé mentale devient une grande cause étudiante.',
    loreNote: 'Brisé par l’Empereur Rodaiz, Thi&Bo touche le fond… jusqu’à la chaussure droite.',
  },
  {
    id: 'tcg-004',
    number: 4,
    name: 'Projet COC',
    wing: 'reliques',
    year: '2027',
    templateColor: '#1B3A6B',
    imageUrl: assetUrl('cards/004-2027-Projet_COC.webp'),
    description: 'Un projet géopolitique classé confidentiel.',
    loreNote: 'Le plan de Nosman pour envahir les Comores. Événement sombre de la décennie.',
  },
  {
    id: 'tcg-005',
    number: 5,
    name: 'Où est Antoine ?',
    wing: 'reliques',
    year: '2026',
    templateColor: '#00566F',
    imageUrl: assetUrl('cards/005-2026-Ou_est_Antoine.webp'),
    description: 'Avis de recherche émis par le Musée.',
    loreNote: 'Antoine a disparu. Le monde entier le cherche. Il est peut-être juste chez lui.',
  },
  {
    id: 'tcg-006',
    number: 6,
    name: 'La Rage du Tigre',
    wing: 'ecologie',
    year: '2021',
    templateColor: '#0A0C6B',
    imageUrl: assetUrl('cards/006-2021-La_Rage_du_Tigre.webp'),
    description: 'Étude comportementale d’un grand félin en colère.',
    loreNote: 'Avant d’être apaisé, le Tigre du Bengale avait une sérieuse colère à évacuer.',
  },
  {
    id: 'tcg-007',
    number: 7,
    name: 'L’Empereur Rodaiz',
    wing: 'reliques',
    year: '2023',
    templateColor: '#0078B8',
    imageUrl: assetUrl('cards/007-2023-Empereur_Rodez.webp'),
    description: 'Figure d’autorité controversée du début du siècle.',
    loreNote: 'Il a brisé le moral de Thi&Bo. AntoinAI le détruira en 2030.',
  },
  {
    id: 'tcg-008',
    number: 8,
    name: 'Antoine le Pacificateur',
    wing: 'reliques',
    year: '2006',
    templateColor: '#03045F',
    imageUrl: assetUrl('cards/008-2006-Antoine_le_Pacificateur.webp'),
    description: 'L’année où l’humanité retrouva la paix.',
    loreNote: 'Chemise bleue, lunettes : un être de lumière met fin à la guerre. Il y perd une chaussure.',
  },
  {
    id: 'tcg-009',
    number: 9,
    name: 'Un Monde sans Antoine',
    wing: 'reliques',
    year: '2005',
    templateColor: '#1B3A6B',
    imageUrl: assetUrl('cards/009-2005-Un_Monde_Sans_Antoine.webp'),
    description: 'Une période de tensions mondiales.',
    loreNote: 'An -1 BA. L’humanité est en guerre et personne ne voit le bout du tunnel.',
  },
  {
    id: 'tcg-010',
    number: 10,
    name: 'Thi&Bo admire Antoine',
    wing: 'spatial',
    year: '2016',
    templateColor: '#00566F',
    imageUrl: assetUrl('cards/010-2016-Thibo_admire_Antoine.webp'),
    description: 'Détection des premières ondes gravitationnelles.',
    loreNote: 'Thi&Bo rencontre Antoine et baptise l’année de son exploit « l’An-Toine ».',
  },
  {
    id: 'tcg-011',
    number: 11,
    name: 'Qui est le père d’Antoine ?',
    wing: 'reliques',
    year: '2011',
    templateColor: '#0A0C6B',
    imageUrl: assetUrl('cards/011-2011-Qui_Est_Le_Pere_d_Antoine.webp'),
    description: 'Trois chercheurs aux méthodes très différentes.',
    loreNote: 'Stéphane, Arnaud et Andres se disputent la paternité d’Antoine. Réponse en 2046.',
  },
  {
    id: 'tcg-012',
    number: 12,
    name: 'Nosman et l’Over-Engineering',
    wing: 'tech',
    year: '2009',
    templateColor: '#0078B8',
    imageUrl: assetUrl('cards/012-2009-Nosman_Over_Engineering.webp'),
    description: 'Naissance de la blockchain et des systèmes décentralisés.',
    loreNote: 'La blockchain devient la muse de Nosman, ennemi juré de la simplicité.',
  },
  {
    id: 'tcg-013',
    number: 13,
    name: 'Nosman et la Barbe à Papa',
    wing: 'reliques',
    year: '2009',
    templateColor: '#03045F',
    imageUrl: assetUrl('cards/013-2009-Nosman_Barbe_a_Papa.webp'),
    description: 'Un passionné de fêtes foraines.',
    loreNote: 'Pas très grand, fou de manèges et de barbe à papa : Nosman arrive.',
  },
  {
    id: 'tcg-014',
    number: 14,
    name: 'Antoine le Bricoleur',
    wing: 'tech',
    year: '2015',
    templateColor: '#1B3A6B',
    imageUrl: assetUrl('cards/014-2015-Antoine_le_Bricoleur.webp'),
    description: 'Le mouvement maker gagne le grand public.',
    loreNote: 'Antoine répare tout. Sauf ce qu’il a lui-même cassé.',
  },
  {
    id: 'tcg-015',
    number: 15,
    name: 'Antoine l’Explorateur',
    wing: 'reliques',
    year: '2014',
    templateColor: '#00566F',
    imageUrl: assetUrl('cards/015-2014-Antoine_Explorateur.webp'),
    description: 'L’âge d’or du jeu vidéo nomade.',
    loreNote: 'Antoine part à l’aventure, en quête des gemmes sacrées.',
  },
  {
    id: 'tcg-016',
    number: 16,
    name: 'Les Années Chiantes',
    wing: 'ecologie',
    year: '2041 – 2043',
    templateColor: '#0A0C6B',
    imageUrl: assetUrl('cards/016-2041-2043-ok_annees_chiantes.webp'),
    description: 'L’âge d’or de la semaine de 15 heures.',
    loreNote: 'Plus de corvées, plus d’inspiration : trois ans d’ennui généralisé.',
  },
  {
    id: 'tcg-017',
    number: 17,
    name: 'L’Alpha des Saphirs',
    wing: 'reliques',
    year: '2014',
    templateColor: '#0078B8',
    imageUrl: assetUrl('cards/017-2014-Alpha_des_Saphirs.webp'),
    description: 'Une gemme mythique.',
    loreNote: 'L’une des deux gemmes sacrées découvertes par Antoine.',
  },
  {
    id: 'tcg-018',
    number: 18,
    name: 'L’An-Toine',
    wing: 'reliques',
    year: '2006',
    templateColor: '#03045F',
    imageUrl: assetUrl('cards/018-An-Toine.webp'),
    description: 'An 1 du calendrier AA.',
    loreNote: 'Le nom donné par Thi&Bo à l’année où Antoine sauva le monde.',
  },
  {
    id: 'tcg-019',
    number: 19,
    name: 'La Machination de Nosman',
    wing: 'spatial',
    year: '2018',
    templateColor: '#1B3A6B',
    imageUrl: assetUrl('cards/019-2018-ok_machination_de_nosman.webp'),
    description: 'Entrée en vigueur du RGPD et sonde InSight sur Mars.',
    loreNote: 'Nosman prépare ses plans dans sa base Père π Gnian, cachée pour rester conforme au RGPD.',
  },
  {
    id: 'tcg-020',
    number: 20,
    name: 'Nosman Extra',
    wing: 'spatial',
    year: '2045',
    templateColor: '#00566F',
    imageUrl: assetUrl('cards/020-2045-ok_norman_extra.webp'),
    description: 'Ouverture d’un nouveau système solaire.',
    loreNote: 'Pingu vaincu, Nosman part conquérir leur planète. Il ne reviendra jamais. Peepo sad.',
  },
  {
    id: 'tcg-021',
    number: 21,
    name: 'Les Prophètes',
    wing: 'spatial',
    year: '2044',
    templateColor: '#0A0C6B',
    imageUrl: assetUrl('cards/021-2044-ok_prophetes.webp'),
    description: 'Sommet international des grands penseurs.',
    loreNote: 'Le Tigre, Ko RanT1, Nosman et Thi&Bo se réunissent pour l’ultime bataille.',
  },
  {
    id: 'tcg-022',
    number: 22,
    name: 'R.I.P.',
    wing: 'reliques',
    year: '2046',
    templateColor: '#0078B8',
    imageUrl: assetUrl('cards/022-2046-ok_rip.webp'),
    description: 'Inauguration du Musée des Réussites de l’Humanité.',
    loreNote: 'Après 262 800 h sur Europa Universalis, Antoine trépasse sur une run Bourgogne.',
  },
  {
    id: 'tcg-023',
    number: 23,
    name: 'Europa Universalis',
    wing: 'tech',
    year: '2020',
    templateColor: '#03045F',
    imageUrl: assetUrl('cards/023-2020-z_europa.webp'),
    description: 'Explosion mondiale du télétravail.',
    loreNote: 'Pendant le confinement, Antoine découvre Europa Universalis. Le début de la fin.',
  },
  {
    id: 'tcg-024',
    number: 24,
    name: 'La Fin du Combat',
    wing: 'spatial',
    year: '2045',
    templateColor: '#1B3A6B',
    imageUrl: assetUrl('cards/024-2045-z_fin_du_combat.webp'),
    description: 'Fin des conflits spatiaux.',
    loreNote: 'Les cinq protagonistes viennent enfin à bout du Pingu Gang.',
  },
  {
    id: 'tcg-025',
    number: 25,
    name: 'GTA VII',
    wing: 'tech',
    year: '2021',
    templateColor: '#00566F',
    imageUrl: assetUrl('cards/025-2021-z_gta_vii.webp'),
    description: 'Un jeu vidéo très attendu.',
    loreNote: 'Prévu pour 2046, reporté d’un an à cause du retour d’Antoine.',
  },
  {
    id: 'tcg-026',
    number: 26,
    name: 'Ko RanT1',
    wing: 'ecologie',
    year: '2026',
    templateColor: '#0A0C6B',
    imageUrl: assetUrl('cards/026-2026-z_ko_rent1.webp'),
    description: 'Gardien des forêts urbaines.',
    loreNote: 'Roi des ratons-laveurs de la Faux Rai. Il retrouvera Antoine en criant sous un plaid.',
  },
  {
    id: 'tcg-027',
    number: 27,
    name: 'Pingu',
    wing: 'spatial',
    year: '2024',
    templateColor: '#0078B8',
    imageUrl: assetUrl('cards/027-2024-z_pingu.webp'),
    description: 'Premier contact extraterrestre.',
    loreNote: 'Pingu. Juste. Pingu.',
  },
  {
    id: 'tcg-028',
    number: 28,
    name: 'La Guerre des Pingu',
    wing: 'spatial',
    year: '2023',
    templateColor: '#03045F',
    imageUrl: assetUrl('cards/028-2023-z_pingu_guerre.webp'),
    description: 'Une crise diplomatique interstellaire.',
    loreNote: 'Le R est illégal dans Andromède. Pingu déclare la guerre.',
  },
  {
    id: 'tcg-029',
    number: 29,
    name: 'Le Langage R',
    wing: 'tech',
    year: '2023',
    templateColor: '#1B3A6B',
    imageUrl: assetUrl('cards/029-2023-z_R.webp'),
    description: 'Premier protocole de communication open-source intergalactique.',
    loreNote: 'Codée en R, l’ambassade avec les Pingu provoque le pire incident diplomatique de l’histoire.',
  },
  {
    id: 'tcg-030',
    number: 30,
    name: 'La Voie Toinienne',
    wing: 'spatial',
    year: '2023',
    templateColor: '#00566F',
    imageUrl: assetUrl('cards/030-2023-z_voie_toinienne.webp'),
    description: 'Déploiement de l’Internet quantique mondial.',
    loreNote: 'La galaxie est officiellement renommée en l’honneur d’Antoine.',
  },
  {
    id: 'tcg-031',
    number: 31,
    name: 'Antoine ouvre la mère',
    wing: 'ecologie',
    year: '2013',
    templateColor: '#0A0C6B',
    imageUrl: assetUrl('cards/031-2013-Antoine_Ouvre_la_Mere.webp'),
    description: 'Boson de Higgs et ciseaux génétiques CRISPR-Cas9.',
    loreNote: 'Pendant que la science ouvre l’ADN, Antoine ouvre la mère.',
  },
  {
    id: 'tcg-032',
    number: 32,
    name: 'Baumann le Terrible',
    wing: 'reliques',
    year: '2019',
    templateColor: '#0078B8',
    imageUrl: assetUrl('cards/032-2019-Baumann_le_Terrible.webp'),
    description: 'Une figure redoutée des archives.',
    loreNote: 'Dossier partiellement classifié. Le Musée préfère ne pas en dire plus.',
  },
  {
    id: 'tcg-033',
    number: 33,
    name: 'Le Troubadour',
    wing: 'ecologie',
    year: '2022',
    templateColor: '#03045F',
    imageUrl: assetUrl('cards/033-2022-Le_Troubadour.webp'),
    description: 'Premières images du télescope James Webb.',
    loreNote: 'Le Tigre n’était qu’un gouverneur de secte avec une guitare.',
  },
  {
    id: 'tcg-034',
    number: 34,
    name: 'La Naissance d’Antoine',
    wing: 'reliques',
    year: '2006',
    templateColor: '#1B3A6B',
    imageUrl: assetUrl('cards/034-2006-Naissance_d_Antoine.webp'),
    description: 'Création de la Nuit de l’Info.',
    loreNote: 'Un être de lumière arrive. L’an 1 AA commence.',
  },
  {
    id: 'tcg-035',
    number: 35,
    name: 'L’Oméga des Rubis',
    wing: 'reliques',
    year: '2014',
    templateColor: '#00566F',
    imageUrl: assetUrl('cards/035-2014-Omega_des_Rubis.webp'),
    description: 'Une gemme mythique.',
    loreNote: 'La seconde gemme sacrée découverte par Antoine.',
  },
  {
    id: 'tcg-036',
    number: 36,
    name: 'Où est Antoine ? II',
    wing: 'reliques',
    year: '2026',
    templateColor: '#0A0C6B',
    imageUrl: assetUrl('cards/036-2026-Ou_est_Antoine.webp'),
    description: 'Second avis de recherche émis par le Musée.',
    loreNote: 'Toujours aucune trace d’Antoine. Ko RanT1 sort son plaid.',
  },
  {
    id: 'tcg-037',
    number: 37,
    name: 'L’Empereur des COC et des DO',
    wing: 'reliques',
    year: '2026',
    templateColor: '#0078B8',
    imageUrl: assetUrl('cards/037-2026-z_empereur_coc_od.webp'),
    description: 'Une nouvelle gouvernance régionale.',
    loreNote: 'Nosman, parricide, devient empereur des Comores et des DO.',
  },
  {
    id: 'tcg-038',
    number: 38,
    name: 'Le Tigre et la Faux Rai',
    wing: 'ecologie',
    year: '2026',
    templateColor: '#03045F',
    imageUrl: assetUrl('cards/038-2026-z_tigre_faux_rai.webp'),
    description: 'Les villes deviennent des forêts verticales.',
    loreNote: 'Le Tigre atteint la Faux Rai et son armée de ratons-laveurs.',
  },
];
