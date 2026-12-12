import { Buffer } from 'buffer';
import type { CharacterSlotSummary } from '../../shared/contract.ts';
import { ApiProblem } from './errors.ts';
import { eventFlagPosition } from './eventFlagIndex.ts';
import { somberWeaponIds } from './weaponLevels.ts';

const characterSize = 0x280000;
const profileSize = 0x60000;
const flagSize = 0x1bf99f;

export const maxSaveBytes = 40 * 1024 * 1024;

export interface ParsedCharacter {
  profileKey?: string;
  sectionsVerified?: boolean;
  summary: CharacterSlotSummary;
  hasFlag(id: number): boolean;
  items: ReadonlySet<number>;
  bagGoods?: ReadonlyMap<number,number>;
  chestGoods?: ReadonlyMap<number,number>;
  weapons: ReadonlyMap<number, number>;
  highestWeaponLevel: number;
  hasMaxWeapon: boolean;
  worldRegionIds: ReadonlySet<number>;
}

export interface ParsedSave {
  /** Only used to match the local Steam stats file. Never included in the API response. */
  steamAccount?: number;
  characters: ParsedCharacter[];
  confidence: 'verified' | 'partial';
  notes: string[];
}

function invalid(message: string): never {
  throw new ApiProblem('INVALID_SAVE_FORMAT', message);
}

function binder(file: Buffer): Buffer[] {
  if (file.length < 0x40 || file.length > maxSaveBytes || file.toString('ascii', 0, 4) !== 'BND4') {
    invalid('需要有效的 PC BND4 存档。');
  }
  const count = file.readUInt32LE(0x0c);
  const tableEnd = 0x40 + count * 0x20;
  if (count !== 12 || file.readBigUInt64LE(0x20) !== 0x20n || tableEnd > file.length) {
    invalid('BND4 条目表不完整。');
  }

  const members: { index: number; start: number; end: number }[] = [];
  for (let offset = 0x40; offset < tableEnd; offset += 0x20) {
    const size = Number(file.readBigUInt64LE(offset + 8));
    const start = file.readUInt32LE(offset + 0x10);
    const nameOffset = file.readUInt32LE(offset + 0x14);
    const name = file.toString('utf16le', nameOffset, Math.min(nameOffset + 26, file.length));
    const match = /^USER_DATA0(0[0-9]|10|11)\0$/i.exec(name);
    const index = Number(match?.[1]);
    const payloadSize = index < 10 ? characterSize : index === 10 ? profileSize : 0x240000;
    if (!match || nameOffset < tableEnd || nameOffset + 26 > start ||
        ![payloadSize, payloadSize + 0x10, ...(index === 11 ? [payloadSize + 0x20] : [])].includes(size) ||
        start < tableEnd || start + size > file.length || members.some(member => member.index === index)) {
      invalid('BND4 存档条目损坏或超出文件范围。');
    }
    members.push({ index, start, end: start + size });
  }

  members.sort((a, b) => a.start - b.start);
  const entries: Buffer[] = [];
  for (const [i, member] of members.entries()) {
    if (i > 0 && member.start < members[i - 1].end) invalid('BND4 存档条目重叠。');
    entries[member.index] = file.subarray(member.start, member.end);
  }
  return entries;
}

export interface SaveHashes {
  md5(bytes: Uint8Array): Uint8Array;
  sha256(prefix: Uint8Array, suffix?: Uint8Array): Uint8Array;
}

function payload(entry: Buffer, size: number, index: number, hashes: SaveHashes): Buffer {
  if (entry.length === size) return entry;
  const data = entry.subarray(16);
  const checksum = hashes.md5(data);
  if (checksum.length !== 16 || !checksum.every((byte,i) => byte === entry[i])) invalid(`USER_DATA${String(index).padStart(3, '0')} 校验和不匹配。`);
  return data;
}

function nameAt(data: Buffer, offset: number): string {
  return data.toString('utf16le', offset, offset + 32).split('\0', 1)[0];
}

function playerAt(data: Buffer, offset: number) {
  if (offset < 0x20 || offset + 0x1b0 > data.length) return null;
  const name = nameAt(data, offset + 0x94);
  const stats: CharacterSlotSummary['stats'] = {
    vigor: data.readUInt32LE(offset + 0x34),
    mind: data.readUInt32LE(offset + 0x38),
    endurance: data.readUInt32LE(offset + 0x3c),
    strength: data.readUInt32LE(offset + 0x40),
    dexterity: data.readUInt32LE(offset + 0x44),
    intelligence: data.readUInt32LE(offset + 0x48),
    faith: data.readUInt32LE(offset + 0x4c),
    arcane: data.readUInt32LE(offset + 0x50),
  };
  const values = Object.values(stats);
  const level = data.readUInt32LE(offset + 0x60);
  if (!name.trim() || /[\p{Cc}\uFFFD]/u.test(name) ||
      values.some(value => value < 1 || value > 99) || values.reduce((a, b) => a + b, 0) - 79 !== level) return null;
  return { name, stats, level };
}

function registryAt(data: Buffer, count: number, weaponExtra: number) {
  let offset = 0x20;
  const registry = new Map<number, number>();
  const mounted = new Map<number, number>();
  for (let i = 0; i < count; i++) {
    if (offset + 8 > data.length) return null;
    const handle = data.readUInt32LE(offset);
    const id = data.readUInt32LE(offset + 4);
    offset += 8;
    const category = id >>> 28;
    if (id !== 0 && category === 0) {
      if (weaponExtra >= 12 && offset + weaponExtra <= data.length) {
        const gem = data.readUInt32LE(offset + 8);
        if (gem >>> 28 === 12) mounted.set(handle, gem);
      }
      offset += weaponExtra;
    }
    if (category === 1) offset += 8;
    if (handle && id !== 0xffffffff) registry.set(handle, id);
  }
  const player = playerAt(data, offset);
  return player ? { player, offset, registry, mounted } : null;
}

function readInventory(data: Buffer, offset: number, capacity: number, registry: Map<number, number>, items: Set<number>, mounted: Map<number, number>, goods:Map<number,number>) {
  const end = offset + 4 + capacity * 12;
  if (end > data.length || data.readUInt32LE(offset) > capacity) throw new RangeError('inventory');
  for (let entry = offset + 4; entry < end; entry += 12) {
    const handle = data.readUInt32LE(entry);
    const quantity = data.readUInt32LE(entry + 4);
    if (quantity === 0 || quantity === 0xffffffff) continue;
    const prefix = handle >>> 28;
    const paramId = handle & 0x0fffffff;
    const id = registry.get(handle) ?? (prefix === 11 ? 0x40000000 + paramId :
      prefix === 10 ? 0x20000000 + paramId : undefined);
    if (id !== undefined && id !== 0 && [0, 1, 2, 4, 6, 8].includes(id >>> 28)) {
      items.add(id);
      if (id >>> 28 === 4) goods.set(id,(goods.get(id)??0)+quantity);
      const gemHandle = mounted.get(handle);
      const gem = gemHandle === undefined ? undefined : registry.get(gemHandle);
      if (gem !== undefined && gem >>> 28 === 8) items.add(gem);
    }
  }
  return end;
}

function sectionSize(data: Buffer, offset: number, unitBytes: number, maxCount: number): number {
  const count = data.readUInt32LE(offset);
  if (count > maxCount || offset + 4 + count * unitBytes > data.length) throw new RangeError('section');
  return 4 + count * unitBytes;
}

function readSlotSections(data: Buffer, playerOffset: number, registry: Map<number, number>, mounted: Map<number, number>) {
  const items = new Set<number>();
  const bagGoods=new Map<number,number>(), chestGoods=new Map<number,number>();
  let offset = playerOffset + 0x1b0 + 0xd0 + 0x58 + 0x1c + 0x58 + 0x58;
  offset = readInventory(data, offset, 0xa80, registry, items, mounted, bagGoods);
  offset = readInventory(data, offset, 0x180, registry, items, mounted, bagGoods) + 8;
  offset += 0x74 + 0x8c + 0x18;
  offset += sectionSize(data, offset, 8, 7000);
  offset += 0x9c + 0x0c + 0x12f;
  offset = readInventory(data, offset, 0x780, registry, items, mounted, chestGoods);
  offset = readInventory(data, offset, 0x80, registry, items, mounted, chestGoods) + 8;
  offset += 0x100;
  const regionSize = sectionSize(data, offset, 4, 1024);
  const worldRegionIds = new Set<number>();
  for (let entry = offset + 4; entry < offset + regionSize; entry += 4) worldRegionIds.add(data.readUInt32LE(entry));
  const horse = offset + regionSize;
  // RideGameData (0x28), control byte and the serialized BloodStain (0x44).
  // The clear count is the first uint32 AFTER the bloodstain, not part of its transform.
  if (data[horse + 0x28] > 1) throw new RangeError('ride data');
  const clearCountOffset = horse + 0x28 + 1 + 0x44;
  const clearCount = data.readUInt32LE(clearCountOffset);
  offset = clearCountOffset + 8;
  offset += 4 + sectionSize(data, offset + 4, 1, 0x10000);
  offset += 0x34 + 8 + 7000 * 16;
  offset += 4 + sectionSize(data, offset + 4, 1, 0x10000);
  offset += 29;
  const flagsEnd = offset + flagSize;
  if (flagsEnd + 1 >= data.length || data[flagsEnd] > 1) throw new RangeError('flags');
  let tail = flagsEnd + 1;
  for (let i = 0; i < 5; i++) tail += sectionSize(data, tail, 1, 0x40000);
  if (tail + 0x20040 > data.length) throw new RangeError('flags tail');
  const flags=Buffer.from(data.subarray(offset,flagsEnd));
  // The game sets flag 50 through 56 for NG through NG+6. Flag 57 covers NG+7 and above.
  const laps=Array.from({length:8},(_,n)=>n).filter(n=>{
    const pos=eventFlagPosition(50+n)!;return !!(flags[pos.byte]&pos.mask);
  });
  const validCount=clearCount<=9999;
  let ngPlus:number|null=validCount?clearCount:null;
  if(laps.length===1){
    if(validCount&&Math.min(clearCount,7)!==laps[0])ngPlus=null;
    if(!validCount&&laps[0]<7)ngPlus=laps[0];
  }
  return { items, bagGoods, chestGoods, ngPlus, worldRegionIds, flags };
}

function recoverPlayer(data: Buffer, name: string) {
  if (!name) return null;
  const needle = Buffer.from(name, 'utf16le');
  let found: ReturnType<typeof playerAt> = null;
  for (let offset = data.indexOf(needle, 0x94); offset >= 0 && offset < 0x20000;
       offset = data.indexOf(needle, offset + 1)) {
    const candidate = playerAt(data, offset - 0x94);
    if (candidate?.name !== name) continue;
    if (found) return null;
    found = candidate;
  }
  return found;
}

export function decodeSave(file: Buffer, hashes: SaveHashes): ParsedSave {
  const entries = binder(file);
  const profile = payload(entries[10], profileSize, 10, hashes);
  const account = profile.readBigUInt64LE(4);
  const marker = profile.subarray(0x1954, 0x195e);
  const hints = Array.from(marker, (active, i) => {
    const offset = 0x195e + i * 0x24c;
    return { active, name: nameAt(profile, offset), level: profile.readUInt32LE(offset + 0x22),
      playtime: profile.readUInt32LE(offset + 0x26) };
  });
  const knownProfile = hints.every(hint => hint.active <= 1 && (hint.active === 0 ||
    (hint.name.trim() && hint.level >= 1 && hint.level <= 713)));
  const notes: string[] = [];
  const characters: ParsedCharacter[] = [];

  for (const [index, hint] of hints.entries()) {
    if (knownProfile && hint.active === 0) continue;
    const data = payload(entries[index], characterSize, index, hashes);
    const version = data.readUInt32LE(0);
    if (version === 0 && !knownProfile) continue;
    if (version === 0 || version > 0xffff) invalid(`角色槽位 ${index} 的版本无效。`);
    const count = version > 81 ? 5120 : 5118;
    const extra = version >= 0xce ? 13 : 8;
    const layout = registryAt(data, count, extra) ?? registryAt(data, count, extra === 13 ? 8 : 13);
    const player = layout?.player ?? recoverPlayer(data, hint.name);
    if (!player) invalid(`无法读取角色槽位 ${index} 的属性。`);

    let sections: ReturnType<typeof readSlotSections> | undefined;
    if (layout) {
      try {
        sections = readSlotSections(data, layout.offset, layout.registry, layout.mounted);
      } catch (error) {
        if (!(error instanceof RangeError)) throw error;
      }
    }
    if (!sections) notes.push(`槽位 ${index+1} 的物品、周目与事件区块未通过结构校验。`);
    else if(sections.ngPlus===null)notes.push(`槽位 ${index+1} 的周目计数无法核实，仍可读取其物品与事件。`);
    if (!knownProfile || hint.name !== player.name || hint.level !== player.level) {
      notes.push(`槽位 ${index+1} 的概要与角色数据未能相互印证。`);
    }

    const items = sections?.items ?? new Set<number>();
    const flags = sections?.flags;
    const weapons = new Map<number, number>();
    let highestWeaponLevel = 0;
    let hasMaxWeapon = false;
    for (const id of items) {
      if (id >>> 28 !== 0) continue;
      const level = id % 100;
      if (level > 25) continue;
      const base = id - level;
      weapons.set(base, Math.max(level, weapons.get(base) ?? 0));
      highestWeaponLevel = Math.max(highestWeaponLevel, level);
      if (level === 25 || (level === 10 && somberWeaponIds.has(base))) hasMaxWeapon = true;
    }
    const header = new TextEncoder().encode('er-journal-v1' + index + player.name + (account ? account.toString() : ''));
    const key = hashes.sha256(header, account ? undefined : data).subarray(0,16);
    characters.push({
      profileKey: Buffer.from(key).toString('hex'), sectionsVerified: !!sections,
      summary: { slotIndex: index, ...player, playtimeSeconds: hint.name === player.name ? hint.playtime : 0,
        ngPlus: sections?.ngPlus ?? null, ...(sections?.ngPlus==null?{journeySnapshot:'save-'+Buffer.from(hashes.sha256(data)).subarray(0,16).toString('hex')}:{}), active: true },
      items, bagGoods:sections?.bagGoods, chestGoods:sections?.chestGoods, weapons, highestWeaponLevel, hasMaxWeapon,
      worldRegionIds: sections?.worldRegionIds ?? new Set(),
      hasFlag(id) {
        const position = eventFlagPosition(id);
        return !!(flags && position && (flags[position.byte] & position.mask));
      },
    });
  }
  if (!knownProfile && characters.length === 0) invalid('无法识别角色槽位概要。');
  const accountId = account - 76561197960265728n;
  return { characters, steamAccount: accountId>0n && accountId<=0xffffffffn ? Number(accountId) : undefined,
    confidence: notes.length ? 'partial' : 'verified',
    notes: notes.length ? notes : ['已只读校验 BND4 容器与角色槽位。'] };
}

