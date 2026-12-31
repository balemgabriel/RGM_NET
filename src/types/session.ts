export type MissionKind = "mapa" | "para_outros" | "propria";
export type MissionStatus = "disponivel" | "ativa" | "concluida";
export type CanalTrampoStatus = "disponivel" | "ativa" | "concluida" | "falha";
export type CanalRouteType = "policia" | "vigilante" | "caravana";

export type CanalPoiIcon =
  | "fixer"
  | "ripperdoc"
  | "bar"
  | "safehouse"
  | "perigo"
  | "mercado"
  | "oficina"
  | "entrega"
  | "policia"
  | "caravana"
  | "vigilante";

export interface CanalPlayer {
  id: string;
  nome: string;
  isCanal: boolean;
  joinedAt: number;
}

export interface CanalMission {
  id: string;
  titulo: string;
  flavor: string;
  kind: MissionKind;
  coords?: [number, number]; // [lng, lat] — obrigatório para missões de mapa
  destinatarioId?: string;
  status: MissionStatus;
  createdBy: string;
  createdAt: number;
}

export interface CanalPoi {
  id: string;
  nome: string;
  descricao: string;
  icone: CanalPoiIcon;
  coords: [number, number];
  criadoPor: string;
  createdAt: number;
}

export interface CanalTrampo {
  id: string;
  titulo: string;
  briefing: string;
  pagamentoEddies: number;
  nivelAmeaca: number; // 1..5
  status: CanalTrampoStatus;
  poiId?: string;
  coords?: [number, number];
  aceitoPor?: string;
  criadoPor: string;
  createdAt: number;
}

export interface CanalRoute {
  id: string;
  nome: string;
  tipo: CanalRouteType;
  pontos: [number, number][];
  descricao?: string;
  ativa: boolean;
  criadoPor: string;
  createdAt: number;
}

export interface CanalSession {
  code: string;
  nome: string;
  canalPlayerId: string;
  players: CanalPlayer[];
  missions: CanalMission[];
  pois?: CanalPoi[];
  trampos?: CanalTrampo[];
  routes?: CanalRoute[];
  createdAt: number;
  updatedAt: number;
}

export interface ActiveSessionRef {
  code: string;
  playerId: string;
}
