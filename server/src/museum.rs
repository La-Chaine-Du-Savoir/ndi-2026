#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Wing {
    Reliques,
    Tech,
    Ecologie,
    Spatial,
}

impl Wing {
    pub const ALL: [Self; 4] = [Self::Reliques, Self::Tech, Self::Ecologie, Self::Spatial];

    pub fn id(self) -> &'static str {
        match self {
            Self::Reliques => "reliques",
            Self::Tech => "tech",
            Self::Ecologie => "ecologie",
            Self::Spatial => "spatial",
        }
    }

    pub fn label(self) -> &'static str {
        match self {
            Self::Reliques => "Reliques & Lépine",
            Self::Tech => "IA & Tech",
            Self::Ecologie => "Écologie & Vivant",
            Self::Spatial => "Aile Spatiale",
        }
    }

    pub fn parse(raw: &str) -> Option<Self> {
        match raw.trim().to_ascii_lowercase().as_str() {
            "reliques" | "relique" | "lepine" => Some(Self::Reliques),
            "tech" | "ia" => Some(Self::Tech),
            "ecologie" | "vivant" | "eco" => Some(Self::Ecologie),
            "spatial" | "spatiale" | "espace" => Some(Self::Spatial),
            _ => None,
        }
    }
}

#[derive(Debug, Clone, Copy)]
pub struct Exhibit {
    pub id: &'static str,
    pub year: &'static str,
    pub aa_year: &'static str,
    pub wing: Wing,
    pub title_official: &'static str,
    pub title_lore: &'static str,
    pub official_text: &'static str,
    pub lore_text: &'static str,
}

pub static EXHIBITS: &[Exhibit] = &[
    Exhibit {
        id: "2005",
        year: "2005",
        aa_year: "An -1 BA",
        wing: Wing::Reliques,
        title_official: "L’aube du XXIe siècle",
        title_lore: "Les Temps Sombres",
        official_text: "Une période de tensions mondiales où l’humanité cherche de nouveaux modèles de coopération.",
        lore_text: "L’humanité est en guerre, personne ne voit le bout du tunnel.",
    },
    Exhibit {
        id: "2006",
        year: "2006",
        aa_year: "An 1 AA",
        wing: Wing::Reliques,
        title_official: "Naissance de la Nuit de l’Info & 3G",
        title_lore: "L’Avènement d’Antoine",
        official_text: "Création de la Nuit de l’Info, lancement de Twitter et arrivée de la 3G grand public.",
        lore_text: "Un être de lumière arrive avec sa chemise bleue et ses lunettes. Il combat le mal et laisse sa relique : sa chaussure gauche trouvée au combat.",
    },
    Exhibit {
        id: "2007",
        year: "2007",
        aa_year: "2 AA",
        wing: Wing::Tech,
        title_official: "Révolution du Smartphone",
        title_lore: "La Grande Paix des Écrans",
        official_text: "Apparition du premier iPhone, transformant durablement notre rapport à l’information.",
        lore_text: "Le calme est revenu, les gens sont heureux… surtout parce que tout le monde est scotché sur son écran.",
    },
    Exhibit {
        id: "2009",
        year: "2009",
        aa_year: "4 AA",
        wing: Wing::Tech,
        title_official: "Bitcoin & Blockchain",
        title_lore: "L’Arrivée de Nosman",
        official_text: "Création du Bitcoin et de la technologie blockchain, ouvrant l’ère de la décentralisation.",
        lore_text: "Nosman, passionné de manèges et de barbe à papa, voue une haine aux humains qui n’aiment pas l’over-engineering. La blockchain devient sa muse.",
    },
    Exhibit {
        id: "2011",
        year: "2011",
        aa_year: "6 AA",
        wing: Wing::Reliques,
        title_official: "Essor de l’IA moderne",
        title_lore: "La Guerre des Trois Pères",
        official_text: "Premières grandes percées des réseaux de neurones profonds et des mathématiques appliquées.",
        lore_text: "Stéphane (blagues beauf), Arnaud (source du mal et vendeur d’armes) et Andres (génie des maths et de l’IA) se disputent la paternité d’Antoine.",
    },
    Exhibit {
        id: "2013",
        year: "2013",
        aa_year: "8 AA",
        wing: Wing::Ecologie,
        title_official: "Boson de Higgs & CRISPR-Cas9",
        title_lore: "Antoine ouvre la mère",
        official_text: "Confirmation du Boson de Higgs et essor des ciseaux génétiques CRISPR-Cas9.",
        lore_text: "Pendant que la science ouvre l’ADN, Antoine ouvre la mère (oui, c’est fait exprès).",
    },
    Exhibit {
        id: "2014",
        year: "2014",
        aa_year: "9 AA",
        wing: Wing::Reliques,
        title_official: "Âge d’or du jeu vidéo nomade",
        title_lore: "Les Gemmes Sacrées",
        official_text: "Une génération entière se réunit autour d’aventures vidéoludiques mythiques.",
        lore_text: "Antoine découvre l’Oméga des Rubis et l’Alpha des Saphirs.",
    },
    Exhibit {
        id: "2016",
        year: "2016",
        aa_year: "11 AA",
        wing: Wing::Spatial,
        title_official: "AlphaGo & Ondes Gravitationnelles",
        title_lore: "La Rencontre avec Thi&Bo",
        official_text: "AlphaGo bat le champion du monde de Go et les premières ondes gravitationnelles sont détectées.",
        lore_text: "Antoine rencontre Thi&Bo, qui nomme l’année où Antoine sauva le monde « l’An-Toine ». Les ondes gravitationnelles provenaient de leur rencontre.",
    },
    Exhibit {
        id: "2018",
        year: "2018",
        aa_year: "13 AA",
        wing: Wing::Spatial,
        title_official: "RGPD & Sonde InSight sur Mars",
        title_lore: "La Base Père π Gnian",
        official_text: "Entrée en vigueur du RGPD en Europe et atterrissage de la sonde InSight sur Mars.",
        lore_text: "Nosman prépare ses plans secrets dans sa base Père π Gnian, qu’il doit cacher pour rester conforme au RGPD.",
    },
    Exhibit {
        id: "2020",
        year: "2020",
        aa_year: "15 AA",
        wing: Wing::Ecologie,
        title_official: "Vaccins ARN messager & Télétravail",
        title_lore: "Le Silence d’Antoine",
        official_text: "Mise au point record des vaccins à ARN messager en moins d’un an et essor mondial du télétravail.",
        lore_text: "Tout le monde est confiné, sauf Antoine qui profite du silence pour apprendre à parler aux animaux.",
    },
    Exhibit {
        id: "2021",
        year: "2021",
        aa_year: "16 AA",
        wing: Wing::Ecologie,
        title_official: "Protection de la faune sauvage",
        title_lore: "La Terreur du Bengale",
        official_text: "Mobilisation internationale pour la préservation des grands félins et de la biodiversité.",
        lore_text: "Un tigre sème la terreur au Bengale. Antoine, qui parle aux animaux, part apaiser sa rage.",
    },
    Exhibit {
        id: "2022",
        year: "2022",
        aa_year: "17 AA",
        wing: Wing::Spatial,
        title_official: "Télescope James Webb & IA Génératives",
        title_lore: "Le Gouverneur à la Guitare",
        official_text: "Premières images stupéfiantes du télescope James Webb et démocratisation des IA génératives.",
        lore_text: "Le tigre est en fait le gouverneur d’une secte chantant « goûtons boire si le vin est bon ». Heureusement, James Webb n’a pas repéré sa guitare.",
    },
    Exhibit {
        id: "2023",
        year: "2023",
        aa_year: "18 AA",
        wing: Wing::Reliques,
        title_official: "Sensibilisation à la santé mentale",
        title_lore: "La Chute de Thi&Bo",
        official_text: "La santé mentale devient une grande cause mondiale, notamment chez les étudiants.",
        lore_text: "L’Empereur Rodaiz détruit la mentalité de Thi&Bo, qui se retrouve dans les bas-fonds de sa psychologie (et des ponts).",
    },
    Exhibit {
        id: "2025-2026",
        year: "2025 – 2026",
        aa_year: "20-21 AA",
        wing: Wing::Tech,
        title_official: "Quantique, Fusion & 20e Nuit de l’Info",
        title_lore: "La Sainte Chaussure Droite",
        official_text: "Percées majeures en informatique quantique et fusion nucléaire, et 20e édition historique de la NDI.",
        lore_text: "Antoine donne sa sainte chaussure droite à Thi&Bo. Ses bonnes ondes lui permettent de quitter Rodaiz et inspirent les réacteurs à fusion.",
    },
    Exhibit {
        id: "2027",
        year: "2027",
        aa_year: "22 AA",
        wing: Wing::Reliques,
        title_official: "Crises géopolitiques de l’Océan Indien",
        title_lore: "L’Invasion des Comores",
        official_text: "L’humanité apprend à renforcer ses mécanismes de paix et de résilience régionale.",
        lore_text: "Nosman François lance l’invasion des Comores, événement sombre de la décennie.",
    },
    Exhibit {
        id: "2028",
        year: "2028",
        aa_year: "23 AA",
        wing: Wing::Ecologie,
        title_official: "Traducteur Universel Inter-Espèces",
        title_lore: "La Chute de Polytech",
        official_text: "Une IA bio-acoustique permet enfin de comprendre baleines, chiens et tigres du Bengale.",
        lore_text: "Inventé par des étudiants de Polytech juste avant que l’école ne soit détruite lors de la réclamation du diplôme de Nosman. Antoine disparaît.",
    },
    Exhibit {
        id: "2029",
        year: "2029",
        aa_year: "24 AA",
        wing: Wing::Tech,
        title_official: "Correction du marché de l’IA",
        title_lore: "Le Scandale Hensen",
        official_text: "Après une bulle spéculative, le secteur de l’IA se recentre sur des usages utiles et durables.",
        lore_text: "Hensen Juang trompe sa femme pour au moins la 10e fois. Le marché de l’IA s’effondre (encore).",
    },
    Exhibit {
        id: "2030",
        year: "2030",
        aa_year: "25 AA",
        wing: Wing::Tech,
        title_official: "L’IA Frugale et Décarbonée",
        title_lore: "Naissance d’AntoinAI",
        official_text: "Une IA capable de tourner avec la consommation électrique d’une simple ampoule LED.",
        lore_text: "Thi&Bo et Andres créent AntoinAI. Sa première quête : détruire l’Empereur Rodaiz.",
    },
    Exhibit {
        id: "2032",
        year: "2032",
        aa_year: "27 AA",
        wing: Wing::Ecologie,
        title_official: "Dépollution Totale des Océans",
        title_lore: "Révélation de l’Empire DO",
        official_text: "Des essaims de micro-robots biodégradables mangeurs de plastique (prix Lépine 2031) nettoient les mers.",
        lore_text: "On apprend qu’Arnaud a fondé l’empire DO dont Nosman est né.",
    },
    Exhibit {
        id: "2033",
        year: "2033",
        aa_year: "28 AA",
        wing: Wing::Reliques,
        title_official: "Gouvernance numérique mondiale",
        title_lore: "Le Parricide de Nosman",
        official_text: "De nouveaux leaders émergent pour encadrer l’éthique de l’intelligence artificielle.",
        lore_text: "Nosman tue Arnaud et devient empereur des Comores et des DO. Andres apparaît aux côtés de Thi&Bo en prétendant qu’Antoine est son fils.",
    },
    Exhibit {
        id: "2034",
        year: "2034",
        aa_year: "29 AA",
        wing: Wing::Ecologie,
        title_official: "Forêts Urbaines Verticales Autonomes",
        title_lore: "La Faux Rai & Ko RanT1",
        official_text: "Les villes deviennent des puits de carbone géants peuplés de faune sauvage.",
        lore_text: "Le Tigre atteint la Faux Rai et rencontre Ko RanT1, roi des ratons-laveurs. Sous un plaid, il crie « AMBOIIIIINE ! » et localise Antoine.",
    },
    Exhibit {
        id: "2035",
        year: "2035",
        aa_year: "30 AA",
        wing: Wing::Spatial,
        title_official: "Fusion Commerciale & Base Lunaire",
        title_lore: "Le Retour d’Antoine sur EU VI",
        official_text: "Premier réacteur à fusion commercial et première base lunaire permanente (décalés d’un an).",
        lore_text: "Antoine est retrouvé chez lui sur Europa Universalis VI. Le monde reporte tous ses projets d’un an (y compris GTA VII) pour prier sa grandeur.",
    },
    Exhibit {
        id: "2036",
        year: "2036",
        aa_year: "31 AA",
        wing: Wing::Tech,
        title_official: "Internet Quantique Mondial",
        title_lore: "La Voix Toinienne",
        official_text: "Déploiement d’un réseau inviolable à latence zéro et résolution anticipée du bug de l’an 2038.",
        lore_text: "Déployé en urgence après le bug de 2036 et la fin du soul link. La galaxie est renommée « La Voix Toinienne ».",
    },
    Exhibit {
        id: "2037-2039",
        year: "2037 – 2039",
        aa_year: "32-34 AA",
        wing: Wing::Spatial,
        title_official: "Protocole Intergalactique Open-Source",
        title_lore: "La Guerre du Langage R",
        official_text: "Premier contact extraterrestre dans Andromède et création d’un protocole de communication open-source.",
        lore_text: "L’ambassade avec l’empire des Pingu est codée en R. Comme R est illégal dans Andromède, Pingu déclare la guerre.",
    },
    Exhibit {
        id: "2041-2043",
        year: "2041 – 2043",
        aa_year: "36-38 AA",
        wing: Wing::Ecologie,
        title_official: "L’Âge d’Or de la Semaine de 15h",
        title_lore: "Les Années Chiantes",
        official_text: "Grâce à l’automatisation intelligente et au climat stabilisé, l’Humanité n’a plus de corvées.",
        lore_text: "Un manque d’inspiration généralisé frappe tout l’empire : on appelle ces trois ans « les années chiantes ».",
    },
    Exhibit {
        id: "2044-2045",
        year: "2044 – 2045",
        aa_year: "39-40 AA",
        wing: Wing::Spatial,
        title_official: "Paix Galactique & Colonisation",
        title_lore: "LFDNQNRJPS",
        official_text: "Fin des conflits spatiaux et ouverture de l’exploration d’un nouveau système solaire.",
        lore_text: "Les 5 prophètes vainquent le Pingu Gang. Nosman part conquérir leur planète pour toujours : La Fin De Nosman Qui Ne Reviendra Jamais Peepo Sad.",
    },
    Exhibit {
        id: "2046",
        year: "2046",
        aa_year: "41 AA",
        wing: Wing::Reliques,
        title_official: "Musée des Réussites & Mémoire Collective",
        title_lore: "La Run sur la Bourgogne",
        official_text: "Inauguration du Musée pour les 40 ans de la NDI et découverte de la sauvegarde mémorielle collective.",
        lore_text: "Après 262 800h sur Europa Universalis, Antoine trépasse sur une run Bourgogne. Stéphane révèle être son vrai père : « C’est moi promis juré craché ».",
    },
];

/// Finds an exhibit by exact ID (`2006`, `2025-2026`) or by a single year within a range (`2025` -> `2025-2026`).
pub fn find_exhibit_index(raw_id: &str) -> Option<usize> {
    let clean = raw_id.trim();
    if let Some(pos) = EXHIBITS.iter().position(|e| e.id == clean) {
        return Some(pos);
    }
    let year: u32 = clean.parse().ok()?;
    EXHIBITS.iter().position(|e| {
        if let Some((start, end)) = e.id.split_once('-') {
            if let (Ok(s), Ok(t)) = (start.parse::<u32>(), end.parse::<u32>()) {
                return (s..=t).contains(&year);
            }
        }
        false
    })
}
