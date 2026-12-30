export interface SheetResource {
  id: string;
  label: string;
  value: number;
  max: number;
  color: "red" | "cyan" | "yellow";
}

export interface AttributeDef {
  id: string;
  label: string;
  code: string;
  description?: string;
}

export interface SkillDef {
  id: string;
  label: string;
  attributeId: string;
  x2?: boolean;
  basic?: boolean;
  specialization?: boolean;
}

export interface SystemSchema {
  attributes: AttributeDef[];
  skills: SkillDef[];
  cyberwareSlots: string[];
}

export interface Cyberware {
  id: string;
  slot: string;
  nome: string;
  descricao?: string;
  hl?: number;
  borgware?: boolean;
}

export interface InventoryItem {
  id: string;
  nome: string;
  peso: number;
  slots: number;
  municao?: number;
  categoria?: string;
  preco?: number;
  descricao?: string;
  sp?: number;
  local?: string;
  penalidade?: number;
  fashionware?: boolean;
}

export interface RollEntry {
  id: string;
  label: string;
  dice: number[];
  modifier: number;
  total: number;
  outcome: "critico" | "falha_critica" | "normal";
  timestamp: string;
}

export interface CharacterSheet {
  id: string;
  codigoAcesso: string;
  nome: string;
  vulgo: string;
  role: string;
  roleId?: string;
  roleAbility?: string;
  roleAbilityRank?: number;
  creationMethod?: string;
  resources: SheetResource[];
  attributes: Record<string, number>;
  skills: Record<string, number>;
  specializations?: Record<string, string>;
  lifepath?: Record<string, string>;
  humanityLoss?: number;
  remainingEddies?: number;
  remainingFashionEddies?: number;
  cyberware: Cyberware[];
  inventory: InventoryItem[];
  rollHistory: RollEntry[];
}
