import type { AgentState } from "@/types/state";
import { CPR_ATTRIBUTES, CPR_SKILLS } from "./cyberpunk-red";
import { METRO_BAIRRO_TERRITORIES } from "./bairro-territories";

export const INITIAL_STATE: AgentState = {
  version: 4,
  eddies: 2450,
  gameTime: "21:47",
  factions: [
    {
      id: "arasaka",
      nome: "Arasaka Porto Alegre",
      sigla: "ARSK",
      corHex: "#ffe600",
      descricao:
        "Divisão regional de segurança corporativa. Controla o 4º Distrito e os corredores logísticos da BR-116.",
    },
    {
      id: "conexao-guaitba",
      nome: "Conexão Guaíba",
      sigla: "CNX",
      corHex: "#00a650",
      descricao:
        "Coletivo de netrunners e contrabandistas que opera nas docas e no Centro Histórico.",
    },
    {
      id: "milicia-orla",
      nome: "Milícia da Orla",
      sigla: "MIL",
      corHex: "#eb0037",
      descricao:
        "Grupo armado que cobra pedágio informal na Zona Sul e protege rotas de transporte corp.",
    },
    {
      id: "independentes",
      nome: "Independentes",
      sigla: "IND",
      corHex: "#a3a3a3",
      descricao:
        "Fixers, ripperdocs e sobreviventes sem vínculo corporativo. Sobrevivem de serviços e favores.",
    },
  ],
  lore: [
    {
      id: "lore-poa",
      titulo: "Região Metropolitana de Porto Alegre",
      categoria: "REGIAO",
      texto:
        "Após o colapso da rede federal, a metrópole foi particionada entre corporações e milícias locais. O Guaíba é a fronteira natural entre os distritos industriais e a orla residencial.",
    },
    {
      id: "lore-netnav",
      titulo: "NETNAV // Protocolo de Rotas",
      categoria: "RUA",
      texto:
        "O Agent OS calcula rotas reais sobre a malha viária de POA. Evite cruzar zonas com nível de ameaça 4 ou superior sem escolta ou cobertura de netrunning.",
    },
    {
      id: "lore-eddies",
      titulo: "Eddies (€$)",
      categoria: "EVENTO",
      texto:
        "Moeda local aceita por fixers e ripperdocs. Transferências corporativas exigem autenticação de agente e deixam rastro no NETNAV.",
    },
  ],
  territories: METRO_BAIRRO_TERRITORIES,
  gigs: [
    {
      id: "gig-01",
      titulo: "Carga Fantasma nas Docas",
      fixer: "Voz de Ferro",
      pagamentoEddies: 1800,
      nivelAmeaca: 3,
      status: "disponivel",
      briefing:
        "Interceptar um contêiner com destino ao 4º Distrito antes que a segurança Arasaka registre a saída. Não deixar rastro no NETNAV.",
      destinoCoordenadas: [-51.2314, -30.0268],
    },
    {
      id: "gig-02",
      titulo: "Implante Sem Registro",
      fixer: "Dr. K.",
      pagamentoEddies: 950,
      nivelAmeaca: 2,
      status: "ativa",
      briefing:
        "Escoltar um cliente até a clínica dos Moinhos sem acionar sensores de identificação corporativos.",
      destinoCoordenadas: [-51.2056, -30.0284],
    },
    {
      id: "gig-03",
      titulo: "Pedágio da Restinga",
      fixer: "Seu Bento",
      pagamentoEddies: 1350,
      nivelAmeaca: 4,
      status: "disponivel",
      briefing:
        "Negociar passagem segura para um comboio pela Zona Sul. Milícia da Orla exige pagamento em Eddies ou serviço.",
      destinoCoordenadas: [-51.1536, -30.0893],
    },
  ],
  systemSchema: {
    attributes: CPR_ATTRIBUTES,
    skills: CPR_SKILLS,
    cyberwareSlots: [
      "Fashionware",
      "Neuralware",
      "Cyberoptics",
      "Cyberaudio",
      "Internal",
      "External",
      "Cyberlimbs",
      "Borgware",
    ],
  },
  sheets: [],
  activeSheetId: "",
};
