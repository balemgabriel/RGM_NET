export interface TerritoryGeometry {
  type: "Polygon";
  coordinates: number[][][];
}

export interface Territory {
  id: string;
  nome: string;
  faccao: string;
  corHex: string;
  nivelPerigo: number; // 1..5
  controlePercentual: number;
  descricao: string;
  geometry: TerritoryGeometry;
}

export type TravelMode = "A pé" | "Carro/Moto" | "Transporte Corp";

export interface RouteInfo {
  distanceKm: number;
  durationMin: number;
  mode: TravelMode;
  geometry: [number, number][];
  crossedHighRisk: string[];
}
