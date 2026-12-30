"use client";

import {
  AlertTriangle,
  Check,
  ChevronLeft,
  ChevronRight,
  Minus,
  Plus,
  RotateCcw,
  Shuffle,
  Trash2,
  X,
} from "lucide-react";
import { useMemo, useState } from "react";
import { HudPanel } from "@/components/HudPanel";
import { useAgent } from "@/context/AgentContext";
import {
  CPR_ATTRIBUTES,
  CPR_CHARGEN,
  CPR_CULTURAL_ORIGINS,
  CPR_GEAR,
  CPR_LIFEPATH_TABLES,
  CPR_ROLES,
  CPR_SKILLS,
  computeDerivedStats,
  languagesForOrigin,
  roleById,
  type CprGearCategory,
  type CprGearItem,
} from "@/data/cyberpunk-red";
import type { CharacterSheet, Cyberware, InventoryItem, SkillDef } from "@/types/sheet";

const STEPS = [
  "01 · IDENTIDADE & PAPEL",
  "02 · LIFEPATH",
  "03 · ATRIBUTOS",
  "04 · PERÍCIAS",
  "05 · EQUIPAMENTO",
  "06 · REVISÃO",
] as const;

const LIFEPATH_LABELS: Record<string, string> = {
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

const GEAR_TABS: { id: "all" | CprGearCategory; label: string }[] = [
  { id: "all", label: "TUDO" },
  { id: "weapon", label: "ARMAS" },
  { id: "armor", label: "ARMADURAS" },
  { id: "gear", label: "EQUIPAMENTO" },
  { id: "cyberware", label: "CIBERNÉTICA" },
  { id: "fashion", label: "MODA" },
];

type Purchases = Record<string, number>;

function d10(): number {
  return Math.floor(Math.random() * 10) + 1;
}

function formatEb(value: number): string {
  return `€$ ${Math.round(value).toLocaleString("pt-BR")}`;
}

function isFashionItem(item: CprGearItem): boolean {
  return item.categoria === "fashion" || Boolean(item.fashionware);
}

function computeBudgets(purchases: Purchases) {
  let general = 0;
  let fashionRaw = 0;
  for (const [id, qty] of Object.entries(purchases)) {
    if (qty <= 0) continue;
    const item = CPR_GEAR.find((g) => g.id === id);
    if (!item) continue;
    const total = item.preco * qty;
    if (isFashionItem(item)) fashionRaw += total;
    else general += total;
  }
  const fashionUsed = Math.min(fashionRaw, CPR_CHARGEN.cashFashionOnly);
  const fashionRemaining = CPR_CHARGEN.cashFashionOnly - fashionUsed;
  const generalUsed = general + Math.max(0, fashionRaw - CPR_CHARGEN.cashFashionOnly);
  const generalRemaining = CPR_CHARGEN.cashAnyItems - generalUsed;
  return { generalUsed, generalRemaining, fashionUsed, fashionRemaining, fashionRaw };
}

function buildPurchasesOutput(purchases: Purchases): {
  cyberware: Cyberware[];
  inventory: InventoryItem[];
} {
  const cyberware: Cyberware[] = [];
  const inventory: InventoryItem[] = [];
  for (const [id, qty] of Object.entries(purchases)) {
    if (qty <= 0) continue;
    const item = CPR_GEAR.find((g) => g.id === id);
    if (!item) continue;
    if (item.categoria === "cyberware") {
      for (let i = 0; i < qty; i++) {
        cyberware.push({
          id: `cw-${item.id}-${i}-${Date.now()}`,
          slot: item.slot ?? "Cyberware",
          nome: item.nome,
          descricao: item.descricao,
          hl: item.hl ?? 0,
          borgware: item.borgware,
        });
      }
    } else {
      inventory.push({
        id: `inv-${item.id}`,
        nome: qty > 1 ? `${item.nome} ×${qty}` : item.nome,
        peso: Number(((item.peso ?? 1) * qty).toFixed(2)),
        slots: (item.slots ?? 1) * qty,
        municao: item.municao ? item.municao * qty : undefined,
        categoria: item.categoria,
        preco: item.preco,
        descricao: item.descricao,
        sp: item.sp,
        local: item.local,
        penalidade: item.penalidade,
        fashionware: item.fashionware,
      });
    }
  }
  return { cyberware, inventory };
}

function skillCost(skill: SkillDef, level: number): number {
  return level * (skill.x2 ? 2 : 1);
}

export function CharacterCreator({ onClose }: { onClose: () => void }) {
  const { state, saveSheet, setActiveSheet } = useAgent();
  const [step, setStep] = useState(0);
  const [nome, setNome] = useState("");
  const [vulgo, setVulgo] = useState("");
  const [roleId, setRoleId] = useState("solo");
  const [originId, setOriginId] = useState(CPR_CULTURAL_ORIGINS[0].id);
  const [language, setLanguage] = useState(CPR_CULTURAL_ORIGINS[0].idiomas[0]);
  const [lifepath, setLifepath] = useState<Record<string, string>>({});
  const [attributes, setAttributes] = useState<Record<string, number>>(() =>
    Object.fromEntries(CPR_ATTRIBUTES.map((a) => [a.id, CPR_CHARGEN.statMin]))
  );
  const [skills, setSkills] = useState<Record<string, number>>(() =>
    Object.fromEntries(
      CPR_SKILLS.map((s) => [s.id, s.basic ? CPR_CHARGEN.basicSkillMin : 0])
    )
  );
  const [specializations, setSpecializations] = useState<Record<string, string>>({});
  const [purchases, setPurchases] = useState<Purchases>({});
  const [skillQuery, setSkillQuery] = useState("");
  const [gearTab, setGearTab] = useState<"all" | CprGearCategory>("all");
  const [gearQuery, setGearQuery] = useState("");

  const role = roleById(roleId) ?? CPR_ROLES[0];
  const origin = CPR_CULTURAL_ORIGINS.find((o) => o.id === originId) ?? CPR_CULTURAL_ORIGINS[0];

  const spentStats = CPR_ATTRIBUTES.reduce((sum, a) => sum + (attributes[a.id] ?? 2), 0);
  const remainingStats = CPR_CHARGEN.statPoints - spentStats;
  const spentSkills = CPR_SKILLS.reduce(
    (sum, s) => sum + skillCost(s, skills[s.id] ?? 0),
    0
  );
  const remainingSkills = CPR_CHARGEN.skillPoints - spentSkills;
  const budgets = useMemo(() => computeBudgets(purchases), [purchases]);
  const purchasedOutput = useMemo(() => buildPurchasesOutput(purchases), [purchases]);
  const derived = useMemo(
    () =>
      computeDerivedStats({
        attributes,
        skills: { ...skills, "language-cultural": CPR_CHARGEN.culturalLanguageRank },
        cyberware: purchasedOutput.cyberware,
        inventory: purchasedOutput.inventory,
      }),
    [attributes, skills, purchasedOutput]
  );

  const errors: string[] = [];
  if (!nome.trim()) errors.push("Informe o nome do personagem.");
  if (!vulgo.trim()) errors.push("Informe o vulgo/alcunha.");
  if (!roleId) errors.push("Escolha um papel (Role).");
  if (!language.trim()) errors.push("Escolha o idioma nativo da origem cultural.");
  if (remainingStats !== 0) {
    errors.push(
      `Distribua exatamente ${CPR_CHARGEN.statPoints} pontos de atributo (restam ${remainingStats}).`
    );
  }
  if (remainingSkills !== 0) {
    errors.push(
      remainingSkills > 0
        ? `Distribua todos os ${CPR_CHARGEN.skillPoints} pontos de perícia (restam ${remainingSkills}).`
        : `Você excedeu o orçamento de perícias em ${-remainingSkills} pontos.`
    );
  }
  for (const skill of CPR_SKILLS) {
    if (skill.basic && (skills[skill.id] ?? 0) < CPR_CHARGEN.basicSkillMin) {
      errors.push(`${skill.label} é perícia básica e precisa de nível mínimo 2.`);
    }
    if ((skills[skill.id] ?? 0) > CPR_CHARGEN.skillMax) {
      errors.push(`${skill.label} excede o nível máximo 6 na criação.`);
    }
    if (skill.specialization && (skills[skill.id] ?? 0) > 0 && !specializations[skill.id]?.trim()) {
      errors.push(`Defina a especialização de ${skill.label}.`);
    }
  }
  if (budgets.generalRemaining < 0) {
    errors.push("Orçamento geral de equipamentos excedido.");
  }
  if (derived.currentHumanity < 0) {
    errors.push("Humanidade abaixo de zero (cyberpsychose): remova cibernética antes de finalizar.");
  }

  const rollLifepath = () => {
    const next: Record<string, string> = { ...lifepath };
    for (const [key, options] of Object.entries(CPR_LIFEPATH_TABLES)) {
      if (!options.length) continue;
      next[key] = options[Math.min(options.length - 1, d10() - 1)];
    }
    setLifepath(next);
  };

  const randomizeAttributes = () => {
    const next: Record<string, number> = Object.fromEntries(
      CPR_ATTRIBUTES.map((a) => [a.id, CPR_CHARGEN.statMin])
    );
    let left = CPR_CHARGEN.statPoints - CPR_ATTRIBUTES.length * CPR_CHARGEN.statMin;
    while (left > 0) {
      const possible = CPR_ATTRIBUTES.filter((a) => next[a.id] < CPR_CHARGEN.statMax);
      if (!possible.length) break;
      const pick = possible[Math.floor(Math.random() * possible.length)];
      next[pick.id] += 1;
      left -= 1;
    }
    setAttributes(next);
  };

  const resetAttributes = () => {
    setAttributes(Object.fromEntries(CPR_ATTRIBUTES.map((a) => [a.id, CPR_CHARGEN.statMin])));
  };

  const adjustSkill = (skill: SkillDef, delta: number) => {
    const current = skills[skill.id] ?? 0;
    const min = skill.basic ? CPR_CHARGEN.basicSkillMin : 0;
    const next = Math.max(min, Math.min(CPR_CHARGEN.skillMax, current + delta));
    if (next === current) return;
    const nextSpent =
      spentSkills - skillCost(skill, current) + skillCost(skill, next);
    if (nextSpent > CPR_CHARGEN.skillPoints) return;
    setSkills((prev) => ({ ...prev, [skill.id]: next }));
  };

  const changePurchase = (item: CprGearItem, delta: number) => {
    const nextQty = Math.max(0, (purchases[item.id] ?? 0) + delta);
    const next: Purchases = { ...purchases };
    if (nextQty === 0) delete next[item.id];
    else next[item.id] = nextQty;
    if (computeBudgets(next).generalRemaining < 0) return;
    setPurchases(next);
  };

  const finalize = () => {
    if (errors.length > 0) return;
    const code = `AGENT-${String(state.sheets.length + 1).padStart(2, "0")}`;
    const skillsFinal = {
      ...skills,
      "language-cultural": CPR_CHARGEN.culturalLanguageRank,
    };
    const sheet: CharacterSheet = {
      id: `sheet-${Date.now()}`,
      codigoAcesso: code,
      nome: nome.trim(),
      vulgo: vulgo.trim(),
      role: role.nome,
      roleId: role.id,
      roleAbility: role.ability,
      roleAbilityRank: CPR_CHARGEN.startingRoleAbilityRank,
      creationMethod: CPR_CHARGEN.method,
      resources: [
        { id: "hp", label: "HP", value: derived.hp, max: derived.hp, color: "red" },
        {
          id: "humanity",
          label: "HUMANIDADE",
          value: derived.currentHumanity,
          max: derived.maxHumanity,
          color: "cyan",
        },
        {
          id: "luck",
          label: "SORTE",
          value: derived.luck,
          max: derived.luck,
          color: "yellow",
        },
      ],
      attributes: { ...attributes },
      skills: skillsFinal,
      specializations: {
        ...specializations,
        culturalLanguage: language.trim(),
      },
      lifepath: {
        ...lifepath,
        culturalOrigin: origin.regiao,
        language: language.trim(),
      },
      humanityLoss: derived.humanityLoss,
      remainingEddies: budgets.generalRemaining,
      remainingFashionEddies: budgets.fashionRemaining,
      cyberware: purchasedOutput.cyberware,
      inventory: purchasedOutput.inventory,
      rollHistory: [],
    };
    saveSheet(sheet);
    setActiveSheet(sheet.id);
    onClose();
  };

  const filteredGear = CPR_GEAR.filter((item) => {
    if (gearTab !== "all" && item.categoria !== gearTab) return false;
    const q = gearQuery.trim().toLowerCase();
    if (q && !`${item.nome} ${item.descricao}`.toLowerCase().includes(q)) return false;
    return true;
  });

  const cartIds = Object.keys(purchases).filter((id) => (purchases[id] ?? 0) > 0);

  return (
    <div className="fixed inset-0 z-[70] overflow-y-auto bg-black/80 p-2 backdrop-blur-sm sm:p-4">
      <div className="mx-auto w-full max-w-4xl pb-8">
        <HudPanel brackets elevated label="// CRIADOR DE PERSONAGEM" code="CP.RED.2045">
          <div className="p-3 sm:p-4">
            {/* CABEÇALHO */}
            <div className="mb-3 flex items-start justify-between gap-3 border-b border-[var(--cp-line)] pb-3">
              <div>
                <h2 className="hud-label text-xl text-[var(--cp-red)]">
                  CYBERPUNK RED // CRIAÇÃO DE AGENTE
                </h2>
                <p className="text-xs text-[var(--cp-dim)]">
                  Método: <b className="text-[var(--cp-cyan)]">Complete Package</b> · 10 STATS (62 pts, 2–8) ·{" "}
                  {CPR_CHARGEN.skillPoints} pts de perícia (máx. 6) · Role Ability Rank{" "}
                  {CPR_CHARGEN.startingRoleAbilityRank} · {formatEb(CPR_CHARGEN.cashAnyItems)} +{" "}
                  {formatEb(CPR_CHARGEN.cashFashionOnly)} moda/fashionware
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="flex h-8 w-8 shrink-0 items-center justify-center border border-[var(--cp-line)] text-[var(--cp-dim)] hover:border-[var(--cp-red)] hover:text-white"
                aria-label="Fechar criador de personagem"
              >
                <X size={16} />
              </button>
            </div>

            {/* PASSOS */}
            <div className="mb-3 flex gap-1.5 overflow-x-auto pb-1">
              {STEPS.map((label, index) => (
                <button
                  key={label}
                  type="button"
                  onClick={() => setStep(index)}
                  className={`hud-label shrink-0 border px-2 py-1 text-[10px] transition-colors ${
                    step === index
                      ? "border-[var(--cp-cyan)] bg-[rgba(0,240,255,0.1)] text-[var(--cp-cyan)]"
                      : "border-[var(--cp-line)] text-[var(--cp-dim)] hover:text-white"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {/* PASSO 0 — IDENTIDADE & PAPEL */}
            {step === 0 && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <label className="block">
                    <span className="hud-label text-[10px] text-[var(--cp-dim)]">NOME COMPLETO</span>
                    <input
                      className="hud-input"
                      placeholder="Ex.: V. Nogueira"
                      value={nome}
                      onChange={(e) => setNome(e.target.value)}
                    />
                  </label>
                  <label className="block">
                    <span className="hud-label text-[10px] text-[var(--cp-dim)]">VULGO / ALCUNHA</span>
                    <input
                      className="hud-input"
                      placeholder="Ex.: Sinal"
                      value={vulgo}
                      onChange={(e) => setVulgo(e.target.value)}
                    />
                  </label>
                </div>

                <div>
                  <p className="hud-label mb-2 text-xs text-[var(--cp-cyan)]">
                    ESCOLHA O PAPEL (ROLE) · 10 OPÇÕES
                  </p>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {CPR_ROLES.map((r) => {
                      const selected = r.id === roleId;
                      return (
                        <button
                          key={r.id}
                          type="button"
                          onClick={() => setRoleId(r.id)}
                          className={`border p-2.5 text-left transition-colors ${
                            selected
                              ? "border-[var(--cp-red)] bg-[rgba(255,0,60,0.1)]"
                              : "border-[var(--cp-line)] hover:border-[var(--cp-cyan)]"
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="hud-label text-sm text-white">{r.nome}</span>
                            <span className="hud-label text-[9px] text-[var(--cp-cyan)]">
                              Rank 4
                            </span>
                          </div>
                          <span className="hud-label block text-[10px] text-[var(--cp-yellow)]">
                            {r.ability}
                          </span>
                          <p className="mt-1 text-xs text-[var(--cp-dim)]">{r.resumo}</p>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="border border-[var(--cp-red)]/50 bg-[rgba(255,0,60,0.06)] p-2.5">
                  <span className="hud-label text-[10px] text-[var(--cp-red)]">
                    // {role.nome} · {role.ability} · RANK 4
                  </span>
                  <p className="mt-1 text-xs text-[var(--cp-text)]/90">{role.rank4}</p>
                </div>
              </div>
            )}

            {/* PASSO 1 — LIFEPATH */}
            {step === 1 && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <label className="block">
                    <span className="hud-label text-[10px] text-[var(--cp-dim)]">
                      ORIGEM CULTURAL (1d10)
                    </span>
                    <select
                      className="hud-input text-sm"
                      value={originId}
                      onChange={(e) => {
                        setOriginId(e.target.value);
                        const langs = languagesForOrigin(e.target.value);
                        setLanguage(langs[0] ?? "");
                      }}
                    >
                      {CPR_CULTURAL_ORIGINS.map((o, i) => (
                        <option key={o.id} value={o.id}>
                          {i + 1}. {o.regiao}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="block">
                    <span className="hud-label text-[10px] text-[var(--cp-dim)]">
                      IDIOMA NATAL (+4 GRÁTIS, FORA DOS 86)
                    </span>
                    <input
                      className="hud-input text-sm"
                      list="origin-languages"
                      value={language}
                      onChange={(e) => setLanguage(e.target.value)}
                      placeholder="Idioma cultural"
                    />
                    <datalist id="origin-languages">
                      {languagesForOrigin(originId).map((lang) => (
                        <option key={lang} value={lang} />
                      ))}
                    </datalist>
                  </label>
                </div>
                <p className="text-[11px] text-[var(--cp-dim)]">
                  // A origem cultural concede{" "}
                  <b className="text-[var(--cp-cyan)]">
                    Language ({language || "idioma"}): 4
                  </b>{" "}
                  gratuitamente. Todos falam Streetslang (2) pelas perícias básicas.
                </p>

                <div className="flex items-center justify-between gap-2">
                  <p className="hud-label text-xs text-[var(--cp-cyan)]">
                    LIFEPATH GERAL · ROLE 1d10 OU ESCOLHA
                  </p>
                  <button type="button" className="hud-btn px-2 py-1 text-[10px]" onClick={rollLifepath}>
                    <Shuffle size={12} /> ROLAR LIFEPATH
                  </button>
                </div>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {Object.entries(LIFEPATH_LABELS).map(([key, label]) => (
                    <label key={key} className="block">
                      <span className="hud-label text-[10px] text-[var(--cp-dim)]">{label}</span>
                      <select
                        className="hud-input text-sm"
                        value={lifepath[key] ?? ""}
                        onChange={(e) =>
                          setLifepath((prev) => ({ ...prev, [key]: e.target.value }))
                        }
                      >
                        <option value="">— escolher / rolar —</option>
                        {(CPR_LIFEPATH_TABLES[key] ?? []).map((option, i) => (
                          <option key={i} value={option}>
                            {i + 1}. {option}
                          </option>
                        ))}
                      </select>
                    </label>
                  ))}
                </div>

                <div className="border border-[var(--cp-line)] p-2.5">
                  <p className="hud-label mb-2 text-xs text-[var(--cp-yellow)]">
                    LIFEPATH DO PAPEL · {role.nome.toUpperCase()}
                  </p>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {role.lifepathQuestions.map((question, index) => (
                      <label key={index} className="block">
                        <span className="text-[11px] text-[var(--cp-dim)]">{question}</span>
                        <input
                          className="hud-input text-sm"
                          value={lifepath[`role:${index}`] ?? ""}
                          onChange={(e) =>
                            setLifepath((prev) => ({
                              ...prev,
                              [`role:${index}`]: e.target.value,
                            }))
                          }
                        />
                      </label>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* PASSO 2 — ATRIBUTOS */}
            {step === 2 && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 border border-[var(--cp-line)] p-2.5">
                  <div>
                    <span className="hud-label block text-[10px] text-[var(--cp-dim)]">
                      PONTOS DE ATRIBUTO (62 · MÍN 2 · MÁX 8)
                    </span>
                    <span
                      className={`num text-2xl font-bold ${
                        remainingStats === 0 ? "text-[var(--cp-cyan)]" : "text-[var(--cp-red)]"
                      }`}
                    >
                      {remainingStats} RESTANTES
                    </span>
                  </div>
                  <div className="flex gap-1.5">
                    <button type="button" className="hud-btn px-2 py-1 text-[10px]" onClick={randomizeAttributes}>
                      <Shuffle size={12} /> ALEATÓRIO
                    </button>
                    <button type="button" className="hud-btn px-2 py-1 text-[10px]" onClick={resetAttributes}>
                      <RotateCcw size={12} /> RESET (2)
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {CPR_ATTRIBUTES.map((attr) => {
                    const value = attributes[attr.id] ?? 2;
                    return (
                      <div
                        key={attr.id}
                        className="flex items-center justify-between gap-2 border border-[var(--cp-line)] p-2"
                      >
                        <div className="min-w-0">
                          <span className="hud-label block text-xs text-white">
                            <span className="text-[var(--cp-cyan)]">{attr.code}</span> · {attr.label}
                          </span>
                          <span className="block text-[11px] text-[var(--cp-dim)]">
                            {attr.description}
                          </span>
                        </div>
                        <div className="flex shrink-0 items-center gap-1.5">
                          <button
                            type="button"
                            className="border border-[var(--cp-line)] px-1.5 py-1 hover:border-[var(--cp-cyan)] disabled:opacity-30"
                            disabled={value <= CPR_CHARGEN.statMin}
                            onClick={() =>
                              setAttributes((prev) => ({ ...prev, [attr.id]: value - 1 }))
                            }
                            aria-label={`Diminuir ${attr.label}`}
                          >
                            <Minus size={12} />
                          </button>
                          <span className="num w-7 text-center text-lg font-bold text-[var(--cp-yellow)]">
                            {value}
                          </span>
                          <button
                            type="button"
                            className="border border-[var(--cp-line)] px-1.5 py-1 hover:border-[var(--cp-cyan)] disabled:opacity-30"
                            disabled={
                              value >= CPR_CHARGEN.statMax || remainingStats <= 0
                            }
                            onClick={() =>
                              setAttributes((prev) => ({ ...prev, [attr.id]: value + 1 }))
                            }
                            aria-label={`Aumentar ${attr.label}`}
                          >
                            <Plus size={12} />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="grid grid-cols-2 gap-2 border border-[var(--cp-line)]/70 p-2.5 text-xs sm:grid-cols-4">
                  <div>
                    <span className="hud-label block text-[9px] text-[var(--cp-dim)]">HP</span>
                    <b className="num text-[var(--cp-red)]">{derived.hp}</b>
                  </div>
                  <div>
                    <span className="hud-label block text-[9px] text-[var(--cp-dim)]">SERIOUSLY WOUNDED</span>
                    <b className="num text-[var(--cp-yellow)]">{derived.seriouslyWounded}</b>
                  </div>
                  <div>
                    <span className="hud-label block text-[9px] text-[var(--cp-dim)]">DEATH SAVE</span>
                    <b className="num text-[var(--cp-cyan)]">{derived.deathSave}</b>
                  </div>
                  <div>
                    <span className="hud-label block text-[9px] text-[var(--cp-dim)]">HUMANIDADE</span>
                    <b className="num text-white">
                      {derived.currentHumanity}/{derived.maxHumanity}
                    </b>
                  </div>
                </div>
              </div>
            )}

            {/* PASSO 3 — PERÍCIAS */}
            {step === 3 && (
              <div className="space-y-3">
                <div className="flex flex-wrap items-end justify-between gap-2 border border-[var(--cp-line)] p-2.5">
                  <div>
                    <span className="hud-label block text-[10px] text-[var(--cp-dim)]">
                      PERÍCIAS · 86 PONTOS · MÁX NÍVEL 6 · BÁSICAS MÍN 2 · x2 CUSTA 2/NÍVEL
                    </span>
                    <span
                      className={`num text-2xl font-bold ${
                        remainingSkills === 0 ? "text-[var(--cp-cyan)]" : "text-[var(--cp-red)]"
                      }`}
                    >
                      {remainingSkills} RESTANTES
                    </span>
                  </div>
                  <input
                    className="hud-input w-full text-sm sm:w-56"
                    placeholder="// FILTRAR PERÍCIAS..."
                    value={skillQuery}
                    onChange={(e) => setSkillQuery(e.target.value)}
                  />
                </div>

                <div className="flex items-center justify-between gap-2 border border-[var(--cp-cyan)]/50 bg-[rgba(0,240,255,0.06)] p-2 text-xs">
                  <span>
                    <b className="hud-label text-[var(--cp-cyan)]">LANGUAGE ({language || "IDIOMA"}): 4</b>{" "}
                    <span className="text-[var(--cp-dim)]">
                      — grátis pela origem cultural, fora dos 86 pontos
                    </span>
                  </span>
                  <Check size={14} className="shrink-0 text-[var(--cp-cyan)]" />
                </div>

                {CPR_ATTRIBUTES.map((attr) => {
                  const attrSkills = CPR_SKILLS.filter((s) => {
                    if (s.attributeId !== attr.id) return false;
                    const q = skillQuery.trim().toLowerCase();
                    if (q && !s.label.toLowerCase().includes(q) && !s.id.includes(q)) return false;
                    return true;
                  });
                  if (!attrSkills.length) return null;
                  return (
                    <div key={attr.id} className="border border-[var(--cp-line)]">
                      <div className="flex items-center justify-between border-b border-[var(--cp-line)] bg-[rgba(255,255,255,0.03)] px-2.5 py-1">
                        <span className="hud-label text-[11px] text-[var(--cp-cyan)]">
                          {attr.code} · {attr.label}
                        </span>
                        <span className="num text-xs text-[var(--cp-dim)]">
                          STAT {attributes[attr.id] ?? 2}
                        </span>
                      </div>
                      <div className="divide-y divide-[var(--cp-line)]/40">
                        {attrSkills.map((skill) => {
                          const level = skills[skill.id] ?? 0;
                          const minLevel = skill.basic ? CPR_CHARGEN.basicSkillMin : 0;
                          const cost = skillCost(skill, level);
                          const nextSpent =
                            spentSkills - cost + skillCost(skill, level + 1);
                          const canRaise =
                            level < CPR_CHARGEN.skillMax &&
                            nextSpent <= CPR_CHARGEN.skillPoints;
                          return (
                            <div
                              key={skill.id}
                              className="flex flex-wrap items-center justify-between gap-2 px-2.5 py-1.5"
                            >
                              <div className="min-w-0 flex-1">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <span className="text-sm text-[var(--cp-text)]">
                                    {skill.label}
                                    {skill.specialization && specializations[skill.id]
                                      ? ` (${specializations[skill.id]})`
                                      : ""}
                                  </span>
                                  {skill.basic && (
                                    <span className="hud-tag border-[var(--cp-cyan)]/60 text-[8px] text-[var(--cp-cyan)]">
                                      BÁSICA
                                    </span>
                                  )}
                                  {skill.x2 && (
                                    <span className="hud-tag border-[var(--cp-yellow)]/60 text-[8px] text-[var(--cp-yellow)]">
                                      x2
                                    </span>
                                  )}
                                  <span className="num text-[10px] text-[var(--cp-dim)]">
                                    {cost} pts
                                  </span>
                                </div>
                                {skill.specialization && level > 0 && (
                                  <input
                                    className="hud-input mt-1 py-0.5 text-xs"
                                    placeholder={
                                      skill.id === "science"
                                        ? "Especialização (ex.: Química)"
                                        : skill.id === "martial-arts"
                                          ? "Estilo (ex.: Karatê)"
                                          : "Instrumento (ex.: Guitarra)"
                                    }
                                    value={specializations[skill.id] ?? ""}
                                    onChange={(e) =>
                                      setSpecializations((prev) => ({
                                        ...prev,
                                        [skill.id]: e.target.value,
                                      }))
                                    }
                                  />
                                )}
                              </div>
                              <div className="flex shrink-0 items-center gap-1.5">
                                <button
                                  type="button"
                                  className="border border-[var(--cp-line)] px-1 hover:border-[var(--cp-cyan)] disabled:opacity-30"
                                  disabled={level <= minLevel}
                                  onClick={() => adjustSkill(skill, -1)}
                                  aria-label={`Diminuir ${skill.label}`}
                                >
                                  <Minus size={10} />
                                </button>
                                <span className="num w-5 text-center text-sm font-bold text-[var(--cp-red)]">
                                  {level}
                                </span>
                                <button
                                  type="button"
                                  className="border border-[var(--cp-line)] px-1 hover:border-[var(--cp-cyan)] disabled:opacity-30"
                                  disabled={!canRaise}
                                  onClick={() => adjustSkill(skill, 1)}
                                  aria-label={`Aumentar ${skill.label}`}
                                >
                                  <Plus size={10} />
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* PASSO 4 — EQUIPAMENTO */}
            {step === 4 && (
              <div className="space-y-3">
                <div className="grid grid-cols-1 gap-2 border border-[var(--cp-line)] p-2.5 sm:grid-cols-2">
                  <div>
                    <span className="hud-label text-[10px] text-[var(--cp-dim)]">
                      ORÇAMENTO GERAL (QUALQUER ITEM; SOBRA FICA)
                    </span>
                    <span
                      className={`num text-xl font-bold ${
                        budgets.generalRemaining < 0 ? "text-[var(--cp-yellow)]" : "text-[var(--cp-cyan)]"
                      }`}
                    >
                      {formatEb(budgets.generalRemaining)}
                    </span>
                    <span className="block text-[10px] text-[var(--cp-dim)]">
                      gasto {formatEb(budgets.generalUsed)} de {formatEb(CPR_CHARGEN.cashAnyItems)}
                    </span>
                  </div>
                  <div>
                    <span className="hud-label text-[10px] text-[var(--cp-dim)]">
                      MODA / FASHIONWARE (SOBRA NÃO É DEVOLVIDA)
                    </span>
                    <span className="num text-xl font-bold text-[var(--cp-yellow)]">
                      {formatEb(budgets.fashionRemaining)}
                    </span>
                    <span className="block text-[10px] text-[var(--cp-dim)]">
                      usado {formatEb(budgets.fashionUsed)} de {formatEb(CPR_CHARGEN.cashFashionOnly)}
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  {GEAR_TABS.map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      className={`hud-tag text-[10px] ${
                        gearTab === tab.id
                          ? "border-[var(--cp-red)] text-[var(--cp-red)]"
                          : "text-[var(--cp-dim)]"
                      }`}
                      onClick={() => setGearTab(tab.id)}
                    >
                      {tab.label}
                    </button>
                  ))}
                  <input
                    className="hud-input min-w-[140px] flex-1 text-xs"
                    placeholder="// BUSCAR ITEM..."
                    value={gearQuery}
                    onChange={(e) => setGearQuery(e.target.value)}
                  />
                </div>

                <div className="grid max-h-[46vh] grid-cols-1 gap-1.5 overflow-y-auto border border-[var(--cp-line)] p-2 sm:grid-cols-2">
                  {filteredGear.map((item) => {
                    const qty = purchases[item.id] ?? 0;
                    const next = computeBudgets({ ...purchases, [item.id]: qty + 1 });
                    const canAdd = next.generalRemaining >= 0;
                    return (
                      <div
                        key={item.id}
                        className={`border p-2 ${
                          qty > 0 ? "border-[var(--cp-cyan)]/60 bg-[rgba(0,240,255,0.05)]" : "border-[var(--cp-line)]/70"
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <span className="hud-label block text-xs text-white">{item.nome}</span>
                            <span className="block text-[10px] text-[var(--cp-dim)]">
                              {item.descricao}
                            </span>
                          </div>
                          <div className="flex shrink-0 items-center gap-1.5">
                            <span className="num text-xs font-bold text-[var(--cp-yellow)]">
                              {formatEb(item.preco)}
                            </span>
                            {qty > 0 && (
                              <button
                                type="button"
                                className="border border-[var(--cp-line)] px-1 hover:border-[var(--cp-cyan)]"
                                onClick={() => changePurchase(item, -1)}
                                aria-label={`Remover um ${item.nome}`}
                              >
                                <Minus size={11} />
                              </button>
                            )}
                            {qty > 0 && (
                              <span className="num text-xs text-[var(--cp-cyan)]">{qty}</span>
                            )}
                            <button
                              type="button"
                              className="border border-[var(--cp-line)] px-1 hover:border-[var(--cp-cyan)] disabled:opacity-30"
                              disabled={!canAdd}
                              onClick={() => changePurchase(item, 1)}
                              aria-label={`Adicionar ${item.nome}`}
                            >
                              <Plus size={11} />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <div className="border border-[var(--cp-line)] p-2.5 text-xs">
                    <span className="hud-label block text-[10px] text-[var(--cp-cyan)]">
                      CARRINHO ({cartIds.length} ITENS)
                    </span>
                    {cartIds.length === 0 && (
                      <p className="mt-1 text-[var(--cp-dim)]">Nenhum item comprado ainda.</p>
                    )}
                    {cartIds.map((id) => {
                      const item = CPR_GEAR.find((g) => g.id === id);
                      if (!item) return null;
                      const qty = purchases[id] ?? 0;
                      return (
                        <div key={id} className="flex items-center justify-between gap-2 border-b border-[var(--cp-line)]/40 py-1">
                          <span className="truncate">
                            {item.nome} ×{qty}
                          </span>
                          <span className="num shrink-0 text-[var(--cp-yellow)]">
                            {formatEb(item.preco * qty)}
                          </span>
                          <button
                            type="button"
                            className="text-[var(--cp-yellow)]"
                            onClick={() => {
                              const next = { ...purchases };
                              delete next[id];
                              setPurchases(next);
                            }}
                            aria-label={`Remover ${item.nome}`}
                          >
                            <Trash2 size={12} />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                  <div className="border border-[var(--cp-line)] p-2.5 text-xs">
                    <span className="hud-label block text-[10px] text-[var(--cp-cyan)]">
                      IMPACTO DERIVADO
                    </span>
                    <div className="mt-1 space-y-0.5">
                      <p>
                        Humanidade:{" "}
                        <b className="num text-white">
                          {derived.currentHumanity}/{derived.maxHumanity}
                        </b>{" "}
                        <span className="text-[var(--cp-dim)]">
                          (HL {derived.humanityLoss} · EMP efetivo {derived.effectiveEmp})
                        </span>
                      </p>
                      <p>
                        Armadura:{" "}
                        <b className="num text-white">
                          SP {derived.bodySp} corpo / {derived.headSp} cabeça
                        </b>{" "}
                        <span className="text-[var(--cp-dim)]">
                          {derived.armorPenalty
                            ? `· penalidade -${derived.armorPenalty} REF/DEX/MOVE`
                            : "· sem penalidade"}
                        </span>
                      </p>
                      <p>
                        Cibernética instalada: <b className="num text-white">{purchasedOutput.cyberware.length}</b>
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* PASSO 5 — REVISÃO */}
            {step === 5 && (
              <div className="space-y-3">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="border border-[var(--cp-line)] p-2.5">
                    <span className="hud-label block text-[10px] text-[var(--cp-cyan)]">IDENTIDADE</span>
                    <p className="hud-label text-lg text-white">{nome || "—"}</p>
                    <p className="text-xs text-[var(--cp-dim)]">
                      Vulgo: <b className="text-[var(--cp-text)]">{vulgo || "—"}</b>
                    </p>
                    <p className="text-xs text-[var(--cp-dim)]">
                      Papel: <b className="text-[var(--cp-red)]">{role.nome}</b> · {role.ability} Rank{" "}
                      {CPR_CHARGEN.startingRoleAbilityRank}
                    </p>
                    <p className="mt-1 text-xs text-[var(--cp-dim)]">
                      Origem: <b className="text-[var(--cp-text)]">{origin.regiao}</b> · Idioma:{" "}
                      <b className="text-[var(--cp-text)]">{language || "—"}</b> (Rank 4 grátis)
                    </p>
                  </div>
                  <div className="border border-[var(--cp-line)] p-2.5">
                    <span className="hud-label block text-[10px] text-[var(--cp-cyan)]">
                      ESTATÍSTICAS DERIVADAS
                    </span>
                    <div className="mt-1 grid grid-cols-2 gap-x-3 gap-y-1 text-xs">
                      <span>HP: <b className="num text-[var(--cp-red)]">{derived.hp}</b></span>
                      <span>Seriously Wounded: <b className="num text-[var(--cp-yellow)]">{derived.seriouslyWounded}</b></span>
                      <span>Death Save: <b className="num text-[var(--cp-cyan)]">{derived.deathSave}</b></span>
                      <span>Iniciativa: <b className="num text-white">{derived.initiative}+1d10</b></span>
                      <span>Humanidade: <b className="num text-white">{derived.currentHumanity}/{derived.maxHumanity}</b></span>
                      <span>EMP efetivo: <b className="num text-white">{derived.effectiveEmp}</b></span>
                      <span>Movimento: <b className="num text-white">{derived.movement}m</b></span>
                      <span>Armadura: <b className="num text-white">{derived.bodySp}/{derived.headSp}</b></span>
                    </div>
                  </div>
                </div>

                <div className="border border-[var(--cp-line)] p-2.5">
                  <span className="hud-label block text-[10px] text-[var(--cp-cyan)]">
                    ATRIBUTOS ({spentStats}/{CPR_CHARGEN.statPoints})
                  </span>
                  <div className="mt-1 grid grid-cols-5 gap-1.5 text-center">
                    {CPR_ATTRIBUTES.map((attr) => (
                      <div key={attr.id} className="border border-[var(--cp-line)]/60 py-1">
                        <span className="hud-label block text-[9px] text-[var(--cp-dim)]">{attr.code}</span>
                        <span className="num text-base font-bold text-[var(--cp-cyan)]">
                          {attributes[attr.id] ?? 2}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="border border-[var(--cp-line)] p-2.5 text-xs">
                    <span className="hud-label block text-[10px] text-[var(--cp-cyan)]">
                      PERÍCIAS ({spentSkills}/{CPR_CHARGEN.skillPoints} pts)
                    </span>
                    <p className="mt-1 text-[var(--cp-dim)]">
                      13 básicas em nível ≥ 2 · máximo 6 · especializações:{" "}
                      {CPR_SKILLS.filter((s) => s.specialization && (skills[s.id] ?? 0) > 0)
                        .map((s) => `${s.label} (${specializations[s.id] || "—"})`)
                        .join(", ") || "nenhuma"}
                    </p>
                  </div>
                  <div className="border border-[var(--cp-line)] p-2.5 text-xs">
                    <span className="hud-label block text-[10px] text-[var(--cp-cyan)]">
                      EQUIPAMENTO
                    </span>
                    <p className="mt-1 text-[var(--cp-dim)]">
                      {purchasedOutput.inventory.length} itens · {purchasedOutput.cyberware.length} cibernéticos
                    </p>
                    <p className="text-[var(--cp-dim)]">
                      Saldo geral: <b className="num text-[var(--cp-cyan)]">{formatEb(budgets.generalRemaining)}</b> ·
                      Moda restante: <b className="num text-[var(--cp-yellow)]">{formatEb(budgets.fashionRemaining)}</b>
                    </p>
                  </div>
                </div>

                {errors.length > 0 && (
                  <div className="border border-[var(--cp-yellow)] bg-[rgba(252,238,10,0.08)] p-2.5">
                    <span className="hud-label flex items-center gap-1 text-xs text-[var(--cp-yellow)]">
                      <AlertTriangle size={13} /> PENDÊNCIAS PARA FINALIZAR
                    </span>
                    <ul className="mt-1 list-inside list-disc space-y-0.5 text-xs text-[var(--cp-yellow)]">
                      {errors.map((error, i) => (
                        <li key={i}>{error}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}

            {/* RODAPÉ DO CRIADOR */}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--cp-line)] pt-3">
              <button
                type="button"
                className="hud-btn text-xs disabled:opacity-30"
                disabled={step === 0}
                onClick={() => setStep((s) => Math.max(0, s - 1))}
              >
                <ChevronLeft size={13} /> ANTERIOR
              </button>
              <div className="flex items-center gap-2">
                {step < STEPS.length - 1 ? (
                  <button
                    type="button"
                    className="hud-btn hud-btn-primary text-xs"
                    onClick={() => setStep((s) => Math.min(STEPS.length - 1, s + 1))}
                  >
                    PRÓXIMO <ChevronRight size={13} />
                  </button>
                ) : (
                  <button
                    type="button"
                    className="hud-btn hud-btn-primary text-xs disabled:cursor-not-allowed disabled:opacity-40"
                    disabled={errors.length > 0}
                    onClick={finalize}
                  >
                    <Check size={13} /> CRIAR AGENTE
                  </button>
                )}
              </div>
            </div>
          </div>
        </HudPanel>
      </div>
    </div>
  );
}
