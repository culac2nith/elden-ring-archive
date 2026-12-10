import type { JournalCatalog, JournalProgress, JournalEntry, QuestStep } from '../../shared/journal.ts';
import type { ParsedCharacter } from './saveCodec.ts';
import { eventFlagPosition } from './eventFlagIndex.ts';
import type { EndingProof } from '../../shared/endings.ts';

function hasSpirit(items: ReadonlySet<number>, base: number) {
  for (let level = 0; level <= 10; level++) if (items.has(base + level)) return true;
  return false;
}

function recordQuest(entry: JournalEntry, slot: ParsedCharacter, endings: EndingProof, states: JournalProgress['states']) {
  const steps = entry.steps ?? [];
  const hasFlag = (id: number) => slot.hasFlag(id);
  function recorded(step: QuestStep) {
    if (step.unlessFlags?.some(hasFlag)) return false;
    return step.flags?.some(hasFlag)
      || (slot.summary.ngPlus === 0 && step.firstJourneyFlags?.some(hasFlag))
      || (slot.summary.ngPlus === 0 && step.firstJourneySpirit !== undefined && hasSpirit(slot.items, 0x40000000 + step.firstJourneySpirit))
      || step.flagGroups?.some(group => group.length > 0 && group.every(hasFlag))
      || step.goods?.some(id => slot.items.has(0x40000000 + id))
      || (entry.id === 'q-ranni-the-witch' && step.terminal && endings.age_of_the_stars && hasFlag(120));
  }
  for (const step of steps) {
    if (recorded(step)) states[step.id] = 'flag';
  }
  const branches = steps.filter(step => step.terminal && step.branch);
  const outcomes = new Set(branches.filter(step => states[step.id] === 'flag').map(step => step.branch));
  for (const step of branches) {
    if (outcomes.size > 1 && states[step.id] === 'flag') states[step.id] = 'conflict';
    if (outcomes.size === 1 && !outcomes.has(step.branch)) states[step.id] = 'excluded';
  }
  // The catalogue permits links only to earlier, unavoidable steps. Optional
  // meetings have no such links. Walking backwards also handles transitive proof.
  for (let i = steps.length - 1; i >= 0; i--) {
    const step = steps[i];
    if (states[step.id] === 'flag' || states[step.id] === 'inferred') {
      for (const previous of step.confirms ?? []) states[previous] ??= 'inferred';
    }
  }
}

export function journalProgress(catalog: JournalCatalog | undefined, slot: ParsedCharacter | undefined, endings:EndingProof={}): JournalProgress {
  const states: JournalProgress['states'] = {};
  const readable = !!slot && slot.sectionsVerified !== false;
  const result:JournalProgress = { profileKey: slot?.profileKey ?? null, readable, states };
  if (!catalog || !slot || !readable) return result;
  if ([110, 118, 300, 302].some(id => slot.hasFlag(id))) result.erdtreeBurned = true;
  const owned = new Set(slot.items);
  for (const raw of slot.items) {
    if (raw >>> 28 === 0) owned.add(raw - raw % 10000); // affinity (hundreds) and reinforcement (units)
  }
  function item(e: JournalEntry) {
    if (e.item == null) return false;
    if (owned.has(e.item) || e.aliases?.some(n => owned.has(n))) return true;
    return e.kind === 'spirit' && hasSpirit(owned, e.item);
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
    if (e.kind === 'quest') recordQuest(e, slot, endings, states);
  }
  return result;
}

