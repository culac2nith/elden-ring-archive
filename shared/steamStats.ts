import type { SteamProgress } from './contract.ts';

// App 1245620. Steam's internal_key encodes the stat group and bit position.
// ACH19 skips bit 19 and ACH21 begins in group 2, bit 6.
export const steamKeys = [
  [256, 'elden_ring'], // ACH00
  [257, 'elden_lord'], // ACH01
  [258, 'age_of_the_stars'], // ACH02
  [259, 'lord_of_frenzied_flame'], // ACH03
  [260, 'shardbearer_godrick'], // ACH04
  [261, 'shardbearer_radahn'], // ACH05
  [262, 'shardbearer_morgott'], // ACH06
  [263, 'shardbearer_rykard'], // ACH07
  [264, 'shardbearer_malenia'], // ACH08
  [265, 'shardbearer_mohg'], // ACH09
  [266, 'maliketh_the_black_blade'], // ACH10
  [267, 'hoarah_loux_the_warrior'], // ACH11
  [268, 'dragonlord_placidusax'], // ACH12
  [269, 'god_slaying_armament'], // ACH13
  [270, 'legendary_armaments'], // ACH14
  [271, 'legendary_ashen_remains'], // ACH15
  [272, 'legendary_sorceries_and_incantations'], // ACH16
  [273, 'legendary_talismans'], // ACH17
  [274, 'rennala_queen_of_the_full_moon'], // ACH18
  [276, 'lichdragon_fortissax'], // ACH19
  [277, 'godskin_duo'], // ACH20
  [518, 'fire_giant'], // ACH21
  [519, 'dragonkin_soldier_of_nokstella'], // ACH22
  [520, 'regal_ancestor_spirit'], // ACH23
  [521, 'valiant_gargoyle'], // ACH24
  [522, 'margit_the_fell_omen'], // ACH25
  [523, 'red_wolf_of_radagon'], // ACH26
  [524, 'godskin_noble'], // ACH27
  [525, 'magma_wyrm_makar'], // ACH28
  [526, 'godfrey_the_first_lord'], // ACH29
  [527, 'mohg_the_omen'], // ACH30
  [528, 'mimic_tear'], // ACH31
  [529, 'loretta_knight_of_the_haligtree'], // ACH32
  [530, 'astel_naturalborn_of_the_void'], // ACH33
  [531, 'leonine_misbegotten'], // ACH34
  [532, 'royal_knight_loretta'], // ACH35
  [533, 'elemer_of_the_briar'], // ACH36
  [534, 'ancestor_spirit'], // ACH37
  [535, 'commander_niall'], // ACH38
  [536, 'roundtable_hold'], // ACH39
  [537, 'great_rune'], // ACH40
  [538, 'erdtree_aflame'], // ACH41
] as const;

export const maxStatsBytes = 16 * 1024;
export function steamStatsFile(account: number) {
  return 'UserGameStats_' + account + '_1245620.bin';
}

interface StatsNode { [key: string]: number | StatsNode }

/** Read the small subset of binary KeyValues used in this game's local stats cache. */
function readCache(bytes: Uint8Array): StatsNode {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let cursor = 0;
  function group(depth: number): StatsNode {
    if (depth > 3) throw new Error('Steam 数据层级异常。');
    const node: StatsNode = Object.create(null);
    while (cursor < bytes.length) {
      const tag = bytes[cursor++];
      if (tag === 8) return node;
      const end = bytes.indexOf(0, cursor);
      if (end <= cursor || end - cursor > 32) break;
      const key = String.fromCharCode(...bytes.subarray(cursor, end));
      cursor = end + 1;
      if (Object.hasOwn(node, key)) break;
      if (tag === 0) node[key] = group(depth + 1);
      else if (tag === 2 && cursor + 4 <= bytes.length) {
        node[key] = view.getUint32(cursor, true);
        cursor += 4;
      } else break;
    }
    throw new Error('Steam 记录不完整或格式不支持。');
  }
  const root = group(0);
  if (cursor !== bytes.length || typeof root.cache !== 'object' || typeof root.cache.crc !== 'number')
    throw new Error('未找到 Steam 成就记录。');
  return root.cache;
}

export function readSteamStats(bytes: Uint8Array, modifiedAt: number): SteamProgress {
  if (!bytes.length || bytes.length > maxStatsBytes) throw new Error('Steam 记录大小异常。');
  const cache = readCache(bytes);
  const unlocked: Record<string, number> = {};
  let found = false;
  for (const group of [1, 2]) {
    const stat = cache[group];
    if (stat === undefined) continue;
    if (typeof stat !== 'object' || typeof stat.data !== 'number' ||
        (stat.AchievementTimes !== undefined && typeof stat.AchievementTimes !== 'object'))
      throw new Error('Steam 成就数据无效。');
    found = true;
    let mask = stat.data;
    for (const [key, id] of steamKeys) {
      if (key >>> 8 !== group) continue;
      const bit = key & 255;
      if (!(mask & (1 << bit))) continue;
      mask &= ~(1 << bit);
      const time = stat.AchievementTimes?.[bit];
      unlocked[id] = typeof time === 'number' ? time : 0;
    }
    if (mask !== 0) throw new Error('Steam 成就编号与艾尔登法环不匹配。');
  }
  if (!found) throw new Error('该文件尚无可读取的成就记录。');
  return {unlocked, modifiedAt: new Date(modifiedAt).toISOString()};
}
