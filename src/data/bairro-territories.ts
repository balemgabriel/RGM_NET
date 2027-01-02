import type { Territory } from "@/types/map";
import rawBairros from "./bairros-metro.json";

type RawBairroCollection = {
  features: {
    properties: { cidade: string; nome: string };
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
    corHex: "#ffe600",
    baseDanger: 4,
    baseControl: 82,
    descricao:
      "Zona corporativa monitorada por drones e checkpoints da Arasaka Porto Alegre.",
  },
  conexao: {
    nome: "Conexão Guaíba",
    corHex: "#00a650",
    baseDanger: 3,
    baseControl: 62,
    descricao:
      "Território conectado aos nós de rede e rotas de contrabando da Conexão Guaíba.",
  },
  milicia: {
    nome: "Milícia da Orla",
    corHex: "#eb0037",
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

const CITY_SLUGS: Record<string, string> = {
  "Porto Alegre": "poa",
  Canoas: "canoas",
  Viamão: "viamao",
  Alvorada: "alvorada",
  Guaíba: "guaiba",
};

// Chaves no formato "Cidade|NOME DO BAIRRO".
// Porto Alegre: 94 bairros oficiais (Lei 12.112/2016 / SMAMUS).
// Canoas, Viamão, Alvorada e Guaíba: bairros oficiais via OSM (admin_level=10) + Zona Rural complementar.
const ARASAKA_BAIRROS = new Set([
  "Porto Alegre|FLORESTA",
  "Porto Alegre|SÃO GERALDO",
  "Porto Alegre|NAVEGANTES",
  "Porto Alegre|ANCHIETA",
  "Porto Alegre|HUMAITÁ",
  "Porto Alegre|FARRAPOS",
  "Porto Alegre|VILA IPIRANGA",
  "Porto Alegre|JARDIM FLORESTA",
  "Porto Alegre|JARDIM LEOPOLDINA",
  "Porto Alegre|SARANDI",
  "Porto Alegre|VILA JARDIM",
  "Porto Alegre|JARDIM SÃO PEDRO",
  "Porto Alegre|RUBEM BERTA",
  "Porto Alegre|MÁRIO QUINTANA",
  "Canoas|INDUSTRIAL",
  "Canoas|BRIGADEIRA",
  "Canoas|SÃO LUÍS",
  "Canoas|SÃO JOSÉ",
  "Canoas|IGARA",
  "Canoas|GUAJUVIRAS",
  "Canoas|MARECHAL RONDON",
  "Canoas|OLARIA",
  "Canoas|ESTÂNCIA VELHA",
  "Canoas|MATO GRANDE",
  "Alvorada|INDUSTRIAL",
  "Alvorada|COCÃO",
  "Guaíba|ERMO",
  "Guaíba|PASSO FUNDO",
  "Guaíba|JARDIM DOS LAGOS",
  "Viamão|VIAMÓPOLIS",
  "Viamão|SANTA ISABEL",
  "Viamão|ESTÂNCIA GRANDE",
]);

const CORE_ARASAKA = new Set([
  "Porto Alegre|FLORESTA",
  "Porto Alegre|SÃO GERALDO",
  "Porto Alegre|NAVEGANTES",
  "Porto Alegre|ANCHIETA",
  "Porto Alegre|HUMAITÁ",
  "Porto Alegre|FARRAPOS",
  "Canoas|INDUSTRIAL",
]);

const CONEXAO_BAIRROS = new Set([
  "Porto Alegre|CENTRO HISTÓRICO",
  "Porto Alegre|CIDADE BAIXA",
  "Porto Alegre|MENINO DEUS",
  "Porto Alegre|PRAIA DE BELAS",
  "Porto Alegre|ARQUIPÉLAGO",
  "Porto Alegre|BOM FIM",
  "Porto Alegre|VILA CONCEIÇÃO",
  "Porto Alegre|SANTA TEREZA",
  "Porto Alegre|INDEPENDÊNCIA",
  "Canoas|ILHA DAS GARÇAS",
  "Canoas|CENTRO",
  "Canoas|RIO BRANCO",
  "Alvorada|CENTRO",
  "Guaíba|CENTRO",
  "Guaíba|PEDRAS BRANCAS",
  "Guaíba|COLUMBIA CITY",
  "Guaíba|CHAVES BARCELLOS",
  "Viamão|CENTRO",
  "Viamão|TARUMÃ",
  "Viamão|PASSO DO VIGÁRIO",
  "Viamão|MARTINICA",
]);

const MILICIA_BAIRROS = new Set([
  "Porto Alegre|RESTINGA",
  "Porto Alegre|BELÉM NOVO",
  "Porto Alegre|BELÉM VELHO",
  "Porto Alegre|ABERTA DOS MORROS",
  "Porto Alegre|HÍPICA",
  "Porto Alegre|GUARUJÁ",
  "Porto Alegre|ESPÍRITO SANTO",
  "Porto Alegre|CASCATA",
  "Porto Alegre|LAMI",
  "Porto Alegre|PONTA GROSSA",
  "Porto Alegre|SERRARIA",
  "Porto Alegre|VILA NOVA",
  "Porto Alegre|CAMPO NOVO",
  "Porto Alegre|PITINGA",
  "Porto Alegre|CHAPÉU DO SOL",
  "Porto Alegre|EXTREMA",
  "Porto Alegre|LAGEADO",
  "Porto Alegre|TRISTEZA",
  "Porto Alegre|IPANEMA",
  "Porto Alegre|PEDRA REDONDA",
  "Porto Alegre|VILA ASSUNÇÃO",
  "Porto Alegre|CRISTAL",
  "Porto Alegre|CAVALHADA",
  "Porto Alegre|PARQUE SANTA FÉ",
  "Porto Alegre|NONOAI",
  "Porto Alegre|CHÁCARA DAS PEDRAS",
  "Canoas|MATHIAS VELHO",
  "Canoas|NOSSA SENHORA DAS GRAÇAS",
  "Alvorada|ALGARVE",
  "Alvorada|INTERSUL",
  "Alvorada|PIRATINI",
  "Alvorada|UMBU",
  "Guaíba|ALEGRIA",
  "Guaíba|ALTOS DA ALEGRIA",
  "Guaíba|SANTA RITA",
  "Guaíba|CORONEL NASSUCA",
  "Viamão|ITAPUÃ",
  "Viamão|ÁGUAS CLARAS",
  "Viamão|SANTO ONOFRE",
  "Viamão|QUERÊNCIA",
  "Viamão|COCÃO",
  "Viamão|PARQUE SAINT HILAIRE",
  "Viamão|ZONA RURAL",
]);

const CORE_MILICIA = new Set([
  "Porto Alegre|RESTINGA",
  "Porto Alegre|BELÉM NOVO",
  "Porto Alegre|ABERTA DOS MORROS",
  "Porto Alegre|HÍPICA",
  "Porto Alegre|GUARUJÁ",
  "Porto Alegre|LAMI",
  "Porto Alegre|PONTA GROSSA",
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
 * Territórios de bairro de toda a Região Metropolitana (POA + Canoas, Viamão,
 * Alvorada e Guaíba), com contornos simplificados (~22 m) e facção controladora.
 */
export const METRO_BAIRRO_TERRITORIES: Territory[] = (
  rawBairros as unknown as RawBairroCollection
).features.map((feature, index) => {
  const cidade = feature.properties.cidade;
  const nome = normalizeName(feature.properties.nome);
  const key = `${cidade}|${feature.properties.nome.toUpperCase().replace(/\s+/g, " ").trim()}`;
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
  const citySlug = CITY_SLUGS[cidade] ?? slugify(cidade);

  return {
    id: `bairro-${citySlug}-${slugify(nome)}`,
    nome,
    cidade,
    faccao: rule.nome,
    corHex: rule.corHex,
    nivelPerigo,
    controlePercentual,
    descricao: rule.descricao,
    geometry: feature.geometry,
  };
});
