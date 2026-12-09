import type { JournalCatalog, JournalProgress, JournalEntry } from '../../shared/journal.ts';
import type { ParsedCharacter } from './saveCodec.ts';
import { eventFlagPosition } from './eventFlagIndex.ts';
import type { EndingProof } from '../../shared/endings.ts';

export function journalProgress(catalog: JournalCatalog | undefined, slot: ParsedCharacter | undefined, endings:EndingProof={}): JournalProgress {
  const states: JournalProgress['states'] = {};
  const readable = !!slot && slot.sectionsVerified !== false;
  const result:JournalProgress = { profileKey: slot?.profileKey ?? null, readable, states };
  if (!catalog || !slot || !readable) return result;
  const owned = new Set(slot.items);
  for (const raw of slot.items) {
    if (raw >>> 28 === 0) owned.add(raw - raw % 10000); // affinity (hundreds) and reinforcement (units)
  }
  function item(e: JournalEntry) {
    if (e.item == null) return false;
    if (owned.has(e.item) || e.aliases?.some(n => owned.has(n))) return true;
    if (e.kind === 'spirit') for (let lv = 1; lv <= 10; lv++) if (owned.has(e.item + lv)) return true;
    return false;
  }
  for (const e of catalog.entries) {
    if(e.material && e.item!==undefined){
      if(slot.bagGoods && slot.chestGoods){
        result.materialStock??={};
        const bag=slot.bagGoods.get(e.item)??0,chest=slot.chestGoods.get(e.item)??0;
        if(bag||chest)result.materialStock[e.id]={bag,chest};
      }
      for(const r of e.material.routes){
        if(!r.flags?.length)continue;
        const count=r.flags.filter(f=>slot.hasFlag(f)).length;
        if(count===r.flags.length)states[r.id]='flag';
        else if(count){(result.materialRouteCounts??={})[r.id]=count;}
      }
    }
    if (item(e)) states[e.id] = 'held';
    else if (e.flags?.some(f => slot.hasFlag(f))) states[e.id] = 'flag';
    else if ((e.kind === 'grace' || e.kind === 'boss') && e.flags?.length && e.flags.every(f => eventFlagPosition(f))) states[e.id] = 'open';
    for (const s of e.steps ?? []) {
      if(s.flags?.some(f=>slot.hasFlag(f)) || s.goods?.some(g=>owned.has(0x40000000+g)) ||
          (s.terminal && e.id==='q-ranni-the-witch' && endings.age_of_the_stars && slot.hasFlag(120)))states[s.id]='flag';
    }
  }
  return result;
}

