import type {
  ActiveSessionRef,
  CanalMission,
  CanalPlayer,
  CanalSession,
} from "@/types/session";

const SESSIONS_KEY = "rgm_net_canal_sessions_v1";
const ACTIVE_KEY = "rgm_net_canal_active_v1";
const BC_NAME = "rgm_net_canal_sync";
const LOCAL_EVENT = "rgm_net_canal_updated";
const CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

type SessionsMap = Record<string, CanalSession>;

let channel: BroadcastChannel | null = null;

function getChannel(): BroadcastChannel | null {
  if (typeof window === "undefined" || typeof BroadcastChannel === "undefined") return null;
  if (!channel) channel = new BroadcastChannel(BC_NAME);
  return channel;
}

function notify() {
  getChannel()?.postMessage({ type: "sync" });
  if (typeof window !== "undefined") window.dispatchEvent(new Event(LOCAL_EVENT));
}

/** Garante que sessões antigas (sem POIs/trampos/rotas) continuem funcionando. */
export function normalizeSession(session: CanalSession): CanalSession {
  return {
    ...session,
    players: session.players ?? [],
    missions: session.missions ?? [],
    pois: session.pois ?? [],
    trampos: session.trampos ?? [],
    routes: session.routes ?? [],
  };
}

export function readSessions(): SessionsMap {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(SESSIONS_KEY);
    const parsed = raw ? (JSON.parse(raw) as unknown) : {};
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return {};
    const map = parsed as SessionsMap;
    const normalized: SessionsMap = {};
    for (const [code, session] of Object.entries(map)) {
      if (session && typeof session === "object") normalized[code] = normalizeSession(session);
    }
    return normalized;
  } catch {
    return {};
  }
}

export function writeSessions(sessions: SessionsMap): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(SESSIONS_KEY, JSON.stringify(sessions));
  notify();
}

export function readActive(): ActiveSessionRef | null {
  if (typeof window === "undefined") return null;
  try {
    // Identidade por aba: permite que o Canal e jogadores entrem na mesma sessão
    // em abas diferentes do mesmo navegador.
    const raw = window.sessionStorage.getItem(ACTIVE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as ActiveSessionRef;
    return parsed?.code && parsed?.playerId ? parsed : null;
  } catch {
    return null;
  }
}

export function writeActive(ref: ActiveSessionRef | null): void {
  if (typeof window === "undefined") return;
  if (ref) window.sessionStorage.setItem(ACTIVE_KEY, JSON.stringify(ref));
  else window.sessionStorage.removeItem(ACTIVE_KEY);
  notify();
}

export function subscribeSessions(onChange: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const bc = getChannel();
  const onBc = () => onChange();
  const onStorage = (e: StorageEvent) => {
    if (e.key === SESSIONS_KEY || e.key === ACTIVE_KEY) onChange();
  };
  bc?.addEventListener("message", onBc);
  window.addEventListener("storage", onStorage);
  window.addEventListener(LOCAL_EVENT, onBc);
  return () => {
    bc?.removeEventListener("message", onBc);
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(LOCAL_EVENT, onBc);
  };
}

function randomCode(existing: SessionsMap): string {
  for (let attempt = 0; attempt < 50; attempt++) {
    let code = "";
    for (let i = 0; i < 6; i++) {
      code += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];
    }
    if (!existing[code]) return code;
  }
  return `POA${Date.now().toString(36).slice(-3).toUpperCase()}`;
}

function makePlayer(nome: string, isCanal: boolean): CanalPlayer {
  return {
    id: `pl-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
    nome: nome.trim() || (isCanal ? "CANAL" : "AGENTE"),
    isCanal,
    joinedAt: Date.now(),
  };
}

export function createSession(
  canalNome: string,
  agenteNome: string
): ActiveSessionRef {
  const sessions = readSessions();
  const code = randomCode(sessions);
  const host = makePlayer(agenteNome, true);
  const now = Date.now();
  const session: CanalSession = {
    code,
    nome: canalNome.trim() || `CANAL ${code}`,
    canalPlayerId: host.id,
    players: [host],
    missions: [],
    pois: [],
    trampos: [],
    routes: [],
    createdAt: now,
    updatedAt: now,
  };
  const ref: ActiveSessionRef = { code, playerId: host.id };
  writeSessions({ ...sessions, [code]: session });
  writeActive(ref);
  return ref;
}

export function joinSession(code: string, agenteNome: string): ActiveSessionRef | null {
  const normalized = code.trim().toUpperCase().replace(/[^A-Z0-9]/g, "");
  const sessions = readSessions();
  const session = sessions[normalized];
  if (!session) return null;
  const player = makePlayer(agenteNome, false);
  const updated: CanalSession = {
    ...session,
    players: [...session.players, player],
    updatedAt: Date.now(),
  };
  const ref: ActiveSessionRef = { code: normalized, playerId: player.id };
  writeSessions({ ...sessions, [normalized]: updated });
  writeActive(ref);
  return ref;
}

export function leaveSession(): void {
  writeActive(null);
}

export function updateSession(session: CanalSession): void {
  const sessions = readSessions();
  sessions[session.code] = { ...normalizeSession(session), updatedAt: Date.now() };
  writeSessions(sessions);
}

/** Atualiza uma sessão a partir do estado mais recente salvo no localStorage. */
export function mutateSessionInStore(
  code: string,
  updater: (session: CanalSession) => CanalSession
): CanalSession | null {
  const sessions = readSessions();
  const current = sessions[code];
  if (!current) return null;
  const next = normalizeSession(updater(normalizeSession(current)));
  if (!next.code) next.code = code;
  next.updatedAt = Date.now();
  sessions[code] = next;
  writeSessions(sessions);
  return next;
}

export function upsertMissionInStore(
  code: string,
  mission: CanalMission
): void {
  mutateSessionInStore(code, (session) => {
    const exists = session.missions.some((m) => m.id === mission.id);
    return {
      ...session,
      missions: exists
        ? session.missions.map((m) => (m.id === mission.id ? mission : m))
        : [...session.missions, mission],
    };
  });
}

export function deleteMissionFromStore(code: string, missionId: string): void {
  mutateSessionInStore(code, (session) => ({
    ...session,
    missions: session.missions.filter((m) => m.id !== missionId),
  }));
}
