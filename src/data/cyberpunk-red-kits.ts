export type CreatorMethod = "complete" | "edgerunner" | "streetrat";

export const CPR_METHODS: { id: CreatorMethod; nome: string; resumo: string }[] = [
  {
    id: "complete",
    nome: "Complete Package",
    resumo:
      "62 pontos livres em 10 STATS (2–8), 86 pontos em qualquer uma das 66 perícias, €$ 2.550 em itens + €$ 800 só em moda/fashionware.",
  },
  {
    id: "edgerunner",
    nome: "Edgerunner",
    resumo:
      "10 rolagens de 1d10 (uma por STAT, na coluna do papel), 86 pontos entre as 20 perícias do papel (2–6), kit fixo do papel + €$ 500.",
  },
  {
    id: "streetrat",
    nome: "Streetrat",
    resumo:
      "1 rolagem de 1d10 na linha do papel (STATS fixos), 20 perícias fixas do papel, kit fixo do papel + €$ 500.",
  },
];

// Ordem das colunas: INT, REF, DEX, TECH, COOL, WILL, LUCK, MOVE, BODY, EMP
// Cada tabela tem 10 linhas (resultado 1d10 = 1..10).
export const CPR_ROLE_STAT_TABLES: Record<string, number[][]> = {
  rockerboy: [
    [7, 6, 6, 5, 6, 8, 7, 7, 3, 8],
    [3, 7, 7, 7, 7, 6, 7, 7, 5, 8],
    [4, 5, 7, 7, 6, 6, 7, 7, 5, 8],
    [4, 5, 7, 7, 6, 8, 7, 6, 3, 8],
    [3, 7, 7, 7, 6, 8, 6, 5, 4, 7],
    [5, 6, 7, 5, 7, 8, 5, 7, 3, 7],
    [5, 6, 6, 7, 7, 8, 7, 6, 3, 7],
    [5, 7, 7, 5, 6, 6, 6, 6, 4, 8],
    [3, 5, 5, 6, 7, 8, 7, 5, 5, 7],
    [4, 5, 6, 5, 8, 8, 7, 6, 4, 7],
  ],
  solo: [
    [6, 7, 7, 3, 8, 6, 5, 5, 6, 5],
    [7, 8, 6, 3, 6, 6, 7, 5, 6, 6],
    [5, 8, 7, 4, 7, 7, 6, 7, 8, 5],
    [5, 8, 6, 4, 6, 7, 6, 5, 7, 6],
    [6, 6, 7, 5, 7, 6, 7, 6, 8, 4],
    [7, 7, 6, 5, 7, 6, 6, 7, 7, 5],
    [7, 7, 6, 5, 6, 7, 7, 6, 6, 6],
    [7, 8, 7, 5, 6, 6, 5, 6, 8, 4],
    [7, 7, 6, 4, 6, 6, 6, 5, 6, 5],
    [6, 6, 8, 5, 6, 6, 5, 6, 6, 5],
  ],
  netrunner: [
    [5, 8, 7, 7, 7, 4, 8, 7, 7, 4],
    [5, 6, 7, 5, 8, 3, 8, 7, 5, 5],
    [5, 6, 8, 6, 6, 4, 7, 6, 7, 4],
    [5, 7, 7, 7, 7, 5, 8, 6, 5, 5],
    [5, 8, 8, 5, 7, 3, 7, 5, 5, 6],
    [6, 6, 6, 7, 8, 4, 7, 7, 6, 6],
    [6, 6, 6, 7, 6, 5, 7, 7, 7, 6],
    [5, 7, 8, 6, 8, 4, 8, 5, 7, 4],
    [7, 6, 7, 7, 6, 3, 6, 5, 6, 5],
    [7, 8, 6, 6, 6, 4, 7, 7, 5, 6],
  ],
  tech: [
    [6, 7, 7, 8, 4, 4, 5, 5, 7, 6],
    [7, 6, 6, 7, 5, 3, 7, 7, 5, 5],
    [8, 6, 5, 7, 5, 4, 7, 7, 5, 7],
    [7, 8, 7, 8, 4, 4, 6, 5, 6, 7],
    [6, 6, 7, 6, 4, 3, 7, 7, 6, 6],
    [8, 7, 5, 6, 3, 3, 7, 6, 6, 7],
    [8, 6, 7, 8, 4, 4, 7, 6, 7, 6],
    [8, 8, 7, 8, 5, 4, 6, 5, 6, 6],
    [6, 6, 7, 8, 3, 3, 5, 7, 7, 7],
    [8, 8, 5, 6, 4, 4, 6, 5, 6, 6],
  ],
  medtech: [
    [7, 5, 6, 7, 5, 3, 8, 5, 5, 7],
    [6, 7, 7, 7, 4, 4, 6, 7, 7, 7],
    [6, 5, 5, 8, 5, 3, 8, 5, 7, 8],
    [8, 7, 6, 8, 3, 5, 6, 6, 5, 7],
    [6, 7, 5, 7, 5, 5, 8, 7, 6, 8],
    [8, 5, 5, 8, 5, 5, 6, 6, 5, 6],
    [8, 6, 5, 8, 5, 4, 8, 5, 7, 7],
    [6, 5, 7, 7, 3, 5, 8, 5, 5, 8],
    [6, 6, 7, 7, 5, 4, 6, 6, 5, 6],
    [8, 7, 6, 6, 3, 4, 8, 7, 6, 7],
  ],
  media: [
    [6, 6, 5, 5, 8, 7, 5, 7, 5, 7],
    [8, 7, 7, 3, 6, 6, 6, 5, 5, 8],
    [6, 7, 7, 5, 6, 8, 5, 5, 5, 7],
    [6, 5, 5, 5, 6, 7, 5, 5, 5, 6],
    [6, 6, 7, 4, 8, 7, 6, 7, 5, 8],
    [7, 5, 5, 4, 8, 7, 6, 7, 5, 8],
    [8, 5, 6, 3, 7, 6, 6, 5, 5, 7],
    [6, 5, 6, 5, 6, 8, 6, 6, 7, 8],
    [7, 7, 5, 4, 6, 7, 6, 5, 6, 7],
    [7, 6, 6, 3, 7, 6, 7, 6, 7, 6],
  ],
  lawman: [
    [5, 6, 7, 5, 7, 8, 5, 6, 5, 6],
    [6, 6, 6, 5, 6, 8, 5, 7, 5, 5],
    [5, 7, 7, 7, 6, 7, 5, 5, 7, 6],
    [6, 6, 7, 6, 6, 8, 5, 7, 7, 6],
    [6, 6, 7, 6, 7, 7, 6, 5, 5, 6],
    [7, 6, 5, 5, 7, 8, 5, 6, 7, 4],
    [7, 8, 7, 5, 6, 8, 7, 6, 5, 4],
    [5, 6, 6, 5, 6, 8, 5, 7, 6, 4],
    [7, 7, 5, 5, 7, 7, 6, 5, 5, 6],
    [6, 6, 5, 6, 8, 7, 5, 7, 6, 6],
  ],
  exec: [
    [8, 5, 5, 3, 8, 6, 6, 5, 5, 7],
    [8, 6, 6, 4, 7, 6, 7, 7, 5, 7],
    [8, 7, 6, 3, 8, 6, 7, 6, 4, 5],
    [8, 5, 7, 5, 6, 5, 6, 5, 5, 7],
    [7, 7, 6, 5, 8, 5, 7, 7, 5, 6],
    [5, 7, 7, 3, 6, 7, 6, 5, 5, 7],
    [6, 6, 7, 5, 8, 7, 6, 7, 4, 6],
    [6, 7, 7, 3, 7, 5, 7, 5, 5, 7],
    [7, 6, 7, 5, 7, 5, 7, 6, 5, 5],
    [7, 7, 5, 5, 8, 6, 6, 7, 4, 7],
  ],
  fixer: [
    [8, 5, 7, 4, 6, 5, 8, 5, 5, 8],
    [8, 5, 5, 5, 6, 7, 8, 7, 5, 5],
    [6, 6, 6, 4, 5, 6, 8, 6, 3, 8],
    [7, 7, 5, 5, 7, 6, 7, 7, 5, 8],
    [8, 6, 6, 3, 6, 5, 8, 7, 5, 6],
    [8, 7, 5, 5, 6, 7, 7, 5, 3, 6],
    [8, 6, 6, 5, 6, 5, 6, 7, 5, 8],
    [6, 6, 7, 4, 7, 6, 7, 7, 4, 7],
    [8, 7, 7, 5, 5, 5, 7, 6, 5, 7],
    [6, 5, 6, 5, 5, 6, 8, 6, 4, 7],
  ],
  nomad: [
    [6, 6, 8, 3, 6, 7, 6, 6, 6, 4],
    [5, 7, 6, 5, 8, 8, 8, 7, 5, 4],
    [5, 8, 6, 3, 8, 7, 6, 5, 6, 5],
    [5, 8, 7, 4, 6, 6, 7, 7, 7, 5],
    [6, 6, 6, 3, 6, 7, 6, 7, 7, 4],
    [7, 6, 8, 4, 6, 7, 6, 5, 6, 5],
    [6, 7, 8, 4, 6, 6, 7, 5, 5, 5],
    [5, 7, 8, 3, 8, 6, 7, 5, 5, 5],
    [6, 7, 6, 4, 8, 6, 6, 6, 6, 6],
    [5, 6, 7, 4, 7, 8, 7, 7, 7, 4],
  ],
};

export interface RoleSkillPackage {
  basicOverrides: Record<string, number>;
  roleSkills: { id: string; level: number }[];
}

// Streetrat: 13 básicas em 2 + overrides + 7 perícias de papel (fixas).
// Edgerunner: mesmas 20 perícias, mas com 86 pontos livres (2–6).
export const CPR_ROLE_SKILL_PACKAGES: Record<string, RoleSkillPackage> = {
  rockerboy: {
    basicOverrides: {
      brawling: 6,
      evasion: 6,
      "first-aid": 6,
      "human-perception": 6,
      "local-expert-home": 4,
      persuasion: 6,
    },
    roleSkills: [
      { id: "composition", level: 6 },
      { id: "handgun", level: 6 },
      { id: "melee-weapon", level: 6 },
      { id: "personal-grooming", level: 4 },
      { id: "play-instrument", level: 6 },
      { id: "streetwise", level: 6 },
      { id: "wardrobe-style", level: 4 },
    ],
  },
  solo: {
    basicOverrides: { evasion: 6, "first-aid": 6, perception: 6 },
    roleSkills: [
      { id: "autofire", level: 6 },
      { id: "handgun", level: 6 },
      { id: "interrogation", level: 6 },
      { id: "melee-weapon", level: 6 },
      { id: "resist-torture-drugs", level: 6 },
      { id: "shoulder-arms", level: 6 },
      { id: "tactics", level: 6 },
    ],
  },
  netrunner: {
    basicOverrides: { education: 6, evasion: 6, stealth: 6 },
    roleSkills: [
      { id: "basic-tech", level: 6 },
      { id: "conceal-reveal-object", level: 6 },
      { id: "cryptography", level: 6 },
      { id: "cybertech", level: 6 },
      { id: "electronics-security-tech", level: 6 },
      { id: "handgun", level: 6 },
      { id: "library-search", level: 6 },
    ],
  },
  tech: {
    basicOverrides: { education: 6, evasion: 6, "first-aid": 6 },
    roleSkills: [
      { id: "basic-tech", level: 6 },
      { id: "cybertech", level: 6 },
      { id: "electronics-security-tech", level: 6 },
      { id: "land-vehicle-tech", level: 6 },
      { id: "shoulder-arms", level: 6 },
      { id: "science", level: 6 },
      { id: "weaponstech", level: 6 },
    ],
  },
  medtech: {
    basicOverrides: {
      conversation: 6,
      education: 6,
      evasion: 6,
      "human-perception": 6,
    },
    roleSkills: [
      { id: "basic-tech", level: 6 },
      { id: "cybertech", level: 4 },
      { id: "deduction", level: 6 },
      { id: "paramedic", level: 6 },
      { id: "resist-torture-drugs", level: 4 },
      { id: "science", level: 6 },
      { id: "shoulder-arms", level: 6 },
    ],
  },
  media: {
    basicOverrides: {
      conversation: 6,
      evasion: 6,
      "human-perception": 6,
      "local-expert-home": 6,
      perception: 6,
      persuasion: 6,
    },
    roleSkills: [
      { id: "bribery", level: 6 },
      { id: "composition", level: 6 },
      { id: "deduction", level: 6 },
      { id: "handgun", level: 6 },
      { id: "library-search", level: 4 },
      { id: "lip-reading", level: 4 },
      { id: "photography-film", level: 4 },
    ],
  },
  lawman: {
    basicOverrides: { brawling: 6, conversation: 6, evasion: 6 },
    roleSkills: [
      { id: "autofire", level: 6 },
      { id: "criminology", level: 6 },
      { id: "deduction", level: 6 },
      { id: "handgun", level: 6 },
      { id: "interrogation", level: 6 },
      { id: "shoulder-arms", level: 6 },
      { id: "tracking", level: 6 },
    ],
  },
  exec: {
    basicOverrides: {
      conversation: 6,
      education: 6,
      evasion: 6,
      "human-perception": 6,
      persuasion: 6,
    },
    roleSkills: [
      { id: "accounting", level: 6 },
      { id: "bureaucracy", level: 6 },
      { id: "business", level: 6 },
      { id: "deduction", level: 6 },
      { id: "handgun", level: 6 },
      { id: "lip-reading", level: 6 },
      { id: "personal-grooming", level: 4 },
    ],
  },
  fixer: {
    basicOverrides: {
      conversation: 6,
      evasion: 6,
      "human-perception": 6,
      "language-streetslang": 4,
      "local-expert-home": 6,
      persuasion: 4,
    },
    roleSkills: [
      { id: "bribery", level: 6 },
      { id: "business", level: 6 },
      { id: "forgery", level: 6 },
      { id: "handgun", level: 6 },
      { id: "pick-lock", level: 4 },
      { id: "streetwise", level: 6 },
      { id: "trading", level: 6 },
    ],
  },
  nomad: {
    basicOverrides: {
      brawling: 6,
      evasion: 6,
      "first-aid": 6,
      perception: 4,
      stealth: 6,
    },
    roleSkills: [
      { id: "animal-handling", level: 6 },
      { id: "drive-land-vehicle", level: 6 },
      { id: "handgun", level: 6 },
      { id: "melee-weapon", level: 6 },
      { id: "tracking", level: 6 },
      { id: "trading", level: 6 },
      { id: "wilderness-survival", level: 6 },
    ],
  },
};

export interface KitOptionGroup {
  id: string;
  options: string[];
}

export interface KitCyberwareOption {
  nome: string;
  slot: string;
  hl: number;
}

export interface CprRoleKit {
  cyberware: { id: string; options: KitCyberwareOption[] }[];
  weaponsArmor: KitOptionGroup[];
  outfitGear: KitOptionGroup[];
}

const g = (id: string, ...options: string[]): KitOptionGroup => ({ id, options });

export const CPR_ROLE_KITS: Record<string, CprRoleKit> = {
  rockerboy: {
    cyberware: [
      { id: "audio-recorder", options: [{ nome: "Audio Recorder", slot: "Cyberaudio", hl: 2 }] },
      { id: "chemskin", options: [{ nome: "Chemskin", slot: "Fashionware", hl: 0 }] },
      { id: "cyberaudio-suite", options: [{ nome: "Cyberaudio Suite", slot: "Cyberaudio", hl: 7 }] },
      { id: "techhair", options: [{ nome: "Tech Hair", slot: "Fashionware", hl: 0 }] },
    ],
    weaponsArmor: [
      g("wa-1", "Very Heavy Pistol"),
      g("wa-2", "Basic VH Pistol Ammunition ×50"),
      g("wa-3", "Heavy Melee Weapon", "Flashbang Grenade"),
      g("wa-4", "Teargas Grenade ×2"),
      g("wa-5", "Light Armorjack Body Armor (SP11)"),
      g("wa-6", "Light Armorjack Head Armor (SP11)"),
    ],
    outfitGear: [
      g("og-1", "Agent"),
      g("og-2", "Computer"),
      g("og-3", "Electric Guitar", "Bug Detector"),
      g("og-4", "Glow Paint ×5"),
      g("og-5", "Pocket Amp"),
      g("og-6", "Radio Scanner/Music Player"),
      g("og-7", "Video Camera"),
      g("og-8", "Generic Chic: Jacket"),
      g("og-9", "Generic Chic: Jewelry ×3"),
      g("og-10", "Generic Chic: Top ×4"),
      g("og-11", "Leisurewear: Jewelry"),
      g("og-12", "Leisurewear: Mirrorshades"),
      g("og-13", "Leisurewear: Footwear"),
      g("og-14", "Urbanflash: Bottoms"),
      g("og-15", "Urbanflash: Top"),
    ],
  },
  solo: {
    cyberware: [
      { id: "biomonitor", options: [{ nome: "Biomonitor", slot: "Fashionware", hl: 0 }] },
      { id: "neural-link", options: [{ nome: "Neural Link", slot: "Neuralware", hl: 7 }] },
      {
        id: "speedware",
        options: [
          { nome: "Sandevistan Speedware", slot: "Neuralware", hl: 7 },
          { nome: "Wolvers", slot: "Cyberlimbs", hl: 7 },
        ],
      },
    ],
    weaponsArmor: [
      g("wa-1", "Assault Rifle"),
      g("wa-2", "Very Heavy Pistol"),
      g("wa-3", "Heavy Melee Weapon", "Bulletproof Shield"),
      g("wa-4", "Basic VH Pistol Ammunition ×30"),
      g("wa-5", "Basic Rifle Ammunition ×70"),
      g("wa-6", "Light Armorjack Body Armor (SP11)"),
      g("wa-7", "Light Armorjack Head Armor (SP11)"),
    ],
    outfitGear: [
      g("og-1", "Agent"),
      g("og-2", "Leisurewear: Footwear ×2"),
      g("og-3", "Leisurewear: Jacket ×3"),
      g("og-4", "Leisurewear: Mirrorshades"),
      g("og-5", "Leisurewear: Bottoms ×2"),
      g("og-6", "Leisurewear: Top ×2"),
    ],
  },
  netrunner: {
    cyberware: [
      { id: "interface-plugs", options: [{ nome: "Interface Plugs", slot: "Neuralware", hl: 7 }] },
      { id: "neural-link", options: [{ nome: "Neural Link", slot: "Neuralware", hl: 7 }] },
      { id: "shift-tacts", options: [{ nome: "Shift Tacts", slot: "Fashionware", hl: 0 }] },
    ],
    weaponsArmor: [
      g("wa-1", "Very Heavy Pistol"),
      g("wa-2", "Basic VH Pistol Ammunition ×30"),
      g("wa-3", "Light Armorjack Body Armor (SP11)"),
      g("wa-4", "Light Armorjack Head Armor (SP11)"),
    ],
    outfitGear: [
      g("og-1", "Agent"),
      g("og-2", "Cyberdeck (7 Slots)"),
      g("og-3", "Virtuality Goggles"),
      g("og-4", "Program: Armor"),
      g("og-5", "Program: Sword"),
      g("og-6", "Program: See Ya", "Program: Eraser"),
      g("og-7", "Program: Sword", "Program: Vrizzbolt"),
      g("og-8", "Program: Worm", "Program: Sword"),
      g("og-9", "Generic Chic: Top ×10"),
      g("og-10", "Leisurewear: Footwear ×2"),
      g("og-11", "Leisurewear: Jewelry"),
      g("og-12", "Leisurewear: Bottoms ×2"),
      g("og-13", "Urban Flash: Jacket"),
    ],
  },
  tech: {
    cyberware: [
      { id: "cybereye", options: [{ nome: "Cybereye", slot: "Cyberoptics", hl: 7 }] },
      { id: "microoptics", options: [{ nome: "MicroOptics", slot: "Cyberoptics", hl: 2 }] },
      { id: "skinwatch", options: [{ nome: "Skinwatch", slot: "Fashionware", hl: 0 }] },
      { id: "tool-hand", options: [{ nome: "Tool Hand", slot: "Cyberlimbs", hl: 3 }] },
    ],
    weaponsArmor: [
      g("wa-1", "Shotgun", "Assault Rifle"),
      g("wa-2", "Basic Shotgun Shell Ammunition ×100", "Basic Rifle Ammunition ×100"),
      g("wa-3", "Flashbang Grenade"),
      g("wa-4", "Light Armorjack Body Armor (SP11)"),
      g("wa-5", "Light Armorjack Head Armor (SP11)"),
    ],
    outfitGear: [
      g("og-1", "Agent"),
      g("og-2", "Anti-Smog Breathing Mask"),
      g("og-3", "Disposable Cell Phone"),
      g("og-4", "Duct Tape ×5"),
      g("og-5", "Flashlight"),
      g("og-6", "Road Flare ×6"),
      g("og-7", "Tech Bag"),
      g("og-8", "Generic Chic: Bottoms ×8"),
      g("og-9", "Generic Chic: Tops ×10"),
      g("og-10", "Leisurewear: Footwear ×2"),
    ],
  },
  medtech: {
    cyberware: [
      { id: "biomonitor", options: [{ nome: "Biomonitor", slot: "Fashionware", hl: 0 }] },
      { id: "cybereye", options: [{ nome: "Cybereye", slot: "Cyberoptics", hl: 7 }] },
      {
        id: "filter-choice",
        options: [
          { nome: "Nasal Filters", slot: "Internal", hl: 2 },
          { nome: "Toxin Binders", slot: "Internal", hl: 2 },
        ],
      },
      { id: "teleoptics", options: [{ nome: "TeleOptics", slot: "Cyberoptics", hl: 3 }] },
    ],
    weaponsArmor: [
      g("wa-1", "Shotgun", "Assault Rifle"),
      g("wa-2", "Basic Shotgun Shell Ammunition ×100", "Basic Rifle Ammunition ×100"),
      g("wa-3", "Incendiary Shotgun Shell Ammunition ×10", "Incendiary Rifle Ammunition ×10"),
      g("wa-4", "Smoke Grenade ×2"),
      g("wa-5", "Light Armorjack Body Armor (SP11)"),
      g("wa-6", "Light Armorjack Head Armor (SP11)"),
      g("wa-7", "Bulletproof Shield"),
    ],
    outfitGear: [
      g("og-1", "Agent"),
      g("og-2", "Airhypo"),
      g("og-3", "Handcuffs"),
      g("og-4", "Flashlight"),
      g("og-5", "Generic Chic: Jacket ×3"),
      g("og-6", "Glow Paint"),
      g("og-7", "Medtech Bag"),
      g("og-8", "Leisurewear: Footwear"),
      g("og-9", "Leisurewear: Bottoms ×3"),
      g("og-10", "Leisurewear: Top ×5"),
    ],
  },
  media: {
    cyberware: [
      {
        id: "hearing-choice",
        options: [
          { nome: "Amplified Hearing", slot: "Cyberaudio", hl: 3 },
          { nome: "Voice Stress Analyzer", slot: "Cyberaudio", hl: 3 },
        ],
      },
      { id: "cyberaudio-suite", options: [{ nome: "Cyberaudio Suite", slot: "Cyberaudio", hl: 7 }] },
      { id: "light-tattoo", options: [{ nome: "Light Tattoo", slot: "Fashionware", hl: 0 }] },
    ],
    weaponsArmor: [
      g("wa-1", "Heavy Pistol", "Very Heavy Pistol"),
      g("wa-2", "Basic H Pistol Ammunition ×50", "Basic VH Pistol Ammunition ×50"),
      g("wa-3", "Light Armorjack Body Armor (SP11)"),
      g("wa-4", "Light Armorjack Head Armor (SP11)"),
    ],
    outfitGear: [
      g("og-1", "Agent"),
      g("og-2", "Audio Recorder"),
      g("og-3", "Binoculars"),
      g("og-4", "Disposable Cellphone ×2", "Grapple Gun"),
      g("og-5", "Flashlight"),
      g("og-6", "Computer"),
      g("og-7", "Radio Scanner/Music Player"),
      g("og-8", "Scrambler/Descrambler"),
      g("og-9", "Video Camera"),
      g("og-10", "Generic Chic: Footwear"),
      g("og-11", "Generic Chic: Bottoms"),
      g("og-12", "Generic Chic: Top"),
      g("og-13", "Leisurewear: Jacket"),
      g("og-14", "Urbanflash: Mirrorshades"),
    ],
  },
  lawman: {
    cyberware: [
      { id: "hidden-holster", options: [{ nome: "Hidden Holster", slot: "External", hl: 7 }] },
      { id: "subdermal-pocket", options: [{ nome: "Subdermal Pocket", slot: "External", hl: 3 }] },
    ],
    weaponsArmor: [
      g("wa-1", "Assault Rifle", "Shotgun"),
      g("wa-2", "Heavy Pistol"),
      g(
        "wa-3",
        "Basic Rifle Ammunition ×100",
        "Basic Shotgun Shell Ammunition ×100",
        "Basic Slug Ammunition ×100"
      ),
      g("wa-4", "Basic H Pistol Ammunition ×30"),
      g("wa-5", "Bulletproof Shield", "Smoke Grenade ×2"),
      g("wa-6", "Light Armorjack Body Armor (SP11)"),
      g("wa-7", "Light Armorjack Head Armor (SP11)"),
    ],
    outfitGear: [
      g("og-1", "Agent"),
      g("og-2", "Flashlight"),
      g("og-3", "Handcuffs ×2"),
      g("og-4", "Radio Communicator"),
      g("og-5", "Road Flare ×10"),
      g("og-6", "Generic Chic: Jacket"),
      g("og-7", "Generic Chic: Bottoms ×2"),
      g("og-8", "Generic Chic: Top ×3"),
      g("og-9", "Leisurewear: Footwear ×2"),
      g("og-10", "Leisurewear: Jacket ×2"),
      g("og-11", "Leisurewear: Bottoms ×2"),
      g("og-12", "Leisurewear: Mirrorshades"),
      g("og-13", "Leisurewear: Top ×2"),
    ],
  },
  exec: {
    cyberware: [
      {
        id: "head-choice",
        options: [
          { nome: "Biomonitor", slot: "Fashionware", hl: 0 },
          { nome: "Tech Hair", slot: "Fashionware", hl: 0 },
        ],
      },
      { id: "cyberaudio-suite", options: [{ nome: "Cyberaudio Suite", slot: "Cyberaudio", hl: 7 }] },
      { id: "internal-agent", options: [{ nome: "Internal Agent", slot: "Cyberaudio", hl: 3 }] },
      {
        id: "filter-choice",
        options: [
          { nome: "Toxin Binders", slot: "Internal", hl: 2 },
          { nome: "Nasal Filters", slot: "Internal", hl: 2 },
        ],
      },
    ],
    weaponsArmor: [
      g("wa-1", "Very Heavy Pistol"),
      g("wa-2", "Basic VH Pistol Ammunition ×50"),
      g("wa-3", "Light Armorjack Body Armor (SP11)"),
      g("wa-4", "Light Armorjack Head Armor (SP11)"),
    ],
    outfitGear: [
      g("og-1", "Radio Communicator ×4"),
      g("og-2", "Scrambler/Descrambler"),
      g("og-3", "Businesswear: Footwear"),
      g("og-4", "Businesswear: Jacket"),
      g("og-5", "Businesswear: Bottoms"),
      g("og-6", "Businesswear: Mirrorshades"),
      g("og-7", "Businesswear: Top"),
      g("og-8", "Businesswear: Jewelry ×2"),
    ],
  },
  fixer: {
    cyberware: [
      { id: "cyberaudio-suite", options: [{ nome: "Cyberaudio Suite", slot: "Cyberaudio", hl: 7 }] },
      { id: "internal-agent", options: [{ nome: "Internal Agent", slot: "Cyberaudio", hl: 3 }] },
      { id: "subdermal-pocket", options: [{ nome: "Subdermal Pocket", slot: "External", hl: 3 }] },
      {
        id: "audio-choice",
        options: [
          { nome: "Voice Stress Analyzer", slot: "Cyberaudio", hl: 3 },
          { nome: "Amplified Hearing", slot: "Cyberaudio", hl: 3 },
        ],
      },
    ],
    weaponsArmor: [
      g("wa-1", "Heavy Pistol", "Very Heavy Pistol"),
      g("wa-2", "Heavy Pistol", "Very Heavy Pistol"),
      g("wa-3", "Light Melee Weapon"),
      g("wa-4", "Basic H Pistol Ammunition ×100", "Basic VH Pistol Ammunition ×100"),
      g("wa-5", "Light Armorjack Body Armor (SP11)"),
      g("wa-6", "Light Armorjack Head Armor (SP11)"),
    ],
    outfitGear: [
      g("og-1", "Agent"),
      g("og-2", "Bug Detector"),
      g("og-3", "Computer"),
      g("og-4", "Disposable Phone ×2"),
      g("og-5", "Generic Chic: Contacts"),
      g("og-6", "Generic Chic: Jewelry"),
      g("og-7", "Leisurewear: Mirrorshades"),
      g("og-8", "Urbanflash: Footwear"),
      g("og-9", "Urbanflash: Jacket"),
      g("og-10", "Urbanflash: Bottoms"),
      g("og-11", "Urbanflash: Top"),
    ],
  },
  nomad: {
    cyberware: [
      {
        id: "plugs-choice",
        options: [
          { nome: "Interface Plugs", slot: "Neuralware", hl: 7 },
          { nome: "Wolvers", slot: "Cyberlimbs", hl: 7 },
        ],
      },
      { id: "neural-link", options: [{ nome: "Neural Link", slot: "Neuralware", hl: 7 }] },
    ],
    weaponsArmor: [
      g("wa-1", "Heavy Pistol", "Very Heavy Pistol"),
      g("wa-2", "Basic H Pistol Ammunition ×100", "Basic VH Pistol Ammunition ×100"),
      g("wa-3", "Heavy Melee Weapon", "Heavy Pistol"),
      g("wa-4", "Light Armorjack Body Armor (SP11)"),
      g("wa-5", "Light Armorjack Head Armor (SP11)"),
    ],
    outfitGear: [
      g("og-1", "Agent"),
      g("og-2", "Anti-Smog Breathing Mask"),
      g("og-3", "Duct Tape"),
      g("og-4", "Flashlight"),
      g("og-5", "Grapple Gun"),
      g("og-6", "Inflatable Bed & Sleep-Bag"),
      g("og-7", "Medtech Bag"),
      g("og-8", "Radio Communicator ×2"),
      g("og-9", "Rope"),
      g("og-10", "Techtool"),
      g("og-11", "Tent and Camping Equipment"),
      g("og-12", "Bohemian: Jewelry"),
      g("og-13", "Nomad Leathers: Top ×4"),
      g("og-14", "Nomad Leathers: Bottom ×2"),
      g("og-15", "Nomad Leathers: Footwear ×2"),
      g("og-16", "Nomad Leathers: Jacket"),
      g("og-17", "Nomad Leathers: Hat"),
    ],
  },
};

/** Detecta SP/local/penalidade de armaduras que vêm dos kits fixos. */
export function armorMetaFromKitLabel(label: string): {
  sp?: number;
  local?: string;
  penalidade?: number;
} {
  const lower = label.toLowerCase();
  if (lower.includes("bulletproof shield")) return { sp: 10, local: "escudo", penalidade: 0 };
  if (lower.includes("light armorjack body")) return { sp: 11, local: "corpo", penalidade: 0 };
  if (lower.includes("light armorjack head")) return { sp: 11, local: "cabeça", penalidade: 0 };
  if (lower.includes("armorjack body")) return { sp: 12, local: "corpo", penalidade: 2 };
  if (lower.includes("armorjack head")) return { sp: 12, local: "cabeça", penalidade: 2 };
  return {};
}
