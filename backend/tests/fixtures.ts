import { createHash } from 'node:crypto';
import { eventFlagPosition } from '../src/eventFlagIndex.ts';
export interface SynthSlotSpec {
  slotIndex: number;
  name: string;
  stats: [number, number, number, number, number, number, number, number];
  playtimeSeconds: number;
  weapons?: number[];
  goods?: number[];
  accessories?: number[];
  bag?: number[];
  chest?: number[];
  bagQuantities?: number[];
  chestQuantities?: number[];
  flags?: number[];
  mounted?: number;
  ng?: number;
}

export function buildSyntheticSave(slots: SynthSlotSpec[]): Buffer {
  const entryCount = 12;
  const headerSize = 0x40;
  const entryHeaderSize = 0x20;
  const namesStart = headerSize + entryCount * entryHeaderSize;
  const names: Buffer[] = [];
  for (let i = 0; i < entryCount; i++) {
    names.push(Buffer.from(`USER_DATA${String(i).padStart(3, '0')}\0`, 'utf16le'));
  }
  const namesTotal = names.reduce((acc, b) => acc + b.length, 0);
  const dataStart = Math.ceil((namesStart + namesTotal) / 0x100) * 0x100;

  const entrySizes = [
    ...Array(10).fill(0x280010),
    0x60010,
    0x240020,
  ];
  const totalSize = dataStart + entrySizes.reduce((a, b) => a + b, 0);
  const out = Buffer.alloc(totalSize);

  out.write('BND4', 0, 'ascii');
  out.writeUInt32LE(entryCount, 0x0c);
  out.writeBigUInt64LE(BigInt(headerSize), 0x10);
  out.write('07D7R6', 0x18, 'ascii');
  out.writeBigUInt64LE(BigInt(entryHeaderSize), 0x20);

  let nameCursor = namesStart;
  let dataCursor = dataStart;
  const offsets: number[] = [];
  for (let i = 0; i < entryCount; i++) {
    const hOff = headerSize + i * entryHeaderSize;
    out.writeUInt32LE(0x40, hOff);
    out.writeInt32LE(-1, hOff + 4);
    out.writeBigUInt64LE(BigInt(entrySizes[i]), hOff + 8);
    out.writeUInt32LE(dataCursor, hOff + 0x10);
    out.writeUInt32LE(nameCursor, hOff + 0x14);
    names[i].copy(out, nameCursor);
    nameCursor += names[i].length;
    offsets.push(dataCursor);
    dataCursor += entrySizes[i];
  }

  const ud10Payload = Buffer.alloc(0x60000);
  ud10Payload.writeUInt32LE(262, 0);
  ud10Payload.writeBigUInt64LE(76561198000001000n, 4);

  for (let s = 0; s < 10; s++) {
    const slotPayload = Buffer.alloc(0x280000);
    const spec = slots.find((item) => item.slotIndex === s);
    if (spec) {
      const level = spec.stats.reduce((a, b) => a + b, 0) - 79;
      ud10Payload[0x1954 + s] = 1;
      const profOff = 0x195e + s * 0x24c;
      Buffer.from(spec.name, 'utf16le').copy(ud10Payload, profOff);
      ud10Payload.writeUInt32LE(level, profOff + 0x22);
      ud10Payload.writeUInt32LE(spec.playtimeSeconds, profOff + 0x26);

      slotPayload.writeUInt32LE(262, 0);
      const items: Array<{ handle: number; id: number; mounted?: number }> = [];
      const register = (id:number, mount = false):number => {
        const type=id>>>28, raw=id & 0x0fffffff;
        if(type===4)return 0xb0000000+raw;
        if(type===2)return 0xa0000000+raw;
        const handle=({0:0x80000000,1:0x90000000,8:0xc0000000}[type]??0)+items.length+1;
        items.push({handle,id});
        if(type===0&&mount&&spec.mounted){const it=items[items.length-1];it.mounted=register(spec.mounted);}
        return handle;
      };
      const bag=[...(spec.bag??[]),...(spec.weapons??[]),...(spec.goods??[]).map(i=>0x40000000+i),...(spec.accessories??[]).map(i=>0x20000000+i)].map((id,i)=>register(id,i===0));
      const chest=(spec.chest??[]).map(id=>register(id));
      let cursor = 0x20;
      for (let i = 0; i < 5120; i++) {
        if (i < items.length) {
          const it = items[i];
          slotPayload.writeUInt32LE(it.handle >>> 0, cursor);
          slotPayload.writeUInt32LE(it.id >>> 0, cursor + 4);
          cursor += 8;
          const cat = it.id >>> 28;
          if (it.id !== 0 && cat === 0) { if(it.mounted) slotPayload.writeUInt32LE(it.mounted,cursor+8); cursor += 13; }
          if (cat === 1) cursor += 8;
        } else {
          cursor += 8;
        }
      }

      const playerOff = cursor;
      for (let i = 0; i < 8; i++) slotPayload.writeUInt32LE(spec.stats[i], playerOff + 0x34 + i * 4);
      slotPayload.writeUInt32LE(level, playerOff + 0x60);
      Buffer.from(spec.name, 'utf16le').copy(slotPayload, playerOff + 0x94);
      let inv=playerOff+0x1b0+0xd0+0x58+0x1c+0x58+0x58;
      function inventory(handles:number[],capacity:number,quantities:number[]=[]){
        slotPayload.writeUInt32LE(handles.length,inv);
        for(const [idx,h] of handles.entries()){slotPayload.writeUInt32LE(h,inv+4+12*idx);slotPayload.writeUInt32LE(quantities[idx]??1,inv+8+12*idx);}
        inv+=4+capacity*12;
      }
      inventory(bag,0xa80,spec.bagQuantities);inventory([],0x180);inv+=8+0x74+0x8c+0x18+4+0x9c+0x0c+0x12f;
      inventory(chest,0x780,spec.chestQuantities);inventory([],0x80);inv+=8+0x100+4;
      const blood=inv+0x28+1;
      slotPayload[inv+0x28]=1;
      slotPayload.writeFloatLE(1,blood+0x1b); // unrelated bytes at the old decoder's offset
      const gameData= blood+0x44;
      slotPayload.writeUInt32LE(spec.ng??0,gameData);
      const eventStart=gameData+8+8+0x34+8+7000*16+8+29;
      for(const f of spec.flags??[]){const at=eventFlagPosition(f);if(!at)throw Error('Unmapped test flag '+f);slotPayload[eventStart+at.byte]|=at.mask;}

    }

    const md5 = createHash('md5').update(slotPayload).digest();
    md5.copy(out, offsets[s]);
    slotPayload.copy(out, offsets[s] + 16);
  }

  const ud10Md5 = createHash('md5').update(ud10Payload).digest();
  ud10Md5.copy(out, offsets[10]);
  ud10Payload.copy(out, offsets[10] + 16);

  return out;
}

