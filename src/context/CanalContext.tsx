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
  readActive,
  readSessions,
  subscribeSessions,
  updateSession,
  upsertMissionInStore,
} from "@/lib/session-store";
import type { CanalMission, CanalPlayer, CanalSession } from "@/types/session";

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
  saveMission: (mission: CanalMission) => void;
  deleteMission: (missionId: string) => void;
  updateMissionStatus: (missionId: string, status: CanalMission["status"]) => void;
  missionCoordPick: boolean;
  requestMissionCoordPick: () => void;
  cancelMissionCoordPick: () => void;
  pickedMissionCoords: [number, number] | null;
  completeMissionCoordPick: (coords: [number, number]) => void;
}

const CanalContext = createContext<CanalContextValue | null>(null);

export function CanalProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<CanalSession | null>(null);
  const [playerId, setPlayerId] = useState<string | null>(null);
  const [canalOpen, setCanalOpen] = useState(false);
  const [missionCoordPick, setMissionCoordPick] = useState(false);
  const [pickedMissionCoords, setPickedMissionCoords] = useState<[number, number] | null>(null);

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

  const createCanal = useCallback((canalNome: string, agenteNome: string) => {
    createSession(canalNome, agenteNome);
    setPickedMissionCoords(null);
    refresh();
    setCanalOpen(true);
  }, [refresh]);

  const joinCanal = useCallback(
    (code: string, agenteNome: string) => {
      const ref = joinSession(code, agenteNome);
      if (!ref) return false;
      setPickedMissionCoords(null);
      refresh();
      setCanalOpen(true);
      return true;
    },
    [refresh]
  );

  const leaveCanal = useCallback(() => {
    leaveSession();
    setPickedMissionCoords(null);
    setCanalOpen(false);
    setMissionCoordPick(false);
    refresh();
  }, [refresh]);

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

  const requestMissionCoordPick = useCallback(() => {
    setPickedMissionCoords(null);
    setMissionCoordPick(true);
    setCanalOpen(false);
  }, []);

  const cancelMissionCoordPick = useCallback(() => setMissionCoordPick(false), []);

  const completeMissionCoordPick = useCallback((coords: [number, number]) => {
    setPickedMissionCoords(coords);
    setMissionCoordPick(false);
    setCanalOpen(true);
  }, []);

  // Mantém a referência ativa consistente se o jogador sair da sessão em outra aba.
  useEffect(() => {
    if (session && playerId && !session.players.some((p) => p.id === playerId)) {
      setPlayerId(null);
    }
  }, [session, playerId]);

  // Sincroniza alterações de status vindas do mapa (Canal).
  const updateMissionStatus = useCallback(
    (missionId: string, status: CanalMission["status"]) => {
      if (!session || !isCanal) return;
      const target = session.missions.find((m) => m.id === missionId);
      if (!target) return;
      const updated = { ...session, missions: session.missions.map((m) => (m.id === missionId ? { ...m, status } : m)) };
      updateSession(updated);
      refresh();
    },
    [session, isCanal, refresh]
  );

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
        missionCoordPick,
        requestMissionCoordPick,
        cancelMissionCoordPick,
        pickedMissionCoords,
        completeMissionCoordPick,
        updateMissionStatus,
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
