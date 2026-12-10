import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createBackend } from '../backend/src/server.ts';

const host = '127.0.0.1';
const port = Number(process.env.PORT ?? 8787);
// The bundled UI includes the save worker. The two catalogues ship separately.
const hash = createHash('sha256');
for (const path of ['../frontend/dist/index.html', '../data/collection.json', '../data/achievements.json']) {
  hash.update(await readFile(new URL(path,import.meta.url)));
}
const launchRevision = hash.digest('hex');
const server = createBackend({launchRevision});
let candidate = port;
function show(port) {
  const url = 'http://' + host + ':' + port;
  console.log('交界地典籍已就绪　' + url);
  if (process.platform === 'win32' && !process.env.ER_NO_BROWSER) {
    const child = spawn('explorer.exe', [url], { windowsHide: true, stdio: 'ignore', detached: true });
    child.on('error', () => console.log('请在浏览器中打开上面的网址。'));
    child.unref();
  }
}
server.on('error', async err => {
  if (err.code !== 'EADDRINUSE') { console.error(err.message); process.exitCode = 1; return; }
  try {
    const r = await fetch('http://' + host + ':' + candidate + '/api/health', {method:'HEAD', signal:AbortSignal.timeout(2500)});
    if (r.ok && r.headers.get('X-Archive-Revision') === launchRevision) { show(candidate); return; }
  } catch { /* Another service is using the preferred port. */ }
  candidate = candidate === port && port > 0 && port < 65535 ? port + 1 : 0;
  server.listen(candidate, host);
});
server.on('listening', () => { show(server.address().port); console.log('按 Ctrl+C 可关闭服务。'); });
server.listen(port, host);

