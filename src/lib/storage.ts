import { INITIAL_STATE } from "@/data/initial-state";
import type { AgentState } from "@/types/state";

export const STORAGE_KEY = "rgm_net_agent_state_v1";

export function loadState(): AgentState {
  if (typeof window === "undefined") return INITIAL_STATE;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return INITIAL_STATE;
    const parsed = JSON.parse(raw) as Partial<AgentState>;
    if (!parsed || typeof parsed !== "object") return INITIAL_STATE;
    if (parsed.version !== INITIAL_STATE.version) {
      // Migração v1/v2 -> v3: mantém o progresso do agente, mas substitui os
      // territórios antigos pela divisão de bairros de toda a região metropolitana.
      if (
        (parsed.version === 1 || parsed.version === 2) &&
        INITIAL_STATE.version === 3
      ) {
        return {
          ...INITIAL_STATE,
          ...parsed,
          version: INITIAL_STATE.version,
          territories: INITIAL_STATE.territories,
          systemSchema: parsed.systemSchema ?? INITIAL_STATE.systemSchema,
          factions: parsed.factions ?? INITIAL_STATE.factions,
          lore: parsed.lore ?? INITIAL_STATE.lore,
        };
      }
      return INITIAL_STATE;
    }
    return {
      ...INITIAL_STATE,
      ...parsed,
      systemSchema: parsed.systemSchema ?? INITIAL_STATE.systemSchema,
      factions: parsed.factions ?? INITIAL_STATE.factions,
      lore: parsed.lore ?? INITIAL_STATE.lore,
    };
  } catch {
    return INITIAL_STATE;
  }
}

export function saveState(state: AgentState): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Armazenamento indisponível (ex.: modo privado): mantém estado em memória.
  }
}

export function isValidAgentState(value: unknown): value is AgentState {
  if (!value || typeof value !== "object") return false;
  const obj = value as Record<string, unknown>;
  return (
    Array.isArray(obj.territories) &&
    Array.isArray(obj.gigs) &&
    Array.isArray(obj.sheets) &&
    typeof obj.eddies === "number"
  );
}

export function downloadJson(filename: string, data: unknown): void {
  const blob = new Blob([JSON.stringify(data, null, 2)], {
    type: "application/json;charset=utf-8",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
