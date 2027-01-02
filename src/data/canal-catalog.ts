import type { CanalPoiIcon, CanalRouteType } from "@/types/session";

export interface CanalPoiIconMeta {
  id: CanalPoiIcon;
  nome: string;
  simbolo: string;
  cor: string;
}

export const CANAL_POI_ICONS: CanalPoiIconMeta[] = [
  { id: "fixer", nome: "Fixer", simbolo: "◈", cor: "#ffe600" },
  { id: "ripperdoc", nome: "Ripperdoc", simbolo: "✚", cor: "#00a650" },
  { id: "bar", nome: "Bar", simbolo: "▣", cor: "#eb0037" },
  { id: "safehouse", nome: "Safehouse", simbolo: "⌂", cor: "#00a650" },
  { id: "perigo", nome: "Zona de Perigo", simbolo: "☠", cor: "#eb0037" },
  { id: "mercado", nome: "Mercado", simbolo: "◉", cor: "#ffe600" },
  { id: "oficina", nome: "Oficina", simbolo: "⚙", cor: "#00a650" },
  { id: "entrega", nome: "Ponto de Entrega", simbolo: "▤", cor: "#eb0037" },
  { id: "policia", nome: "Polícia / Delegacia", simbolo: "✪", cor: "#2f6bff" },
  { id: "caravana", nome: "Caravana / Acampamento", simbolo: "➤", cor: "#00a650" },
  { id: "vigilante", nome: "Vigilante", simbolo: "⚔", cor: "#ffe600" },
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
  { id: "policia", nome: "Polícia", cor: "#2f6bff", simbolo: "✪", descricao: "Patrulha policial" },
  { id: "vigilante", nome: "Vigilantes", cor: "#ffe600", simbolo: "⚔", descricao: "Grupo vigilante" },
  { id: "caravana", nome: "Caravana", cor: "#00a650", simbolo: "➤", descricao: "Comboio / caravana" },
];

export function routeTypeMeta(tipo?: string): CanalRouteTypeMeta {
  return CANAL_ROUTE_TYPES.find((r) => r.id === tipo) ?? CANAL_ROUTE_TYPES[0];
}
