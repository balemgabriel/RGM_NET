import type { Territory } from "@/types/map";
import rawBairros from "./poa-bairros.json";

type RawBairroCollection = {
  features: {
    properties: { nome: string };
    geometry: Territory["geometry"];
  }[];
};

type FactionKey = "arasaka" | "conexao" | "milicia" | "independentes";

const FACTION_RULES: Record<
  FactionKey,
  { nome: string; corHex: string; baseDanger: number; baseControl: number; descricao: string }
> = {
  arasaka: {
    nome: "Arasaka Porto Alegre",
    corHex: "#fcee0a",
    baseDanger: 4,
    baseControl: 82,
    descricao:
      "Zona corporativa monitorada por drones e checkpoints da Arasaka Porto Alegre.",
  },
  conexao: {
    nome: "Conexão Guaíba",
    corHex: "#00f0ff",
    baseDanger: 3,
    baseControl: 62,
    descricao:
      "Território conectado aos nós de rede e rotas de contrabando da Conexão Guaíba.",
  },
  milicia: {
    nome: "Milícia da Orla",
    corHex: "#ff003c",
    baseDanger: 4,
    baseControl: 56,
    descricao: "Área sob pedágio informal e patrulhas armadas da Milícia da Orla.",
  },
  independentes: {
    nome: "Independentes",
    corHex: "#9ca3af",
    baseDanger: 2,
    baseControl: 36,
    descricao:
      "Bairro misto sob influência de fixers, ripperdocs e sobreviventes independentes.",
  },
};

// Bairros de Porto Alegre (limites oficiais — Lei 12.112/2016) divididos entre as facções.
const ARASAKA_BAIRROS = new Set([
  "FLORESTA",
  "SÃO GERALDO",
  "NAVEGANTES",
  "ANCHIETA",
  "HUMAITÁ",
  "FARRAPOS",
  "VILA IPIRANGA",
  "JARDIM FLORESTA",
  "JARDIM LEOPOLDINA",
  "SARANDI",
  "VILA JARDIM",
  "JARDIM SÃO PEDRO",
  "RUBEM BERTA",
  "MÁRIO QUINTANA",
]);

const CORE_ARASAKA = new Set([
  "FLORESTA",
  "SÃO GERALDO",
  "NAVEGANTES",
  "ANCHIETA",
  "HUMAITÁ",
  "FARRAPOS",
]);

const CONEXAO_BAIRROS = new Set([
  "CENTRO HISTÓRICO",
  "CIDADE BAIXA",
  "MENINO DEUS",
  "PRAIA DE BELAS",
  "ARQUIPÉLAGO",
  "BOM FIM",
  "VILA CONCEIÇÃO",
  "SANTA TEREZA",
  "INDEPENDÊNCIA",
]);

const MILICIA_BAIRROS = new Set([
  "RESTINGA",
  "BELÉM NOVO",
  "BELÉM VELHO",
  "ABERTA DOS MORROS",
  "HÍPICA",
  "GUARUJÁ",
  "ESPÍRITO SANTO",
  "CASCATA",
  "LAMI",
  "PONTA GROSSA",
  "SERRARIA",
  "VILA NOVA",
  "CAMPO NOVO",
  "PITINGA",
  "CHAPÉU DO SOL",
  "EXTREMA",
  "LAGEADO",
  "TRISTEZA",
  "IPANEMA",
  "PEDRA REDONDA",
  "VILA ASSUNÇÃO",
  "CRISTAL",
  "CAVALHADA",
  "PARQUE SANTA FÉ",
  "NONOAI",
  "CHÁCARA DAS PEDRAS",
]);

const CORE_MILICIA = new Set([
  "RESTINGA",
  "BELÉM NOVO",
  "ABERTA DOS MORROS",
  "HÍPICA",
  "GUARUJÁ",
  "LAMI",
  "PONTA GROSSA",
]);

const NAME_FIXES: Record<string, string> = {
  "CEL. APARICIO BORGES": "Cel. Aparício Borges",
};

const SMALL_WORDS = new Set(["de", "da", "do", "das", "dos", "e"]);

function titleCase(value: string): string {
  return value
    .toLowerCase()
    .replace(/(^|\s|\.)(\p{L}+)/gu, (_match, prefix: string, word: string) => {
      if (prefix && SMALL_WORDS.has(word)) return prefix + word;
      return prefix + word.charAt(0).toUpperCase() + word.slice(1);
    });
}

function normalizeName(raw: string): string {
  const key = raw.toUpperCase().replace(/\s+/g, " ").trim();
  return NAME_FIXES[key] ?? titleCase(key);
}

function slugify(name: string): string {
  return name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function factionFor(key: string): FactionKey {
  if (CONEXAO_BAIRROS.has(key)) return "conexao";
  if (ARASAKA_BAIRROS.has(key)) return "arasaka";
  if (MILICIA_BAIRROS.has(key)) return "milicia";
  return "independentes";
}

/**
 * Territórios (bairros) de Porto Alegre com contornos oficiais simplificados
 * (~22 m) e facção controladora definida por zona da cidade.
 */
export const POA_BAIRRO_TERRITORIES: Territory[] = (
  rawBairros as unknown as RawBairroCollection
).features.map((feature, index) => {
  const key = feature.properties.nome.toUpperCase().replace(/\s+/g, " ").trim();
  const nome = normalizeName(feature.properties.nome);
  const factionKey = factionFor(key);
  const rule = FACTION_RULES[factionKey];
  const core =
    (factionKey === "arasaka" && CORE_ARASAKA.has(key)) ||
    (factionKey === "milicia" && CORE_MILICIA.has(key));

  const variation = index % 9;
  const nivelPerigo = core
    ? 5
    : factionKey === "independentes"
      ? 2 + (index % 2)
      : rule.baseDanger;
  const controlePercentual = Math.min(
    98,
    (core ? rule.baseControl + 6 : rule.baseControl) + variation
  );

  return {
    id: `bairro-${slugify(nome)}`,
    nome,
    faccao: rule.nome,
    corHex: rule.corHex,
    nivelPerigo,
    controlePercentual,
    descricao: rule.descricao,
    geometry: feature.geometry,
  };
});
