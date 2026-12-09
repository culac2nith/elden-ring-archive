import assert from 'node:assert/strict';
import { buildSyntheticSave } from './fixtures.ts';
import { mkdtemp, mkdir, readdir, rm, utimes, writeFile } from 'node:fs/promises';
import { IncomingMessage, ServerResponse } from 'node:http';
import type { Server } from 'node:http';
import { Socket } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { performance } from 'node:perf_hooks';
import test from 'node:test';
import { analyzeSave, loadKnowledgeBase } from '../src/analyzer.ts';
import { eventFlagPosition } from '../src/eventFlagIndex.ts';
import { ApiProblem } from '../src/errors.ts';
import { parseSave } from '../src/saveParser.ts';
import { createBackend } from '../src/server.ts';

const REPO_ROOT = join(import.meta.dirname, '..', '..');

async function createTempDir(prefix: string): Promise<string> {
  try {
    return await mkdtemp(join(tmpdir(), prefix));
  } catch {
    return await mkdtemp(join(REPO_ROOT, '.workflow', prefix));
  }
}

async function invokeServer(
  server: Server,
  method: string,
  url: string,
  headers: Record<string, string> = {},
  body?: Buffer,
): Promise<{ status: number; json: unknown }> {
  const socket = new Socket();
  const req = new IncomingMessage(socket);
  req.method = method;
  req.url = url;
  req.headers = { host: '127.0.0.1:8787', ...headers };

  const chunks: Buffer[] = [];
  const res = new ServerResponse(req);
  const origWrite = res.write.bind(res);
  const origEnd = res.end.bind(res);

  return await new Promise((resolve, reject) => {
    res.write = ((chunk: Buffer | string, ...rest: unknown[]) => {
      chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
      return (origWrite as (...a: unknown[]) => boolean)(chunk, ...rest);
    }) as typeof res.write;

    res.end = ((chunk?: Buffer | string, ...rest: unknown[]) => {
      if (chunk) chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
      const ret = (origEnd as (...a: unknown[]) => ServerResponse)(chunk, ...rest);
      const raw = Buffer.concat(chunks).toString('utf8');
      const bodyStart = raw.indexOf('\r\n\r\n');
      const payload = bodyStart >= 0 ? raw.slice(bodyStart + 4) : raw;
      try {
        resolve({ status: res.statusCode, json: payload ? JSON.parse(payload) : null });
      } catch (err) {
        reject(new Error(`Invalid JSON (${res.statusCode}): ${payload}\n${String(err)}`));
      }
      return ret;
    }) as typeof res.end;

    server.emit('request', req, res);
    queueMicrotask(() => {
      if (body) req.push(body);
      req.push(null);
    });
  });
}

function makeFakeParsed(flagSet: Set<number>, opts?: { weapons?: Map<number, number>; items?: Set<number>; hasMaxWeapon?: boolean }) {
  return {
    confidence: 'verified' as const,
    notes: ['synthetic test'],
    characters: [
      {
        summary: {
          slotIndex: 0,
          name: 'Tester',
          level: 80,
          playtimeSeconds: 36000,
          ngPlus: 0,
          active: true,
          stats: {
            vigor: 40,
            mind: 20,
            endurance: 25,
            strength: 30,
            dexterity: 20,
            intelligence: 10,
            faith: 10,
            arcane: 4,
          },
        },
        hasFlag: (id: number) => flagSet.has(id),
        items: opts?.items ?? new Set<number>(),
        weapons: opts?.weapons ?? new Map<number, number>(),
        highestWeaponLevel: opts?.hasMaxWeapon ? 10 : 0,
        hasMaxWeapon: opts?.hasMaxWeapon ?? false,
        worldRegionIds: new Set<number>(),
      },
    ],
  };
}

const dummySource = {
  sourceKind: 'auto_local' as const,
  fileName: 'ER0000.co2',
  filePath: 'C:/fake/ER0000.co2',
  fileType: 'co2' as const,
  isSeamlessCoop: true,
  modifiedAt: new Date().toISOString(),
  sessionId: null,
  parserConfidence: 'verified' as const,
  parserNotes: [],
};

test('knowledge base has 166 unique boss flags, 213 unique grace flags, 42 achievements, and sub-100ms analysis', async () => {
  const kb = await loadKnowledgeBase(join(REPO_ROOT, 'data'));
  assert.equal(kb.regions.length, 10);
  assert.equal(kb.bosses.length, 166);
  assert.equal(kb.graces.length, 213);
  assert.equal(kb.achievements.length, 42);

  assert.equal(new Set(kb.bosses.map((b) => b.eventFlagId)).size, 166, 'Every boss must have a unique eventFlagId');
  assert.equal(new Set(kb.graces.map((g) => g.eventFlagId)).size, 213, 'Every grace must have a unique eventFlagId');

  const t0 = performance.now();
  const staticAnalysis = analyzeSave(kb, {
    sourceKind: 'static_fallback',
    fileName: '',
    filePath: null,
    fileType: 'none',
    isSeamlessCoop: false,
    modifiedAt: null,
    sessionId: null,
    parserConfidence: 'none',
    parserNotes: [],
  });
  const elapsed = performance.now() - t0;
  assert.ok(elapsed < 100, `Static full-scale analysis took ${elapsed.toFixed(1)}ms, expected < 100ms`);

  for (const reg of staticAnalysis.regions) {
    assert.equal(reg.explored, false);
    for (const b of reg.bosses) {
      assert.equal(b.activeRoute.originGraceId, b.defaultGraceId);
      assert.equal(b.activeRoute.originUnlocked, false);
    }
  }
});

test('single-flag isolation: independent dungeons, Ancestor Spirit #5 vs Dragonkin #3, Mohg vs Frenzied Flame, and underground sub-zones', async () => {
  const kb = await loadKnowledgeBase(join(REPO_ROOT, 'data'));

  // 1. Gaol Cave flag 31210800 only defeats Caelid #5, never Mt. Gelmir #6
  const gaolRun = analyzeSave(kb, dummySource, makeFakeParsed(new Set([31210800])), 0);
  const defeatedGaol = gaolRun.regions.flatMap((r) => r.bosses).filter((b) => b.defeated);
  assert.deepEqual(defeatedGaol.map((b) => b.id), ['caelid_05_frenzied_duelist']);

  // 2. Gaol Cave grace 73121 only unlocks Caelid Gaol Cave, never Seethewater Cave
  const graceRun = analyzeSave(kb, dummySource, makeFakeParsed(new Set([73121])), 0);
  const unlockedGaol = graceRun.regions.flatMap((r) => r.graces).filter((g) => g.unlocked);
  assert.deepEqual(unlockedGaol.map((g) => g.id), ['grace_caelid_gaol_cave']);

  // 3. Siofra Dragonkin #3 (12080850) must NOT unlock Ancestor Spirit achievement; #5 (12080800) DOES
  const dkRun = analyzeSave(kb, dummySource, makeFakeParsed(new Set([12080850])), 0);
  const ancAfterDk = dkRun.achievements.find((a) => a.id === 'ancestor_spirit');
  assert.equal(ancAfterDk?.unlocked, false);
  assert.equal(ancAfterDk?.primaryBossId, 'boss_ug_05_ancestor_spirit');

  const ancRun = analyzeSave(kb, dummySource, makeFakeParsed(new Set([12080800])), 0);
  assert.equal(ancRun.achievements.find((a) => a.id === 'ancestor_spirit')?.unlocked, true);

  // 4. Defeating Mohg the Omen (35000800) must NOT mark Frenzied Flame step complete
  const mohgRun = analyzeSave(kb, dummySource, makeFakeParsed(new Set([35000800])), 0);
  const ffAch = mohgRun.achievements.find((a) => a.id === 'lord_of_frenzied_flame');
  assert.equal(ffAch?.unlocked, false);
  assert.ok(ffAch?.missingSteps.some((s) => s.id === 'frenzied_flame_three_fingers'));

  // 5. Unlocking only Deeproot Depths grace must NOT route Siofra Mimic Tear across blank map void
  const deeprootGrace = kb.graces.find((g) => g.regionId === 'underground' && /深根|树根/.test(g.name));
  assert.ok(deeprootGrace);
  const ugRun = analyzeSave(kb, dummySource, makeFakeParsed(new Set([deeprootGrace.eventFlagId])), 0);
  const ug = ugRun.regions.find((r) => r.id === 'underground');
  const mimic = ug?.bosses.find((b) => b.displayNumber === 1);
  assert.ok(mimic);
  assert.equal(mimic.activeRoute.originGraceId, mimic.defaultGraceId);
  assert.equal(mimic.activeRoute.originUnlocked, false);
});

test('synthetic save with empty slots and slot-7-only parses cleanly without crashing', () => {
  const emptyBuf = buildSyntheticSave([]);
  const parsedEmpty = parseSave(emptyBuf);
  assert.equal(parsedEmpty.characters.length, 0);

  const slot7Buf = buildSyntheticSave([
    {
      slotIndex: 7,
      name: 'MaleniaFan',
      stats: [40, 20, 25, 22, 48, 10, 14, 10],
      playtimeSeconds: 54000,
    },
  ]);
  const parsedSlot7 = parseSave(slot7Buf);
  assert.equal(parsedSlot7.characters.length, 1);
  assert.equal(parsedSlot7.characters[0].summary.slotIndex, 7);
  assert.equal(parsedSlot7.characters[0].summary.name, 'MaleniaFan');
  assert.equal(parsedSlot7.characters[0].summary.level, 110);
});

test('corrupted or non-BND4 save throws INVALID_SAVE_FORMAT', () => {
  assert.throws(
    () => parseSave(Buffer.from('NOT_A_VALID_SAVE_FILE')),
    (err: unknown) => err instanceof ApiProblem && err.code === 'INVALID_SAVE_FORMAT',
  );
  assert.throws(
    () => parseSave(Buffer.alloc(128, 0xff)),
    (err: unknown) => err instanceof ApiProblem && err.code === 'INVALID_SAVE_FORMAT',
  );
});

test('eventFlagPosition maps known Elden Ring Boss, Grace & Frenzied Flame flags deterministically', () => {
  for (const id of [320, 76100, 10000800, 1052380800, 12080800]) {
    const pos = eventFlagPosition(id);
    assert.ok(pos !== null && pos.byte >= 0 && pos.mask > 0, `flag ${id} must resolve`);
  }
});

test('HTTP API: auto-discovery prioritizes .co2 over newer .sl2, handles upload/slots, and tests Codex success + timeout cleanup + unchecked context', async () => {
  const tempDir = await createTempDir('er-archive-test-');
  const appDataDir = join(tempDir, 'appdata');
  await mkdir(appDataDir, { recursive: true });

  // Mock Codex CLI script executed via real node.exe child process
  const mockSuccessScript = join(tempDir, 'mock-codex-ok.mjs');
  await writeFile(
    mockSuccessScript,
    `
let input = '';
process.stdin.setEncoding('utf8');
process.stdin.on('data', c => { input += c; });
process.stdin.on('end', () => {
  const payload = JSON.parse(input.split('\\n').slice(1).join('\\n'));
  const hasFocus = Boolean(payload.focus && (payload.focus.boss || payload.focus.region));
  const hasSave = Boolean(payload.save);
  console.log(JSON.stringify({ type: 'turn.started', model: 'mock-codex-1' }));
  console.log(JSON.stringify({
    type: 'item.completed',
    item: { type: 'agent_message', text: 'MOCK_REPLY:save=' + hasSave + ':focus=' + hasFocus }
  }));
});
`,
  );

  const mockHangScript = join(tempDir, 'mock-codex-hang.mjs');
  await writeFile(mockHangScript, `setInterval(() => {}, 10000);`);

  try {
    // A. Missing save & Codex unavailable
    const configPath = join(tempDir, 'local-config.json');
    const missingServer = createBackend({
      root: REPO_ROOT,
      appData: appDataDir,
      configFile: configPath,
      codex: {
        executable: join(tempDir, 'nonexistent-codex.exe'),
        configPath: join(tempDir, 'no-config.toml'),
        timeoutMs: 1200,
      },
    });

    const healthRes = await invokeServer(missingServer, 'GET', '/api/health');
    assert.equal(healthRes.status, 200);
    assert.equal((healthRes.json as { data: { autoSaveFound: boolean } }).data.autoSaveFound, false);

    const autoMissing = await invokeServer(missingServer, 'GET', '/api/save/auto');
    assert.equal(autoMissing.status, 404);
    assert.equal((autoMissing.json as { error: { code: string } }).error.code, 'SAVE_NOT_FOUND');

    const unavailBody = Buffer.from(JSON.stringify({ message: 'test', history: [], includeSaveContext: false }));
    const unavailRes = await invokeServer(
      missingServer,
      'POST',
      '/api/advisor/chat',
      { 'content-type': 'application/json', 'content-length': String(unavailBody.length) },
      unavailBody,
    );
    assert.equal(unavailRes.status, 503);
    assert.equal((unavailRes.json as { error: { code: string } }).error.code, 'CODEX_UNAVAILABLE');

    // B. Auto-discovery priority: .co2 MUST win even if .sl2 has a newer mtime!
    const acc1 = join(appDataDir, 'EldenRing', '76561199000000001');
    const acc2 = join(appDataDir, 'EldenRing', '76561199000000002');
    await mkdir(acc1, { recursive: true });
    await mkdir(acc2, { recursive: true });

    const co2Buf = buildSyntheticSave([
      { slotIndex: 0, name: 'CoopHero', stats: [40, 20, 25, 35, 18, 10, 10, 10], playtimeSeconds: 90000 },
    ]);
    const sl2Buf = buildSyntheticSave([
      { slotIndex: 0, name: 'VanillaNewer', stats: [20, 10, 15, 20, 15, 10, 10, 10], playtimeSeconds: 3600 },
    ]);
    const co2Path = join(acc1, 'ER0000.co2');
    const sl2Path = join(acc2, 'ER0000.sl2');
    await writeFile(co2Path, co2Buf);
    await writeFile(sl2Path, sl2Buf);
    const older = new Date(Date.now() - 60000);
    const newer = new Date(Date.now() - 1000);
    await utimes(co2Path, older, older);
    await utimes(sl2Path, newer, newer);

    const priorityServer = createBackend({
      root: REPO_ROOT,
      appData: appDataDir,
      configFile: join(tempDir, 'priority-config.json'),
      codex: {
        executable: process.execPath,
        argsPrefix: [mockSuccessScript],
        timeoutMs: 8000,
      },
    });

    const autoFound = await invokeServer(priorityServer, 'GET', '/api/save/auto?force=true');
    assert.equal(autoFound.status, 200);
    const foundData = (autoFound.json as { data: { source: { fileType: string }; currentCharacter: { name: string } } }).data;
    assert.equal(foundData.source.fileType, 'co2');
    assert.equal(foundData.currentCharacter.name, 'CoopHero');

    const boundary='journal-backup-test';
    const backup=Buffer.concat([Buffer.from('--'+boundary+'\r\nContent-Disposition: form-data; name="file"; filename="ER0000.co2.bak"\r\nContent-Type: application/octet-stream\r\n\r\n'),co2Buf,Buffer.from('\r\n--'+boundary+'--\r\n')]);
    const backupUpload=await invokeServer(priorityServer,'POST','/api/save/upload',{'content-type':'multipart/form-data; boundary='+boundary,'content-length':String(backup.length)},backup);
    assert.equal(backupUpload.status,200);
    const backupData=(backupUpload.json as {data:{source:{fileType:string;fileName:string};currentCharacter:{name:string}}}).data;
    assert.equal(backupData.source.fileType,'co2');assert.equal(backupData.source.fileName,'ER0000.co2.bak');assert.equal(backupData.currentCharacter.name,'CoopHero');

    // C. Controlled mock Codex CLI success + includeSaveContext toggle strictly controls BOTH save & focus
    const withCtxBody = Buffer.from(
      JSON.stringify({
        message: '打拉塔恩怎么配装？',
        history: [],
        includeSaveContext: true,
        focus: { activeView: 'atlas', regionId: 'caelid', bossId: 'caelid_26_radahn' },
      }),
    );
    const withCtxRes = await invokeServer(
      priorityServer,
      'POST',
      '/api/advisor/chat',
      { 'content-type': 'application/json', 'content-length': String(withCtxBody.length) },
      withCtxBody,
    );
    assert.equal(withCtxRes.status, 200);
    const withCtxData = (withCtxRes.json as { data: { reply: string; model: string; contextInjected: boolean } }).data;
    assert.equal(withCtxData.reply, 'MOCK_REPLY:save=true:focus=true');
    assert.equal(withCtxData.model, 'mock-codex-1');
    assert.equal(withCtxData.contextInjected, true);

    const noCtxBody = Buffer.from(
      JSON.stringify({
        message: '普通问题',
        history: [],
        includeSaveContext: false,
        focus: { activeView: 'atlas', regionId: 'caelid', bossId: 'caelid_26_radahn' },
      }),
    );
    const noCtxRes = await invokeServer(
      priorityServer,
      'POST',
      '/api/advisor/chat',
      { 'content-type': 'application/json', 'content-length': String(noCtxBody.length) },
      noCtxBody,
    );
    assert.equal(noCtxRes.status, 200);
    const noCtxData = (noCtxRes.json as { data: { reply: string; contextInjected: boolean } }).data;
    assert.equal(noCtxData.reply, 'MOCK_REPLY:save=false:focus=false');
    assert.equal(noCtxData.contextInjected, false);

    // D. Controlled mock Codex CLI timeout -> 504 CODEX_TIMEOUT + temp workdir cleanup
    const beforeTmp = new Set((await readdir(tmpdir()).catch(() => [])).filter((n) => n.startsWith('lands-codex-')));
    const timeoutServer = createBackend({
      root: REPO_ROOT,
      appData: appDataDir,
      configFile: join(tempDir, 'timeout-config.json'),
      codex: {
        executable: process.execPath,
        argsPrefix: [mockHangScript],
        timeoutMs: 300,
      },
    });
    const toBody = Buffer.from(JSON.stringify({ message: 'hang', history: [], includeSaveContext: false }));
    const toRes = await invokeServer(
      timeoutServer,
      'POST',
      '/api/advisor/chat',
      { 'content-type': 'application/json', 'content-length': String(toBody.length) },
      toBody,
    );
    assert.equal(toRes.status, 504);
    assert.equal((toRes.json as { error: { code: string } }).error.code, 'CODEX_TIMEOUT');
    const afterTmp = (await readdir(tmpdir()).catch(() => [])).filter((n) => n.startsWith('lands-codex-'));
    const leaked = afterTmp.filter((n) => !beforeTmp.has(n));
    assert.equal(leaked.length, 0, `Temp Codex workdir leaked: ${leaked.join(', ')}`);

    // E. Local path configuration API (/api/config): custom savePath & codexPath persistence + reset
    const cfgGet0 = await invokeServer(priorityServer, 'GET', '/api/config');
    assert.equal(cfgGet0.status, 200);
    assert.equal((cfgGet0.json as { data: { savePath: string | null } }).data.savePath, null);

    const cfgBadBody = Buffer.from(JSON.stringify({ savePath: join(tempDir, 'missing.co2'), codexPath: null }));
    const cfgBadRes = await invokeServer(
      priorityServer,
      'POST',
      '/api/config',
      { 'content-type': 'application/json', 'content-length': String(cfgBadBody.length) },
      cfgBadBody,
    );
    assert.equal(cfgBadRes.status, 404);
    assert.equal((cfgBadRes.json as { error: { code: string } }).error.code, 'SAVE_NOT_FOUND');

    const cfgSetBody = Buffer.from(JSON.stringify({ savePath: sl2Path, codexPath: process.execPath }));
    const cfgSetRes = await invokeServer(
      priorityServer,
      'POST',
      '/api/config',
      { 'content-type': 'application/json', 'content-length': String(cfgSetBody.length) },
      cfgSetBody,
    );
    assert.equal(cfgSetRes.status, 200);
    assert.equal((cfgSetRes.json as { data: { savePath: string } }).data.savePath, sl2Path);

    const switchedSave = await invokeServer(priorityServer, 'GET', '/api/save/auto?force=true');
    assert.equal(switchedSave.status, 200);
    assert.equal(
      (switchedSave.json as { data: { currentCharacter: { name: string } } }).data.currentCharacter.name,
      'VanillaNewer',
    );

    const cfgResetBody = Buffer.from(JSON.stringify({ savePath: null, codexPath: null }));
    const cfgResetRes = await invokeServer(
      priorityServer,
      'POST',
      '/api/config',
      { 'content-type': 'application/json', 'content-length': String(cfgResetBody.length) },
      cfgResetBody,
    );
    assert.equal(cfgResetRes.status, 200);
    const backToCoop = await invokeServer(priorityServer, 'GET', '/api/save/auto?force=true');
    assert.equal(
      (backToCoop.json as { data: { currentCharacter: { name: string } } }).data.currentCharacter.name,
      'CoopHero',
    );
  } finally {
    await rm(tempDir, { recursive: true, force: true });
  }
});
