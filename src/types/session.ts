export type MissionKind = "mapa" | "para_outros" | "propria";
export type MissionStatus = "disponivel" | "ativa" | "concluida";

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

export interface CanalSession {
  code: string;
  nome: string;
  canalPlayerId: string;
  players: CanalPlayer[];
  missions: CanalMission[];
  createdAt: number;
  updatedAt: number;
}

export interface ActiveSessionRef {
  code: string;
  playerId: string;
}
