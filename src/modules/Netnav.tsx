"use client";

import * as maplibregl from "maplibre-gl";
import type { StyleSpecification } from "maplibre-gl";
import { Protocol as PMTilesProtocol } from "pmtiles";
import {
  Building2,
  Check,
  ChevronDown,
  Crosshair,
  Flag,
  Layers,
  MapPin,
  Maximize2,
  Minimize2,
  Navigation,
  Network,
  Search,
  ShieldAlert,
  Trash2,
  Users,
  X,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { HudPanel } from "@/components/HudPanel";
import { useAgent } from "@/context/AgentContext";
import { useCanal } from "@/context/CanalContext";
import {
  METRO_BOUNDS,
  METRO_CITIES,
  METRO_OUTSIDE_MASK,
  isInMetroRange,
  metroCityAt,
} from "@/data/metro-range";
import { poiIconMeta, routeTypeMeta } from "@/data/canal-catalog";
import { haversineKm, routeCrossesTerritories } from "@/lib/geo";
import type { RouteInfo, TravelMode } from "@/types/map";
import type { CanalMission, CanalPoi, CanalRoute, CanalTrampo } from "@/types/session";

const CENTER: [number, number] = [-51.2177, -30.0346];
/** Abaixo deste zoom, o mapa mostra apenas os contornos das cidades. */
const BAIRRO_MIN_ZOOM = 11.5;
const EMPTY_FC = { type: "FeatureCollection" as const, features: [] };
const OPENFREEMAP_ATTRIBUTION =
  '<a href="https://openfreemap.org" target="_blank">OpenFreeMap</a> <a href="https://www.openmaptiles.org/" target="_blank">&copy; OpenMapTiles</a> Data from <a href="https://www.openstreetmap.org/copyright" target="_blank">OpenStreetMap</a>';

/**
 * Estilo vetorial próprio (MapLibre Style Spec) desenhado do zero em tons de
 * vermelho: fundo, água, parques, construções, malha viária hierárquica,
 * rotas, rótulos de bairro e máscara de range das 5 cidades.
 */
const RED_MAP_STYLE: StyleSpecification = {
  version: 8,
  glyphs: "https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf",
  sources: {
    openmaptiles: {
      type: "vector",
      url: "https://tiles.openfreemap.org/planet",
      attribution: OPENFREEMAP_ATTRIBUTION,
    },
    // Pegadas de edificações para toda a região metropolitana (Overture Maps,
    // inclui footprints ML onde o OSM é incompleto, ex.: bairros de Viamão).
    buildings: {
      type: "vector",
      url: "pmtiles:///metro-buildings.pmtiles",
      attribution:
        'Buildings &copy; <a href="https://overturemaps.org" target="_blank">Overture Maps Foundation</a>',
    },
    "metro-outside": {
      type: "geojson",
      data: METRO_OUTSIDE_MASK,
    },
    "metro-cities": {
      type: "geojson",
      data: {
        type: "FeatureCollection",
        features: METRO_CITIES.map((city) => ({
          type: "Feature",
          properties: { nome: city.nome },
          geometry: city.geometry,
        })),
      },
    },
    territories: { type: "geojson", data: EMPTY_FC },
    route: { type: "geojson", data: EMPTY_FC },
    draft: { type: "geojson", data: EMPTY_FC },
    "canal-routes": { type: "geojson", data: EMPTY_FC },
    "canal-route-draft": { type: "geojson", data: EMPTY_FC },
  },
  layers: [
    {
      id: "background",
      type: "background",
      paint: { "background-color": "#07080d" },
    },
    {
      id: "landcover",
      type: "fill",
      source: "openmaptiles",
      "source-layer": "landcover",
      paint: { "fill-color": "#0b0e16", "fill-opacity": 0.55 },
    },
    {
      id: "park",
      type: "fill",
      source: "openmaptiles",
      "source-layer": "park",
      paint: { "fill-color": "#0b1316", "fill-opacity": 0.5 },
    },
    {
      id: "water",
      type: "fill",
      source: "openmaptiles",
      "source-layer": "water",
      paint: { "fill-color": "#0a1520" },
    },
    {
      id: "waterway",
      type: "line",
      source: "openmaptiles",
      "source-layer": "waterway",
      paint: {
        "line-color": "#162b3a",
        "line-width": ["interpolate", ["linear"], ["zoom"], 10, 0.4, 16, 1.6],
      },
    },
    {
      id: "building",
      type: "fill",
      source: "buildings",
      "source-layer": "building",
      minzoom: 13,
      paint: {
        "fill-color": "#1b0a13",
        "fill-opacity": 0.9,
        "fill-outline-color": "rgba(255, 80, 105, 0.6)",
      },
    },
    // Casing (bordas escuras) das vias principais, por baixo do traçado vermelho
    {
      id: "road-motorway-casing",
      type: "line",
      source: "openmaptiles",
      "source-layer": "transportation",
      minzoom: 8,
      filter: ["==", "class", "motorway"],
      layout: { "line-cap": "round", "line-join": "round" },
      paint: {
        "line-color": "#2d0712",
        "line-width": ["interpolate", ["exponential", 1.5], ["zoom"], 9, 1.2, 13, 4.2, 17, 11],
      },
    },
    {
      id: "road-primary-casing",
      type: "line",
      source: "openmaptiles",
      "source-layer": "transportation",
      minzoom: 9,
      filter: ["in", "class", "trunk", "primary"],
      layout: { "line-cap": "round", "line-join": "round" },
      paint: {
        "line-color": "#22060f",
        "line-width": ["interpolate", ["exponential", 1.5], ["zoom"], 10, 0.9, 14, 2.8, 17, 7.5],
      },
    },
    // Malha viária em tons de vermelho, da menor para a maior hierarquia
    {
      id: "road-service",
      type: "line",
      source: "openmaptiles",
      "source-layer": "transportation",
      minzoom: 13,
      filter: ["in", "class", "service", "track", "path"],
      layout: { "line-cap": "round", "line-join": "round" },
      paint: {
        "line-color": "#3f101d",
        "line-width": ["interpolate", ["exponential", 1.5], ["zoom"], 13, 0.4, 16, 1.1, 19, 2.4],
      },
    },
    {
      id: "road-minor",
      type: "line",
      source: "openmaptiles",
      "source-layer": "transportation",
      minzoom: 11,
      filter: ["==", "class", "minor"],
      layout: { "line-cap": "round", "line-join": "round" },
      paint: {
        "line-color": "#7a1a31",
        "line-width": ["interpolate", ["exponential", 1.5], ["zoom"], 11, 0.4, 14, 1.2, 17, 2.8, 20, 5],
      },
    },
    {
      id: "road-tertiary",
      type: "line",
      source: "openmaptiles",
      "source-layer": "transportation",
      minzoom: 10,
      filter: ["==", "class", "tertiary"],
      layout: { "line-cap": "round", "line-join": "round" },
      paint: {
        "line-color": "#9c1e3c",
        "line-width": ["interpolate", ["exponential", 1.5], ["zoom"], 10, 0.5, 14, 1.6, 17, 3.6, 20, 6.2],
      },
    },
    {
      id: "road-secondary",
      type: "line",
      source: "openmaptiles",
      "source-layer": "transportation",
      minzoom: 9,
      filter: ["==", "class", "secondary"],
      layout: { "line-cap": "round", "line-join": "round" },
      paint: {
        "line-color": "#bd2145",
        "line-width": ["interpolate", ["exponential", 1.5], ["zoom"], 9, 0.6, 13, 1.8, 17, 4.4, 20, 7.5],
      },
    },
    {
      id: "road-primary",
      type: "line",
      source: "openmaptiles",
      "source-layer": "transportation",
      minzoom: 7,
      filter: ["in", "class", "trunk", "primary"],
      layout: { "line-cap": "round", "line-join": "round" },
      paint: {
        "line-color": "#e3244f",
        "line-width": ["interpolate", ["exponential", 1.5], ["zoom"], 8, 0.7, 12, 2.1, 16, 5, 19, 8.5],
      },
    },
    {
      id: "road-motorway",
      type: "line",
      source: "openmaptiles",
      "source-layer": "transportation",
      minzoom: 6,
      filter: ["==", "class", "motorway"],
      layout: { "line-cap": "round", "line-join": "round" },
      paint: {
        "line-color": "#ff003c",
        "line-width": ["interpolate", ["exponential", 1.5], ["zoom"], 7, 0.9, 11, 2.5, 15, 6.2, 19, 10.5],
      },
    },
    // Rótulos de bairro/região (sem POIs nem ícones do provedor)
    {
      id: "suburb-labels",
      type: "symbol",
      source: "openmaptiles",
      "source-layer": "place",
      minzoom: BAIRRO_MIN_ZOOM,
      filter: ["in", "class", "suburb", "quarter", "neighbourhood"],
      layout: {
        "text-field": ["get", "name"],
        "text-font": ["Noto Sans Regular"],
        "text-size": ["interpolate", ["linear"], ["zoom"], 11, 10, 15, 13],
        "text-transform": "uppercase",
        "text-letter-spacing": 0.08,
        "text-max-width": 8,
      },
      paint: {
        "text-color": "#b34a60",
        "text-halo-color": "#07080d",
        "text-halo-width": 1.2,
        "text-opacity": 0.85,
      },
    },
    // Nomes de vias em zoom de rua
    {
      id: "road-labels",
      type: "symbol",
      source: "openmaptiles",
      "source-layer": "transportation_name",
      minzoom: 14,
      filter: ["in", "class", "motorway", "trunk", "primary", "secondary", "tertiary", "minor"],
      layout: {
        "symbol-placement": "line",
        "text-field": ["coalesce", ["get", "name:pt"], ["get", "name"]],
        "text-font": ["Noto Sans Regular"],
        "text-size": ["interpolate", ["linear"], ["zoom"], 14, 9, 18, 12],
        "text-letter-spacing": 0.04,
        "text-rotation-alignment": "map",
        "symbol-spacing": 320,
      },
      paint: {
        "text-color": "#c25a6e",
        "text-halo-color": "#07080d",
        "text-halo-width": 1.1,
        "text-opacity": 0.85,
      },
    },
    // Máscara de range: fora dos 5 municípios o sinal do mapa desaparece.
    {
      id: "metro-outside-mask",
      type: "fill",
      source: "metro-outside",
      paint: { "fill-color": "#050608", "fill-opacity": 1 },
    },
    {
      id: "metro-boundary",
      type: "line",
      source: "metro-cities",
      paint: {
        "line-color": "#ff003c",
        "line-opacity": 0.85,
        "line-width": ["interpolate", ["linear"], ["zoom"], 8, 1.2, 11, 2.2, 14, 1.6],
        "line-dasharray": [3, 2],
      },
    },
    {
      id: "territories-fill",
      type: "fill",
      source: "territories",
      minzoom: BAIRRO_MIN_ZOOM,
      layout: { visibility: "none" },
      // Invisível: serve apenas como área de hit-test (clique/hover), sem tingir o bairro.
      paint: { "fill-color": ["get", "corHex"], "fill-opacity": 0 },
    },
    {
      id: "territories-line",
      type: "line",
      source: "territories",
      minzoom: BAIRRO_MIN_ZOOM,
      layout: { visibility: "none" },
      paint: {
        "line-color": ["get", "corHex"],
        "line-width": 1.5,
        "line-opacity": 0.65,
      },
    },
    // Highlight de hover: apenas a borda, na cor da facção dominante
    {
      id: "territories-hover-line",
      type: "line",
      source: "territories",
      minzoom: BAIRRO_MIN_ZOOM,
      layout: { visibility: "none" },
      filter: ["==", ["get", "id"], ""],
      paint: {
        "line-color": ["get", "factionCorHex"],
        "line-width": 3,
        "line-opacity": 1,
        "line-blur": 0.6,
      },
    },
    // Rotas do Canal (polícia / vigilantes / caravanas)
    {
      id: "canal-routes-casing",
      type: "line",
      source: "canal-routes",
      layout: { "line-cap": "round", "line-join": "round" },
      paint: {
        "line-color": "#050608",
        "line-width": 7.5,
        "line-opacity": 0.85,
      },
    },
    {
      id: "canal-routes-line",
      type: "line",
      source: "canal-routes",
      layout: { "line-cap": "round", "line-join": "round" },
      paint: {
        "line-color": ["get", "cor"],
        "line-width": 4,
        "line-opacity": ["case", ["==", ["get", "ativa"], true], 0.95, 0.35],
      },
    },
    {
      id: "canal-route-draft-line",
      type: "line",
      source: "canal-route-draft",
      layout: { "line-cap": "round", "line-join": "round" },
      paint: {
        "line-color": "#00f0ff",
        "line-width": 3,
        "line-dasharray": [2, 2],
      },
    },
    {
      id: "canal-route-draft-points",
      type: "circle",
      source: "canal-route-draft",
      paint: {
        "circle-radius": 5,
        "circle-color": "#00f0ff",
        "circle-stroke-color": "#07080d",
        "circle-stroke-width": 1.5,
      },
    },
    {
      id: "route-line",
      type: "line",
      source: "route",
      paint: { "line-color": "#00f0ff", "line-width": 4, "line-blur": 1 },
    },
    {
      id: "draft-line",
      type: "line",
      source: "draft",
      paint: { "line-color": "#fcee0a", "line-width": 2, "line-dasharray": [2, 2] },
    },
    {
      id: "draft-points",
      type: "circle",
      source: "draft",
      paint: { "circle-radius": 4, "circle-color": "#fcee0a" },
    },
  ],
};

type LngLat = [number, number];
type Waypoint = { coords: LngLat; label: string };
type ClickMode =
  | "none"
  | "draw-territory"
  | "pick-origin"
  | "pick-destination";

const TRAMPO_LABEL: Record<CanalTrampo["status"], string> = {
  disponivel: "DISPONÍVEL",
  ativa: "ATIVA",
  concluida: "CONCLUÍDA",
  falha: "FALHA",
};

const TRAMPO_COLOR: Record<CanalTrampo["status"], string> = {
  disponivel: "var(--cp-cyan)",
  ativa: "var(--cp-red)",
  concluida: "#4ade80",
  falha: "var(--cp-yellow)",
};

const MODE_FACTOR: Record<TravelMode, number> = {
  "A pé": 3.2,
  "Carro/Moto": 1,
  "Transporte Corp": 0.75,
};

const FACTION_ICONS: Record<string, typeof Flag> = {
  ARSK: Building2,
  CNX: Network,
  MIL: ShieldAlert,
  IND: Users,
};

function factionIconFor(faction?: { sigla: string; nome: string } | null) {
  if (faction) {
    const bySigla = FACTION_ICONS[faction.sigla];
    if (bySigla) return bySigla;
    const nome = faction.nome.toLowerCase();
    if (nome.includes("arasaka")) return Building2;
    if (nome.includes("conexão") || nome.includes("guaíba")) return Network;
    if (nome.includes("milícia")) return ShieldAlert;
    if (nome.includes("independente")) return Users;
  }
  return Flag;
}

function makeWaypointElement(kind: "origin" | "destination"): HTMLDivElement {
  const el = document.createElement("div");
  const color = kind === "origin" ? "#ff003c" : "#00f0ff";
  el.style.cssText = [
    `border:2px solid ${color}`,
    "background:rgba(8,9,13,0.9)",
    "color:" + color,
    "font-family:Rajdhani,sans-serif",
    "font-weight:700",
    "font-size:10px",
    "letter-spacing:0.08em",
    "padding:2px 5px",
    `box-shadow:0 0 10px ${color}66`,
  ].join(";");
  el.textContent = kind === "origin" ? "ORIGEM" : "DESTINO";
  return el;
}

function makeMissionElement(mission: CanalMission): HTMLDivElement {
  const el = document.createElement("div");
  el.style.cssText = [
    "display:flex;align-items:center;gap:4px",
    "border:1px solid #ff003c",
    "background:rgba(8,9,13,0.92)",
    "color:#ff003c",
    "font-family:Rajdhani,sans-serif",
    "font-weight:700",
    "font-size:10px",
    "letter-spacing:0.06em",
    "padding:2px 6px",
    "cursor:pointer",
    "box-shadow:0 0 12px rgba(255,0,60,0.35)",
  ].join(";");
  el.textContent = `◈ ${mission.titulo.toUpperCase().slice(0, 22)}`;
  return el;
}

function makePoiElement(poi: CanalPoi): HTMLDivElement {
  const meta = poiIconMeta(poi.icone);
  const el = document.createElement("div");
  el.style.cssText =
    "display:flex;flex-direction:column;align-items:center;gap:2px;cursor:pointer;";
  const box = document.createElement("div");
  box.style.cssText = [
    "display:flex;align-items:center;justify-content:center",
    "width:28px;height:28px",
    `border:2px solid ${meta.cor}`,
    "background:rgba(8,9,13,0.94)",
    `color:${meta.cor}`,
    "font-size:17px",
    "line-height:1",
    `box-shadow:0 0 12px ${meta.cor}66`,
  ].join(";");
  box.textContent = meta.simbolo;
  const label = document.createElement("span");
  label.style.cssText = [
    "font-family:Rajdhani,sans-serif",
    "font-weight:700",
    "font-size:9px",
    "letter-spacing:0.06em",
    "color:#fff",
    "background:rgba(8,9,13,0.8)",
    "padding:0 3px",
    "white-space:nowrap",
    "text-shadow:0 0 4px #000",
  ].join(";");
  label.textContent = poi.nome.toUpperCase().slice(0, 20);
  el.append(box, label);
  return el;
}

function makeTrampoElement(trampo: CanalTrampo): HTMLDivElement {
  const el = document.createElement("div");
  el.style.cssText = [
    "display:flex;align-items:center;gap:4px",
    "border:1px solid #fcee0a",
    "background:rgba(8,9,13,0.92)",
    "color:#fcee0a",
    "font-family:Rajdhani,sans-serif",
    "font-weight:700",
    "font-size:10px",
    "letter-spacing:0.05em",
    "padding:2px 6px",
    "cursor:pointer",
    "box-shadow:0 0 12px rgba(252,238,10,0.3)",
  ].join(";");
  el.textContent = `€$ ${trampo.titulo.toUpperCase().slice(0, 20)}`;
  return el;
}

function makeRouteLabelElement(route: CanalRoute): HTMLDivElement {
  const meta = routeTypeMeta(route.tipo);
  const el = document.createElement("div");
  el.style.cssText = [
    "display:flex;align-items:center;gap:4px",
    `border:1px solid ${meta.cor}`,
    "background:rgba(8,9,13,0.9)",
    `color:${meta.cor}`,
    "font-family:Rajdhani,sans-serif",
    "font-weight:700",
    "font-size:9px",
    "letter-spacing:0.06em",
    "padding:1px 5px",
    "cursor:pointer",
    "white-space:nowrap",
    `box-shadow:0 0 10px ${meta.cor}55`,
  ].join(";");
  el.textContent = `${meta.simbolo} ${route.nome.toUpperCase().slice(0, 18)}`;
  return el;
}

function makeCityLabelElement(nome: string): HTMLDivElement {
  const el = document.createElement("div");
  el.style.cssText = [
    "pointer-events:none",
    "color:rgba(255,0,60,0.42)",
    "font-family:Rajdhani,sans-serif",
    "font-weight:700",
    "font-size:11px",
    "letter-spacing:0.24em",
    "text-shadow:0 0 6px rgba(8,9,13,0.9)",
    "white-space:nowrap",
  ].join(";");
  el.textContent = nome.toUpperCase();
  return el;
}

/** Centro médio aproximado de um anel de coordenadas. */
function ringCenter(ring: number[][]): LngLat {
  const sum = ring.reduce((acc, p) => [acc[0] + p[0], acc[1] + p[1]], [0, 0]);
  return [sum[0] / ring.length, sum[1] / ring.length];
}

export function NetnavModule() {
  const {
    state,
    gmMode,
    focusTarget,
    clearFocusTarget,
    saveTerritory,
  } = useAgent();
  const {
    session,
    isCanal,
    missionCoordPick,
    cancelMissionCoordPick,
    completeMissionCoordPick,
    updateMissionStatus,
    poiCoordPick,
    cancelPoiCoordPick,
    completePoiCoordPick,
    trampoCoordPick,
    cancelTrampoCoordPick,
    completeTrampoCoordPick,
    routeDraftMeta,
    routeDraftPoints,
    routeDrawing,
    addRoutePoint,
    undoRoutePoint,
    finishRouteDrawing,
    cancelRouteDrawing,
    acceptTrampo,
    updateTrampoStatus,
  } = useCanal();

  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const waypointMarkersRef = useRef<maplibregl.Marker[]>([]);
  const missionMarkersRef = useRef<maplibregl.Marker[]>([]);
  const canalPoiMarkersRef = useRef<maplibregl.Marker[]>([]);
  const canalTrampoMarkersRef = useRef<maplibregl.Marker[]>([]);
  const canalRouteMarkersRef = useRef<maplibregl.Marker[]>([]);
  const clickModeRef = useRef<ClickMode>("none");
  const drawnPointsRef = useRef<LngLat[]>([]);
  const clickHandlerRef = useRef<
    (coords: LngLat, mode: ClickMode, point: maplibregl.PointLike) => void
  >(() => {});

  const [mapReady, setMapReady] = useState(false);
  const [showTerritories, setShowTerritories] = useState(true);
  const [gmSelectedTerritoryId, setGmSelectedTerritoryId] = useState<string | null>(null);
  const [factionMenuOpen, setFactionMenuOpen] = useState(false);
  const [routeOpen, setRouteOpen] = useState(false);
  const [routeMinimized, setRouteMinimized] = useState(false);
  const [origin, setOrigin] = useState<Waypoint | null>(null);
  const [destination, setDestination] = useState<Waypoint | null>(null);
  const [travelMode, setTravelMode] = useState<TravelMode>("Carro/Moto");
  const [route, setRoute] = useState<RouteInfo | null>(null);
  const [routeLoading, setRouteLoading] = useState(false);
  const [routeError, setRouteError] = useState<string | null>(null);
  const [clickMode, setClickMode] = useState<ClickMode>("none");
  const [drawnPoints, setDrawnPoints] = useState<LngLat[]>([]);
  const [territoryForm, setTerritoryForm] = useState<{
    coordinates: LngLat[];
    nome: string;
    faccao: string;
    corHex: string;
    nivelPerigo: number;
    controlePercentual: number;
    descricao: string;
  } | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<Waypoint[]>([]);
  const [searching, setSearching] = useState(false);
  const [rangeWarning, setRangeWarning] = useState<string | null>(null);
  const [selectedMission, setSelectedMission] = useState<CanalMission | null>(null);
  const [selectedPoiId, setSelectedPoiId] = useState<string | null>(null);
  const [selectedTrampoId, setSelectedTrampoId] = useState<string | null>(null);
  const [selectedRouteId, setSelectedRouteId] = useState<string | null>(null);

  const pois = session?.pois ?? [];
  const trampos = session?.trampos ?? [];
  const canalRoutes = session?.routes ?? [];
  const selectedPoi = selectedPoiId ? pois.find((p) => p.id === selectedPoiId) ?? null : null;
  const selectedTrampo = selectedTrampoId
    ? trampos.find((t) => t.id === selectedTrampoId) ?? null
    : null;
  const selectedRoute = selectedRouteId
    ? canalRoutes.find((r) => r.id === selectedRouteId) ?? null
    : null;
  const selectedPoiTrampos = selectedPoi
    ? trampos.filter((t) => t.poiId === selectedPoi.id)
    : [];

  const clearSelections = () => {
    setSelectedMission(null);
    setSelectedPoiId(null);
    setSelectedTrampoId(null);
    setSelectedRouteId(null);
  };

  clickModeRef.current = clickMode;
  drawnPointsRef.current = drawnPoints;

  const [hoveredTerritoryId, setHoveredTerritoryId] = useState<string | null>(null);
  const hoveredTerritoryRef = useRef<string | null>(null);
  const setTerritoryHover = useCallback((id: string | null) => {
    if (hoveredTerritoryRef.current === id) return;
    hoveredTerritoryRef.current = id;
    setHoveredTerritoryId(id);
    const map = mapRef.current;
    if (!map) return;
    const filter = ["==", ["get", "id"], id ?? ""] as maplibregl.FilterSpecification;
    if (map.getLayer("territories-hover-line")) {
      map.setFilter("territories-hover-line", filter);
    }
  }, []);

  // Inicialização do MapLibre com estilo vetorial próprio (sem estilo remoto).
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    // O worker ESM precisa ser servido explicitamente sob o bundler do Next.js.
    maplibregl.setWorkerUrl(
      `/maplibre-gl-worker.mjs?v=6.23.2&b=${Date.now().toString(36)}`
    );
    // Protocolo PMTiles para as pegadas de edificações locais (/metro-buildings.pmtiles).
    maplibregl.addProtocol("pmtiles", new PMTilesProtocol().tile);

    // Blob URL carrega o JSON do estilo sem depender de requestAnimationFrame.
    const styleUrl = URL.createObjectURL(
      new Blob([JSON.stringify(RED_MAP_STYLE)], { type: "application/json" })
    );

    let map: maplibregl.Map;
    try {
      map = new maplibregl.Map({
        container: containerRef.current,
        style: styleUrl,
        center: CENTER,
        zoom: 12,
        maxBounds: [
          [METRO_BOUNDS[0][0] - 0.015, METRO_BOUNDS[0][1] - 0.015],
          [METRO_BOUNDS[1][0] + 0.015, METRO_BOUNDS[1][1] + 0.015],
        ],
        attributionControl: false,
      });
    } catch (error) {
      URL.revokeObjectURL(styleUrl);
      console.error("Falha ao inicializar o mapa (WebGL):", error);
      return;
    }
    mapRef.current = map;
    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), "top-right");
    map.addControl(new maplibregl.AttributionControl({ compact: true }), "bottom-right");

    // Ao afastar o zoom, os bairros somem e ficam apenas os contornos das cidades.
    const onZoom = () => {
      if (map.getZoom() >= BAIRRO_MIN_ZOOM) return;
      setTerritoryHover(null);
      setGmSelectedTerritoryId(null);
      setFactionMenuOpen(false);
      if (map.getCanvas().style.cursor === "pointer") {
        map.getCanvas().style.cursor = "";
      }
    };
    map.on("zoom", onZoom);

    let ready = false;

    const setupMap = () => {
      if (ready || mapRef.current !== map) return;
      ready = true;
      window.clearInterval(fallbackTimer);
      for (const city of METRO_CITIES) {
        new maplibregl.Marker({
          element: makeCityLabelElement(city.nome),
          anchor: "center",
        })
          .setLngLat(ringCenter(city.geometry.coordinates[0]))
          .addTo(map);
      }

      // Hover nos bairros/territórios: destaca a borda na cor da facção dominante.
      map.on("mousemove", "territories-fill", (event) => {
        const id = event.features?.[0]?.properties?.id as string | undefined;
        if (!id) return;
        setTerritoryHover(id);
        if (clickModeRef.current === "none") {
          map.getCanvas().style.cursor = "pointer";
        }
      });
      map.on("mouseleave", "territories-fill", () => {
        setTerritoryHover(null);
        if (clickModeRef.current === "none") {
          map.getCanvas().style.cursor = "";
        }
      });

      setMapReady(true);
      map.resize();
      map.triggerRepaint();
    };

    // "style.load" dispara quando o JSON do estilo local termina de carregar,
    // sem esperar tiles/frames; o polling cobre qualquer corrida de evento.
    const fallbackTimer = window.setInterval(() => {
      if (ready || mapRef.current !== map) return;
      if (map.isStyleLoaded()) setupMap();
    }, 400);

    map.on("style.load", setupMap);
    map.on("load", setupMap);

    map.on("error", (event) => {
      console.warn("[NETNAV] erro no mapa:", event.error?.message ?? event);
    });

    map.on("click", (event) => {
      clickHandlerRef.current(
        [event.lngLat.lng, event.lngLat.lat],
        clickModeRef.current,
        event.point
      );
    });

    const resizeObserver = new ResizeObserver(() => {
      if (mapRef.current === map) map.resize();
    });
    if (containerRef.current) resizeObserver.observe(containerRef.current);

    const onVisibilityChange = () => {
      if (document.visibilityState === "visible" && mapRef.current === map) {
        map.resize();
        map.triggerRepaint();
      }
    };
    document.addEventListener("visibilitychange", onVisibilityChange);

    return () => {
      window.clearInterval(fallbackTimer);
      resizeObserver.disconnect();
      document.removeEventListener("visibilitychange", onVisibilityChange);
      map.off("zoom", onZoom);
      URL.revokeObjectURL(styleUrl);
      map.remove();
      mapRef.current = null;
    };
  }, [setTerritoryHover]);

  // Sincroniza territórios
  useEffect(() => {
    if (!mapReady || !mapRef.current) return;
    const src = mapRef.current.getSource("territories") as maplibregl.GeoJSONSource | undefined;
    src?.setData({
      type: "FeatureCollection",
      features: state.territories.map((t) => {
        const faction = state.factions.find((f) => f.nome === t.faccao);
        return {
          type: "Feature",
          id: t.id,
          properties: {
            id: t.id,
            corHex: t.corHex,
            factionCorHex: faction?.corHex ?? t.corHex,
            nome: t.nome,
          },
          geometry: t.geometry,
        };
      }),
    });
  }, [state.territories, state.factions, mapReady]);

  // Alterna visibilidade da camada de territórios (inclui camadas de hover)
  useEffect(() => {
    const map = mapRef.current;
    if (!mapReady || !map) return;
    for (const id of ["territories-fill", "territories-line", "territories-hover-line"]) {
      if (map.getLayer(id)) {
        map.setLayoutProperty(id, "visibility", showTerritories ? "visible" : "none");
      }
    }
    if (!showTerritories) {
      setTerritoryHover(null);
      if (map.getCanvas().style.cursor === "pointer") {
        map.getCanvas().style.cursor = "";
      }
    }
  }, [showTerritories, mapReady, setTerritoryHover]);

  // Sincroniza rota
  useEffect(() => {
    if (!mapReady || !mapRef.current) return;
    const src = mapRef.current.getSource("route") as maplibregl.GeoJSONSource | undefined;
    src?.setData(
      route && route.geometry.length > 1
        ? {
            type: "Feature",
            properties: {},
            geometry: { type: "LineString", coordinates: route.geometry },
          }
        : EMPTY_FC
    );
  }, [route, mapReady]);

  // Sincroniza rascunho de polígono
  useEffect(() => {
    if (!mapReady || !mapRef.current) return;
    const src = mapRef.current.getSource("draft") as maplibregl.GeoJSONSource | undefined;
    const points = [...drawnPoints, drawnPoints[0]].filter(Boolean) as LngLat[];
    src?.setData(
      points.length >= 2
        ? {
            type: "FeatureCollection",
            features: [
              {
                type: "Feature",
                properties: {},
                geometry: { type: "LineString", coordinates: points },
              },
              {
                type: "Feature",
                properties: {},
                geometry: { type: "MultiPoint", coordinates: drawnPoints },
              },
            ],
          }
        : EMPTY_FC
    );
  }, [drawnPoints, mapReady]);

  // Marcadores de origem/destino
  useEffect(() => {
    const map = mapRef.current;
    if (!mapReady || !map) return;
    waypointMarkersRef.current.forEach((m) => m.remove());
    waypointMarkersRef.current = [];
    if (origin) {
      waypointMarkersRef.current.push(
        new maplibregl.Marker({ element: makeWaypointElement("origin"), anchor: "bottom" })
          .setLngLat(origin.coords)
          .addTo(map)
      );
    }
    if (destination) {
      waypointMarkersRef.current.push(
        new maplibregl.Marker({ element: makeWaypointElement("destination"), anchor: "bottom" })
          .setLngLat(destination.coords)
          .addTo(map)
      );
    }
    return () => {
      waypointMarkersRef.current.forEach((m) => m.remove());
      waypointMarkersRef.current = [];
    };
  }, [origin, destination, mapReady]);

  // Marcadores de missões do Canal no mapa (dentro do range)
  useEffect(() => {
    const map = mapRef.current;
    if (!mapReady || !map) return;
    missionMarkersRef.current.forEach((m) => m.remove());
    missionMarkersRef.current = [];
    const missions = (session?.missions ?? []).filter(
      (m) => m.kind === "mapa" && m.status !== "concluida" && m.coords && isInMetroRange(m.coords)
    );
    for (const mission of missions) {
      const el = makeMissionElement(mission);
      el.addEventListener("click", (ev) => {
        ev.stopPropagation();
        setSelectedMission(mission);
        setSelectedPoiId(null);
        setSelectedTrampoId(null);
        setSelectedRouteId(null);
        setRouteOpen(false);
      });
      missionMarkersRef.current.push(
        new maplibregl.Marker({ element: el, anchor: "bottom" })
          .setLngLat(mission.coords!)
          .addTo(map)
      );
    }
    setSelectedMission((prev) =>
      prev && !missions.some((m) => m.id === prev.id) ? null : prev
    );
    return () => {
      missionMarkersRef.current.forEach((m) => m.remove());
      missionMarkersRef.current = [];
    };
  }, [session?.missions, mapReady]);

  // Sincroniza rotas do Canal no mapa
  useEffect(() => {
    if (!mapReady || !mapRef.current) return;
    const src = mapRef.current.getSource("canal-routes") as maplibregl.GeoJSONSource | undefined;
    const features = (session?.routes ?? [])
      .filter((r) => r.pontos.length >= 2)
      .map((r) => ({
        type: "Feature" as const,
        properties: {
          id: r.id,
          nome: r.nome,
          cor: routeTypeMeta(r.tipo).cor,
          simbolo: routeTypeMeta(r.tipo).simbolo,
          ativa: r.ativa,
          tipo: r.tipo,
        },
        geometry: {
          type: "LineString" as const,
          coordinates: r.pontos,
        },
      }));
    src?.setData({ type: "FeatureCollection", features });
  }, [session?.routes, mapReady]);

  // Sincroniza o rascunho da rota sendo desenhada
  useEffect(() => {
    if (!mapReady || !mapRef.current) return;
    const src = mapRef.current.getSource(
      "canal-route-draft"
    ) as maplibregl.GeoJSONSource | undefined;
    if (!routeDraftMeta || routeDraftPoints.length === 0) {
      src?.setData(EMPTY_FC);
      return;
    }
    const features: Record<string, unknown>[] = [];
    if (routeDraftPoints.length >= 2) {
      features.push({
        type: "Feature",
        properties: {},
        geometry: { type: "LineString", coordinates: routeDraftPoints },
      });
    }
    features.push({
      type: "Feature",
      properties: {},
      geometry: { type: "MultiPoint", coordinates: routeDraftPoints },
    });
    src?.setData({
      type: "FeatureCollection",
      features,
    } as unknown as GeoJSON.FeatureCollection);
  }, [routeDraftMeta, routeDraftPoints, mapReady]);

  // Marcadores de POIs do Canal
  useEffect(() => {
    const map = mapRef.current;
    if (!mapReady || !map) return;
    canalPoiMarkersRef.current.forEach((m) => m.remove());
    canalPoiMarkersRef.current = [];
    const visible = (session?.pois ?? []).filter((p) => isInMetroRange(p.coords));
    for (const poi of visible) {
      const el = makePoiElement(poi);
      el.addEventListener("click", (ev) => {
        ev.stopPropagation();
        setSelectedPoiId(poi.id);
        setSelectedTrampoId(null);
        setSelectedRouteId(null);
        setSelectedMission(null);
        setRouteOpen(false);
      });
      canalPoiMarkersRef.current.push(
        new maplibregl.Marker({ element: el, anchor: "bottom" })
          .setLngLat(poi.coords)
          .addTo(map)
      );
    }
    setSelectedPoiId((prev) =>
      prev && !(session?.pois ?? []).some((p) => p.id === prev) ? null : prev
    );
    return () => {
      canalPoiMarkersRef.current.forEach((m) => m.remove());
      canalPoiMarkersRef.current = [];
    };
  }, [session?.pois, mapReady]);

  // Marcadores de trampos sem POI vinculado
  useEffect(() => {
    const map = mapRef.current;
    if (!mapReady || !map) return;
    canalTrampoMarkersRef.current.forEach((m) => m.remove());
    canalTrampoMarkersRef.current = [];
    const visible = (session?.trampos ?? []).filter(
      (t) =>
        !t.poiId &&
        t.coords &&
        isInMetroRange(t.coords) &&
        t.status !== "concluida" &&
        t.status !== "falha"
    );
    for (const trampo of visible) {
      const el = makeTrampoElement(trampo);
      el.addEventListener("click", (ev) => {
        ev.stopPropagation();
        setSelectedTrampoId(trampo.id);
        setSelectedPoiId(null);
        setSelectedRouteId(null);
        setSelectedMission(null);
        setRouteOpen(false);
      });
      canalTrampoMarkersRef.current.push(
        new maplibregl.Marker({ element: el, anchor: "bottom" })
          .setLngLat(trampo.coords!)
          .addTo(map)
      );
    }
    setSelectedTrampoId((prev) =>
      prev && !(session?.trampos ?? []).some((t) => t.id === prev) ? null : prev
    );
    return () => {
      canalTrampoMarkersRef.current.forEach((m) => m.remove());
      canalTrampoMarkersRef.current = [];
    };
  }, [session?.trampos, mapReady]);

  // Rótulos clicáveis das rotas ativas
  useEffect(() => {
    const map = mapRef.current;
    if (!mapReady || !map) return;
    canalRouteMarkersRef.current.forEach((m) => m.remove());
    canalRouteMarkersRef.current = [];
    const visible = (session?.routes ?? []).filter(
      (r) => r.ativa && r.pontos.length >= 1
    );
    for (const route of visible) {
      const el = makeRouteLabelElement(route);
      el.addEventListener("click", (ev) => {
        ev.stopPropagation();
        setSelectedRouteId(route.id);
        setSelectedPoiId(null);
        setSelectedTrampoId(null);
        setSelectedMission(null);
        setRouteOpen(false);
      });
      const mid =
        route.pontos[Math.floor(route.pontos.length / 2)] ?? route.pontos[0];
      canalRouteMarkersRef.current.push(
        new maplibregl.Marker({ element: el, anchor: "center" })
          .setLngLat(mid)
          .addTo(map)
      );
    }
    setSelectedRouteId((prev) =>
      prev && !(session?.routes ?? []).some((r) => r.id === prev) ? null : prev
    );
    return () => {
      canalRouteMarkersRef.current.forEach((m) => m.remove());
      canalRouteMarkersRef.current = [];
    };
  }, [session?.routes, mapReady]);

  const computeRoute = useCallback(
    async (from: Waypoint, to: Waypoint, mode: TravelMode) => {
      if (!isInMetroRange(from.coords) || !isInMetroRange(to.coords)) {
        setRouteError("FORA DE RANGE // APENAS POA, VIAMÃO, CANOAS, ALVORADA E GUAÍBA");
        setRoute(null);
        return;
      }
      setRouteLoading(true);
      setRouteError(null);
      setRouteOpen(true);
      setSelectedMission(null);
      setSelectedPoiId(null);
      setSelectedTrampoId(null);
      setSelectedRouteId(null);
      try {
        const url = `https://router.project-osrm.org/route/v1/driving/${from.coords[0]},${from.coords[1]};${to.coords[0]},${to.coords[1]}?overview=full&geometries=geojson`;
        const response = await fetch(url, { signal: AbortSignal.timeout(8000) });
        if (!response.ok) throw new Error("OSRM indisponível");
        const data = (await response.json()) as {
          routes?: { distance: number; duration: number; geometry: { coordinates: LngLat[] } }[];
        };
        const r = data.routes?.[0];
        if (!r) throw new Error("Sem rota encontrada");
        const coords = r.geometry.coordinates;
        setRoute({
          distanceKm: r.distance / 1000,
          durationMin: (r.duration / 60) * MODE_FACTOR[mode],
          mode,
          geometry: coords,
          crossedHighRisk: routeCrossesTerritories(coords, state.territories),
        });
      } catch {
        const km = haversineKm(from.coords, to.coords) * 1.25;
        const coords: LngLat[] = [from.coords, to.coords];
        setRoute({
          distanceKm: km,
          durationMin: (km / 35) * 60 * MODE_FACTOR[mode],
          mode,
          geometry: coords,
          crossedHighRisk: routeCrossesTerritories(coords, state.territories),
        });
        setRouteError("OSRM OFFLINE // TRAÇADO ESTIMADO");
      } finally {
        setRouteLoading(false);
      }
    },
    [state.territories]
  );

  // Integração com "LOCALIZAR NO NETNAV" (GIGS)
  useEffect(() => {
    if (!focusTarget || !mapReady) return;
    mapRef.current?.flyTo({ center: focusTarget.coords, zoom: 14, duration: 700 });
    const target: Waypoint = { coords: focusTarget.coords, label: focusTarget.label };
    setDestination(target);
    setRouteMinimized(false);
    setRouteOpen(true);
    setSelectedMission(null);
    setSelectedPoiId(null);
    setSelectedTrampoId(null);
    setSelectedRouteId(null);
    if (origin) void computeRoute(origin, target, travelMode);
    clearFocusTarget();
  }, [focusTarget, mapReady, origin, travelMode, computeRoute, clearFocusTarget]);

  const selectAs = (wp: Waypoint, which: "origin" | "destination") => {
    if (!isInMetroRange(wp.coords)) {
      setRangeWarning("FORA DE RANGE // SINAL PERDIDO");
      window.setTimeout(() => setRangeWarning(null), 3000);
      return;
    }
    if (which === "origin") {
      setOrigin(wp);
      if (destination) void computeRoute(wp, destination, travelMode);
    } else {
      setDestination(wp);
      if (origin) void computeRoute(origin, wp, travelMode);
    }
    setRouteOpen(true);
  };

  const changeMode = (mode: TravelMode) => {
    setTravelMode(mode);
    if (origin && destination) void computeRoute(origin, destination, mode);
  };

  const warnOutOfRange = (coords: LngLat): boolean => {
    if (isInMetroRange(coords)) return true;
    setRangeWarning("FORA DE RANGE // SINAL PERDIDO");
    window.setTimeout(() => setRangeWarning(null), 3000);
    return false;
  };

  // Handler de clique sempre atualizado (evita closures obsoletas do MapLibre)
  clickHandlerRef.current = (coords, mode, point) => {
    if (mode !== "none" && !warnOutOfRange(coords)) return;
    if (poiCoordPick) {
      if (!warnOutOfRange(coords)) return;
      completePoiCoordPick(coords);
      return;
    }
    if (trampoCoordPick) {
      if (!warnOutOfRange(coords)) return;
      completeTrampoCoordPick(coords);
      return;
    }
    if (routeDrawing) {
      if (!warnOutOfRange(coords)) return;
      addRoutePoint(coords);
      return;
    }
    if (missionCoordPick) {
      completeMissionCoordPick(coords);
      return;
    }
    if (mode === "draw-territory") {
      const next = [...drawnPointsRef.current, coords];
      drawnPointsRef.current = next;
      setDrawnPoints(next);
      return;
    }
    if (mode === "pick-origin" || mode === "pick-destination") {
      const wp: Waypoint = {
        coords,
        label: `${coords[1].toFixed(4)}, ${coords[0].toFixed(4)} · ${metroCityAt(coords) ?? "POA"}`,
      };
      setClickMode("none");
      selectAs(wp, mode === "pick-origin" ? "origin" : "destination");
      return;
    }
    // Modo Mestre: clicar em um bairro fixa o card lateral para trocar a facção.
    if (gmMode && mapRef.current) {
      const hits = mapRef.current.queryRenderedFeatures(point, {
        layers: ["territories-fill"],
      });
      const id = hits[0]?.properties?.id as string | undefined;
      setFactionMenuOpen(false);
      setGmSelectedTerritoryId(id ?? null);
      if (id) return;
    }
    setSelectedMission(null);
    setSelectedPoiId(null);
    setSelectedTrampoId(null);
    setSelectedRouteId(null);
  };

  // Sai do modo Mestre: fecha o card fixado e o seletor de facção.
  useEffect(() => {
    if (!gmMode) {
      setGmSelectedTerritoryId(null);
      setFactionMenuOpen(false);
    }
  }, [gmMode]);

  const handleSearch = async (e: FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    setSearching(true);
    try {
      const url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(
        searchQuery
      )}&bounded=1&viewbox=-54.5,-26.5,-48.0,-33.5&limit=5`;
      const res = await fetch(url, { headers: { Accept: "application/json" } });
      const data = (await res.json()) as { lat: string; lon: string; display_name: string }[];
      setSearchResults(
        data
          .map((item) => ({
            coords: [Number(item.lon), Number(item.lat)] as LngLat,
            label: item.display_name.split(",").slice(0, 2).join(", "),
          }))
          .filter((res) => isInMetroRange(res.coords))
      );
    } catch {
      setSearchResults([]);
    } finally {
      setSearching(false);
    }
  };

  const saveTerritoryForm = (e: FormEvent) => {
    e.preventDefault();
    if (!territoryForm || territoryForm.coordinates.length < 3) return;
    const ring: LngLat[] = [...territoryForm.coordinates, territoryForm.coordinates[0]];
    const existing = state.territories.find((t) => t.nome === territoryForm.nome);
    saveTerritory({
      id: existing?.id ?? `terr-${Date.now()}`,
      nome: territoryForm.nome,
      faccao: territoryForm.faccao,
      corHex: territoryForm.corHex,
      nivelPerigo: territoryForm.nivelPerigo,
      controlePercentual: territoryForm.controlePercentual,
      descricao: territoryForm.descricao,
      geometry: { type: "Polygon", coordinates: [ring] },
    });
    setTerritoryForm(null);
    setShowTerritories(true);
  };

  const hoveredTerritory = hoveredTerritoryId
    ? state.territories.find((t) => t.id === hoveredTerritoryId) ?? null
    : null;
  const gmTerritory =
    gmMode && gmSelectedTerritoryId
      ? state.territories.find((t) => t.id === gmSelectedTerritoryId) ?? null
      : null;
  const activeTerritory = gmTerritory ?? hoveredTerritory;
  const activeFaction = activeTerritory
    ? state.factions.find((f) => f.nome === activeTerritory.faccao) ?? null
    : null;
  const ActiveFactionIcon = factionIconFor(activeFaction);
  const activeFactionColor = activeFaction?.corHex ?? activeTerritory?.corHex ?? "#ff003c";
  const canEditFaction = Boolean(gmMode && gmTerritory);

  return (
    <div className="relative h-full w-full overflow-hidden bg-[var(--cp-bg)]">
      <div
        ref={containerRef}
        className={`netnav-map h-full w-full ${gmMode ? "netnav-gm-open" : ""}`}
      />

      {/* CARD DO BAIRRO (canto direito): hover comum; no Modo Mestre fica fixo e editável */}
      {activeTerritory && (
        <div
          className={`absolute right-2 top-1/2 z-20 flex min-h-36 w-40 -translate-y-1/2 flex-col justify-between border border-[var(--cp-line)] bg-[rgba(8,9,13,0.94)] p-2.5 shadow-[0_0_18px_rgba(0,0,0,0.55)] backdrop-blur-md sm:right-3 sm:w-44 ${
            canEditFaction ? "pointer-events-auto" : "pointer-events-none"
          }`}
          style={{ borderLeftColor: activeFactionColor, borderLeftWidth: 2 }}
          aria-live="polite"
        >
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="hud-label block text-[9px] tracking-[0.16em] text-[var(--cp-dim)]">
                BAIRRO
              </span>
              {activeTerritory.cidade && (
                <span className="hud-label truncate text-[9px] tracking-[0.12em] text-[var(--cp-dim)]">
                  {activeTerritory.cidade}
                </span>
              )}
            </div>
            <p className="hud-label mt-0.5 text-sm leading-tight text-white">
              {activeTerritory.nome}
            </p>
          </div>

          {canEditFaction ? (
            <>
              <button
                type="button"
                onClick={() => setFactionMenuOpen((v) => !v)}
                aria-expanded={factionMenuOpen}
                aria-label="Trocar facção dominante"
                title="Trocar facção dominante"
                className="mt-2 flex w-full items-center gap-1.5 border-t border-[var(--cp-line)] pt-2 text-left hover:border-[var(--cp-cyan)]"
              >
                <ActiveFactionIcon
                  size={16}
                  className="shrink-0"
                  style={{ color: activeFactionColor }}
                />
                <span className="min-w-0 flex-1">
                  <span className="hud-label block text-[9px] tracking-[0.16em] text-[var(--cp-dim)]">
                    FACÇÃO · GM
                  </span>
                  <span
                    className="hud-label block truncate text-[11px] leading-tight"
                    style={{ color: activeFactionColor }}
                  >
                    {activeTerritory.faccao}
                  </span>
                </span>
                <ChevronDown
                  size={13}
                  className={`shrink-0 text-[var(--cp-dim)] transition-transform ${
                    factionMenuOpen ? "rotate-180" : ""
                  }`}
                />
              </button>

              {factionMenuOpen && (
                <div className="mt-1.5 space-y-1 border border-[var(--cp-line)] bg-[rgba(8,9,13,0.96)] p-1">
                  {state.factions.map((faction) => {
                    const Icon = factionIconFor(faction);
                    const current = faction.nome === activeTerritory.faccao;
                    return (
                      <button
                        key={faction.id}
                        type="button"
                        onClick={() => {
                          saveTerritory({
                            ...activeTerritory,
                            faccao: faction.nome,
                            corHex: faction.corHex,
                          });
                          setFactionMenuOpen(false);
                        }}
                        className={`hud-label flex w-full items-center gap-1.5 border px-1.5 py-1 text-left text-[10px] ${
                          current
                            ? "border-[var(--cp-cyan)]"
                            : "border-transparent hover:border-[var(--cp-line)]"
                        }`}
                        style={{ color: faction.corHex }}
                      >
                        <Icon size={12} className="shrink-0" />
                        <span className="truncate">{faction.nome}</span>
                        {current && <Check size={11} className="ml-auto shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              )}
            </>
          ) : (
            <div className="mt-2 flex items-center gap-1.5 border-t border-[var(--cp-line)] pt-2">
              <ActiveFactionIcon
                size={16}
                className="shrink-0"
                style={{ color: activeFactionColor }}
              />
              <div className="min-w-0">
                <span className="hud-label block text-[9px] tracking-[0.16em] text-[var(--cp-dim)]">
                  FACÇÃO
                </span>
                <span
                  className="hud-label block truncate text-[11px] leading-tight"
                  style={{ color: activeFactionColor }}
                >
                  {activeTerritory.faccao}
                </span>
              </div>
            </div>
          )}
        </div>
      )}

      {/* BARRA SUPERIOR DO MAPA (abaixo do header flutuante) */}
      <div
        className={`pointer-events-none absolute inset-x-2 z-10 space-y-2 ${
          gmMode ? "top-[102px]" : "top-[62px]"
        }`}
      >
        <div className="pointer-events-auto flex items-center justify-between gap-2 border border-[var(--cp-line)] bg-[rgba(8,9,13,0.92)] px-2.5 py-1.5 backdrop-blur-sm">
          <span className="hud-label text-xs text-[var(--cp-red)]">NETNAV // RANGE POA-METRO</span>
          <div className="flex gap-1.5">
            <button
              type="button"
              className={`hud-label flex items-center gap-1 border px-2 py-0.5 text-[10px] ${
                showTerritories
                  ? "border-[var(--cp-red)] text-[var(--cp-red)]"
                  : "border-[var(--cp-line)] text-[var(--cp-dim)]"
              }`}
              onClick={() => setShowTerritories((v) => !v)}
            >
              <Layers size={11} /> TERRITÓRIOS
            </button>
            <button
              type="button"
              disabled={!mapReady}
              aria-expanded={routeOpen}
              aria-controls="netnav-route-panel"
              title={mapReady ? "Abrir/fechar painel de rota" : "Aguardando mapa abrir"}
              className={`hud-label flex items-center gap-1 border px-2 py-0.5 text-[10px] ${
                routeOpen
                  ? "border-[var(--cp-cyan)] text-[var(--cp-cyan)]"
                  : "border-[var(--cp-line)] text-[var(--cp-dim)] hover:text-white"
              } disabled:cursor-not-allowed disabled:opacity-40`}
              onClick={() => {
                const nextOpen = !routeOpen;
                setRouteOpen(nextOpen);
                if (nextOpen) setRouteMinimized(false);
                setSelectedMission(null);
                setSelectedPoiId(null);
                setSelectedTrampoId(null);
                setSelectedRouteId(null);
              }}
            >
              <Navigation size={11} /> ROTA
            </button>
            {clickMode !== "none" && (
              <button
                type="button"
                className="hud-label flex items-center gap-1 border border-[var(--cp-yellow)] px-2 py-0.5 text-[10px] text-[var(--cp-yellow)]"
                onClick={() => {
                  setClickMode("none");
                  setDrawnPoints([]);
                }}
              >
                <X size={11} /> CANCELAR
              </button>
            )}
          </div>
        </div>

        {gmMode && (
          <div className="pointer-events-auto flex flex-wrap items-center gap-1.5 border border-[var(--cp-red)]/50 bg-[rgba(8,9,13,0.94)] px-2 py-1.5">
            <span className="hud-label text-[10px] text-[var(--cp-red)]">GM:</span>
            <button
              type="button"
              className={`hud-label flex items-center gap-1 border px-1.5 py-0.5 text-[10px] ${
                clickMode === "draw-territory"
                  ? "border-[var(--cp-red)] text-[var(--cp-red)]"
                  : "border-[var(--cp-line)] text-[var(--cp-text)]"
              }`}
              onClick={() => {
                setClickMode(clickMode === "draw-territory" ? "none" : "draw-territory");
                setDrawnPoints([]);
              }}
            >
              <MapPin size={11} /> DESENHAR TERRITÓRIO
            </button>
            {clickMode === "draw-territory" && drawnPoints.length >= 3 && (
              <button
                type="button"
                className="hud-btn hud-btn-primary px-2 py-0.5 text-[10px]"
                onClick={() => {
                  setClickMode("none");
                  setTerritoryForm({
                    coordinates: drawnPoints,
                    nome: "",
                    faccao: state.factions[0]?.nome ?? "Independentes",
                    corHex: "#ff003c",
                    nivelPerigo: 2,
                    controlePercentual: 50,
                    descricao: "",
                  });
                  setDrawnPoints([]);
                }}
              >
                FECHAR POLÍGONO ({drawnPoints.length})
              </button>
            )}
          </div>
        )}

        {clickMode === "draw-territory" && (
          <div className="pointer-events-none border border-[var(--cp-yellow)] bg-[rgba(252,238,10,0.12)] px-2 py-1 text-xs hud-label text-[var(--cp-yellow)]">
            // CLIQUE PARA MARCAR VÉRTICES ({drawnPoints.length}) · MÍN. 3
          </div>
        )}
        {(clickMode === "pick-origin" || clickMode === "pick-destination") && (
          <div className="pointer-events-none border border-[var(--cp-cyan)] bg-[rgba(0,240,255,0.12)] px-2 py-1 text-xs hud-label text-[var(--cp-cyan)]">
            // CLIQUE NO MAPA PARA DEFINIR {clickMode === "pick-origin" ? "ORIGEM" : "DESTINO"}
          </div>
        )}
        {missionCoordPick && (
          <div className="pointer-events-auto flex items-center justify-between border border-[var(--cp-red)] bg-[rgba(255,0,60,0.15)] px-2 py-1 text-xs hud-label text-[var(--cp-red)]">
            <span>// CLIQUE NO MAPA PARA POSICIONAR A MISSÃO DO CANAL</span>
            <button type="button" onClick={cancelMissionCoordPick} aria-label="Cancelar">
              <X size={12} />
            </button>
          </div>
        )}
        {poiCoordPick && (
          <div className="pointer-events-auto flex items-center justify-between border border-[var(--cp-cyan)] bg-[rgba(0,240,255,0.15)] px-2 py-1 text-xs hud-label text-[var(--cp-cyan)]">
            <span>// CLIQUE NO MAPA PARA POSICIONAR O POI DO CANAL</span>
            <button type="button" onClick={cancelPoiCoordPick} aria-label="Cancelar">
              <X size={12} />
            </button>
          </div>
        )}
        {trampoCoordPick && (
          <div className="pointer-events-auto flex items-center justify-between border border-[var(--cp-yellow)] bg-[rgba(252,238,10,0.15)] px-2 py-1 text-xs hud-label text-[var(--cp-yellow)]">
            <span>// CLIQUE NO MAPA PARA POSICIONAR O TRAMPO DO CANAL</span>
            <button type="button" onClick={cancelTrampoCoordPick} aria-label="Cancelar">
              <X size={12} />
            </button>
          </div>
        )}
        {routeDraftMeta && (
          <div className="pointer-events-auto flex flex-wrap items-center justify-between gap-2 border border-[var(--cp-cyan)] bg-[rgba(0,240,255,0.15)] px-2 py-1 text-xs hud-label text-[var(--cp-cyan)]">
            <span>
              // TRAÇANDO {routeTypeMeta(routeDraftMeta.tipo).nome.toUpperCase()} ·{" "}
              {routeDraftMeta.nome.toUpperCase()} · {routeDraftPoints.length} PONTO(S)
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                className="border border-[var(--cp-cyan)]/60 px-1.5 disabled:opacity-30"
                disabled={routeDraftPoints.length === 0}
                onClick={undoRoutePoint}
              >
                DESFAZER
              </button>
              <button
                type="button"
                className="border border-[var(--cp-cyan)] bg-[rgba(0,240,255,0.18)] px-1.5 disabled:opacity-30"
                disabled={routeDraftPoints.length < 2}
                onClick={() => finishRouteDrawing()}
              >
                FINALIZAR ({routeDraftPoints.length})
              </button>
              <button
                type="button"
                onClick={cancelRouteDrawing}
                aria-label="Cancelar traçado de rota"
              >
                <X size={12} />
              </button>
            </div>
          </div>
        )}
        {rangeWarning && (
          <div className="pointer-events-none border border-[var(--cp-yellow)] bg-[rgba(252,238,10,0.14)] px-2 py-1 text-xs hud-label text-[var(--cp-yellow)]">
            // {rangeWarning} · POA · VIAMÃO · CANOAS · ALVORADA · GUAÍBA
          </div>
        )}
      </div>

      {/* PAINEL DE MISSÃO DO CANAL (FLAVOR ONLY) */}
      {selectedMission &&
        !routeOpen &&
        !territoryForm &&
        !selectedPoi &&
        !selectedTrampo &&
        !selectedRoute && (
        <div className="absolute inset-x-2 bottom-[76px] z-20 max-h-[55%] overflow-y-auto">
          <HudPanel brackets elevated label="// MISSÃO DO CANAL" code="FLAVOR.ONLY">
            <div className="p-3">
              <div className="mb-2 flex items-start justify-between gap-2">
                <h2 className="hud-label text-base text-white">{selectedMission.titulo}</h2>
                <button
                  type="button"
                  className="text-[var(--cp-dim)] hover:text-white"
                  onClick={() => setSelectedMission(null)}
                  aria-label="Fechar painel"
                >
                  <X size={15} />
                </button>
              </div>
              <p className="mb-2 text-[10px] hud-label text-[var(--cp-red)]">
                {selectedMission.coords
                  ? `${metroCityAt(selectedMission.coords) ?? "POA-METRO"} · ${selectedMission.coords[1].toFixed(4)}, ${selectedMission.coords[0].toFixed(4)}`
                  : "MISSÃO DO CANAL"}
              </p>
              <p className="mb-3 text-sm leading-snug text-[var(--cp-text)]/90">
                {selectedMission.flavor}
              </p>
              <div className="flex flex-wrap gap-2">
                {isCanal && (
                  <button
                    type="button"
                    className="hud-btn text-xs"
                    onClick={() => {
                      updateMissionStatus(
                        selectedMission.id,
                        selectedMission.status === "concluida" ? "ativa" : "concluida"
                      );
                      setSelectedMission(null);
                    }}
                  >
                    {selectedMission.status === "concluida" ? "REABRIR MISSÃO" : "CONCLUIR MISSÃO"}
                  </button>
                )}
                <button
                  type="button"
                  className="hud-btn text-xs"
                  onClick={() => setSelectedMission(null)}
                >
                  FECHAR
                </button>
              </div>
            </div>
          </HudPanel>
        </div>
      )}

      {/* PAINEL DE POI DO CANAL */}
      {selectedPoi &&
        !routeOpen &&
        !territoryForm &&
        !selectedMission &&
        !selectedTrampo &&
        !selectedRoute && (
          <div className="absolute inset-x-2 bottom-[76px] z-20 max-h-[55%] overflow-y-auto">
            <HudPanel brackets elevated label="// POI DO CANAL" code="CANAL.POI">
              <div className="p-3">
                <div className="mb-2 flex items-start gap-2">
                  <span
                    className="flex h-9 w-9 shrink-0 items-center justify-center border text-xl leading-none"
                    style={{
                      borderColor: poiIconMeta(selectedPoi.icone).cor,
                      color: poiIconMeta(selectedPoi.icone).cor,
                    }}
                    aria-hidden
                  >
                    {poiIconMeta(selectedPoi.icone).simbolo}
                  </span>
                  <div className="min-w-0 flex-1">
                    <h2 className="hud-label text-base leading-tight text-white">
                      {selectedPoi.nome}
                    </h2>
                    <p className="text-[10px] hud-label text-[var(--cp-dim)]">
                      {poiIconMeta(selectedPoi.icone).nome.toUpperCase()} ·{" "}
                      {metroCityAt(selectedPoi.coords) ?? "POA-METRO"} ·{" "}
                      {selectedPoi.coords[1].toFixed(4)}, {selectedPoi.coords[0].toFixed(4)}
                    </p>
                  </div>
                  <button
                    type="button"
                    className="text-[var(--cp-dim)] hover:text-white"
                    onClick={() => setSelectedPoiId(null)}
                    aria-label="Fechar painel"
                  >
                    <X size={15} />
                  </button>
                </div>

                {selectedPoi.descricao && (
                  <p className="mb-3 text-sm leading-snug text-[var(--cp-text)]/90">
                    {selectedPoi.descricao}
                  </p>
                )}

                <div className="border-t border-[var(--cp-line)] pt-2">
                  <span className="hud-label block text-[10px] text-[var(--cp-cyan)]">
                    TRAMPOS VINCULADOS ({selectedPoiTrampos.length})
                  </span>
                  {selectedPoiTrampos.length === 0 && (
                    <p className="mt-1 text-xs text-[var(--cp-dim)]">
                      NENHUM TRAMPO VINCULADO A ESTE POI
                    </p>
                  )}
                  <div className="mt-1.5 space-y-2">
                    {selectedPoiTrampos.map((t) => {
                      const acceptor = t.aceitoPor
                        ? session?.players.find((p) => p.id === t.aceitoPor)
                        : undefined;
                      return (
                        <div key={t.id} className="border border-[var(--cp-line)] p-2">
                          <div className="flex items-start justify-between gap-2">
                            <p className="hud-label text-sm text-white">{t.titulo}</p>
                            <span
                              className="hud-tag shrink-0"
                              style={{
                                borderColor: TRAMPO_COLOR[t.status],
                                color: TRAMPO_COLOR[t.status],
                              }}
                            >
                              {TRAMPO_LABEL[t.status]}
                            </span>
                          </div>
                          <p className="num mt-0.5 text-xs text-[var(--cp-red)]">
                            €$ {t.pagamentoEddies.toLocaleString("pt-BR")}
                            <span className="ml-2 inline-flex align-middle">
                              {Array.from({ length: 5 }, (_, i) => (
                                <span
                                  key={i}
                                  className="ml-0.5 inline-block h-2 w-1.5"
                                  style={{
                                    backgroundColor:
                                      i < t.nivelAmeaca
                                        ? "var(--cp-yellow)"
                                        : "rgba(255,255,255,0.12)",
                                  }}
                                />
                              ))}
                            </span>
                          </p>
                          <p className="mt-1 text-xs text-[var(--cp-text)]/90">{t.briefing}</p>
                          {acceptor && t.status !== "disponivel" && (
                            <p className="mt-1 text-[10px] hud-label text-[var(--cp-dim)]">
                              ACEITO POR {acceptor.nome.toUpperCase()}
                            </p>
                          )}
                          <div className="mt-1.5 flex flex-wrap gap-1">
                            {isCanal && (
                              <select
                                className="hud-input w-auto py-0.5 text-[10px]"
                                value={t.status}
                                onChange={(e) =>
                                  updateTrampoStatus(
                                    t.id,
                                    e.target.value as CanalTrampo["status"]
                                  )
                                }
                                aria-label={`Status de ${t.titulo}`}
                              >
                                {Object.entries(TRAMPO_LABEL).map(([key, label]) => (
                                  <option key={key} value={key}>
                                    {label}
                                  </option>
                                ))}
                              </select>
                            )}
                            {!isCanal && t.status === "disponivel" && (
                              <button
                                type="button"
                                className="hud-btn hud-btn-primary text-xs"
                                onClick={() => acceptTrampo(t.id)}
                              >
                                <Check size={12} /> ACEITAR TRAMPO
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap gap-2">
                  <button
                    type="button"
                    className="hud-btn text-xs"
                    onClick={() => setSelectedPoiId(null)}
                  >
                    FECHAR
                  </button>
                </div>
              </div>
            </HudPanel>
          </div>
        )}

      {/* PAINEL DE TRAMPO DO CANAL (SEM POI) */}
      {selectedTrampo &&
        !routeOpen &&
        !territoryForm &&
        !selectedMission &&
        !selectedPoi &&
        !selectedRoute && (
          <div className="absolute inset-x-2 bottom-[76px] z-20 max-h-[55%] overflow-y-auto">
            <HudPanel brackets elevated label="// TRAMPO DO CANAL" code="CANAL.JOB">
              <div className="p-3">
                <div className="mb-2 flex items-start justify-between gap-2">
                  <h2 className="hud-label text-base text-white">{selectedTrampo.titulo}</h2>
                  <button
                    type="button"
                    className="text-[var(--cp-dim)] hover:text-white"
                    onClick={() => setSelectedTrampoId(null)}
                    aria-label="Fechar painel"
                  >
                    <X size={15} />
                  </button>
                </div>
                <div className="mb-2 flex flex-wrap items-center gap-2">
                  <span
                    className="hud-tag"
                    style={{
                      borderColor: TRAMPO_COLOR[selectedTrampo.status],
                      color: TRAMPO_COLOR[selectedTrampo.status],
                    }}
                  >
                    {TRAMPO_LABEL[selectedTrampo.status]}
                  </span>
                  <span className="num text-sm text-[var(--cp-red)]">
                    €$ {selectedTrampo.pagamentoEddies.toLocaleString("pt-BR")}
                  </span>
                  <span className="flex items-center gap-1 text-[10px] hud-label text-[var(--cp-dim)]">
                    AMEAÇA
                    {Array.from({ length: 5 }, (_, i) => (
                      <span
                        key={i}
                        className="inline-block h-2 w-1.5"
                        style={{
                          backgroundColor:
                            i < selectedTrampo.nivelAmeaca
                              ? "var(--cp-yellow)"
                              : "rgba(255,255,255,0.12)",
                        }}
                      />
                    ))}
                  </span>
                </div>
                {selectedTrampo.coords && (
                  <p className="mb-2 text-[10px] hud-label text-[var(--cp-dim)]">
                    {metroCityAt(selectedTrampo.coords) ?? "POA-METRO"} ·{" "}
                    {selectedTrampo.coords[1].toFixed(4)},{" "}
                    {selectedTrampo.coords[0].toFixed(4)}
                  </p>
                )}
                <p className="mb-3 text-sm leading-snug text-[var(--cp-text)]/90">
                  {selectedTrampo.briefing}
                </p>
                {selectedTrampo.aceitoPor && selectedTrampo.status !== "disponivel" && (
                  <p className="mb-2 text-[10px] hud-label text-[var(--cp-dim)]">
                    ACEITO POR{" "}
                    {(
                      session?.players.find((p) => p.id === selectedTrampo.aceitoPor)
                        ?.nome ?? "AGENTE"
                    ).toUpperCase()}
                  </p>
                )}
                <div className="flex flex-wrap gap-2">
                  {isCanal && (
                    <select
                      className="hud-input w-auto py-0.5 text-xs"
                      value={selectedTrampo.status}
                      onChange={(e) =>
                        updateTrampoStatus(
                          selectedTrampo.id,
                          e.target.value as CanalTrampo["status"]
                        )
                      }
                      aria-label="Status do trampo"
                    >
                      {Object.entries(TRAMPO_LABEL).map(([key, label]) => (
                        <option key={key} value={key}>
                          {label}
                        </option>
                      ))}
                    </select>
                  )}
                  {!isCanal && selectedTrampo.status === "disponivel" && (
                    <button
                      type="button"
                      className="hud-btn hud-btn-primary text-xs"
                      onClick={() => acceptTrampo(selectedTrampo.id)}
                    >
                      <Check size={12} /> ACEITAR TRAMPO
                    </button>
                  )}
                  <button
                    type="button"
                    className="hud-btn text-xs"
                    onClick={() => setSelectedTrampoId(null)}
                  >
                    FECHAR
                  </button>
                </div>
              </div>
            </HudPanel>
          </div>
        )}

      {/* PAINEL DE ROTA DO CANAL */}
      {selectedRoute &&
        !routeOpen &&
        !territoryForm &&
        !selectedMission &&
        !selectedPoi &&
        !selectedTrampo && (
          <div className="absolute inset-x-2 bottom-[76px] z-20 max-h-[55%] overflow-y-auto">
            <HudPanel brackets elevated label="// ROTA DO CANAL" code="CANAL.RTE">
              <div className="p-3">
                <div className="mb-2 flex items-start gap-2">
                  <span
                    className="flex h-9 w-9 shrink-0 items-center justify-center border text-xl leading-none"
                    style={{
                      borderColor: routeTypeMeta(selectedRoute.tipo).cor,
                      color: routeTypeMeta(selectedRoute.tipo).cor,
                    }}
                    aria-hidden
                  >
                    {routeTypeMeta(selectedRoute.tipo).simbolo}
                  </span>
                  <div className="min-w-0 flex-1">
                    <h2 className="hud-label text-base leading-tight text-white">
                      {selectedRoute.nome}
                    </h2>
                    <p className="text-[10px] hud-label text-[var(--cp-dim)]">
                      {routeTypeMeta(selectedRoute.tipo).nome.toUpperCase()} ·{" "}
                      {selectedRoute.pontos.length} PONTOS ·{" "}
                      {selectedRoute.ativa ? "ATIVA" : "INATIVA"}
                    </p>
                  </div>
                  <button
                    type="button"
                    className="text-[var(--cp-dim)] hover:text-white"
                    onClick={() => setSelectedRouteId(null)}
                    aria-label="Fechar painel"
                  >
                    <X size={15} />
                  </button>
                </div>
                {selectedRoute.descricao && (
                  <p className="mb-3 text-sm leading-snug text-[var(--cp-text)]/90">
                    {selectedRoute.descricao}
                  </p>
                )}
                <p className="mb-3 text-[10px] hud-label text-[var(--cp-dim)]">
                  {routeTypeMeta(selectedRoute.tipo).descricao}
                </p>
                <button
                  type="button"
                  className="hud-btn text-xs"
                  onClick={() => setSelectedRouteId(null)}
                >
                  FECHAR
                </button>
              </div>
            </HudPanel>
          </div>
        )}

      {/* PAINEL DE ROTA */}
      {routeOpen &&
        !territoryForm &&
        !selectedMission &&
        !selectedPoi &&
        !selectedTrampo &&
        !selectedRoute && (
        <div
          id="netnav-route-panel"
          className="absolute inset-x-2 bottom-[76px] z-20 max-h-[68%] overflow-y-auto"
        >
          <HudPanel brackets elevated label="// TRAÇAR ROTA" code="OSRM.POA">
            <div className={routeMinimized ? "px-3 py-2" : "space-y-2.5 p-3"}>
              <div className="flex items-center justify-between gap-2">
                <span className="hud-label flex min-w-0 items-center gap-1.5 text-sm text-[var(--cp-red)]">
                  ROTA
                  {routeMinimized && (
                    <span className="hud-label max-w-[150px] truncate text-[10px] text-[var(--cp-dim)]">
                      {route
                        ? `${route.distanceKm.toFixed(1)} KM · ~${Math.round(route.durationMin)} MIN`
                        : origin || destination
                          ? "EM EDIÇÃO"
                          : "MINIMIZADA"}
                    </span>
                  )}
                </span>
                <div className="flex shrink-0 items-center gap-1.5">
                  {(origin || destination || route) && !routeMinimized && (
                    <button
                      type="button"
                      className="hud-label text-[10px] text-[var(--cp-dim)] hover:text-[var(--cp-yellow)]"
                      onClick={() => {
                        setOrigin(null);
                        setDestination(null);
                        setRoute(null);
                        setRouteError(null);
                      }}
                    >
                      LIMPAR
                    </button>
                  )}
                  <button
                    type="button"
                    className="flex h-6 w-6 items-center justify-center border border-[var(--cp-line)] text-[var(--cp-dim)] hover:border-[var(--cp-cyan)] hover:text-[var(--cp-cyan)]"
                    onClick={() => setRouteMinimized((v) => !v)}
                    aria-label={routeMinimized ? "Expandir menu de rota" : "Minimizar menu de rota"}
                    aria-expanded={!routeMinimized}
                    title={routeMinimized ? "Expandir rota" : "Reduzir menu de rota"}
                  >
                    {routeMinimized ? <Maximize2 size={12} /> : <Minimize2 size={12} />}
                  </button>
                  <button
                    type="button"
                    className="flex h-6 w-6 items-center justify-center text-[var(--cp-dim)] hover:text-white"
                    onClick={() => setRouteOpen(false)}
                    aria-label="Fechar rota"
                  >
                    <X size={15} />
                  </button>
                </div>
              </div>

              {!routeMinimized && (
                <>
              <form onSubmit={handleSearch} className="flex gap-1.5">
                <div className="relative flex-1">
                  <Search size={13} className="absolute left-2 top-2.5 text-[var(--cp-dim)]" />
                  <input
                    className="hud-input pl-7 text-sm"
                    placeholder="Buscar endereço no RS..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                </div>
                <button type="submit" className="hud-btn px-2 text-xs" disabled={searching}>
                  {searching ? "..." : "BUSCAR"}
                </button>
              </form>
              {searchResults.length > 0 && (
                <div className="max-h-28 space-y-1 overflow-y-auto border border-[var(--cp-line)] p-1.5">
                  {searchResults.map((res, i) => (
                    <div key={i} className="flex items-center justify-between gap-1 text-xs">
                      <span className="truncate">{res.label}</span>
                      <div className="flex shrink-0 gap-1">
                        <button
                          type="button"
                          className="hud-tag border-[var(--cp-red)] text-[var(--cp-red)]"
                          onClick={() => {
                            selectAs(res, "origin");
                            setSearchResults([]);
                          }}
                        >
                          ORIGEM
                        </button>
                        <button
                          type="button"
                          className="hud-tag border-[var(--cp-cyan)] text-[var(--cp-cyan)]"
                          onClick={() => {
                            selectAs(res, "destination");
                            setSearchResults([]);
                          }}
                        >
                          DESTINO
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  className={`hud-btn text-[10px] ${
                    clickMode === "pick-origin" ? "border-[var(--cp-red)] text-[var(--cp-red)]" : ""
                  }`}
                  onClick={() => setClickMode(clickMode === "pick-origin" ? "none" : "pick-origin")}
                >
                  <MapPin size={11} /> ORIGEM NO MAPA
                </button>
                <button
                  type="button"
                  className={`hud-btn text-[10px] ${
                    clickMode === "pick-destination"
                      ? "border-[var(--cp-cyan)] text-[var(--cp-cyan)]"
                      : ""
                  }`}
                  onClick={() =>
                    setClickMode(clickMode === "pick-destination" ? "none" : "pick-destination")
                  }
                >
                  <MapPin size={11} /> DESTINO NO MAPA
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="border border-[var(--cp-line)] p-2">
                  <span className="hud-label text-[10px] text-[var(--cp-red)]">ORIGEM</span>
                  <p className="truncate text-white">{origin?.label ?? "— SELECIONE —"}</p>
                </div>
                <div className="border border-[var(--cp-line)] p-2">
                  <span className="hud-label text-[10px] text-[var(--cp-cyan)]">DESTINO</span>
                  <p className="truncate text-white">{destination?.label ?? "— SELECIONE —"}</p>
                </div>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {(["A pé", "Carro/Moto", "Transporte Corp"] as TravelMode[]).map((m) => (
                  <button
                    key={m}
                    type="button"
                    className={`hud-tag ${
                      travelMode === m
                        ? "border-[var(--cp-red)] text-[var(--cp-red)]"
                        : "text-[var(--cp-dim)]"
                    }`}
                    onClick={() => changeMode(m)}
                  >
                    {m}
                  </button>
                ))}
              </div>

              <button
                type="button"
                className="hud-btn hud-btn-primary w-full text-xs"
                disabled={!origin || !destination || routeLoading}
                onClick={() =>
                  origin && destination && void computeRoute(origin, destination, travelMode)
                }
              >
                <Crosshair size={13} /> {routeLoading ? "CALCULANDO..." : "CALCULAR ROTA"}
              </button>

              {routeError && (
                <p className="text-[10px] hud-label text-[var(--cp-red)]">{routeError}</p>
              )}
              {route && (
                <div className="border border-[var(--cp-cyan)]/50 bg-[rgba(0,240,255,0.06)] p-2.5">
                  <div className="flex items-center justify-between text-sm">
                    <span className="num text-[var(--cp-cyan)]">
                      {route.distanceKm.toFixed(1)} KM
                    </span>
                    <span className="num font-bold text-white">
                      ~{Math.round(route.durationMin)} MIN
                    </span>
                    <span className="hud-label text-[10px] text-[var(--cp-dim)]">
                      {route.mode}
                    </span>
                  </div>
                  {route.crossedHighRisk.length > 0 && (
                    <p className="mt-2 border-t border-[var(--cp-yellow)]/40 pt-1.5 text-xs text-[var(--cp-yellow)]">
                      ⚠ ROTA CRUZA ZONA DE AMEAÇA ≥ 4: {route.crossedHighRisk.join(", ")}
                    </p>
                  )}
                </div>
              )}
              <p className="text-[10px] text-[var(--cp-dim)]">
                // Clique no mapa ou busque um endereço para definir origem e destino.
              </p>
                </>
              )}
            </div>
          </HudPanel>
        </div>
      )}

      {/* FORMULÁRIO DE TERRITÓRIO (GM) */}
      {territoryForm && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-black/65 p-3 backdrop-blur-sm">
          <HudPanel brackets elevated label="// GM · NOVO TERRITÓRIO" code="GEO.POLY" className="w-full max-w-sm">
            <form onSubmit={saveTerritoryForm} className="space-y-2 p-3">
              <label className="block">
                <span className="hud-label text-[10px] text-[var(--cp-dim)]">NOME</span>
                <input
                  required
                  className="hud-input"
                  value={territoryForm.nome}
                  onChange={(e) => setTerritoryForm({ ...territoryForm, nome: e.target.value })}
                />
              </label>
              <div className="grid grid-cols-2 gap-2">
                <label className="block">
                  <span className="hud-label text-[10px] text-[var(--cp-dim)]">FACÇÃO</span>
                  <input
                    className="hud-input"
                    value={territoryForm.faccao}
                    onChange={(e) => setTerritoryForm({ ...territoryForm, faccao: e.target.value })}
                  />
                </label>
                <label className="block">
                  <span className="hud-label text-[10px] text-[var(--cp-dim)]">COR</span>
                  <input
                    type="color"
                    className="h-8 w-full border border-[var(--cp-line)] bg-transparent"
                    value={territoryForm.corHex}
                    onChange={(e) => setTerritoryForm({ ...territoryForm, corHex: e.target.value })}
                  />
                </label>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <label className="block">
                  <span className="hud-label text-[10px] text-[var(--cp-dim)]">AMEAÇA (1-5)</span>
                  <input
                    type="number"
                    min={1}
                    max={5}
                    className="hud-input num"
                    value={territoryForm.nivelPerigo}
                    onChange={(e) =>
                      setTerritoryForm({
                        ...territoryForm,
                        nivelPerigo: Math.max(1, Math.min(5, Number(e.target.value) || 1)),
                      })
                    }
                  />
                </label>
                <label className="block">
                  <span className="hud-label text-[10px] text-[var(--cp-dim)]">CONTROLE %</span>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    className="hud-input num"
                    value={territoryForm.controlePercentual}
                    onChange={(e) =>
                      setTerritoryForm({
                        ...territoryForm,
                        controlePercentual: Math.max(0, Math.min(100, Number(e.target.value) || 0)),
                      })
                    }
                  />
                </label>
              </div>
              <label className="block">
                <span className="hud-label text-[10px] text-[var(--cp-dim)]">DESCRIÇÃO</span>
                <textarea
                  rows={2}
                  className="hud-input resize-none"
                  value={territoryForm.descricao}
                  onChange={(e) => setTerritoryForm({ ...territoryForm, descricao: e.target.value })}
                />
              </label>
              <div className="flex gap-2 pt-1">
                <button type="submit" className="hud-btn hud-btn-primary flex-1">
                  SALVAR TERRITÓRIO
                </button>
                <button type="button" className="hud-btn" onClick={() => setTerritoryForm(null)}>
                  CANCELAR
                </button>
              </div>
            </form>
          </HudPanel>
        </div>
      )}
    </div>
  );
}
