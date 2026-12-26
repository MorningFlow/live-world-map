// Drives every Customise setting through livelyPropertyListener in real Chrome. node tools/options.mjs outdir
import { spawn } from 'node:child_process'; import { mkdtempSync, rmSync, writeFileSync, readFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os'; import { join, resolve } from 'node:path'; import { pathToFileURL } from 'node:url';
const out = process.argv[2], prof = mkdtempSync(join(tmpdir(), 'wp-')), nap = ms => new Promise(r => setTimeout(r, ms));
const ch = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new', '--remote-debugging-port=0', '--user-data-dir=' + prof, '--no-first-run', 'about:blank'], { stdio: 'ignore' });
const kill = setTimeout(() => { console.log('TIMEOUT'); ch.kill(); process.exit(1); }, 58000);
const pf = join(prof, 'DevToolsActivePort'); while (!existsSync(pf) || !readFileSync(pf, 'utf8').includes('\n')) await nap(100);
const tab = await (await fetch(`http://127.0.0.1:${readFileSync(pf, 'utf8').split('\n')[0]}/json/new?about:blank`, { method: 'PUT' })).json();
const ws = new WebSocket(tab.webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
let id = 0, bad = 0; const wait = {}, errs = [];
ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id) wait[d.id]?.(d.result ?? d.error); else if (d.method === 'Runtime.exceptionThrown') errs.push(d.params.exceptionDetails.exception?.description); };
const cmd = (method, params = {}) => new Promise(r => { wait[++id] = r; ws.send(JSON.stringify({ id, method, params })); });
const ev = async e => { const r = await cmd('Runtime.evaluate', { expression: e, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) errs.push(e + ' -> ' + r.exceptionDetails.exception?.description); return r.result?.value; };
const shot = async n => { await nap(350); writeFileSync(join(out, n + '.png'), Buffer.from((await cmd('Page.captureScreenshot', { format: 'png' })).data, 'base64')); };
const ok = (n, c, x = '') => { if (!c) bad++; console.log(c ? 'ok  ' : 'FAIL', n, x); };
const set = (k, v) => ev(`livelyPropertyListener(${JSON.stringify(k)}, ${JSON.stringify(v)})`);
// Mean colour of a patch, read right after a draw
const patch = (x, y, s = 40) => ev(`(()=>{draw(5000);const w=canvas.width,h=canvas.height,b=new Uint8Array(${s * s * 4});gl.readPixels(Math.round(${x}*w)-${s / 2},Math.round(h-${y}*w)-${s / 2},${s},${s},gl.RGBA,gl.UNSIGNED_BYTE,b);const c=[0,0,0];for(let i=0;i<b.length;i++)if(i%4<3)c[i%4]+=b[i]/${s * s};return c})()`);
const at = (lat, lon) => ev(`project(${lat},${lon})`), sum = a => a[0] + a[1] + a[2], diff = (a, b) => Math.max(...a.map((v, i) => Math.abs(v - b[i])));
await cmd('Runtime.enable'); await cmd('Page.enable');
await cmd('Emulation.setDeviceMetricsOverride', { width: 1463, height: 823, deviceScaleFactor: 1.75, mobile: false });
await cmd('Page.navigate', { url: pathToFileURL(resolve('wallpaper/index.html')).href + '?t=2026-12-26T09:00:00Z&zone=Asia/Kolkata' });
for (let i = 0; i < 80 && await ev('document.body?.dataset.ready') !== '1'; i++) await nap(150);
const props = JSON.parse(readFileSync('wallpaper/LivelyProperties.json', 'utf8')), names = Object.keys(props).filter(k => props[k].type !== 'label');
const known = [...await ev('[...Object.keys(opt), ...pins.map(p => p.key)]'), 1, 2, 3, 4, 5].map(k => k > 0 ? 'addCity' + k : k);
ok('every control is handled', names.every(n => known.includes(n)) && known.every(n => names.includes(n)), names.length);
const state = () => ev(`(()=>{draw(5000);const b=new Uint8Array(canvas.width*canvas.height*4);gl.readPixels(0,0,canvas.width,canvas.height,gl.RGBA,gl.UNSIGNED_BYTE,b);let s=0;for(let i=0;i<b.length;i+=4)s=(s*31+b[i]*65536+b[i+1]*256+b[i+2])>>>0;return s+'~'+over.innerText.replace(/\\s+/g,' ')})()`);
const before = await state(); console.log('repeat', await state() === before); for (const n of names) await set(n, props[n].value);
const aft = await state(); ok('panel defaults change nothing', aft === before, aft === before ? '' : before + '\n   vs ' + aft); await shot('o_default');
const uTxt = () => ev('over.innerText'), seen = s => ev(`[...document.querySelectorAll('${s}')].some(e=>getComputedStyle(e).display!=='none')`);
const reset = k => set(k, props[k].value);
const px = async (label, k, v, spot, test, s) => { const a = await patch(...spot, s); await set(k, v); const b = await patch(...spot, s); ok(label, test(a, b), `${a.map(Math.round)} -> ${b.map(Math.round)}`); await reset(k); ok(label + ' restores', diff(a, await patch(...spot, s)) < .5); };
await px('slate daytime', 'dayStyle', 1, await at(24, 10), (a, b) => a[0] > a[2] && b[2] > b[0]);
await px('brightness 50', 'brightness', 50, await at(24, 10), (a, b) => Math.abs(sum(b) / sum(a) - .5) < .03);
await px('city lights off', 'cityLights', 0, await at(41, -76), (a, b) => sum(b) < sum(a) * .8, 80);
await px('stars off', 'stars', false, [.05, .3], (a, b) => sum(b) < sum(a), 200);
await px('borders off', 'borders', false, await at(8, 12), (a, b) => sum(b) < sum(a), 200);
const sun = await ev('project(sky.sun.lat, sky.sun.lon)'), moon = await ev('project(sky.moon.lat, sky.moon.lon)');
await px('sun off', 'showSun', false, sun, (a, b) => sum(b) < sum(a) * .7, 20);
await px('moon off', 'showMoon', false, moon, (a, b) => sum(b) < sum(a) * .7, 20);
const edge = await ev(`(()=>{for(let l=10;l<89;l+=.02)if(ASTRO.altitude(sky.sun,l,sky.sun.lon)<-.833)return project(l,sky.sun.lon)})()`);
await px('line colour', 'lineColor', '#FF00FF', edge, (a, b) => b[2] > a[2] + 5 && b[1] < a[1] - 5, 8);
await set('timeFormat', 1); let t = await uTxt(); ok('24-hour', /14:30/.test(t) && !/[AP]M/.test(t) && /00:00/.test(t)); await reset('timeFormat'); ok('12-hour', /2:30\sPM/.test(await uTxt()));
await set('showWeekday', false); ok('weekday off', !(await ev(`[...document.querySelectorAll('.when')].some(e=>/day/.test(e.textContent))`))); await reset('showWeekday');
await set('showMidnight', false); ok('12 AM line off', !(await seen('.midnight'))); await reset('showMidnight'); ok('12 AM line on', await seen('.midnight'));
const capTop = () => ev(`document.querySelectorAll('.midnight .cap')[1].getBoundingClientRect().top`), c0 = await capTop();
await set('lowerDates', true); const low = () => ev(`Math.max(...[...document.querySelectorAll('.midnight .cap:not(.off),.midnight .date:not(.off)')].map(e=>e.getBoundingClientRect().bottom))`);
const b1 = await low(); ok('dates move to the bottom', b1 > 823 * .97 && b1 < 823, b1.toFixed(0) + ' of 823'); await shot('o_lowered');
await ev(`Object.defineProperty(screen,'availHeight',{value:screen.height-48,configurable:true});dodged='';tick()`); const b2 = await low(); ok('stays above a taskbar', b2 > 740 && b2 < 775, b2.toFixed(0) + ' of 775'); await ev(`delete screen.availHeight;dodged='';tick()`);
await set('lowerBy', 30); const c2 = await capTop(); ok('how far down', c2 > 150 && c2 < 350, c2); await reset('lowerBy'); await reset('lowerDates'); ok('dates move back', await capTop() === c0);
await set('showDateLine', false); ok('date line off', !(await seen('#idl')) && !(await seen('.idl-tag'))); await reset('showDateLine'); ok('date line on', await seen('#idl'));
const fs = () => ev(`parseFloat(getComputedStyle(document.querySelector('.name')).fontSize)`), f0 = await fs(); await set('labelSize', 120); ok('label size', Math.abs(await fs() / f0 - 1.2) < .01); await reset('labelSize');
const dot = c => ev(`getComputedStyle(document.querySelector('.${c} .dot')).backgroundColor`);
await set('dayPin', '#00FF00'); await set('nightPin', '#FF0000'); ok('pin colours', await dot('day') === 'rgb(0, 255, 0)' && await dot('night') === 'rgb(255, 0, 0)'); await reset('dayPin'); await reset('nightPin');
await set('dayPin', '#FF00FF00'); ok('8-digit colour accepted', await dot('day') === 'rgb(0, 255, 0)'); await reset('dayPin');
for (const n of names.filter(n => n.startsWith('city') && n !== 'cityLights')) { const v = props[n].value, vis = () => ev(`getComputedStyle(pins.find(p=>p.key==='${n}').el).display!=='none'`); const a = await vis(); await set(n, !v); const b = await vis(); await reset(n); if (a !== v || b !== !v) ok(n, false); }
ok('all cities switch on and off', true);
await set('cityMumbai', false); await set('cityDelhi', true); ok('highlight moves to Delhi', await ev(`document.querySelector('.home .name').textContent`) === 'Delhi'); await reset('cityMumbai'); await reset('cityDelhi');
await set('brightness', 'abc'); await set('lineColor', 'x'); await set('nope', 1); ok('bad values ignored', await state() === before);
for (const n of names.filter(n => n.startsWith('city') && n !== 'cityLights')) await set(n, true); await shot('o_allcities');
await set('labelSize', 110); await shot('o_all110');
// Do any labels or pins collide, or leave the screen? Every city on, one week, all 24 hours, both sizes
for (const size of [80, 100, 110]) { await set('labelSize', size); const hits = await ev(`(()=>{const R=Date,seen={};let base=R.UTC(2026,11,28);for(let h=0;h<168;h++){const T=base+h*36e5+30*6e4;frozenAt=T;tick();
  const bx=pins.flatMap(p=>[['tag',2],['dot',0]].map(([c,m])=>{const r=p.el.querySelector('.'+c).getBoundingClientRect();return{n:p.c.name,c,l:r.left+m,r:r.right-m,t:r.top+m,b:r.bottom-m}}));
  for(const a of bx){if(a.l<0||a.r>innerWidth)seen[a.n+' off screen']=1;for(const b of bx)if(a.n<b.n&&a.l<b.r&&b.l<a.r&&a.t<b.b&&b.t<a.b)seen[a.n+' '+a.c+' x '+b.n+' '+b.c]=1}}return Object.keys(seen)})()`); ok('no overlaps at ' + size + '%', hits && !hits.length, (hits || ['no result']).join('; ')); }
{ const hits = await ev(`(()=>{const seen={};let moved=0,n=0;for(const by of [3,15,30,45,60,80,100])for(let h=0;h<24;h+=.5){frozenAt=Date.UTC(2026,11,30)+h*36e5;opt.lowerBy=by;opt.lowerDates=true;document.body.classList.add('lowered');tick();n++;
  const m=[...document.querySelectorAll('.midnight .cap:not(.off),.midnight .date:not(.off)')].map(e=>e.getBoundingClientRect()).filter(r=>r.width);
  for(const p of pins.filter(p=>p.on))for(const e of p.el.querySelectorAll('.tag,.dot')){const c=e.getBoundingClientRect();if(m.some(r=>r.left<c.right&&c.left<r.right&&r.top<c.bottom&&c.top<r.bottom))seen[p.c.name+' at '+by+'% h'+h]=1}}opt.lowerDates=false;opt.lowerBy=100;document.body.classList.remove('lowered');return {seen:Object.keys(seen),moved,n}})()`);
ok('lowered dates never cover a city', hits && !hits.seen.length, hits ? `${hits.n} positions ` + hits.seen.slice(0, 5).join('; ') : 'no result'); }
await ev('frozenAt=frozen;tick()'); await reset('labelSize');
for (const n of names) await reset(n); await set('dayStyle', 1); await shot('o_slate');
for (const n of names) await reset(n);
const pinsNow = () => ev(`pins.filter(p=>p.slot&&p.on&&getComputedStyle(p.el).display!=='none').map(p=>p.c.name+' '+p.time.textContent.replace(/\\s/g,' ')).join('; ')`), type = async (n, v) => { await set('addCity' + n, v); };
for (const s of ['P', 'Pu', 'Pun', 'Pune']) await set('addCity1', s); await type(2, 'new york'); await type(3, 'Paris, France'); await type(4, 'Nainital, 29.38, 79.46, Asia/Kolkata'); await type(5, 'banga'); await nap(900);
ok('typed cities appear, shown ones not doubled', await pinsNow() === 'Pune 2:30 PM; Paris 10:00 AM; Nainital 2:30 PM; Bengaluru 2:30 PM', await pinsNow()); await shot('o_typed');
await set('cityMumbai', false); ok('highlight can be a typed city', ['Pune', 'Bengaluru', 'Nainital'].includes(await ev(`document.querySelector('.home .name').textContent`))); await reset('cityMumbai');
await type(1, 'Qwertyville'); await type(5, '<b>x</b>'); await nap(900); ok('unknown name says so', /Couldn't find/.test(await ev('note.textContent')) && !(await ev(`!!note.querySelector('b')`)) && !/Pune|Beng/.test(await pinsNow()));
for (const [a, want] of [['Bombay', 'Mumbai'], ['sao paulo', 'São Paulo'], ['NYC', 'New York'], ['reykjavik', 'Reykjavik'], ['Kathmandu', 'Kathmandu'], ['x, 1, 2, Not/AZone', undefined], ['x, 99, 2, UTC', undefined], ['zz', undefined], ['', undefined]]) { const g = await ev(`findPlace(${JSON.stringify(a)})?.name`); ok('look up "' + a + '"', g === want, g ?? 'none'); }
for (let i = 1; i < 6; i++) await type(i, ''); await nap(900); ok('clearing the boxes removes them', await ev('pins.length') === await ev('CITIES.length') && await ev(`document.querySelectorAll('.pin').length`) === await ev('CITIES.length'));
// Many random typed cities: does the automatic label placement stay clear with the standard set showing?
const clash = await ev(`(async()=>{let bad=0,n=0,ex=[];const pick=PLACES.slice(0,168);for(let k=0;k<60;k++){const s=pick[(k*37)%168];setTyped('addCity1',s[0]);clearTimeout(typed.addCity1.wait);const t=typed.addCity1;if(t.pin){t.pin.el.remove();pins.splice(pins.indexOf(t.pin),1)}t.pin=Object.assign(makePin(findPlace(s[0])),{slot:'addCity1'});pins.push(t.pin);tick();if(!t.pin.on)continue;n++;const r=t.pin.el.querySelector('.tag').getBoundingClientRect();
 if(r.left<0||r.right>innerWidth||pins.some(q=>q!==t.pin&&q.on&&[...q.el.querySelectorAll('.tag,.dot')].some(e=>{const o=e.getBoundingClientRect();return r.left+2<o.right&&o.left+2<r.right&&r.top+2<o.bottom&&o.top+2<r.bottom}))){bad++;ex.push(s[0])}}const t=typed.addCity1;t.pin.el.remove();pins.splice(pins.indexOf(t.pin),1);t.pin=null;tick();return bad+' of '+n+': '+ex.join(', ')})()`);
console.log('info typed labels touching another label:', clash);
ok('no script errors', !errs.length, errs.join(' | ')); console.log(bad ? bad + ' FAILED' : 'ALL PASSED');
clearTimeout(kill); ch.kill(); await nap(700); try { rmSync(prof, { recursive: true, force: true, maxRetries: 5 }); } catch {} process.exit(bad ? 1 : 0);
