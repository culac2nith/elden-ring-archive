import { createServer } from 'node:http';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { createReadStream } from 'node:fs';
import { open, readFile, readdir, realpath, rename, stat, writeFile } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { basename, extname, isAbsolute, join, relative, resolve, sep } from 'node:path';
import {importSaveType} from '../../shared/saveFile.ts';
import { pipeline } from 'node:stream/promises';
import { fileURLToPath } from 'node:url';
import type {
  AdvisorChatRequest,
  ApiErrorCode,
  ApiResponse,
  HealthData,
  LocalConfigData,
  LocalConfigUpdateRequest,
  SaveSourceInfo,
} from '../../shared/contract.ts';
import { analyzeSave, loadKnowledgeBase } from './analyzer.ts';
import type { KnowledgeBase } from './analyzer.ts';
import { askCodex, probeCodex } from './codexBridge.ts';
import type { CodexOptions } from './codexBridge.ts';
import { ApiProblem } from './errors.ts';
import { maxSaveBytes, parseSave } from './saveParser.ts';
import type { ParsedSave } from './saveParser.ts';
import { localSteamReader } from './steam.ts';

export interface ServerOptions {
  root?: string;
  launchRevision?: string;
  appData?: string;
  steamPath?: string;
  savePath?: string;
  configFile?: string;
  knowledgeBase?: KnowledgeBase;
  codex?: CodexOptions;
}

type StoredLocalConfig = { savePath: string | null; codexPath: string | null };

function normalizeOptionalPath(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim().replace(/^"(.*)"$/, '$1').trim();
  return trimmed.length > 0 ? trimmed : null;
}

async function readStoredConfig(filePath: string): Promise<StoredLocalConfig> {
  try {
    const raw = JSON.parse(await readFile(filePath, 'utf8')) as Record<string, unknown>;
    return {
      savePath: normalizeOptionalPath(raw.savePath),
      codexPath: normalizeOptionalPath(raw.codexPath),
    };
  } catch {
    return { savePath: null, codexPath: null };
  }
}

async function writeStoredConfig(filePath: string, config: StoredLocalConfig): Promise<void> {
  const tempPath = `${filePath}.${randomUUID()}.tmp`;
  await writeFile(tempPath, JSON.stringify(config, null, 2) + '\n', 'utf8');
  await rename(tempPath, filePath);
}

type SaveFile = { path: string; type: 'co2' | 'sl2'; mtimeMs: number; size: number };
type SaveSnapshot = { parsed: ParsedSave; source: SaveSourceInfo };
const viteOrigins = new Set(['http://127.0.0.1:5173', 'http://localhost:5173']);
const loopbackHost = /^(?:127\.0\.0\.1|localhost|\[::1\])(?::\d+)?$/i;
const uploadLimit = maxSaveBytes + 32 * 1024;
const uploadLifetime = 60 * 60 * 1000;
const statusByCode: Record<ApiErrorCode, number> = {
  SAVE_NOT_FOUND: 404, INVALID_SAVE_FORMAT: 400, SLOT_NOT_FOUND: 404,
  CODEX_UNAVAILABLE: 503, CODEX_TIMEOUT: 504, INTERNAL_ERROR: 500,
};

function fileType(name: string): SaveFile['type'] | null {
  const extension = extname(name).toLowerCase();
  return extension === '.co2' ? 'co2' : extension === '.sl2' ? 'sl2' : null;
}

async function saveFile(path: string): Promise<SaveFile | null> {
  const type = fileType(path);
  if (!type) return null;
  try {
    const info = await stat(path);
    return info.isFile() ? { path, type, mtimeMs: info.mtimeMs, size: info.size } : null;
  } catch (error) {
    if (['ENOENT', 'ENOTDIR', 'EACCES', 'EPERM'].includes((error as NodeJS.ErrnoException).code ?? '')) return null;
    throw error;
  }
}

async function findSave(appData: string | undefined, customPath?: string) {
  if (customPath) return saveFile(resolve(customPath));
  if (!appData) return null;
  const dir = join(appData, 'EldenRing');
  const accounts = await readdir(dir, { withFileTypes: true }).catch((error: NodeJS.ErrnoException) => {
    if (['ENOENT', 'ENOTDIR', 'EACCES', 'EPERM'].includes(error.code ?? '')) return [];
    throw error;
  });
  const saves = await Promise.all(accounts.filter(entry => entry.isDirectory()).flatMap(entry =>
    ['ER0000.co2', 'ER0000.sl2'].map(name => saveFile(join(dir, entry.name, name)))));
  return saves.filter(file => file !== null).sort((a, b) =>
    Number(b.type === 'co2') - Number(a.type === 'co2') || b.mtimeMs - a.mtimeMs || a.path.localeCompare(b.path))[0] ?? null;
}

function sameVersion(a: { size: number; mtimeMs: number }, b: { size: number; mtimeMs: number }) {
  return a.size === b.size && a.mtimeMs === b.mtimeMs;
}

function missingSave(): ApiProblem {
  return new ApiProblem('SAVE_NOT_FOUND', '未找到存档，请检查路径或重新上传。');
}

async function readLocal(file: SaveFile): Promise<SaveSnapshot> {
  for (let attempt = 0; attempt < 2; attempt++) {
    const handle = await open(file.path, 'r').catch((error: NodeJS.ErrnoException) => {
      if (['ENOENT', 'ENOTDIR', 'EACCES', 'EPERM'].includes(error.code ?? '')) throw missingSave();
      throw error;
    });
    let buffer: Buffer;
    let before;
    let after;
    try {
      before = await handle.stat();
      if (!before.isFile()) throw missingSave();
      if (before.size > maxSaveBytes) throw new ApiProblem('INVALID_SAVE_FORMAT', '存档超过 40 MiB 上限。');
      buffer = Buffer.allocUnsafe(before.size);
      let offset = 0;
      while (offset < buffer.length) {
        const { bytesRead } = await handle.read(buffer, offset, buffer.length - offset, offset);
        if (!bytesRead) break;
        offset += bytesRead;
      }
      if (offset < buffer.length) buffer = buffer.subarray(0, offset);
      after = await handle.stat();
    } finally {
      await handle.close();
    }
    const current = await saveFile(file.path);
    if (!current) throw missingSave();
    if (buffer.length !== before.size || !sameVersion(before, after) || !sameVersion(after, current)) continue;
    const parsed = parseSave(buffer);
    return {
      parsed, source: {
        sourceKind: 'auto_local', fileName: basename(file.path), filePath: file.path, fileType: file.type,
        isSeamlessCoop: file.type === 'co2', modifiedAt: new Date(before.mtimeMs).toISOString(), sessionId: null,
        parserConfidence: parsed.confidence, parserNotes: parsed.notes,
      },
    };
  }
  throw new ApiProblem('INVALID_SAVE_FORMAT', '存档正在变动，请稍后刷新。');
}

function send<T>(response: ServerResponse, status: number, value: ApiResponse<T>) {
  const json = JSON.stringify(value);
  response.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(json), 'Cache-Control': 'no-store' });
  response.end(json);
}

function readBody(request: IncomingMessage, limit: number, error: ApiProblem): Promise<Buffer> {
  return new Promise((resolveBody, reject) => {
    const declared = Number(request.headers['content-length']);
    if (declared > limit) {
      request.resume();
      reject(error);
      return;
    }
    const chunks: Buffer[] = [];
    let size = 0;
    const onData = (chunk: Buffer) => {
      size += chunk.length;
      if (size <= limit) chunks.push(chunk);
      else {
        chunks.length = 0;
        request.off('data', onData);
        reject(error);
      }
    };
    request.on('data', onData);
    request.once('end', () => {
      if (size <= limit) resolveBody(Buffer.concat(chunks, size));
    });
    request.once('error', reject);
    request.once('aborted', () => reject(error));
  });
}

function slotNumber(value: unknown): number | undefined {
  if (value === null || value === undefined) return undefined;
  if ((typeof value === 'string' && /^[0-9]$/.test(value)) ||
      (typeof value === 'number' && Number.isInteger(value) && value >= 0 && value <= 9)) return Number(value);
  throw new ApiProblem('SLOT_NOT_FOUND', '角色槽位应为 0–9 的整数。');
}

function invalidUpload(): ApiProblem {
  return new ApiProblem('INVALID_SAVE_FORMAT', '请选择不超过 40 MiB 的 .co2、.sl2 存档或对应的 .bak 备份。');
}

async function receiveUpload(request: IncomingMessage) {
  const contentType = request.headers['content-type'] ?? '';
  const match = /;\s*boundary\s*=\s*(?:"([^"]+)"|([^;\s]+))\s*(?:;|$)/i.exec(contentType);
  const boundary = match?.[1] ?? match?.[2];
  if (!/^multipart\/form-data\s*;/i.test(contentType) || !boundary ||
      !/^[a-zA-Z0-9'()+_,.\/:=? -]{1,70}$/.test(boundary) || boundary.endsWith(' ')) throw invalidUpload();
  const body = await readBody(request, uploadLimit, invalidUpload());
  const opening = Buffer.from('--' + boundary + '\r\n');
  const marker = Buffer.from('\r\n--' + boundary);
  if (!body.subarray(0, opening.length).equals(opening)) throw invalidUpload();

  let cursor = opening.length;
  let file: { fileName: string; type: SaveFile['type']; bytes: Buffer } | undefined;
  let selected: number | undefined;
  for (let part = 0; part < 16; part++) {
    const separator = body.indexOf('\r\n\r\n', cursor);
    if (separator < cursor || separator - cursor > 8192) throw invalidUpload();
    const headers = body.toString('utf8', cursor, separator);
    const disposition = /^content-disposition:\s*form-data([^\r\n]*)/im.exec(headers)?.[1] ?? '';
    const field = /;\s*name\s*=\s*"([^"]+)"/i.exec(disposition)?.[1];
    const fileName = /;\s*filename\s*=\s*"([^"]*)"/i.exec(disposition)?.[1];
    const start = separator + 4;
    let end = body.indexOf(marker, start);
    while (end >= 0) {
      const suffix = end + marker.length;
      const closing = body.toString('ascii', suffix, suffix + 2) === '--';
      if ((closing && (suffix + 2 === body.length || body.toString('ascii', suffix + 2, suffix + 4) === '\r\n')) ||
          body.toString('ascii', suffix, suffix + 2) === '\r\n') break;
      end = body.indexOf(marker, end + marker.length);
    }
    if (end < 0) throw invalidUpload();
    if (field === 'file') {
      const name = fileName?.split(/[/\\]/).at(-1);
      const type = name && importSaveType(name);
      if (file || !name || !type || /[\x00-\x1f\x7f]/.test(name) || end - start > maxSaveBytes) throw invalidUpload();
      file = { fileName: name, type, bytes: body.subarray(start, end) };
    }
    if (field === 'slotIndex') {
      if (selected !== undefined || end - start !== 1) throw new ApiProblem('SLOT_NOT_FOUND', '上传的角色槽位无效。');
      selected = slotNumber(body.toString('ascii', start, end));
    }
    cursor = end + marker.length;
    if (body.toString('ascii', cursor, cursor + 2) === '--') {
      if (!file) throw invalidUpload();
      return { ...file, selected };
    }
    cursor += 2;
  }
  throw invalidUpload();
}

const invalidChat = () => new ApiProblem('INTERNAL_ERROR', '对话请求格式无效。');

async function receiveChat(request: IncomingMessage): Promise<AdvisorChatRequest> {
  if (!/^application\/json(?:\s*;|$)/i.test(request.headers['content-type'] ?? '')) throw invalidChat();
  const raw = await readBody(request, 96 * 1024, invalidChat());
  let value: AdvisorChatRequest;
  try {
    value = JSON.parse(raw.toString('utf8'));
  } catch {
    throw invalidChat();
  }
  if (!value || typeof value.message !== 'string' || !value.message.trim() || value.message.length > 4000 ||
      typeof value.includeSaveContext !== 'boolean' || !Array.isArray(value.history) || value.history.length > 32 ||
      value.history.some(entry => !entry || (entry.role !== 'user' && entry.role !== 'assistant') ||
        typeof entry.content !== 'string' || entry.content.length > 4000) ||
      (value.sessionId != null && (typeof value.sessionId !== 'string' || value.sessionId.length > 80)) ||
      (value.focus != null && (!['overview', 'atlas', 'achievements', 'collection', 'stars'].includes(value.focus.activeView) ||
        [value.focus.regionId, value.focus.bossId, value.focus.achievementId].some(id =>
          id != null && (typeof id !== 'string' || id.length > 120))))) throw invalidChat();
  slotNumber(value.slotIndex);
  return value;
}

const contentTypes: Record<string, string> = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.svg': 'image/svg+xml',
  '.webp': 'image/webp', '.avif': 'image/avif', '.woff2': 'font/woff2', '.ico': 'image/x-icon',
};

function within(root: string, path: string) {
  const child = relative(root, path);
  return child !== '' && !isAbsolute(child) && child !== '..' && !child.startsWith('..' + sep);
}

async function serveFile(root: string, path: string, request: IncomingMessage, response: ServerResponse) {
  const target = resolve(root, path);
  if (!within(root, target)) return false;
  const found = await Promise.all([realpath(root), realpath(target)]).catch(() => null);
  if (!found || !within(found[0], found[1])) return false;
  const info = await stat(found[1]).catch(() => null);
  if (!info?.isFile()) return false;
  response.writeHead(200, { 'Content-Type': contentTypes[extname(target).toLowerCase()] ?? 'application/octet-stream',
    'Content-Length': info.size, 'X-Content-Type-Options': 'nosniff' });
  if (request.method === 'HEAD') response.end();
  else await pipeline(createReadStream(found[1], { flags: 'r' }), response);
  return true;
}

function repositoryRoot() {
  const path = fileURLToPath(import.meta.url);
  return resolve(path, path.endsWith('.ts') ? '../../..' : '../../../../..');
}

export function createBackend(options: ServerOptions = {}) {
  const root = options.root ?? repositoryRoot();
  const appData = options.appData ?? process.env.APPDATA;
  const readSteam = localSteamReader(appData, options.steamPath);
  const envSavePath = options.savePath ?? process.env.ELDEN_RING_SAVE_PATH;
  const configFilePath = options.configFile ?? join(root, 'local-config.json');
  let storedConfigPromise: Promise<StoredLocalConfig> | undefined;
  const getStoredConfig = () => (storedConfigPromise ??= readStoredConfig(configFilePath));
  const emptySource: SaveSourceInfo = {
    sourceKind: 'static_fallback', fileName: '', filePath: null, fileType: 'none', isSeamlessCoop: false,
    modifiedAt: null, sessionId: null, parserConfidence: 'none', parserNotes: [],
  };
  let knowledge: Promise<KnowledgeBase> | undefined;
  const knowledgeBase = () => options.knowledgeBase ?? (knowledge ??= loadKnowledgeBase(join(root, 'data')).catch(error => {
    knowledge = undefined;
    throw error;
  }));
  const uploads = new Map<string, { snapshot: SaveSnapshot; expires: number }>();
  let cached: { file: SaveFile; snapshot: SaveSnapshot } | undefined;
  const refreshes = new Map<string, Promise<SaveSnapshot>>();
  let versionCheck: { expires: number; version: Promise<string | null> } | undefined;

  async function effectiveSavePath(override?: string | null) {
    if (override) return override;
    const cfg = await getStoredConfig();
    return cfg.savePath ?? envSavePath;
  }

  async function effectiveCodexOptions(): Promise<CodexOptions> {
    const cfg = await getStoredConfig();
    if (cfg.codexPath) return { ...options.codex, executable: cfg.codexPath };
    return options.codex ?? {};
  }

  async function localSnapshot(force = false, customPath?: string | null) {
    const targetPath = await effectiveSavePath(customPath);
    const file = await findSave(appData, targetPath);
    if (!file) throw missingSave();
    const pending = refreshes.get(file.path);
    if (pending) return pending;
    if (!force && cached?.file.path === file.path && sameVersion(cached.file, file)) return cached.snapshot;

    const refresh = readLocal(file).then(snapshot => {
      const parsedMtime = Date.parse(snapshot.source.modifiedAt ?? '');
      if (Math.trunc(file.mtimeMs) === parsedMtime) cached = { file, snapshot };
      return snapshot;
    }).finally(() => { refreshes.delete(file.path); });
    refreshes.set(file.path, refresh);
    return refresh;
  }

  function uploadSnapshot(sessionId: string) {
    const entry = uploads.get(sessionId);
    if (!entry || Date.now() >= entry.expires) {
      uploads.delete(sessionId);
      throw missingSave();
    }
    return entry.snapshot;
  }

  async function handle(request: IncomingMessage, response: ServerResponse) {
    const host = request.headers.host ?? '';
    const origin = request.headers.origin;
    const ownOrigin = 'http://' + host;
    response.setHeader('Vary', 'Origin');
    if (origin && viteOrigins.has(origin)) response.setHeader('Access-Control-Allow-Origin', origin);
    if (!loopbackHost.test(host) || (origin && origin !== ownOrigin && !viteOrigins.has(origin))) {
      request.resume();
      return send(response, 403, { ok: false, error: { code: 'INTERNAL_ERROR', message: '此服务仅接受本地请求。' } });
    }
    const url = new URL(request.url ?? '/', ownOrigin);
    const { pathname } = url;
    const params = url.searchParams;
    if (pathname.startsWith('/api/') && request.method === 'OPTIONS') {
      response.writeHead(204, { 'Access-Control-Allow-Methods': 'GET, POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type' });
      response.end();
      return;
    }
    if (request.method === 'HEAD' && pathname === '/api/health') {
      if (options.launchRevision) response.setHeader('X-Archive-Revision', options.launchRevision);
      response.writeHead(200, { 'Cache-Control': 'no-store' });
      response.end();
      return;
    }
    if (request.method === 'GET' && pathname === '/api/health') {
      const [codexOpts, targetSave] = await Promise.all([effectiveCodexOptions(), effectiveSavePath()]);
      if (!versionCheck || Date.now() >= versionCheck.expires) {
        versionCheck = { expires: Date.now() + 5000, version: probeCodex(codexOpts) };
      }
      const [file, base, codexVersion] = await Promise.all([findSave(appData, targetSave), knowledgeBase(), versionCheck.version]);
      const result: HealthData = {
        status: 'ok', autoSavePath: file?.path ?? null, autoSaveFound: file !== null, autoSaveType: file?.type ?? null,
        autoSaveModifiedAt: file ? new Date(file.mtimeMs).toISOString() : null, codexAvailable: codexVersion !== null, codexVersion,
        dataSummary: { regions: base.regions.length, bosses: base.bosses.length, graces: base.graces.length, achievements: base.achievements.length },
      };
      return send(response, 200, { ok: true, data: result });
    }
    if (request.method === 'GET' && pathname === '/api/config') {
      const [cfg, codexOpts, targetSave] = await Promise.all([getStoredConfig(), effectiveCodexOptions(), effectiveSavePath()]);
      const [file, codexVersion] = await Promise.all([findSave(appData, targetSave), probeCodex(codexOpts)]);
      const data: LocalConfigData = {
        savePath: cfg.savePath,
        codexPath: cfg.codexPath,
        resolvedSavePath: file?.path ?? null,
        codexAvailable: codexVersion !== null,
        codexVersion,
      };
      return send(response, 200, { ok: true, data });
    }
    if (request.method === 'POST' && pathname === '/api/config') {
      const raw = await readBody(request, 16 * 1024, new ApiProblem('INTERNAL_ERROR', '配置请求体过大。'));
      let body: LocalConfigUpdateRequest;
      try {
        body = JSON.parse(raw.toString('utf8')) as LocalConfigUpdateRequest;
      } catch {
        throw new ApiProblem('INTERNAL_ERROR', '配置 JSON 格式无效。');
      }
      const next: StoredLocalConfig = {
        savePath: normalizeOptionalPath(body.savePath),
        codexPath: normalizeOptionalPath(body.codexPath),
      };
      if (next.savePath) {
        const checked = await saveFile(resolve(next.savePath));
        if (!checked) {
          throw new ApiProblem('SAVE_NOT_FOUND', '指定的存档文件不存在，或后缀不是 .co2 / .sl2。');
        }
      }
      await writeStoredConfig(configFilePath, next);
      storedConfigPromise = Promise.resolve(next);
      cached = undefined;
      versionCheck = undefined;
      const [codexOpts, targetSave] = await Promise.all([effectiveCodexOptions(), effectiveSavePath()]);
      const [file, codexVersion] = await Promise.all([findSave(appData, targetSave), probeCodex(codexOpts)]);
      const data: LocalConfigData = {
        savePath: next.savePath,
        codexPath: next.codexPath,
        resolvedSavePath: file?.path ?? null,
        codexAvailable: codexVersion !== null,
        codexVersion,
      };
      return send(response, 200, { ok: true, data });
    }
    if (request.method === 'GET' && pathname === '/api/journal') {
      return send(response, 200, { ok: true, data: (await knowledgeBase()).journal });
    }
    if (request.method === 'GET' && pathname === '/api/atlas/static') {
      return send(response, 200, { ok: true, data: analyzeSave(await knowledgeBase(), emptySource) });
    }
    if (request.method === 'GET' && pathname === '/api/save/auto') {
      const slot = slotNumber(params.get('slotIndex'));
      const id = params.get('sessionId');
      const [base, snapshot] = await Promise.all([knowledgeBase(),
        id !== null ? uploadSnapshot(id) : localSnapshot(params.get('force') === 'true', params.get('savePath'))]);
      const data = analyzeSave(base, snapshot.source, snapshot.parsed, slot);
      // Steam may update independently, even when the save snapshot is cached.
      if (data.currentCharacter) data.steam = await readSteam(snapshot.parsed.steamAccount, snapshot.source.filePath);
      return send(response, 200, { ok: true, data });
    }
    if (request.method === 'POST' && pathname === '/api/save/upload') {
      const { fileName, type, bytes, selected } = await receiveUpload(request);
      const parsed = parseSave(bytes);
      const sessionId = randomUUID();
      const source: SaveSourceInfo = {
        sourceKind: 'uploaded', fileName, filePath: null, fileType: type, isSeamlessCoop: type === 'co2', modifiedAt: null,
        sessionId, parserConfidence: parsed.confidence, parserNotes: parsed.notes,
      };
      const result = analyzeSave(await knowledgeBase(), source, parsed, slotNumber(params.get('slotIndex')) ?? selected);
      if (result.currentCharacter) result.steam = await readSteam(parsed.steamAccount, null);
      for (const [id, entry] of uploads) if (Date.now() >= entry.expires) uploads.delete(id);
      if (uploads.size >= 4) uploads.delete(uploads.keys().next().value!);
      uploads.set(sessionId, { snapshot: { source, parsed }, expires: Date.now() + uploadLifetime });
      return send(response, 200, { ok: true, data: result });
    }
    if (request.method === 'POST' && pathname === '/api/advisor/chat') {
      const abort = new AbortController();
      response.once('close', () => { if (!response.writableFinished) abort.abort(); });
      const chat = await receiveChat(request);
      let snapshot: SaveSnapshot | undefined;
      if (chat.includeSaveContext) {
        if (chat.sessionId) snapshot = uploadSnapshot(chat.sessionId);
        else snapshot = await localSnapshot().catch(error => {
          if (!(error instanceof ApiProblem) || error.code !== 'SAVE_NOT_FOUND') throw error;
          return undefined;
        });
      }
      const analysis = analyzeSave(await knowledgeBase(), snapshot?.source ?? emptySource, snapshot?.parsed,
        snapshot ? slotNumber(chat.slotIndex) : undefined);
      return send(response, 200, { ok: true, data: await askCodex(chat, analysis, await effectiveCodexOptions(), abort.signal) });
    }
    if (!pathname.startsWith('/api/') && (request.method === 'GET' || request.method === 'HEAD')) {
      const path = decodeURIComponent(pathname);
      if (path.startsWith('/assets/')) {
        if (await serveFile(join(root, 'assets'), path.slice(8), request, response)) return;
        if (await serveFile(join(root, 'frontend', 'dist', 'assets'), path.slice(8), request, response)) return;
      } else {
        const dist = join(root, 'frontend', 'dist');
        if (await serveFile(dist, path.slice(1), request, response)) return;
        if (!extname(path) && await serveFile(dist, 'index.html', request, response)) return;
      }
    }
    request.resume();
    return send(response, 404, { ok: false, error: { code: 'INTERNAL_ERROR', message: '未找到请求的资源。' } });
  }

  return createServer({ requestTimeout: 90000 }, (request, response) => {
    void handle(request, response).catch(error => {
      request.resume();
      if (response.destroyed || response.writableEnded) return;
      if (response.headersSent) return response.destroy();
      const problem = error instanceof ApiProblem ? error : new ApiProblem('INTERNAL_ERROR', '本地分析服务无法处理此请求。');
      send(response, statusByCode[problem.code],
        { ok: false, error: { code: problem.code, message: problem.message } });
    });
  });
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const port = Number(process.env.PORT ?? 8787);
  createBackend().listen(port, '127.0.0.1', () => console.log(`交界地典籍 · http://127.0.0.1:${port}`));
}

