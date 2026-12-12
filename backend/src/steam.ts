import { execFile } from 'node:child_process';
import { open, stat } from 'node:fs/promises';
import { basename, dirname, join } from 'node:path';
import { promisify } from 'node:util';
import { maxStatsBytes, readSteamStats, steamStatsFile } from '../../shared/steamStats.ts';
import type { SteamProgress } from '../../shared/contract.ts';

async function steamDirectory() {
  if (process.platform !== 'win32') return;
  const reg = join(process.env.SystemRoot ?? 'C:\\Windows', 'System32', 'reg.exe');
  const {stdout} = await promisify(execFile)(reg,
    ['query', 'HKCU\\Software\\Valve\\Steam', '/v', 'SteamPath'],
    {windowsHide:true, timeout:2000});
  return stdout.match(/SteamPath\s+REG_SZ\s+(.+)/i)?.[1].trim();
}

export function localSteamReader(appData?: string, steamPath?: string) {
  let directory: Promise<string | undefined> | undefined;
  return async (account: number | undefined, path: string | null): Promise<SteamProgress | undefined> => {
    if (!account) return;
    try {
      const owner = String(76561197960265728n + BigInt(account));
      // Never infer ownership from the last signed-in user or the newest stats file.
      const folder = path && basename(dirname(path));
      if (folder && /^\d{17}$/.test(folder) && folder !== owner) return;
      if (!path && (!appData || !(await stat(join(appData, 'EldenRing', owner))).isDirectory())) return;
      directory ??= steamPath ? Promise.resolve(steamPath) : steamDirectory();
      const root = await directory;
      if (!root) return;
      const handle = await open(join(root, 'appcache', 'stats', steamStatsFile(account)), 'r');
      try {
        const before = await handle.stat();
        if (!before.isFile() || !before.size || before.size > maxStatsBytes) return;
        const bytes = Buffer.alloc(before.size);
        const {bytesRead} = await handle.read(bytes);
        const after = await handle.stat();
        if (before.size !== bytesRead || after.size !== before.size || after.mtimeMs !== before.mtimeMs) return;
        return readSteamStats(bytes, before.mtimeMs);
      } finally {
        await handle.close();
      }
    } catch {
      // An unavailable Steam client or an in-progress write must not prevent save analysis.
      return;
    }
  };
}
