import { spawnSync } from 'node:child_process';
import { cp, mkdir, writeFile, readFile } from 'node:fs/promises';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadKnowledgeBase } from '../backend/src/analyzer.ts';

const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const front=resolve(root,'frontend'), out=resolve(root,'docs');
const result=spawnSync(process.execPath,[resolve(front,'node_modules/vite/bin/vite.js'),'build','--mode','pages'],{cwd:front,stdio:'inherit'});
if(result.status!==0)process.exit(result.status??1);
const {journal,...atlas}=await loadKnowledgeBase(resolve(root,'data'));
await Promise.all([mkdir(resolve(out,'data'),{recursive:true}),mkdir(resolve(out,'assets/backgrounds'),{recursive:true})]);
await Promise.all([
  cp(resolve(root,'assets/achievements'),resolve(out,'assets/achievements'),{recursive:true}),
  cp(resolve(root,'assets/maps'),resolve(out,'assets/maps'),{recursive:true}),
  cp(resolve(root,'assets/journal-map'),resolve(out,'assets/journal-map'),{recursive:true}),
  ...['bg-eternal-city.jpg','bg-snow-bridge.png','bg-snow-bridge.jpg'].map(n=>cp(resolve(root,'assets/backgrounds',n),resolve(out,'assets/backgrounds',n))),
  writeFile(resolve(out,'data/collection.json'),JSON.stringify(journal)),
  writeFile(resolve(out,'data/atlas.json'),JSON.stringify(atlas)),
  writeFile(resolve(out,'.nojekyll'),''),
  cp(resolve(root,'licenses'),resolve(out,'licenses'),{recursive:true}),
  readFile(resolve(root,'data/SOURCES.md')).then(s=>writeFile(resolve(out,'data/SOURCES.md'),s))
]);
console.log('GitHub Pages ready in docs/');
