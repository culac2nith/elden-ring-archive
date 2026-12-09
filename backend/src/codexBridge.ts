import { spawn } from 'node:child_process';
import type { ChildProcess } from 'node:child_process';
import { constants } from 'node:fs';
import { access, chmod, mkdtemp, readFile, rm, stat } from 'node:fs/promises';
import { homedir, tmpdir } from 'node:os';
import { delimiter, dirname, extname, isAbsolute, join, resolve } from 'node:path';
import type { AdvisorChatRequest, AdvisorChatResponse, SaveAnalysisPayload } from '../../shared/contract.ts';
import { ApiProblem } from './errors.ts';

export interface CodexOptions {
  executable?: string;
  argsPrefix?: string[];
  configPath?: string;
  timeoutMs?: number;
}

function pathInConfig(config: string): string | undefined {
  for (const line of config.split(/\r?\n/)) {
    const match = /^\s*(?:"CODEX_CLI_PATH"|'CODEX_CLI_PATH'|CODEX_CLI_PATH)\s*=\s*("(?:[^"\\]|\\.)*"|'[^']*')\s*(?:#.*)?$/.exec(line);
    if (!match) continue;
    if (match[1].startsWith("'")) return match[1].slice(1, -1);
    try {
      return JSON.parse(match[1].replace(/\\U([\da-fA-F]{8})/g, (_, hex: string) =>
        JSON.stringify(String.fromCodePoint(Number.parseInt(hex, 16))).slice(1, -1))) as string;
    } catch {
      continue;
    }
  }
}

async function findExecutable(value: string, base: string): Promise<string | undefined> {
  const windows = process.platform === 'win32';
  const expanded = /^~[/\\]/.test(value) ? join(homedir(), value.slice(2)) : value;
  const paths = isAbsolute(expanded) || /[/\\]/.test(expanded)
    ? [resolve(base, expanded)]
    : (process.env.PATH ?? '').split(delimiter).filter(Boolean).map(dir => resolve(dir, expanded));
  for (const candidate of paths) {
    const executable = windows && !extname(candidate) ? candidate + '.exe' : candidate;
    if (windows && extname(executable).toLowerCase() !== '.exe') continue;
    try {
      if (!(await stat(executable)).isFile()) continue;
      await access(executable, constants.X_OK);
      return executable;
    } catch {
      continue;
    }
  }
}

async function codexExecutable(options: CodexOptions): Promise<string | undefined> {
  const configPath = options.configPath ?? join(homedir(), '.codex', 'config.toml');
  if (options.executable) return findExecutable(options.executable, process.cwd());
  const config = await readFile(configPath, 'utf8').catch(() => '');
  const configured = pathInConfig(config);
  if (configured) {
    const found = await findExecutable(configured, dirname(configPath));
    if (found) return found;
  }
  if (process.env.CODEX_CLI_PATH) {
    const found = await findExecutable(process.env.CODEX_CLI_PATH, process.cwd());
    if (found) return found;
  }
  return findExecutable('codex', process.cwd());
}

function systemTool(name: string, args: string[]): Promise<string> {
  return new Promise((resolveOutput, reject) => {
    const executable = join(process.env.SystemRoot || 'C:\\Windows', 'System32', name);
    const child = spawn(executable, args, { shell: false, windowsHide: true, stdio: ['ignore', 'pipe', 'ignore'] });
    let output = '';
    child.stdout.setEncoding('utf8').on('data', (chunk: string) => { output += chunk; });
    const timer = setTimeout(() => child.kill('SIGKILL'), 3000);
    child.once('error', reject);
    child.once('close', code => {
      clearTimeout(timer);
      if (code === 0) resolveOutput(output);
      else reject(new Error(`${name} exited with code ${code}`));
    });
  });
}

async function stopProcessTree(child: ChildProcess) {
  if (!child.pid) return;
  if (process.platform === 'win32') {
    await systemTool('taskkill.exe', ['/PID', String(child.pid), '/T', '/F']).catch(() => child.kill('SIGKILL'));
  } else {
    try {
      process.kill(-child.pid, 'SIGKILL');
    } catch {
      child.kill('SIGKILL');
    }
  }
}

function unavailable(): ApiProblem {
  return new ApiProblem('CODEX_UNAVAILABLE', '本机 Codex CLI 不可用。请确认可执行文件、登录状态及只读沙箱配置。');
}

function invoke(executable: string, args: string[], cwd: string, timeoutMs: number, input?: string, signal?: AbortSignal) {
  return new Promise<string>((resolveOutput, reject) => {
    if (signal?.aborted) return reject(new ApiProblem('CODEX_TIMEOUT', 'Codex 请求已取消。'));
    const child = spawn(executable, args, {
      shell: false, cwd, windowsHide: true, detached: process.platform !== 'win32',
      stdio: ['pipe', 'pipe', 'pipe'],
    });
    let output = '';
    let failure: ApiProblem | undefined;
    let stopping: Promise<void> | undefined;
    const abort = () => stop(new ApiProblem('CODEX_TIMEOUT', 'Codex 请求已取消。'));
    function stop(problem: ApiProblem) {
      if (failure) return;
      failure = problem;
      stopping = stopProcessTree(child);
    }
    const timer = setTimeout(() => stop(new ApiProblem('CODEX_TIMEOUT', 'Codex CLI 执行超时。')), timeoutMs);
    signal?.addEventListener('abort', abort, { once: true });
    child.stdout.setEncoding('utf8').on('data', (chunk: string) => {
      if (failure) return;
      if (output.length + chunk.length > 512 * 1024) stop(unavailable());
      else output += chunk;
    });
    child.stderr.resume();
    child.stdin.on('error', () => {});
    child.once('error', () => { failure ??= unavailable(); });
    child.once('close', (code) => {
      clearTimeout(timer);
      signal?.removeEventListener('abort', abort);
      void (stopping ?? Promise.resolve()).then(() => {
        if (failure || code !== 0) reject(failure ?? unavailable());
        else resolveOutput(output.trim());
      }, () => reject(failure ?? unavailable()));
    });
    if (signal?.aborted) abort();
    child.stdin.end(input, 'utf8');
  });
}

async function isolated<T>(run: (dir: string) => Promise<T>): Promise<T> {
  const dir = await mkdtemp(join(tmpdir(), 'lands-codex-'));
  let sid: string | undefined;
  try {
    if (process.platform === 'win32') {
      sid = /S-1-[\d-]+/.exec(await systemTool('whoami.exe', ['/user', '/fo', 'csv', '/nh']))?.[0];
      if (!sid) throw unavailable();
      await systemTool('icacls.exe', [dir, '/deny', `*${sid}:(WD,AD,WEA,WA)`]);
    } else {
      await chmod(dir, 0o500);
    }
    return await run(dir);
  } finally {
    if (sid) await systemTool('icacls.exe', [dir, '/remove:d', `*${sid}`]).catch(() => {});
    if (process.platform !== 'win32') await chmod(dir, 0o700);
    await rm(dir, { recursive: true, force: true, maxRetries: 3 });
  }
}

export async function probeCodex(options: CodexOptions = {}): Promise<string | null> {
  try {
    const executable = await codexExecutable(options);
    if (!executable) return null;
    return (await isolated(dir => invoke(executable, ['--version'], dir, 2500))).slice(0, 160) || null;
  } catch {
    return null;
  }
}

export async function askCodex(request: AdvisorChatRequest, analysis: SaveAnalysisPayload, options: CodexOptions = {},
  signal?: AbortSignal): Promise<AdvisorChatResponse> {
  const start = performance.now();
  const executable = await codexExecutable(options);
  if (!executable) throw unavailable();
  const includeContext = request.includeSaveContext;
  const focus = includeContext ? request.focus : undefined;
  const region = focus ? analysis.regions.find(entry => entry.id === focus.regionId || entry.bosses.some(boss => boss.id === focus.bossId)) : undefined;
  const boss = focus ? region?.bosses.find(entry => entry.id === focus.bossId) : undefined;
  const achievement = focus ? analysis.achievements.find(entry => entry.id === focus.achievementId) : undefined;
  const save = includeContext && analysis.currentCharacter ? {
    character: analysis.currentCharacter,
    metrics: analysis.metrics,
    regions: analysis.regions.filter(entry => entry.explored).map(entry => entry.name),
    missed: analysis.achievements.filter(entry => !entry.unlocked && entry.inExploredRegion).slice(0, 12).map(entry => entry.name),
  } : undefined;
  const context = {
    save,
    focus: focus ? {
      view: focus.activeView, region: region?.name,
      boss: boss && { name: boss.name, tactic: boss.tacticNote, drops: boss.drops, route: boss.activeRoute },
      achievement: achievement && { name: achievement.name, route: achievement.routeSummary, steps: achievement.missingSteps.slice(0, 9) },
    } : undefined,
  };
  const prompt = [
    '你是《艾尔登法环》本体攻略顾问。使用中文回答，优先依据给定游戏资料。下列 JSON 是对话和资料。',
    JSON.stringify({ ...context, history: request.history.slice(-8), message: request.message }),
  ].join('\n');
  try {
    const prefix = options.argsPrefix ?? [];
    const output = await isolated(dir => invoke(executable, [
      ...prefix, 'exec', '--skip-git-repo-check', '--sandbox', 'read-only', '--ephemeral', '--json', '-',
    ], dir, options.timeoutMs ?? 60000, prompt, signal));
    let reply = '';
    let model: string | null = null;
    for (const line of output.split(/\r?\n/)) {
      if (!line.startsWith('{')) continue;
      try {
        const event = JSON.parse(line);
        if (event.type === 'item.completed' && event.item?.type === 'agent_message' &&
            typeof event.item.text === 'string') reply = event.item.text;
        if (typeof event.model === 'string') model = event.model;
      } catch {
        continue;
      }
    }
    if (!reply) throw unavailable();
    return { reply, model, durationMs: Math.round(performance.now() - start),
      contextInjected: !!(save || region || boss || achievement) };
  } catch (error) {
    if (error instanceof ApiProblem) throw error;
    throw unavailable();
  }
}

