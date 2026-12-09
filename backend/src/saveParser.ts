import { createHash } from 'node:crypto';
import { decodeSave } from './saveCodec.ts';
import type { ParsedSave, SaveHashes } from './saveCodec.ts';
export { maxSaveBytes } from './saveCodec.ts';
export type { ParsedCharacter, ParsedSave } from './saveCodec.ts';

const hashes: SaveHashes = {
  md5(data) { return createHash('md5').update(data).digest(); },
  sha256(head, tail) { const hash = createHash('sha256').update(head); if (tail) hash.update(tail); return hash.digest(); },
};

export function parseSave(file: Buffer): ParsedSave { return decodeSave(file, hashes); }
