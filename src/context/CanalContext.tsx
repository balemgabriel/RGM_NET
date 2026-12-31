"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import {
  createSession,
  deleteMissionFromStore,
  joinSession,
  leaveSession,
  mutateSessionInStore,
  readActive,
  readSessions,
  subscribeSessions,
  upsertMissionInStore,
} from "@/lib/session-store";
import type {
  CanalMission,
  CanalPlayer,
  CanalPoi,
  CanalRoute,
  CanalRouteType,
  CanalSession,
  CanalTrampo,
} from "@/types/session";

export interface RouteDraftMeta {
  nome: string;
  tipo: CanalRouteType;
  descricao: string;
}

interface CanalContextValue {
  session: CanalSession | null;
  playerId: string | null;
  player: CanalPlayer | null;
  isCanal: boolean;
  canalOpen: boolean;
  setCanalOpen: (open: boolean) => void;
  createCanal: (canalNome: string, agenteNome: string) => void;
  joinCanal: (code: string, agenteNome: string) => boolean;
  leaveCanal: () => void;

  // Missões (modelo antigo)
  saveMission: (mission: CanalMission) => void;
  deleteMission: (missionId: string) => void;
  updateMissionStatus: (missionId: string, status: CanalMission["status"]) => void;
  missionCoordPick: boolean;
  requestMissionCoordPick: () => void;
  cancelMissionCoordPick: () => void;
  pickedMissionCoords: [number, number] | null;
  completeMissionCoordPick: (coords: [number, number]) => void;

  // POIs
  savePoi: (poi: CanalPoi) => void;
  deletePoi: (poiId: string) => void;
  poiCoordPick: boolean;
  requestPoiCoordPick: () => void;
  cancelPoiCoordPick: () => void;
  pickedPoiCoords: [number, number] | null;
  completePoiCoordPick: (coords: [number, number]) => void;

  // Trampos
  saveTrampo: (trampo: CanalTrampo) => void;
  deleteTrampo: (trampoId: string) => void;
  updateTrampoStatus: (trampoId: string, status: CanalTrampo["status"]) => void;
  acceptTrampo: (trampoId: string) => void;
  trampoCoordPick: boolean;
  requestTrampoCoordPick: () => void;
  cancelTrampoCoordPick: () => void;
  pickedTrampoCoords: [number, number] | null;
  completeTrampoCoordPick: (coords: [number, number]) => void;

  // Rotas
  saveRoute: (route: CanalRoute) => void;
  deleteRoute: (routeId: string) => void;
  toggleRouteActive: (routeId: string) => void;
  routeDraftMeta: RouteDraftMeta | null;
  routeDraftPoints: [number, number][];
  routeDrawing: boolean;
  startRouteDrawing: (meta: RouteDraftMeta) => void;
  addRoutePoint: (coords: [number, number]) => void;
  undoRoutePoint: () => void;
  finishRouteDrawing: () => boolean;
  cancelRouteDrawing: () => void;
}

const CanalContext = createContext<CanalContextValue | null>(null);

function resetTransient(
  setMissionCoordPick: (v: boolean) => void,
  setPickedMissionCoords: (v: [number, number] | null) => void,
  setPoiCoordPick: (v: boolean) => void,
  setPickedPoiCoords: (v: [number, number] | null) => void,
  setTrampoCoordPick: (v: boolean) => void,
  setPickedTrampoCoords: (v: [number, number] | null) => void,
  setRouteDraftMeta: (v: RouteDraftMeta | null) => void,
  setRouteDraftPoints: (v: [number, number][]) => void
) {
  setMissionCoordPick(false);
  setPickedMissionCoords(null);
  setPoiCoordPick(false);
  setPickedPoiCoords(null);
  setTrampoCoordPick(false);
  setPickedTrampoCoords(null);
  setRouteDraftMeta(null);
  setRouteDraftPoints([]);
}

export function CanalProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<CanalSession | null>(null);
  const [playerId, setPlayerId] = useState<string | null>(null);
  const [canalOpen, setCanalOpen] = useState(false);

  const [missionCoordPick, setMissionCoordPick] = useState(false);
  const [pickedMissionCoords, setPickedMissionCoords] = useState<[number, number] | null>(null);

  const [poiCoordPick, setPoiCoordPick] = useState(false);
  const [pickedPoiCoords, setPickedPoiCoords] = useState<[number, number] | null>(null);

  const [trampoCoordPick, setTrampoCoordPick] = useState(false);
  const [pickedTrampoCoords, setPickedTrampoCoords] = useState<[number, number] | null>(null);

  const [routeDraftMeta, setRouteDraftMeta] = useState<RouteDraftMeta | null>(null);
  const [routeDraftPoints, setRouteDraftPoints] = useState<[number, number][]>([]);

  const refresh = useCallback(() => {
    const active = readActive();
    if (!active) {
      setSession(null);
      setPlayerId(null);
      return;
    }
    const found = readSessions()[active.code] ?? null;
    setSession(found);
    setPlayerId(found ? active.playerId : null);
  }, []);

  useEffect(() => {
    refresh();
    return subscribeSessions(refresh);
  }, [refresh]);

  const player = session?.players.find((p) => p.id === playerId) ?? null;
  const isCanal = Boolean(
    session && playerId && session.canalPlayerId === playerId && player?.isCanal
  );

  const clearTransient = useCallback(() => {
    resetTransient(
      setMissionCoordPick,
      setPickedMissionCoords,
      setPoiCoordPick,
      setPickedPoiCoords,
      setTrampoCoordPick,
      setPickedTrampoCoords,
      setRouteDraftMeta,
      setRouteDraftPoints
    );
  }, []);

  const createCanal = useCallback(
    (canalNome: string, agenteNome: string) => {
      createSession(canalNome, agenteNome);
      clearTransient();
      refresh();
      setCanalOpen(true);
    },
    [refresh, clearTransient]
  );

  const joinCanal = useCallback(
    (code: string, agenteNome: string) => {
      const ref = joinSession(code, agenteNome);
      if (!ref) return false;
      clearTransient();
      refresh();
      setCanalOpen(true);
      return true;
    },
    [refresh, clearTransient]
  );

  const leaveCanal = useCallback(() => {
    leaveSession();
    clearTransient();
    setCanalOpen(false);
    refresh();
  }, [refresh, clearTransient]);

  const saveMission = useCallback(
    (mission: CanalMission) => {
      if (!session || !isCanal || !playerId) return;
      upsertMissionInStore(session.code, {
        ...mission,
        createdBy: mission.createdBy || playerId,
        createdAt: mission.createdAt || Date.now(),
      });
      refresh();
    },
    [session, isCanal, playerId, refresh]
  );

  const deleteMission = useCallback(
    (missionId: string) => {
      if (!session || !isCanal) return;
      deleteMissionFromStore(session.code, missionId);
      refresh();
    },
    [session, isCanal, refresh]
  );

  const updateMissionStatus = useCallback(
    (missionId: string, status: CanalMission["status"]) => {
      if (!session || !isCanal) return;
      mutateSessionInStore(session.code, (s) => ({
        ...s,
        missions: s.missions.map((m) => (m.id === missionId ? { ...m, status } : m)),
      }));
      refresh();
    },
    [session, isCanal, refresh]
  );

  const requestMissionCoordPick = useCallback(() => {
    setPickedMissionCoords(null);
    setMissionCoordPick(true);
    setCanalOpen(false);
  }, []);

  const cancelMissionCoordPick = useCallback(() => {
    setMissionCoordPick(false);
    setCanalOpen(true);
  }, []);

  const completeMissionCoordPick = useCallback((coords: [number, number]) => {
    setPickedMissionCoords(coords);
    setMissionCoordPick(false);
    setCanalOpen(true);
  }, []);

  // ----------------------------- POIs -----------------------------
  const savePoi = useCallback(
    (poi: CanalPoi) => {
      if (!session || !isCanal || !playerId) return;
      const next: CanalPoi = {
        ...poi,
        criadoPor: poi.criadoPor || playerId,
        createdAt: poi.createdAt || Date.now(),
      };
      mutateSessionInStore(session.code, (s) => {
        const exists = (s.pois ?? []).some((p) => p.id === next.id);
        return {
          ...s,
          pois: exists
            ? (s.pois ?? []).map((p) => (p.id === next.id ? next : p))
            : [...(s.pois ?? []), next],
        };
      });
      refresh();
    },
    [session, isCanal, playerId, refresh]
  );

  const deletePoi = useCallback(
    (poiId: string) => {
      if (!session || !isCanal) return;
      mutateSessionInStore(session.code, (s) => ({
        ...s,
        pois: (s.pois ?? []).filter((p) => p.id !== poiId),
        trampos: (s.trampos ?? []).map((t) =>
          t.poiId === poiId ? { ...t, poiId: undefined } : t
        ),
      }));
      refresh();
    },
    [session, isCanal, refresh]
  );

  const requestPoiCoordPick = useCallback(() => {
    setPickedPoiCoords(null);
    setPoiCoordPick(true);
    setCanalOpen(false);
  }, []);

  const cancelPoiCoordPick = useCallback(() => {
    setPoiCoordPick(false);
    setCanalOpen(true);
  }, []);

  const completePoiCoordPick = useCallback((coords: [number, number]) => {
    setPickedPoiCoords(coords);
    setPoiCoordPick(false);
    setCanalOpen(true);
  }, []);

  // --------------------------- TRAMPOS ----------------------------
  const saveTrampo = useCallback(
    (trampo: CanalTrampo) => {
      if (!session || !isCanal || !playerId) return;
      const next: CanalTrampo = {
        ...trampo,
        criadoPor: trampo.criadoPor || playerId,
        createdAt: trampo.createdAt || Date.now(),
      };
      mutateSessionInStore(session.code, (s) => {
        const exists = (s.trampos ?? []).some((t) => t.id === next.id);
        return {
          ...s,
          trampos: exists
            ? (s.trampos ?? []).map((t) => (t.id === next.id ? next : t))
            : [...(s.trampos ?? []), next],
        };
      });
      refresh();
    },
    [session, isCanal, playerId, refresh]
  );

  const deleteTrampo = useCallback(
    (trampoId: string) => {
      if (!session || !isCanal) return;
      mutateSessionInStore(session.code, (s) => ({
        ...s,
        trampos: (s.trampos ?? []).filter((t) => t.id !== trampoId),
      }));
      refresh();
    },
    [session, isCanal, refresh]
  );

  const updateTrampoStatus = useCallback(
    (trampoId: string, status: CanalTrampo["status"]) => {
      if (!session || !isCanal) return;
      mutateSessionInStore(session.code, (s) => ({
        ...s,
        trampos: (s.trampos ?? []).map((t) =>
          t.id === trampoId
            ? {
                ...t,
                status,
                aceitoPor: status === "disponivel" ? undefined : t.aceitoPor,
              }
            : t
        ),
      }));
      refresh();
    },
    [session, isCanal, refresh]
  );

  const acceptTrampo = useCallback(
    (trampoId: string) => {
      if (!session || !playerId) return;
      mutateSessionInStore(session.code, (s) => ({
        ...s,
        trampos: (s.trampos ?? []).map((t) =>
          t.id === trampoId && t.status === "disponivel"
            ? { ...t, status: "ativa", aceitoPor: playerId }
            : t
        ),
      }));
      refresh();
    },
    [session, playerId, refresh]
  );

  const requestTrampoCoordPick = useCallback(() => {
    setPickedTrampoCoords(null);
    setTrampoCoordPick(true);
    setCanalOpen(false);
  }, []);

  const cancelTrampoCoordPick = useCallback(() => {
    setTrampoCoordPick(false);
    setCanalOpen(true);
  }, []);

  const completeTrampoCoordPick = useCallback((coords: [number, number]) => {
    setPickedTrampoCoords(coords);
    setTrampoCoordPick(false);
    setCanalOpen(true);
  }, []);

  // ---------------------------- ROTAS -----------------------------
  const saveRoute = useCallback(
    (route: CanalRoute) => {
      if (!session || !isCanal || !playerId) return;
      const next: CanalRoute = {
        ...route,
        criadoPor: route.criadoPor || playerId,
        createdAt: route.createdAt || Date.now(),
      };
      mutateSessionInStore(session.code, (s) => {
        const exists = (s.routes ?? []).some((r) => r.id === next.id);
        return {
          ...s,
          routes: exists
            ? (s.routes ?? []).map((r) => (r.id === next.id ? next : r))
            : [...(s.routes ?? []), next],
        };
      });
      refresh();
    },
    [session, isCanal, playerId, refresh]
  );

  const deleteRoute = useCallback(
    (routeId: string) => {
      if (!session || !isCanal) return;
      mutateSessionInStore(session.code, (s) => ({
        ...s,
        routes: (s.routes ?? []).filter((r) => r.id !== routeId),
      }));
      refresh();
    },
    [session, isCanal, refresh]
  );

  const toggleRouteActive = useCallback(
    (routeId: string) => {
      if (!session || !isCanal) return;
      mutateSessionInStore(session.code, (s) => ({
        ...s,
        routes: (s.routes ?? []).map((r) =>
          r.id === routeId ? { ...r, ativa: !r.ativa } : r
        ),
      }));
      refresh();
    },
    [session, isCanal, refresh]
  );

  const startRouteDrawing = useCallback(
    (meta: RouteDraftMeta) => {
      if (!session || !isCanal) return;
      setRouteDraftMeta({
        nome: meta.nome.trim() || "Rota",
        tipo: meta.tipo,
        descricao: meta.descricao.trim(),
      });
      setRouteDraftPoints([]);
      setMissionCoordPick(false);
      setPoiCoordPick(false);
      setTrampoCoordPick(false);
      setCanalOpen(false);
    },
    [session, isCanal]
  );

  const addRoutePoint = useCallback((coords: [number, number]) => {
    setRouteDraftPoints((prev) => [...prev, coords]);
  }, []);

  const undoRoutePoint = useCallback(() => {
    setRouteDraftPoints((prev) => prev.slice(0, -1));
  }, []);

  const cancelRouteDrawing = useCallback(() => {
    setRouteDraftMeta(null);
    setRouteDraftPoints([]);
    setCanalOpen(true);
  }, []);

  const finishRouteDrawing = useCallback(() => {
    if (!session || !isCanal || !playerId || !routeDraftMeta) return false;
    if (routeDraftPoints.length < 2) return false;
    const route: CanalRoute = {
      id: `route-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      nome: routeDraftMeta.nome,
      tipo: routeDraftMeta.tipo,
      pontos: routeDraftPoints,
      descricao: routeDraftMeta.descricao || undefined,
      ativa: true,
      criadoPor: playerId,
      createdAt: Date.now(),
    };
    mutateSessionInStore(session.code, (s) => ({
      ...s,
      routes: [...(s.routes ?? []), route],
    }));
    setRouteDraftMeta(null);
    setRouteDraftPoints([]);
    refresh();
    setCanalOpen(true);
    return true;
  }, [session, isCanal, playerId, routeDraftMeta, routeDraftPoints, refresh]);

  const routeDrawing = routeDraftMeta !== null;

  // Mantém a referência ativa consistente se o jogador sair da sessão em outra aba.
  useEffect(() => {
    if (session && playerId && !session.players.some((p) => p.id === playerId)) {
      setPlayerId(null);
    }
  }, [session, playerId]);

  return (
    <CanalContext.Provider
      value={{
        session,
        playerId,
        player,
        isCanal,
        canalOpen,
        setCanalOpen,
        createCanal,
        joinCanal,
        leaveCanal,
        saveMission,
        deleteMission,
        updateMissionStatus,
        missionCoordPick,
        requestMissionCoordPick,
        cancelMissionCoordPick,
        pickedMissionCoords,
        completeMissionCoordPick,
        savePoi,
        deletePoi,
        poiCoordPick,
        requestPoiCoordPick,
        cancelPoiCoordPick,
        pickedPoiCoords,
        completePoiCoordPick,
        saveTrampo,
        deleteTrampo,
        updateTrampoStatus,
        acceptTrampo,
        trampoCoordPick,
        requestTrampoCoordPick,
        cancelTrampoCoordPick,
        pickedTrampoCoords,
        completeTrampoCoordPick,
        saveRoute,
        deleteRoute,
        toggleRouteActive,
        routeDraftMeta,
        routeDraftPoints,
        routeDrawing,
        startRouteDrawing,
        addRoutePoint,
        undoRoutePoint,
        finishRouteDrawing,
        cancelRouteDrawing,
      }}
    >
      {children}
    </CanalContext.Provider>
  );
}

export function useCanal(): CanalContextValue {
  const ctx = useContext(CanalContext);
  if (!ctx) throw new Error("useCanal deve ser usado dentro de CanalProvider");
  return ctx;
}
