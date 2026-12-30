"use client";

import dynamic from "next/dynamic";
import {
  BookOpen,
  Briefcase,
  Download,
  Lock,
  Map as MapIcon,
  Radio,
  RotateCcw,
  ShieldAlert,
  Upload,
  UserRound,
} from "lucide-react";
import { useRef, useState, type ChangeEvent } from "react";
import { useAgent } from "@/context/AgentContext";
import { useCanal } from "@/context/CanalContext";
import type { TabId } from "@/types/state";
import { CanalPanel } from "@/modules/Canal";
import { CodexModule } from "@/modules/Codex";
import { FichaModule } from "@/modules/Ficha";
import { GigsModule } from "@/modules/Gigs";
import { GlitchText } from "@/components/GlitchText";

const NetnavModule = dynamic(
  () => import("@/modules/Netnav").then((m) => m.NetnavModule),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-full items-center justify-center hud-label text-[var(--cp-cyan)] text-sm animate-pulse">
        // INICIALIZANDO NETNAV...
      </div>
    ),
  }
);

const TABS: { id: TabId; code: string; label: string; icon: typeof MapIcon }[] = [
  { id: "NETNAV", code: "01:MAP", label: "NETNAV", icon: MapIcon },
  { id: "GIGS", code: "02:GIG", label: "GIGS", icon: Briefcase },
  { id: "FICHA", code: "03:CHR", label: "FICHA", icon: UserRound },
  { id: "CODEX", code: "04:COD", label: "CODEX", icon: BookOpen },
];

export function AgentShell() {
  const {
    state,
    tab,
    setTab,
    gmMode,
    unlockGm,
    lockGm,
    setGameTime,
    setEddies,
    exportJson,
    importJson,
    resetState,
  } = useAgent();
  const { session, canalOpen, setCanalOpen } = useCanal();

  const [pinModal, setPinModal] = useState(false);
  const [pin, setPin] = useState("");
  const [pinError, setPinError] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 3000);
  };

  const handleUnlock = () => {
    if (unlockGm(pin)) {
      setPinModal(false);
      setPin("");
      setPinError(false);
      showToast("GM OVERRIDE // AUTORIZADO");
    } else {
      setPinError(true);
    }
  };

  const handleImport = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const ok = importJson(await file.text());
      showToast(ok ? "JSON IMPORTADO // OK" : "JSON INVÁLIDO");
    } catch {
      showToast("FALHA AO LER ARQUIVO");
    }
    e.target.value = "";
  };

  return (
    <div className="hud-grid-bg relative z-10 mx-auto flex h-[100dvh] w-full max-w-[540px] flex-col overflow-hidden border-x border-[var(--cp-line)]">
      {/* TOP BAR — Telemetria do Agent OS */}
      <header className="relative z-20 border-b border-[var(--cp-line)] bg-[rgba(8,9,13,0.94)]">
        <div className="flex items-center justify-between gap-2 px-3 py-2">
          <div className="flex items-center gap-2">
            <span className="hud-label text-lg leading-none tracking-[0.14em] text-[var(--cp-red)]">
              RGM<span className="text-[var(--cp-yellow)]">_</span>NET
            </span>
            <span className="hud-tag border-[var(--cp-cyan)]/50 text-[var(--cp-cyan)]">
              AGENT OS
            </span>
          </div>
          <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setCanalOpen(true)}
            className={`hud-label flex items-center gap-1 border px-2 py-1 text-[11px] ${
              session
                ? "border-[var(--cp-red)] text-[var(--cp-red)]"
                : "border-[var(--cp-cyan)]/60 text-[var(--cp-cyan)]"
            }`}
            aria-label="Abrir Canal da sessão"
          >
            <Radio size={12} />
            {session ? session.code : "CANAL"}
          </button>
          <button
            type="button"
            onClick={() =>
              gmMode ? lockGm() : (setPinModal(true), setPinError(false))
            }
            className={`hud-label flex items-center gap-1 border px-2 py-1 text-[11px] ${
              gmMode
                ? "border-[var(--cp-red)] bg-[var(--cp-red)] text-[#050608]"
                : "border-[var(--cp-yellow)]/60 text-[var(--cp-yellow)]"
            }`}
          >
            {gmMode ? <Lock size={12} /> : <ShieldAlert size={12} />}
            {gmMode ? "GM: ON" : "GM_OVERRIDE"}
          </button>
          </div>
        </div>

        <div className="flex items-center justify-between gap-2 border-t border-[var(--cp-line)]/70 px-3 py-1.5 text-xs">
          <div className="flex items-center gap-2">
            <label className="hud-label text-[10px] text-[var(--cp-dim)]" htmlFor="game-clock">
              HORA
            </label>
            <input
              id="game-clock"
              value={state.gameTime}
              onChange={(e) => setGameTime(e.target.value)}
              maxLength={5}
              className="hud-input num w-14 py-0 text-sm font-bold text-[var(--cp-cyan)]"
              aria-label="Relógio in-game editável"
            />
          </div>
          <div className="flex items-center gap-1.5">
            <span className="hud-label text-[10px] text-[var(--cp-dim)]">€$</span>
            {gmMode ? (
              <input
                type="number"
                value={state.eddies}
                onChange={(e) => setEddies(Number(e.target.value) || 0)}
                className="hud-input num w-20 py-0 text-right text-sm font-bold text-[var(--cp-red)]"
                aria-label="Saldo em Eddies"
              />
            ) : (
              <GlitchText
                value={state.eddies.toLocaleString("pt-BR")}
                className="text-sm font-bold text-[var(--cp-red)]"
              />
            )}
          </div>
        </div>

        <div className="flex items-center justify-between border-t border-[var(--cp-line)]/50 px-3 py-1 text-[10px] hud-label text-[var(--cp-dim)]">
          <span className="flex items-center gap-1.5">
            <span className="inline-block h-1.5 w-1.5 bg-[var(--cp-cyan)] shadow-[0_0_6px_var(--cp-cyan)]" />
            NET: ONLINE // POA-METRO
          </span>
          <span className="num">SYS//RGM-051 · CRC: OK</span>
        </div>

        {gmMode && (
          <div className="flex flex-wrap items-center gap-1.5 border-t border-[var(--cp-red)]/50 bg-[rgba(255,0,60,0.08)] px-3 py-1.5">
            <span className="hud-label mr-auto text-[10px] text-[var(--cp-red)]">
              // MODO MESTRE
            </span>
            <button
              type="button"
              className="hud-label flex items-center gap-1 border border-[var(--cp-line)] px-1.5 py-0.5 text-[10px] hover:border-[var(--cp-cyan)]"
              onClick={() => exportJson("rgm_net_mapa.json", { territories: state.territories })}
            >
              <Download size={11} /> MAPA
            </button>
            <button
              type="button"
              className="hud-label flex items-center gap-1 border border-[var(--cp-line)] px-1.5 py-0.5 text-[10px] hover:border-[var(--cp-cyan)]"
              onClick={() => exportJson("rgm_net_gigs.json", state.gigs)}
            >
              <Download size={11} /> GIGS
            </button>
            <button
              type="button"
              className="hud-label flex items-center gap-1 border border-[var(--cp-line)] px-1.5 py-0.5 text-[10px] hover:border-[var(--cp-cyan)]"
              onClick={() => exportJson("rgm_net_backup.json")}
            >
              <Download size={11} /> ALL
            </button>
            <button
              type="button"
              className="hud-label flex items-center gap-1 border border-[var(--cp-line)] px-1.5 py-0.5 text-[10px] hover:border-[var(--cp-cyan)]"
              onClick={() => fileRef.current?.click()}
            >
              <Upload size={11} /> IMPORT
            </button>
            <button
              type="button"
              className="hud-label flex items-center gap-1 border border-[var(--cp-yellow)]/50 px-1.5 py-0.5 text-[10px] text-[var(--cp-yellow)] hover:bg-[rgba(252,238,10,0.12)]"
              onClick={() => {
                if (window.confirm("Restaurar dados iniciais? O progresso local será perdido.")) {
                  resetState();
                  showToast("DADOS RESTAURADOS");
                }
              }}
            >
              <RotateCcw size={11} /> RESET
            </button>
            <input
              ref={fileRef}
              type="file"
              accept="application/json,.json"
              className="hidden"
              onChange={handleImport}
            />
          </div>
        )}
      </header>

      {/* VIEWPORT PRINCIPAL */}
      <main className="relative min-h-0 flex-1 overflow-y-auto" key={tab}>
        {tab === "NETNAV" && <NetnavModule />}
        {tab === "GIGS" && <GigsModule />}
        {tab === "FICHA" && <FichaModule />}
        {tab === "CODEX" && <CodexModule />}
      </main>

      {/* BOTTOM DOCK */}
      <nav
        className="relative z-20 grid grid-cols-4 border-t border-[var(--cp-line)] bg-[rgba(8,9,13,0.96)]"
        aria-label="Navegação principal"
      >
        {TABS.map(({ id, code, label, icon: Icon }) => {
          const active = tab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`relative flex flex-col items-center gap-0.5 py-2 transition-colors ${
                active ? "text-[var(--cp-red)]" : "text-[var(--cp-dim)] hover:text-white"
              }`}
              aria-current={active ? "page" : undefined}
            >
              {active && (
                <span className="absolute inset-x-2 top-0 h-[3px] bg-[var(--cp-red)] shadow-[0_0_8px_var(--cp-red)]" />
              )}
              <Icon size={18} strokeWidth={active ? 2.4 : 1.7} />
              <span className="hud-label text-[11px]">{label}</span>
              <span className="num text-[9px] tracking-wider opacity-70">{code}</span>
            </button>
          );
        })}
      </nav>

      {/* MODAL DE PIN DO MODO MESTRE */}
      {pinModal && (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="hud-panel hud-panel-elevated w-full max-w-xs p-5" role="dialog" aria-modal="true">
            <div className="mb-3 flex items-center gap-2 text-[var(--cp-yellow)]">
              <ShieldAlert size={18} />
              <h2 className="hud-label text-base">GM_OVERRIDE // PIN</h2>
            </div>
            <p className="mb-3 text-sm text-[var(--cp-dim)]">
              Acesso restrito ao Mestre. PIN padrão: <span className="num text-[var(--cp-cyan)]">2077</span>
            </p>
            <input
              type="password"
              inputMode="numeric"
              autoFocus
              value={pin}
              onChange={(e) => {
                setPin(e.target.value);
                setPinError(false);
              }}
              onKeyDown={(e) => e.key === "Enter" && handleUnlock()}
              placeholder="••••"
              className="hud-input num mb-3 text-center text-2xl tracking-[0.4em]"
            />
            {pinError && (
              <p className="mb-2 text-xs hud-label text-[var(--cp-yellow)]">// ACESSO NEGADO</p>
            )}
            <div className="flex gap-2">
              <button type="button" className="hud-btn hud-btn-primary flex-1" onClick={handleUnlock}>
                AUTORIZAR
              </button>
              <button type="button" className="hud-btn" onClick={() => setPinModal(false)}>
                CANCELAR
              </button>
            </div>
          </div>
        </div>
      )}

      <CanalPanel />

      {toast && (
        <div className="pointer-events-none absolute bottom-20 left-1/2 z-50 -translate-x-1/2 border border-[var(--cp-cyan)] bg-[var(--cp-surface)] px-3 py-1.5 text-xs hud-label text-[var(--cp-cyan)] whitespace-nowrap">
          {toast}
        </div>
      )}
    </div>
  );
}
