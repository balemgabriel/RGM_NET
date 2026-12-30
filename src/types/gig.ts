export type GigStatus = "disponivel" | "ativa" | "concluida" | "falha";

export interface Gig {
  id: string;
  titulo: string;
  fixer: string;
  pagamentoEddies: number;
  nivelAmeaca: number; // 1..5
  status: GigStatus;
  briefing: string;
  destinoCoordenadas?: [number, number]; // [lng, lat]
}
