"use client";

import {
  Check,
  Copy,
  Crosshair,
  LogOut,
  MapPin,
  Navigation,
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
import {
  CANAL_POI_ICONS,
  CANAL_ROUTE_TYPES,
  poiIconMeta,
  routeTypeMeta,
} from "@/data/canal-catalog";
import { isInMetroRange } from "@/data/metro-range";
import type {
  CanalMission,
  CanalPoi,
  CanalPoiIcon,
  CanalRouteType,
  CanalTrampo,
  CanalTrampoStatus,
  MissionKind,
  MissionStatus,
} from "@/types/session";

type PanelTab = "TRAMPOS" | "POIS" | "ROTAS" | "MISSOES";

const TABS: { id: PanelTab; label: string }[] = [
  { id: "TRAMPOS", label: "TRAMPOS" },
  { id: "POIS", label: "POIs" },
  { id: "ROTAS", label: "ROTAS" },
  { id: "MISSOES", label: "MISSÕES" },
];

const KIND_LABEL: Record<MissionKind, string> = {
  mapa: "MISSÃO NO MAPA",
  para_outros: "GIG P/ OUTROS",
  propria: "GIG PRÓPRIA",
};

const MISSION_STATUS_LABEL: Record<MissionStatus, string> = {
  disponivel: "DISPONÍVEL",
  ativa: "ATIVA",
  concluida: "CONCLUÍDA",
};

const MISSION_STATUS_COLOR: Record<MissionStatus, string> = {
  disponivel: "var(--cp-cyan)",
  ativa: "var(--cp-red)",
  concluida: "#4ade80",
};

const TRAMPO_STATUS_LABEL: Record<CanalTrampoStatus, string> = {
  disponivel: "DISPONÍVEL",
  ativa: "ATIVA",
  concluida: "CONCLUÍDA",
  falha: "FALHA",
};

const TRAMPO_STATUS_COLOR: Record<CanalTrampoStatus, string> = {
  disponivel: "var(--cp-cyan)",
  ativa: "var(--cp-red)",
  concluida: "#4ade80",
  falha: "var(--cp-yellow)",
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

function emptyTrampo(): CanalTrampo {
  return {
    id: `trm-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    titulo: "",
    briefing: "",
    pagamentoEddies: 500,
    nivelAmeaca: 2,
    status: "disponivel",
    criadoPor: "",
    createdAt: Date.now(),
  };
}

interface PoiForm {
  id: string;
  nome: string;
  descricao: string;
  icone: CanalPoiIcon;
  coordsText: string;
  criadoPor: string;
  createdAt: number;
}

function emptyPoiForm(): PoiForm {
  return {
    id: `poi-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    nome: "",
    descricao: "",
    icone: "fixer",
    coordsText: "",
    criadoPor: "",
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
    savePoi,
    deletePoi,
    pickedPoiCoords,
    requestPoiCoordPick,
    saveTrampo,
    deleteTrampo,
    updateTrampoStatus,
    acceptTrampo,
    pickedTrampoCoords,
    requestTrampoCoordPick,
    deleteRoute,
    toggleRouteActive,
    startRouteDrawing,
  } = useCanal();
  const { gotoCoords } = useAgent();

  const [tab, setTab] = useState<PanelTab>("TRAMPOS");
  const [canalNome, setCanalNome] = useState("");
  const [agenteNome, setAgenteNome] = useState("");
  const [joinCode, setJoinCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  // Missões
  const [editingMission, setEditingMission] = useState<CanalMission | null>(null);
  const [missionCoordsText, setMissionCoordsText] = useState("");

  // POIs
  const [editingPoi, setEditingPoi] = useState<PoiForm | null>(null);

  // Trampos
  const [editingTrampo, setEditingTrampo] = useState<CanalTrampo | null>(null);
  const [trampoCoordsText, setTrampoCoordsText] = useState("");

  // Rotas
  const [routeFormOpen, setRouteFormOpen] = useState(false);
  const [routeNome, setRouteNome] = useState("");
  const [routeTipo, setRouteTipo] = useState<CanalRouteType>("policia");
  const [routeDescricao, setRouteDescricao] = useState("");

  useEffect(() => {
    if (pickedPoiCoords) {
      setEditingPoi((prev) => ({
        ...(prev ?? emptyPoiForm()),
        coordsText: `${pickedPoiCoords[0].toFixed(4)}, ${pickedPoiCoords[1].toFixed(4)}`,
      }));
      setTab("POIS");
      setError(null);
    }
  }, [pickedPoiCoords]);

  useEffect(() => {
    if (pickedTrampoCoords) {
      setEditingTrampo((prev) => ({
        ...(prev ?? emptyTrampo()),
        poiId: undefined,
        coords: pickedTrampoCoords,
      }));
      setTrampoCoordsText(
        `${pickedTrampoCoords[0].toFixed(4)}, ${pickedTrampoCoords[1].toFixed(4)}`
      );
      setTab("TRAMPOS");
      setError(null);
    }
  }, [pickedTrampoCoords]);

  useEffect(() => {
    if (pickedMissionCoords) {
      setMissionCoordsText(
        `${pickedMissionCoords[0].toFixed(4)}, ${pickedMissionCoords[1].toFixed(4)}`
      );
      setEditingMission((prev) => ({
        ...(prev ?? emptyMission()),
        kind: "mapa",
        coords: pickedMissionCoords,
      }));
      setTab("MISSOES");
      setError(null);
    }
  }, [pickedMissionCoords]);

  if (!canalOpen) return null;

  const pois = session?.pois ?? [];
  const trampos = session?.trampos ?? [];
  const routes = session?.routes ?? [];
  const missions = session?.missions ?? [];

  const otherPlayers = session?.players.filter((p) => p.id !== playerId) ?? [];
  const visibleMissions = missions.filter(
    (m) => m.kind === "mapa" || m.destinatarioId === playerId
  );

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

  // ------- Missões -------
  const openMissionEditor = (mission?: CanalMission) => {
    const base = mission ? { ...mission } : emptyMission();
    setEditingMission(base);
    setMissionCoordsText(
      base.coords ? `${base.coords[0].toFixed(4)}, ${base.coords[1].toFixed(4)}` : ""
    );
    setError(null);
  };

  const submitMission = (e: FormEvent) => {
    e.preventDefault();
    if (!editingMission || !isCanal || !playerId) return;
    if (!editingMission.titulo.trim() || !editingMission.flavor.trim()) {
      setError("TÍTULO E FLAVOR SÃO OBRIGATÓRIOS");
      return;
    }
    let coords: [number, number] | undefined;
    if (editingMission.kind === "mapa") {
      const parsed = parseCoords(missionCoordsText);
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
    if (editingMission.kind === "para_outros" && !editingMission.destinatarioId) {
      setError("SELECIONE UM AGENTE DESTINATÁRIO");
      return;
    }
    saveMission({
      ...editingMission,
      titulo: editingMission.titulo.trim(),
      flavor: editingMission.flavor.trim(),
      coords,
      destinatarioId:
        editingMission.kind === "propria"
          ? playerId
          : editingMission.kind === "para_outros"
            ? editingMission.destinatarioId
            : undefined,
      createdBy: editingMission.createdBy || playerId,
    });
    setEditingMission(null);
    setMissionCoordsText("");
    setError(null);
  };

  // ------- POIs -------
  const openPoiEditor = (poi?: CanalPoi) => {
    if (!poi) {
      setEditingPoi(emptyPoiForm());
    } else {
      setEditingPoi({
        id: poi.id,
        nome: poi.nome,
        descricao: poi.descricao,
        icone: poi.icone,
        coordsText: `${poi.coords[0].toFixed(4)}, ${poi.coords[1].toFixed(4)}`,
        criadoPor: poi.criadoPor,
        createdAt: poi.createdAt,
      });
    }
    setError(null);
  };

  const submitPoi = (e: FormEvent) => {
    e.preventDefault();
    if (!editingPoi || !isCanal || !playerId) return;
    if (!editingPoi.nome.trim()) {
      setError("NOME DO POI É OBRIGATÓRIO");
      return;
    }
    const coords = parseCoords(editingPoi.coordsText);
    if (!coords) {
      setError("POSICIONE O POI: USE LNG, LAT OU O BOTÃO MAPA");
      return;
    }
    if (!isInMetroRange(coords)) {
      setError("FORA DO RANGE // APENAS POA, VIAMÃO, CANOAS, ALVORADA E GUAÍBA");
      return;
    }
    savePoi({
      id: editingPoi.id,
      nome: editingPoi.nome.trim(),
      descricao: editingPoi.descricao.trim(),
      icone: editingPoi.icone,
      coords,
      criadoPor: editingPoi.criadoPor || playerId,
      createdAt: editingPoi.createdAt || Date.now(),
    });
    setEditingPoi(null);
    setError(null);
  };

  // ------- Trampos -------
  const openTrampoEditor = (trampo?: CanalTrampo) => {
    if (!trampo) {
      setEditingTrampo(emptyTrampo());
      setTrampoCoordsText("");
    } else {
      setEditingTrampo({ ...trampo });
      setTrampoCoordsText(
        trampo.coords && !trampo.poiId
          ? `${trampo.coords[0].toFixed(4)}, ${trampo.coords[1].toFixed(4)}`
          : ""
      );
    }
    setError(null);
  };

  const submitTrampo = (e: FormEvent) => {
    e.preventDefault();
    if (!editingTrampo || !isCanal || !playerId) return;
    if (!editingTrampo.titulo.trim() || !editingTrampo.briefing.trim()) {
      setError("TÍTULO E BRIEFING SÃO OBRIGATÓRIOS");
      return;
    }
    let coords: [number, number] | undefined;
    const linkedPoi = editingTrampo.poiId
      ? pois.find((p) => p.id === editingTrampo.poiId)
      : undefined;
    if (linkedPoi) {
      coords = linkedPoi.coords;
    } else if (trampoCoordsText.trim()) {
      const parsed = parseCoords(trampoCoordsText);
      if (!parsed) {
        setError("COORDENADAS INVÁLIDAS // USE LNG, LAT");
        return;
      }
      if (!isInMetroRange(parsed)) {
        setError("FORA DO RANGE // APENAS POA, VIAMÃO, CANOAS, ALVORADA E GUAÍBA");
        return;
      }
      coords = parsed;
    }
    saveTrampo({
      ...editingTrampo,
      titulo: editingTrampo.titulo.trim(),
      briefing: editingTrampo.briefing.trim(),
      pagamentoEddies: Math.max(0, Number(editingTrampo.pagamentoEddies) || 0),
      nivelAmeaca: Math.max(1, Math.min(5, Number(editingTrampo.nivelAmeaca) || 1)),
      poiId: linkedPoi ? linkedPoi.id : undefined,
      coords,
      criadoPor: editingTrampo.criadoPor || playerId,
    });
    setEditingTrampo(null);
    setTrampoCoordsText("");
    setError(null);
  };

  const trampoCoords = (t: CanalTrampo): [number, number] | null => {
    if (t.poiId) return pois.find((p) => p.id === t.poiId)?.coords ?? t.coords ?? null;
    return t.coords ?? null;
  };

  // ------- Rotas -------
  const submitRouteForm = (e: FormEvent) => {
    e.preventDefault();
    if (!isCanal) return;
    const meta = routeTypeMeta(routeTipo);
    startRouteDrawing({
      nome: routeNome.trim() || meta.nome,
      tipo: routeTipo,
      descricao: routeDescricao,
    });
    setRouteFormOpen(false);
    setRouteNome("");
    setRouteDescricao("");
    setError(null);
  };

  return (
    <div className="absolute inset-0 z-40 flex items-start justify-center overflow-y-auto bg-black/75 p-3 backdrop-blur-sm">
      <HudPanel
        brackets
        elevated
        label="// CANAL · SESSÃO"
        code="RGM.LINK"
        className="my-auto w-full max-w-2xl"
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
                código. Os jogadores entram com esse código. O Canal publica trampos, POIs e
                rotas no mapa; tudo é narrado por flavor — sem rolagem de dados aqui.
              </p>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <form
                  onSubmit={handleCreate}
                  className="space-y-2 border border-[var(--cp-line)] p-2.5"
                >
                  <span className="hud-label text-[10px] text-[var(--cp-red)]">
                    CRIAR SESSÃO (CANAL)
                  </span>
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

                <form
                  onSubmit={handleJoin}
                  className="space-y-2 border border-[var(--cp-line)] p-2.5"
                >
                  <span className="hud-label text-[10px] text-[var(--cp-cyan)]">
                    ENTRAR COM CÓDIGO
                  </span>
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
              </div>
              {error && <p className="hud-label text-[10px] text-[var(--cp-yellow)]">// {error}</p>}
            </>
          ) : (
            <>
              {/* CÓDIGO E FUNÇÃO */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-3 border border-[var(--cp-red)]/60 bg-[rgba(255,0,60,0.08)] px-2.5 py-1.5">
                  <div>
                    <span className="hud-label text-[10px] text-[var(--cp-dim)]">
                      CÓDIGO DA SESSÃO
                    </span>
                    <p className="num text-xl font-bold leading-none tracking-[0.25em] text-[var(--cp-red)]">
                      {session.code}
                    </p>
                  </div>
                  <button type="button" className="hud-btn px-2 text-xs" onClick={copyCode}>
                    {copied ? <Check size={13} /> : <Copy size={13} />}
                    {copied ? "OK" : "COPIAR"}
                  </button>
                </div>

                <div className="flex flex-col items-end gap-1 text-xs">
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
                    <LogOut size={11} /> SAIR DA SESSÃO
                  </button>
                </div>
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
                        p.isCanal
                          ? "border-[var(--cp-red)] text-[var(--cp-red)]"
                          : "text-[var(--cp-text)]"
                      }`}
                    >
                      {p.nome}
                      {p.isCanal ? " ◈" : ""}
                    </span>
                  ))}
                </div>
              </div>

              {/* ABAS */}
              <div className="flex flex-wrap items-center gap-1 border-b border-[var(--cp-line)] pb-1.5">
                {TABS.map((t) => {
                  const count =
                    t.id === "TRAMPOS"
                      ? trampos.length
                      : t.id === "POIS"
                        ? pois.length
                        : t.id === "ROTAS"
                          ? routes.length
                          : isCanal
                            ? missions.length
                            : visibleMissions.length;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      className={`hud-tag text-[10px] ${
                        tab === t.id
                          ? "border-[var(--cp-red)] bg-[rgba(255,0,60,0.1)] text-[var(--cp-red)]"
                          : "text-[var(--cp-dim)]"
                      }`}
                      onClick={() => {
                        setTab(t.id);
                        setError(null);
                      }}
                    >
                      {t.label} <span className="num">({count})</span>
                    </button>
                  );
                })}
              </div>

              {/* ============================ TRAMPOS ============================ */}
              {tab === "TRAMPOS" && (
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="hud-label text-xs text-[var(--cp-red)]">
                      // TRAMPOS DISPONÍVEIS
                    </span>
                    {isCanal && (
                      <button
                        type="button"
                        className="hud-btn hud-btn-primary px-2 py-1 text-[10px]"
                        onClick={() => openTrampoEditor()}
                      >
                        <Plus size={12} /> NOVO TRAMPO
                      </button>
                    )}
                  </div>

                  {isCanal && editingTrampo && (
                    <form
                      onSubmit={submitTrampo}
                      className="space-y-2 border border-[var(--cp-red)]/50 bg-[rgba(255,0,60,0.05)] p-2.5"
                    >
                      <span className="hud-label text-[10px] text-[var(--cp-red)]">
                        {trampos.some((t) => t.id === editingTrampo.id)
                          ? "// EDITAR TRAMPO"
                          : "// NOVO TRAMPO"}
                      </span>
                      <input
                        className="hud-input"
                        placeholder="Título do trampo"
                        value={editingTrampo.titulo}
                        onChange={(e) =>
                          setEditingTrampo({ ...editingTrampo, titulo: e.target.value })
                        }
                      />
                      <textarea
                        rows={3}
                        className="hud-input resize-none"
                        placeholder="Briefing / o que o Canal está oferecendo..."
                        value={editingTrampo.briefing}
                        onChange={(e) =>
                          setEditingTrampo({ ...editingTrampo, briefing: e.target.value })
                        }
                      />
                      <div className="grid grid-cols-3 gap-2">
                        <label className="block">
                          <span className="hud-label text-[9px] text-[var(--cp-dim)]">
                            PAGAMENTO €$
                          </span>
                          <input
                            type="number"
                            min={0}
                            className="hud-input num"
                            value={editingTrampo.pagamentoEddies}
                            onChange={(e) =>
                              setEditingTrampo({
                                ...editingTrampo,
                                pagamentoEddies: Number(e.target.value) || 0,
                              })
                            }
                          />
                        </label>
                        <label className="block">
                          <span className="hud-label text-[9px] text-[var(--cp-dim)]">
                            AMEAÇA (1-5)
                          </span>
                          <input
                            type="number"
                            min={1}
                            max={5}
                            className="hud-input num"
                            value={editingTrampo.nivelAmeaca}
                            onChange={(e) =>
                              setEditingTrampo({
                                ...editingTrampo,
                                nivelAmeaca: Math.max(
                                  1,
                                  Math.min(5, Number(e.target.value) || 1)
                                ),
                              })
                            }
                          />
                        </label>
                        <label className="block">
                          <span className="hud-label text-[9px] text-[var(--cp-dim)]">STATUS</span>
                          <select
                            className="hud-input"
                            value={editingTrampo.status}
                            onChange={(e) =>
                              setEditingTrampo({
                                ...editingTrampo,
                                status: e.target.value as CanalTrampoStatus,
                              })
                            }
                          >
                            {(Object.keys(TRAMPO_STATUS_LABEL) as CanalTrampoStatus[]).map(
                              (st) => (
                                <option key={st} value={st}>
                                  {TRAMPO_STATUS_LABEL[st]}
                                </option>
                              )
                            )}
                          </select>
                        </label>
                      </div>
                      <label className="block">
                        <span className="hud-label text-[9px] text-[var(--cp-dim)]">
                          POI VINCULADO (OPCIONAL)
                        </span>
                        <select
                          className="hud-input"
                          value={editingTrampo.poiId ?? ""}
                          onChange={(e) =>
                            setEditingTrampo({
                              ...editingTrampo,
                              poiId: e.target.value || undefined,
                            })
                          }
                        >
                          <option value="">— SEM POI —</option>
                          {pois.map((p) => (
                            <option key={p.id} value={p.id}>
                              {poiIconMeta(p.icone).simbolo} {p.nome}
                            </option>
                          ))}
                        </select>
                      </label>
                      {!editingTrampo.poiId && (
                        <div className="space-y-1">
                          <span className="hud-label text-[9px] text-[var(--cp-dim)]">
                            COORDENADAS NO MAPA (OPCIONAL — SEM POI)
                          </span>
                          <div className="flex gap-1.5">
                            <input
                              className="hud-input num text-xs"
                              placeholder="LNG, LAT"
                              value={trampoCoordsText}
                              onChange={(e) => {
                                setTrampoCoordsText(e.target.value);
                                setError(null);
                              }}
                            />
                            <button
                              type="button"
                              className="hud-btn shrink-0 px-2 text-[10px]"
                              onClick={requestTrampoCoordPick}
                            >
                              <MapPin size={11} /> MAPA
                            </button>
                          </div>
                        </div>
                      )}
                      {editingTrampo.poiId && (
                        <p className="text-[10px] text-[var(--cp-dim)]">
                          // O trampo herda a posição do POI vinculado e aparece no card dele no mapa.
                        </p>
                      )}
                      <div className="flex gap-2">
                        <button type="submit" className="hud-btn hud-btn-primary flex-1 text-xs">
                          PUBLICAR TRAMPO
                        </button>
                        <button
                          type="button"
                          className="hud-btn text-xs"
                          onClick={() => {
                            setEditingTrampo(null);
                            setError(null);
                          }}
                        >
                          CANCELAR
                        </button>
                      </div>
                    </form>
                  )}

                  <div className="max-h-[42vh] space-y-2 overflow-y-auto pr-0.5">
                    {trampos.map((t) => {
                      const linkedPoi = t.poiId
                        ? pois.find((p) => p.id === t.poiId)
                        : undefined;
                      const coords = trampoCoords(t);
                      const acceptor = t.aceitoPor
                        ? session.players.find((p) => p.id === t.aceitoPor)
                        : undefined;
                      const canAccept = !isCanal && t.status === "disponivel";
                      return (
                        <div key={t.id} className="border border-[var(--cp-line)] p-2">
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <p className="hud-label text-sm text-white">{t.titulo}</p>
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
                            </div>
                            <span
                              className="hud-tag shrink-0"
                              style={{
                                borderColor: TRAMPO_STATUS_COLOR[t.status],
                                color: TRAMPO_STATUS_COLOR[t.status],
                              }}
                            >
                              {TRAMPO_STATUS_LABEL[t.status]}
                            </span>
                          </div>
                          <p className="mt-1 text-xs text-[var(--cp-text)]/90">{t.briefing}</p>
                          <p className="mt-1 text-[10px] text-[var(--cp-dim)]">
                            {linkedPoi ? (
                              <>
                                POI:{" "}
                                <span style={{ color: poiIconMeta(linkedPoi.icone).cor }}>
                                  {poiIconMeta(linkedPoi.icone).simbolo} {linkedPoi.nome}
                                </span>
                              </>
                            ) : coords ? (
                              `MAPA: ${coords[1].toFixed(4)}, ${coords[0].toFixed(4)}`
                            ) : (
                              "SEM LOCAL NO MAPA"
                            )}
                            {acceptor ? ` · ACEITO POR ${acceptor.nome}` : ""}
                          </p>
                          <div className="mt-2 flex flex-wrap gap-1">
                            {isCanal && (
                              <select
                                className="hud-input w-auto py-0.5 text-[10px]"
                                value={t.status}
                                onChange={(e) =>
                                  updateTrampoStatus(
                                    t.id,
                                    e.target.value as CanalTrampoStatus
                                  )
                                }
                                aria-label={`Status de ${t.titulo}`}
                              >
                                {(Object.keys(TRAMPO_STATUS_LABEL) as CanalTrampoStatus[]).map(
                                  (st) => (
                                    <option key={st} value={st}>
                                      {TRAMPO_STATUS_LABEL[st]}
                                    </option>
                                  )
                                )}
                              </select>
                            )}
                            {canAccept && (
                              <button
                                type="button"
                                className="hud-tag border-[var(--cp-cyan)] text-[var(--cp-cyan)]"
                                onClick={() => acceptTrampo(t.id)}
                              >
                                <Check size={10} /> ACEITAR TRAMPO
                              </button>
                            )}
                            {t.status !== "disponivel" && acceptor && (
                              <span className="hud-tag text-[10px] text-[var(--cp-dim)]">
                                {acceptor.nome}
                              </span>
                            )}
                            {coords && (
                              <button
                                type="button"
                                className="hud-tag border-[var(--cp-cyan)] text-[var(--cp-cyan)]"
                                onClick={() => {
                                  gotoCoords(coords, t.titulo);
                                  setCanalOpen(false);
                                }}
                              >
                                <Crosshair size={10} /> VER NO MAPA
                              </button>
                            )}
                            {isCanal && (
                              <>
                                <button
                                  type="button"
                                  className="hud-tag"
                                  onClick={() => openTrampoEditor(t)}
                                >
                                  <Pencil size={10} /> EDITAR
                                </button>
                                <button
                                  type="button"
                                  className="hud-tag border-[var(--cp-yellow)] text-[var(--cp-yellow)]"
                                  onClick={() => deleteTrampo(t.id)}
                                >
                                  <Trash2 size={10} /> EXCLUIR
                                </button>
                              </>
                            )}
                          </div>
                        </div>
                      );
                    })}
                    {trampos.length === 0 && (
                      <p className="py-3 text-center text-xs text-[var(--cp-dim)]">
                        NENHUM TRAMPO PUBLICADO AINDA
                      </p>
                    )}
                  </div>
                </div>
              )}

              {/* ============================== POIs ============================== */}
              {tab === "POIS" && (
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="hud-label text-xs text-[var(--cp-red)]">
                      // POINTS OF INTEREST NO MAPA
                    </span>
                    {isCanal && (
                      <button
                        type="button"
                        className="hud-btn hud-btn-primary px-2 py-1 text-[10px]"
                        onClick={() => openPoiEditor()}
                      >
                        <Plus size={12} /> NOVO POI
                      </button>
                    )}
                  </div>

                  {isCanal && editingPoi && (
                    <form
                      onSubmit={submitPoi}
                      className="space-y-2 border border-[var(--cp-red)]/50 bg-[rgba(255,0,60,0.05)] p-2.5"
                    >
                      <span className="hud-label text-[10px] text-[var(--cp-red)]">
                        {pois.some((p) => p.id === editingPoi.id) ? "// EDITAR POI" : "// NOVO POI"}
                      </span>
                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                        <input
                          className="hud-input"
                          placeholder="Nome do POI"
                          value={editingPoi.nome}
                          onChange={(e) =>
                            setEditingPoi({ ...editingPoi, nome: e.target.value })
                          }
                        />
                        <div className="flex gap-1.5">
                          <input
                            className="hud-input num text-xs"
                            placeholder="LNG, LAT"
                            value={editingPoi.coordsText}
                            onChange={(e) => {
                              setEditingPoi({ ...editingPoi, coordsText: e.target.value });
                              setError(null);
                            }}
                          />
                          <button
                            type="button"
                            className="hud-btn shrink-0 px-2 text-[10px]"
                            onClick={requestPoiCoordPick}
                          >
                            <MapPin size={11} /> MAPA
                          </button>
                        </div>
                      </div>
                      <textarea
                        rows={2}
                        className="hud-input resize-none"
                        placeholder="Descrição do POI..."
                        value={editingPoi.descricao}
                        onChange={(e) =>
                          setEditingPoi({ ...editingPoi, descricao: e.target.value })
                        }
                      />
                      <div>
                        <span className="hud-label mb-1 block text-[9px] text-[var(--cp-dim)]">
                          ÍCONE DO POI
                        </span>
                        <div className="grid grid-cols-3 gap-1 sm:grid-cols-4 md:grid-cols-6">
                          {CANAL_POI_ICONS.map((icon) => {
                            const selected = editingPoi.icone === icon.id;
                            return (
                              <button
                                key={icon.id}
                                type="button"
                                onClick={() =>
                                  setEditingPoi({ ...editingPoi, icone: icon.id })
                                }
                                className={`flex flex-col items-center gap-0.5 border px-1 py-1.5 text-[9px] leading-tight ${
                                  selected
                                    ? "border-[var(--cp-cyan)] bg-[rgba(0,240,255,0.08)]"
                                    : "border-[var(--cp-line)] hover:border-[var(--cp-cyan)]"
                                }`}
                              >
                                <span className="text-base leading-none" style={{ color: icon.cor }}>
                                  {icon.simbolo}
                                </span>
                                <span className="hud-label text-center text-[8px] text-[var(--cp-text)]/90">
                                  {icon.nome}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <button type="submit" className="hud-btn hud-btn-primary flex-1 text-xs">
                          SALVAR POI
                        </button>
                        <button
                          type="button"
                          className="hud-btn text-xs"
                          onClick={() => {
                            setEditingPoi(null);
                            setError(null);
                          }}
                        >
                          CANCELAR
                        </button>
                      </div>
                    </form>
                  )}

                  <div className="max-h-[42vh] space-y-2 overflow-y-auto pr-0.5">
                    {pois.map((poi) => {
                      const meta = poiIconMeta(poi.icone);
                      const linked = trampos.filter((t) => t.poiId === poi.id);
                      return (
                        <div key={poi.id} className="border border-[var(--cp-line)] p-2">
                          <div className="flex items-start gap-2">
                            <span
                              className="flex h-8 w-8 shrink-0 items-center justify-center border text-lg leading-none"
                              style={{ borderColor: meta.cor, color: meta.cor }}
                              aria-hidden
                            >
                              {meta.simbolo}
                            </span>
                            <div className="min-w-0 flex-1">
                              <div className="flex items-start justify-between gap-2">
                                <p className="hud-label text-sm text-white">{poi.nome}</p>
                                <span className="hud-label shrink-0 text-[9px] text-[var(--cp-dim)]">
                                  {meta.nome.toUpperCase()} ·{" "}
                                  {poi.coords[1].toFixed(4)}, {poi.coords[0].toFixed(4)}
                                </span>
                              </div>
                              {poi.descricao && (
                                <p className="mt-0.5 text-xs text-[var(--cp-text)]/90">
                                  {poi.descricao}
                                </p>
                              )}
                              {linked.length > 0 && (
                                <div className="mt-1 space-y-0.5">
                                  <span className="hud-label block text-[9px] text-[var(--cp-dim)]">
                                    TRAMPOS VINCULADOS ({linked.length})
                                  </span>
                                  {linked.map((t) => (
                                    <p key={t.id} className="text-[11px] text-[var(--cp-text)]/90">
                                      <span
                                        style={{ color: TRAMPO_STATUS_COLOR[t.status] }}
                                        className="hud-label text-[9px]"
                                      >
                                        [{TRAMPO_STATUS_LABEL[t.status]}]
                                      </span>{" "}
                                      {t.titulo}{" "}
                                      <span className="num text-[var(--cp-red)]">
                                        €$ {t.pagamentoEddies.toLocaleString("pt-BR")}
                                      </span>
                                    </p>
                                  ))}
                                </div>
                              )}
                            </div>
                          </div>
                          <div className="mt-2 flex flex-wrap gap-1">
                            <button
                              type="button"
                              className="hud-tag border-[var(--cp-cyan)] text-[var(--cp-cyan)]"
                              onClick={() => {
                                gotoCoords(poi.coords, poi.nome);
                                setCanalOpen(false);
                              }}
                            >
                              <Crosshair size={10} /> VER NO MAPA
                            </button>
                            {isCanal && (
                              <>
                                <button
                                  type="button"
                                  className="hud-tag"
                                  onClick={() => openPoiEditor(poi)}
                                >
                                  <Pencil size={10} /> EDITAR
                                </button>
                                <button
                                  type="button"
                                  className="hud-tag border-[var(--cp-yellow)] text-[var(--cp-yellow)]"
                                  onClick={() => deletePoi(poi.id)}
                                >
                                  <Trash2 size={10} /> EXCLUIR
                                </button>
                              </>
                            )}
                          </div>
                        </div>
                      );
                    })}
                    {pois.length === 0 && (
                      <p className="py-3 text-center text-xs text-[var(--cp-dim)]">
                        NENHUM POI MARCADO NO MAPA AINDA
                      </p>
                    )}
                  </div>
                </div>
              )}

              {/* ============================== ROTAS ============================== */}
              {tab === "ROTAS" && (
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="hud-label text-xs text-[var(--cp-red)]">
                      // ROTAS DE POLÍCIA · VIGILANTES · CARAVANAS
                    </span>
                    {isCanal && (
                      <button
                        type="button"
                        className="hud-btn hud-btn-primary px-2 py-1 text-[10px]"
                        onClick={() => {
                          setRouteFormOpen((v) => !v);
                          setError(null);
                        }}
                      >
                        <Plus size={12} /> NOVA ROTA
                      </button>
                    )}
                  </div>

                  {isCanal && routeFormOpen && (
                    <form
                      onSubmit={submitRouteForm}
                      className="space-y-2 border border-[var(--cp-red)]/50 bg-[rgba(255,0,60,0.05)] p-2.5"
                    >
                      <span className="hud-label text-[10px] text-[var(--cp-red)]">
                        // NOVA ROTA · DESENHAR NO MAPA
                      </span>
                      <input
                        className="hud-input"
                        placeholder="Nome da rota (ex.: Patrulha Centro)"
                        value={routeNome}
                        onChange={(e) => setRouteNome(e.target.value)}
                      />
                      <div className="grid grid-cols-3 gap-1">
                        {CANAL_ROUTE_TYPES.map((rt) => {
                          const selected = routeTipo === rt.id;
                          return (
                            <button
                              key={rt.id}
                              type="button"
                              onClick={() => setRouteTipo(rt.id)}
                              className={`flex flex-col items-center gap-0.5 border px-1 py-1.5 text-[10px] ${
                                selected
                                  ? "bg-[rgba(255,255,255,0.06)]"
                                  : "border-[var(--cp-line)] opacity-70"
                              }`}
                              style={
                                selected
                                  ? { borderColor: rt.cor, color: rt.cor }
                                  : undefined
                              }
                            >
                              <span className="text-base leading-none" style={{ color: rt.cor }}>
                                {rt.simbolo}
                              </span>
                              <span className="hud-label text-[10px]">{rt.nome}</span>
                              <span className="text-[9px] text-[var(--cp-dim)]">
                                {rt.descricao}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                      <textarea
                        rows={2}
                        className="hud-input resize-none"
                        placeholder="Descrição / intel da rota (opcional)..."
                        value={routeDescricao}
                        onChange={(e) => setRouteDescricao(e.target.value)}
                      />
                      <p className="text-[10px] text-[var(--cp-dim)]">
                        // O painel fecha e você clica no mapa para marcar os pontos da rota.
                        Mínimo 2 pontos; finalize no banner do NETNAV.
                      </p>
                      <div className="flex gap-2">
                        <button type="submit" className="hud-btn hud-btn-primary flex-1 text-xs">
                          <Navigation size={12} /> DESENHAR NO MAPA
                        </button>
                        <button
                          type="button"
                          className="hud-btn text-xs"
                          onClick={() => setRouteFormOpen(false)}
                        >
                          CANCELAR
                        </button>
                      </div>
                    </form>
                  )}

                  <div className="max-h-[42vh] space-y-2 overflow-y-auto pr-0.5">
                    {routes.map((route) => {
                      const meta = routeTypeMeta(route.tipo);
                      return (
                        <div key={route.id} className="border border-[var(--cp-line)] p-2">
                          <div className="flex items-start gap-2">
                            <span
                              className="flex h-8 w-8 shrink-0 items-center justify-center border text-base leading-none"
                              style={{ borderColor: meta.cor, color: meta.cor }}
                              aria-hidden
                            >
                              {meta.simbolo}
                            </span>
                            <div className="min-w-0 flex-1">
                              <div className="flex items-start justify-between gap-2">
                                <p className="hud-label text-sm text-white">{route.nome}</p>
                                <span
                                  className="hud-tag shrink-0"
                                  style={{ borderColor: meta.cor, color: meta.cor }}
                                >
                                  {meta.nome}
                                </span>
                              </div>
                              <p className="text-[10px] text-[var(--cp-dim)]">
                                {route.pontos.length} pontos ·{" "}
                                {route.ativa ? (
                                  <span className="text-[#4ade80]">ATIVA</span>
                                ) : (
                                  <span className="text-[var(--cp-dim)]">INATIVA</span>
                                )}
                              </p>
                              {route.descricao && (
                                <p className="mt-0.5 text-xs text-[var(--cp-text)]/90">
                                  {route.descricao}
                                </p>
                              )}
                            </div>
                          </div>
                          <div className="mt-2 flex flex-wrap gap-1">
                            {route.pontos[0] && (
                              <button
                                type="button"
                                className="hud-tag border-[var(--cp-cyan)] text-[var(--cp-cyan)]"
                                onClick={() => {
                                  gotoCoords(route.pontos[0], route.nome);
                                  setCanalOpen(false);
                                }}
                              >
                                <Crosshair size={10} /> VER NO MAPA
                              </button>
                            )}
                            {isCanal && (
                              <>
                                <button
                                  type="button"
                                  className="hud-tag"
                                  onClick={() => toggleRouteActive(route.id)}
                                >
                                  {route.ativa ? "DESATIVAR" : "ATIVAR"}
                                </button>
                                <button
                                  type="button"
                                  className="hud-tag border-[var(--cp-yellow)] text-[var(--cp-yellow)]"
                                  onClick={() => deleteRoute(route.id)}
                                >
                                  <Trash2 size={10} /> EXCLUIR
                                </button>
                              </>
                            )}
                          </div>
                        </div>
                      );
                    })}
                    {routes.length === 0 && (
                      <p className="py-3 text-center text-xs text-[var(--cp-dim)]">
                        NENHUMA ROTA DESENHADA AINDA
                      </p>
                    )}
                  </div>
                </div>
              )}

              {/* ============================ MISSÕES ============================ */}
              {tab === "MISSOES" && (
                <>
                  {isCanal ? (
                    <>
                      <div className="flex items-center justify-between">
                        <span className="hud-label text-xs text-[var(--cp-red)]">
                          // MISSÕES DO CANAL · FLAVOR ONLY
                        </span>
                        <button
                          type="button"
                          className="hud-btn hud-btn-primary px-2 py-1 text-[10px]"
                          onClick={() => openMissionEditor()}
                        >
                          <Plus size={12} /> NOVA MISSÃO
                        </button>
                      </div>

                      {editingMission && (
                        <form
                          onSubmit={submitMission}
                          className="space-y-2 border border-[var(--cp-red)]/50 bg-[rgba(255,0,60,0.05)] p-2.5"
                        >
                          <span className="hud-label text-[10px] text-[var(--cp-red)]">
                            {missions.some((m) => m.id === editingMission.id)
                              ? "// EDITAR MISSÃO"
                              : "// NOVA MISSÃO · FLAVOR ONLY"}
                          </span>
                          <div className="grid grid-cols-3 gap-1">
                            {(Object.keys(KIND_LABEL) as MissionKind[]).map((k) => (
                              <button
                                key={k}
                                type="button"
                                className={`hud-tag text-[9px] ${
                                  editingMission.kind === k
                                    ? "border-[var(--cp-red)] text-[var(--cp-red)]"
                                    : "text-[var(--cp-dim)]"
                                }`}
                                onClick={() => setEditingMission({ ...editingMission, kind: k })}
                              >
                                {KIND_LABEL[k]}
                              </button>
                            ))}
                          </div>
                          <input
                            className="hud-input"
                            placeholder="Título da missão"
                            value={editingMission.titulo}
                            onChange={(e) =>
                              setEditingMission({ ...editingMission, titulo: e.target.value })
                            }
                          />
                          <textarea
                            rows={3}
                            className="hud-input resize-none"
                            placeholder="Flavor / briefing narrativo..."
                            value={editingMission.flavor}
                            onChange={(e) =>
                              setEditingMission({ ...editingMission, flavor: e.target.value })
                            }
                          />
                          {editingMission.kind === "mapa" && (
                            <div className="space-y-1">
                              <div className="flex gap-1.5">
                                <input
                                  className="hud-input num text-xs"
                                  placeholder="LNG, LAT"
                                  value={missionCoordsText}
                                  onChange={(e) => {
                                    setMissionCoordsText(e.target.value);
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
                          {editingMission.kind === "para_outros" && (
                            <select
                              className="hud-input"
                              value={editingMission.destinatarioId ?? ""}
                              onChange={(e) =>
                                setEditingMission({
                                  ...editingMission,
                                  destinatarioId: e.target.value || undefined,
                                })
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
                          {editingMission.kind === "propria" && (
                            <p className="text-[10px] text-[var(--cp-dim)]">
                              // GIG PRÓPRIA DO CANAL · {player?.nome}
                            </p>
                          )}
                          <div className="flex gap-2">
                            <button
                              type="submit"
                              className="hud-btn hud-btn-primary flex-1 text-xs"
                            >
                              PUBLICAR MISSÃO
                            </button>
                            <button
                              type="button"
                              className="hud-btn text-xs"
                              onClick={() => {
                                setEditingMission(null);
                                setError(null);
                              }}
                            >
                              CANCELAR
                            </button>
                          </div>
                        </form>
                      )}

                      <div className="max-h-[36vh] space-y-2 overflow-y-auto pr-0.5">
                        {missions.map((m) => {
                          const dest = session.players.find((p) => p.id === m.destinatarioId);
                          return (
                            <div key={m.id} className="border border-[var(--cp-line)] p-2">
                              <div className="flex items-start justify-between gap-2">
                                <div>
                                  <p className="hud-label text-sm text-white">{m.titulo}</p>
                                  <p className="hud-label text-[10px] text-[var(--cp-dim)]">
                                    {KIND_LABEL[m.kind]}
                                    {dest ? ` · ${dest.nome}` : ""}
                                    {m.coords
                                      ? ` · ${m.coords[1].toFixed(4)}, ${m.coords[0].toFixed(4)}`
                                      : ""}
                                  </p>
                                </div>
                                <span
                                  className="hud-tag shrink-0"
                                  style={{
                                    borderColor: MISSION_STATUS_COLOR[m.status],
                                    color: MISSION_STATUS_COLOR[m.status],
                                  }}
                                >
                                  {MISSION_STATUS_LABEL[m.status]}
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
                                <button
                                  type="button"
                                  className="hud-tag"
                                  onClick={() => openMissionEditor(m)}
                                >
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
                        {missions.length === 0 && (
                          <p className="py-3 text-center text-xs text-[var(--cp-dim)]">
                            NENHUMA MISSÃO PUBLICADA AINDA
                          </p>
                        )}
                      </div>
                    </>
                  ) : (
                    <>
                      <span className="hud-label text-xs text-[var(--cp-red)]">
                        // SUAS MISSÕES · FLAVOR ONLY
                      </span>
                      <div className="max-h-[42vh] space-y-2 overflow-y-auto pr-0.5">
                        {visibleMissions.map((m) => (
                          <div key={m.id} className="border border-[var(--cp-line)] p-2">
                            <div className="flex items-start justify-between gap-2">
                              <p className="hud-label text-sm text-white">{m.titulo}</p>
                              <span
                                className="hud-tag shrink-0"
                                style={{
                                  borderColor: MISSION_STATUS_COLOR[m.status],
                                  color: MISSION_STATUS_COLOR[m.status],
                                }}
                              >
                                {MISSION_STATUS_LABEL[m.status]}
                              </span>
                            </div>
                            <p className="hud-label text-[10px] text-[var(--cp-dim)]">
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
                </>
              )}

              {error && <p className="hud-label text-[10px] text-[var(--cp-yellow)]">// {error}</p>}
              <p className="text-[10px] text-[var(--cp-dim)]">
                // SEM ROLAGEM DE DADOS · APENAS FLAVOR, POIs, TRAMPOS E ROTAS NO MAPA
              </p>
            </>
          )}
        </div>
      </HudPanel>
    </div>
  );
}
