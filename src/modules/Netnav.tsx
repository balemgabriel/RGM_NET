"use client";

import * as maplibregl from "maplibre-gl";
import { Crosshair, Layers, MapPin, Navigation, Search, Trash2, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { HudPanel } from "@/components/HudPanel";
import { SegmentedBar } from "@/components/SegmentedBar";
import { useAgent } from "@/context/AgentContext";
import { useCanal } from "@/context/CanalContext";
import {
  METRO_BOUNDS,
  METRO_CITIES,
  METRO_OUTSIDE_MASK,
  isInMetroRange,
  metroCityAt,
} from "@/data/metro-range";
import { haversineKm, routeCrossesTerritories } from "@/lib/geo";
import type { RouteInfo, Territory, TravelMode } from "@/types/map";
import type { CanalMission } from "@/types/session";

const MAP_STYLE = "https://tiles.openfreemap.org/styles/dark";
const CENTER: [number, number] = [-51.2177, -30.0346];
const EMPTY_FC = { type: "FeatureCollection" as const, features: [] };

type LngLat = [number, number];
type Waypoint = { coords: LngLat; label: string };
type ClickMode =
  | "none"
  | "draw-territory"
  | "pick-origin"
  | "pick-destination";

const MODE_FACTOR: Record<TravelMode, number> = {
  "A pé": 3.2,
  "Carro/Moto": 1,
  "Transporte Corp": 0.75,
};

/**
 * Estilização base 100% vermelha: apenas fundo, água, ruas e contorno das casas.
 * Rótulos, parques, ferrovias e demais ruído do provedor são ocultados.
 */
function applyRedBaseStyle(map: maplibregl.Map) {
  const set = (id: string, prop: string, value: unknown) => {
    if (!map.getLayer(id)) return;
    try {
      (map.setPaintProperty as (id: string, prop: string, value: unknown) => void)(
        id,
        prop,
        value
      );
    } catch {
      // Propriedade inexistente no layer do estilo base.
    }
  };
  const hide = (id: string) => {
    if (map.getLayer(id)) map.setLayoutProperty(id, "visibility", "none");
  };

  // Fundo e água em tons escuros avermelhados
  set("background", "background-color", "#08090d");
  set("water", "fill-color", "#15060b");
  set("waterway", "line-color", "#15060b");

  // Casas / edifícios: preenchimento escuro + contorno vermelho
  if (map.getLayer("building")) {
    map.setLayerZoomRange("building", 10, 22);
    set("building", "fill-color", "#220912");
    set("building", "fill-outline-color", "rgba(255, 0, 60, 0.45)");
    set("building", "fill-opacity", 0.85);
  }

  // Malha viária em tons de vermelho
  set("highway_motorway_inner", "line-color", "#ff003c");
  set("highway_motorway_inner", "line-opacity", 0.9);
  set("highway_motorway_casing", "line-color", "#3a0815");
  set("highway_major_inner", "line-color", "#ff003c");
  set("highway_major_inner", "line-opacity", 0.6);
  set("highway_major_casing", "line-color", "#2c0711");

  for (const id of [
    "highway_minor",
    "highway_major_subtle",
    "highway_motorway_subtle",
    "highway_path",
    "road_pier",
  ]) {
    set(id, "line-color", "#7a1830");
    set(id, "line-opacity", 0.8);
  }

  // Remove rótulos, parques, ferrovias, fronteiras e ícones do provedor
  for (const layer of map.getStyle().layers ?? []) {
    if (layer.type === "symbol") hide(layer.id);
    if (/landuse|landcover|railway|aeroway|boundary|road_area/.test(layer.id)) {
      hide(layer.id);
    }
  }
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
    deleteTerritory,
  } = useAgent();
  const {
    session,
    isCanal,
    missionCoordPick,
    cancelMissionCoordPick,
    completeMissionCoordPick,
    updateMissionStatus,
  } = useCanal();

  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const waypointMarkersRef = useRef<maplibregl.Marker[]>([]);
  const missionMarkersRef = useRef<maplibregl.Marker[]>([]);
  const clickModeRef = useRef<ClickMode>("none");
  const drawnPointsRef = useRef<LngLat[]>([]);
  const clickHandlerRef = useRef<
    (coords: LngLat, mode: ClickMode, point: maplibregl.PointLike) => void
  >(() => {});

  const [mapReady, setMapReady] = useState(false);
  const [showTerritories, setShowTerritories] = useState(false);
  const [selectedTerritory, setSelectedTerritory] = useState<Territory | null>(null);
  const [routeOpen, setRouteOpen] = useState(false);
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

  clickModeRef.current = clickMode;
  drawnPointsRef.current = drawnPoints;

  // Inicialização do MapLibre
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;
    // O worker ESM precisa ser servido explicitamente sob o bundler do Next.js.
    // Cache-buster por montagem: evita que um 304 do worker module trave a inicialização.
    maplibregl.setWorkerUrl(
      `/maplibre-gl-worker.mjs?v=6.23.2&b=${Date.now().toString(36)}`
    );
    const map = new maplibregl.Map({
      container: containerRef.current,
      style: MAP_STYLE,
      center: CENTER,
      zoom: 13,
      maxBounds: [
        [METRO_BOUNDS[0][0] - 0.015, METRO_BOUNDS[0][1] - 0.015],
        [METRO_BOUNDS[1][0] + 0.015, METRO_BOUNDS[1][1] + 0.015],
      ],
      attributionControl: false,
    });
    mapRef.current = map;
    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), "top-right");
    map.addControl(new maplibregl.AttributionControl({ compact: true }), "bottom-right");

    let ready = false;

    const setupMap = () => {
      if (ready || mapRef.current !== map || !map.isStyleLoaded()) return;
      ready = true;
      window.clearInterval(fallbackTimer);
      applyRedBaseStyle(map);

      // Máscara de range: fora dos 5 municípios o sinal do mapa desaparece.
      map.addSource("metro-outside", { type: "geojson", data: METRO_OUTSIDE_MASK });
      map.addLayer({
        id: "metro-outside-mask",
        type: "fill",
        source: "metro-outside",
        paint: { "fill-color": "#050608", "fill-opacity": 1 },
      });
      map.addSource("metro-cities", {
        type: "geojson",
        data: {
          type: "FeatureCollection",
          features: METRO_CITIES.map((city) => ({
            type: "Feature",
            properties: { nome: city.nome },
            geometry: city.geometry,
          })),
        },
      });
      map.addLayer({
        id: "metro-boundary",
        type: "line",
        source: "metro-cities",
        paint: {
          "line-color": "#ff003c",
          "line-opacity": 0.45,
          "line-width": 1.5,
          "line-dasharray": [3, 2],
        },
      });
      for (const city of METRO_CITIES) {
        new maplibregl.Marker({
          element: makeCityLabelElement(city.nome),
          anchor: "center",
        })
          .setLngLat(ringCenter(city.geometry.coordinates[0]))
          .addTo(map);
      }

      map.addSource("territories", { type: "geojson", data: EMPTY_FC });
      map.addLayer({
        id: "territories-fill",
        type: "fill",
        source: "territories",
        layout: { visibility: "none" },
        paint: { "fill-color": ["get", "corHex"], "fill-opacity": 0.18 },
      });
      map.addLayer({
        id: "territories-line",
        type: "line",
        source: "territories",
        layout: { visibility: "none" },
        paint: { "line-color": ["get", "corHex"], "line-width": 2 },
      });
      map.addSource("route", { type: "geojson", data: EMPTY_FC });
      map.addLayer({
        id: "route-line",
        type: "line",
        source: "route",
        paint: { "line-color": "#00f0ff", "line-width": 4, "line-blur": 1 },
      });
      map.addSource("draft", { type: "geojson", data: EMPTY_FC });
      map.addLayer({
        id: "draft-line",
        type: "line",
        source: "draft",
        paint: { "line-color": "#fcee0a", "line-width": 2, "line-dasharray": [2, 2] },
      });
      map.addLayer({
        id: "draft-points",
        type: "circle",
        source: "draft",
        paint: { "circle-radius": 4, "circle-color": "#fcee0a" },
      });
      setMapReady(true);
      map.resize();
      map.triggerRepaint();
    };

    // Em abas ocultas o requestAnimationFrame pode ficar suspenso; o evento
    // "load" do MapLibre nasce dentro do render loop. Se o estilo já carregou,
    // aplicamos as camadas mesmo sem frame, e o resize/visibility retoma o loop.
    const fallbackTimer = window.setInterval(() => {
      if (ready || mapRef.current !== map) return;
      if (map.isStyleLoaded()) setupMap();
    }, 800);

    map.on("load", setupMap);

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
      map.remove();
      mapRef.current = null;
    };
  }, []);

  // Sincroniza territórios
  useEffect(() => {
    if (!mapReady || !mapRef.current) return;
    const src = mapRef.current.getSource("territories") as maplibregl.GeoJSONSource | undefined;
    src?.setData({
      type: "FeatureCollection",
      features: state.territories.map((t) => ({
        type: "Feature",
        id: t.id,
        properties: { id: t.id, corHex: t.corHex, nome: t.nome },
        geometry: t.geometry,
      })),
    });
  }, [state.territories, mapReady]);

  // Alterna visibilidade da camada de territórios
  useEffect(() => {
    const map = mapRef.current;
    if (!mapReady || !map) return;
    for (const id of ["territories-fill", "territories-line"]) {
      if (map.getLayer(id)) {
        map.setLayoutProperty(id, "visibility", showTerritories ? "visible" : "none");
      }
    }
  }, [showTerritories, mapReady]);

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
        setRouteOpen(false);
        setSelectedTerritory(null);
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
      setSelectedTerritory(null);
      setSelectedMission(null);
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
    setRouteOpen(true);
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
    setSelectedTerritory(null);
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
    const map = mapRef.current;
    if (mode !== "none" && !warnOutOfRange(coords)) return;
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
    if (map && showTerritories) {
      const hits = map.queryRenderedFeatures(point, { layers: ["territories-fill"] });
      const id = hits[0]?.properties?.id as string | undefined;
      const territory = state.territories.find((t) => t.id === id);
      if (territory) {
        setSelectedTerritory(territory);
        setSelectedMission(null);
        setRouteOpen(false);
        return;
      }
    }
    setSelectedTerritory(null);
    setSelectedMission(null);
  };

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

  return (
    <div className="relative h-full w-full overflow-hidden bg-[var(--cp-bg)]">
      <div ref={containerRef} className="absolute inset-0" />

      {/* BARRA SUPERIOR DO MAPA */}
      <div className="pointer-events-none absolute inset-x-2 top-2 z-10 space-y-2">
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
                setRouteOpen((v) => !v);
                setSelectedTerritory(null);
                setSelectedMission(null);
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
        {rangeWarning && (
          <div className="pointer-events-none border border-[var(--cp-yellow)] bg-[rgba(252,238,10,0.14)] px-2 py-1 text-xs hud-label text-[var(--cp-yellow)]">
            // {rangeWarning} · POA · VIAMÃO · CANOAS · ALVORADA · GUAÍBA
          </div>
        )}
      </div>

      {/* PAINEL DE MISSÃO DO CANAL (FLAVOR ONLY) */}
      {selectedMission && !routeOpen && !territoryForm && !selectedTerritory && (
        <div className="absolute inset-x-2 bottom-2 z-20 max-h-[55%] overflow-y-auto">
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

      {/* PAINEL DE TERRITÓRIO */}
      {selectedTerritory && !routeOpen && !territoryForm && (
        <div className="absolute inset-x-2 bottom-2 z-20 max-h-[55%] overflow-y-auto">
          <HudPanel brackets elevated label="// SCAN KIROSHI" code="POA-051">
            <div className="p-3">
              <div className="mb-2 flex items-start justify-between gap-2">
                <h2 className="hud-label text-base text-white">{selectedTerritory.nome}</h2>
                <button
                  type="button"
                  className="text-[var(--cp-dim)] hover:text-white"
                  onClick={() => setSelectedTerritory(null)}
                  aria-label="Fechar painel"
                >
                  <X size={15} />
                </button>
              </div>
              <div className="mb-2 flex items-center justify-between text-xs">
                <span className="hud-label" style={{ color: selectedTerritory.corHex }}>
                  {selectedTerritory.faccao}
                </span>
                <span className="hud-label text-[var(--cp-yellow)]">
                  AMEAÇA {selectedTerritory.nivelPerigo}/5
                </span>
              </div>
              <SegmentedBar
                value={selectedTerritory.controlePercentual}
                max={100}
                color="cyan"
                segments={20}
              />
              <p className="my-2 text-xs text-[var(--cp-dim)] num">
                CONTROLE: {selectedTerritory.controlePercentual}%
              </p>
              <p className="mb-3 text-sm text-[var(--cp-text)]/90">
                {selectedTerritory.descricao}
              </p>
              {gmMode && (
                <button
                  type="button"
                  className="hud-btn hud-btn-danger text-xs"
                  onClick={() => {
                    deleteTerritory(selectedTerritory.id);
                    setSelectedTerritory(null);
                  }}
                >
                  <Trash2 size={12} /> EXCLUIR TERRITÓRIO
                </button>
              )}
            </div>
          </HudPanel>
        </div>
      )}

      {/* PAINEL DE ROTA */}
      {routeOpen && !territoryForm && !selectedMission && (
        <div
          id="netnav-route-panel"
          className="absolute inset-x-2 bottom-2 z-20 max-h-[68%] overflow-y-auto"
        >
          <HudPanel brackets elevated label="// TRAÇAR ROTA" code="OSRM.POA">
            <div className="space-y-2.5 p-3">
              <div className="flex items-center justify-between">
                <span className="hud-label text-sm text-[var(--cp-red)]">ROTA</span>
                <div className="flex items-center gap-2">
                  {(origin || destination || route) && (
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
                    className="text-[var(--cp-dim)] hover:text-white"
                    onClick={() => setRouteOpen(false)}
                    aria-label="Fechar rota"
                  >
                    <X size={15} />
                  </button>
                </div>
              </div>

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
