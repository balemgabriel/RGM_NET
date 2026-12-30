"use client";

import { Briefcase, Crosshair, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { HudPanel } from "@/components/HudPanel";
import { useAgent } from "@/context/AgentContext";
import type { Gig, GigStatus } from "@/types/gig";

const STATUS_LABEL: Record<GigStatus, string> = {
  disponivel: "DISPONÍVEL",
  ativa: "ATIVA",
  concluida: "CONCLUÍDA",
  falha: "FALHA",
};

const STATUS_COLOR: Record<GigStatus, string> = {
  disponivel: "var(--cp-cyan)",
  ativa: "var(--cp-red)",
  concluida: "#4ade80",
  falha: "var(--cp-yellow)",
};

function emptyGig(): Gig {
  return {
    id: `gig-${Date.now()}`,
    titulo: "",
    fixer: "",
    pagamentoEddies: 0,
    nivelAmeaca: 2,
    status: "disponivel",
    briefing: "",
    destinoCoordenadas: undefined,
  };
}

function parseCoords(input: string): [number, number] | null {
  const parts = input.split(",").map((p) => Number(p.trim()));
  if (parts.length !== 2 || parts.some((n) => !Number.isFinite(n))) return null;
  const [lng, lat] = parts;
  if (lng < -180 || lng > 180 || lat < -90 || lat > 90) return null;
  return [lng, lat];
}

export function GigsModule() {
  const { state, gmMode, gotoCoords, saveGig, deleteGig } = useAgent();
  const [editing, setEditing] = useState<Gig | null>(null);
  const [coordsText, setCoordsText] = useState("");
  const [coordsError, setCoordsError] = useState<string | null>(null);

  const openEditor = (gig: Gig) => {
    setEditing(gig);
    setCoordsText(
      gig.destinoCoordenadas
        ? `${gig.destinoCoordenadas[0]}, ${gig.destinoCoordenadas[1]}`
        : ""
    );
    setCoordsError(null);
  };

  return (
    <div className="space-y-3 p-3 pb-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="hud-label text-xl text-[var(--cp-red)]">TRAMPOS // CONTRATOS</h1>
          <p className="text-xs text-[var(--cp-dim)]">
            {state.gigs.length} trampos na rede · POA-METRO
          </p>
        </div>
        {gmMode && (
          <button
            type="button"
            className="hud-btn hud-btn-primary text-xs"
            onClick={() => openEditor(emptyGig())}
          >
            <Plus size={14} /> NOVO TRAMPO
          </button>
        )}
      </div>

      {editing && (
        <HudPanel brackets elevated label="// EDITOR DE CONTRATO (GM)" code="GIG.EDT">
          <form
            className="space-y-2 p-3"
            onSubmit={(e) => {
              e.preventDefault();
              if (!editing.titulo.trim()) return;
              if (coordsText.trim()) {
                const coords = parseCoords(coordsText);
                if (!coords) {
                  setCoordsError("FORMATO INVÁLIDO // USE: LNG, LAT (EX: -51.2314, -30.0268)");
                  return;
                }
                saveGig({ ...editing, destinoCoordenadas: coords });
              } else {
                saveGig({ ...editing, destinoCoordenadas: undefined });
              }
              setEditing(null);
              setCoordsError(null);
            }}
          >
            <label className="block">
              <span className="hud-label text-[10px] text-[var(--cp-dim)]">TÍTULO</span>
              <input
                required
                className="hud-input"
                value={editing.titulo}
                onChange={(e) => setEditing({ ...editing, titulo: e.target.value })}
              />
            </label>
            <div className="grid grid-cols-2 gap-2">
              <label className="block">
                <span className="hud-label text-[10px] text-[var(--cp-dim)]">FIXER</span>
                <input
                  className="hud-input"
                  value={editing.fixer}
                  onChange={(e) => setEditing({ ...editing, fixer: e.target.value })}
                />
              </label>
              <label className="block">
                <span className="hud-label text-[10px] text-[var(--cp-dim)]">PAGAMENTO €$</span>
                <input
                  type="number"
                  min={0}
                  className="hud-input num"
                  value={editing.pagamentoEddies}
                  onChange={(e) =>
                    setEditing({ ...editing, pagamentoEddies: Number(e.target.value) || 0 })
                  }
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
                  value={editing.nivelAmeaca}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      nivelAmeaca: Math.max(1, Math.min(5, Number(e.target.value) || 1)),
                    })
                  }
                />
              </label>
              <label className="block">
                <span className="hud-label text-[10px] text-[var(--cp-dim)]">STATUS</span>
                <select
                  className="hud-input"
                  value={editing.status}
                  onChange={(e) =>
                    setEditing({ ...editing, status: e.target.value as GigStatus })
                  }
                >
                  {Object.entries(STATUS_LABEL).map(([key, label]) => (
                    <option key={key} value={key}>{label}</option>
                  ))}
                </select>
              </label>
            </div>
            <label className="block">
              <span className="hud-label text-[10px] text-[var(--cp-dim)]">
                DESTINO NO MAPA (LNG, LAT)
              </span>
              <input
                className="hud-input num"
                placeholder="-51.2314, -30.0268"
                value={coordsText}
                onChange={(e) => {
                  setCoordsText(e.target.value);
                  setCoordsError(null);
                }}
              />
            </label>
            {coordsError && (
              <p className="hud-label text-[10px] text-[var(--cp-yellow)]">{coordsError}</p>
            )}
            <label className="block">
              <span className="hud-label text-[10px] text-[var(--cp-dim)]">BRIEFING</span>
              <textarea
                rows={3}
                className="hud-input resize-none"
                value={editing.briefing}
                onChange={(e) => setEditing({ ...editing, briefing: e.target.value })}
              />
            </label>
            <div className="flex gap-2 pt-1">
              <button type="submit" className="hud-btn hud-btn-primary flex-1">
                SALVAR TRAMPO
              </button>
              <button type="button" className="hud-btn" onClick={() => setEditing(null)}>
                CANCELAR
              </button>
            </div>
          </form>
        </HudPanel>
      )}

      {state.gigs.map((gig, index) => (
        <HudPanel key={gig.id} code={`TRM.${String(index + 1).padStart(2, "0")}`}>
          <div className="p-3">
            <div className="mb-1 flex items-start justify-between gap-2">
              <h2 className="hud-label text-base leading-tight text-white">{gig.titulo}</h2>
              <span
                className="hud-tag shrink-0"
                style={{ borderColor: STATUS_COLOR[gig.status], color: STATUS_COLOR[gig.status] }}
              >
                {STATUS_LABEL[gig.status]}
              </span>
            </div>
            <div className="mb-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[var(--cp-dim)]">
              <span>FIXER: <b className="text-[var(--cp-text)]">{gig.fixer || "—"}</b></span>
              <span className="num text-[var(--cp-red)]">
                €$ {gig.pagamentoEddies.toLocaleString("pt-BR")}
              </span>
              <span className="flex items-center gap-1">
                AMEAÇA:
                {Array.from({ length: 5 }, (_, i) => (
                  <span
                    key={i}
                    className="inline-block h-2 w-1.5"
                    style={{
                      backgroundColor:
                        i < gig.nivelAmeaca ? "var(--cp-yellow)" : "rgba(255,255,255,0.12)",
                    }}
                  />
                ))}
              </span>
            </div>
            <p className="mb-3 text-sm leading-snug text-[var(--cp-text)]/90">{gig.briefing}</p>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                className="hud-btn text-xs"
                disabled={!gig.destinoCoordenadas}
                onClick={() =>
                  gig.destinoCoordenadas && gotoCoords(gig.destinoCoordenadas, gig.titulo)
                }
              >
                <Crosshair size={13} /> LOCALIZAR NO NETNAV
              </button>
              {gmMode && (
                <>
                  <button
                    type="button"
                    className="hud-btn text-xs"
                    onClick={() => openEditor(gig)}
                  >
                    EDITAR
                  </button>
                  <button
                    type="button"
                    className="hud-btn hud-btn-danger text-xs"
                    onClick={() => deleteGig(gig.id)}
                    aria-label={`Excluir ${gig.titulo}`}
                  >
                    <Trash2 size={13} />
                  </button>
                </>
              )}
            </div>
          </div>
        </HudPanel>
      ))}

      {state.gigs.length === 0 && (
        <div className="hud-panel p-6 text-center text-sm text-[var(--cp-dim)]">
          <Briefcase className="mx-auto mb-2 opacity-40" />
          NENHUM TRAMPO ATIVO NA REDE
        </div>
      )}
    </div>
  );
}
