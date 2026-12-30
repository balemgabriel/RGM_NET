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
}

export interface SkillDef {
  id: string;
  label: string;
  attributeId: string;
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
}

export interface InventoryItem {
  id: string;
  nome: string;
  peso: number;
  slots: number;
  municao?: number;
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
  resources: SheetResource[];
  attributes: Record<string, number>;
  skills: Record<string, number>;
  cyberware: Cyberware[];
  inventory: InventoryItem[];
  rollHistory: RollEntry[];
}
