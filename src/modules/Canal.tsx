"use client";

import {
  Check,
  Copy,
  Crosshair,
  LogOut,
  Pencil,
  Plus,
  Radio,
  Trash2,
  X,
} from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { HudPanel } from "@/components/HudPanel";
import { useAgent } from "@/context/AgentContext";
import { useCanal } from "@/context/CanalContext";
import { isInMetroRange } from "@/data/metro-range";
import type { CanalMission, MissionKind, MissionStatus } from "@/types/session";

const KIND_LABEL: Record<MissionKind, string> = {
  mapa: "MISSÃO NO MAPA",
  para_outros: "GIG P/ OUTROS",
  propria: "GIG PRÓPRIA",
};

const STATUS_LABEL: Record<MissionStatus, string> = {
  disponivel: "DISPONÍVEL",
  ativa: "ATIVA",
  concluida: "CONCLUÍDA",
};

const STATUS_COLOR: Record<MissionStatus, string> = {
  disponivel: "var(--cp-cyan)",
  ativa: "var(--cp-red)",
  concluida: "#4ade80",
};

function parseCoords(input: string): [number, number] | null {
  const parts = input.split(",").map((p) => Number(p.trim()));
  if (parts.length !== 2 || parts.some((n) => !Number.isFinite(n))) return null;
  const [lng, lat] = parts;
  if (lng < -180 || lng > 180 || lat < -90 || lat > 90) return null;
  return [lng, lat];
}

function emptyMission(): CanalMission {
  return {
    id: `msn-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    titulo: "",
    flavor: "",
    kind: "mapa",
    status: "disponivel",
    createdBy: "",
    createdAt: Date.now(),
  };
}

export function CanalPanel() {
  const {
    session,
    player,
    playerId,
    isCanal,
    canalOpen,
    setCanalOpen,
    createCanal,
    joinCanal,
    leaveCanal,
    saveMission,
    deleteMission,
    updateMissionStatus,
    pickedMissionCoords,
    requestMissionCoordPick,
  } = useCanal();
  const { gotoCoords } = useAgent();

  const [canalNome, setCanalNome] = useState("");
  const [agenteNome, setAgenteNome] = useState("");
  const [joinCode, setJoinCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [editing, setEditing] = useState<CanalMission | null>(null);
  const [coordsText, setCoordsText] = useState("");

  useEffect(() => {
    if (pickedMissionCoords) {
      setCoordsText(
        `${pickedMissionCoords[0].toFixed(4)}, ${pickedMissionCoords[1].toFixed(4)}`
      );
      setEditing((prev) => ({
        ...(prev ?? emptyMission()),
        kind: "mapa",
        coords: pickedMissionCoords,
      }));
      setError(null);
    }
  }, [pickedMissionCoords]);

  if (!canalOpen) return null;

  const otherPlayers = session?.players.filter((p) => p.id !== playerId) ?? [];
  const visibleMissions =
    session?.missions.filter(
      (m) => m.kind === "mapa" || m.destinatarioId === playerId
    ) ?? [];

  const openEditor = (mission?: CanalMission) => {
    const base = mission ? { ...mission } : emptyMission();
    setEditing(base);
    setCoordsText(
      base.coords ? `${base.coords[0].toFixed(4)}, ${base.coords[1].toFixed(4)}` : ""
    );
    setError(null);
  };

  const submitMission = (e: FormEvent) => {
    e.preventDefault();
    if (!editing || !isCanal || !playerId) return;
    if (!editing.titulo.trim() || !editing.flavor.trim()) {
      setError("TÍTULO E FLAVOR SÃO OBRIGATÓRIOS");
      return;
    }
    let coords: [number, number] | undefined;
    if (editing.kind === "mapa") {
      const parsed = parseCoords(coordsText);
      if (!parsed) {
        setError("USE LNG, LAT (EX: -51.2177, -30.0346)");
        return;
      }
      if (!isInMetroRange(parsed)) {
        setError("FORA DO RANGE // APENAS POA, VIAMÃO, CANOAS, ALVORADA E GUAÍBA");
        return;
      }
      coords = parsed;
    }
    if (editing.kind === "para_outros" && !editing.destinatarioId) {
      setError("SELECIONE UM AGENTE DESTINATÁRIO");
      return;
    }
    saveMission({
      ...editing,
      titulo: editing.titulo.trim(),
      flavor: editing.flavor.trim(),
      coords,
      destinatarioId:
        editing.kind === "propria"
          ? playerId
          : editing.kind === "para_outros"
            ? editing.destinatarioId
            : undefined,
      createdBy: editing.createdBy || playerId,
    });
    setEditing(null);
    setCoordsText("");
    setError(null);
  };

  const copyCode = async () => {
    if (!session) return;
    try {
      await navigator.clipboard.writeText(session.code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setError("Não foi possível copiar — anote o código manualmente.");
    }
  };

  const handleCreate = (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    createCanal(canalNome, agenteNome);
  };

  const handleJoin = (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!joinCanal(joinCode, agenteNome)) {
      setError("CÓDIGO NÃO ENCONTRADO NESTE DISPOSITIVO");
    }
  };

  return (
    <div className="absolute inset-0 z-40 flex items-start justify-center overflow-y-auto bg-black/75 p-3 backdrop-blur-sm">
      <HudPanel
        brackets
        elevated
        label="// CANAL · SESSÃO"
        code="RGM.LINK"
        className="my-auto w-full max-w-md"
      >
        <div className="space-y-3 p-3">
          <div className="flex items-center justify-between">
            <span className="hud-label flex items-center gap-1.5 text-sm text-[var(--cp-red)]">
              <Radio size={14} /> {session ? session.nome : "CONECTAR AO CANAL"}
            </span>
            <button
              type="button"
              className="text-[var(--cp-dim)] hover:text-white"
              onClick={() => setCanalOpen(false)}
              aria-label="Fechar Canal"
            >
              <X size={16} />
            </button>
          </div>

          {!session ? (
            <>
              <p className="text-xs text-[var(--cp-dim)]">
                O <b className="text-[var(--cp-red)]">Canal</b> cria a sessão e recebe um
                código. Os jogadores entram com esse código. Missões são sempre por
                flavor — sem rolagem de dados aqui.
              </p>

              <form onSubmit={handleCreate} className="space-y-2 border border-[var(--cp-line)] p-2.5">
                <span className="hud-label text-[10px] text-[var(--cp-red)]">CRIAR SESSÃO (CANAL)</span>
                <input
                  className="hud-input"
                  placeholder="Nome do Canal"
                  value={canalNome}
                  onChange={(e) => setCanalNome(e.target.value)}
                />
                <input
                  className="hud-input"
                  placeholder="Seu nome de agente"
                  value={agenteNome}
                  onChange={(e) => setAgenteNome(e.target.value)}
                />
                <button type="submit" className="hud-btn hud-btn-primary w-full text-xs">
                  <Plus size={13} /> CRIAR CANAL
                </button>
              </form>

              <form onSubmit={handleJoin} className="space-y-2 border border-[var(--cp-line)] p-2.5">
                <span className="hud-label text-[10px] text-[var(--cp-cyan)]">ENTRAR COM CÓDIGO</span>
                <input
                  className="hud-input num uppercase tracking-[0.2em]"
                  placeholder="CÓDIGO (6 CARACTERES)"
                  maxLength={8}
                  value={joinCode}
                  onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                />
                <input
                  className="hud-input"
                  placeholder="Seu nome de agente"
                  value={agenteNome}
                  onChange={(e) => setAgenteNome(e.target.value)}
                />
                <button type="submit" className="hud-btn w-full text-xs">
                  ENTRAR NA SESSÃO
                </button>
              </form>
              {error && <p className="hud-label text-[10px] text-[var(--cp-yellow)]">// {error}</p>}
            </>
          ) : (
            <>
              {/* CÓDIGO E FUNÇÃO */}
              <div className="flex items-center justify-between gap-2 border border-[var(--cp-red)]/60 bg-[rgba(255,0,60,0.08)] p-2">
                <div>
                  <span className="hud-label text-[10px] text-[var(--cp-dim)]">CÓDIGO DA SESSÃO</span>
                  <p className="num text-xl font-bold tracking-[0.25em] text-[var(--cp-red)]">
                    {session.code}
                  </p>
                </div>
                <button type="button" className="hud-btn px-2 text-xs" onClick={copyCode}>
                  {copied ? <Check size={13} /> : <Copy size={13} />}
                  {copied ? "OK" : "COPIAR"}
                </button>
              </div>

              <div className="flex items-center justify-between text-xs">
                <span className="hud-label">
                  VOCÊ: <b className="text-white">{player?.nome}</b>{" "}
                  <span className={isCanal ? "text-[var(--cp-red)]" : "text-[var(--cp-cyan)]"}>
                    [{isCanal ? "CANAL" : "AGENTE"}]
                  </span>
                </span>
                <button
                  type="button"
                  className="hud-label flex items-center gap-1 text-[10px] text-[var(--cp-dim)] hover:text-[var(--cp-yellow)]"
                  onClick={leaveCanal}
                >
                  <LogOut size={11} /> SAIR
                </button>
              </div>

              <div className="border border-[var(--cp-line)] p-2">
                <span className="hud-label text-[10px] text-[var(--cp-dim)]">
                  AGENTES CONECTADOS ({session.players.length})
                </span>
                <div className="mt-1 flex flex-wrap gap-1">
                  {session.players.map((p) => (
                    <span
                      key={p.id}
                      className={`hud-tag ${
                        p.isCanal ? "border-[var(--cp-red)] text-[var(--cp-red)]" : "text-[var(--cp-text)]"
                      }`}
                    >
                      {p.nome}{p.isCanal ? " ◈" : ""}
                    </span>
                  ))}
                </div>
              </div>

              {isCanal && (
                <>
                  <div className="flex items-center justify-between border-t border-[var(--cp-line)] pt-2">
                    <span className="hud-label text-xs text-[var(--cp-red)]">
                      // MISSÕES DO CANAL
                    </span>
                    <button
                      type="button"
                      className="hud-btn hud-btn-primary px-2 py-1 text-[10px]"
                      onClick={() => openEditor()}
                    >
                      <Plus size={12} /> NOVA MISSÃO
                    </button>
                  </div>

                  {editing && (
                    <form
                      onSubmit={submitMission}
                      className="space-y-2 border border-[var(--cp-red)]/50 bg-[rgba(255,0,60,0.05)] p-2.5"
                    >
                      <span className="hud-label text-[10px] text-[var(--cp-red)]">
                        {session.missions.some((m) => m.id === editing.id)
                          ? "// EDITAR MISSÃO"
                          : "// NOVA MISSÃO · FLAVOR ONLY"}
                      </span>
                      <div className="grid grid-cols-3 gap-1">
                        {(Object.keys(KIND_LABEL) as MissionKind[]).map((k) => (
                          <button
                            key={k}
                            type="button"
                            className={`hud-tag text-[9px] ${
                              editing.kind === k
                                ? "border-[var(--cp-red)] text-[var(--cp-red)]"
                                : "text-[var(--cp-dim)]"
                            }`}
                            onClick={() => setEditing({ ...editing, kind: k })}
                          >
                            {KIND_LABEL[k]}
                          </button>
                        ))}
                      </div>
                      <input
                        className="hud-input"
                        placeholder="Título da missão"
                        value={editing.titulo}
                        onChange={(e) => setEditing({ ...editing, titulo: e.target.value })}
                      />
                      <textarea
                        rows={3}
                        className="hud-input resize-none"
                        placeholder="Flavor / briefing narrativo..."
                        value={editing.flavor}
                        onChange={(e) => setEditing({ ...editing, flavor: e.target.value })}
                      />
                      {editing.kind === "mapa" && (
                        <div className="space-y-1">
                          <div className="flex gap-1.5">
                            <input
                              className="hud-input num text-xs"
                              placeholder="LNG, LAT"
                              value={coordsText}
                              onChange={(e) => {
                                setCoordsText(e.target.value);
                                setError(null);
                              }}
                            />
                            <button
                              type="button"
                              className="hud-btn shrink-0 px-2 text-[10px]"
                              onClick={requestMissionCoordPick}
                            >
                              <Crosshair size={11} /> MAPA
                            </button>
                          </div>
                          <p className="text-[10px] text-[var(--cp-dim)]">
                            // A missão aparece marcada no NETNAV dentro do range.
                          </p>
                        </div>
                      )}
                      {editing.kind === "para_outros" && (
                        <select
                          className="hud-input"
                          value={editing.destinatarioId ?? ""}
                          onChange={(e) =>
                            setEditing({ ...editing, destinatarioId: e.target.value || undefined })
                          }
                        >
                          <option value="">— SELECIONE O AGENTE —</option>
                          {otherPlayers.map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.nome}
                            </option>
                          ))}
                        </select>
                      )}
                      {editing.kind === "propria" && (
                        <p className="text-[10px] text-[var(--cp-dim)]">
                          // GIG PRÓPRIA DO CANAL · {player?.nome}
                        </p>
                      )}
                      {error && (
                        <p className="hud-label text-[10px] text-[var(--cp-yellow)]">// {error}</p>
                      )}
                      <div className="flex gap-2">
                        <button type="submit" className="hud-btn hud-btn-primary flex-1 text-xs">
                          PUBLICAR MISSÃO
                        </button>
                        <button
                          type="button"
                          className="hud-btn text-xs"
                          onClick={() => {
                            setEditing(null);
                            setError(null);
                          }}
                        >
                          CANCELAR
                        </button>
                      </div>
                    </form>
                  )}

                  <div className="max-h-64 space-y-2 overflow-y-auto">
                    {session.missions.map((m) => {
                      const dest = session.players.find((p) => p.id === m.destinatarioId);
                      return (
                        <div key={m.id} className="border border-[var(--cp-line)] p-2">
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <p className="hud-label text-sm text-white">{m.titulo}</p>
                              <p className="text-[10px] hud-label text-[var(--cp-dim)]">
                                {KIND_LABEL[m.kind]}
                                {dest ? ` · ${dest.nome}` : ""}
                                {m.coords
                                  ? ` · ${m.coords[1].toFixed(4)}, ${m.coords[0].toFixed(4)}`
                                  : ""}
                              </p>
                            </div>
                            <span
                              className="hud-tag shrink-0"
                              style={{ borderColor: STATUS_COLOR[m.status], color: STATUS_COLOR[m.status] }}
                            >
                              {STATUS_LABEL[m.status]}
                            </span>
                          </div>
                          <p className="mt-1 text-xs text-[var(--cp-text)]/90">{m.flavor}</p>
                          <div className="mt-2 flex flex-wrap gap-1">
                            <button
                              type="button"
                              className="hud-tag"
                              onClick={() =>
                                updateMissionStatus(
                                  m.id,
                                  m.status === "disponivel"
                                    ? "ativa"
                                    : m.status === "ativa"
                                      ? "concluida"
                                      : "disponivel"
                                )
                              }
                            >
                              ALTERAR STATUS
                            </button>
                            <button type="button" className="hud-tag" onClick={() => openEditor(m)}>
                              <Pencil size={10} /> EDITAR
                            </button>
                            {m.coords && (
                              <button
                                type="button"
                                className="hud-tag border-[var(--cp-cyan)] text-[var(--cp-cyan)]"
                                onClick={() => {
                                  gotoCoords(m.coords!, m.titulo);
                                  setCanalOpen(false);
                                }}
                              >
                                <Crosshair size={10} /> VER NO MAPA
                              </button>
                            )}
                            <button
                              type="button"
                              className="hud-tag border-[var(--cp-yellow)] text-[var(--cp-yellow)]"
                              onClick={() => deleteMission(m.id)}
                            >
                              <Trash2 size={10} /> EXCLUIR
                            </button>
                          </div>
                        </div>
                      );
                    })}
                    {session.missions.length === 0 && (
                      <p className="py-3 text-center text-xs text-[var(--cp-dim)]">
                        NENHUMA MISSÃO PUBLICADA AINDA
                      </p>
                    )}
                  </div>
                </>
              )}

              {!isCanal && (
                <>
                  <div className="border-t border-[var(--cp-line)] pt-2">
                    <span className="hud-label text-xs text-[var(--cp-red)]">
                      // SUAS MISSÕES · FLAVOR ONLY
                    </span>
                  </div>
                  <div className="max-h-72 space-y-2 overflow-y-auto">
                    {visibleMissions.map((m) => (
                      <div key={m.id} className="border border-[var(--cp-line)] p-2">
                        <div className="flex items-start justify-between gap-2">
                          <p className="hud-label text-sm text-white">{m.titulo}</p>
                          <span
                            className="hud-tag shrink-0"
                            style={{ borderColor: STATUS_COLOR[m.status], color: STATUS_COLOR[m.status] }}
                          >
                            {STATUS_LABEL[m.status]}
                          </span>
                        </div>
                        <p className="text-[10px] hud-label text-[var(--cp-dim)]">
                          {KIND_LABEL[m.kind]}
                        </p>
                        <p className="mt-1 text-xs text-[var(--cp-text)]/90">{m.flavor}</p>
                        {m.coords && (
                          <button
                            type="button"
                            className="hud-tag mt-2 border-[var(--cp-cyan)] text-[var(--cp-cyan)]"
                            onClick={() => {
                              gotoCoords(m.coords!, m.titulo);
                              setCanalOpen(false);
                            }}
                          >
                            <Crosshair size={10} /> VER NO MAPA
                          </button>
                        )}
                      </div>
                    ))}
                    {visibleMissions.length === 0 && (
                      <p className="py-3 text-center text-xs text-[var(--cp-dim)]">
                        AGUARDANDO MISSÕES DO CANAL
                      </p>
                    )}
                  </div>
                </>
              )}

              {error && <p className="hud-label text-[10px] text-[var(--cp-yellow)]">// {error}</p>}
              <p className="text-[10px] text-[var(--cp-dim)]">
                // SEM ROLAGEM DE DADOS · APENAS FLAVOR E POSICIONAMENTO NO MAPA
              </p>
            </>
          )}
        </div>
      </HudPanel>
    </div>
  );
}
