// Live world map wallpaper. ?t=2026-06-21T12:00:00Z freezes the clock for testing.
const LEFT = -169, YT = 2.303, YB = -1.65;      // must match tools/bake.py
const VIEW_TOP = 2.17;                          // Miller y at the top of the screen (about 88N)
const FPS = 12;                                 // enough for twinkling stars, light on the GPU
const frozen = new URLSearchParams(location.search).get('t');
let frozenAt = frozen;                          // tests move this
const now = () => frozenAt ? new Date(frozenAt) : new Date();
const RAD = Math.PI / 180;
const millerY = lat => 1.25 * Math.log(Math.tan(Math.PI / 4 + 0.4 * lat * RAD));

// Settings from Lively's Customise panel. Defaults here match LivelyProperties.json.
const opt = { dayStyle: 0, brightness: 100, cityLights: 100, stars: true, borders: true, lineColor: '#ffbd42', dayPin: '#ffa51f', nightPin: '#4a46d6',
  showSun: true, showMoon: true, showMidnight: true, showDateLine: true, timeFormat: 0, showWeekday: true, labelSize: 100, lowerDates: false, lowerBy: 100 };
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
const cityKey = c => 'city' + c.name.normalize('NFD').replace(/[^A-Za-z]/g, '');

const FRAG = `#version 300 es
precision highp float;
uniform sampler2D uData, uDay, uBorders;
uniform vec2 uRes; uniform vec3 uSun, uMoon; uniform float uTime, uMoonLit, uPhase;
uniform float uSlate, uBright, uLights, uStars, uBorderOn, uSunOn, uMoonOn; uniform vec3 uLine;
uniform vec4 uSunPx, uMoonPx;                   // xy position, z radius (all px, y down)
out vec4 outColor;
const float PI = 3.14159265;

float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
  return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y); }
float fbm(vec2 p) { float a = .5, s = 0.; for (int i = 0; i < 5; i++) { s += a*noise(p); p = p*2.03 + 7.1; a *= .5; } return s; }

vec3 stars(vec2 px, float cell, float density, float size) {
  vec2 g = px / cell, id = floor(g); float h = hash(id);
  if (h > density) return vec3(0);
  vec2 c = .25 + .5*vec2(hash(id+17.3), hash(id+41.7));
  float d = length(fract(g) - c) * cell;
  float mag = pow(hash(id+5.1), 3.);
  float tw = .78 + .22*sin(uTime*(.5+1.6*hash(id+9.)) + 6.28*hash(id+3.));
  vec3 tint = mix(vec3(1.,.86,.72), vec3(.74,.85,1.), hash(id+77.));
  return tint * tw * (.34 + 1.25*mag) * exp(-d*d/(size*(.5+mag)));
}

void main() {
  vec2 px = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y);
  float k = uRes.x / 2560.;
  float my = ${VIEW_TOP.toFixed(3)} - px.y / uRes.x * 2.*PI;
  float lat = 2.5*(atan(exp(.8*my)) - PI/4.);
  float lon = radians(${LEFT.toFixed(1)}) + px.x / uRes.x * 2.*PI;
  vec2 uv = vec2(px.x / uRes.x, (${YT} - my) / ${(YT - YB).toFixed(4)});

  // Sun height at this spot, straight from the sphere
  vec3 n = vec3(cos(lat)*cos(lon), cos(lat)*sin(lon), sin(lat));
  float alt = degrees(asin(clamp(dot(n, uSun), -1., 1.)));
  float aa = max(fwidth(alt), 1e-4);
  // Night deepens in steps: sunset, civil, nautical and astronomical twilight
  float s0 = smoothstep(-aa, aa, alt + .833), s1 = smoothstep(-aa, aa, alt + 6.),
        s2 = smoothstep(-aa, aa, alt + 12.), s3 = smoothstep(-aa, aa, alt + 18.);
  float light = s0*.72 + s1*.12 + s2*.08 + s3*.05;
  float steps = (s1 + s2 + s3) / 3.;
  float high = s0 * smoothstep(0., 75., alt);

  vec3 dat = texture(uData, uv).rgb;
  vec3 day = texture(uDay, uv).rgb;
  float border = texture(uBorders, uv).r;
  float south = smoothstep(-1.235, -1.13, my);   // let the map dissolve into space above Antarctica
  float north = 1. - smoothstep(2.02, 2.16, my);
  float land = smoothstep(.25, .75, dat.b) * south * north;
  float relief = dat.g;

  // Space and sea
  float v = px.y / uRes.y;
  vec3 deep = mix(vec3(.012,.040,.098), vec3(.004,.011,.030), smoothstep(0., 1., v));
  float neb = fbm(px / (420.*k) + 3.);
  deep += vec3(.010,.014,.040) * smoothstep(.45, .85, neb);
  vec3 sea = deep + vec3(.034,.066,.108)*steps + vec3(.012,.052,.090)*s0 + vec3(.022,.064,.090)*high;
  float shelf = smoothstep(.10, .42, day.b) * (1.-land);
  sea += vec3(.010,.030,.048) * shelf * (.25 + light) * south * north;
  vec3 st = stars(px, 34.*k, .20, 1.3*k*k) + stars(px + 400., 85.*k, .22, 3.6*k*k);
  sea += uStars * st * mix(.80, .02, clamp(light*1.3, 0., 1.)) * (.62 + .38*(1.-south*north));

  // Land: slate at night, natural colour easing in by day
  float lum = dot(day, vec3(.3,.55,.15));
  vec3 slate = mix(vec3(.040,.052,.090), vec3(.36,.40,.50), pow(relief, 1.35));
  vec3 natural = mix(vec3(lum), day, .80) * vec3(1.02,1.,.98);
  natural = pow(natural, vec3(.80)) * .92;
  vec3 sunny = mix(slate*(1.35 + .45*uSlate), natural, .66*(1.-uSlate)) * (.80 + .34*high);
  vec3 ground = mix(slate*(.56 + .52*steps), sunny, s0*.92);
  ground = mix(ground, ground*1.02 + vec3(.13,.14,.17)*(.45+light), border*.60*uBorderOn);

  // City lights fade out as the sun comes up
  float glow = dat.r * south * north;
  float dusk = (1. - s0*.93) * uLights;
  vec3 gold = mix(vec3(1.,.55,.16), vec3(1.,.90,.66), smoothstep(.25, .95, glow));
  vec3 col = mix(sea, ground, land);
  col += gold * glow * 1.05 * dusk;
  col += vec3(1.,.55,.18) * textureLod(uData, uv, 3.5).r * .38 * dusk * south * north;

  // Moonlight on the night side
  float moonUp = max(dot(n, uMoon), 0.);
  col += vec3(.020,.028,.050) * pow(moonUp, 2.) * uMoonLit * (1.-light) * (.5+land) * uMoonOn;

  // Golden sunrise / sunset line
  float dl = abs(alt + .833) / aa;
  col += uLine * (exp(-dl*dl/(2.2*k*k)) * .75 + exp(-abs(alt+.833)*1.1) * .075);

  // The sun, where it is directly overhead
  vec2 q = px - uSunPx.xy; q.x -= uRes.x * round(q.x / uRes.x);
  float r = length(q), R = uSunPx.z, a = atan(q.y, q.x);
  col += uSunOn * vec3(1.,.80,.38) * (.34*exp(-r/(R*1.7)) + .15*exp(-r/(R*5.5)));
  float ray = .5 + .5*sin(a*12.);
  col += uSunOn * vec3(1.,.82,.40) * .20 * pow(ray, 5.) * smoothstep(R*2.5, R*1.05, r) * step(R, r);
  vec3 disc = mix(vec3(1.,.97,.80), vec3(1.,.74,.20), smoothstep(.1, 1., r/R));
  col = mix(col, disc, uSunOn * smoothstep(R+.8, R-.8, r));

  // The moon, with tonight's real phase
  q = px - uMoonPx.xy; q.x -= uRes.x * round(q.x / uRes.x); r = length(q); R = uMoonPx.z;
  col += uMoonOn * vec3(.62,.72,1.) * (.18*exp(-max(r-R,0.)/(R*.9)) + .06*exp(-r/(R*4.))) * (.25+.75*uMoonLit);
  vec2 m = q / R; float z = sqrt(max(1. - dot(m, m), 0.));
  float lit = smoothstep(-.05, .10, m.x*sin(uPhase) - z*cos(uPhase));
  float maria = smoothstep(.42, .66, fbm(m*1.55 + vec2(4.3, 1.7)));
  vec3 surf = mix(vec3(.93,.93,.90), vec3(.60,.62,.66), maria*.75) * (.92 + .16*(noise(m*9.)-.5)) * (.70+.30*z);
  col = mix(col, surf * mix(.10, 1., lit), uMoonOn * smoothstep(R+.8, R-.8, r));

  col *= uBright;
  col += (hash(gl_FragCoord.xy) - .5) / 255.;    // hides banding in the dark gradients
  outColor = vec4(col, 1.);
}`;

const canvas = document.getElementById('gl');
const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'low-power', preserveDrawingBuffer: false });
const over = document.getElementById('over');
let U = {}, sky = null, lastTick = 0;

function fail(msg) { const e = document.createElement('div'); e.id = 'err'; e.textContent = msg; document.body.append(e); }

function shader(type, src) {
  const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
  return s;
}

async function texture(unit, src) {
  const img = new Image();
  await new Promise((ok, bad) => { img.onload = ok; img.onerror = () => bad(new Error('a map image did not load')); img.src = src; });
  gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB8, gl.RGB, gl.UNSIGNED_BYTE, img);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
}

// lat/lon -> fraction of the screen width (both axes, y down)
const project = (lat, lon) => [(((lon - LEFT) % 360 + 360) % 360) / 360, (VIEW_TOP - millerY(lat)) / (2 * Math.PI)];
const vec = p => [Math.cos(p.lat*RAD)*Math.cos(p.lon*RAD), Math.cos(p.lat*RAD)*Math.sin(p.lon*RAD), Math.sin(p.lat*RAD)];

const zoneOffset = (zone, d) => new Intl.DateTimeFormat('en', { timeZone: zone, timeZoneName: 'longOffset' }).formatToParts(d).find(p => p.type === 'timeZoneName').value;
const myZone = new URLSearchParams(location.search).get('zone') || Intl.DateTimeFormat().resolvedOptions().timeZone;
const canon = z => new Intl.DateTimeFormat('en', { timeZone: z }).resolvedOptions().timeZone;
// Highlight the shown city in your PC's own time zone, or failing that one with the same clock
const findHome = () => { const shown = pins.filter(p => p.on);
  return shown.find(p => p.sameZone) || shown.find(p => zoneOffset(p.c.zone, now()) === zoneOffset(myZone, now())); };

let home = null;
const makePin = c => {
  const el = document.createElement('div'), [x, y] = project(c.lat, c.lon);
  el.innerHTML = '<div class="dot"></div><div class="tag"><div class="name"></div><div class="when"><b></b><i></i></div></div>';
  el.querySelector('.name').textContent = c.name;
  el.style.left = x * 100 + 'vw'; el.style.top = y * 100 + 'vw';
  over.append(el);
  return { c, el, on: !c.off, key: cityKey(c), sameZone: canon(c.zone) === canon(myZone), time: el.querySelector('b'), day: el.querySelector('i'),
    clocks: [new Intl.DateTimeFormat('en-US', { timeZone: c.zone, hour: 'numeric', minute: '2-digit', hour12: true }),
      new Intl.DateTimeFormat('en-GB', { timeZone: c.zone, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })],
    weekday: new Intl.DateTimeFormat('en-US', { timeZone: c.zone, weekday: 'long' }) };
};
const pins = CITIES.map(makePin);

// ---- Cities typed into the panel: a name from assets/places.js, or "Name, latitude, longitude, time zone"
const plain = s => s.normalize('NFD').toLowerCase().replace(/[^a-z0-9]/g, '');
function findPlace(text) {
  const part = text.split(',').map(s => s.trim());
  if (part.length >= 4) {
    const [name, lat, lon, zone] = part;
    try { new Intl.DateTimeFormat('en', { timeZone: zone }); } catch { return null; }
    return name && lat && lon && zone && Math.abs(+lat) <= 85 && Math.abs(+lon) <= 180 ? { name, lat: +lat, lon: +lon, zone } : null;
  }
  const q = plain(part[0]); if (q.length < 2) return null;
  const names = p => [p[0], ...(p[4] || [])].map(plain);
  const hit = PLACES.find(p => names(p).includes(q)) || (q.length > 3 && PLACES.find(p => names(p).some(n => n.startsWith(q))));
  return hit ? { name: hit[0], lat: hit[1], lon: hit[2], zone: hit[3] } : null;
}
const typed = {}, note = document.createElement('div'); note.id = 'note'; over.append(note); let noteTimer;
function setTyped(slot, text) {
  const s = typed[slot] ||= {}; text = String(text ?? '').trim();
  clearTimeout(s.wait); if (text === s.text) return;
  s.wait = setTimeout(() => {                     // Lively sends every keystroke, so wait for a pause
    s.text = text;
    if (s.pin) { s.pin.el.remove(); pins.splice(pins.indexOf(s.pin), 1); s.pin = null; }
    const c = text && findPlace(text);
    if (c) { s.pin = Object.assign(makePin(c), { slot }); pins.push(s.pin); }
    clearTimeout(noteTimer); note.textContent = text && !c ? `Couldn't find "${text}". Check the spelling, or type: Name, latitude, longitude, time zone` : '';
    noteTimer = setTimeout(() => note.textContent = '', 8000);
    tick();
  }, 700);
}
// A typed city that is already on the map is not drawn twice
const showTyped = () => { const have = new Set(pins.filter(p => !p.slot && p.on).map(p => plain(p.c.name)));
  for (const p of pins) if (p.slot) { const n = plain(p.c.name); p.on = !have.has(n); have.add(n); }
  showTyped.any = pins.some(p => p.slot && p.on); };

// ---- Dates. The day changes in two places: at the 12 AM line (which sweeps west 15 degrees an hour)
// and at the International Date Line in the Pacific, where it steps the other way.
const utc = o => new Intl.DateTimeFormat('en-GB', { timeZone: 'UTC', ...o });
const longDay = utc({ weekday: 'long' }), dayMonth = utc({ day: 'numeric', month: 'long' }), shortDay = utc({ weekday: 'short' });
const midnightLon = t => { const h = (t.getTime() / 3600000) % 24; return h < 12 ? -15 * h : 360 - 15 * h; };
function datesAt(t) {
  const lon = midnightLon(t), is = new Date(Math.round(t.getTime() / 3600000 * 1e6 + lon / 15 * 1e6) / 1e6 * 3600000 + 1000);
  return { lon, is, was: new Date(is.getTime() - 86400000) };
}

// Simplified course of the date line (Bering Strait, Aleutians, Kiribati, Samoa and Tonga)
const IDL = [[88,180],[75,180],[68.5,-169],[65.5,-169],[53,170.5],[48,180],[3,180],[3,-168],[5.3,-162],[5.3,-150],[-11.5,-150],[-7.5,-157],[-7.5,-168],[-14,-171.2],[-15.5,-172.5],[-45,-172.5],[-51,180],[-60,180]];
const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); svg.id = 'idl';
over.prepend(svg);                               // under the city labels
const idlTags = ['w', 'e'].map(k => { const e = document.createElement('div'); e.className = 'idl-tag ' + k; const [x, y] = project(26, 180); e.style.left = x * 100 + 'vw'; e.style.top = y * 100 + 'vw'; over.append(e); return e; });
function drawDateLine() {
  const w = innerWidth, x = lon => ((lon < 0 ? lon + 360 : lon) - LEFT - 360 + 360) / 360 * w;
  const pts = IDL.map(([lat, lon]) => [x(lon), project(lat, 0)[1] * w]);
  svg.innerHTML = [0, -w].map(off => `<path d="M${pts.map(p => (p[0] + off).toFixed(1) + ' ' + p[1].toFixed(1)).join('L')}"/>`).join('');
}
drawDateLine(); addEventListener('resize', drawDateLine);

// The second copy only serves the sliver of map right of the date line (see tick)
const lines = [0, 1].map(() => { const e = document.createElement('div'); e.className = 'midnight';
  e.innerHTML = '<div class="rule"></div><div class="date was"><b></b><span></span></div><div class="cap">12 AM</div><div class="date is"><b></b><span></span></div>';
  svg.after(e); return e; });

// Nudge a city label sideways if it would run off the screen (only re-measured when a label changes)
let measured = '';
function keepOnScreen() {
  const key = innerWidth + '|' + opt.labelSize + '|' + (home?.key + home?.slot) + '|' + document.fonts.status + '|' + pins.map(p => p.on ? p.c.name + p.time.textContent + p.day.textContent : '').join();
  if (key === measured) return; measured = key;
  const edge = innerWidth * .004, tags = pins.filter(p => p.on).map(p => p.el.querySelector('.tag'));
  for (const e of tags) e.style.marginLeft = '';
  const off = tags.map(e => { const r = e.getBoundingClientRect(); return Math.max(edge - r.left, 0) + Math.min(innerWidth - edge - r.right, 0); });
  tags.forEach((e, i) => { if (off[i]) e.style.marginLeft = off[i] + 'px'; });
  // Once a city has been typed in, every label may move to a clear side of its pin (its usual side first)
  const box = e => e.getBoundingClientRect(), shown = pins.filter(p => p.on), sides = ['', 'above', 'right', 'left', 'below-right', 'below-left'];
  const crowded = shown.some(p => p.slot), done = [];
  for (const p of crowded ? [...shown.filter(p => !p.slot), ...shown.filter(p => p.slot)] : []) {
    const others = shown.filter(q => q !== p).map(q => box(q.el.querySelector('.dot'))).concat(done.map(q => box(q.el.querySelector('.tag')))); done.push(p);
    const tag = p.el.querySelector('.tag'), use = k => { p.el.classList.remove(...sides.filter(Boolean)); if (k) p.el.classList.add(k); p.side = k; };
    tag.style.marginLeft = '';
    const cost = k => { use(k); const r = box(tag);
      return others.reduce((s, o) => s + Math.max(0, Math.min(r.right, o.right) - Math.max(r.left, o.left)) * Math.max(0, Math.min(r.bottom, o.bottom) - Math.max(r.top, o.top)), 0)
        + 40 * (Math.max(edge - r.left, 0) + Math.max(r.right - innerWidth + edge, 0)); };
    const usual = p.c.label || '', order = [usual, ...sides.filter(k => k !== usual)]; let best = order[0], low = Infinity;
    for (const k of order) { const v = cost(k); if (v < low) { low = v; best = k; } if (!v) break; }
    use(best); const r = box(tag), d = Math.max(edge - r.left, 0) + Math.min(innerWidth - edge - r.right, 0); if (d) tag.style.marginLeft = d + 'px';
  }
}

// The lowered 12 AM dates sit at the chosen height, or the nearest one where they don't cover a city
let dodged = '';
function dodge() {
  const key = measured + '|' + innerHeight + '|' + opt.lowerDates + opt.lowerBy + opt.showMidnight; if (key === dodged) return; dodged = key;
  const b = document.body, set = v => b.style.setProperty('--drop', v + 'px');
  if (!opt.lowerDates) return set(0);
  set(0);
  const gap = innerWidth * .003, box = e => e.getBoundingClientRect();
  const mine = [...document.querySelectorAll('.midnight .cap:not(.off), .midnight .date:not(.off)')].map(box).filter(r => r.width);
  const cities = pins.filter(p => p.on).flatMap(p => [box(p.el.querySelector('.tag')), box(p.el.querySelector('.dot'))]);
  if (!mine.length) return;
  // 100% is the bottom of the screen, just above the taskbar
  const taskbar = Math.max(0, screen.height - screen.availHeight), max = innerHeight - taskbar - innerWidth * .008 - Math.max(...mine.map(r => r.bottom));
  const want = max * opt.lowerBy / 100, clear = dy => { return !mine.some(m => cities.some(c => m.left - gap < c.right && c.left < m.right + gap && m.top + dy - gap < c.bottom && c.top < m.bottom + dy + gap)); };
  for (let i = 0; i <= max; i += 4) for (const v of [want - i, want + i]) if (v >= 0 && v <= max && clear(v)) return set(v);
  set(want);
}

function tick() {
  const t = now(); sky = ASTRO.sky(t); showTyped(); home = findHome();
  for (const p of pins) {
    p.time.textContent = p.clocks[opt.timeFormat].format(t).replace(/\s/g, '\u00a0'); p.day.textContent = opt.showWeekday ? ' · ' + p.weekday.format(t) : '';
    p.el.className = ['pin', (showTyped.any ? p.side : p.c.label) ?? p.c.label ?? '', p === home ? 'home' : '', p.on ? '' : 'hide',
      ASTRO.altitude(sky.sun, p.c.lat, p.c.lon) > -0.833 ? 'day' : 'night'].join(' ');
  }
  keepOnScreen();
  const d = datesAt(t), x = project(0, d.lon)[0], dl = project(0, 180)[0], dpr = window.devicePixelRatio || 1;
  const snap = f => Math.round(f * innerWidth * dpr) / dpr + 'px', ROOM = .09, past = x > dl;
  lines.forEach((e, i) => {
    for (const k of ['was', 'is']) { e.querySelector(`.${k} b`).textContent = longDay.format(d[k]); e.querySelector(`.${k} span`).textContent = dayMonth.format(d[k]); }
    e.style.left = snap(i ? Math.max(x - 1, -.018) : x); e.style.display = i && !past ? 'none' : '';
    // A date is only written where it is true: never cut off by the screen edge or reaching over the date line
    e.querySelector('.cap').textContent = opt.timeFormat ? '00:00' : '12 AM';
    e.querySelector('.cap').classList.toggle('off', i > 0);
    e.querySelector('.was').classList.toggle('off', i > 0 || past || x < ROOM);
    e.querySelector('.is').classList.toggle('off', i ? !past : x + ROOM > dl);
  });
  dodge();
  for (const e of idlTags) e.classList.toggle('off', Math.abs(x - dl) < .04);
  idlTags[0].innerHTML = 'Date line<br>' + shortDay.format(new Date(t.getTime() + 12 * 3600000));
  idlTags[1].innerHTML = '<br>' + shortDay.format(new Date(t.getTime() - 12 * 3600000));
}

function draw(ms) {
  const dpr = window.devicePixelRatio || 1, w = Math.round(innerWidth * dpr), h = Math.round(innerHeight * dpr);
  if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
  gl.viewport(0, 0, w, h);
  const px = (p, r) => { const [x, y] = project(p.lat, p.lon); return [x * w, y * w, r * w / 2560, 0]; };
  gl.uniform2f(U.uRes, w, h); gl.uniform1f(U.uTime, (ms / 1000) % 3600);
  gl.uniform3fv(U.uSun, vec(sky.sun)); gl.uniform3fv(U.uMoon, vec(sky.moon));
  gl.uniform4fv(U.uSunPx, px(sky.sun, 25)); gl.uniform4fv(U.uMoonPx, px(sky.moon, 23));
  gl.uniform1f(U.uMoonLit, sky.moonLit);
  const phase = Math.acos(1 - 2 * sky.moonLit);   // 0 new, pi full; waxing is lit on the right
  gl.uniform1f(U.uPhase, sky.waxing ? phase : -phase);
  gl.uniform1f(U.uSlate, opt.dayStyle); gl.uniform1f(U.uBright, opt.brightness / 100); gl.uniform1f(U.uLights, opt.cityLights / 100);
  gl.uniform1f(U.uStars, +opt.stars); gl.uniform1f(U.uBorderOn, +opt.borders); gl.uniform1f(U.uSunOn, +opt.showSun); gl.uniform1f(U.uMoonOn, +opt.showMoon);
  gl.uniform3fv(U.uLine, rgb(opt.lineColor));
  gl.drawArrays(gl.TRIANGLES, 0, 3);
}

// Lively calls this for every setting when the wallpaper loads, and again whenever one changes
function livelyPropertyListener(name, val) {
  if (/^addCity\d$/.test(name)) return setTyped(name, val);
  const pin = pins.find(p => p.key === name);
  if (pin) pin.on = !!val;
  else if (!(name in opt)) return;
  else if (typeof opt[name] === 'boolean') opt[name] = !!val;
  else if (typeof opt[name] === 'number') { if (!Number.isFinite(+val)) return; opt[name] = +val; }
  else { const m = /^#(?:[0-9a-f]{2})?([0-9a-f]{6})$/i.exec(val); if (!m) return; opt[name] = '#' + m[1]; }
  const b = document.body;
  b.classList.toggle('lowered', opt.lowerDates);
  b.classList.toggle('no-midnight', !opt.showMidnight); b.classList.toggle('no-dateline', !opt.showDateLine);
  b.style.setProperty('--label', opt.labelSize / 100); b.style.setProperty('--day', opt.dayPin); b.style.setProperty('--night', opt.nightPin);
  tick();
}

function loop(ms) {
  if (Date.now() - lastTick >= 1000) { lastTick = Date.now(); tick(); }
  draw(ms);
  setTimeout(() => requestAnimationFrame(loop), 1000 / FPS - 4);   // sleep between frames instead of waking on every screen refresh
}

async function start() {
  tick();
  if (!gl) return fail('This wallpaper needs WebGL 2, which is not available here.');
  canvas.addEventListener('webglcontextlost', e => e.preventDefault());
  canvas.addEventListener('webglcontextrestored', () => location.reload());
  const prog = gl.createProgram();
  gl.attachShader(prog, shader(gl.VERTEX_SHADER, `#version 300 es
    void main() { gl_Position = vec4(vec2(gl_VertexID == 1 ? 3 : -1, gl_VertexID == 2 ? 3 : -1), 0, 1); }`));
  gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, FRAG));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
  gl.useProgram(prog);
  for (const n of ['uRes','uTime','uSun','uMoon','uSunPx','uMoonPx','uMoonLit','uPhase','uData','uDay','uBorders','uSlate','uBright','uLights','uStars','uBorderOn','uSunOn','uMoonOn','uLine']) U[n] = gl.getUniformLocation(prog, n);
  await texture(0, MAPS.data); await texture(1, MAPS.day); await texture(2, MAPS.borders);
  gl.uniform1i(U.uData, 0); gl.uniform1i(U.uDay, 1); gl.uniform1i(U.uBorders, 2);
  delete window.MAPS;
  requestAnimationFrame(loop);
  document.body.dataset.ready = '1';
}
start().catch(e => { console.error(e); fail('The map could not start: ' + e.message); });
