"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { INITIAL_STATE } from "@/data/initial-state";
import { downloadJson, isValidAgentState, loadState, saveState } from "@/lib/storage";
import type { Gig } from "@/types/gig";
import type { Territory } from "@/types/map";
import type { CharacterSheet } from "@/types/sheet";
import type { AgentState, TabId } from "@/types/state";

const GM_PIN = "2077";

interface AgentContextValue {
  state: AgentState;
  hydrated: boolean;
  tab: TabId;
  setTab: (tab: TabId) => void;
  gmMode: boolean;
  unlockGm: (pin: string) => boolean;
  lockGm: () => void;
  focusTarget: { coords: [number, number]; label: string } | null;
  gotoCoords: (coords: [number, number], label: string) => void;
  clearFocusTarget: () => void;
  setGameTime: (time: string) => void;
  setEddies: (eddies: number) => void;
  saveTerritory: (territory: Territory) => void;
  deleteTerritory: (id: string) => void;
  saveGig: (gig: Gig) => void;
  deleteGig: (id: string) => void;
  saveSheet: (sheet: CharacterSheet) => void;
  setActiveSheet: (id: string) => void;
  openCreatorNonce: number;
  requestOpenCreator: () => void;
  exportJson: (filename: string, data?: unknown) => void;
  importJson: (raw: string) => boolean;
  resetState: () => void;
}

const AgentContext = createContext<AgentContextValue | null>(null);

export function AgentProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AgentState>(INITIAL_STATE);
  const [hydrated, setHydrated] = useState(false);
  const [tab, setTab] = useState<TabId>("NETNAV");
  const [gmMode, setGmMode] = useState(false);
  const [focusTarget, setFocusTarget] = useState<{
    coords: [number, number];
    label: string;
  } | null>(null);
  const [openCreatorNonce, setOpenCreatorNonce] = useState(0);

  useEffect(() => {
    setState(loadState());
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (hydrated) saveState(state);
  }, [state, hydrated]);

  const unlockGm = useCallback((pin: string) => {
    if (pin.trim() !== GM_PIN) return false;
    setGmMode(true);
    return true;
  }, []);

  const lockGm = useCallback(() => setGmMode(false), []);

  const gotoCoords = useCallback((coords: [number, number], label: string) => {
    setFocusTarget({ coords, label });
    setTab("NETNAV");
  }, []);

  const clearFocusTarget = useCallback(() => setFocusTarget(null), []);

  const setGameTime = useCallback((gameTime: string) => {
    setState((prev) => ({ ...prev, gameTime }));
  }, []);

  const setEddies = useCallback((eddies: number) => {
    setState((prev) => ({ ...prev, eddies }));
  }, []);

  const saveTerritory = useCallback((territory: Territory) => {
    setState((prev) => {
      const exists = prev.territories.some((t) => t.id === territory.id);
      return {
        ...prev,
        territories: exists
          ? prev.territories.map((t) => (t.id === territory.id ? territory : t))
          : [...prev.territories, territory],
      };
    });
  }, []);

  const deleteTerritory = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      territories: prev.territories.filter((t) => t.id !== id),
    }));
  }, []);

  const saveGig = useCallback((gig: Gig) => {
    setState((prev) => {
      const exists = prev.gigs.some((g) => g.id === gig.id);
      return {
        ...prev,
        gigs: exists
          ? prev.gigs.map((g) => (g.id === gig.id ? gig : g))
          : [...prev.gigs, gig],
      };
    });
  }, []);

  const deleteGig = useCallback((id: string) => {
    setState((prev) => ({ ...prev, gigs: prev.gigs.filter((g) => g.id !== id) }));
  }, []);

  const saveSheet = useCallback((sheet: CharacterSheet) => {
    setState((prev) => {
      const exists = prev.sheets.some((s) => s.id === sheet.id);
      return {
        ...prev,
        sheets: exists
          ? prev.sheets.map((s) => (s.id === sheet.id ? sheet : s))
          : [...prev.sheets, sheet],
      };
    });
  }, []);

  const setActiveSheet = useCallback((id: string) => {
    setState((prev) => ({ ...prev, activeSheetId: id }));
  }, []);

  const requestOpenCreator = useCallback(() => {
    setOpenCreatorNonce((n) => n + 1);
  }, []);

  const exportJson = useCallback((filename: string, data?: unknown) => {
    downloadJson(filename, data ?? state);
  }, [state]);

  const importJson = useCallback((raw: string) => {
    try {
      const parsed = JSON.parse(raw) as unknown;
      if (!isValidAgentState(parsed)) return false;
      setState({ ...INITIAL_STATE, ...parsed });
      return true;
    } catch {
      return false;
    }
  }, []);

  const resetState = useCallback(() => setState(INITIAL_STATE), []);

  return (
    <AgentContext.Provider
      value={{
        state,
        hydrated,
        tab,
        setTab,
        gmMode,
        unlockGm,
        lockGm,
        focusTarget,
        gotoCoords,
        clearFocusTarget,
        setGameTime,
        setEddies,
        saveTerritory,
        deleteTerritory,
        saveGig,
        deleteGig,
        saveSheet,
        setActiveSheet,
        openCreatorNonce,
        requestOpenCreator,
        exportJson,
        importJson,
        resetState,
      }}
    >
      {children}
    </AgentContext.Provider>
  );
}

export function useAgent(): AgentContextValue {
  const ctx = useContext(AgentContext);
  if (!ctx) throw new Error("useAgent deve ser usado dentro de AgentProvider");
  return ctx;
}
