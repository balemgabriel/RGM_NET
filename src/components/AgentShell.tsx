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
import { BitmapDither } from "@/components/BitmapDither";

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
        <div className="pointer-events-auto flex items-center justify-between gap-1.5 border-2 border-[var(--branco)] bg-black px-1.5 py-1 shadow-[4px_4px_0_var(--vermelho)] sm:gap-2 sm:px-2.5">
          <div className="flex min-w-0 items-center gap-1.5 sm:gap-2.5">
            <button
              type="button"
              onClick={() => setHomeOpen(true)}
              className="flex h-7 w-7 shrink-0 items-center justify-center border-2 border-[var(--branco)] bg-black text-[var(--branco)] hover:bg-[var(--amarelo)] hover:text-black"
              aria-label="Abrir menu principal"
              title="Menu principal"
            >
              <Menu size={16} />
            </button>
            <img
              src="/icons/chimarrao.gif"
              alt="RM_NET"
              className="h-7 w-7 shrink-0 border-2 border-[var(--branco)] bg-black object-contain sm:h-8 sm:w-8"
            />
            <span className="hud-label hidden text-xl leading-none text-[var(--vermelho)] sm:inline">
              RM<span className="text-[var(--amarelo)]">_</span>NET
            </span>
            <div className="flex items-center gap-1">
              <label
                className="hud-label hidden text-[10px] text-[var(--cp-dim)] sm:inline"
                htmlFor="game-clock"
              >
                HORA
              </label>
              <input
                id="game-clock"
                value={state.gameTime}
                onChange={(e) => setGameTime(e.target.value)}
                maxLength={5}
                className="hud-input num w-11 px-1 py-0 text-center text-base text-[var(--cp-cyan)] sm:w-14"
                aria-label="Relógio in-game editável"
              />
            </div>
            <div className="flex shrink-0 items-center gap-1">
              <span className="hud-label hidden text-[10px] text-[var(--cp-dim)] sm:inline">
                €$
              </span>
              {gmMode ? (
                <input
                  type="number"
                  value={state.eddies}
                  onChange={(e) => setEddies(Number(e.target.value) || 0)}
                  className="hud-input num w-16 px-1 py-0 text-right text-base text-[var(--cp-red)] sm:w-20"
                  aria-label="Saldo em Eddies"
                />
              ) : (
                <GlitchText
                  value={state.eddies.toLocaleString("pt-BR")}
                  className="text-base text-[var(--cp-red)]"
                />
              )}
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-1 sm:gap-1.5">
            <button
              type="button"
              onClick={() => setCanalOpen(true)}
              className={`hud-label flex items-center gap-1 border-2 px-1.5 py-0.5 text-[11px] sm:px-2 ${
                session
                  ? "border-[var(--branco)] bg-[var(--vermelho)] text-white"
                  : "border-[var(--branco)] bg-black text-[var(--verde)] hover:bg-[var(--verde)] hover:text-black"
              }`}
              aria-label="Abrir Canal da sessão"
            >
              <Radio size={14} />
              {session ? session.code : "CANAL"}
            </button>
            <button
              type="button"
              onClick={() =>
                gmMode ? lockGm() : (setPinModal(true), setPinError(false))
              }
              className={`hud-label flex items-center gap-1 border-2 px-1.5 py-0.5 text-[11px] sm:px-2 ${
                gmMode
                  ? "border-[var(--branco)] bg-[var(--vermelho)] text-white"
                  : "border-[var(--amarelo)] bg-black text-[var(--amarelo)] hover:bg-[var(--amarelo)] hover:text-black"
              }`}
            >
              {gmMode ? <Lock size={14} /> : <ShieldAlert size={14} />}
              <span className="hidden min-[380px]:inline">
                {gmMode ? "GM: ON" : "GM_OVERRIDE"}
              </span>
              <span className="min-[380px]:hidden">GM</span>
            </button>
          </div>
        </div>

        {gmMode && (
          <div className="pointer-events-auto flex flex-wrap items-center gap-1.5 border-2 border-[var(--vermelho)] bg-black px-2.5 py-1 shadow-[4px_4px_0_var(--vermelho)]">
            <span className="hud-label mr-auto text-[10px] text-[var(--vermelho)]">
              // MODO MESTRE
            </span>
            <button
              type="button"
              className="hud-label flex items-center gap-1 border-2 border-[var(--linha)] px-1.5 py-0.5 text-[10px] hover:border-[var(--branco)] hover:bg-[var(--branco)] hover:text-black"
              onClick={() => exportJson("rm_net_mapa.json", { territories: state.territories })}
            >
              <Download size={13} /> MAPA
            </button>
            <button
              type="button"
              className="hud-label flex items-center gap-1 border-2 border-[var(--linha)] px-1.5 py-0.5 text-[10px] hover:border-[var(--branco)] hover:bg-[var(--branco)] hover:text-black"
              onClick={() => exportJson("rm_net_gigs.json", state.gigs)}
            >
              <Download size={13} /> TRAMPOS
            </button>
            <button
              type="button"
              className="hud-label flex items-center gap-1 border-2 border-[var(--linha)] px-1.5 py-0.5 text-[10px] hover:border-[var(--branco)] hover:bg-[var(--branco)] hover:text-black"
              onClick={() => exportJson("rm_net_backup.json")}
            >
              <Download size={13} /> ALL
            </button>
            <button
              type="button"
              className="hud-label flex items-center gap-1 border-2 border-[var(--linha)] px-1.5 py-0.5 text-[10px] hover:border-[var(--branco)] hover:bg-[var(--branco)] hover:text-black"
              onClick={() => fileRef.current?.click()}
            >
              <Upload size={13} /> IMPORT
            </button>
            <button
              type="button"
              className="hud-label flex items-center gap-1 border-2 border-[var(--amarelo)] px-1.5 py-0.5 text-[10px] text-[var(--amarelo)] hover:bg-[var(--amarelo)] hover:text-black"
              onClick={() => {
                if (window.confirm("Restaurar dados iniciais? O progresso local será perdido.")) {
                  resetState();
                  showToast("DADOS RESTAURADOS");
                }
              }}
            >
              <RotateCcw size={13} /> RESET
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
            gmMode ? "top-[124px]" : "top-[72px]"
          } bottom-[86px]`}
        >
          <div className="mx-auto w-full max-w-2xl border-[3px] border-[var(--branco)] bg-black shadow-[8px_8px_0_var(--vermelho)]">
            {tab === "GIGS" && <GigsModule />}
            {tab === "FICHA" && <FichaModule />}
            {tab === "CODEX" && <CodexModule />}
          </div>
        </main>
      )}

      {/* NAVEGAÇÃO INFERIOR FLUTUANTE */}
      <nav
        className="absolute inset-x-0 bottom-0 z-30 border-t-[3px] border-[var(--branco)] bg-black pb-[env(safe-area-inset-bottom)]"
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
                className={`relative flex flex-col items-center gap-0 border-r-2 border-[var(--linha)] px-1 py-1.5 last:border-r-0 ${
                  active
                    ? "bg-[var(--amarelo)] text-black"
                    : "bg-black text-[var(--cp-dim)] hover:bg-[var(--branco)] hover:text-black"
                }`}
                aria-current={active ? "page" : undefined}
              >
                <Icon size={20} strokeWidth={2} />
                <span className="hud-label text-[11px]">{label}</span>
                <span className="num text-[9px] opacity-80">{code}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* MODAL DE PIN DO MODO MESTRE */}
      {pinModal && (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/90 p-4">
          <div className="hud-panel hud-panel-elevated w-full max-w-sm" role="dialog" aria-modal="true">
            <div className="hud-window-bar hud-label">
              <span className="hud-window-title">gm_override.exe</span>
              <span className="hud-window-code">[PIN]</span>
            </div>
            <div className="p-3">
              <div className="mb-3 flex items-center gap-2 text-[var(--amarelo)]">
                <ShieldAlert size={20} />
                <h2 className="hud-label text-lg">GM_OVERRIDE // PIN</h2>
              </div>
              <p className="mb-3 text-sm text-[var(--cp-dim)]">
                Acesso restrito ao Mestre. PIN padrão:{" "}
                <span className="num text-[var(--branco)]">2077</span>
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
                <p className="mb-2 text-sm hud-label text-[var(--vermelho)]">
                  // ACESSO NEGADO
                </p>
              )}
              <div className="flex gap-2">
                <button type="button" className="hud-btn hud-btn-primary flex-1" onClick={handleUnlock}>
                  AUTORIZAR
                </button>
                <button
                  type="button"
                  className="hud-btn hud-btn-danger"
                  onClick={() => setPinModal(false)}
                >
                  CANCELAR
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MENU PRINCIPAL */}
      {homeOpen && (
        <div className="absolute inset-0 z-[80] flex items-start justify-center overflow-y-auto bg-black/90 p-3 sm:items-center">
          <div className="my-auto w-full max-w-xl border-[3px] border-[var(--branco)] bg-black shadow-[8px_8px_0_var(--vermelho)]">
            <div className="hud-window-bar hud-label">
              <span className="hud-window-title">rm_net.exe</span>
              <button
                type="button"
                className="hud-window-code cursor-pointer hover:underline"
                onClick={() => setHomeOpen(false)}
                aria-label="Fechar menu e continuar"
                title="Continuar no mapa"
              >
                [X]
              </button>
            </div>

            <div className="p-3">
              <div className="flex items-center gap-3">
                <img
                  src="/icons/chimarrao.gif"
                  alt="RM_NET"
                  className="h-16 w-16 shrink-0 border-2 border-[var(--branco)] bg-black object-contain sm:h-20 sm:w-20"
                />
                <div className="min-w-0">
                  <p className="hud-label text-xs text-[var(--cp-dim)]">
                    // terminal de rede regional · poa-metro
                  </p>
                  <h1 className="hud-label mt-0.5 text-3xl leading-none text-[var(--vermelho)]">
                    RM<span className="text-[var(--amarelo)]">_</span>NET
                  </h1>
                  <p className="mt-1 text-sm text-[var(--cp-dim)]">
                    Porto Alegre · Viamão · Canoas · Alvorada · Guaíba
                  </p>
                </div>
              </div>

              <div className="mt-3 space-y-0.5 border-y-2 border-[var(--linha)] py-2 text-sm">
                <p>
                  <span className="text-[var(--cp-dim)]">{state.gameTime}</span>{" "}
                  <span className="text-[var(--verde)]">SISTEMA&gt;</span>{" "}
                  <span>nó POA-METRO conectado_</span>
                </p>
                <p>
                  <span className="text-[var(--cp-dim)]">{state.gameTime}</span>{" "}
                  <span className="text-[var(--cp-dim)]">AGENTE&gt;</span>{" "}
                  <span>
                    {(() => {
                      const sheet =
                        state.sheets.find((s) => s.id === state.activeSheetId) ??
                        state.sheets[0];
                      return sheet
                        ? `${sheet.vulgo} · ${sheet.role}`
                        : "nenhum agente criado";
                    })()}
                  </span>
                </p>
                <p>
                  <span className="text-[var(--cp-dim)]">{state.gameTime}</span>{" "}
                  <span className={session ? "text-[var(--verde)]" : "text-[var(--amarelo)]"}>
                    CANAL&gt;
                  </span>{" "}
                  <span>
                    {session
                      ? `${session.code} · ${session.nome} — online`
                      : "sem sessão ativa"}
                  </span>
                </p>
              </div>

              <div className="mt-3 grid grid-cols-1 gap-2">
                <button
                  type="button"
                  className="flex items-center gap-3 border-[3px] border-[var(--branco)] bg-[var(--verde)] px-3 py-1.5 text-left text-black hover:translate-x-1 hover:shadow-[4px_4px_0_var(--branco)]"
                  onClick={() => {
                    setHomeOpen(false);
                    setTab("NETNAV");
                  }}
                >
                  <MapIcon size={26} className="shrink-0" />
                  <span className="min-w-0">
                    <span className="hud-label block text-lg leading-none">
                      ABRIR NETNAV // MAPA
                    </span>
                    <span className="block text-xs leading-tight">
                      Mapa POA-METRO, territórios, POIs, rotas e missões do Canal.
                    </span>
                  </span>
                </button>

                <button
                  type="button"
                  className="flex items-center gap-3 border-[3px] border-[var(--branco)] bg-[var(--amarelo)] px-3 py-1.5 text-left text-black hover:translate-x-1 hover:shadow-[4px_4px_0_var(--branco)]"
                  onClick={() => {
                    setHomeOpen(false);
                    setTab("FICHA");
                    requestOpenCreator();
                  }}
                >
                  <UserRound size={26} className="shrink-0" />
                  <span className="min-w-0">
                    <span className="hud-label block text-lg leading-none">
                      CRIAR PERSONAGEM
                    </span>
                    <span className="block text-xs leading-tight">
                      Cyberpunk RED: Complete Package, Edgerunner ou Streetrat, loja e ficha.
                    </span>
                  </span>
                </button>

                <button
                  type="button"
                  className="flex items-center gap-3 border-[3px] border-[var(--branco)] bg-[var(--vermelho)] px-3 py-1.5 text-left text-white hover:translate-x-1 hover:shadow-[4px_4px_0_var(--branco)]"
                  onClick={() => {
                    setHomeOpen(false);
                    setCanalOpen(true);
                  }}
                >
                  <Radio size={26} className="shrink-0" />
                  <span className="min-w-0">
                    <span className="hud-label block text-lg leading-none">
                      CANAL // CRIAR SESSÃO
                    </span>
                    <span className="block text-xs leading-tight">
                      Seja o Canal: código da sessão, trampos, POIs e rotas no mapa.
                    </span>
                  </span>
                </button>

                <button
                  type="button"
                  className="flex items-center gap-3 border-[3px] border-[var(--branco)] bg-black px-3 py-1.5 text-left text-[var(--branco)] hover:translate-x-1 hover:bg-[var(--branco)] hover:text-black hover:shadow-[4px_4px_0_var(--vermelho)]"
                  onClick={() => {
                    setHomeOpen(false);
                    setCanalOpen(true);
                  }}
                >
                  <LogIn size={26} className="shrink-0" />
                  <span className="min-w-0">
                    <span className="hud-label block text-lg leading-none">
                      {session ? "ABRIR CANAL DA SESSÃO" : "ENTRAR EM SESSÃO"}
                    </span>
                    <span className="block text-xs leading-tight">
                      {session
                        ? `Sessão ativa ${session.code} — abra o painel do Canal.`
                        : "Entre com o código de 6 caracteres de um Canal."}
                    </span>
                  </span>
                </button>
              </div>
            </div>

            <div className="flex justify-end border-t-[3px] border-[var(--branco)] bg-black px-2 py-1">
              <BitmapDither width={240} height={32} color="#eb0037" corner="br" />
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
