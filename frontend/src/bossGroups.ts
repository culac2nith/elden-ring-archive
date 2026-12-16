import type { SaveAnalysisPayload } from '@shared/contract';
import type { JournalEntry } from '@shared/journal';
import { bossStar } from './starModel.ts';

export const bossLabels = {
  all: '全部首领', shard: '碎片君王', night: '黑夜限定',
  remembrance: '追忆首领', dungeon: '地牢首领', other: '其他首领',
} as const;
export type BossFilter = keyof typeof bossLabels;
export type BossGroup = Exclude<BossFilter, 'all'>;
export const bossOrder = Object.keys(bossLabels) as BossFilter[];

// Use journal encounter IDs, not names or Steam achievement titles. Rennala
// grants a Great Rune even though her achievement is titled differently.
const shardbearers = new Set([
  'b-10000800', 'b-14000800', 'b-1252380800', 'b-16000800', // 葛瑞克、蕾娜菈、碎星拉塔恩、拉卡德
  'b-11000800', 'b-12050800', 'b-15000800',                // 蒙葛特、鲜血君王蒙格、玛莲妮亚
]);
const otherRemembrances = new Set([
  'b-12090800', 'b-12040800', 'b-12030850', 'b-1052520800', // 祖灵之王、黑暗弃子、死龙、火焰巨人
  'b-13000830', 'b-13000800', 'b-11050800', 'b-19000800',   // 龙王、黑剑、灰城葛孚雷、艾尔登之兽
  'b-20000800', 'b-2048440800', 'b-21010800', 'b-22000800', // 塔之镇舞狮、蕾菈娜、梅瑟莫、融泥骑士
  'b-2049480800', 'b-2050480800', 'b-25000800',             // 盖乌斯、幽影树的化身、梅蒂尔
  'b-28000800', 'b-2044450800', 'b-20010800',               // 米德拉、萝蜜娜、米凯拉的王拉塔恩
]);

// Each encounter counts once. Reuse the atlas night flags and dungeon
// encounters, keeping the original journal IDs for saves and stars.
export function bossGroups(entries:JournalEntry[], regions:SaveAnalysisPayload['regions']) {
  const night = new Set(regions.flatMap(r=>r.bosses.filter(b=>b.isNightOnly).map(bossStar)));
  const dungeons = new Set(entries.flatMap(e=>e.kind==='dungeon' ? e.bosses ?? [] : []));
  const groups = new Map<string, BossGroup>();
  for (const e of entries) {
    if (e.kind!=='boss') continue;
    groups.set(e.id, shardbearers.has(e.id) ? 'shard'
      : night.has(e.id) ? 'night'
      : otherRemembrances.has(e.id) ? 'remembrance'
      : dungeons.has(e.id) ? 'dungeon' : 'other');
  }
  return groups;
}

const keywords:Record<BossGroup,string> = {
  shard:'大卢恩 追忆首领 shardbearer remembrance', night:'夜间限定 夜晚限定 黑夜首领 夜间首领 黑夜限定首领 黑夜boss 夜间boss 夜间限定boss',
  remembrance:'remembrance', dungeon:'地牢boss dungeon', other:'其他boss',
};
export function bossSearch(group:BossGroup, id:string) {
  return bossLabels[group]+'boss '+keywords[group]+(id==='b-1248550800'?' 双黑夜骑兵':'');
}
