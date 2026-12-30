// Rules, ships, quests, saving and the main loop.
const KEY = 'gullmarrow-save-1';
const fresh = () => ({ v: 1, at: 0, coin: 90, oil: 8, hull: 100, up: { hull: 0, guns: 0, sail: 0, hold: 0, lamp: 0 }, cargo: [4, 0, 0, 0, 0, 0, 0, 0, 0, 0], crew: [], lit: [], day: 0, lastDay: 0, x: PORTS[0].dx + 8, z: PORTS[0].dz - 30, a: Math.PI, last: 0, seen: {}, board: {}, boardDay: {}, jobs: [], shards: [], bells: null, stair: 0, course: null, met: 0, end: '', bright: 1, st: { sunk: 0, earned: 0, trades: 0, lost: 0 },
  ...freshRealm(), diff: 1, grow: true, debt: 3000, bail: 0, hold: freshHolds(), fleet: [], order: 'with', spare: 0, told: [], pim: 0, promise: 0, spy: 0, fed: 0, got: {}, marks: [], markAt: {}, tips: {}, map: homeMap(), wat: {}, heat: 0, lining: 0, papers: 0, pages: [], pageKnown: [], secret: 0, hop: 0, wreckAt: {}, enc: [] });
let S = null; S = fresh();
const G = { mode: 'title', port: -1, base: -1, chart: false, log: false, foot: null, raid: null, ships: [], eels: [], shots: [], crates: [], t: 0, bellIn: -1, listen: null, boss: null, zoom: 1, fightT: 0, spawnT: 2, eelT: 6, snuffT: 0, dead: 0, fireT: 0, surgeT: 0, surge: 0, shake: 0, act: null };
const P = { x: 0, z: 0, a: 0, v: 0, vx: 0, vz: 0, mesh: null };
const has = id => S.crew.includes(id), hullMax = () => HULL[S.up.hull], holdMax = () => HOLD[S.up.hold] + (has('plume') ? 6 : 0) + S.fleet.filter(f => f.post === 'with').reduce((a, f) => a + (f.kind === 'hauler' ? 10 : 3), 0);
const holdUsed = () => S.cargo.reduce((a, b) => a + b, 0) + S.jobs.reduce((a, j) => a + (j.type === 'haul' ? j.n : 0), 0);
const R = Math.random, pick = a => a[R() * a.length | 0], inSheet = () => G.port >= 0 || G.base >= 0 || G.chart || G.log, paused = () => G.mode !== 'sea' || inSheet() || !$('modal').hidden;
const oilFor = i => S.promise > 0 && i > 1 ? 14 : 10;

// ---- objectives ----
function target() {
  if (S.course) return { ...S.course, t: `Sail to ${S.course.n}` };
  const h = S.jobs.find(j => j.type !== 'hunt'), L = i => LIGHTS[i], N = Math.hypot, dock = i => ({ x: PORTS[i].dx, z: PORTS[i].dz });
  const rd = G.raid ? G.raid.i : yours().find(i => rec(i).raid && rec(i).raid.day - S.day < 2); if (rd !== undefined) return { x: spot(rd).dx, z: spot(rd).dz, t: G.raid ? G.raid.def ? `The fight at ${holdName(rd)}` : `Defend ${holdName(rd)}` : `Raid due at ${holdName(rd)}` };
  if (warOn()) { const q = warTarget(dock); if (q) return q; }
  if (!S.lit.includes(0)) return S.oil < 10 ? { ...dock(0), t: 'Buy 10 flasks of lamp oil at Pennywhistle' } : { ...L(0), t: 'Relight Candlewick Rock' };
  if (S.pages.length === 6 && !S.secret) return { ...dock(0), t: 'Take the six pages to Oriel' };
  { const n = S.pageKnown.find(n => !S.pages.includes(n) && N(PAGES[n].x - P.x, PAGES[n].z - P.z) < 480 && waterAt(P.x, P.z) !== 'home'); if (n !== undefined) return { x: PAGES[n].x, z: PAGES[n].z, t: `Search ${PAGES[n].name}, under the red flag` }; }
  if (S.pim === 1) return { ...dock(6), t: 'Take Pim home to Nine Widows' };
  if (S.told.length < 3 && !S.lit.includes(1)) { const i = PORTS.map((p, i) => i).filter(i => !S.told.includes(i)).sort((a, b) => N(PORTS[a].dx - P.x, PORTS[a].dz - P.z) - N(PORTS[b].dx - P.x, PORTS[b].dz - P.z))[0]; return { ...dock(i), t: `Spread the news: ${S.told.length} of 3 harbours` }; }
  if (S.end) { if (h) return { ...dock(h.to), t: jobTitle(h) }; if (warOn()) return warGoal(dock); const i = [12, 13, 11, 8, 9, 10].filter(i => portOpen(i) && !S.pageKnown.includes(PAGEOF[i])).sort((a, b) => N(PORTS[a].x - P.x, PORTS[a].z - P.z) - N(PORTS[b].x - P.x, PORTS[b].z - P.z))[0]; return i === undefined ? null : { ...dock(i), t: `Ask about the lost captains at ${PORTS[i].name}` }; }
  const nx = [1, 2, 3].find(i => !S.lit.includes(i));
  if (nx === undefined) return { ...L(4), t: G.boss ? 'Sink the Snuffer' : S.quench ? 'Decide what happens at Gullmarrow' : 'Relight Gullmarrow, the first light' };
  if (nx === 3 && S.shards.length < 3 && N(P.x - L(3).x, P.z - L(3).z) < 230) { const i = [0, 1, 2].filter(q => !S.shards.includes(q)).sort((a, b) => N(SHARDS[a].x - P.x, SHARDS[a].z - P.z) - N(SHARDS[b].x - P.x, SHARDS[b].z - P.z))[0]; return { ...SHARDS[i], t: `Find the lens pieces, ${S.shards.length} of 3` }; }
  return { ...L(nx), t: nx === 1 ? (S.stair ? 'Land at the Weeping Stair' : 'Reach the Weeping Stair: fight, or slip in shaded') : nx === 2 ? (S.bells && S.bells.done ? 'Relight Bellmouth' : 'Ring the four bells of Bellmouth in order') : 'Relight Thornlight' };
}

// ---- saving: this browser at once, a text code to carry away, and a private cloud slot when there is one ----
let cloud = null, cloudBusy = false, cloudNext = null, canStore = true;
// Read any saved voyage, old or new, keeping only what has the right shape.
function good(d) {
  if (!d || d.v !== 1 || !Array.isArray(d.cargo) || !Array.isArray(d.lit) || !Number.isFinite(d.coin)) return null; const f = fresh(), old = !d.std; d = JSON.parse(JSON.stringify(d));
  const same = (a, b) => { if (a === null) return b === undefined ? a : b; if (b === undefined || b === null) return a; if (Array.isArray(a)) return Array.isArray(b) ? (a.length && b.length < a.length ? a.map((v, i) => same(v, b[i])) : b) : a; if (typeof a === 'object') { if (typeof b !== 'object' || Array.isArray(b)) return a; const o = { ...b }; for (const k in a) o[k] = same(a[k], b[k]); return o; } if (typeof a === 'number') return typeof b === 'boolean' ? +b : Number.isFinite(b) ? b : a; return typeof b === typeof a ? b : a; };
  const s = same(f, d); s.cargo = GOODS.map((g, k) => Math.max(0, d.cargo[k] | 0)); s.lit = s.lit.filter(i => LIGHTS[i]); s.crew = s.crew.filter(id => CREW.some(c => c.id === id)); s.flag = s.flag.map((q, i) => FAC[q] ? q : PORTS[i].flag); s.last = PORTS[s.last] ? s.last : 0; s.diff = DIFF[s.diff] ? s.diff : 1; for (const k in s.up) s.up[k] = clamp(s.up[k] | 0, 0, 3); s.fleet = s.fleet.filter(q => q && KIND[q.kind] && HABITS[q.habit]).slice(0, 5); s.held = s.held.map((q, i) => FAC[q] && q !== 'you' ? q : HOLDS[i].claim); s.accord = FACS.filter(q => s.accord.includes(q)); s.fort = s.fort.slice(0, PORTS.length); s.fort.forEach(q => { if (q.clear === 1) q.clear = 0; }); if (s.war && (typeof s.war !== 'object' || !Array.isArray(s.war.camps))) s.war = null; if (s.war) s.war.camps = s.war.camps.filter(c => c && FAC[c.f] && PLACES.includes(c.id)); s.conv = s.conv.filter(c => c && PORTS[c.a] && PORTS[c.b] && GOODS[c.k] && FAC[c.f]); s.conv.forEach(c => { c.live = 0; });
  s.hold.forEach((h, i) => { h.b = h.b.filter(b => BUILD.some(q => q.id === b)).slice(0, HOLDS[i].plots); if (h.clear === 1) h.clear = 0; }); s.jobs = s.jobs.filter(j => j && ['haul', 'hunt', 'supply'].includes(j.type));
  if (old) { s.std.league = clamp(10 + (d.regard | 0), -100, 100); s.board = {}; s.boardDay = {}; s.seen = {}; if (s.lit.includes(0) && s.lit.includes(1)) { s.told = [0, 1, 2]; s.pim = 2; s.stair = 3; } s.lastDay = Math.floor(s.day); s.grow = true; } return s;
}
const packed = () => { S.x = P.x; S.z = P.z; S.a = P.a; S.at = Date.now(); return JSON.stringify(S, (k, v) => typeof v === 'number' && k !== 'at' ? Math.round(v * 100) / 100 : k === 'live' ? 0 : v); };
// A second copy goes to IndexedDB, which can be told to reach the disk at once. A phone may close the app
// without any warning, and localStorage alone can lose its last few seconds, or more, when that happens.
const Vault = {
  db: null, busy: false, next: null, ok: false,
  open() { return this.db || (this.db = new Promise((yes, no) => { const q = indexedDB.open('gullmarrow', 1); q.onupgradeneeded = () => q.result.createObjectStore('s'); q.onsuccess = () => { const d = q.result; d.onclose = d.onversionchange = () => { this.db = null; }; yes(d); }; q.onerror = q.onblocked = () => no(q.error); }).catch(e => { this.db = null; throw e; })); },
  async read() { const d = await this.open(); return new Promise((yes, no) => { const q = d.transaction('s').objectStore('s').get(KEY); q.onsuccess = () => yes(q.result); q.onerror = () => no(q.error); }); },
  async write(t) { this.next = t; if (this.busy) return; this.busy = true; while (this.next) { const v = this.next; this.next = null; try { const d = await this.open(); await new Promise((yes, no) => { const x = d.transaction('s', 'readwrite', { durability: 'strict' }); x.objectStore('s').put(v, KEY); x.oncomplete = yes; x.onerror = x.onabort = () => no(x.error); }); this.ok = true; } catch { this.ok = false; this.db = null; } } this.busy = false; }
};
let lastText = '';
// not while someone is talking, so a choice that is still open is asked again rather than lost
const keep = big => { if ($('modal').hidden && !talkQ.length) save(big); };
function save(big) { if (G.mode !== 'sea' || G.dead) return; const t = packed(); stored = JSON.parse(t); const bare = t.replace(/"at":\d+/, ''); if (bare === lastText && !big && Vault.ok) return; lastText = bare; Vault.write(t); try { localStorage.setItem(KEY, t); canStore = localStorage.getItem(KEY) === t; } catch { canStore = false; } if (big && cloud) { cloudNext = t; pushCloud(); } }
async function pushCloud() { if (cloudBusy || !cloudNext) return; cloudBusy = true; const d = cloudNext; cloudNext = null; try { await cloud.set({ json: d }); } catch { } cloudBusy = false; if (cloudNext) pushCloud(); }
const makeCode = () => 'GULL1.' + btoa(unescape(encodeURIComponent(packed())));
function readCode(t) { try { const m = String(t).replace(/\s+/g, '').match(/GULL1\.([A-Za-z0-9+/=]+)/); return m ? good(JSON.parse(decodeURIComponent(escape(atob(m[1]))))) : null; } catch { return null; } }
let stored = null; try { stored = good(JSON.parse(localStorage.getItem(KEY))); } catch { canStore = false; } try { localStorage.setItem('gullmarrow-test', '1'); canStore = localStorage.getItem('gullmarrow-test') === '1'; } catch { canStore = false; }
const showCont = () => { $('bcont').hidden = !stored; $('bnew').textContent = stored ? 'New voyage' : 'Set sail'; $('nosave').hidden = canStore; const alone = navigator.standalone || matchMedia('(display-mode: standalone)').matches, w = $('when'); w.hidden = !(stored || alone && iOS()); w.textContent = stored ? `Your voyage: day ${Math.floor(stored.day) + 1}, ${stored.coin} coin, ${stored.lit.length} of 5 lights. Saved ${ago(stored.at)}.` : 'This icon keeps its own voyage, separate from Safari. To bring one over, copy a save code from the Menu there.'; };
const ago = t => { const m = Math.round((Date.now() - t) / 60000); return !t ? 'earlier' : m < 1 ? 'just now' : m < 60 ? `${m} minute${m > 1 ? 's' : ''} ago` : m < 1440 ? `${Math.round(m / 60)} hour${m < 90 ? '' : 's'} ago` : `${Math.round(m / 1440)} day${m < 2160 ? '' : 's'} ago`; };
Vault.read().then(t => { const d = t && good(JSON.parse(t)); if (d && G.mode === 'title' && (!stored || d.at > stored.at)) { stored = d; showCont(); } }).catch(() => { });
(async () => { try { const c = window.claude; if (!c || !c.use) return; const [db, user] = await Promise.all([c.use('db'), c.use('user')]); if (!db || !user) return; const id = await user.id(); if (!id) return; const ref = db.doc(`data/users/${id}/save`), s = await ref.get(); if (s.exists) { const d = good(JSON.parse(s.data().json)); if (d && (!stored || d.at > stored.at)) { stored = d; if (G.mode === 'title') showCont(); } } cloud = ref; } catch { } })();

// ---- ships ----
const KIND = {
  cutter: { hp: 42, v: 15, reload: 3.4, shots: 1, dmg: 11, hit: 5.5, fac: 'office', coin: [22, 45], turn: 1.2 },
  barge: { hp: 105, v: 10.5, reload: 4.4, shots: 3, dmg: 12, hit: 7.5, fac: 'office', coin: [70, 120], turn: .7 },
  sloop: { hp: 52, v: 16.5, reload: 3.3, shots: 1, dmg: 12, hit: 5.5, fac: 'league', coin: [20, 45], turn: 1.3 },
  oiler: { hp: 70, v: 11, reload: 4, shots: 2, dmg: 12, hit: 7, fac: 'guild', coin: [50, 90], turn: .8 },
  raider: { hp: 48, v: 17.5, reload: 3, shots: 1, dmg: 9, hit: 5.5, fac: 'loose', coin: [25, 55], turn: 1.5 },
  skiff: { hp: 38, v: 19, reload: 3.2, shots: 1, dmg: 8, hit: 5, fac: 'tide', coin: [15, 40], turn: 1.8 },
  hauler: { hp: 55, v: 11, reload: 99, shots: 0, dmg: 0, hit: 6.5, fac: 'league', coin: [20, 40], turn: .8, civil: 1 },
  snuffer: { hp: 520, v: 8.5, reload: 3.6, shots: 5, dmg: 13, hit: 13, fac: 'office', coin: [500, 500], turn: .5 }
};
const KNAME = { cutter: 'Office cutter', barge: 'Office barge', sloop: 'League sloop', oiler: 'Guild oil ship', raider: 'Raider', skiff: 'Undertide skiff', hauler: 'Trading hauler', snuffer: 'Flagship' };
function spawn(kind, x, z, o = {}) {
  const k = KIND[kind], fac = o.fac || k.fac, tough = o.mine ? 1 : kind === 'snuffer' ? 1 + .1 * ageOf('office') : k.civil ? 1 : 1 + .22 * ageOf(fac) + .06 * S.lit.length + { home: 0, tangle: .08, glass: .12, hush: .08, reach: .25 }[waterAt(x, z)], hard = o.mine || k.civil ? DIFF[1] : D(), mesh = shipModel(kind, 0, !!o.mine); scene.add(mesh);
  const s = { kind, ...k, x, z, a: R() * 6.28, spd: 0, vx: 0, vz: 0, v: k.v * hard.v, turn: k.turn * hard.v, reload: k.reload * hard.load, dmg: k.dmg * (hard.more ? 1 + .13 * ageOf(fac) + .05 * S.lit.length : 1), shots: k.shots + (k.shots && kind !== 'snuffer' ? hard.more : 0), max: k.hp * tough * hard.hp, hp: k.hp * tough * hard.hp, load: 1.5 + R() * 2, mesh, name: pick(SHIPNAMES[k.civil ? 'hauler' : fac] || SHIPNAMES.hauler), state: 'roam', wx: x, wz: z, wt: 0, seenT: 0, look: R(), ...o };
  if (kind === 'snuffer') s.name = 'The Snuffer'; if (o.mul) { s.max *= o.mul; s.hp = s.max; } G.ships.push(s); return s;
}
const removeShip = s => { const i = G.ships.indexOf(s); if (i < 0) return; if (s.conv && S.conv.includes(s.conv)) Object.assign(s.conv, { live: 0, x: s.x, z: s.z }); scene.remove(s.mesh); s.mesh.traverse(o => { if (o.geometry && o.geometry !== shadowG && !o.isSprite) o.geometry.dispose(); }); G.ships.splice(i, 1); };
function refit() { if (P.mesh) scene.remove(P.mesh); P.mesh = shipModel('player', S.up.guns); P.mesh.scale.setScalar(1 + S.up.hull * .07); scene.add(P.mesh); }
function openSpot(min, max) { for (let i = 0; i < 40; i++) { const a = R() * 6.28, d = min + R() * (max - min), x = P.x + Math.sin(a) * d, z = P.z + Math.cos(a) * d; if (Math.abs(x) < 1165 && Math.abs(z) < 1165 && sdf(x, z) > 16) return [x, z]; } return null; }
const dimNow = () => S.end === 'turn' && Math.floor(S.day / 4) % 2 === 1;
const lightR = i => !S.lit.includes(i) ? 0 : dimNow() ? LIGHTS[i].r * .5 : S.lit.length === 5 ? 3000 : LIGHTS[i].r;
const beaconAt = () => owned().find(i => built(i, 'beacon')), mooringAt = () => owned().find(i => built(i, 'mooring'));
const litAt = (x, z) => { const b = beaconAt(); return LIGHTS.some((l, i) => Math.hypot(x - l.x, z - l.z) < lightR(i)) || PORTS.some((p, i) => Math.hypot(x - p.x, z - p.z) < PORTR(i)) || b !== undefined && Math.hypot(x - HOLDS[b].x, z - HOLDS[b].z) < 85; };
const PORTR = i => i === 0 ? 125 : 88, nearPort = (x, z, d) => PORTS.some(p => Math.hypot(x - p.x, z - p.z) < d);
// who is after the player, and who is after whom
const foe = s => !s.mine && !!(s.angry && !s.civil || s.tag === 'hunt' || s.tag === 'guard' || s.tag === 'raid' || s.tag === 'boss' || s.tag === 'stair' || s.tag === 'bail' || s.tag === 'patrol' || s.tag === 'mutiny' || !s.civil && hates(s.fac));
const up = s => s.state === 'roam';
const enemies = (s, o) => s.mine ? foe(o) : o.mine ? foe(s) : s.tag === 'camp' && o.tag === 'camp' ? s.team !== o.team : !s.civil && !s.tag && !o.tag && atWar(s.fac, o.fac);
function direct(dt) {
  if ((G.spawnT -= dt) > 0) return; G.spawnT = 2;
  const far = (s, d) => Math.hypot(s.x - P.x, s.z - P.z) > d;
  for (const s of [...G.ships]) if (!s.mine && (!s.tag ? far(s, 290) : s.tag !== 'boss' && s.tag !== 'raid' && s.tag !== 'camp' && far(s, 420))) { if (s.tag === 'guard' && rec(s.hold).clear === 1) rec(s.hold).clear = 0; removeShip(s); }
  for (const c of S.conv) if (!c.live && G.ships.length < 15) { const d = Math.hypot(c.x - P.x, c.z - P.z); if (d > 110 && d < 215 && sdf(c.x, c.z) > 11) { const p = PORTS[c.b]; const s = spawn('hauler', c.x, c.z, { fac: c.f, conv: c, a: Math.atan2(p.dx - c.x, p.dz - c.z) }); c.live = 1; s.wx = p.dx; s.wz = p.dz; } }
  const amb = G.ships.filter(s => !s.tag && !s.mine && !s.civil), foes = amb.filter(foe).length, calm = amb.length - foes, mates = G.ships.filter(s => s.mine).length;
  if (S.met && !G.boss && !G.raid && amb.length < 7 && R() < .55) {
    const q = openSpot(135, 215); if (q && !nearPort(q[0], q[1], 125)) {
      let b = 0, bd = 1e9; PORTS.forEach((p, i) => { const d = Math.hypot(p.x - q[0], p.z - q[1]); if (d < bd) { bd = d; b = i; } }); const lit = litAt(...q);
      const wt = waterAt(q[0], q[1]); let f = wt !== 'home' && R() < .6 ? WATER[wt].fac : bd < 230 && R() < .5 ? S.flag[b] : (z => z < (lit ? .1 : .34) ? 'office' : z < .6 ? 'loose' : z < .74 ? 'league' : z < .87 ? 'guild' : 'tide')(R()); if (warOn() && S.war.rogue > S.day && R() < .4) f = 'free'; const bad = hates(f);
      if (bad ? foes < 1 + (S.lit.length > 1 ? D().foes : 0) + Math.min(3, S.lit.length) + Math.ceil(mates * .7) : calm < 2) {
        const age = ageOf(f), n = Math.min(1 + (S.lit.length && R() < .22 + age * .2 + D().foes * .25 ? 1 : 0) + (age > 2 && R() < .5 ? 1 : 0), 3); for (let i = 0; i < n; i++) { let k = pick(FAC[f].kinds); if (k === 'barge' && (S.lit.length < 2 && !age || wt === 'tangle')) k = 'cutter'; const s = spawn(k, q[0] + i * 11, q[1] + i * 7, { fac: f }); s.pack = q; }
      }
    }
  }
  S.jobs.forEach(j => { if (j.type === 'hunt' && !G.ships.some(s => s.job === j) && Math.hypot(j.x - P.x, j.z - P.z) < 210) { const s = spawn(FAC[j.foe || 'loose'].kinds[0], j.x, j.z, { tag: 'hunt', job: j, mul: 1.7 }); s.name = ROGUES[j.who]; s.mesh.scale.setScalar(1.2); } });
  if (!S.stair && S.lit.includes(0) && Math.hypot(P.x - LIGHTS[1].x, P.z - LIGHTS[1].z) < 200 && !G.ships.some(s => s.tag === 'stair')) { [['cutter', 66, 30], ['cutter', -62, 34], ['barge', 4, 74]].forEach(q => spawn(q[0], LIGHTS[1].x + q[1], LIGHTS[1].z + q[2], { tag: 'stair' })); toast('Three Office ships are guarding the Weeping Stair', 3800); }
  if (D().more && !G.boss) for (const i of [2, 3]) if (S.stair && !S.lit.includes(i) && !(S.day < S.tips['watch' + i]) && Math.hypot(P.x - LIGHTS[i].x, P.z - LIGHTS[i].z) < 190) { let n = 0; for (const k of ['cutter', 'barge', 'cutter']) for (let t = 0; t < 12; t++) { const a = R() * 6.28, x = LIGHTS[i].x + Math.sin(a) * 68, z = LIGHTS[i].z + Math.cos(a) * 68; if (sdf(x, z) > 14 && Math.hypot(x - P.x, z - P.z) > 70) { spawn(k, x, z, { tag: 'patrol' }); n++; break; } } if (n) { S.tips['watch' + i] = S.day + 4; toast(`The Office has put a watch on ${LIGHTS[i].name}`, 3800); } }
  if (S.bail && !G.raid && !G.boss && !nearPort(P.x, P.z, 140)) { const q = openSpot(120, 160); if (q) { S.bail = 0; spawn('barge', q[0], q[1], { tag: 'bail', name: 'The Bailiff', seenT: 20 }); spawn('cutter', q[0] + 14, q[1], { tag: 'bail', seenT: 20 }); toast('The Bailiff has found you. It is about the debt.', 4500); } }
}
// by: 'me', 'mate', or the ship that fired
function fire(from, tx, tz, dmg, by, T, r) { const me = by === 'me' || by === 'mate'; if (!me) T *= D().T; G.shots.push({ x0: from.x, z0: from.z, tx, tz, t: 0, T, dmg, by, me, r: r || (me ? 5 : D().r || 5.4) }); if (G.shots.length > 90) G.shots.shift(); Snd.play('gun', by === 'me' ? .8 : clamp(1 - Math.hypot(from.x - P.x, from.z - P.z) / 160, .1, .5)); burst(from.x + (tx - from.x) * .04, 4, from.z + (tz - from.z) * .04, 6, [0xfff1d6, 0xdcc3d8], 5, 7, 1); }
const RANGE = 78;
function aimed() {
  let b = null, bs = 1e9; for (const s of G.ships) { if (s.mine || !up(s)) continue; const d = Math.hypot(s.x - P.x, s.z - P.z); if (d > RANGE + 14) continue; const w = d + (foe(s) || s.angry ? 0 : 500); if (w < bs) { bs = w; b = s; } }
  for (const e of G.eels) { const d = Math.hypot(e.x - P.x, e.z - P.z); if (d < 55 && d < bs && std('tide') < 15) { bs = d; b = e; } } return b;
}
function shoot(px, pz) {
  if (paused() || G.dead) return; if (G.foot) return footThrow(); if (G.fireT > 0) return; const t = aimed(); let x, z;
  if (px !== undefined) { x = px; z = pz; } else if (t) { const T = clamp(Math.hypot(t.x - P.x, t.z - P.z) / 62, .45, 1.3); x = t.x + (t.vx || 0) * T; z = t.z + (t.vz || 0) * T; } else { x = P.x + Math.sin(P.a) * 55; z = P.z + Math.cos(P.a) * 55; }
  const dx = x - P.x, dz = z - P.z, d = Math.hypot(dx, dz) || 1, k = Math.min(d, RANGE) / d, n = 1 + S.up.guns; x = P.x + dx * k; z = P.z + dz * k;
  for (let i = 0; i < n; i++) { const o = (i - (n - 1) / 2) * 4.2; fire(P, x - dz / d * o, z + dx / d * o, 13 + S.up.guns, 'me', clamp(d * k / 62, .45, 1.3) + i * .05); }
  loud(); G.fireT = G.fireMax = has('maren') ? 1.2 : 1.6; G.shake = .25;
}
function surge() { if (paused()) return; if (G.foot) return footShout(); if (G.surgeT > 0) return; G.surge = .9; G.surgeT = G.surgeMax = has('finch') ? 3 : 6; Snd.play('surge'); burst(P.x, 1, P.z, 14, [0xeafff5, 0x78dbbd], 12, 8, .8); }
function lampToggle() { if (paused()) return; if (G.foot) return footLamp(); if (G.snuffT > 0) return; S.bright = S.bright ? 0 : 1; Snd.play('lamp'); toast(S.bright ? 'Lamp bright. Eels keep off, patrols see you.' : 'Lamp shaded. Patrols miss you, eels don’t.'); }
function hurt(n) { if (G.dead) return; S.hull -= n * D().dmg; G.shake = .7; Snd.play('hit'); burst(P.x, 3, P.z, 9, [0xe0a870, 0xb8433a, 0xffe28a], 11, 12); if (S.hull <= 0) { S.hull = 0; G.dead = 2.6; Snd.play('sink'); burst(P.x, 3, P.z, 40, [0xe0a870, 0xb8433a, 0xfff1d6], 18, 18, 1.2); } }
function wreck() {
  const lost = Math.floor(S.coin * D().sink), p = PORTS[S.last], whip = S.coin - lost < 80; S.coin = Math.max(80, S.coin - lost); if (S.diff) S.cargo = S.cargo.map(n => Math.floor(n / 2)); S.hull = Math.ceil(hullMax() * .75); S.oil = Math.max(S.oil, 8); S.st.lost++;
  if (G.raid) endRaid(G.raid.i, false); cheer(-14); S.docked = S.day; if (G.ships.some(s => s.tag === 'escort') && S.sub.barge === 2) S.sub.bhp = Math.max(.3, S.sub.bhp || 1); clearSea(); [...S.hold, ...S.fort].forEach(h => { if (h.clear) h.clear = 0; }); S.x = P.x = p.dx; S.z = P.z = p.dz; P.a = p.dock; P.v = 0; musterFleet(); save(1);
  say('Fished out', p.name, p.face, `The harbour folk hauled you and what was left of the Magpie’s Debt out of the water. ${whip ? 'The Office got to your strongbox first, so they passed a hat round and found you 80 coin. It cost you what you had' : `You lost ${lost} coin`}${S.diff ? ' and half your cargo' : ', and they saved the cargo'}.\n\nShe floats. She is embarrassed, but she floats.`, [{ t: 'Back to work' }]);
}
const ours = by => by === 'me' || by === 'mate';
function hitShip(s, dmg, by) {
  if (s.state === 'sinking') return; if (s.mine) return hurtMate(s, dmg); if (s.state === 'struck' && !ours(by)) return; s.hp -= dmg; Snd.play('hit', ours(by) ? .5 : .2); burst(s.x, 3, s.z, 8, [0xe0a870, 0x7a3b2e, 0xffe28a], 10, 12);
  if (ours(by)) { s.seenT = 12; if (!foe(s) && !s.angry) { const f = s.fac; s.angry = 1; const m = moved({ [f]: s.civil ? -4 : -3 }); toast(f === 'you' ? 'That was one of yours' : `That was a ${s.civil ? 'trader' : 'ship'} at peace with you. ${m}.`, 3400); G.ships.forEach(q => { if (!q.mine && !q.civil && q.fac === f && Math.hypot(q.x - s.x, q.z - s.z) < 130) q.angry = 1; }); } }
  if (s.hp <= 0) return sink(s, by); if (s.state !== 'struck' && s.kind !== 'snuffer' && ours(by) && s.hp < s.max * .32) { s.state = 'struck'; s.struckT = 0; toast(`${s.name} gives up. Come alongside to board.`, 3600); defeated(s); }
}
function defeated(s) {
  if (s.beaten) return; s.beaten = 1; S.st.sunk++; const f = s.fac, o = { [f]: s.tag === 'hunt' ? -1 : s.civil ? -3 : -2 }; if (!s.civil) FACS.forEach(q => { if (atWar(q, f)) o[q] = 1; }); moved(o); cheer(s.civil ? 0 : 1); warBeat(s);
  if (!S.bright && !litAt(P.x, P.z) && !s.civil) { S.learn.dark++; if (S.learn.dark === 6) { news('Lookouts have been told to watch for a ship with no lamp.'); toast('Word is out about the ship with no lamp. Lookouts see a little further now.', 4500); } }
  if (s.job) { S.jobs = S.jobs.filter(j => j !== s.job); S.coin += s.job.pay; const m = moved({ [s.job.fac || 'league']: 5 }); Snd.play('coin'); toast(`${s.name} is dealt with. ${s.job.pay} coin. ${m}.`, 4000); }
  if (s.tag === 'stair' && !G.ships.some(q => q !== s && q.tag === 'stair' && !q.beaten)) { S.stair = 1; toast('The Weeping Stair’s ships are beaten. Now go ashore.', 4000); }
  if (s.tag === 'guard' && !G.ships.some(q => q !== s && q.tag === 'guard' && q.hold === s.hold && !q.beaten)) { rec(s.hold).clear = 2; toast(`${holdName(s.hold)} is open. ${s.hold > 99 ? 'Dock there and raise your flag' : 'Bring the ship to its dock and storm ashore'}.`, 4500); }
}
function sink(s, by) {
  s.state = 'sinking'; s.sinkT = 0; Snd.play('sink', ours(by) ? 1 : .4); burst(s.x, 3, s.z, 26, [0xe0a870, 0x7a3b2e, 0xfff1d6], 15, 16, 1.1); if (s.conv) dropConvoy(s.conv, true); if (ours(by)) defeated(s); else if (by && by.fac) { S.fac[by.fac].coin += 12; S.fac[s.fac].coin -= 12; }
  if (s.kind === 'oiler') { toast('Her oil is going up. Get clear!', 1800); fire(s, s.x, s.z, 24, s, 1.7 / D().T, 20); }
  const n = s.kind === 'snuffer' ? 6 : 2; for (let i = 0; i < n; i++) drop(s.x + (R() - .5) * 16, s.z + (R() - .5) * 16, Math.ceil((s.coin[0] + R() * (s.coin[1] - s.coin[0])) * .55 / n));
  if (s.kind === 'snuffer') { G.boss = null; G.ships.filter(q => q.tag === 'boss').forEach(q => { q.state = 'struck'; }); S.quench = 1; save(1); setTimeout(() => say('Sable Quench', 'Auditor-General, afloat on a hatch cover', FACES.quench, '“You realise there will be nobody left to bill for this.”\n\nThe Snuffer goes down with every stolen flame still burning in her hold. The tower door stands open.', [{ t: 'Go to the door' }]), 1800); }
}
function drop(x, z, coin) { const m = new T3.Mesh(crateG, solid), g = new T3.Group(), gl = glow(0xffe28a, 9); gl.position.y = 1; g.add(m, gl); scene.add(g); G.crates.push({ x, z, coin, g, t: 0 }); }
function board(s) {
  const c = s.conv, room = holdMax() - holdUsed(), k = c ? c.k : pick({ office: [2, 3, 4], league: [0, 6, 7], guild: [5, 7, 8], loose: [0, 1, 2, 3], tide: [9, 2, 6] }[s.fac] || [0, 1]), n = Math.min(room, c ? c.n : k === 9 || k === 5 ? 1 : (s.kind === 'barge' ? 4 : 2) + (R() * 3 | 0)), coin = Math.round(s.coin[0] + R() * (s.coin[1] - s.coin[0])), end = robbed => { if (c) dropConvoy(c, robbed); defeated(s); s.state = 'gone'; s.tag = null; s.job = null; s.conv = null; };
  const talk = s.civil ? '“It’s mostly plums. Please don’t shout.”' : { office: '“This will have to go in the report.”', loose: '“Fair’s fair. It was going to be you or us.”', league: '“We voted on whether to surrender. It was close.”', guild: '“Mind the drums. Truly. Mind the drums.”', tide: 'They say nothing. One of them holds a hand over your lamp, and looks relieved.', free: '“We only mutinied on Tuesday. Is it always like this?”' }[s.fac] || '“We thought you were on our side.”', full = S.fleet.length >= fleetMax(), hire = 60;
  P.v = 0; say(s.name, `${s.civil ? FAC[s.fac].name + ' trader' : KNAME[s.kind]}, colours down`, FACES[s.civil ? 'hauler' : s.fac], talk, [
    { t: 'Take the cargo', s: `${coin} coin${n > 0 ? ` and ${n} ${GOODS[k].name.toLowerCase()}` : ', and your hold is full'}. ${FAC[s.fac].name} −${s.civil ? 6 : 2}`, f: () => { S.coin += coin; S.cargo[k] += Math.max(0, n); moved({ [s.fac]: s.civil ? -6 : -2, loose: s.civil ? 2 : 0 }); Snd.play('coin'); end(true); } },
    { t: 'Keep the ship', s: full ? `You can run ${fleetMax()} besides your own. ${owned().length ? 'Another slipway makes room' : 'An island base makes room'}` : `${hire} coin to crew her, then 3 a day. ${FAC[s.fac].name} −4`, f: () => { if (full || S.coin < hire) { Snd.play('no'); toast(full ? 'No room for another ship. You let them go.' : 'Not enough coin to crew her. You let them go.'); return end(false); } S.coin -= hire; moved({ [s.fac]: -4 }); const x = s.x, z = s.z, e = addShip(s.kind, s.name, .45); end(true); removeShip(s); const m = spawn(e.kind, x, z, { mine: 1, ref: e, slot: S.fleet.length - 1 }); m.max = e.max; m.hp = e.hp; m.name = e.name; Snd.play('good'); toast(`${e.cap} takes the wheel of the ${e.name}. Tap Orders to command.`, 4500); save(1); } },
    { t: 'Take timber and oil', s: 'Mends 40 strength and fills 8 flasks', f: () => { S.hull = Math.min(hullMax(), S.hull + 40); S.oil = Math.min(OILMAX, S.oil + 8); Snd.play('good'); end(false); } },
    { t: 'Let them go', s: `They will tell people. ${FAC[s.fac].name} +4`, f: () => { moved({ [s.fac]: 4, league: 1 }); Snd.play('good'); end(false); } }]);
}

// ---- ships’ minds ----
function gunnery(s, T, dt, mul = 1) {
  const dx = T.x - s.x, dz = T.z - s.z, d = Math.hypot(dx, dz) || 1; if ((s.load -= dt) >= 0 || d >= 80) return; s.load = s.reload * (.85 + R() * .4) * mul; const by = s.mine ? 'mate' : s, npc = T !== P, tm = s.mine ? clamp(d / 62, .5, 1.3) : npc && !T.mine ? .9 + d / 160 : 1.25 + d / 130, ld = s.mine ? .9 : (npc ? .75 + R() * .4 : .55 + D().lead + R() * (.5 - D().lead * .5)) * (D().more ? D().T : 1), ax = T.x + (T.vx || 0) * tm * ld, az = T.z + (T.vz || 0) * tm * ld;
  const w = T === P ? 1 : .8; for (let i = 0; i < s.shots; i++) { const o = i - (s.shots - 1) / 2; fire(s, ax + dz / d * o * 10 + (R() - .5) * 5, az - dx / d * o * 10 + (R() - .5) * 5, s.dmg * w * (s.ref && HABITS[s.ref.habit].id === 'sharp' ? 1.25 : 1), by, tm + i * .14); }
}
const orbit = (s, T, keep) => { const dx = T.x - s.x, dz = T.z - s.z, d = Math.hypot(dx, dz), side = s.side || (s.side = R() < .5 ? 1 : -1), to = Math.atan2(dx, dz); return d > keep * 1.35 ? to + side * .18 : d < keep * .7 ? to + Math.PI * .8 * side : to + side * 1.45; };
function think(s, dt) {
  const dx = P.x - s.x, dz = P.z - s.z, d = Math.hypot(dx, dz); let want = s.a, sp = 0, need = s.kind === 'snuffer' ? 17 : 10, reach = 24;
  if (s.state === 'sinking') { s.sinkT += dt; s.spd *= 1 - dt; if (s.sinkT > 2.6) return removeShip(s); }
  else if (s.state === 'moor') { s.spd *= 1 - 2 * dt; s.sinkT = (s.sinkT || 0) + dt * .6; if (s.sinkT > 1.4) return removeShip(s); }
  else if (s.state === 'struck') { s.spd *= 1 - 1.5 * dt; if ((s.struckT = (s.struckT || 0) + dt) > 50) { s.state = 'gone'; s.tag = null; } }
  else if (s.state === 'wait') s.spd = 0;
  else if (s.state === 'gone') { want = Math.atan2(-dx, -dz); sp = s.v; if (d > 170) return removeShip(s); }
  else if (s.mine) {
    const ord = s.mine === 2 ? 'spread' : s.mine === 3 ? 'off' : S.order, hurtBad = s.hp < s.max * .28 && !(s.ref && HABITS[s.ref.habit].id === 'bold'), fast = 20 + S.up.sail * 2.6; if ((s.look -= dt) < 0 || s.tgt && !up(s.tgt) && !s.tgt.eel) { s.look = .6; let b = null, bd = ord === 'spread' ? 110 : 90; const a = aimed(); if (ord !== 'spread' && a && !a.eel && foe(a)) b = a; else for (const o of G.ships) if (up(o) && foe(o)) { const q = Math.hypot(o.x - s.x, o.z - s.z); if (q < bd) { bd = q; b = o; } } s.tgt = b; }
    const T = s.tgt; if (T && ord !== 'off' && !hurtBad) gunnery(s, T, dt, s.ref && HABITS[s.ref.habit].id === 'quick' ? .75 : 1);
    if (T && ord === 'spread' && !hurtBad && d < 130) { want = orbit(s, T, 34); sp = Math.max(s.v, 15); }
    else { const back = ord === 'off' || hurtBad, i = s.slot || 0; let gx, gz; if (T && ord === 'screen' && !hurtBad) { const a = Math.atan2(T.x - P.x, T.z - P.z) + (i - 1) * .55; gx = P.x + Math.sin(a) * 19; gz = P.z + Math.cos(a) * 19; } else { const a = P.a + Math.PI + [-.75, .75, 0, -1.35, 1.35, 0][i] * (back ? .5 : 1), r = (back ? 34 : 21) + [0, 0, 12, 6, 6, 4][i]; gx = P.x + Math.sin(a) * r; gz = P.z + Math.cos(a) * r; } const q = Math.hypot(gx - s.x, gz - s.z); if (q > 6) { want = Math.atan2(gx - s.x, gz - s.z); sp = Math.min(fast * 1.3, q * 1.1 + P.v * .8); } else { want = P.a; sp = P.v; } }
    if (d > 185) { const q = openSpot(70, 100); if (q) { s.x = q[0]; s.z = q[1]; } } need = 7; reach = 16;
    if (!G.fightT && s.ref) { s.hp = Math.min(s.max, s.hp + dt * (S.fleet.some(f => HABITS[f.habit].id === 'kind') ? .8 : .3)); s.ref.hp = s.hp; }
  } else {
    const hostile = foe(s), dark = !S.bright && !litAt(P.x, P.z), sight = s.kind === 'snuffer' ? 400 : s.tag === 'raid' || s.tag === 'camp' ? 48 : dark ? Math.min(58, 40 + S.learn.dark * .9) : 95 * D().sight;
    if (hostile && d < sight && !(nearPort(P.x, P.z, 74) && !s.tag)) s.seenT = Math.max(s.seenT, 5); s.seenT -= dt;
    if ((s.look -= dt) < 0 || s.tgt && !up(s.tgt)) { s.look = .7 + R() * .4; let b = null, bd = hostile && s.seenT > 0 ? d * .9 : 85; for (const o of G.ships) if (o !== s && up(o) && enemies(s, o)) { const q = Math.hypot(o.x - s.x, o.z - s.z); if (q < bd) { bd = q; b = o; } } s.tgt = b; }
    const T = s.tgt && s.tgt !== P ? s.tgt : hostile && s.seenT > 0 && !G.dead ? P : null;
    if (hostile && s.seenT > 0 && (T === P || T && T.mine)) G.fightT = 4;
    if (s.civil) {
      const thr = !s.angry && G.ships.find(o => up(o) && !o.mine && enemies(o, s) && Math.hypot(o.x - s.x, o.z - s.z) < 45);
      if (s.angry && d < 120) { want = Math.atan2(-dx, -dz); sp = s.v * 1.2; } else if (thr) { want = Math.atan2(s.x - thr.x, s.z - thr.z); sp = s.v * 1.15; }
      else { want = Math.atan2(s.wx - s.x, s.wz - s.z); sp = s.v; if (Math.hypot(s.wx - s.x, s.wz - s.z) < 13) { if (s.conv && S.conv.includes(s.conv)) landConvoy(s.conv); s.conv = null; s.state = 'moor'; } }
    } else if (T) {
      want = orbit(s, T, s.kind === 'snuffer' ? 52 : s.kind === 'raider' || s.kind === 'skiff' ? 24 : 40); sp = s.v * (1 + .04 * ageOf(s.fac));
      if (s.kind !== 'snuffer') gunnery(s, T, dt);
      else if ((s.load -= dt) < 0 && d < 80) {
        s.load = s.reload * (.85 + R() * .4); const T1 = 1.25 + d / 130, ld = (.55 + D().lead + R() * (.5 - D().lead * .5)) * (D().more ? D().T : 1), ax = P.x + P.vx * T1 * ld, az = P.z + P.vz * T1 * ld; s.turnN = (s.turnN || 0) + 1; const m = s.turnN % 3;
        if (m === 0) for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283 + R() * .3; fire(s, P.x + Math.sin(a) * 15, P.z + Math.cos(a) * 15, s.dmg, s, 1.9); }
        else if (m === 1) for (let i = -2; i <= 2; i++) fire(s, ax + dz / d * i * 9, az - dx / d * i * 9, s.dmg, s, T1 + Math.abs(i) * .12);
        else { G.snuffT = 5; Snd.play('lamp'); toast('The bell comes down. Your lamp goes out!'); fire(s, ax, az, s.dmg, s, T1); }
        if (s.hp < s.max * .5 && !s.called) { s.called = 1; [-1, 1].forEach(q => spawn('cutter', s.x + q * 24, s.z + 8, { tag: 'boss', seenT: 99 })); toast('Two cutters slip their chains'); }
      }
    } else if (s.tag === 'raid' || s.tag === 'camp') { const h = spot(s.raid), q = Math.hypot(h.x - s.x, h.z - s.z); want = q > h.R + 34 ? Math.atan2(h.x - s.x, h.z - s.z) : orbit(s, h, h.R + 26); sp = s.v * .8; if (q < h.R + 48 && s.team !== 'd') { rec(s.raid).hp -= dt * 1.1; if ((s.load -= dt) < 0) { s.load = s.reload; const a = Math.atan2(s.x - h.x, s.z - h.z), r = h.R * .8; fire(s, h.x + Math.sin(a) * r, h.z + Math.cos(a) * r, 0, s, 1.3); } } }
    else { if ((s.wt -= dt) < 0 || Math.hypot(s.wx - s.x, s.wz - s.z) < 12) { s.wt = 14; const a = R() * 6.28, h = s.tag === 'stair' ? LIGHTS[1] : s.tag === 'guard' ? spot(s.hold) : s; for (let i = 0; i < 8; i++) { s.wx = h.x + Math.sin(a + i) * 70; s.wz = h.z + Math.cos(a + i) * 70; if (sdf(s.wx, s.wz) > 14) break; } } want = Math.atan2(s.wx - s.x, s.wz - s.z); sp = s.v * .55; }
  }
  if (sp > .3) {
    if (!(s.civil && Math.hypot(s.wx - s.x, s.wz - s.z) < 30)) { const probe = o => sdf(s.x + Math.sin(want + o) * reach, s.z + Math.cos(want + o) * reach); if (probe(0) < need) { const g = s.hug || 1; for (const o of [.5, 1, 1.6, 2.3, -.5, -1, -1.6, -2.3].map(v => v * g)) if (probe(o) > need) { want += o; s.hug = Math.sign(o); break; } } else if (s.hug && R() < dt * .3) s.hug = 0; }
    for (const q of G.ships) if (q !== s && q.state !== 'sinking' && Math.hypot(q.x - s.x, q.z - s.z) < (s.mine ? 11 : 15)) want = Math.atan2(s.x - q.x, s.z - q.z);
    s.a += clamp(angDiff(s.a, want), -s.turn * (s.mine ? 1.7 : 1) * dt, s.turn * (s.mine ? 1.7 : 1) * dt); s.spd = lerp(s.spd, sp * (Math.abs(angDiff(s.a, want)) > 1.2 ? .6 : 1), dt * (s.mine ? 2 : 1.2));
  } else if (up(s)) s.spd = lerp(s.spd, 0, dt);
  s.vx = Math.sin(s.a) * s.spd; s.vz = Math.cos(s.a) * s.spd; s.x += s.vx * dt; s.z += s.vz * dt; shoreFix(s, s.kind === 'snuffer' ? 11 : 5);
}
function shoreFix(o, r) { const d = sdf(o.x, o.z); if (d >= r) return false; const e = 1.5, gx = sdf(o.x + e, o.z) - sdf(o.x - e, o.z), gz = sdf(o.x, o.z + e) - sdf(o.x, o.z - e), l = Math.hypot(gx, gz) || 1; o.x += gx / l * (r - d); o.z += gz / l * (r - d); return true; }
function poseShip(s, dt, t) {
  const m = s.mesh, h = waveH(s.x, s.z, t), hf = waveH(s.x + Math.sin(s.a) * 4, s.z + Math.cos(s.a) * 4, t), hr = waveH(s.x + Math.cos(s.a) * 3, s.z - Math.sin(s.a) * 3, t), q = s.sinkT || 0; m.position.set(s.x, h * .8 - q * q * 1.6, s.z); m.rotation.set(-(hf - h) * .2 - q * .28, s.a, (hr - h) * .16 + (s.roll || 0) + q * .2, 'YXZ');
  s.wk = (s.wk || 0) + Math.abs(s.spd ?? s.v) * dt; if (s.wk > 1.9 && wakes.length < 88 && !q) { s.wk = 0; const L = s.kind ? LOOK[s.kind].L * .45 : 5; wakes.push({ x: s.x - Math.sin(s.a) * L, z: s.z - Math.cos(s.a) * L, s: L * .5, t: 0 }); }
}

// ---- eels ----
function stepEels(dt, t) {
  const hush = waterNow() === 'hush', mo = mooringAt(), kind = std('tide') >= 15 || mo !== undefined && Math.hypot(P.x - HOLDS[mo].x, P.z - HOLDS[mo].z) < 130, murk = !litAt(P.x, P.z) && !kind, thorn = Math.hypot(P.x - LIGHTS[3].x, P.z - LIGHTS[3].z) < 190 && !S.lit.includes(3), lampOn = S.bright && S.oil > 0 && !G.snuffT, dark = hush ? lampOn : !lampOn;
  if ((G.eelT -= dt) < 0) { G.eelT = (thorn ? 5 : 7) / D().eels; if (murk && S.met && !G.boss && G.eels.length < (thorn ? 5 : 2 + S.lit.length * .5) * D().eels && (dark || thorn)) { const q = openSpot(60, 85); if (q) G.eels.push({ x: q[0], z: q[1], a: 0, hp: 16, eel: 1, cd: 1, vx: 0, vz: 0, tr: [], name: 'Murk eel', max: 16, hit: 4.5, life: 0 }); } }
  let n = 0; for (let i = G.eels.length - 1; i >= 0; i--) {
    const e = G.eels[i], dx = P.x - e.x, dz = P.z - e.z, d = Math.hypot(dx, dz); e.life += dt; e.cd -= dt; const shy = !murk || (!dark && !thorn) || e.cd > .6 && d < 26, to = Math.atan2(dx, dz); const w = shy ? to + 2.7 : to + Math.sin(t * 3 + i) * .5; e.a += clamp(angDiff(e.a, w), -3.4 * dt, 3.4 * dt); const v = shy ? 18 : 24; e.vx = Math.sin(e.a) * v; e.vz = Math.cos(e.a) * v; e.x += e.vx * dt; e.z += e.vz * dt; shoreFix(e, 3);
    if (d < 6 && e.cd <= 0 && !shy) { e.cd = 3.2; hurt(6); Snd.play('eel'); } if (e.hp <= 0 || d > 130) { if (e.hp <= 0) { burst(e.x, 1, e.z, 12, [0xff6f91, 0x9c3d6a], 9, 10); S.st.sunk++; moved({ tide: -1 }); } G.eels.splice(i, 1); continue; }
    if (!e.tr.length || Math.hypot(e.tr[0][0] - e.x, e.tr[0][1] - e.z) > 1.7) { e.tr.unshift([e.x, e.z]); if (e.tr.length > 9) e.tr.pop(); }
    e.tr.forEach((q, k) => { if (n < 100) put(eelBody, n++, q[0], .4 + Math.sin(t * 5 - k * .9) * .7, q[1], (1.35 - k * .12), 1.1 - k * .09, 1.35 - k * .12); });
  } wipe(eelBody, n);
}

// ---- quests at the lights ----
const TELL = {
  league: ['Mother Pilchard’s niece', '“Lit? Actually lit? Then we can sail at night without paying for it. The League will vote you a medal. It will take eleven weeks and be made of tin.”'],
  office: ['Inspector Lamb', '“I must inform you that relighting a decommissioned lamp is a Form Six matter. I must also ask, quietly, how it looked. I was a girl when they went out.”'],
  guild: ['A Furnace factor', '“Someone will need glass for those towers, and oil, for ever. Hob Garrity sends his warmest regards and a price list.”'],
  loose: ['Tansy Crook', '“You did it for nothing? For nobody? Oh, we like you. If the Office ever needs looking the other way at the Weeping Stair, buy me a drink. The drink costs 150 coin.”'],
  tide: ['A woman in a wet hood', '“When you lit Candlewick there was a sound. You heard it. You have been telling yourself it was the wind.”\n\nShe has gone before you think of a reply.']
};
function spreadNews(i) { const f = S.flag[i], q = TELL[f]; S.told.push(i); const m = moved({ [f]: f === 'tide' ? 1 : 3, league: 1 }); say(q[0], `${FAC[f].name}. ${FAC[f].want}`, FACES[f], q[1] + (S.told.length === 3 ? '\n\nThat is three harbours, and the rest will hear by morning. Everyone says the same name when you ask about the next light. The Weeping Stair.' : ''), [{ t: S.told.length === 3 ? 'Then that is where we go' : 'Pass it on', s: m }]); }
function lightUp(i) {
  S.oil -= oilFor(i); S.lit.push(i); const kept = S.promise > 0, m = moved({ league: 10, guild: 5, office: -10, tide: i === 0 ? -4 : kept ? -2 : -12 }); S.coin += 80 + i * 60; G.zoom = 2.1; G.zoomT = 5.5; Snd.play('light'); burst(LIGHTS[i].x, 26, LIGHTS[i].z, 60, [0xffe28a, 0xfff1d6, 0xff8d72], 24, 20, 1.2); news(`${LIGHTS[i].name} is burning again.`);
  const T = ['The wick takes. A clean white bar of light swings out over the water and the Murk lifts off it like a startled cat.\n\nThen something out there screams. It sounds nothing like a cat, and nothing like an eel. Nobody on deck mentions it.\n\nThe harbours should hear that a light is burning. Tell three of them.', 'The light comes round, and catches a sleeping mat behind the lamp, a cup, and a boy of about ten with his hands over his eyes.\n\n“Turn it down,” he says. “Please. My name’s Pim. I live out there. You’ve just put a light in my mum’s kitchen.”\n\nHe comes from beyond Nine Widows. You could take him home. He asks if you would keep the lamp shaded on the way in.', kept ? 'You burned it low for an hour first, as promised. Out in the Murk a line of small boats moved off, unhurried, towing their washing.\n\nThen all four bells answered the light at once.' : 'All four bells answer the light at once. In Saint Anchovy they will think it is a wedding.', kept ? 'The mended lens throws a beam with three thin cracks in it, like a hand held up. You waited for the last of the boats to clear. Someone aboard one of them waved.\n\nOnly Gullmarrow is dark now.' : 'The mended lens throws a beam with three thin cracks in it, like a hand held up. The eels go somewhere else to be eels.\n\nOnly Gullmarrow is dark now.', ''][i];
  if (i === 1) S.pim = 1; save(1); setTimeout(() => i === 4 ? ending() : say(LIGHTS[i].name, `Relit. ${80 + i * 60} coin in thanks. ${m}`, null, T, [{ t: i === 1 ? 'Bring him aboard' : 'Aye' }]), i === 4 ? 3800 : 4200);
}
function pimHome() {
  const dark = !S.bright; S.pim = 2; const m = moved({ tide: dark ? 12 : 6 });
  say('Sill Varrow', 'Speaks for the Undertide', FACES.tide, `${dark ? '“You came in dark. Thank you. Most people do not think of it.”' : '“You came in with it blazing. Well. You came.”'}\n\nPim is already halfway down the ladder to a boat you hadn’t seen. There are a great many boats you hadn’t seen.\n\n“Four hundred of us, Captain. When the lamps went out we moved into the quiet. Every light you raise is a street we have to leave.”`, [{ t: 'I didn’t know', s: m }]);
  say('Sill Varrow', '', FACES.tide, '“I am not asking you to stop. I am asking for warning. Burn each lamp low for an hour before you raise it, and let us move first.”', [
    { t: 'You have my word', s: 'Undertide +15, League −5. Each light now takes 14 flasks, and they will remember it', f: () => { S.promise = 1; moved({ tide: 15, league: -5 }); news('The Undertide have a promise from a captain.'); Snd.play('good'); save(1); } },
    { t: 'The lights can’t wait', s: 'League +8, Undertide −8. Each light still takes 10 flasks', f: () => { S.promise = -1; moved({ league: 8, tide: -8 }); save(1); } }]);
}
function ending() {
  const fin = (e, t) => { S.end = e; save(1); const r = [['Days at sea', Math.floor(S.day) + 1], ['Ships and eels beaten', S.st.sunk], ['Earned in trade', S.st.earned], ['Islands held', owned().length], ['Times fished out', S.st.lost], ['Still owed to the Office', S.debt]]; say('The Marrow Sea', { free: 'Broad day', keeper: 'Under new management', turn: 'The turning', dark: 'The kind dark' }[e], null, t, [{ t: 'Keep sailing', f: () => { if (!S.war) startWar(); } }], `<table style="margin-top:12px">${r.map(q => `<tr><td>${q[0]}</td><td>${q[1]}</td></tr>`).join('')}</table>`); };
  const lit = S.lit.includes(4), c = lit ? [
    { t: 'Drop the keys in the sea', s: 'No locks. Anyone may tend a lamp', f: () => { moved({ league: 20 }); fin('free', 'The keys make a very small splash.\n\nWithin the month there are lamp-tenders nobody appointed, on a rota nobody can find the author of. It works badly, and it keeps working. Pennywhistle names a plank after you. The third one.'); } },
    { t: 'Keep the keys', s: 'You relit them. You will mind them', f: () => { S.coin += 1000; fin('keeper', 'You hang the ring on the hook by your bunk, and the harbours send you 1,000 coin for oil and trouble.\n\nThe lights never fail on your watch. But on calm nights the keys knock together, and it sounds a little like someone counting.'); } }] : [];
  if (lit) { const ok = S.promise > 0 && std('league') >= 40 && std('tide') >= 40; c.push({ t: 'Take turns', s: ok ? 'Four days of light, four days of dark, for everyone' : 'Needs your promise kept, and 40 standing with both League and Undertide', f: () => { if (!ok) { Snd.play('no'); toast('Not enough people trust you to make it work'); setTimeout(ending, 400); return; } fin('turn', 'You give Oriel two keys and Sill Varrow two, and keep the last to break ties.\n\nFour days bright, four days dark. The first turning is a shambles. By the third, people are setting their weddings by it. Pim learns to like mornings, in moderation.'); } }); }
  say('Oriel Tamsin', 'Rowed out all this way', PORTS[0].face, 'The first light burns, and every tower on the Marrow Sea is answering it. Oriel holds out the ring with all five keys on it.\n\n“Somebody has to look after these. The Office said that too, once. So tell me what you want done with them.”', c); G.fin = fin;
}
function kindDark() { S.end = 'dark'; const m = moved({ tide: 25, league: -10 }); save(1); news('Gullmarrow was left dark, on purpose.'); say('The Marrow Sea', 'The kind dark', FACES.tide, `You hold the match until it burns your fingers, and then you put it away.\n\nFour lights are plenty to sail by. The rest of the water stays grey and quiet, and four hundred people sleep in. Oriel does not speak to you for a week. Then she sends a cake.\n\n${m}.`, [{ t: 'Keep sailing', f: () => { if (!S.war) startWar(); } }]); }
function lookAct() {
  if (G.foot) return footAct(); if (G.dead) return null; const N = Math.hypot;
  for (let i = 0; i < PORTS.length; i++) if (N(P.x - PORTS[i].dx, P.z - PORTS[i].dz) < 19) { const c = S.fort[i].clear; if (G.raid && G.raid.i === 100 + i || c === 1) return null; if (c === 2) return { t: `Raise your flag at ${PORTS[i].name}`, f: () => flagPort(i) }; if (!portOpen(i)) return { t: `Nobody answers at ${PORTS[i].name}`, f: () => { Snd.play('no'); toast('Shutters close as you come near. Someone would have to vouch for you first.', 4000); } }; const bad = std(S.flag[i]) <= -50; return bad && S.bright ? { t: `Shade the lamp to slip into ${PORTS[i].name}`, f: lampToggle } : { t: `${bad ? 'Slip into' : 'Dock at'} ${PORTS[i].name}`, f: () => dock(i) }; }
  for (const s of G.ships) if (s.state === 'struck' && N(s.x - P.x, s.z - P.z) < 19) return { t: `Board ${s.name}`, f: () => board(s) };
  for (let i = 0; i < HOLDS.length; i++) if (N(P.x - HOLDS[i].dx, P.z - HOLDS[i].dz) < 19 && S.hold[i].clear !== 1 && !(G.raid && G.raid.i === i)) return { t: mine(i) ? `Dock at ${HOLDS[i].name}` : S.hold[i].clear === 2 ? `Storm ${HOLDS[i].name}` : `Call at ${HOLDS[i].name}`, f: () => holdAct(i) };
  if (!S.end && S.lit.includes(4) && !(G.zoomT > 0) && N(P.x - LIGHTS[4].x, P.z - LIGHTS[4].z) < 60) return { t: 'Talk to Oriel about the keys', f: ending };
  if (!S.end) for (let i = 0; i < 5; i++) if (!S.lit.includes(i) && N(P.x - LIGHTS[i].x, P.z - LIGHTS[i].z) < LIGHTS[i].R + 24) {
    const o = oilFor(i), oil = { t: S.oil >= o ? 'Light the lamp' : `Needs ${o} flasks of oil`, f: () => S.oil >= o ? lightUp(i) : (Snd.play('no'), toast('Harbours sell lamp oil at 3 coin a flask')) };
    if (i === 1) { if (!S.lit.includes(0)) return null; return !S.stair && G.fightT > 0 ? { t: 'Lose the guard ships first', f: () => { Snd.play('no'); toast('Shade the lamp and get clear, or beat all three', 3000); } } : { t: S.stair ? 'Go ashore' : 'Slip ashore', f: () => startFoot(ISLES.find(s => s.kind === 'light' && s.i === 1), 'stair') }; }
    if (i === 2 && !(S.bells && S.bells.done)) return G.listen ? null : { t: 'Listen to the bells', f: listen }; if (i === 3 && S.shards.length < 3) return { t: `Lens pieces: ${S.shards.length} of 3`, f: () => toast('The missing pieces glow in the Murk around the island') };
    if (i === 4) { if (S.lit.length < 4) return { t: 'Sealed until four lights burn', f: () => Snd.play('no') }; if (!S.quench) return null; if (std('tide') >= 50) return { t: 'Stand at the last lamp', f: () => say('Gullmarrow Light', 'The match is in your hand', null, 'Behind you, the harbours are waiting for morning. In front of you, very quietly, so are four hundred other people.', [{ t: 'Light it', s: S.oil >= o ? `Takes ${o} flasks of oil` : `You need ${o} flasks of oil first`, f: oil.f }, { t: 'Leave it dark', s: 'Four lights are enough. The Undertide keep their home', f: kindDark }, { t: 'Not yet' }]) }; } return oil;
  }
  { const b = G.ships.find(s => s.state === 'wait'); if (b && N(b.x - P.x, b.z - P.z) < 30) return { t: 'Hail the Due Process', f: meetBarge }; }
  if (G.enc && N(G.enc.x - P.x, G.enc.z - P.z) < 24) return { t: `Hail: ${ENC[G.enc.i].who}`, f: hail }; { const w = wreckBy(); if (w !== false && w >= 0) return { t: 'Search the wreck', f: () => searchWreck(w) }; }
  const l = P.v < 14 && !G.fightT && !G.boss && landable(); return l ? { t: `Row ashore: ${l.name}`, f: () => startFoot(l, 'walk') } : null;
}
function listen() { if (!S.bells) { const o = [0, 1, 2, 3]; for (let i = 3; i; i--) { const j = R() * (i + 1) | 0;[o[i], o[j]] = [o[j], o[i]]; } S.bells = { o, n: 0, done: 0 }; } S.bells.n = 0; G.listen = { i: -1, t: .6 }; G.zoom = 2.1; G.zoomT = 6; }
function stepQuests(dt) {
  if (G.listen) { const L = G.listen; if ((L.t -= dt) < 0) { L.i++; L.t = 1; if (L.i > 3) { G.listen = null; toast(`Sail past them in order: ${S.bells.o.map(b => BELLS[b].name).join(', ')}`, 6000); } else { const b = S.bells.o[L.i]; Snd.bell(BELLS[b].f); bellObjs[b].ring = 1; toast(`The ${BELLS[b].name} bell`, 900); } } }
  let inB = -1; BELLS.forEach((b, i) => { const o = bellObjs[i], g = o.g; o.ring = Math.max(0, (o.ring || 0) - dt * .9); o.gl.scale.setScalar(16 + o.ring * 34); g.position.y = waveH(g.position.x, g.position.z, U.uT.value); g.rotation.z = Math.sin(U.uT.value * 9) * .2 * o.ring; if (Math.hypot(P.x - g.position.x, P.z - g.position.z) < 10) inB = i; });
  if (inB >= 0 && inB !== G.bellIn) { Snd.bell(BELLS[inB].f); bellObjs[inB].ring = 1; const q = S.bells; if (q && !q.done && !G.listen) { if (q.o[q.n] === inB) { q.n++; if (q.n === 4) { q.done = 1; Snd.play('good'); toast(S.promise > 0 ? 'The tower door opens. Out in the Murk, boats are already moving.' : 'The tower door swings open. Bellmouth will take the oil.', 4000); save(); } else toast(`Right. ${4 - q.n} to go.`); } else { q.n = q.o[0] === inB ? 1 : 0; toast('Wrong bell. The order starts over.'); Snd.play('no'); } } } G.bellIn = inB;
  shardObjs.forEach((g, i) => { g.visible = S.lit.includes(0) && !S.shards.includes(i); g.rotation.y += dt; g.position.y = 3.4 + Math.sin(U.uT.value * 2 + i) * .6; if (g.visible && Math.hypot(P.x - g.position.x, P.z - g.position.z) < 9) { S.shards.push(i); Snd.play('good'); burst(g.position.x, 3, g.position.z, 20, [0xa8fff0, 0x4fd6bd], 10, 12); toast(S.shards.length < 3 ? `A piece of the lens. ${3 - S.shards.length} still out there.` : 'That is all of the lens. Take it to Thornlight.', 3600); save(); } });
  if (!G.boss && !S.quench && S.lit.length === 4 && !G.dead && Math.hypot(P.x - LIGHTS[4].x, P.z - LIGHTS[4].z) < 125) { [...G.ships].forEach(s => { if (!s.mine) removeShip(s); }); let a = Math.atan2(P.x - LIGHTS[4].x, P.z - LIGHTS[4].z) + 1; G.boss = spawn('snuffer', LIGHTS[4].x + Math.sin(a) * 62, LIGHTS[4].z + Math.cos(a) * 62, { tag: 'boss', load: 3, seenT: 99 }); G.zoom = 1.3; const al = FACS.filter(f => f !== 'office' && std(f) >= 50); al.forEach((f, i) => { const s = spawn(FAC[f].kinds[0], P.x + 26 + i * 12, P.z + 26, { mine: 2, fac: f, slot: i }); s.max = s.hp = s.max * 1.8; }); if (al.length) setTimeout(() => toast(`${al.map(f => FAC[f].name).join(' and ')} ships have come to stand with you`, 5000), 300); say('Sable Quench', 'Auditor-General of the Candle Office', FACES.quench, '“Four lamps lit without a permit. Do you know what light is, Captain? It is people seeing that they can manage without us.”\n\nBehind you something the size of a street lets go of its moorings. It carries a brass bell for putting out lighthouses.', [{ t: 'Load everything' }]); }
}

// ---- docking ----
function tieUp(x, z) { P.v = 0; if (S.day - S.docked > .5) cheer(2); S.docked = S.day; if (S.course && Math.hypot(S.course.x - x, S.course.z - z) < 5) S.course = null; G.shots = []; Snd.play('good'); for (const s of [...G.ships]) if (!s.tag && !s.mine) removeShip(s); G.ships.forEach(s => { if (s.ref) s.ref.hp = Math.max(1, s.hp); }); }
function dock(i) {
  const p = PORTS[i]; tieUp(p.dx, p.dz); S.last = i; note(i); makeBoard(i); let msg = ''; visited(100 + i); if (warOn() && S.war.fallen && S.war.fallen === S.flag[i] && std(S.flag[i]) < 15) { const c = Math.min(15, S.coin); S.coin -= c; if (c) msg += `${c} coin in harbour dues first. `; }
  for (const j of S.jobs.filter(j => j.to === i && (j.type === 'haul' || j.type === 'supply' && S.cargo[j.k] >= j.n))) { S.jobs = S.jobs.filter(q => q !== j); if (j.type === 'supply') { S.cargo[j.k] -= j.n; S.stock[i][j.k] += j.n; } S.coin += j.pay; likes(i, 15); msg += `${j.pay} coin. ${moved({ [j.fac || 'league']: 5 })}. `; }
  if (msg) { Snd.play('coin'); setTimeout(() => toast((msg.includes('standing') || !msg.includes('dues') ? 'Delivered. ' : '') + msg, 4000), 300); }
  openPort(i); save(1); if (S.pages.length === 6 && !S.secret && i === 0) confront(); else if (i >= 8) outerDock(i); else if (S.pim === 1 && i === 6) pimHome(); else if (S.lit.includes(0) && !S.lit.includes(1) && S.told.length < 3 && !S.told.includes(i)) spreadNews(i); errands(i);
}
function castOff() { if (G.foot) { closeSheet(); Snd.play('tap'); return; } const p = PORTS[G.port]; closeSheet(); Snd.play('tap'); P.x = p.dx + dirX(p.dock) * 6; P.z = p.dz + dirZ(p.dock) * 6; P.a = p.dock; P.v = 6; S.met = 1; musterFleet(); save(1); }
function leaveBase() { const h = HOLDS[G.base]; if (built(G.base, 'garden')) S.fed = S.day + 5; closeSheet(); Snd.play('tap'); P.x = h.dx + dirX(h.dock) * 6; P.z = h.dz + dirZ(h.dock) * 6; P.a = h.dock; P.v = 6; musterFleet(); save(1); }

// ---- input ----
const keys = {}, stick = { on: false, id: null, x: 0, y: 0, dx: 0, dy: 0 };
function dropStick() { stick.on = false; stick.dx = stick.dy = 0; $('stick').hidden = true; for (const k in keys) keys[k] = false; }
canvas.addEventListener('pointerdown', e => {
  if (paused()) return; if (e.pointerType === 'mouse') { if (G.foot) return footThrow(); const q = ground(e.clientX, e.clientY); if (q) shoot(q.x, q.z); return; }
  if (stick.on) return; Object.assign(stick, { on: true, id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0 }); try { canvas.setPointerCapture(e.pointerId); } catch { } const s = $('stick'); s.hidden = false; s.style.left = e.clientX + 'px'; s.style.top = e.clientY + 'px'; s.firstElementChild.style.transform = '';
});
canvas.addEventListener('pointermove', e => { if (!stick.on || e.pointerId !== stick.id) return; let x = e.clientX - stick.x, y = e.clientY - stick.y; const l = Math.hypot(x, y), m = 50; if (l > m) { x *= m / l; y *= m / l; } stick.dx = x / m; stick.dy = y / m; $('stick').firstElementChild.style.transform = `translate(${x}px,${y}px)`; });
for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) canvas.addEventListener(n, e => { if (stick.on && e.pointerId === stick.id) dropStick(); });
const ray = new T3.Raycaster(), plane = new T3.Plane(new T3.Vector3(0, 1, 0), 0);
function ground(x, y) { ray.setFromCamera({ x: x / innerWidth * 2 - 1, y: 1 - y / innerHeight * 2 }, camera); return ray.ray.intersectPlane(plane, new T3.Vector3()); }
addEventListener('keydown', e => {
  const k = e.key.toLowerCase(); if (e.metaKey || e.ctrlKey || e.altKey) return; if (G.mode !== 'sea') return;
  if (paused()) { if (k === 'escape') { if (!$('modal').hidden) { const b = $('modal').querySelector('.ch button'); if (b.textContent === 'Back to the helm') b.click(); } else if (G.port >= 0) castOff(); else if (G.base >= 0) leaveBase(); else closeSheet(); } else if (k === 'm' && G.chart || k === 'j' && G.log) closeSheet(); return; }
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault(); keys[k] = true; if (e.repeat) return;
  if (k === 'shift') surge(); if (k === 'l') lampToggle(); if (k === 'e' || k === 'enter') doAct(); if (k === 'm') openChart(); if (k === 'j') openLog(); if (k === 'o') openOrders(); if (k === 'escape') openMenu();
});
addEventListener('keyup', e => { keys[e.key.toLowerCase()] = false; }); addEventListener('blur', dropStick);
function doAct() { if (!paused() && G.act) { G.act.f(); } }
const press = (id, f) => { const b = $(id); b.addEventListener('pointerdown', e => { e.preventDefault(); f(); }); b.addEventListener('click', e => { if (e.detail === 0) f(); }); };
let holdFire = false; press('bfire', () => { holdFire = true; shoot(); }); for (const n of ['pointerup', 'pointercancel', 'pointerleave']) $('bfire').addEventListener(n, () => { holdFire = false; });
press('bsurge', surge); press('blamp', lampToggle); $('act').onclick = doAct; $('bchart').onclick = $('goal').onclick = () => { if (!paused()) openChart(); }; $('bmenu').onclick = () => { if (!paused()) openMenu(); }; $('blog').onclick = () => { if (!paused()) openLog(); }; $('border').onclick = () => { if (!paused()) openOrders(); };
$('hud').querySelectorAll('button').forEach(b => { b.tabIndex = -1; });
for (const n of ['gesturestart', 'contextmenu', 'dblclick']) document.addEventListener(n, e => { if (e.target.tagName !== 'TEXTAREA') e.preventDefault(); });

// ---- start ----
function clearSea() { endFoot(); if (G.enc) { scene.remove(G.enc.g); G.enc = null; } [...G.ships].forEach(removeShip); G.crates.forEach(c => scene.remove(c.g)); Object.assign(G, { ask: [], waveT: 14, ships: [], eels: [], shots: [], crates: [], boss: null, dead: 0, snuffT: 0, kick: null, water: waterAt(S.x, S.z), listen: null, port: -1, base: -1, chart: false, log: false, raid: null, fightT: 0, murk: false, spawnT: 1, fireT: 0, surgeT: 0, surge: 0, zoom: 1, zoomT: 0 }); }
function begin(d) { clearSea(); S = d; G.water = waterAt(S.x, S.z); P.x = S.x; P.z = S.z; P.a = S.a; P.v = 0; S.hull = Math.max(1, S.hull); refit(); drawFlags(); HOLDS.forEach((h, i) => drawHold(i)); musterFleet(); $('sheet').hidden = true; G.mode = 'sea'; document.body.className = ''; Snd.start(); if (document.activeElement) document.activeElement.blur(); if (S.end && !S.war) startWar(1); }
function askNew() { say('How rough a sea?', 'You can change this later in the Menu', null, '', DIFF.map((d, i) => ({ t: d.n, s: d.s, f: () => newGame(i) })).sort((a, b) => 0)); }
function newGame(diff = 1) {
  const f = fresh(); f.diff = diff; f.debt = 3000; for (let i = 0; i < 6; i++) { S = f; newConvoy(); } f.conv.forEach(c => { const p = PORTS[c.a], q = PORTS[c.b], k = R() * .7; c.x = lerp(p.dx, q.dx, k); c.z = lerp(p.dz, q.dz, k); });
  begin(f); save(1);
  say('Oriel Tamsin', 'Last keeper of the harbour lamp', PORTS[0].face, '“You came. Good. That grey stuff past the harbour mouth is the Murk. It was never there while the five great lights burned. Then the Candle Office put them out, and now they rent us the daylight.”\n\n“Candlewick Rock is the nearest. Take it 10 flasks of oil and a match.”', [{ t: 'And if the Office objects?' }]);
  say('Oriel Tamsin', '', PORTS[0].face, '“You already owe them 3,000 coin. How much worse can it get?”\n\n' + (TOUCH ? 'Drag anywhere on the sea to steer. Follow the arrow at the top left into Pennywhistle, then tap the yellow button to dock.' : 'Steer with W A S D or the arrow keys. Follow the arrow at the top left into Pennywhistle, then press E to dock.') + ' Buy oil there, and take a few crates of something cheap to sell on.', [{ t: 'Cast off' }]);
}
$('bnew').onclick = () => { Snd.start(); stored ? say('Start again?', '', null, 'Your saved voyage will be lost for good.', [{ t: 'Keep it and continue', f: () => begin(good(stored)) }, { t: 'Start a new voyage', f: askNew }]) : askNew(); };
$('bcode').onclick = () => { Snd.start(); openLoad(); };
$('bcont').onclick = () => begin(good(stored));
document.addEventListener('visibilitychange', () => { if (document.hidden) { keep(1); dropStick(); holdFire = false; Snd.el && Snd.el.pause(); Tape.tick(); Snd.ac && Snd.ac.suspend().catch(() => { }); } else if (Snd.started()) Snd.wake(); }); for (const n of ['pagehide', 'freeze', 'blur']) addEventListener(n, () => keep());
// Every few seconds by the clock, wherever you are: at sea, in a fight, in a harbour or ashore. And straight after any tap in a harbour or menu.
setInterval(keep, 3000); addEventListener('click', () => { if (inSheet() || G.foot) setTimeout(keep, 0); });
for (const n of ['touchend', 'pointerup', 'click', 'keydown']) addEventListener(n, () => { if (Snd.started()) Snd.wake(); }, true);
try { for (const k of ['music', 'fx']) if (localStorage.getItem('gullmarrow-' + k) === '0') Snd[k] = false; } catch { }

// ---- frame ----
const litR = LIGHTS.map(() => 0); let camX = 0, camZ = 0, camD = 0, hudT = 0, crewT = 0;
function steer() { let ix = stick.dx, iz = stick.dy; const K = (...a) => a.some(k => keys[k]) ? 1 : 0; ix += K('d', 'arrowright') - K('a', 'arrowleft'); iz += K('s', 'arrowdown') - K('w', 'arrowup'); return [ix, iz, Math.min(1, Math.hypot(ix, iz))]; }
function sail(dt, t) {
  const [ix, iz, m] = steer(), vmax = (19 + S.up.sail * 2.6) * (S.fed > S.day ? 1.08 : 1); let turn = 0;
  if (G.dead) { if ((G.dead -= dt) <= 0) return wreck(); }
  else if (m > .18) { const want = Math.atan2(ix, iz), df = angDiff(P.a, want); turn = clamp(df * 4, -1, 1) * (1.9 + S.up.sail * .15); P.a += turn * dt; P.v = lerp(P.v, vmax * m * (Math.abs(df) > 1.6 ? .55 : 1), dt * 1.5); } else P.v = lerp(P.v, 0, dt * .9);
  G.surge = Math.max(0, G.surge - dt); G.surgeT = Math.max(0, G.surgeT - dt); G.fireT = Math.max(0, G.fireT - dt); G.snuffT = Math.max(0, G.snuffT - dt); if (G.surge > 0) P.v = Math.max(P.v, vmax * 2.1);
  else if (P.v > vmax) P.v = lerp(P.v, vmax, dt * 3);
  const f = flowAt(P.x, P.z), fs = (has('finch') ? 18 : 12) * clamp(P.v / 12, 0, 1); G.flow = f[0] || f[1]; P.vx = Math.sin(P.a) * P.v + f[0] * fs; P.vz = Math.cos(P.a) * P.v + f[1] * fs;
  P.x = clamp(P.x + P.vx * dt, -1185, 1185); P.z = clamp(P.z + P.vz * dt, -1185, 1185); if (shoreFix(P, 4.5)) P.v *= 1 - 2.5 * dt; P.roll = lerp(P.roll || 0, -turn * .1, dt * 4);
  for (const s of G.ships) { if (s.state === 'sinking' || s.state === 'moor') continue; const dx = P.x - s.x, dz = P.z - s.z, d = Math.hypot(dx, dz), r = s.hit + 3; if (d < r) { if (s.mine) { const k = (r - d) / d; s.x -= dx * k; s.z -= dz * k; continue; } if (G.surge > 0 && s.state !== 'struck' && !(s.ram > t)) { s.ram = t + 1; hitShip(s, 20, 'me'); hurt(4); } P.x += dx / d * (r - d); P.z += dz / d * (r - d); P.v *= .96; } }
  if (keys[' '] || holdFire) shoot();
  const murk = !litAt(P.x, P.z); G.murk = murk; if (murk && S.bright && !G.snuffT) { S.oil = Math.max(0, S.oil - dt * D().oil / (S.up.lamp > 1 ? 11 : 7)); if (S.oil <= 0 && !G.dry) { G.dry = 1; toast('The lamp is dry. Eels will come. Make for a harbour!', 4000); } } if (S.oil > 0) G.dry = 0;
  if (murk && !S.toldLamp) { S.toldLamp = 1; toast('In the Murk your lamp burns oil. Tap Lamp to shade it.', 5000); } if (G.flow && !S.toldRoad && S.met) { S.toldRoad = 1; toast('A tide road. The streaks carry you their way.', 4500); }
  S.day += dt / 75; stepRealm(dt); stepRaid(dt); if (!G.fightT && !G.boss) { const w = yours().find(i => rec(i).raid && !rec(i).raid.told); if (w !== undefined) { rec(w).raid.told = 1; warnRaid(w); } } stepWar(dt); if (has('bask') && !G.fightT) S.hull = Math.min(hullMax(), S.hull + dt * .9); G.fightT = Math.max(0, G.fightT - dt);
  if (S.course && Math.hypot(P.x - S.course.x, P.z - S.course.z) < 45) S.course = null;
}
function stepShots(dt, t) {
  let n = 0, m = 0; for (let i = G.shots.length - 1; i >= 0; i--) {
    const s = G.shots[i]; s.t += dt; const q = s.t / s.T; if (q >= 1) {
      G.shots.splice(i, 1); let hit = false; const q0 = s.by && s.by.fac; for (const e of [...G.ships]) if (e !== s.by && e.state !== 'sinking' && !(s.me && e.mine) && !(s.by === 'mate' && !foe(e)) && !(q0 && !e.mine && e.fac === q0 && s.r < 10) && !(q0 && !e.mine && s.by.tag && s.by.tag !== 'camp' && s.r < 10) && Math.hypot(e.x - s.tx, e.z - s.tz) < e.hit + (s.r > 10 ? s.r : 1.5)) { hitShip(e, s.dmg, s.by); hit = true; if (s.by && s.by.kind === 'skiff') e.load += 1.5; }
      if (s.me) { for (const e of G.eels) if (Math.hypot(e.x - s.tx, e.z - s.tz) < 6.5) { e.hp -= s.dmg; hit = true; } } else if (s.dmg && Math.hypot(P.x - s.tx, P.z - s.tz) < s.r) { hurt(s.dmg); hit = true; if (s.by.kind === 'skiff' && !G.snuffT) { G.snuffT = 3; Snd.play('lamp'); toast('A wet cloth over your lamp. It’s out!', 1800); } }
      if (s.by && s.by.vent) { const dx = P.x - s.tx, dz = P.z - s.tz, d = Math.hypot(dx, dz); if (d < s.r + 5) { const a = d > 1 ? Math.atan2(dx, dz) : P.a; G.kick = { x: Math.sin(a) * 78, z: Math.cos(a) * 78 }; if (!S.tips.vent) { S.tips.vent = 1; toast('A steam vent. It will throw you further than you would think.', 3500); } } } if (s.r > 10) { burst(s.tx, 2, s.tz, 46, [0xffb84d, 0xff5d4d, 0xfff1d6], 24, 18, 1.4); Snd.play('hit'); hit = true; }
      if (!hit) { burst(s.tx, .5, s.tz, 12, [0xeafff5, 0x78dbbd, 0xffffff], 7, 17, .9); Snd.play('splash', clamp(1 - Math.hypot(P.x - s.tx, P.z - s.tz) / 100, .1, 1)); } continue;
    }
    if (n < 60) put(ballM, n++, lerp(s.x0, s.tx, q), 3 * (1 - q) + 4 * q * (1 - q) * (8 + s.T * 6), lerp(s.z0, s.tz, q), 1); if (!s.me && m < 40) { const h = waveH(s.tx, s.tz, t) + .6; put(ringM, m, s.tx, h, s.tz, s.r); put(discM, m++, s.tx, h, s.tz, s.r * q); }
  } wipe(ballM, n); wipe(ringM, m); wipe(discM, m);
  for (let i = G.crates.length - 1; i >= 0; i--) { const c = G.crates[i]; c.t += dt; c.g.position.set(c.x, waveH(c.x, c.z, t) + .4, c.z); c.g.rotation.set(Math.sin(t + i) * .2, c.t * .3, .1); if (Math.hypot(P.x - c.x, P.z - c.z) < 9) { S.coin += c.coin; Snd.play('coin'); toast(`${c.coin} coin fished out`, 1400); scene.remove(c.g); G.crates.splice(i, 1); } else if (c.t > 60) { scene.remove(c.g); G.crates.splice(i, 1); } }
}
const setT = (e, t) => { if (e.textContent !== t) e.textContent = t; }, setW = (id, v, t) => { const e = $(id); e.firstElementChild.style.width = clamp(v, 0, 1) * 100 + '%'; setT(e.lastElementChild, t); };
function hud(t) {
  const F = G.foot; document.body.classList.toggle('foot', !!F); if (F) setW('hullbar', F.nerve / 100, `Nerve ${Math.ceil(F.nerve)}`); else setW('hullbar', S.hull / hullMax(), `Hull ${Math.ceil(S.hull)}`); setW('oilbar', S.oil / OILMAX, `Oil ${Math.floor(S.oil)}`); setT($('purse'), S.heat > 8 ? `Hull heat ${Math.round(S.heat)}%` : `${S.coin} coin, ${holdUsed()}/${holdMax()} crates`);
  let g = F ? (F.mode === 'stair' ? { x: F.s.x, z: F.s.z, t: 'Climb to the lamp without being caught' } : F.mode === 'storm' ? { x: F.s.x, z: F.s.z, t: `Break their nerve, ${F.foes.length} left` } : { x: F.s.x + F.boat.x, z: F.s.z + F.boat.z, t: F.s.name }) : target(); $('goal').hidden = !g; if (g) { const px = F ? F.s.x + F.x : P.x, pz = F ? F.s.z + F.z : P.z, dx = g.x - px, dz = g.z - pz, l = Math.round(Math.hypot(dx, dz) / 10); setT($('goal').lastElementChild, `${g.t}${!F && l > 3 ? `, ${l} cables` : ''}`); $('goal').firstElementChild.style.transform = `rotate(${Math.atan2(dx, -dz)}rad)`; }
  const a = F ? F.foes.filter(f => f.nerve > 0 && near(f, F, 15))[0] : aimed(), ok = a && !F && !a.eel && !foe(a) && !a.angry; $('target').hidden = !a; if (a) { setT($('target').firstElementChild, F ? 'Guard’s nerve' : a.eel ? a.name : `${a.name}, ${a.civil ? FAC[a.fac].name + ' trader' : KNAME[a.kind].replace('Office', a.fac === 'office' ? 'Office' : FAC[a.fac].name).toLowerCase().replace('office', 'Office').replace('league', 'League').replace('guild', 'Guild').replace('undertide', 'Undertide')}${ok ? ', at peace' : ''}`); $('target').querySelector('b').style.width = clamp(F ? a.nerve / 30 : a.hp / a.max, 0, 1) * 100 + '%'; }
  aimM.visible = !!a && !F; if (a && !F) { aimM.position.set(a.x, waveH(a.x, a.z, t) + .9, a.z); aimM.rotation.y = t; aimM.scale.setScalar(a.hit * 1.5); aimM.material.color.set(ok ? 0xfff1d6 : 0xffe28a); }
  document.body.classList.toggle('busy', inSheet()); G.act = lookAct(); $('act').hidden = !G.act; if (G.act) setT($('act'), G.act.t); $('border').hidden = !!F || !S.fleet.some(f => f.post === 'with'); if (S.fleet.length) setT($('border'), 'Orders: ' + ORDERS.find(o => o.id === S.order).n.toLowerCase());
  $('blamp').classList.toggle('on', !!S.bright && (F || S.oil > 0 && !G.snuffT)); setT($('blamp').lastElementChild, S.bright ? 'Bright' : 'Shaded'); setT($('bfire').lastElementChild, F ? 'Throw' : 'Fire'); setT($('bsurge').lastElementChild, F ? 'Shout' : 'Surge'); $('bsurge').classList.toggle('wait', F ? F.shout > 0 : G.surgeT > 0); $('bfire').classList.toggle('wait', F ? F.thr > 0 : G.fireT > 0);
}
function lights(dt, t) {
  const u = U.uL.value, title = G.mode === 'title', lampOn = S.bright && S.oil > 0 && !G.snuffT, want = title ? 0 : G.dead ? 14 : lampOn ? LAMP[S.up.lamp] : G.water === 'hush' ? 44 : 25; G.lr = lerp(G.lr || 30, want, Math.min(1, dt * 3)); const F = G.foot; u[0].set(F ? F.s.x + F.x : P.x, F ? F.s.z + F.z : P.z, F ? (S.bright ? 21 : 13) : G.lr + (lampOn ? Math.sin(t * 7) * .5 : 0));
  LIGHTS.forEach((l, i) => { const on = S.lit.includes(i), w = lightR(i); litR[i] = on ? lerp(litR[i], w, Math.min(1, dt * .9)) : 0; u[1 + i].set(l.x, l.z, litR[i]); const q = towers[i]; if (!q) return; q.on.visible = on; q.beam.rotation.y = t * .5 + i; });
  { const l = nearLamps(U.uF.value.x, U.uF.value.y); for (let i = 0; i < 9; i++) u[i < 8 ? 6 + i : 15].set(l[i][0], l[i][1], title && l[i][2] === 125 ? 118 : l[i][2]); }
  u[14].set(G.boss ? G.boss.x : 0, G.boss ? G.boss.z : 0, G.boss ? 40 : 0);
  if (P.mesh) { P.mesh.userData.gl.material.opacity = lampOn ? .85 : .3; P.mesh.userData.gl.scale.setScalar(lampOn ? 13 + Math.sin(t * 9) * .6 : 5); }
}
function view(dt, t) {
  const asp = camera.aspect;
  if (G.mode === 'title') {
    const a = 2.62 + Math.sin(t * .08) * .1; P.x = 10; P.z = 380; P.a = 2.15 + Math.sin(t * .3) * .04; P.v = 7; const d = asp < 1 ? 64 : 47; camera.position.set(P.x + Math.sin(a) * d * .45 + (asp < 1 ? 0 : 10), asp < 1 ? 24 : 15, P.z - Math.cos(a) * d + 0); camera.lookAt(P.x + (asp < 1 ? -1 : -13), asp < 1 ? -3 : 9, P.z); U.uF.value.set(P.x, P.z); U.uFade.value.set(80, 165); sea.position.set(P.x, 0, P.z); return;
  }
  if (G.foot) { const F = G.foot, d = clamp(30 / (.728 * asp), 46, 74); if (!camD) { camD = d; camX = F.s.x + F.x; camZ = F.s.z + F.z; } camD = lerp(camD, d, Math.min(1, dt * 3)); camX = lerp(camX, F.s.x + F.x, Math.min(1, dt * 6)); camZ = lerp(camZ, F.s.z + F.z + (asp < 1 ? 3 : 0) + (inSheet() && innerWidth < 800 ? 14 : 0), Math.min(1, dt * 6)); const y = F.me.y || 2; F.cy = lerp(F.cy ?? y, y, Math.min(1, dt * 4)); camera.position.set(camX, F.cy + camD * .74, camZ + camD * .67); camera.lookAt(camX, F.cy, camZ); U.uF.value.set(camX, camZ); U.uFade.value.set(150, 226); sea.scale.set(1, 1, 1); sea.position.set(Math.round(camX / 5) * 5, 0, Math.round(camZ / 5) * 5); return; }
  if (G.zoomT > 0) { if ((G.zoomT -= dt) <= 0) G.zoom = 1; } else G.zoom = G.boss ? 1.3 : 1;
  const base = G.base >= 0, port = G.port >= 0 || base; let d = clamp(64 / (.728 * asp), 118, 172) * (port ? .72 : G.zoom); if (!camD) { camD = d; camX = P.x; camZ = P.z; } camD = lerp(camD, d, Math.min(1, dt * 2)); if (Math.hypot(camX - P.x, camZ - P.z) > 120) { camX = P.x; camZ = P.z; }
  let tx = P.x + P.vx * .55, tz = P.z + P.vz * .4 + (asp < 1 ? 5 : 0); if (port) { const p = base ? HOLDS[G.base] : PORTS[G.port]; tx = lerp(p.x, p.dx, .45); tz = lerp(p.z, p.dz, .45); if (innerWidth >= 800) tx += 470 / innerWidth * camD * .36 * asp; else tz += camD * .33; } camX = lerp(camX, tx, Math.min(1, dt * 3)); camZ = lerp(camZ, tz, Math.min(1, dt * 3));
  G.shake = Math.max(0, G.shake - dt * 1.6); const sh = G.shake * G.shake * 2.4, sx = Math.sin(t * 61) * sh, sz = Math.cos(t * 53) * sh; camera.position.set(camX + sx, camD * .79, camZ + camD * .613 + sz); camera.lookAt(camX + sx, 0, camZ + sz); const f = Math.max(1, camD / 172); U.uF.value.set(camX, camZ); U.uFade.value.set(150 * f, 226 * f); sea.scale.set(f, 1, f); sea.position.set(Math.round(camX / 5) * 5, 0, Math.round(camZ / 5) * 5);
}
function frame(dt) {
  const t = U.uT.value += dt;
  if (G.mode === 'sea' && !paused() && G.foot) stepFoot(dt); else if (G.mode === 'sea' && !paused()) { sail(dt, t); direct(dt); for (const s of [...G.ships]) think(s, dt); stepEels(dt, t); stepQuests(dt); stepWater(dt, t); stepShots(dt, t); }
  if (P.mesh) { P.sinkT = G.dead ? 2.6 - G.dead : 0; poseShip(P, (paused() || G.foot) && G.mode !== 'title' ? 0 : dt, t); } if (G.foot) poseFoot(t); for (const s of G.ships) if (s.mesh.parent) poseShip(s, paused() || G.foot ? 0 : dt, t);
  showFloats(t); lights(dt, t); stepPools(dt); view(dt, t); showIsles(U.uF.value.x, U.uF.value.y); strew(U.uF.value.x, U.uF.value.y); stepAir(dt, U.uF.value.x, U.uF.value.y); if (G.mode === 'sea') { hud(t); Snd.mood = G.port >= 0 || G.base >= 0 || G.foot && G.foot.s.kind === 'port' ? 'port' : G.fightT > 0 ? 'fight' : 'sea'; }
  renderer.render(scene, camera);
}
let last = 0, manual = false, slow = 0; function loop(n) {
  requestAnimationFrame(loop); if (manual) return; const ms = n - last; if (ms < 200) slow = slow * .97 + ms * .03; if (slow > 27 && maxDpr > 1) { maxDpr -= .5; slow = 16; resize(); } // ease the load on slower phones
  const dt = Math.min(.05, (n - last) / 1000 || .016); last = n; frame(dt); }
S.x = 10; S.z = 380; refit(); drawFlags(); showCont(); requestAnimationFrame(loop);
{ const h = window.claude && window.claude.hot; if (h && h.snapshot) h.snapshot(() => G.mode === 'sea' ? { save: JSON.parse(packed()) } : {}); const go = d => { const s = d && good(d.save); if (s && G.mode === 'title') begin(s); }; if (h && h.ready) h.ready(go); }
