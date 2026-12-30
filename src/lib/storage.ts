import { INITIAL_STATE } from "@/data/initial-state";
import { computeDerivedStats, CPR_ATTRIBUTES, CPR_SKILLS, roleByName } from "@/data/cyberpunk-red";
import type { CharacterSheet } from "@/types/sheet";
import type { AgentState } from "@/types/state";

export const STORAGE_KEY = "rgm_net_agent_state_v1";

const LEGACY_ATTRIBUTE_MAP: Record<string, string> = {
  corpo: "body",
  destreza: "dex",
  intelecto: "int",
  tecnia: "tech",
  frio: "cool",
  body: "body",
  dex: "dex",
  int: "int",
  tech: "tech",
  cool: "cool",
  will: "will",
  luck: "luck",
  move: "move",
  emp: "emp",
  ref: "ref",
};

const LEGACY_SKILL_MAP: Record<string, string> = {
  combate: "brawling",
  esquiva: "evasion",
  manufatura: "basic-tech",
  negociacao: "trading",
};

function migrateLegacySheet(raw: Partial<CharacterSheet>, index: number): CharacterSheet {
  const attributes: Record<string, number> = Object.fromEntries(
    CPR_ATTRIBUTES.map((attr) => [attr.id, 4])
  );
  for (const [oldKey, value] of Object.entries(raw.attributes ?? {})) {
    const mapped = LEGACY_ATTRIBUTE_MAP[oldKey];
    if (mapped && typeof value === "number") {
      attributes[mapped] = Math.max(2, Math.min(8, Math.round(value)));
    }
  }

  const skills: Record<string, number> = {};
  for (const skill of CPR_SKILLS) {
    if (skill.basic) skills[skill.id] = 2;
  }
  for (const [oldKey, value] of Object.entries(raw.skills ?? {})) {
    const mapped = LEGACY_SKILL_MAP[oldKey] ?? oldKey;
    if (typeof value === "number" && mapped in skills) {
      skills[mapped] = Math.max(
        skills[mapped] ?? 0,
        Math.min(6, Math.max(0, Math.round(value)))
      );
    }
  }
  skills["language-cultural"] = 4;

  const role = roleByName(raw.role) ?? (raw.roleId ? roleByName(raw.roleId) : undefined);
  const roleName = role?.nome ?? raw.role ?? "Solo";
  const cyberware = Array.isArray(raw.cyberware)
    ? raw.cyberware.map((c, i) => ({
        ...c,
        id: c.id ?? `cw-${i}-${Date.now()}`,
      }))
    : [];
  const inventory = Array.isArray(raw.inventory) ? raw.inventory : [];
  const derived = computeDerivedStats({ attributes, skills, cyberware, inventory });
  const id = raw.id ?? `sheet-${Date.now()}-${index}`;

  return {
    id,
    codigoAcesso: raw.codigoAcesso ?? `AGENT-${String(index + 1).padStart(2, "0")}`,
    nome: raw.nome ?? "Agente",
    vulgo: raw.vulgo ?? "—",
    role: roleName,
    roleId: role?.id,
    roleAbility: role?.ability,
    roleAbilityRank: raw.roleAbilityRank ?? 4,
    creationMethod: "legacy-migration",
    resources: [
      { id: "hp", label: "HP", value: derived.hp, max: derived.hp, color: "red" },
      {
        id: "humanity",
        label: "HUMANIDADE",
        value: derived.currentHumanity,
        max: derived.maxHumanity,
        color: "cyan",
      },
      { id: "luck", label: "SORTE", value: derived.luck, max: derived.luck, color: "yellow" },
    ],
    attributes,
    skills,
    specializations: raw.specializations,
    lifepath: raw.lifepath ?? { culturalOrigin: "América do Sul", language: "Português" },
    humanityLoss: derived.humanityLoss,
    remainingEddies: raw.remainingEddies ?? 0,
    cyberware,
    inventory,
    rollHistory: raw.rollHistory ?? [],
  };
}

export function loadState(): AgentState {
  if (typeof window === "undefined") return INITIAL_STATE;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return INITIAL_STATE;
    const parsed = JSON.parse(raw) as Partial<AgentState>;
    if (!parsed || typeof parsed !== "object") return INITIAL_STATE;
    if (parsed.version !== INITIAL_STATE.version) {
      // Migrações: mantém o progresso do agente (Eddies, Trampos, etc.),
      // atualiza territórios para a divisão de bairros e converte fichas antigas
      // para o schema Cyberpunk RED (v4).
      if (
        (parsed.version === 1 || parsed.version === 2 || parsed.version === 3) &&
        INITIAL_STATE.version === 4
      ) {
        const sheets = Array.isArray(parsed.sheets)
          ? parsed.sheets.map((s, i) => migrateLegacySheet(s as Partial<CharacterSheet>, i))
          : [];
        return {
          ...INITIAL_STATE,
          ...parsed,
          version: INITIAL_STATE.version,
          territories: INITIAL_STATE.territories,
          systemSchema: INITIAL_STATE.systemSchema,
          sheets,
          activeSheetId:
            parsed.activeSheetId && sheets.some((s) => s.id === parsed.activeSheetId)
              ? parsed.activeSheetId
              : sheets[0]?.id ?? "",
          factions: parsed.factions ?? INITIAL_STATE.factions,
          lore: parsed.lore ?? INITIAL_STATE.lore,
        };
      }
      return INITIAL_STATE;
    }
    return {
      ...INITIAL_STATE,
      ...parsed,
      systemSchema: INITIAL_STATE.systemSchema,
      factions: parsed.factions ?? INITIAL_STATE.factions,
      lore: parsed.lore ?? INITIAL_STATE.lore,
    };
  } catch {
    return INITIAL_STATE;
  }
}

export function saveState(state: AgentState): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Armazenamento indisponível (ex.: modo privado): mantém estado em memória.
  }
}

export function isValidAgentState(value: unknown): value is AgentState {
  if (!value || typeof value !== "object") return false;
  const obj = value as Record<string, unknown>;
  return (
    Array.isArray(obj.territories) &&
    Array.isArray(obj.gigs) &&
    Array.isArray(obj.sheets) &&
    typeof obj.eddies === "number"
  );
}

export function downloadJson(filename: string, data: unknown): void {
  const blob = new Blob([JSON.stringify(data, null, 2)], {
    type: "application/json;charset=utf-8",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
