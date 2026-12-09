import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { JournalCatalog } from '../../shared/journal.ts';
export { journalProgress } from './journalProgress.ts';

export async function loadJournal(root: string): Promise<JournalCatalog> {
  try { return JSON.parse(await readFile(join(root, 'collection.json'), 'utf8')) as JournalCatalog; }
  catch (err) { if ((err as NodeJS.ErrnoException).code === 'ENOENT') return {version: 1, regions: [], entries: []}; throw err; }
}
