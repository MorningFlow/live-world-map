// node tools/shot.mjs outdir name[=iso-time][@WxHxScale] ... : real-time captures from disk, one after another, in a throwaway Chrome profile
// SET='{"dayStyle":1}' applies panel settings first
import { spawn } from 'node:child_process'; import { mkdtempSync, rmSync, writeFileSync, readFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os'; import { join, resolve } from 'node:path'; import { pathToFileURL } from 'node:url';
const [out, ...jobs] = process.argv.slice(2), prof = mkdtempSync(join(tmpdir(), 'wp-')), nap = ms => new Promise(r => setTimeout(r, ms));
const ch = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new', '--remote-debugging-port=0', '--user-data-dir=' + prof, '--no-first-run', '--hide-scrollbars', 'about:blank'], { stdio: 'ignore' });
const kill = setTimeout(() => { console.log('TIMEOUT'); ch.kill(); process.exit(1); }, 55000);
const pf = join(prof, 'DevToolsActivePort'); while (!existsSync(pf) || !readFileSync(pf, 'utf8').includes('\n')) await nap(100);
const port = readFileSync(pf, 'utf8').split('\n')[0];
for (const j of jobs) {
  const [, name, t, w = 1463, h = 823, s = 1.75] = j.match(/^([^=@]+)(?:=([^@]+))?(?:@(\d+)x(\d+)x([\d.]+))?$/);
  const tab = await (await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: 'PUT' })).json();
  const ws = new WebSocket(tab.webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const wait = {}, log = [];
  ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id) wait[d.id]?.(d.result ?? d.error);
    else if (d.method === 'Runtime.exceptionThrown') log.push(d.params.exceptionDetails.exception?.description);
    else if (d.method === 'Runtime.consoleAPICalled') log.push(d.params.args.map(a => a.value ?? a.description).join(' '));
    else if (d.method === 'Log.entryAdded') log.push(d.params.entry.text); };
  const cmd = (method, params = {}) => new Promise(r => { wait[++id] = r; ws.send(JSON.stringify({ id, method, params })); });
  const ev = async e => (await cmd('Runtime.evaluate', { expression: e, awaitPromise: true, returnByValue: true })).result?.value;
  await cmd('Runtime.enable'); await cmd('Log.enable'); await cmd('Page.enable');
  await cmd('Emulation.setDeviceMetricsOverride', { width: +w, height: +h, deviceScaleFactor: +s, mobile: false });
  await cmd('Page.navigate', { url: pathToFileURL(resolve('wallpaper/index.html')).href + (t ? '?t=' + t : '') });
  for (let i = 0; i < 80 && await ev('document.body?.dataset.ready') !== '1'; i++) await nap(150);
  if (process.env.SET) await ev(`Object.entries(${process.env.SET}).forEach(([k, v]) => livelyPropertyListener(k, v))`);
  await nap(1500);
  const info = await ev(`JSON.stringify({ready:document.body.dataset.ready,err:document.getElementById('err')?.textContent,gl:gl&&gl.getError(),lost:gl&&gl.isContextLost(),canvas:canvas.width+'x'+canvas.height,gpu:gl&&gl.getParameter(gl.RENDERER)})`);
  const shot = await cmd('Page.captureScreenshot', { format: 'png' });
  writeFileSync(join(out, name + '.png'), Buffer.from(shot.data, 'base64')); console.log(name, info, log.join(' | ').slice(0, 900)); ws.close();
  await fetch(`http://127.0.0.1:${port}/json/close/${tab.id}`);
}
clearTimeout(kill); ch.kill(); await nap(700); try { rmSync(prof, { recursive: true, force: true, maxRetries: 5 }); } catch {} process.exit(0);
