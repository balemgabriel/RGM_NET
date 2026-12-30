import type { AttributeDef, SkillDef } from "@/types/sheet";

export const CPR_CHARGEN = {
  method: "Complete Package",
  statPoints: 62,
  statMin: 2,
  statMax: 8,
  skillPoints: 86,
  skillMax: 6,
  basicSkillMin: 2,
  startingRoleAbilityRank: 4,
  cashAnyItems: 2550,
  cashFashionOnly: 800,
  culturalLanguageRank: 4,
} as const;

export const CPR_ATTRIBUTES: AttributeDef[] = [
  { id: "int", label: "Inteligência", code: "INT", description: "Conhecimento, percepção e educação." },
  { id: "ref", label: "Reflexos", code: "REF", description: "Pontaria, iniciativa e pilotagem." },
  { id: "dex", label: "Destreza", code: "DEX", description: "Luta, atletismo, furtividade e evasão." },
  { id: "tech", label: "Técnica", code: "TECH", description: "Reparos, tecnologia, medicina técnica e arte." },
  { id: "cool", label: "Sangue-Frio", code: "COOL", description: "Sociabilidade, persuasão, comércio e atuação." },
  { id: "will", label: "Vontade", code: "WILL", description: "Concentração, resistência e HP." },
  { id: "luck", label: "Sorte", code: "LUCK", description: "Pontos para somar a rolagens." },
  { id: "move", label: "Movimento", code: "MOVE", description: "Deslocamento e defesa física." },
  { id: "body", label: "Corpo", code: "BODY", description: "Força, resistência, HP e Death Save." },
  { id: "emp", label: "Empatia", code: "EMP", description: "Relações humanas e Humanidade." },
];

export const CPR_SKILLS: SkillDef[] = [
  // INT (20)
  { id: "accounting", label: "Accounting", attributeId: "int" },
  { id: "animal-handling", label: "Animal Handling", attributeId: "int" },
  { id: "bureaucracy", label: "Bureaucracy", attributeId: "int" },
  { id: "business", label: "Business", attributeId: "int" },
  { id: "composition", label: "Composition", attributeId: "int" },
  { id: "conceal-reveal-object", label: "Conceal/Reveal Object", attributeId: "int" },
  { id: "criminology", label: "Criminology", attributeId: "int" },
  { id: "cryptography", label: "Cryptography", attributeId: "int" },
  { id: "deduction", label: "Deduction", attributeId: "int" },
  { id: "education", label: "Education", attributeId: "int", basic: true },
  { id: "gamble", label: "Gamble", attributeId: "int" },
  { id: "language-streetslang", label: "Language (Streetslang)", attributeId: "int", basic: true },
  { id: "library-search", label: "Library Search", attributeId: "int" },
  { id: "lip-reading", label: "Lip Reading", attributeId: "int" },
  { id: "local-expert-home", label: "Local Expert (Your Home)", attributeId: "int", basic: true },
  { id: "perception", label: "Perception", attributeId: "int", basic: true },
  { id: "science", label: "Science", attributeId: "int", specialization: true },
  { id: "tactics", label: "Tactics", attributeId: "int" },
  { id: "tracking", label: "Tracking", attributeId: "int" },
  { id: "wilderness-survival", label: "Wilderness Survival", attributeId: "int" },
  // REF (9)
  { id: "archery", label: "Archery", attributeId: "ref" },
  { id: "autofire", label: "Autofire", attributeId: "ref", x2: true },
  { id: "drive-land-vehicle", label: "Drive Land Vehicle", attributeId: "ref" },
  { id: "handgun", label: "Handgun", attributeId: "ref" },
  { id: "heavy-weapons", label: "Heavy Weapons", attributeId: "ref", x2: true },
  { id: "pilot-air-vehicle", label: "Pilot Air Vehicle", attributeId: "ref", x2: true },
  { id: "pilot-sea-vehicle", label: "Pilot Sea Vehicle", attributeId: "ref" },
  { id: "riding", label: "Riding", attributeId: "ref" },
  { id: "shoulder-arms", label: "Shoulder Arms", attributeId: "ref" },
  // DEX (8)
  { id: "athletics", label: "Athletics", attributeId: "dex", basic: true },
  { id: "brawling", label: "Brawling", attributeId: "dex", basic: true },
  { id: "contortionist", label: "Contortionist", attributeId: "dex" },
  { id: "dance", label: "Dance", attributeId: "dex" },
  { id: "evasion", label: "Evasion", attributeId: "dex", basic: true },
  { id: "martial-arts", label: "Martial Arts", attributeId: "dex", x2: true, specialization: true },
  { id: "melee-weapon", label: "Melee Weapon", attributeId: "dex" },
  { id: "stealth", label: "Stealth", attributeId: "dex", basic: true },
  // TECH (16)
  { id: "air-vehicle-tech", label: "Air Vehicle Tech", attributeId: "tech" },
  { id: "basic-tech", label: "Basic Tech", attributeId: "tech" },
  { id: "cybertech", label: "Cybertech", attributeId: "tech" },
  { id: "demolitions", label: "Demolitions", attributeId: "tech", x2: true },
  { id: "electronics-security-tech", label: "Electronics/Security Tech", attributeId: "tech", x2: true },
  { id: "first-aid", label: "First Aid", attributeId: "tech", basic: true },
  { id: "forgery", label: "Forgery", attributeId: "tech" },
  { id: "land-vehicle-tech", label: "Land Vehicle Tech", attributeId: "tech" },
  { id: "paint-draw-sculpt", label: "Paint/Draw/Sculpt", attributeId: "tech" },
  { id: "paramedic", label: "Paramedic", attributeId: "tech", x2: true },
  { id: "photography-film", label: "Photography/Film", attributeId: "tech" },
  { id: "pick-lock", label: "Pick Lock", attributeId: "tech" },
  { id: "pick-pocket", label: "Pick Pocket", attributeId: "tech" },
  { id: "play-instrument", label: "Play Instrument", attributeId: "tech", specialization: true },
  { id: "sea-vehicle-tech", label: "Sea Vehicle Tech", attributeId: "tech" },
  { id: "weaponstech", label: "Weaponstech", attributeId: "tech" },
  // COOL (8)
  { id: "acting", label: "Acting", attributeId: "cool" },
  { id: "bribery", label: "Bribery", attributeId: "cool" },
  { id: "interrogation", label: "Interrogation", attributeId: "cool" },
  { id: "persuasion", label: "Persuasion", attributeId: "cool", basic: true },
  { id: "personal-grooming", label: "Personal Grooming", attributeId: "cool" },
  { id: "streetwise", label: "Streetwise", attributeId: "cool" },
  { id: "trading", label: "Trading", attributeId: "cool" },
  { id: "wardrobe-style", label: "Wardrobe & Style", attributeId: "cool" },
  // WILL (3)
  { id: "concentration", label: "Concentration", attributeId: "will", basic: true },
  { id: "endurance", label: "Endurance", attributeId: "will" },
  { id: "resist-torture-drugs", label: "Resist Torture/Drugs", attributeId: "will" },
  // EMP (2)
  { id: "conversation", label: "Conversation", attributeId: "emp", basic: true },
  { id: "human-perception", label: "Human Perception", attributeId: "emp", basic: true },
];

export interface CprRole {
  id: string;
  nome: string;
  ability: string;
  resumo: string;
  rank4: string;
  lifepathQuestions: string[];
}

export const CPR_ROLES: CprRole[] = [
  {
    id: "rockerboy",
    nome: "Rockerboy",
    ability: "Charismatic Impact",
    resumo: "Usa música e carisma para inspirar fãs e mover multidões.",
    rank4: "Rank 4 — clubes conhecidos, favores importantes de fãs e grupo pequeno que vira 'posse'.",
    lifepathQuestions: [
      "Que tipo de Rockerboy você é?",
      "Onde você se apresenta?",
      "Quem está caçando você ou seu grupo?",
      "Por que você deixou seu grupo anterior (se deixou)?",
    ],
  },
  {
    id: "solo",
    nome: "Solo",
    ability: "Combat Awareness",
    resumo: "Especialista em combate que distribui pontos táticos de consciência de combate.",
    rank4: "Rank 4 — 4 pontos para dividir entre Damage Deflection, Fumble Recovery, Initiative Reaction, Precision Attack, Spot Weakness e Threat Detection.",
    lifepathQuestions: [
      "Que tipo de Solo você é?",
      "Como é sua bússola moral?",
      "Qual é seu território operacional?",
      "Quem está caçando você?",
    ],
  },
  {
    id: "netrunner",
    nome: "Netrunner",
    ability: "Interface",
    resumo: "Hacker que invade arquiteturas, controla sistemas e enfrenta ICE.",
    rank4: "Rank 4 — 3 NET Actions por turno e acesso às Interface Abilities (Backdoor, Cloak, Control, Eye-Dee, Pathfinder, Scanner, Slide, Virus, Zap).",
    lifepathQuestions: [
      "Que tipo de Runner você é?",
      "Como é seu workspace?",
      "Quem são alguns de seus outros clientes?",
      "Onde você consegue seus programas?",
      "Quem está caçando você?",
      "Se tiver um parceiro, quem é ele?",
    ],
  },
  {
    id: "tech",
    nome: "Tech",
    ability: "Maker",
    resumo: "Engenheiro que repara, melhora, fabrica e inventa tecnologia.",
    rank4: "Rank 4 — 8 ranks em Maker Specialties (Field, Upgrade, Fabrication, Invention), máximo 4 em cada.",
    lifepathQuestions: [
      "Que tipo de Tech você é?",
      "Como é seu workspace?",
      "Quem são seus principais clientes?",
      "Onde você consegue seus suprimentos?",
      "Quem está caçando você?",
      "Se tiver um parceiro, quem é ele?",
    ],
  },
  {
    id: "medtech",
    nome: "Medtech",
    ability: "Medicine",
    resumo: "Médico de rua que realiza cirurgias, farmacologia e operações de crio.",
    rank4: "Rank 4 — 4 pontos entre Surgery, Medical Tech (Pharmaceuticals) e Medical Tech (Cryosystem Operation).",
    lifepathQuestions: [
      "Que tipo de Medtech você é?",
      "Como é seu workspace?",
      "Quem são seus principais clientes?",
      "Onde você consegue seus suprimentos?",
      "Fale sobre seu(s) parceiro(s).",
    ],
  },
  {
    id: "media",
    nome: "Media",
    ability: "Credibility",
    resumo: "Jornalista/contador de histórias com credibilidade e audiência.",
    rank4: "Rank 4 — audiência local em screamsheet/Data Pool, Believability 3/10 e impacto direto local.",
    lifepathQuestions: [
      "Que tipo de Media você é?",
      "Como seu trabalho chega ao público?",
      "Quão ético você é?",
      "Que tipos de histórias você quer contar?",
    ],
  },
  {
    id: "lawman",
    nome: "Lawman",
    ability: "Backup",
    resumo: "Agente da lei que pode chamar reforços policiais em situações de perigo.",
    rank4: "Rank 4 — pode chamar Backup de rank ≤ 4 (Local Beat Cops) rolando 1d10 ≤ Backup Rank.",
    lifepathQuestions: [
      "Qual é sua posição na força?",
      "Qual a jurisdição do seu grupo?",
      "Quão corrupto é seu grupo?",
      "Quem está caçando seu grupo?",
      "Quem é o principal alvo do seu grupo?",
    ],
  },
  {
    id: "exec",
    nome: "Exec",
    ability: "Teamwork",
    resumo: "Executivo corporativo com traje, moradia, equipe e recursos da corporação.",
    rank4: "Rank 4 — traje executivo (Rank 1), Corporate Conapt (Rank 2) e 1 Team Member (Rank 3).",
    lifepathQuestions: [
      "Que tipo de corporação você serve?",
      "Em que divisão você atua?",
      "Quão boa ou ruim é sua corporação?",
      "Onde sua corporação tem sede?",
      "Quem está caçando seu grupo?",
      "Como está sua relação atual com seu chefe?",
    ],
  },
  {
    id: "fixer",
    nome: "Fixer",
    ability: "Operator",
    resumo: "Negociador e intermediário que encontra itens, contatos e oportunidades.",
    rank4: "Rank 4 — Reach até Expensive; comprando 5+ do mesmo item ganha 1 grátis; +1 cultura/idioma.",
    lifepathQuestions: [
      "Que tipo de Fixer você é?",
      "Como é seu 'escritório'?",
      "Quais são seus clientes paralelos?",
      "Quem está caçando você?",
      "Tem um parceiro? Quem?",
    ],
  },
  {
    id: "nomad",
    nome: "Nomad",
    ability: "Moto",
    resumo: "Membro de uma família nômade com veículos, território e rotas próprias.",
    rank4: "Rank 4 — +4 em 6 perícias de veículo e 4 escolhas acumuladas de veículo/upgrade da família.",
    lifepathQuestions: [
      "Qual o tamanho do seu bando?",
      "O que você faz pelo seu bando?",
      "Qual a filosofia geral do seu bando?",
      "Quem está caçando seu bando?",
      "Se for em terra, o que eles fazem?",
      "Se for no ar ou no mar, o que eles fazem?",
    ],
  },
];

export const CPR_CULTURAL_ORIGINS: { id: string; regiao: string; idiomas: string[] }[] = [
  { id: "north-america", regiao: "América do Norte", idiomas: ["Inglês", "Espanhol", "Francês"] },
  { id: "central-america", regiao: "América Central", idiomas: ["Espanhol", "Maiá", "K'iche'"] },
  { id: "south-america", regiao: "América do Sul", idiomas: ["Português", "Espanhol", "Quíchua", "Guarani"] },
  { id: "western-europe", regiao: "Europa Ocidental", idiomas: ["Inglês", "Francês", "Alemão", "Italiano", "Espanhol"] },
  { id: "eastern-europe", regiao: "Europa Oriental", idiomas: ["Russo", "Polonês", "Ucraniano", "Romeno"] },
  { id: "middle-east", regiao: "Oriente Médio / Norte da África", idiomas: ["Árabe", "Hebraico", "Persa", "Turco"] },
  { id: "africa", regiao: "África Subsaariana", idiomas: ["Suaíli", "Iorubá", "Hauçá", "Amárico", "Zulu"] },
  { id: "south-asia", regiao: "Sul da Ásia", idiomas: ["Hindi", "Urdu", "Bengali", "Tâmil", "Punjabi"] },
  { id: "southeast-asia", regiao: "Sudeste Asiático", idiomas: ["Vietnamita", "Tailandês", "Indonésio", "Tagalo", "Birmanês"] },
  { id: "east-asia", regiao: "Leste da Ásia / Oceania", idiomas: ["Mandarim", "Cantonês", "Japonês", "Coreano", "Inglês"] },
];

export const CPR_LIFEPATH_TABLES: Record<string, string[]> = {
  personality: [
    "Reservado e calculista, prefere observar antes de agir",
    "Alma de festa, vive para a adrenalina e para a noite",
    "Profissional estável, sempre tem um plano",
    "Intelectual curioso, quer entender como tudo funciona",
    "Lobo solitário, confia em pouquíssimas pessoas",
    "Rebelde inconformado, odeia autoridade",
    "Carismático e persuasivo, faz amizade em qualquer lugar",
    "Impulsivo, age primeiro e pensa depois",
    "Metódico e paciente, não deixa pontas soltas",
    "Sarcástico e debochado, usa humor como escudo",
  ],
  clothingStyle: [
    "Bag Lady Chic — camadas, trapos e tecidos reaproveitados",
    "Gang Colors — cores e símbolos da sua turma",
    "Generic Chic — prático, discreto e funcional",
    "Bohemian — estética artística e alternativa",
    "Leisurewear — confortável, esportivo e casual",
    "Nomad Leathers — couro, tiras e roupa de estrada",
    "Asia Pop — cromado, brilhante e influenciado por pop asiático",
    "Urban Flash — neon, luzes e tecnologia nas roupas",
    "Businesswear — terno executivo e postura corporativa",
    "High Fashion — vanguarda, caro e chamativo",
  ],
  hairstyle: [
    "Moicano curto tingido de neon",
    "Cabelo raspado dos lados com risco desenhado",
    "Rastafári volumoso com contas metálicas",
    "Careca com tatuagens luminosas no couro cabeludo",
    "Longo e descolorido, preso em rabo de cavalo",
    "Corte militar curto e disciplinado",
    "Tranças coloridas com fios de fibra ótica",
    "Franja assimétrica cobrindo um olho",
    "Cabelo espetado e congelado com fixador industrial",
    "Implantes capilares brilhantes estilo Techhair",
  ],
  affection: [
    "Um relógio antigo de família",
    "Óculos escuros espelhados de marca",
    "Uma jaqueta de couro surrada",
    "Um anel com significado pessoal",
    "Um chip de música carregado de memórias",
    "Uma arma de estimação personalizada",
    "Um colar com dente ou lembrança de alguém",
    "Um caderno físico de anotações",
    "Um cordão com dog tags militares",
    "Um pequeno robô-drone de companhia",
  ],
  valueMost: [
    "Dinheiro e segurança financeira",
    "Lealdade aos amigos e à família",
    "Liberdade para viver do seu jeito",
    "Poder e influência na cidade",
    "Conhecimento e segredos",
    "Sua reputação e nome na rua",
    "Sobrevivência acima de tudo",
    "Vingança contra quem te feriu",
    "Prazer e experiências intensas",
    "Justiça ou uma causa maior",
  ],
  peopleFeeling: [
    "Ama as pessoas e quer protegê-las",
    "Confia em todo mundo até prova em contrário",
    "É desconfiado, mas leal a quem conquista sua confiança",
    "Prefere manter distância e evitar vínculos",
    "Vê as pessoas como recursos ou obstáculos",
    "Gosta de gente, mas tem dificuldade de se aproximar",
    "Despreza autoridades e quem abusa do poder",
    "Acredita que cada um deve lutar por si",
    "Simpático e diplomático, evita conflito desnecessário",
    "Impaciente com tolos e sonhadores",
  ],
  valuedPerson: [
    "Um irmão mais velho que te ensinou a sobreviver",
    "Um mentor que morreu e deixou um legado",
    "Um amigo de infância que ainda vive",
    "Um antigo amor que nunca foi esquecido",
    "Um pai ou mãe que você quase nunca vê",
    "Um parceiro de equipe que salvou sua vida",
    "Um fixer que te deu a primeira grande chance",
    "Um ripperdoc que te remontou depois de um erro",
    "Um chefe de gangue que te acolheu",
    "Você mesmo — acima de qualquer um",
  ],
  valuedPossession: [
    "Sua arma favorita, modificada à mão",
    "Um cyberdeck antigo ou terminal pessoal",
    "Uma foto física de alguém importante",
    "Um veículo que você mesmo customizou",
    "Uma coleção de discos/chips raros",
    "Um cofre pessoal blindado",
    "Um dispositivo médico salva-vidas",
    "Uma peça de roupa herdada de alguém",
    "Uma ferramenta de trabalho insubstituível",
    "Um contrato ou dívida que ainda precisa cobrar",
  ],
  familyBackground: [
    "Família corporativa de classe média que te pressionava",
    "Cresceu em uma família de operários do setor industrial",
    "Filho de nômades que viviam na estrada",
    "Família de criminosos e pequenos golpistas",
    "Pais ausentes; você criado por parentes ou pela rua",
    "Família militar com disciplina rígida",
    "Família de empresários locais que perdeu tudo",
    "Clã de fixers ou contrabandistas",
    "Órfão de guerra criado por uma instituição",
    "Família de artistas e sonhadores endividados",
  ],
  childhoodEnvironment: [
    "Zona corporativa segura, mas fria e vigiada",
    "Cidade baixa movimentada, cheia de comércio e perigo",
    "Periferia urbana dominada por gangues",
    "Zona rural ou acampamento de nômades",
    "Setor industrial poluído e barulhento",
    "Região da orla com barcos e contrabando",
    "Bunker ou abrigo subterrâneo durante crises",
    "Boa Vista/metrópole em reconstrução após a guerra",
    "Comunidade de netrunners e hackers",
    "Orfanato ou abrigo estatal superlotado",
  ],
  familyCrisis: [
    "Perdeu tudo em um ataque corporativo",
    "Um dos pais desapareceu sem deixar rastros",
    "Dívida gigante com um fixer ou agiota",
    "Casa da família foi tomada por uma gangue",
    "Irmão foi preso ou morto em uma guerra de gangues",
    "Acidente industrial deixou sequelas na família",
    "Foram traídos por um amigo próximo",
    "Doença rara exigiu cyberware ou tratamento caro",
    "Divórcio explosivo dividiu a família",
    "Escândalo corporativo arruinou o nome da família",
  ],
  roleNotes: [],
};

export type CprGearCategory = "weapon" | "armor" | "gear" | "cyberware" | "fashion";

export interface CprGearItem {
  id: string;
  nome: string;
  categoria: CprGearCategory;
  preco: number;
  descricao: string;
  sp?: number;
  local?: string;
  penalidade?: number;
  slot?: string;
  hl?: number;
  borgware?: boolean;
  fashionware?: boolean;
  peso?: number;
  slots?: number;
  municao?: number;
}

const armorPair = (
  baseId: string,
  baseNome: string,
  preco: number,
  sp: number,
  penalidade: number
): CprGearItem[] => [
  {
    id: `${baseId}-corpo`,
    nome: `${baseNome} (Corpo)`,
    categoria: "armor",
    preco,
    sp,
    local: "corpo",
    penalidade,
    descricao: `Armadura de corpo SP ${sp}${penalidade ? ` · penalidade -${penalidade} REF/DEX/MOVE` : " · sem penalidade"}.`,
    peso: 1.5,
    slots: 1,
  },
  {
    id: `${baseId}-cabeca`,
    nome: `${baseNome} (Cabeça)`,
    categoria: "armor",
    preco,
    sp,
    local: "cabeça",
    penalidade,
    descricao: `Armadura de cabeça SP ${sp}${penalidade ? ` · penalidade -${penalidade} REF/DEX/MOVE` : " · sem penalidade"}.`,
    peso: 0.5,
    slots: 1,
  },
];

const cw = (
  id: string,
  nome: string,
  slot: string,
  preco: number,
  hl: number,
  descricao: string,
  extra: Partial<CprGearItem> = {}
): CprGearItem => ({
  id: `cw-${id}`,
  nome,
  categoria: "cyberware",
  preco,
  slot,
  hl,
  descricao: `${descricao} · HL ${hl}`,
  peso: 0,
  slots: 0,
  ...extra,
});

export const CPR_GEAR: CprGearItem[] = [
  // Armas
  { id: "w-light-pistol", nome: "Pistola Leve", categoria: "weapon", preco: 50, descricao: "Dano 1d6 · pente 12 · arma de fogo leve.", peso: 1, slots: 1 },
  { id: "w-medium-pistol", nome: "Pistola Média", categoria: "weapon", preco: 100, descricao: "Dano 2d6 · pente 12 · arma de fogo leve.", peso: 1, slots: 1 },
  { id: "w-heavy-pistol", nome: "Pistola Pesada", categoria: "weapon", preco: 100, descricao: "Dano 3d6 · pente 8 · arma de fogo leve.", peso: 1, slots: 1 },
  { id: "w-very-heavy-pistol", nome: "Pistola Muito Pesada", categoria: "weapon", preco: 100, descricao: "Dano 4d6 · pente 8 · arma de fogo leve.", peso: 1, slots: 1 },
  { id: "w-shotgun", nome: "Espingarda (Shotgun)", categoria: "weapon", preco: 500, descricao: "Dano 5d6 · pente 4 · arma de fogo longa.", peso: 2, slots: 1 },
  { id: "w-assault-rifle", nome: "Rifle de Assalto", categoria: "weapon", preco: 500, descricao: "Dano 5d6 · pente 25 · arma de fogo longa.", peso: 3, slots: 2 },
  { id: "w-light-melee", nome: "Arma Corpo a Corpo Leve", categoria: "weapon", preco: 50, descricao: "Dano 1d6 · ocultável.", peso: 0.5, slots: 1 },
  { id: "w-medium-melee", nome: "Arma Corpo a Corpo Média", categoria: "weapon", preco: 50, descricao: "Dano 2d6.", peso: 1, slots: 1 },
  { id: "w-heavy-melee", nome: "Arma Corpo a Corpo Pesada", categoria: "weapon", preco: 100, descricao: "Dano 3d6.", peso: 2, slots: 1 },
  { id: "w-very-heavy-melee", nome: "Arma Corpo a Corpo Muito Pesada", categoria: "weapon", preco: 100, descricao: "Dano 4d6.", peso: 3, slots: 2 },
  { id: "w-ammo-pistol", nome: "Munição Básica de Pistola (×50)", categoria: "weapon", preco: 50, descricao: "50 cartuchos de munição básica para armas de fogo leves.", peso: 0.5, slots: 1, municao: 50 },
  { id: "w-ammo-rifle", nome: "Munição Básica de Rifle (×100)", categoria: "weapon", preco: 100, descricao: "100 cartuchos de munição básica para armas longas.", peso: 1, slots: 1, municao: 100 },
  // Armaduras
  ...armorPair("a-leathers", "Leathers", 20, 4, 0),
  ...armorPair("a-kevlar", "Kevlar", 50, 7, 0),
  ...armorPair("a-light-armorjack", "Light Armorjack", 100, 11, 0),
  ...armorPair("a-medium-armorjack", "Medium Armorjack", 100, 12, 2),
  ...armorPair("a-heavy-armorjack", "Heavy Armorjack", 500, 13, 2),
  ...armorPair("a-flak", "Flak", 500, 15, 4),
  ...armorPair("a-metalgear", "Metalgear", 5000, 18, 4),
  { id: "a-bodyweight-suit", nome: "Bodyweight Suit", categoria: "armor", preco: 1000, sp: 11, local: "corpo", penalidade: 0, descricao: "SP 11 · traje corporativo leve, sem penalidade.", peso: 1, slots: 1 },
  { id: "a-bulletproof-shield", nome: "Bulletproof Shield", categoria: "armor", preco: 100, sp: 10, local: "escudo", penalidade: 0, descricao: "Escudo 10 HP · ocupa um braço.", peso: 2, slots: 2 },
  // Equipamentos
  { id: "g-agent", nome: "Agent", categoria: "gear", preco: 100, descricao: "Assistente digital pessoal com comunicação e dados.", peso: 0.2, slots: 1 },
  { id: "g-disposable-phone", nome: "Celular Descartável", categoria: "gear", preco: 20, descricao: "Telefone pré-pago de uso único.", peso: 0.1, slots: 1 },
  { id: "g-medtech-bag", nome: "Medtech Bag", categoria: "gear", preco: 100, descricao: "Bolsa de primeiros socorros e instrumentos médicos.", peso: 1, slots: 1 },
  { id: "g-techbag", nome: "Techbag", categoria: "gear", preco: 100, descricao: "Ferramentas e peças para reparos e fabricação.", peso: 2, slots: 1 },
  { id: "g-flashlight", nome: "Lanterna", categoria: "gear", preco: 20, descricao: "Lanterna tática de mão.", peso: 0.3, slots: 1 },
  { id: "g-duct-tape", nome: "Fita Adesiva", categoria: "gear", preco: 20, descricao: "Rolo de fita reforçada; resolve quase tudo.", peso: 0.2, slots: 1 },
  { id: "g-handcuffs", nome: "Algemas", categoria: "gear", preco: 50, descricao: "Algemas metálicas de contenção.", peso: 0.5, slots: 1 },
  { id: "g-radio", nome: "Radio Communicator", categoria: "gear", preco: 100, descricao: "Comunicador tático de rádio.", peso: 0.4, slots: 1 },
  { id: "g-bug-detector", nome: "Bug Detector", categoria: "gear", preco: 500, descricao: "Detecta escutas e dispositivos de rastreamento.", peso: 0.3, slots: 1 },
  { id: "g-computer", nome: "Computer", categoria: "gear", preco: 500, descricao: "Terminal de computador portátil.", peso: 1.5, slots: 1 },
  { id: "g-cyberdeck", nome: "Cyberdeck (7 Slots)", categoria: "gear", preco: 500, descricao: "Deck de netrunning com 7 slots para programas/hardware.", peso: 2, slots: 2 },
  { id: "g-virtuality-goggles", nome: "Virtuality Goggles", categoria: "gear", preco: 100, descricao: "Óculos de imersão para virtualidade.", peso: 0.3, slots: 1 },
  // Moda
  { id: "f-generic-chic-top", nome: "Generic Chic — Top", categoria: "fashion", preco: 20, descricao: "Roupa urbana prática.", peso: 0.2, slots: 1 },
  { id: "f-generic-chic-bottom", nome: "Generic Chic — Bottom", categoria: "fashion", preco: 20, descricao: "Roupa urbana prática.", peso: 0.2, slots: 1 },
  { id: "f-generic-chic-jacket", nome: "Generic Chic — Jacket", categoria: "fashion", preco: 50, descricao: "Jaqueta urbana prática.", peso: 0.5, slots: 1 },
  { id: "f-leisurewear-top", nome: "Leisurewear — Top", categoria: "fashion", preco: 50, descricao: "Peça esportiva e confortável.", peso: 0.2, slots: 1 },
  { id: "f-leisurewear-footwear", nome: "Leisurewear — Footwear", categoria: "fashion", preco: 50, descricao: "Calçado esportivo.", peso: 0.4, slots: 1 },
  { id: "f-mirrorshades", nome: "Mirrorshades", categoria: "fashion", preco: 50, descricao: "Óculos escuros espelhados icônicos.", peso: 0.1, slots: 1 },
  { id: "f-urbanflash-jacket", nome: "Urban Flash — Jacket", categoria: "fashion", preco: 100, descricao: "Jaqueta com luzes e circuitos de neon.", peso: 0.5, slots: 1 },
  { id: "f-businesswear-suit", nome: "Businesswear — Suit", categoria: "fashion", preco: 500, descricao: "Conjunto executivo corporativo.", peso: 0.8, slots: 1 },
  // Cibernética — Fashionware
  cw("biomonitor", "Biomonitor", "Fashionware", 100, 0, "Monitora sinais vitais e envia dados ao Agent.", { fashionware: true }),
  cw("chemskin", "Chemskin", "Fashionware", 100, 0, "Pigmentos dérmicos permanentes.", { fashionware: true }),
  cw("emp-threading", "EMP Threading", "Fashionware", 10, 0, "Linhas prateadas estéticas na pele.", { fashionware: true }),
  cw("light-tattoo", "Light Tattoo", "Fashionware", 100, 0, "Tatuagens luminosas subdérmicas.", { fashionware: true }),
  cw("shift-tacts", "Shift Tacts", "Fashionware", 100, 0, "Lentes coloridas que mudam de cor.", { fashionware: true }),
  cw("skinwatch", "Skinwatch", "Fashionware", 100, 0, "Relógio subdérmico com LED.", { fashionware: true }),
  cw("techhair", "Tech Hair", "Fashionware", 100, 0, "Cabelo artificial emissor de luz.", { fashionware: true }),
  // Neuralware
  cw("neural-link", "Neural Link", "Neuralware", 500, 7, "Base para Neuralware e Subdermal Grips; 5 Option Slots."),
  cw("braindance-recorder", "Braindance Recorder", "Neuralware", 500, 7, "Grava experiências sensoriais para reprodução."),
  cw("chipware-socket", "Chipware Socket", "Neuralware", 500, 7, "Soquete para Chips de perícia e memória."),
  cw("interface-plugs", "Interface Plugs", "Neuralware", 500, 7, "Plugs neurais para conectar a veículos e cyberdecks."),
  cw("kerenzikov", "Kerenzikov", "Neuralware", 500, 14, "Speedware sempre ativo: +2 Initiative."),
  cw("sandevistan", "Sandevistan", "Neuralware", 500, 7, "Speedware ativável: +3 Initiative por 1 minuto."),
  cw("pain-editor", "Pain Editor", "Neuralware", 1000, 14, "Ignora penalidades de Seriously Wounded."),
  cw("skill-chip", "Skill Chip", "Neuralware", 500, 7, "Chip de perícia: +3 em uma perícia (custa 1.000eb se x2)."),
  cw("tactile-boost", "Tactile Boost", "Neuralware", 100, 7, "Detecta movimento pelo toque em 20m."),
  // Cyberoptics
  cw("cybereye", "Cybereye", "Cyberoptics", 100, 7, "Olho cibernético com 3 Option Slots."),
  cw("anti-dazzle", "Anti-Dazzle", "Cyberoptics", 100, 2, "Imunidade a ofuscamento por luz forte."),
  cw("chyron", "Chyron", "Cyberoptics", 100, 2, "Subtítulos e mensagens no campo de visão."),
  cw("color-shift", "Color Shift", "Cyberoptics", 100, 2, "Muda a cor do olho à vontade."),
  cw("image-enhance", "Image Enhance", "Cyberoptics", 500, 3, "+2 em Perception, Lip Reading e Conceal/Reveal Object com visão."),
  cw("low-light", "Low Light/Infrared/UV", "Cyberoptics", 500, 3, "Visão aprimorada no escuro."),
  cw("microoptics", "MicroOptics", "Cyberoptics", 100, 2, "Ampliação microscópica de até 400x."),
  cw("microvideo", "MicroVideo", "Cyberoptics", 500, 2, "Câmera integrada que grava áudio e vídeo."),
  cw("teleoptics", "TeleOptics", "Cyberoptics", 500, 3, "+1 em tiros com mira além de 51m."),
  cw("virtuality", "Virtuality", "Cyberoptics", 100, 2, "Projeta imagens de cyberspace sobre a visão."),
  // Cyberaudio
  cw("cyberaudio-suite", "Cyberaudio Suite", "Cyberaudio", 500, 7, "Base para Cyberaudio; 3 Option Slots."),
  cw("amplified-hearing", "Amplified Hearing", "Cyberaudio", 100, 3, "+2 em Perception para testes com audição."),
  cw("audio-recorder", "Audio Recorder", "Cyberaudio", 100, 2, "Grava áudio em Chip de memória."),
  cw("bug-detector-audio", "Bug Detector (Áudio)", "Cyberaudio", 100, 2, "Bipa perto de escutas num raio de 2m."),
  cw("internal-agent", "Internal Agent", "Cyberaudio", 100, 3, "Agent controlado por voz, integrado ao ouvido."),
  cw("level-damper", "Level Damper", "Cyberaudio", 100, 2, "Isola sons altos e estrondos."),
  cw("radio-communicator-audio", "Radio Communicator (Áudio)", "Cyberaudio", 100, 2, "Rádio integrado com alcance de 1 milha."),
  cw("scrambler", "Scrambler/Descrambler", "Cyberaudio", 100, 2, "Criptografa comunicações de rádio."),
  cw("voice-stress", "Voice Stress Analyzer", "Cyberaudio", 100, 3, "+2 em Human Perception e Interrogation."),
  // Internal Body
  cw("audiovox", "AudioVox", "Internal", 500, 3, "Sintetizador vocal: +2 Acting e Play Instrument (canto)."),
  cw("contraceptive", "Contraceptive Implant", "Internal", 10, 0, "Implante contraceptivo."),
  cw("enhanced-antibodies", "Enhanced Antibodies", "Internal", 500, 2, "Cura aprimorada durante descanso."),
  cw("grafted-muscle", "Grafted Muscle and Bone Lace", "Internal", 1000, 14, "Aumenta BODY em +2."),
  cw("nasal-filters", "Nasal Filters", "Internal", 100, 2, "Imunidade a gases e fumaças tóxicas."),
  cw("toxin-binders", "Toxin Binders", "Internal", 100, 2, "+2 em Resist Torture/Drugs."),
  cw("gills", "Gills", "Internal", 1000, 7, "Permite respirar debaixo d'água."),
  // External Body
  cw("hidden-holster", "Hidden Holster", "External", 500, 7, "Coldre interno para arma ocultável."),
  cw("skin-weave", "Skin Weave", "External", 500, 7, "Armadura subdérmica SP 7 em corpo e cabeça."),
  cw("subdermal-armor", "Subdermal Armor", "External", 1000, 14, "Armadura subdérmica SP 11 em corpo e cabeça."),
  cw("subdermal-pocket", "Subdermal Pocket", "External", 100, 3, "Bolso subcutâneo para itens pequenos."),
  // Cyberlimbs
  cw("cyberarm", "Cyberarm", "Cyberlimbs", 500, 7, "Braço cibernético com 4 Option Slots."),
  cw("standard-hand", "Standard Hand", "Cyberlimbs", 100, 2, "Mão cibernética padrão."),
  cw("big-knucks", "Big Knucks", "Cyberlimbs", 100, 3, "Soqueira cibernética: arma corpo a corpo média."),
  cw("grapple-hand", "Grapple Hand", "Cyberlimbs", 100, 3, "Mão com arpéu de escalada."),
  cw("rippers", "Rippers", "Cyberlimbs", 500, 3, "Garras retráteis: arma corpo a corpo média."),
  cw("popup-shield", "Popup Shield", "Cyberlimbs", 500, 7, "Escudo balístico retrátil no braço."),
  cw("popup-melee", "Popup Melee Weapon", "Cyberlimbs", 500, 7, "Arma corpo a corpo oculta no braço."),
  cw("popup-ranged", "Popup Ranged Weapon", "Cyberlimbs", 500, 7, "Arma de fogo oculta no braço."),
  // Borgware
  cw("artificial-shoulder-mount", "Artificial Shoulder Mount", "Borgware", 1000, 14, "Suporta 2 Cyberarms adicionais.", { borgware: true }),
  cw("linear-frame-sigma", "Implanted Linear Frame Σ (Sigma)", "Borgware", 1000, 14, "Aumenta BODY para 12.", { borgware: true }),
  cw("linear-frame-beta", "Implanted Linear Frame β (Beta)", "Borgware", 5000, 14, "Aumenta BODY para 14.", { borgware: true }),
  cw("multioptics-mount", "MultiOptic Mount", "Borgware", 1000, 14, "Suporta até 5 Cybereyes adicionais.", { borgware: true }),
  cw("sensor-array", "Sensor Array", "Borgware", 1000, 14, "Adiciona até 5 opções de Cyberaudio.", { borgware: true }),
];

/** Idiomas que combinam com a origem cultural escolhida. */
export function languagesForOrigin(originId: string): string[] {
  return CPR_CULTURAL_ORIGINS.find((o) => o.id === originId)?.idiomas ?? [];
}

/** Calcula estatísticas derivadas do personagem. */
export function computeDerivedStats(input: {
  attributes: Record<string, number>;
  skills: Record<string, number>;
  specializations?: Record<string, string>;
  cyberware?: { hl?: number; borgware?: boolean }[];
  inventory?: { sp?: number; local?: string; penalidade?: number }[];
  humanityLoss?: number;
}) {
  const attrs = input.attributes;
  const body = attrs.body ?? 2;
  const will = attrs.will ?? 2;
  const emp = attrs.emp ?? 2;
  const luck = attrs.luck ?? 2;
  const ref = attrs.ref ?? 2;
  const dex = attrs.dex ?? 2;
  const move = attrs.move ?? 2;

  const hp = 10 + 5 * Math.ceil((body + will) / 2);
  const seriouslyWounded = Math.ceil(hp / 2);
  const deathSave = body;
  const humanityLoss =
    input.humanityLoss ??
    (input.cyberware ?? []).reduce((sum, c) => sum + (c.hl ?? 0), 0);
  const cyberware = input.cyberware ?? [];
  const installedWithHL = cyberware.filter((c) => (c.hl ?? 0) > 0);
  const borgwarePieces = installedWithHL.filter((c) => c.borgware);
  // Regra oficial: cada peça com HL > 0 reduz o máximo em 2;
  // borgware reduz em 4 (em vez de 2, não cumulativo).
  const maxHumanity = Math.max(
    0,
    emp * 10 -
      (installedWithHL.length - borgwarePieces.length) * 2 -
      borgwarePieces.length * 4
  );
  const currentHumanity = emp * 10 - humanityLoss;
  const effectiveEmp = Math.max(0, Math.floor(currentHumanity / 10));

  const armorPenalty = Math.max(
    0,
    ...(input.inventory ?? [])
      .filter((i) => i.sp !== undefined)
      .map((i) => i.penalidade ?? 0)
  );
  const effectiveRef = Math.max(0, ref - armorPenalty);
  const effectiveDex = Math.max(0, dex - armorPenalty);
  const effectiveMove = Math.max(0, move - armorPenalty);

  const bodySp = Math.max(
    0,
    ...(input.inventory ?? [])
      .filter((i) => i.local === "corpo" || i.local === "full")
      .map((i) => i.sp ?? 0)
  );
  const headSp = Math.max(
    0,
    ...(input.inventory ?? [])
      .filter((i) => i.local === "cabeça" || i.local === "full")
      .map((i) => i.sp ?? 0)
  );

  return {
    hp,
    seriouslyWounded,
    deathSave,
    maxHumanity,
    currentHumanity,
    effectiveEmp,
    initiative: effectiveRef,
    movement: effectiveMove * 2,
    effectiveRef,
    effectiveDex,
    effectiveMove,
    armorPenalty,
    bodySp,
    headSp,
    luck,
    humanityLoss,
  };
}

export function roleById(roleId?: string): CprRole | undefined {
  return CPR_ROLES.find((r) => r.id === roleId);
}

export function roleByName(roleName?: string): CprRole | undefined {
  return CPR_ROLES.find(
    (r) =>
      r.nome.toLowerCase() === (roleName ?? "").toLowerCase() ||
      (roleName ?? "").toLowerCase().includes(r.id)
  );
}
