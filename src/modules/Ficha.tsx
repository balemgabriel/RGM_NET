"use client";

import { Dices, Minus, Plus, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { CharacterCreator } from "@/components/CharacterCreator";
import { HudPanel } from "@/components/HudPanel";
import { SegmentedBar } from "@/components/SegmentedBar";
import { useAgent } from "@/context/AgentContext";
import { computeDerivedStats, roleById } from "@/data/cyberpunk-red";
import type { CharacterSheet, RollEntry, SkillDef } from "@/types/sheet";

const RESOURCE_COLORS = {
  red: "var(--cp-yellow)",
  cyan: "var(--cp-cyan)",
  yellow: "var(--cp-red)",
} as const;

const LIFEPATH_LABELS: Record<string, string> = {
  culturalOrigin: "Origem cultural",
  language: "Idioma nativo",
  personality: "Personalidade",
  clothingStyle: "Estilo de roupa",
  hairstyle: "Cabelo",
  affection: "Acessório inseparável",
  valueMost: "O que mais valoriza",
  peopleFeeling: "Como sente sobre as pessoas",
  valuedPerson: "Pessoa mais importante",
  valuedPossession: "Posse mais valiosa",
  familyBackground: "Origem familiar",
  childhoodEnvironment: "Ambiente de infância",
  familyCrisis: "Crise familiar",
};

function rollD10(): number {
  return Math.floor(Math.random() * 10) + 1;
}

export function FichaModule() {
  const { state, gmMode, saveSheet, setActiveSheet, openCreatorNonce } = useAgent();
  const [creatorOpen, setCreatorOpen] = useState(false);

  useEffect(() => {
    if (openCreatorNonce > 0) setCreatorOpen(true);
  }, [openCreatorNonce]);
  const [rollerTarget, setRollerTarget] = useState<{
    label: string;
    modifier: number;
  } | null>(null);
  const [newCyberware, setNewCyberware] = useState("");
  const [newCyberwareSlot, setNewCyberwareSlot] = useState(
    state.systemSchema.cyberwareSlots[0] ?? "Neuralware"
  );
  const [newItem, setNewItem] = useState("");
  const [newItemWeight, setNewItemWeight] = useState("1");

  const sheet =
    state.sheets.find((s) => s.id === state.activeSheetId) ?? state.sheets[0] ?? null;

  const derived = sheet
    ? computeDerivedStats({
        attributes: sheet.attributes,
        skills: sheet.skills,
        cyberware: sheet.cyberware,
        inventory: sheet.inventory,
        humanityLoss: sheet.humanityLoss,
      })
    : null;

  const role = roleById(sheet?.roleId);

  const effectiveAttr = (attrId: string): number => {
    if (!sheet || !derived) return 0;
    if (attrId === "ref") return derived.effectiveRef;
    if (attrId === "dex") return derived.effectiveDex;
    if (attrId === "move") return derived.effectiveMove;
    if (attrId === "emp") return derived.effectiveEmp;
    return sheet.attributes[attrId] ?? 0;
  };

  const update = (patch: Partial<CharacterSheet>) => {
    if (!sheet) return;
    saveSheet({ ...sheet, ...patch });
  };

  const adjustResource = (id: string, delta: number, max: number) => {
    if (!sheet) return;
    update({
      resources: sheet.resources.map((r) =>
        r.id === id
          ? { ...r, value: Math.max(0, Math.min(max, r.value + delta)) }
          : r
      ),
    });
  };

  const performRoll = () => {
    if (!rollerTarget || !sheet) return;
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

  const displaySkills: SkillDef[] = [
    ...state.systemSchema.skills,
    ...(sheet && sheet.skills["language-cultural"] !== undefined
      ? [
          {
            id: "language-cultural",
            label: `Language (${sheet.specializations?.culturalLanguage ?? "Cultural"})`,
            attributeId: "int",
            basic: true,
          },
        ]
      : []),
  ];

  const lifepathEntries = sheet?.lifepath
    ? Object.entries(sheet.lifepath).filter(
        ([key, value]) => key !== "role:0" || value
      )
    : [];

  return (
    <div className="space-y-3 p-3 pb-28">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="hud-label text-xl text-[var(--cp-red)]">FICHA // AGENTE</h1>
          <p className="text-xs text-[var(--cp-dim)]">
            CYBERPUNK RED · SCHEMA COMPLETO (10 STATS · 66 PERÍCIAS)
          </p>
        </div>
        <button
          type="button"
          className="hud-btn hud-btn-primary text-xs"
          onClick={() => setCreatorOpen(true)}
        >
          <Plus size={14} /> CRIADOR DE PERSONAGEM
        </button>
      </div>

      {!sheet || !derived ? (
        <HudPanel brackets elevated label="// NENHUM AGENTE CRIADO" code="CP.RED.2045">
          <div className="space-y-3 p-5 text-center">
            <p className="text-sm text-[var(--cp-dim)]">
              Use o criador para montar um agente seguindo as regras do Cyberpunk RED
              (Complete Package): papel, lifepath, 62 pontos de atributo, 86 pontos de
              perícia, estatísticas derivadas, cibersomática e equipamentos iniciais.
            </p>
            <button
              type="button"
              className="hud-btn hud-btn-primary text-sm"
              onClick={() => setCreatorOpen(true)}
            >
              <Plus size={15} /> CRIAR PERSONAGEM
            </button>
          </div>
        </HudPanel>
      ) : (
        <>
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
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <label className="block">
                  <span className="hud-label text-[10px] text-[var(--cp-dim)]">ROLE / PAPEL</span>
                  <input
                    className="hud-input"
                    value={sheet.role}
                    onChange={(e) => update({ role: e.target.value })}
                  />
                </label>
                <div className="border border-[var(--cp-line)] p-2">
                  <span className="hud-label block text-[10px] text-[var(--cp-dim)]">
                    ROLE ABILITY
                  </span>
                  <span className="hud-label block text-sm text-[var(--cp-yellow)]">
                    {role?.ability ?? sheet.roleAbility ?? "—"}{" "}
                    <span className="num">RANK {sheet.roleAbilityRank ?? 4}</span>
                  </span>
                </div>
              </div>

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
                    <SegmentedBar value={r.value} max={r.max || 1} color={r.color} />
                  </div>
                ))}
              </div>
            </div>
          </HudPanel>

          {/* ESTATÍSTICAS DERIVADAS */}
          <HudPanel label="// ESTATÍSTICAS DERIVADAS" code="CP.RED">
            <div className="grid grid-cols-2 gap-2 p-3 text-xs sm:grid-cols-4">
              <div className="border border-[var(--cp-line)] p-2">
                <span className="hud-label block text-[9px] text-[var(--cp-dim)]">HP MÁXIMO</span>
                <b className="num text-lg text-[var(--cp-red)]">{derived.hp}</b>
              </div>
              <div className="border border-[var(--cp-line)] p-2">
                <span className="hud-label block text-[9px] text-[var(--cp-dim)]">SERIOUSLY WOUNDED</span>
                <b className="num text-lg text-[var(--cp-yellow)]">{derived.seriouslyWounded}</b>
              </div>
              <div className="border border-[var(--cp-line)] p-2">
                <span className="hud-label block text-[9px] text-[var(--cp-dim)]">DEATH SAVE</span>
                <b className="num text-lg text-[var(--cp-cyan)]">{derived.deathSave}</b>
              </div>
              <div className="border border-[var(--cp-line)] p-2">
                <span className="hud-label block text-[9px] text-[var(--cp-dim)]">INICIATIVA</span>
                <b className="num text-lg text-white">{derived.initiative}+1d10</b>
              </div>
              <div className="border border-[var(--cp-line)] p-2">
                <span className="hud-label block text-[9px] text-[var(--cp-dim)]">HUMANIDADE (ATUAL/MÁX)</span>
                <b className="num text-base text-white">
                  {derived.currentHumanity}/{derived.maxHumanity}
                </b>
                <span className="block text-[10px] text-[var(--cp-dim)]">
                  HL {derived.humanityLoss} · EMP efetivo {derived.effectiveEmp}
                </span>
              </div>
              <div className="border border-[var(--cp-line)] p-2">
                <span className="hud-label block text-[9px] text-[var(--cp-dim)]">MOVIMENTO</span>
                <b className="num text-base text-white">{derived.movement}m</b>
                <span className="block text-[10px] text-[var(--cp-dim)]">MOVE {derived.effectiveMove}</span>
              </div>
              <div className="border border-[var(--cp-line)] p-2">
                <span className="hud-label block text-[9px] text-[var(--cp-dim)]">ARMADURA (CORPO/CABEÇA)</span>
                <b className="num text-base text-white">
                  SP {derived.bodySp}/{derived.headSp}
                </b>
                <span className="block text-[10px] text-[var(--cp-dim)]">
                  {derived.armorPenalty ? `penalidade -${derived.armorPenalty}` : "sem penalidade"}
                </span>
              </div>
              <div className="border border-[var(--cp-line)] p-2">
                <span className="hud-label block text-[9px] text-[var(--cp-dim)]">EDDIES RESTANTES</span>
                <b className="num text-base text-[var(--cp-yellow)]">
                  €$ {(sheet.remainingEddies ?? 0).toLocaleString("pt-BR")}
                </b>
                <span className="block text-[10px] text-[var(--cp-dim)]">
                  MÉTODO: {sheet.creationMethod ?? "—"}
                </span>
              </div>
            </div>
          </HudPanel>

          {/* ATRIBUTOS & PERÍCIAS */}
          <HudPanel label="// ATRIBUTOS & PERÍCIAS" code="SEC.02">
            <div className="grid grid-cols-5 gap-1.5 p-3">
              {state.systemSchema.attributes.map((attr) => {
                const base = sheet.attributes[attr.id] ?? 0;
                const eff = effectiveAttr(attr.id);
                return (
                  <button
                    key={attr.id}
                    type="button"
                    onClick={() =>
                      setRollerTarget({
                        label: attr.label,
                        modifier: eff,
                      })
                    }
                    className="flex flex-col items-center border border-[var(--cp-line)] py-2 hover:border-[var(--cp-red)] hover:bg-[rgba(255,0,60,0.08)]"
                  >
                    <span className="hud-label text-[10px] text-[var(--cp-dim)]">{attr.code}</span>
                    <span className="num text-xl font-bold text-[var(--cp-cyan)]">
                      {base}
                    </span>
                    {eff !== base && (
                      <span className="num text-[9px] text-[var(--cp-yellow)]">
                        ef. {eff}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
            <div className="hud-hairline mx-3" />
            <div className="space-y-1 p-3">
              {displaySkills.map((skill) => {
                const attrVal = effectiveAttr(skill.attributeId);
                const skillVal = sheet.skills[skill.id] ?? 0;
                const spec = sheet.specializations?.[skill.id];
                const label = spec ? `${skill.label} (${spec})` : skill.label;
                const isFree = skill.id === "language-cultural";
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
                          label: `${label} (${attrVal}+${skillVal})`,
                          modifier: attrVal + skillVal,
                        })
                      }
                    >
                      <Dices size={13} className="text-[var(--cp-cyan)]" />
                      <span>{label}</span>
                      <span className="text-[10px] text-[var(--cp-dim)] uppercase">
                        [{state.systemSchema.attributes.find((a) => a.id === skill.attributeId)?.code}]
                      </span>
                      {skill.basic && (
                        <span className="hud-tag border-[var(--cp-cyan)]/50 text-[8px] text-[var(--cp-cyan)]">
                          BÁSICA
                        </span>
                      )}
                      {skill.x2 && (
                        <span className="hud-tag border-[var(--cp-yellow)]/50 text-[8px] text-[var(--cp-yellow)]">
                          x2
                        </span>
                      )}
                    </button>
                    <div className="flex items-center gap-1.5">
                      {!isFree && (
                        <button
                          type="button"
                          className="border border-[var(--cp-line)] px-1 hover:border-[var(--cp-cyan)]"
                          onClick={() =>
                            update({
                              skills: {
                                ...sheet.skills,
                                [skill.id]: Math.max(0, skillVal - 1),
                              },
                            })
                          }
                          aria-label={`Diminuir ${skill.label}`}
                        >
                          <Minus size={10} />
                        </button>
                      )}
                      <span className="num w-5 text-center text-sm text-[var(--cp-red)]">
                        {skillVal}
                      </span>
                      {!isFree && (
                        <button
                          type="button"
                          className="border border-[var(--cp-line)] px-1 hover:border-[var(--cp-cyan)]"
                          onClick={() =>
                            update({
                              skills: { ...sheet.skills, [skill.id]: skillVal + 1 },
                            })
                          }
                          aria-label={`Aumentar ${skill.label}`}
                        >
                          <Plus size={10} />
                        </button>
                      )}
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
                {sheet.cyberware.length === 0 && (
                  <p className="text-xs text-[var(--cp-dim)] sm:col-span-2">
                    NENHUM CIBERNÉTICO INSTALADO
                  </p>
                )}
                {sheet.cyberware.map((item) => (
                  <div key={item.id} className="border border-[var(--cp-line)] p-2">
                    <span className="hud-label text-[10px] text-[var(--cp-cyan)]">
                      {item.slot.toUpperCase()}
                      {item.hl !== undefined ? ` · HL ${item.hl}` : ""}
                    </span>
                    <p className="text-sm text-white">{item.nome}</p>
                    {item.descricao && (
                      <p className="text-[11px] text-[var(--cp-dim)]">{item.descricao}</p>
                    )}
                    {gmMode && (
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
                ))}
              </div>

              {gmMode && (
                <div className="flex gap-1.5 border border-[var(--cp-line)]/60 p-2">
                  <select
                    className="hud-input w-28 text-sm"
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
                {sheet.inventory.length === 0 && (
                  <p className="text-xs text-[var(--cp-dim)]">INVENTÁRIO VAZIO</p>
                )}
                {sheet.inventory.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-2 border-b border-[var(--cp-line)]/40 py-1 text-sm"
                  >
                    <span className="min-w-0">
                      {item.nome}
                      {item.sp !== undefined && (
                        <span className="ml-1 text-[10px] text-[var(--cp-cyan)]">
                          SP {item.sp}
                        </span>
                      )}
                    </span>
                    <div className="flex shrink-0 items-center gap-2 text-xs text-[var(--cp-dim)] num">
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

          {/* LIFEPATH */}
          {lifepathEntries.length > 0 && (
            <HudPanel label="// LIFEPATH" code="BACKGROUND">
              <div className="grid grid-cols-1 gap-2 p-3 text-xs sm:grid-cols-2">
                {lifepathEntries.map(([key, value]) => {
                  const roleMatch = key.match(/^role:(\d+)$/);
                  const label = roleMatch
                    ? role?.lifepathQuestions[Number(roleMatch[1])] ?? "Papel"
                    : LIFEPATH_LABELS[key] ?? key;
                  return (
                    <div key={key} className="border border-[var(--cp-line)]/60 p-2">
                      <span className="hud-label block text-[9px] text-[var(--cp-dim)]">{label}</span>
                      <span className="text-[var(--cp-text)]">{value}</span>
                    </div>
                  );
                })}
              </div>
            </HudPanel>
          )}
        </>
      )}

      {/* HISTÓRICO DE ROLAGENS */}
      {sheet && (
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
      )}

      {/* ROLADOR HUD FIXO NA BASE */}
      {rollerTarget && (
        <div className="absolute inset-x-0 bottom-0 z-30 border-t-2 border-[var(--cp-red)] bg-[rgba(8,9,13,0.97)] p-3 shadow-[0_-8px_30px_rgba(0,0,0,0.8)]">
          <div className="mx-auto flex max-w-md items-center justify-between gap-3">
            <div>
              <p className="hud-label text-[10px] text-[var(--cp-cyan)]">// ROLADOR DE DADOS</p>
              <p className="hud-label text-sm text-white">{rollerTarget.label}</p>
              <p className="text-xs text-[var(--cp-dim)] num">
                1d10 {rollerTarget.modifier >= 0 ? "+" : ""}
                {rollerTarget.modifier}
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

      {creatorOpen && <CharacterCreator onClose={() => setCreatorOpen(false)} />}
    </div>
  );
}
