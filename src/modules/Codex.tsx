"use client";

import { useState } from "react";
import { HudPanel } from "@/components/HudPanel";
import { useAgent } from "@/context/AgentContext";

export function CodexModule() {
  const { state } = useAgent();
  const [query, setQuery] = useState("");

  const q = query.trim().toLowerCase();
  const factions = state.factions.filter(
    (f) => !q || f.nome.toLowerCase().includes(q) || f.sigla.toLowerCase().includes(q)
  );
  const lore = state.lore.filter(
    (l) => !q || l.titulo.toLowerCase().includes(q) || l.texto.toLowerCase().includes(q)
  );

  return (
    <div className="space-y-3 p-3 pb-6">
      <div>
        <h1 className="hud-label text-xl text-[var(--cp-red)]">CODEX // FACÇÕES & LORE</h1>
        <p className="text-xs text-[var(--cp-dim)]">ARQUIVO LOCAL · POA-METRO</p>
      </div>

      <input
        className="hud-input hud-label text-sm"
        placeholder="// FILTRAR ARQUIVO..."
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />

      <div className="space-y-2">
        <p className="hud-label text-[11px] text-[var(--cp-cyan)]">[ FACÇÕES ]</p>
        {factions.map((faction) => (
          <HudPanel key={faction.id} code={faction.sigla}>
            <div className="flex gap-3 p-3">
              <div
                className="mt-0.5 h-10 w-1 shrink-0"
                style={{ backgroundColor: faction.corHex, boxShadow: `0 0 10px ${faction.corHex}` }}
              />
              <div>
                <h2 className="hud-label text-base" style={{ color: faction.corHex }}>
                  {faction.nome}
                </h2>
                <p className="text-sm text-[var(--cp-text)]/90">{faction.descricao}</p>
              </div>
            </div>
          </HudPanel>
        ))}
      </div>

      <div className="space-y-2">
        <p className="hud-label text-[11px] text-[var(--cp-cyan)]">[ LORE & PROTOCOLOS ]</p>
        {lore.map((entry) => (
          <HudPanel key={entry.id} code={entry.categoria}>
            <div className="p-3">
              <h2 className="hud-label mb-1 text-sm text-white">{entry.titulo}</h2>
              <p className="text-sm leading-snug text-[var(--cp-text)]/85">{entry.texto}</p>
            </div>
          </HudPanel>
        ))}
      </div>
    </div>
  );
}
