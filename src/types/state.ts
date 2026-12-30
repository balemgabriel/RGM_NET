import type { Faction, LoreEntry } from "./codex";
import type { Gig } from "./gig";
import type { Territory } from "./map";
import type { CharacterSheet, SystemSchema } from "./sheet";

export type TabId = "NETNAV" | "GIGS" | "FICHA" | "CODEX";

export interface AgentState {
  version: number;
  eddies: number;
  gameTime: string;
  factions: Faction[];
  lore: LoreEntry[];
  territories: Territory[];
  gigs: Gig[];
  systemSchema: SystemSchema;
  sheets: CharacterSheet[];
  activeSheetId: string;
}
