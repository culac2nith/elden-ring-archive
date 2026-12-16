export type Edition = 'base' | 'dlc';
export type EntryKind = 'weapon' | 'shield' | 'armor' | 'talisman' | 'ash' | 'spirit' | 'sorcery' | 'incantation' | 'tear' | 'cookbook' | 'key' | 'boss' | 'grace' | 'dungeon' | 'quest' | 'material';
export interface JournalRegion { id: string; name: string; enName: string; part: Edition }
export interface JournalLocation { region: string; place: string; method?: string }
export type MaterialFamily = 'smith'|'somber'|'grave'|'ghost'|'flask'|'blessing';
export type MaterialSource = 'pickup'|'gather'|'drop'|'quest'|'shop'|'farm'|'legacy';
export interface MaterialRoute extends JournalLocation {
  source?:MaterialSource;
  id:string; part:Edition; directions:string; markers:string[]; quantity?:number; landmark?:boolean; flags?:number[];
}
export interface UpgradeMaterial {
  family:MaterialFamily; usage:string; rank?:number; final?:boolean; routes:MaterialRoute[];
  bellId?:string; bellRoute?:string; costUnit?:'次'|'+'; costs?:{target:number;amount:number}[];
}
export interface QuestStep {
  id: string; name: string; region: string; place: string;
  flags?: number[]; flagGroups?: number[][]; goods?: number[]; firstJourneyFlags?: number[]; unlessFlags?: number[];
  firstJourneySpirit?: number;
  confirms?: string[]; manualNote?: string; branch?: string; warning?: string; terminal?: boolean;
}
export interface JournalEntry {
  id: string; kind: EntryKind; part: Edition; name: string; enName: string; locations: JournalLocation[];
  item?: number; aliases?: number[]; flags?: number[]; subtype?: string; bosses?: string[]; rewards?: string[];
  discovery?: string; finalBosses?: string[]; steps?: QuestStep[]; warning?: string; material?:UpgradeMaterial;
}
export interface JournalCatalog { version: number; regions: JournalRegion[]; entries: JournalEntry[] }
export type Evidence = 'held' | 'flag' | 'open' | 'inferred' | 'excluded' | 'conflict';
export interface JournalProgress {
  profileKey: string | null; readable: boolean; states: Record<string, Evidence>;
  materialStock?:Record<string,{bag:number;chest:number}>;
  materialRouteCounts?:Record<string,number>;
  ranniInOtherSave?: {ngPlus:number|null};
  erdtreeBurned?: boolean;
}

