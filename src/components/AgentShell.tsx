"use client";

import dynamic from "next/dynamic";
import {
  BookOpen,
  Briefcase,
  Download,
  Lock,
  LogIn,
  Map as MapIcon,
  Menu,
  Radio,
  RotateCcw,
  ShieldAlert,
  Upload,
  UserRound,
  X,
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
  { id: "GIGS", code: "02:JOB", label: "TRAMPOS", icon: Briefcase },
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
    requestOpenCreator,
  } = useAgent();
  const { session, canalOpen, setCanalOpen } = useCanal();

  const [homeOpen, setHomeOpen] = useState(true);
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
    <div className="relative h-[100dvh] w-full overflow-hidden bg-[var(--cp-bg)]">
      {/* MAPA EM TELA CHEIA — sempre montado no fundo */}
      <div className="absolute inset-0 z-0">
        <NetnavModule />
      </div>

      {/* TOPO FLUTUANTE: relógio, Eddies, Canal e GM_OVERRIDE */}
      <header className="pointer-events-none absolute inset-x-0 top-0 z-30 space-y-1.5 px-2 pt-2">
        <div className="pointer-events-auto flex items-center justify-between gap-2 border border-[var(--cp-line)] bg-[rgba(8,9,13,0.94)] px-2.5 py-1.5 backdrop-blur-md">
          <div className="flex min-w-0 items-center gap-2.5">
            <button
              type="button"
              onClick={() => setHomeOpen(true)}
              className="flex h-7 w-7 shrink-0 items-center justify-center border border-[var(--cp-line)] text-[var(--cp-cyan)] hover:border-[var(--cp-cyan)]"
              aria-label="Abrir menu principal"
              title="Menu principal"
            >
              <Menu size={14} />
            </button>
            <span className="hud-label hidden text-base leading-none tracking-[0.14em] text-[var(--cp-red)] sm:inline">
              RGM<span className="text-[var(--cp-yellow)]">_</span>NET
            </span>
            <div className="flex items-center gap-1.5">
              <label className="hud-label text-[10px] text-[var(--cp-dim)]" htmlFor="game-clock">
                HORA
              </label>
              <input
                id="game-clock"
                value={state.gameTime}
                onChange={(e) => setGameTime(e.target.value)}
                maxLength={5}
                className="hud-input num w-14 px-1 py-0 text-sm font-bold text-[var(--cp-cyan)]"
                aria-label="Relógio in-game editável"
              />
            </div>
            <div className="hidden items-center gap-1 min-[390px]:flex">
              <span className="hud-label text-[10px] text-[var(--cp-dim)]">€$</span>
              {gmMode ? (
                <input
                  type="number"
                  value={state.eddies}
                  onChange={(e) => setEddies(Number(e.target.value) || 0)}
                  className="hud-input num w-20 px-1 py-0 text-right text-sm font-bold text-[var(--cp-red)]"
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
          <div className="flex shrink-0 items-center gap-1.5">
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

        {gmMode && (
          <div className="pointer-events-auto flex flex-wrap items-center gap-1.5 border border-[var(--cp-red)]/50 bg-[rgba(8,9,13,0.94)] px-2.5 py-1.5 backdrop-blur-md">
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
              <Download size={11} /> TRAMPOS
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

      {/* MÓDULOS SOBRE O MAPA (TRAMPOS / FICHA / CODEX) */}
      {tab !== "NETNAV" && (
        <main
          key={tab}
          className={`absolute inset-x-0 z-20 overflow-y-auto px-2 py-2 sm:px-4 ${
            gmMode ? "top-[102px]" : "top-[62px]"
          } bottom-[70px]`}
        >
          <div className="mx-auto w-full max-w-2xl border border-[var(--cp-line)] bg-[rgba(8,9,13,0.9)] shadow-[0_0_30px_rgba(0,0,0,0.55)] backdrop-blur-md">
            {tab === "GIGS" && <GigsModule />}
            {tab === "FICHA" && <FichaModule />}
            {tab === "CODEX" && <CodexModule />}
          </div>
        </main>
      )}

      {/* NAVEGAÇÃO INFERIOR FLUTUANTE */}
      <nav
        className="absolute inset-x-0 bottom-0 z-30 border-t border-[var(--cp-line)] bg-[rgba(8,9,13,0.96)] pb-[env(safe-area-inset-bottom)] backdrop-blur-md"
        aria-label="Navegação principal"
      >
        <div className="mx-auto grid w-full max-w-2xl grid-cols-4">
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
        </div>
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

      {/* MENU PRINCIPAL */}
      {homeOpen && (
        <div className="absolute inset-0 z-[80] flex items-start justify-center overflow-y-auto bg-black/80 p-3 backdrop-blur-sm sm:items-center">
          <div className="my-auto w-full max-w-lg border border-[var(--cp-red)]/60 bg-[rgba(8,9,13,0.97)] shadow-[0_0_40px_rgba(255,0,60,0.25)]">
            <div className="flex items-start justify-between gap-2 border-b border-[var(--cp-line)] px-4 py-3">
              <div>
                <p className="hud-label text-[10px] tracking-[0.25em] text-[var(--cp-dim)]">
                  CYBERPUNK RED // AGENT OS
                </p>
                <h1 className="hud-label text-3xl leading-none tracking-[0.12em] text-[var(--cp-red)]">
                  RGM<span className="text-[var(--cp-yellow)]">_</span>NET
                </h1>
                <p className="mt-1 text-xs text-[var(--cp-dim)]">
                  Porto Alegre · Viamão · Canoas · Alvorada · Guaíba
                </p>
              </div>
              <button
                type="button"
                onClick={() => setHomeOpen(false)}
                className="flex h-7 w-7 items-center justify-center border border-[var(--cp-line)] text-[var(--cp-dim)] hover:border-[var(--cp-cyan)] hover:text-[var(--cp-cyan)]"
                aria-label="Fechar menu e continuar"
                title="Continuar no mapa"
              >
                <X size={14} />
              </button>
            </div>

            <div className="space-y-3 p-4">
              <div className="flex flex-wrap gap-1.5 text-[10px] hud-label">
                <span className="border border-[var(--cp-line)] px-2 py-1 text-[var(--cp-dim)]">
                  AGENTE:{" "}
                  <b className="text-[var(--cp-text)]">
                    {(() => {
                      const sheet =
                        state.sheets.find((s) => s.id === state.activeSheetId) ??
                        state.sheets[0];
                      return sheet ? `${sheet.vulgo} · ${sheet.role}` : "NENHUM";
                    })()}
                  </b>
                </span>
                <span className="border border-[var(--cp-line)] px-2 py-1 text-[var(--cp-dim)]">
                  CANAL:{" "}
                  <b className={session ? "text-[var(--cp-red)]" : "text-[var(--cp-text)]"}>
                    {session ? `${session.code} · ${session.nome}` : "SEM SESSÃO"}
                  </b>
                </span>
              </div>

              <div className="grid grid-cols-1 gap-2">
                <button
                  type="button"
                  className="flex items-center gap-3 border border-[var(--cp-red)]/60 bg-[rgba(255,0,60,0.06)] px-3 py-3 text-left transition-colors hover:border-[var(--cp-red)] hover:bg-[rgba(255,0,60,0.14)]"
                  onClick={() => {
                    setHomeOpen(false);
                    setTab("NETNAV");
                  }}
                >
                  <MapIcon size={22} className="shrink-0 text-[var(--cp-red)]" />
                  <span className="min-w-0">
                    <span className="hud-label block text-sm text-white">
                      ABRIR NETNAV // MAPA
                    </span>
                    <span className="block text-[11px] text-[var(--cp-dim)]">
                      Mapa interativo POA-METRO, territórios, rotas, POIs e missões do Canal.
                    </span>
                  </span>
                </button>

                <button
                  type="button"
                  className="flex items-center gap-3 border border-[var(--cp-line)] px-3 py-3 text-left transition-colors hover:border-[var(--cp-cyan)] hover:bg-[rgba(0,240,255,0.06)]"
                  onClick={() => {
                    setHomeOpen(false);
                    setTab("FICHA");
                    requestOpenCreator();
                  }}
                >
                  <UserRound size={22} className="shrink-0 text-[var(--cp-cyan)]" />
                  <span className="min-w-0">
                    <span className="hud-label block text-sm text-white">
                      CRIAR PERSONAGEM
                    </span>
                    <span className="block text-[11px] text-[var(--cp-dim)]">
                      Criador Cyberpunk RED: Complete Package, Edgerunner ou Streetrat, loja e
                      ficha completa.
                    </span>
                  </span>
                </button>

                <button
                  type="button"
                  className="flex items-center gap-3 border border-[var(--cp-line)] px-3 py-3 text-left transition-colors hover:border-[var(--cp-red)] hover:bg-[rgba(255,0,60,0.08)]"
                  onClick={() => {
                    setHomeOpen(false);
                    setCanalOpen(true);
                  }}
                >
                  <Radio size={22} className="shrink-0 text-[var(--cp-red)]" />
                  <span className="min-w-0">
                    <span className="hud-label block text-sm text-white">
                      CANAL // CRIAR SESSÃO
                    </span>
                    <span className="block text-[11px] text-[var(--cp-dim)]">
                      Seja o Canal: crie a sessão, gere o código, publique trampos, POIs e rotas.
                    </span>
                  </span>
                </button>

                <button
                  type="button"
                  className="flex items-center gap-3 border border-[var(--cp-line)] px-3 py-3 text-left transition-colors hover:border-[var(--cp-cyan)] hover:bg-[rgba(0,240,255,0.06)]"
                  onClick={() => {
                    setHomeOpen(false);
                    setCanalOpen(true);
                  }}
                >
                  <LogIn size={22} className="shrink-0 text-[var(--cp-cyan)]" />
                  <span className="min-w-0">
                    <span className="hud-label block text-sm text-white">
                      {session ? "ABRIR CANAL DA SESSÃO" : "ENTRAR EM SESSÃO"}
                    </span>
                    <span className="block text-[11px] text-[var(--cp-dim)]">
                      {session
                        ? `Sessão ativa ${session.code} — abra o painel do Canal.`
                        : "Entre com o código de 6 caracteres de um Canal ou crie a sua sessão."}
                    </span>
                  </span>
                </button>
              </div>

              <p className="text-center text-[10px] text-[var(--cp-dim)]">
                // DADOS SALVOS LOCALMENTE NESTE NAVEGADOR
              </p>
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
