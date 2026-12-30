"use client";

import { Dices, Minus, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { HudPanel } from "@/components/HudPanel";
import { SegmentedBar } from "@/components/SegmentedBar";
import { useAgent } from "@/context/AgentContext";
import type { CharacterSheet, RollEntry } from "@/types/sheet";

const RESOURCE_COLORS = {
  red: "var(--cp-yellow)",
  cyan: "var(--cp-cyan)",
  yellow: "var(--cp-red)",
} as const;

function rollD10(): number {
  return Math.floor(Math.random() * 10) + 1;
}

export function FichaModule() {
  const { state, gmMode, saveSheet, setActiveSheet } = useAgent();
  const [rollerTarget, setRollerTarget] = useState<{
    label: string;
    modifier: number;
  } | null>(null);
  const [newCyberware, setNewCyberware] = useState("");
  const [newCyberwareSlot, setNewCyberwareSlot] = useState(state.systemSchema.cyberwareSlots[0]);
  const [newItem, setNewItem] = useState("");
  const [newItemWeight, setNewItemWeight] = useState("1");

  const sheet =
    state.sheets.find((s) => s.id === state.activeSheetId) ?? state.sheets[0];

  if (!sheet) return null;

  const update = (patch: Partial<CharacterSheet>) =>
    saveSheet({ ...sheet, ...patch });

  const adjustResource = (id: string, delta: number, max: number) => {
    update({
      resources: sheet.resources.map((r) =>
        r.id === id
          ? { ...r, value: Math.max(0, Math.min(max, r.value + delta)) }
          : r
      ),
    });
  };

  const performRoll = () => {
    if (!rollerTarget) return;
    const dice = [rollD10()];
    const total = dice[0] + rollerTarget.modifier;
    const outcome: RollEntry["outcome"] =
      dice[0] === 10 ? "critico" : dice[0] === 1 ? "falha_critica" : "normal";
    const entry: RollEntry = {
      id: `roll-${Date.now()}`,
      label: rollerTarget.label,
      dice,
      modifier: rollerTarget.modifier,
      total,
      outcome,
      timestamp: new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }),
    };
    update({ rollHistory: [entry, ...sheet.rollHistory].slice(0, 12) });
    setRollerTarget(null);
  };

  const createSheet = () => {
    const id = `sheet-${Date.now()}`;
    const fresh: CharacterSheet = {
      id,
      codigoAcesso: `AGENT-${String(state.sheets.length + 1).padStart(2, "0")}`,
      nome: "Novo Agente",
      vulgo: "—",
      role: "Mercenário",
      resources: [
        { id: "hp", label: "HP", value: 30, max: 30, color: "red" },
        { id: "humanidade", label: "HUMANIDADE", value: 100, max: 100, color: "cyan" },
        { id: "armadura", label: "ARMADURA", value: 10, max: 20, color: "yellow" },
      ],
      attributes: Object.fromEntries(state.systemSchema.attributes.map((a) => [a.id, 5])),
      skills: Object.fromEntries(state.systemSchema.skills.map((s) => [s.id, 2])),
      cyberware: [],
      inventory: [],
      rollHistory: [],
    };
    saveSheet(fresh);
    setActiveSheet(id);
  };

  return (
    <div className="space-y-3 p-3 pb-28">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h1 className="hud-label text-xl text-[var(--cp-red)]">FICHA // AGENTE</h1>
          <p className="text-xs text-[var(--cp-dim)]">SCHEMA CONFIGURÁVEL · RGM SYSTEM</p>
        </div>
        {gmMode && (
          <button type="button" className="hud-btn hud-btn-primary text-xs" onClick={createSheet}>
            <Plus size={14} /> NOVA FICHA
          </button>
        )}
      </div>

      {state.sheets.length > 1 && (
        <div className="flex flex-wrap gap-1.5">
          {state.sheets.map((s) => (
            <button
              key={s.id}
              type="button"
              className={`hud-tag ${
                s.id === sheet.id
                  ? "border-[var(--cp-red)] text-[var(--cp-red)]"
                  : "text-[var(--cp-dim)]"
              }`}
              onClick={() => setActiveSheet(s.id)}
            >
              {s.codigoAcesso} · {s.vulgo}
            </button>
          ))}
        </div>
      )}

      {/* IDENTIDADE & RECURSOS */}
      <HudPanel brackets label="// IDENTIDADE & RECURSOS" code={sheet.codigoAcesso}>
        <div className="space-y-3 p-3">
          <div className="grid grid-cols-2 gap-2">
            <label className="block">
              <span className="hud-label text-[10px] text-[var(--cp-dim)]">NOME</span>
              <input
                className="hud-input"
                value={sheet.nome}
                onChange={(e) => update({ nome: e.target.value })}
              />
            </label>
            <label className="block">
              <span className="hud-label text-[10px] text-[var(--cp-dim)]">VULGO</span>
              <input
                className="hud-input"
                value={sheet.vulgo}
                onChange={(e) => update({ vulgo: e.target.value })}
              />
            </label>
          </div>
          <label className="block">
            <span className="hud-label text-[10px] text-[var(--cp-dim)]">ROLE / ARQUÉTIPO</span>
            <input
              className="hud-input"
              value={sheet.role}
              onChange={(e) => update({ role: e.target.value })}
            />
          </label>

          <div className="space-y-2 pt-1">
            {sheet.resources.map((r) => (
              <div key={r.id}>
                <div className="mb-1 flex items-center justify-between text-xs hud-label">
                  <span style={{ color: RESOURCE_COLORS[r.color] }}>{r.label}</span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      className="border border-[var(--cp-line)] px-1.5 hover:border-[var(--cp-cyan)]"
                      onClick={() => adjustResource(r.id, -1, r.max)}
                      aria-label={`Diminuir ${r.label}`}
                    >
                      <Minus size={11} />
                    </button>
                    <span className="num text-sm text-white">
                      {r.value}/{r.max}
                    </span>
                    <button
                      type="button"
                      className="border border-[var(--cp-line)] px-1.5 hover:border-[var(--cp-cyan)]"
                      onClick={() => adjustResource(r.id, 1, r.max)}
                      aria-label={`Aumentar ${r.label}`}
                    >
                      <Plus size={11} />
                    </button>
                  </div>
                </div>
                <SegmentedBar value={r.value} max={r.max} color={r.color} />
              </div>
            ))}
          </div>
        </div>
      </HudPanel>

      {/* ATRIBUTOS & PERÍCIAS */}
      <HudPanel label="// ATRIBUTOS & PERÍCIAS" code="SEC.02">
        <div className="grid grid-cols-5 gap-1.5 p-3">
          {state.systemSchema.attributes.map((attr) => (
            <button
              key={attr.id}
              type="button"
              onClick={() =>
                setRollerTarget({
                  label: attr.label,
                  modifier: sheet.attributes[attr.id] ?? 0,
                })
              }
              className="flex flex-col items-center border border-[var(--cp-line)] py-2 hover:border-[var(--cp-red)] hover:bg-[rgba(255,0,60,0.08)]"
            >
              <span className="hud-label text-[10px] text-[var(--cp-dim)]">{attr.code}</span>
              <span className="num text-xl font-bold text-[var(--cp-cyan)]">
                {sheet.attributes[attr.id] ?? 0}
              </span>
            </button>
          ))}
        </div>
        <div className="hud-hairline mx-3" />
        <div className="space-y-1 p-3">
          {state.systemSchema.skills.map((skill) => {
            const attrVal = sheet.attributes[skill.attributeId] ?? 0;
            const skillVal = sheet.skills[skill.id] ?? 0;
            return (
              <div
                key={skill.id}
                className="flex items-center justify-between gap-2 border-b border-[var(--cp-line)]/40 py-1.5 last:border-0"
              >
                <button
                  type="button"
                  className="flex flex-1 items-center gap-2 text-left text-sm hover:text-[var(--cp-red)]"
                  onClick={() =>
                    setRollerTarget({
                      label: `${skill.label} (${attrVal}+${skillVal})`,
                      modifier: attrVal + skillVal,
                    })
                  }
                >
                  <Dices size={13} className="text-[var(--cp-cyan)]" />
                  <span>{skill.label}</span>
                  <span className="text-[10px] text-[var(--cp-dim)] uppercase">
                    [{state.systemSchema.attributes.find((a) => a.id === skill.attributeId)?.code}]
                  </span>
                </button>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    className="border border-[var(--cp-line)] px-1 hover:border-[var(--cp-cyan)]"
                    onClick={() =>
                      update({ skills: { ...sheet.skills, [skill.id]: Math.max(0, skillVal - 1) } })
                    }
                    aria-label={`Diminuir ${skill.label}`}
                  >
                    <Minus size={10} />
                  </button>
                  <span className="num w-5 text-center text-sm text-[var(--cp-red)]">
                    {skillVal}
                  </span>
                  <button
                    type="button"
                    className="border border-[var(--cp-line)] px-1 hover:border-[var(--cp-cyan)]"
                    onClick={() =>
                      update({ skills: { ...sheet.skills, [skill.id]: skillVal + 1 } })
                    }
                    aria-label={`Aumentar ${skill.label}`}
                  >
                    <Plus size={10} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </HudPanel>

      {/* CIBERNÉTICOS & INVENTÁRIO */}
      <HudPanel label="// CIBERNÉTICOS & EQUIPAMENTOS" code="SEC.03">
        <div className="space-y-3 p-3">
          <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
            {state.systemSchema.cyberwareSlots.map((slot) => {
              const item = sheet.cyberware.find((c) => c.slot === slot);
              return (
                <div key={slot} className="border border-[var(--cp-line)] p-2">
                  <span className="hud-label text-[10px] text-[var(--cp-cyan)]">
                    {slot.toUpperCase()}
                  </span>
                  <p className="text-sm text-white">
                    {item ? item.nome : <span className="text-[var(--cp-dim)]">[ VAZIO ]</span>}
                  </p>
                  {item?.descricao && (
                    <p className="text-[11px] text-[var(--cp-dim)]">{item.descricao}</p>
                  )}
                  {gmMode && item && (
                    <button
                      type="button"
                      className="mt-1 text-[10px] text-[var(--cp-yellow)] hover:underline"
                      onClick={() =>
                        update({
                          cyberware: sheet.cyberware.filter((c) => c.id !== item.id),
                        })
                      }
                    >
                      REMOVER
                    </button>
                  )}
                </div>
              );
            })}
          </div>

          {gmMode && (
            <div className="flex gap-1.5 border border-[var(--cp-line)]/60 p-2">
              <select
                className="hud-input w-24 text-sm"
                value={newCyberwareSlot}
                onChange={(e) => setNewCyberwareSlot(e.target.value)}
              >
                {state.systemSchema.cyberwareSlots.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
              <input
                className="hud-input flex-1 text-sm"
                placeholder="Novo cibernético"
                value={newCyberware}
                onChange={(e) => setNewCyberware(e.target.value)}
              />
              <button
                type="button"
                className="hud-btn text-xs"
                onClick={() => {
                  if (!newCyberware.trim()) return;
                  update({
                    cyberware: [
                      ...sheet.cyberware,
                      { id: `cw-${Date.now()}`, slot: newCyberwareSlot, nome: newCyberware.trim() },
                    ],
                  });
                  setNewCyberware("");
                }}
              >
                <Plus size={12} />
              </button>
            </div>
          )}

          <div className="hud-hairline" />
          <div className="space-y-1">
            {sheet.inventory.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between gap-2 border-b border-[var(--cp-line)]/40 py-1 text-sm"
              >
                <span>{item.nome}</span>
                <div className="flex items-center gap-2 text-xs text-[var(--cp-dim)] num">
                  <span>{item.peso}kg</span>
                  <span>{item.slots} SL</span>
                  {item.municao !== undefined && (
                    <span className="text-[var(--cp-red)]">{item.municao} RDS</span>
                  )}
                  {gmMode && (
                    <button
                      type="button"
                      className="text-[var(--cp-yellow)]"
                      onClick={() =>
                        update({
                          inventory: sheet.inventory.filter((i) => i.id !== item.id),
                        })
                      }
                      aria-label={`Remover ${item.nome}`}
                    >
                      <Trash2 size={12} />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>

          {gmMode && (
            <div className="flex gap-1.5">
              <input
                className="hud-input flex-1 text-sm"
                placeholder="Novo item"
                value={newItem}
                onChange={(e) => setNewItem(e.target.value)}
              />
              <input
                type="number"
                step="0.1"
                min="0"
                className="hud-input w-16 text-sm"
                value={newItemWeight}
                onChange={(e) => setNewItemWeight(e.target.value)}
                aria-label="Peso em kg"
              />
              <button
                type="button"
                className="hud-btn text-xs"
                onClick={() => {
                  if (!newItem.trim()) return;
                  update({
                    inventory: [
                      ...sheet.inventory,
                      {
                        id: `inv-${Date.now()}`,
                        nome: newItem.trim(),
                        peso: Number(newItemWeight) || 0,
                        slots: 1,
                      },
                    ],
                  });
                  setNewItem("");
                }}
              >
                <Plus size={12} />
              </button>
            </div>
          )}
        </div>
      </HudPanel>

      {/* HISTÓRICO DE ROLAGENS */}
      <HudPanel label="// LOG DE ROLAGEM" code="DICE.LOG">
        <div className="space-y-1 p-3 text-xs">
          {sheet.rollHistory.length === 0 && (
            <p className="text-[var(--cp-dim)]">Toque em um atributo ou perícia para rolar.</p>
          )}
          {sheet.rollHistory.map((entry) => (
            <div
              key={entry.id}
              className="flex items-center justify-between border-b border-[var(--cp-line)]/40 py-1 last:border-0"
            >
              <span className="text-[var(--cp-dim)] num">[{entry.timestamp}]</span>
              <span className="flex-1 px-2 text-white">{entry.label}</span>
              <span
                className="num font-bold"
                style={{
                  color:
                    entry.outcome === "critico"
                      ? "var(--cp-red)"
                      : entry.outcome === "falha_critica"
                      ? "var(--cp-yellow)"
                      : "var(--cp-cyan)",
                }}
              >
                d10({entry.dice[0]}) {entry.modifier >= 0 ? "+" : ""}
                {entry.modifier} = {entry.total}
                {entry.outcome === "critico" ? " ★ CRÍTICO" : ""}
                {entry.outcome === "falha_critica" ? " ✕ FALHA CRÍTICA" : ""}
              </span>
            </div>
          ))}
        </div>
      </HudPanel>

      {/* ROLADOR HUD FIXO NA BASE */}
      {rollerTarget && (
        <div className="absolute inset-x-0 bottom-0 z-30 border-t-2 border-[var(--cp-red)] bg-[rgba(8,9,13,0.97)] p-3 shadow-[0_-8px_30px_rgba(0,0,0,0.8)]">
          <div className="mx-auto flex max-w-md items-center justify-between gap-3">
            <div>
              <p className="hud-label text-[10px] text-[var(--cp-cyan)]">// ROLADOR DE DADOS</p>
              <p className="hud-label text-sm text-white">{rollerTarget.label}</p>
              <p className="text-xs text-[var(--cp-dim)] num">
                1d10 {rollerTarget.modifier >= 0 ? "+" : ""}{rollerTarget.modifier}
              </p>
            </div>
            <div className="flex gap-2">
              <button type="button" className="hud-btn hud-btn-primary" onClick={performRoll}>
                <Dices size={15} /> ROLAR
              </button>
              <button type="button" className="hud-btn" onClick={() => setRollerTarget(null)}>
                FECHAR
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
