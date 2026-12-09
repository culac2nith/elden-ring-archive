import { spawn } from 'node:child_process';
import { createBackend } from '../backend/src/server.ts';

const host = '127.0.0.1';
const port = Number(process.env.PORT ?? 8787);
const server = createBackend();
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
    const r = await fetch('http://' + host + ':' + port + '/api/journal', {signal:AbortSignal.timeout(2500)});
    const body = await r.json();
    if (body?.data?.version === 1 && Array.isArray(body.data.entries)) { show(port); return; }
  } catch { /* Another service is using the preferred port. */ }
  server.listen(0, host);
});
server.on('listening', () => { show(server.address().port); console.log('按 Ctrl+C 可关闭服务。'); });
server.listen(port, host);

