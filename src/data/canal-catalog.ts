import type { CanalPoiIcon, CanalRouteType } from "@/types/session";

export interface CanalPoiIconMeta {
  id: CanalPoiIcon;
  nome: string;
  simbolo: string;
  cor: string;
}

export const CANAL_POI_ICONS: CanalPoiIconMeta[] = [
  { id: "fixer", nome: "Fixer", simbolo: "◈", cor: "#fcee0a" },
  { id: "ripperdoc", nome: "Ripperdoc", simbolo: "✚", cor: "#00f0ff" },
  { id: "bar", nome: "Bar", simbolo: "▣", cor: "#ff003c" },
  { id: "safehouse", nome: "Safehouse", simbolo: "⌂", cor: "#4ade80" },
  { id: "perigo", nome: "Zona de Perigo", simbolo: "☠", cor: "#ff003c" },
  { id: "mercado", nome: "Mercado", simbolo: "◉", cor: "#fcee0a" },
  { id: "oficina", nome: "Oficina", simbolo: "⚙", cor: "#00f0ff" },
  { id: "entrega", nome: "Ponto de Entrega", simbolo: "▤", cor: "#ff003c" },
  { id: "policia", nome: "Polícia / Delegacia", simbolo: "✪", cor: "#3b82f6" },
  { id: "caravana", nome: "Caravana / Acampamento", simbolo: "➤", cor: "#4ade80" },
  { id: "vigilante", nome: "Vigilante", simbolo: "⚔", cor: "#fcee0a" },
];

export function poiIconMeta(icone?: string): CanalPoiIconMeta {
  return CANAL_POI_ICONS.find((i) => i.id === icone) ?? CANAL_POI_ICONS[0];
}

export interface CanalRouteTypeMeta {
  id: CanalRouteType;
  nome: string;
  cor: string;
  simbolo: string;
  descricao: string;
}

export const CANAL_ROUTE_TYPES: CanalRouteTypeMeta[] = [
  { id: "policia", nome: "Polícia", cor: "#3b82f6", simbolo: "✪", descricao: "Patrulha policial" },
  { id: "vigilante", nome: "Vigilantes", cor: "#fcee0a", simbolo: "⚔", descricao: "Grupo vigilante" },
  { id: "caravana", nome: "Caravana", cor: "#4ade80", simbolo: "➤", descricao: "Comboio / caravana" },
];

export function routeTypeMeta(tipo?: string): CanalRouteTypeMeta {
  return CANAL_ROUTE_TYPES.find((r) => r.id === tipo) ?? CANAL_ROUTE_TYPES[0];
}
