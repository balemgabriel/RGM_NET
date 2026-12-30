"use client";

import {
  AlertTriangle,
  Check,
  ChevronLeft,
  ChevronRight,
  Dices,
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
import {
  armorMetaFromKitLabel,
  CPR_METHODS,
  CPR_ROLE_KITS,
  CPR_ROLE_SKILL_PACKAGES,
  CPR_ROLE_STAT_TABLES,
  type CreatorMethod,
} from "@/data/cyberpunk-red-kits";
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

const GEAR_CATEGORY_LABEL: Record<CprGearCategory, string> = {
  weapon: "ARMA",
  armor: "ARMADURA",
  gear: "EQUIPAMENTO",
  cyberware: "CIBERNÉTICA",
  fashion: "MODA",
};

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

/** Streetrat/Edgerunner: os €$ 500 extras compram qualquer item da loja; sobra fica. */
function computeExtraBudgets(purchases: Purchases) {
  let general = 0;
  for (const [id, qty] of Object.entries(purchases)) {
    if (qty <= 0) continue;
    const item = CPR_GEAR.find((g) => g.id === id);
    if (!item) continue;
    general += item.preco * qty;
  }
  return {
    generalUsed: general,
    generalRemaining: 500 - general,
    fashionUsed: 0,
    fashionRemaining: 0,
    fashionRaw: 0,
  };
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

type KitChoices = Record<string, number>;

function buildStreetratSkills(roleId: string): Record<string, number> {
  const pkg = CPR_ROLE_SKILL_PACKAGES[roleId];
  const next: Record<string, number> = Object.fromEntries(
    CPR_SKILLS.map((s) => [s.id, s.basic ? CPR_CHARGEN.basicSkillMin : 0])
  );
  if (!pkg) return next;
  for (const [id, level] of Object.entries(pkg.basicOverrides)) next[id] = level;
  for (const roleSkill of pkg.roleSkills) next[roleSkill.id] = roleSkill.level;
  return next;
}

function buildEdgerunnerSkills(roleId: string): Record<string, number> {
  const pkg = CPR_ROLE_SKILL_PACKAGES[roleId];
  const active = new Set<string>([
    ...CPR_SKILLS.filter((s) => s.basic).map((s) => s.id),
    ...(pkg?.roleSkills.map((s) => s.id) ?? []),
  ]);
  return Object.fromEntries(
    CPR_SKILLS.map((s) => [s.id, active.has(s.id) ? 2 : 0])
  );
}

function activeSkillIdsFor(method: CreatorMethod, roleId: string): Set<string> {
  if (method === "complete") return new Set(CPR_SKILLS.map((s) => s.id));
  const pkg = CPR_ROLE_SKILL_PACKAGES[roleId];
  return new Set([
    ...CPR_SKILLS.filter((s) => s.basic).map((s) => s.id),
    ...(pkg?.roleSkills.map((s) => s.id) ?? []),
  ]);
}

function buildKitOutput(
  roleId: string,
  kitChoices: KitChoices,
  roleName: string
): { cyberware: Cyberware[]; inventory: InventoryItem[] } {
  const kit = CPR_ROLE_KITS[roleId];
  if (!kit) return { cyberware: [], inventory: [] };
  const cyberware: Cyberware[] = [];
  kit.cyberware.forEach((group) => {
    const choice = kitChoices[`${roleId}:cw:${group.id}`] ?? 0;
    const opt = group.options[Math.min(choice, group.options.length - 1)];
    if (!opt) return;
    cyberware.push({
      id: `kit-cw-${roleId}-${group.id}`,
      slot: opt.slot,
      nome: opt.nome,
      descricao: `Kit inicial de ${roleName} · HL ${opt.hl}`,
      hl: opt.hl,
    });
  });
  const inventory: InventoryItem[] = [];
  const groups: [string, { id: string; options: string[] }[]][] = [
    ["wa", kit.weaponsArmor],
    ["og", kit.outfitGear],
  ];
  for (const [kind, list] of groups) {
    list.forEach((group) => {
      const choice = kitChoices[`${roleId}:${kind}:${group.id}`] ?? 0;
      const label = group.options[Math.min(choice, group.options.length - 1)];
      if (!label) return;
      const armor = armorMetaFromKitLabel(label);
      const lower = label.toLowerCase();
      const isWeapon =
        /pistol|rifle|shotgun|melee|shield|ammunition|ammo|grenade|shell|slug|worm|program/i.test(lower);
      inventory.push({
        id: `kit-${kind}-${roleId}-${group.id}`,
        nome: label,
        peso: armor.sp ? (armor.local === "corpo" ? 1.5 : armor.local === "cabeça" ? 0.5 : 2) : 0.5,
        slots: armor.sp ? 1 : 1,
        categoria: armor.sp ? "armor" : isWeapon ? "weapon" : "gear",
        descricao: `Kit inicial de ${roleName}`,
        ...armor,
      });
    });
  }
  return { cyberware, inventory };
}

export function CharacterCreator({ onClose }: { onClose: () => void }) {
  const { state, saveSheet, setActiveSheet } = useAgent();
  const [step, setStep] = useState(0);
  const [method, setMethod] = useState<CreatorMethod>("complete");
  const [streetratRoll, setStreetratRoll] = useState<number | null>(null);
  const [edgerunnerRolls, setEdgerunnerRolls] = useState<number[] | null>(null);
  const [kitChoices, setKitChoices] = useState<KitChoices>({});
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
  const methodInfo = CPR_METHODS.find((m) => m.id === method) ?? CPR_METHODS[0];
  const activeSkillIds = activeSkillIdsFor(method, roleId);

  const spentStats = CPR_ATTRIBUTES.reduce((sum, a) => sum + (attributes[a.id] ?? 2), 0);
  const remainingStats = CPR_CHARGEN.statPoints - spentStats;
  const spentSkills = CPR_SKILLS.filter((s) => activeSkillIds.has(s.id)).reduce(
    (sum, s) => sum + skillCost(s, skills[s.id] ?? 0),
    0
  );
  const remainingSkills = CPR_CHARGEN.skillPoints - spentSkills;
  const budgets = useMemo(
    () => (method === "complete" ? computeBudgets(purchases) : computeExtraBudgets(purchases)),
    [method, purchases]
  );
  const purchaseOutput = useMemo(() => buildPurchasesOutput(purchases), [purchases]);
  const kitOutput = useMemo(
    () => buildKitOutput(roleId, kitChoices, role.nome),
    [roleId, kitChoices, role.nome]
  );
  const purchasedOutput = useMemo(
    () =>
      method === "complete"
        ? purchaseOutput
        : {
            cyberware: [...kitOutput.cyberware, ...purchaseOutput.cyberware],
            inventory: [...kitOutput.inventory, ...purchaseOutput.inventory],
          },
    [method, purchaseOutput, kitOutput]
  );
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
  if (method === "complete") {
    if (remainingStats !== 0) {
      errors.push(
        `Distribua exatamente ${CPR_CHARGEN.statPoints} pontos de atributo (restam ${remainingStats}).`
      );
    }
  } else if (method === "streetrat") {
    if (streetratRoll === null) {
      errors.push(`Role 1d10 na tabela de ${role.nome} para gerar os STATS (Streetrat).`);
    }
  } else if (!edgerunnerRolls) {
    errors.push("Role 10d10 (um por STAT) na tabela do papel para gerar os STATS (Edgerunner).");
  }
  if (method === "complete" || method === "edgerunner") {
    if (remainingSkills !== 0) {
      errors.push(
        remainingSkills > 0
          ? `Distribua todos os ${CPR_CHARGEN.skillPoints} pontos de perícia (restam ${remainingSkills}).`
          : `Você excedeu o orçamento de perícias em ${-remainingSkills} pontos.`
      );
    }
  }
  for (const skill of CPR_SKILLS) {
    if (!activeSkillIds.has(skill.id)) continue;
    const level = skills[skill.id] ?? 0;
    const minLevel =
      method === "complete" ? (skill.basic ? CPR_CHARGEN.basicSkillMin : 0) : 2;
    if (level < minLevel) {
      errors.push(`${skill.label} precisa de nível mínimo ${minLevel}.`);
    }
    if (method !== "streetrat" && level > CPR_CHARGEN.skillMax) {
      errors.push(`${skill.label} excede o nível máximo 6 na criação.`);
    }
    if (skill.specialization && level > 0 && !specializations[skill.id]?.trim()) {
      errors.push(`Defina a especialização de ${skill.label}.`);
    }
  }
  if (budgets.generalRemaining < 0) {
    errors.push(
      method === "complete"
        ? "Orçamento geral de equipamentos excedido."
        : "Você gastou mais que os €$ 500 extras do kit."
    );
  }
  if (derived.currentHumanity < 0) {
    errors.push("Humanidade abaixo de zero (cyberpsychose): remova cibernética antes de finalizar.");
  }

  const rollStreetratStats = () => {
    const roll = d10();
    const row = CPR_ROLE_STAT_TABLES[roleId]?.[roll - 1];
    if (!row) return;
    setStreetratRoll(roll);
    setAttributes(Object.fromEntries(CPR_ATTRIBUTES.map((a, i) => [a.id, row[i]])));
  };

  const rollEdgerunnerStats = () => {
    const table = CPR_ROLE_STAT_TABLES[roleId];
    if (!table) return;
    const rolls = CPR_ATTRIBUTES.map(() => d10());
    setEdgerunnerRolls(rolls);
    setAttributes(
      Object.fromEntries(
        CPR_ATTRIBUTES.map((a, i) => [a.id, table[rolls[i] - 1][i]])
      )
    );
  };

  const changeMethod = (next: CreatorMethod) => {
    if (next === method) return;
    setMethod(next);
    setPurchases({});
    setKitChoices({});
    setStreetratRoll(null);
    setEdgerunnerRolls(null);
    setSpecializations({});
    if (next === "complete") {
      setAttributes(Object.fromEntries(CPR_ATTRIBUTES.map((a) => [a.id, CPR_CHARGEN.statMin])));
      setSkills(
        Object.fromEntries(
          CPR_SKILLS.map((s) => [s.id, s.basic ? CPR_CHARGEN.basicSkillMin : 0])
        )
      );
    } else if (next === "edgerunner") {
      setAttributes(Object.fromEntries(CPR_ATTRIBUTES.map((a) => [a.id, CPR_CHARGEN.statMin])));
      setSkills(buildEdgerunnerSkills(roleId));
    } else {
      setAttributes(Object.fromEntries(CPR_ATTRIBUTES.map((a) => [a.id, CPR_CHARGEN.statMin])));
      setSkills(buildStreetratSkills(roleId));
    }
  };

  const changeRole = (nextRoleId: string) => {
    setRoleId(nextRoleId);
    setKitChoices({});
    setStreetratRoll(null);
    setEdgerunnerRolls(null);
    if (method === "streetrat") {
      setSkills(buildStreetratSkills(nextRoleId));
      setAttributes(Object.fromEntries(CPR_ATTRIBUTES.map((a) => [a.id, CPR_CHARGEN.statMin])));
    } else if (method === "edgerunner") {
      setSkills(buildEdgerunnerSkills(nextRoleId));
      setAttributes(Object.fromEntries(CPR_ATTRIBUTES.map((a) => [a.id, CPR_CHARGEN.statMin])));
    }
  };

  const setKitChoice = (key: string, value: number) => {
    setKitChoices((prev) => ({ ...prev, [key]: value }));
  };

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
    if (method === "streetrat" || !activeSkillIds.has(skill.id)) return;
    const current = skills[skill.id] ?? 0;
    const min = method === "complete" ? (skill.basic ? CPR_CHARGEN.basicSkillMin : 0) : 2;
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
    const nextBudgets =
      method === "complete" ? computeBudgets(next) : computeExtraBudgets(next);
    if (nextBudgets.generalRemaining < 0) return;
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
      creationMethod: methodInfo.nome,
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
  const roleKit = CPR_ROLE_KITS[roleId];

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
                  Método: <b className="text-[var(--cp-cyan)]">{methodInfo.nome}</b> · Role Ability Rank{" "}
                  {CPR_CHARGEN.startingRoleAbilityRank} · {methodInfo.resumo}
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
                    MÉTODO DE CRIAÇÃO · REGRAS OFICIAIS
                  </p>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                    {CPR_METHODS.map((m) => {
                      const selected = m.id === method;
                      return (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => changeMethod(m.id)}
                          className={`border p-2.5 text-left transition-colors ${
                            selected
                              ? "border-[var(--cp-cyan)] bg-[rgba(0,240,255,0.1)]"
                              : "border-[var(--cp-line)] hover:border-[var(--cp-cyan)]"
                          }`}
                        >
                          <span
                            className={`hud-label block text-xs ${
                              selected ? "text-[var(--cp-cyan)]" : "text-white"
                            }`}
                          >
                            {m.nome}
                          </span>
                          <p className="mt-1 text-[11px] leading-snug text-[var(--cp-dim)]">
                            {m.resumo}
                          </p>
                        </button>
                      );
                    })}
                  </div>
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
                          onClick={() => changeRole(r.id)}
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
                {method === "complete" ? (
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
                ) : method === "streetrat" ? (
                  <div className="flex flex-wrap items-center justify-between gap-2 border border-[var(--cp-line)] p-2.5">
                    <div>
                      <span className="hud-label block text-[10px] text-[var(--cp-dim)]">
                        STREETRAT · STATS FIXOS PELA TABELA DE {role.nome.toUpperCase()}
                      </span>
                      <span className="num text-lg font-bold text-[var(--cp-yellow)]">
                        {streetratRoll === null
                          ? "ROLE 1d10 PARA COPIAR A LINHA DA TABELA"
                          : `1d10 = ${streetratRoll}`}
                      </span>
                      <p className="text-[11px] text-[var(--cp-dim)]">
                        Os STATS não podem ser redistribuídos.
                      </p>
                    </div>
                    <button type="button" className="hud-btn px-2 py-1 text-[10px]" onClick={rollStreetratStats}>
                      <Dices size={12} /> ROLAR 1d10
                    </button>
                  </div>
                ) : (
                  <div className="flex flex-wrap items-center justify-between gap-2 border border-[var(--cp-line)] p-2.5">
                    <div>
                      <span className="hud-label block text-[10px] text-[var(--cp-dim)]">
                        EDGERUNNER · UMA ROLAGEM DE 1d10 POR STAT NA TABELA DE {role.nome.toUpperCase()}
                      </span>
                      <span className="num text-lg font-bold text-[var(--cp-yellow)]">
                        {edgerunnerRolls
                          ? `ROLAGENS: ${edgerunnerRolls.join(", ")}`
                          : "ROLE OS 10d10 PARA GERAR OS STATS"}
                      </span>
                      <p className="text-[11px] text-[var(--cp-dim)]">
                        Cada STAT consulta a própria coluna na linha rolada; não há redistribuição.
                      </p>
                    </div>
                    <button type="button" className="hud-btn px-2 py-1 text-[10px]" onClick={rollEdgerunnerStats}>
                      <Dices size={12} /> ROLAR 10d10
                    </button>
                  </div>
                )}

                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {CPR_ATTRIBUTES.map((attr, attrIndex) => {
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
                        {method === "complete" ? (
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
                        ) : (
                          <div className="shrink-0 text-right">
                            <span className="num block w-7 text-center text-lg font-bold text-[var(--cp-yellow)]">
                              {value}
                            </span>
                            {method === "edgerunner" && edgerunnerRolls && (
                              <span className="num block text-[9px] text-[var(--cp-dim)]">
                                1d10={edgerunnerRolls[attrIndex]}
                              </span>
                            )}
                          </div>
                        )}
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
                {method === "streetrat" ? (
                  <div className="border border-[var(--cp-line)] p-2.5">
                    <span className="hud-label block text-[10px] text-[var(--cp-dim)]">
                      STREETRAT · PERÍCIAS FIXAS DO PAPEL {role.nome.toUpperCase()}
                    </span>
                    <p className="mt-1 text-xs text-[var(--cp-text)]/90">
                      13 perícias básicas + 7 perícias de papel conforme a tabela do papel.
                      Preencha o nome das especializações indicadas (Science / Play Instrument).
                      O idioma cultural +4 é adicional e fica fora da tabela.
                    </p>
                  </div>
                ) : (
                  <div className="flex flex-wrap items-end justify-between gap-2 border border-[var(--cp-line)] p-2.5">
                    <div>
                      <span className="hud-label block text-[10px] text-[var(--cp-dim)]">
                        {method === "edgerunner"
                          ? "EDGERUNNER · 86 PONTOS · 20 PERÍCIAS DO PAPEL (2–6) · x2 CUSTA 2/NÍVEL"
                          : "COMPLETE PACKAGE · 86 PONTOS · 66 PERÍCIAS · MÁX NÍVEL 6 · BÁSICAS MÍN 2 · x2 CUSTA 2/NÍVEL"}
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
                )}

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
                    if (!activeSkillIds.has(s.id)) return false;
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
                          const minLevel =
                            method === "complete"
                              ? skill.basic
                                ? CPR_CHARGEN.basicSkillMin
                                : 0
                              : 2;
                          const cost = skillCost(skill, level);
                          const nextSpent =
                            spentSkills - cost + skillCost(skill, level + 1);
                          const canRaise =
                            method !== "streetrat" &&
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
                                {method === "streetrat" ? (
                                  <>
                                    <span className="num w-5 text-center text-sm font-bold text-[var(--cp-red)]">
                                      {level}
                                    </span>
                                    <span className="hud-tag border-[var(--cp-line)] text-[8px] text-[var(--cp-dim)]">
                                      FIXO
                                    </span>
                                  </>
                                ) : (
                                  <>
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
                                  </>
                                )}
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

            {/* PASSO 4 — EQUIPAMENTO & LOJA */}
            {step === 4 && (
              <div className="space-y-3">
                {method !== "complete" && roleKit && (
                  <div className="space-y-3">
                    <div className="border border-[var(--cp-cyan)]/50 bg-[rgba(0,240,255,0.06)] p-2.5 text-xs">
                      <span className="hud-label block text-[10px] text-[var(--cp-cyan)]">
                        KIT FIXO DO PAPEL · {methodInfo.nome.toUpperCase()} · {role.nome.toUpperCase()}
                      </span>
                      <p className="mt-1 text-[var(--cp-text)]/90">
                        Você recebe o kit fixo do papel (armas, armadura, roupa, equipamentos e
                        cibernética) + <b className="num text-[var(--cp-yellow)]">€$ 500</b> para
                        gastar na loja abaixo ou guardar. Escolhas &quot;ou&quot; são exclusivas.
                      </p>
                    </div>

                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      <div className="border border-[var(--cp-line)] p-2.5">
                        <span className="hud-label block text-[10px] text-[var(--cp-cyan)]">
                          CIBERNÉTICA DO KIT
                        </span>
                        <div className="mt-1 space-y-1.5 text-xs">
                          {roleKit.cyberware.map((group) => {
                            const key = `${roleId}:cw:${group.id}`;
                            const choice = kitChoices[key] ?? 0;
                            if (group.options.length === 1) {
                              const opt = group.options[0];
                              return (
                                <p key={group.id} className="text-[var(--cp-text)]/90">
                                  {opt.nome}{" "}
                                  <span className="text-[var(--cp-dim)]">
                                    ({opt.slot} · HL {opt.hl})
                                  </span>
                                </p>
                              );
                            }
                            return (
                              <select
                                key={group.id}
                                className="hud-input w-full py-1 text-xs"
                                value={choice}
                                onChange={(e) => setKitChoice(key, Number(e.target.value))}
                              >
                                {group.options.map((opt, i) => (
                                  <option key={i} value={i}>
                                    {opt.nome} ({opt.slot} · HL {opt.hl})
                                  </option>
                                ))}
                              </select>
                            );
                          })}
                        </div>
                      </div>

                      <div className="border border-[var(--cp-line)] p-2.5">
                        <span className="hud-label block text-[10px] text-[var(--cp-cyan)]">
                          ARMAS & ARMADURA DO KIT
                        </span>
                        <div className="mt-1 space-y-1.5 text-xs">
                          {roleKit.weaponsArmor.map((group) => {
                            const key = `${roleId}:wa:${group.id}`;
                            const choice = kitChoices[key] ?? 0;
                            if (group.options.length === 1) {
                              return (
                                <p key={group.id} className="text-[var(--cp-text)]/90">
                                  {group.options[0]}
                                </p>
                              );
                            }
                            return (
                              <select
                                key={group.id}
                                className="hud-input w-full py-1 text-xs"
                                value={choice}
                                onChange={(e) => setKitChoice(key, Number(e.target.value))}
                              >
                                {group.options.map((opt, i) => (
                                  <option key={i} value={i}>{opt}</option>
                                ))}
                              </select>
                            );
                          })}
                        </div>
                      </div>
                    </div>

                    <div className="border border-[var(--cp-line)] p-2.5">
                      <span className="hud-label block text-[10px] text-[var(--cp-cyan)]">
                        ROUPA & EQUIPAMENTO DO KIT
                      </span>
                      <div className="mt-1 grid grid-cols-1 gap-x-3 gap-y-1.5 text-xs sm:grid-cols-2">
                        {roleKit.outfitGear.map((group) => {
                          const key = `${roleId}:og:${group.id}`;
                          const choice = kitChoices[key] ?? 0;
                          if (group.options.length === 1) {
                            return (
                              <p key={group.id} className="text-[var(--cp-text)]/90">
                                {group.options[0]}
                              </p>
                            );
                          }
                          return (
                            <select
                              key={group.id}
                              className="hud-input py-1 text-xs"
                              value={choice}
                              onChange={(e) => setKitChoice(key, Number(e.target.value))}
                            >
                              {group.options.map((opt, i) => (
                                <option key={i} value={i}>{opt}</option>
                              ))}
                            </select>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                )}

                {/* LOJA */}
                <div className="border border-[var(--cp-line)]">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--cp-line)] bg-[rgba(255,255,255,0.03)] px-2.5 py-2">
                    <span className="hud-label text-xs text-[var(--cp-red)]">
                      LOJA // EQUIPAMENTO & CIBERNÉTICA
                    </span>
                    <span className="hud-label text-[10px] text-[var(--cp-cyan)]">
                      {method === "complete"
                        ? "COMPLETE PACKAGE · €$ 2.550 + €$ 800 MODA/FASHIONWARE"
                        : `${methodInfo.nome.toUpperCase()} · €$ 500 EXTRAS (SOBRA FICA)`}
                    </span>
                  </div>

                  <div className="space-y-3 p-2.5">
                    <div
                      className={`grid grid-cols-1 gap-2 ${
                        method === "complete" ? "sm:grid-cols-2" : ""
                      }`}
                    >
                      <div className="border border-[var(--cp-line)] p-2.5">
                        <span className="hud-label text-[10px] text-[var(--cp-dim)]">
                          {method === "complete"
                            ? "ORÇAMENTO GERAL (QUALQUER ITEM; SOBRA FICA)"
                            : "SALDO DA LOJA · €$ 500 EXTRAS (SOBRA FICA)"}
                        </span>
                        <span
                          className={`block num text-xl font-bold ${
                            budgets.generalRemaining < 0
                              ? "text-[var(--cp-yellow)]"
                              : "text-[var(--cp-cyan)]"
                          }`}
                        >
                          {formatEb(budgets.generalRemaining)}
                        </span>
                        <span className="block text-[10px] text-[var(--cp-dim)]">
                          gasto {formatEb(budgets.generalUsed)} de{" "}
                          {formatEb(method === "complete" ? CPR_CHARGEN.cashAnyItems : 500)}
                        </span>
                      </div>
                      {method === "complete" && (
                        <div className="border border-[var(--cp-line)] p-2.5">
                          <span className="hud-label text-[10px] text-[var(--cp-dim)]">
                            MODA / FASHIONWARE (SOBRA NÃO É DEVOLVIDA)
                          </span>
                          <span className="block num text-xl font-bold text-[var(--cp-yellow)]">
                            {formatEb(budgets.fashionRemaining)}
                          </span>
                          <span className="block text-[10px] text-[var(--cp-dim)]">
                            usado {formatEb(budgets.fashionUsed)} de{" "}
                            {formatEb(CPR_CHARGEN.cashFashionOnly)}
                          </span>
                        </div>
                      )}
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
                        placeholder="// BUSCAR NA LOJA..."
                        value={gearQuery}
                        onChange={(e) => setGearQuery(e.target.value)}
                      />
                    </div>

                    <div className="grid max-h-[46vh] grid-cols-1 gap-1.5 overflow-y-auto border border-[var(--cp-line)] p-2 sm:grid-cols-2">
                      {filteredGear.map((item) => {
                        const qty = purchases[item.id] ?? 0;
                        const nextPurchases = { ...purchases, [item.id]: qty + 1 };
                        const nextBudgets =
                          method === "complete"
                            ? computeBudgets(nextPurchases)
                            : computeExtraBudgets(nextPurchases);
                        const canAdd = nextBudgets.generalRemaining >= 0;
                        return (
                          <div
                            key={item.id}
                            className={`border p-2 ${
                              qty > 0
                                ? "border-[var(--cp-cyan)]/60 bg-[rgba(0,240,255,0.05)]"
                                : "border-[var(--cp-line)]/70"
                            }`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <span className="hud-label block text-xs text-white">
                                    {item.nome}
                                  </span>
                                  <span className="hud-tag border-[var(--cp-line)] text-[8px] text-[var(--cp-dim)]">
                                    {GEAR_CATEGORY_LABEL[item.categoria]}
                                  </span>
                                </div>
                                <span className="mt-0.5 block text-[10px] text-[var(--cp-dim)]">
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
                      {filteredGear.length === 0 && (
                        <p className="py-4 text-center text-xs text-[var(--cp-dim)] sm:col-span-2">
                          NENHUM ITEM ENCONTRADO NESTA CATEGORIA
                        </p>
                      )}
                    </div>

                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      <div className="border border-[var(--cp-line)] p-2.5 text-xs">
                        <div className="flex items-center justify-between gap-2">
                          <span className="hud-label block text-[10px] text-[var(--cp-cyan)]">
                            CARRINHO (
                            {cartIds.reduce((sum, id) => sum + (purchases[id] ?? 0), 0)} ITENS)
                          </span>
                          {cartIds.length > 0 && (
                            <button
                              type="button"
                              className="hud-label text-[10px] text-[var(--cp-dim)] hover:text-[var(--cp-yellow)]"
                              onClick={() => setPurchases({})}
                            >
                              LIMPAR
                            </button>
                          )}
                        </div>
                        {cartIds.length === 0 && (
                          <p className="mt-1 text-[var(--cp-dim)]">
                            {method === "complete"
                              ? "Nenhum item comprado ainda."
                              : "Nenhum item extra comprado — o saldo de €$ 500 fica com o agente."}
                          </p>
                        )}
                        {cartIds.map((id) => {
                          const item = CPR_GEAR.find((g) => g.id === id);
                          if (!item) return null;
                          const qty = purchases[id] ?? 0;
                          return (
                            <div
                              key={id}
                              className="flex items-center justify-between gap-2 border-b border-[var(--cp-line)]/40 py-1"
                            >
                              <span className="min-w-0 truncate">
                                {item.nome} ×{qty}
                              </span>
                              <span className="num shrink-0 text-[var(--cp-yellow)]">
                                {formatEb(item.preco * qty)}
                              </span>
                              <button
                                type="button"
                                className="shrink-0 text-[var(--cp-yellow)]"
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
                        {cartIds.length > 0 && (
                          <div className="mt-1.5 flex items-center justify-between border-t border-[var(--cp-line)] pt-1.5 text-[11px]">
                            <span className="hud-label text-[var(--cp-dim)]">
                              TOTAL GASTO NA LOJA
                            </span>
                            <span className="num font-bold text-white">
                              {formatEb(budgets.generalUsed + budgets.fashionUsed)}
                            </span>
                          </div>
                        )}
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
                            Inventário total:{" "}
                            <b className="num text-white">{purchasedOutput.inventory.length}</b> ·
                            Cibernéticos:{" "}
                            <b className="num text-white">{purchasedOutput.cyberware.length}</b>
                          </p>
                          <p>
                            Saldo restante:{" "}
                            <b className="num text-[var(--cp-yellow)]">
                              {formatEb(budgets.generalRemaining)}
                            </b>
                            {method === "complete" ? (
                              <>
                                {" "}
                                · Moda/fashionware:{" "}
                                <b className="num text-[var(--cp-yellow)]">
                                  {formatEb(budgets.fashionRemaining)}
                                </b>
                              </>
                            ) : null}
                          </p>
                        </div>
                      </div>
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
                    <p className="text-xs text-[var(--cp-dim)]">
                      Método: <b className="text-[var(--cp-cyan)]">{methodInfo.nome}</b>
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
                    ATRIBUTOS{" "}
                    {method === "complete"
                      ? `(${spentStats}/${CPR_CHARGEN.statPoints})`
                      : `(${methodInfo.nome.toUpperCase()})`}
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
                      PERÍCIAS{" "}
                      {method === "streetrat"
                        ? "(FIXAS DO PAPEL)"
                        : `(${spentSkills}/${CPR_CHARGEN.skillPoints} pts)`}
                    </span>
                    <p className="mt-1 text-[var(--cp-dim)]">
                      {method === "edgerunner"
                        ? "20 perícias do papel (2–6)"
                        : "13 básicas em nível ≥ 2 · máximo 6"}{" "}
                      · especializações:{" "}
                      {CPR_SKILLS.filter(
                        (s) =>
                          activeSkillIds.has(s.id) &&
                          s.specialization &&
                          (skills[s.id] ?? 0) > 0
                      )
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
                    {method === "complete" ? (
                      <p className="text-[var(--cp-dim)]">
                        Saldo geral: <b className="num text-[var(--cp-cyan)]">{formatEb(budgets.generalRemaining)}</b> ·
                        Moda restante: <b className="num text-[var(--cp-yellow)]">{formatEb(budgets.fashionRemaining)}</b>
                      </p>
                    ) : (
                      <p className="text-[var(--cp-dim)]">
                        Kit fixo de {role.nome} · Saldo:{" "}
                        <b className="num text-[var(--cp-yellow)]">
                          {formatEb(budgets.generalRemaining)}
                        </b>
                      </p>
                    )}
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
