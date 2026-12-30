import type { AgentState } from "@/types/state";

export const INITIAL_STATE: AgentState = {
  version: 1,
  eddies: 2450,
  gameTime: "21:47",
  factions: [
    {
      id: "arasaka",
      nome: "Arasaka Porto Alegre",
      sigla: "ARSK",
      corHex: "#fcee0a",
      descricao:
        "Divisão regional de segurança corporativa. Controla o 4º Distrito e os corredores logísticos da BR-116.",
    },
    {
      id: "conexao-guaitba",
      nome: "Conexão Guaíba",
      sigla: "CNX",
      corHex: "#00f0ff",
      descricao:
        "Coletivo de netrunners e contrabandistas que opera nas docas e no Centro Histórico.",
    },
    {
      id: "milicia-orla",
      nome: "Milícia da Orla",
      sigla: "MIL",
      corHex: "#ff003c",
      descricao:
        "Grupo armado que cobra pedágio informal na Zona Sul e protege rotas de transporte corp.",
    },
    {
      id: "independentes",
      nome: "Independentes",
      sigla: "IND",
      corHex: "#9ca3af",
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
  territories: [
    {
      id: "terr-centro",
      nome: "Centro Histórico",
      faccao: "Conexão Guaíba",
      corHex: "#00f0ff",
      nivelPerigo: 2,
      controlePercentual: 68,
      descricao: "Nós de rede abertos, tráfego intenso e presença de patrulhas leves.",
      geometry: {
        type: "Polygon",
        coordinates: [
          [
            [-51.227, -30.029],
            [-51.208, -30.029],
            [-51.208, -30.040],
            [-51.227, -30.040],
            [-51.227, -30.029],
          ],
        ],
      },
    },
    {
      id: "terr-4distrito",
      nome: "4º Distrito — Zona Industrial",
      faccao: "Arasaka Porto Alegre",
      corHex: "#fcee0a",
      nivelPerigo: 5,
      controlePercentual: 91,
      descricao:
        "Corredor corporativo de alta segurança. Acesso monitorado por drones.",
      geometry: {
        type: "Polygon",
        coordinates: [
          [
            [-51.204, -30.032],
            [-51.176, -30.032],
            [-51.176, -30.047],
            [-51.204, -30.047],
            [-51.204, -30.032],
          ],
        ],
      },
    },
    {
      id: "terr-cidade-baixa",
      nome: "Cidade Baixa / Zona Sul",
      faccao: "Milícia da Orla",
      corHex: "#ff003c",
      nivelPerigo: 3,
      controlePercentual: 54,
      descricao: "Bares, mercado informal e postos de controle da milícia.",
      geometry: {
        type: "Polygon",
        coordinates: [
          [
            [-51.222, -30.041],
            [-51.201, -30.041],
            [-51.201, -30.055],
            [-51.222, -30.055],
            [-51.222, -30.041],
          ],
        ],
      },
    },
  ],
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
    attributes: [
      { id: "corpo", label: "Corpo", code: "COR" },
      { id: "destreza", label: "Destreza", code: "DES" },
      { id: "intelecto", label: "Intelecto", code: "INT" },
      { id: "tecnia", label: "Tecnia", code: "TEC" },
      { id: "frio", label: "Frio", code: "FRI" },
    ],
    skills: [
      { id: "combate", label: "Combate Corpo a Corpo", attributeId: "corpo" },
      { id: "esquiva", label: "Esquiva / Reflejos", attributeId: "destreza" },
      { id: "netrunning", label: "Netrunning", attributeId: "intelecto" },
      { id: "manufatura", label: "Manufatura de Hardware", attributeId: "tecnia" },
      { id: "negociacao", label: "Negociação", attributeId: "frio" },
    ],
    cyberwareSlots: ["Neural", "Óptico", "Braços", "Torso", "Pernas"],
  },
  sheets: [
    {
      id: "sheet-01",
      codigoAcesso: "AGENT-01",
      nome: "V. Nogueira",
      vulgo: "Sinal",
      role: "Netrunner / Infiltrador",
      resources: [
        { id: "hp", label: "HP", value: 28, max: 35, color: "red" },
        { id: "humanidade", label: "HUMANIDADE", value: 72, max: 100, color: "cyan" },
        { id: "armadura", label: "ARMADURA", value: 12, max: 20, color: "yellow" },
      ],
      attributes: { corpo: 5, destreza: 7, intelecto: 9, tecnia: 8, frio: 6 },
      skills: { combate: 2, esquiva: 4, netrunning: 6, manufatura: 3, negociacao: 2 },
      cyberware: [
        { id: "cw-1", slot: "Neural", nome: "Interface Kiroshi-Mk.II", descricao: "Acesso rápido a nós locais" },
        { id: "cw-2", slot: "Óptico", nome: "Lentes de Varredura", descricao: "Marca rotas e ameaças" },
      ],
      inventory: [
        { id: "inv-1", nome: "Cyberdeck Portátil", peso: 2.5, slots: 2 },
        { id: "inv-2", nome: "Pistola Leve 9mm", peso: 1.8, slots: 1, municao: 24 },
        { id: "inv-3", nome: "Kit de Primeiros Socorros", peso: 0.7, slots: 1 },
      ],
      rollHistory: [],
    },
  ],
  activeSheetId: "sheet-01",
};
