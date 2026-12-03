export type MuseumWing = 'all' | 'reliques' | 'tech' | 'ecologie' | 'spatial';

export interface MuseumExhibit {
  id: string;
  year: string;
  aaYear?: string;
  wing: Exclude<MuseumWing, 'all'>;
  titleOfficial: string;
  titleLore: string;
  officialText: string;
  loreText: string;
  icon: string;
}

export const MUSEUM_WINGS: { id: MuseumWing; label: string; icon: string }[] = [
  { id: 'all', label: 'Toutes les Ailes', icon: '🏛️' },
  { id: 'reliques', label: 'Reliques & Lépine', icon: '👟' },
  { id: 'tech', label: 'IA & Tech', icon: '🤖' },
  { id: 'ecologie', label: 'Écologie & Vivant', icon: '🌿' },
  { id: 'spatial', label: 'Aile Spatiale', icon: '🚀' },
];

export const MUSEUM_EXHIBITS: MuseumExhibit[] = [
  {
    id: '2005',
    year: '2005',
    aaYear: 'An -1 BA',
    wing: 'reliques',
    icon: '🌑',
    titleOfficial: 'L’aube du XXIe siècle',
    titleLore: 'Les Temps Sombres',
    officialText: 'Une période de tensions mondiales où l’humanité cherche de nouveaux modèles de coopération.',
    loreText: 'L’humanité est en guerre, personne ne voit le bout du tunnel.'
  },
  {
    id: '2006',
    year: '2006',
    aaYear: 'An 1 AA',
    wing: 'reliques',
    icon: '👟',
    titleOfficial: 'Naissance de la Nuit de l’Info & 3G',
    titleLore: 'L’Avènement d’Antoine',
    officialText: 'Création de la Nuit de l’Info, lancement de Twitter et arrivée de la 3G grand public.',
    loreText: 'Un être de lumière arrive avec sa chemise bleue et ses lunettes. Il combat le mal et laisse sa relique : sa chaussure gauche trouvée au combat.'
  },
  {
    id: '2007',
    year: '2007',
    aaYear: '2 AA',
    wing: 'tech',
    icon: '📱',
    titleOfficial: 'Révolution du Smartphone',
    titleLore: 'La Grande Paix des Écrans',
    officialText: 'Apparition du premier iPhone, transformant durablement notre rapport à l’information.',
    loreText: 'Le calme est revenu, les gens sont heureux… surtout parce que tout le monde est scotché sur son écran.'
  },
  {
    id: '2009',
    year: '2009',
    aaYear: '4 AA',
    wing: 'tech',
    icon: '⛓️',
    titleOfficial: 'Bitcoin & Blockchain',
    titleLore: 'L’Arrivée de Nosman',
    officialText: 'Création du Bitcoin et de la technologie blockchain, ouvrant l’ère de la décentralisation.',
    loreText: 'Nosman, passionné de manèges et de barbe à papa, voue une haine aux humains qui n’aiment pas l’over-engineering. La blockchain devient sa muse.'
  },
  {
    id: '2011',
    year: '2011',
    aaYear: '6 AA',
    wing: 'reliques',
    icon: '⚔️',
    titleOfficial: 'Essor de l’IA moderne',
    titleLore: 'La Guerre des Trois Pères',
    officialText: 'Premières grandes percées des réseaux de neurones profonds et des mathématiques appliquées.',
    loreText: 'Stéphane (blagues beauf), Arnaud (source du mal et vendeur d’armes) et Andres (génie des maths et de l’IA) se disputent la paternité d’Antoine.'
  },
  {
    id: '2013',
    year: '2013',
    aaYear: '8 AA',
    wing: 'ecologie',
    icon: '🧬',
    titleOfficial: 'Boson de Higgs & CRISPR-Cas9',
    titleLore: 'Antoine ouvre la mère',
    officialText: 'Confirmation du Boson de Higgs et essor des ciseaux génétiques CRISPR-Cas9.',
    loreText: 'Pendant que la science ouvre l’ADN, Antoine ouvre la mère (oui, c’est fait exprès).'
  },
  {
    id: '2014',
    year: '2014',
    aaYear: '9 AA',
    wing: 'reliques',
    icon: '💎',
    titleOfficial: 'Âge d’or du jeu vidéo nomade',
    titleLore: 'Les Gemmes Sacrées',
    officialText: 'Une génération entière se réunit autour d’aventures vidéoludiques mythiques.',
    loreText: 'Antoine découvre l’Oméga des Rubis et l’Alpha des Saphirs.'
  },
  {
    id: '2016',
    year: '2016',
    aaYear: '11 AA',
    wing: 'spatial',
    icon: '🌌',
    titleOfficial: 'AlphaGo & Ondes Gravitationnelles',
    titleLore: 'La Rencontre avec Thi&Bo',
    officialText: 'AlphaGo bat le champion du monde de Go et les premières ondes gravitationnelles sont détectées.',
    loreText: 'Antoine rencontre Thi&Bo, qui nomme l’année où Antoine sauva le monde « l’An-Toine ». Les ondes gravitationnelles provenaient de leur rencontre.'
  },
  {
    id: '2018',
    year: '2018',
    aaYear: '13 AA',
    wing: 'spatial',
    icon: '🛡️',
    titleOfficial: 'RGPD & Sonde InSight sur Mars',
    titleLore: 'La Base Père π Gnian',
    officialText: 'Entrée en vigueur du RGPD en Europe et atterrissage de la sonde InSight sur Mars.',
    loreText: 'Nosman prépare ses plans secrets dans sa base Père π Gnian, qu’il doit cacher pour rester conforme au RGPD.'
  },
  {
    id: '2020',
    year: '2020',
    aaYear: '15 AA',
    wing: 'ecologie',
    icon: '💉',
    titleOfficial: 'Vaccins ARN messager & Télétravail',
    titleLore: 'Le Silence d’Antoine',
    officialText: 'Mise au point record des vaccins à ARN messager en moins d’un an et essor mondial du télétravail.',
    loreText: 'Tout le monde est confiné, sauf Antoine qui profite du silence pour apprendre à parler aux animaux.'
  },
  {
    id: '2021',
    year: '2021',
    aaYear: '17 AA',
    wing: 'ecologie',
    icon: '🐯',
    titleOfficial: 'Protection de la faune sauvage',
    titleLore: 'La Terreur du Bengale',
    officialText: 'Mobilisation internationale pour la préservation des grands félins et de la biodiversité.',
    loreText: 'Un tigre sème la terreur au Bengale. Antoine, qui parle aux animaux, part apaiser sa rage.'
  },
  {
    id: '2022',
    year: '2022',
    aaYear: '18 AA',
    wing: 'spatial',
    icon: '🔭',
    titleOfficial: 'Télescope James Webb & IA Génératives',
    titleLore: 'Le Gouverneur à la Guitare',
    officialText: 'Premières images stupéfiantes du télescope James Webb et démocratisation des IA génératives.',
    loreText: 'Le tigre est en fait le gouverneur d’une secte chantant « goûtons boire si le vin est bon ». Heureusement, James Webb n’a pas repéré sa guitare.'
  },
  {
    id: '2023',
    year: '2023',
    aaYear: '19 AA',
    wing: 'reliques',
    icon: '🌉',
    titleOfficial: 'Sensibilisation à la santé mentale',
    titleLore: 'La Chute de Thi&Bo',
    officialText: 'La santé mentale devient une grande cause mondiale, notamment chez les étudiants.',
    loreText: 'L’Empereur Rodaiz détruit la mentalité de Thi&Bo, qui se retrouve dans les bas-fonds de sa psychologie (et des ponts).'
  },
  {
    id: '2025-2026',
    year: '2025 – 2026',
    aaYear: '21-22 AA',
    wing: 'tech',
    icon: '⚡',
    titleOfficial: 'Quantique, Fusion & 20e Nuit de l’Info',
    titleLore: 'La Sainte Chaussure Droite',
    officialText: 'Percées majeures en informatique quantique et fusion nucléaire, et 20e édition historique de la NDI.',
    loreText: 'Antoine donne sa sainte chaussure droite à Thi&Bo. Ses bonnes ondes lui permettent de quitter Rodaiz et inspirent les réacteurs à fusion.'
  },
  {
    id: '2027',
    year: '2027',
    aaYear: '23 AA',
    wing: 'reliques',
    icon: '🏴‍☠️',
    titleOfficial: 'Crises géopolitiques de l’Océan Indien',
    titleLore: 'L’Invasion des Comores',
    officialText: 'L’humanité apprend à renforcer ses mécanismes de paix et de résilience régionale.',
    loreText: 'Nosman François lance l’invasion des Comores, événement sombre de la décennie.'
  },
  {
    id: '2028',
    year: '2028',
    aaYear: '24 AA',
    wing: 'ecologie',
    icon: '🐾',
    titleOfficial: 'Traducteur Universel Inter-Espèces',
    titleLore: 'La Chute de Polytech',
    officialText: 'Une IA bio-acoustique permet enfin de comprendre baleines, chiens et tigres du Bengale.',
    loreText: 'Inventé par des étudiants de Polytech juste avant que l’école ne soit détruite lors de la réclamation du diplôme de Nosman. Antoine disparaît.'
  },
  {
    id: '2029',
    year: '2029',
    aaYear: '25 AA',
    wing: 'tech',
    icon: '📉',
    titleOfficial: 'Correction du marché de l’IA',
    titleLore: 'Le Scandale Jensen',
    officialText: 'Après une bulle spéculative, le secteur de l’IA se recentre sur des usages utiles et durables.',
    loreText: 'Jensen Huang trompe sa femme pour au moins la 10e fois. Le marché de l’IA s’effondre (encore).'
  },
  {
    id: '2030',
    year: '2030',
    aaYear: '26 AA',
    wing: 'tech',
    icon: '💡',
    titleOfficial: 'L’IA Frugale et Décarbonée',
    titleLore: 'Naissance d’AntoinAI',
    officialText: 'Une IA capable de tourner avec la consommation électrique d’une simple ampoule LED.',
    loreText: 'Thi&Bo et Andres créent AntoinAI. Sa première quête : détruire l’Empereur Rodaiz.'
  },
  {
    id: '2032',
    year: '2032',
    aaYear: '28 AA',
    wing: 'ecologie',
    icon: '🌊',
    titleOfficial: 'Dépollution Totale des Océans',
    titleLore: 'Révélation de l’Empire DO',
    officialText: 'Des essaims de micro-robots biodégradables mangeurs de plastique (prix Lépine 2031) nettoient les mers.',
    loreText: 'On apprend qu’Arnaud a fondé l’empire DO dont Nosman est né.'
  },
  {
    id: '2033',
    year: '2033',
    aaYear: '29 AA',
    wing: 'reliques',
    icon: '👑',
    titleOfficial: 'Gouvernance numérique mondiale',
    titleLore: 'Le Parricide de Nosman',
    officialText: 'De nouveaux leaders émergent pour encadrer l’éthique de l’intelligence artificielle.',
    loreText: 'Nosman tue Arnaud et devient empereur des Comores et des DO. Andres apparaît aux côtés de Thi&Bo en prétendant qu’Antoine est son fils.'
  },
  {
    id: '2034',
    year: '2034',
    aaYear: '30 AA',
    wing: 'ecologie',
    icon: '🦝',
    titleOfficial: 'Forêts Urbaines Verticales Autonomes',
    titleLore: 'La Faux Rai & Ko RanT1',
    officialText: 'Les villes deviennent des puits de carbone géants peuplés de faune sauvage.',
    loreText: 'Le Tigre atteint la Faux Rai et rencontre Ko RanT1, roi des ratons-laveurs. Sous un plaid, il crie « AMBOIIIIINE ! » et localise Antoine.'
  },
  {
    id: '2035',
    year: '2035',
    aaYear: '31 AA',
    wing: 'spatial',
    icon: '🌕',
    titleOfficial: 'Fusion Commerciale & Base Lunaire',
    titleLore: 'Le Retour d’Antoine sur EU VI',
    officialText: 'Premier réacteur à fusion commercial et première base lunaire permanente (décalés d’un an).',
    loreText: 'Antoine est retrouvé chez lui sur Europa Universalis VI. Le monde reporte tous ses projets d’un an (y compris GTA VII) pour prier sa grandeur.'
  },
  {
    id: '2036',
    year: '2036',
    aaYear: '32 AA',
    wing: 'tech',
    icon: '🌐',
    titleOfficial: 'Internet Quantique Mondial',
    titleLore: 'La Voix Toinienne',
    officialText: 'Déploiement d’un réseau inviolable à latence zéro et résolution anticipée du bug de l’an 2038.',
    loreText: 'Déployé en urgence après le bug de 2036 et la fin du soul link. La galaxie est renommée « La Voix Toinienne ».'
  },
  {
    id: '2037-2039',
    year: '2037 – 2039',
    aaYear: '33-35 AA',
    wing: 'spatial',
    icon: '🐧',
    titleOfficial: 'Protocole Intergalactique Open-Source',
    titleLore: 'La Guerre du Langage R',
    officialText: 'Premier contact extraterrestre dans Andromède et création d’un protocole de communication open-source.',
    loreText: 'L’ambassade avec l’empire des Pingu est codée en R. Comme R est illégal dans Andromède, Pingu déclare la guerre.'
  },
  {
    id: '2041-2043',
    year: '2041 – 2043',
    aaYear: '37-39 AA',
    wing: 'ecologie',
    icon: '☕',
    titleOfficial: 'L’Âge d’Or de la Semaine de 15h',
    titleLore: 'Les Années Chiantes',
    officialText: 'Grâce à l’automatisation intelligente et au climat stabilisé, l’Humanité n’a plus de corvées.',
    loreText: 'Un manque d’inspiration généralisé frappe tout l’empire : on appelle ces trois ans « les années chiantes ».'
  },
  {
    id: '2044-2045',
    year: '2044 – 2045',
    aaYear: '40-41 AA',
    wing: 'spatial',
    icon: '🌠',
    titleOfficial: 'Paix Galactique & Colonisation',
    titleLore: 'LFDNQNRJPS',
    officialText: 'Fin des conflits spatiaux et ouverture de l’exploration d’un nouveau système solaire.',
    loreText: 'Les 5 prophètes vainquent le Pingu Gang. Nosman part conquérir leur planète pour toujours : La Fin De Nosman Qui Ne Reviendra Jamais Peepo Sad.'
  },
  {
    id: '2046',
    year: '2046',
    aaYear: '42 AA',
    wing: 'reliques',
    icon: '🏛️',
    titleOfficial: 'Musée des Réussites & Mémoire Collective',
    titleLore: 'La Run sur la Bourgogne',
    officialText: 'Inauguration du Musée pour les 40 ans de la NDI et découverte de la sauvegarde mémorielle collective.',
    loreText: 'Après 262 800h sur Europa Universalis, Antoine trépasse sur une run Bourgogne. Stéphane révèle être son vrai père : « C’est moi promis juré craché ».'
  }
];