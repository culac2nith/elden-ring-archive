export type Edition = 'base' | 'dlc';
export type EntryKind = 'weapon' | 'shield' | 'armor' | 'talisman' | 'ash' | 'spirit' | 'sorcery' | 'incantation' | 'tear' | 'cookbook' | 'key' | 'boss' | 'grace' | 'dungeon' | 'quest';
export interface JournalRegion { id: string; name: string; enName: string; part: Edition }
export interface JournalLocation { region: string; place: string; method?: string }
export interface QuestStep { id: string; name: string; region: string; place: string; flags?: number[]; goods?: number[]; branch?: string; warning?: string; terminal?: boolean }
export interface JournalEntry {
  id: string; kind: EntryKind; part: Edition; name: string; enName: string; locations: JournalLocation[];
  item?: number; aliases?: number[]; flags?: number[]; subtype?: string; bosses?: string[]; rewards?: string[];
  discovery?: string; finalBosses?: string[]; steps?: QuestStep[]; warning?: string;
}
export interface JournalCatalog { version: number; regions: JournalRegion[]; entries: JournalEntry[] }
export type Evidence = 'held' | 'flag' | 'open';
export interface JournalProgress {
  profileKey: string | null; readable: boolean; states: Record<string, Evidence>;
  ranniInOtherSave?: {ngPlus:number|null};
}

