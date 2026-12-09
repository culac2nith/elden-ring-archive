import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { RegionStatic } from '../../shared/contract.ts';
import { baseAchievements } from './baseAchievements.ts';
import { loadJournal } from './journal.ts';
import type { KnowledgeBase, BossDefinition, GraceDefinition, AchievementDefinition, CatalogAchievement } from './analysisCore.ts';
export * from './analysisCore.ts';

async function readList<T>(root: string, name: string): Promise<T[] | undefined> {
  try {
    const value: unknown = JSON.parse((await readFile(join(root, name + '.json'), 'utf8')).replace(/^\uFEFF/, ''));
    if (Array.isArray(value)) return value as T[];
    if (value && typeof value === 'object' && name in value) {
      const list = (value as Record<string, unknown>)[name];
      if (Array.isArray(list)) return list as T[];
    }
    throw new Error(`${name}.json 必须提供 ${name} 数组。`);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return undefined;
    throw error;
  }
}

export async function loadKnowledgeBase(root: string): Promise<KnowledgeBase> {
  const [regions = [], bosses = [], graces = [], achievements, journal] = await Promise.all([
    readList<RegionStatic>(root, 'regions'), readList<BossDefinition>(root, 'bosses'),
    readList<GraceDefinition>(root, 'graces'), readList<AchievementDefinition | CatalogAchievement>(root, 'achievements'), loadJournal(root),
  ]);
  return {
    regions, bosses, graces, journal,
    achievements: (achievements ?? baseAchievements).map(entry => {
      if ('allSteps' in entry) return entry;
      const { steps, ...definition } = entry;
      return { ...definition, allSteps: steps, progressTotal: steps.length || 1 };
    }),
  };
}

