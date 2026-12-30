// Panels, talk, chart and portraits. Game rules live in game.js.
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const TOUCH = matchMedia('(pointer:coarse)').matches;

function portrait(f) {
  const hat = { none: `<path d="M27 44c-3-26 49-30 47 0-6-14-34-18-47 0z" fill="${f.hair}"/>`, bun: `<circle cx="50" cy="15" r="10" fill="${f.hair}"/><path d="M26 48c-3-32 51-32 48 0-7-16-38-20-48 0z" fill="${f.hair}"/>`, cap: `<path d="M25 40c0-28 50-28 50 0z" fill="${f.coat}"/><path d="M20 40h50v6H20z" fill="#1d0d24" opacity=".55"/>`, brim: `<path d="M32 32c2-22 34-22 36 0z" fill="#2b1236"/><path d="M12 36c20-9 56-9 76 0-18 7-58 7-76 0z" fill="#2b1236"/><path d="M32 32h36v-5H32z" fill="${f.coat}"/>`, hood: `<path d="M18 92C12 40 28 10 50 10s38 30 32 82l-14-8c8-34 2-52-18-52S24 50 32 84z" fill="${f.coat}"/>` }[f.hat];
  return `<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M0 0h100v100H0z" fill="${f.bg}"/>${f.hat === 'none' || f.hat === 'brim' ? `<path d="M26 40h48l4 34H22z" fill="${f.hair}"/>` : ''}<path d="M12 100c0-22 18-28 38-28s38 6 38 28z" fill="${f.coat}"/><path d="M41 62h18v14c-6 6-12 6-18 0z" fill="${f.skin}"/><path d="M50 72c4 0 7-1 9-3v6c-6 6-12 6-18 0v-6c2 2 5 3 9 3z" fill="#1d0d24" opacity=".25"/><path d="M29 44c0-30 42-30 42 0 0 20-10 28-21 28S29 64 29 44z" fill="${f.skin}"/><path d="M52 24c18 0 19 12 19 20 0 20-10 28-21 28 12-8 14-28 2-48z" fill="#1d0d24" opacity=".14"/>${f.beard ? `<path d="M30 50c3 8 11 5 20 5s17 3 20-5c1 18-8 30-20 30S29 68 30 50z" fill="${f.hair}"/>` : ''}<path d="M44 62c4 3 8 3 12 0" stroke="#1d0d24" stroke-width="2.6" fill="none" stroke-linecap="round"/><circle cx="41" cy="46" r="2.7" fill="#1d0d24"/><circle cx="59" cy="46" r="2.7" fill="#1d0d24"/><path d="M50 46l-3 9h5" fill="none" stroke="#1d0d24" stroke-opacity=".5" stroke-width="2"/>${f.specs ? '<g fill="#fff" fill-opacity=".25" stroke="#1d0d24" stroke-width="2"><circle cx="41" cy="46" r="7"/><circle cx="59" cy="46" r="7"/></g>' : ''}${hat}</svg>`;
}
const FACES = {
  quench: { skin: '#e9dcd6', hair: '#c9cbd6', hat: 'brim', bg: '#8a8ea6', coat: '#d9dbe6', specs: 1 },
  office: { skin: '#e8b48f', hair: '#3b3550', hat: 'cap', bg: '#8a8ea6', coat: '#3b3550' },
  league: { skin: '#5f3b2b', hair: '#1d0d24', hat: 'cap', bg: '#ff8d72', coat: '#ff5d4d' },
  guild: { skin: '#d98f6c', hair: '#c4472f', hat: 'none', bg: '#ffb84d', coat: '#3a3a55', specs: 1 },
  tide: { skin: '#e9d3cf', hair: '#4d3a78', hat: 'hood', bg: '#b98cff', coat: '#35205c' },
  loose: { skin: '#a8714e', hair: '#9c3d2a', hat: 'none', bg: '#ffb84d', coat: '#274438', beard: 1 },
  hauler: { skin: '#f0c3a0', hair: '#c76b3a', hat: 'brim', bg: '#8fd8c8', coat: '#f0b04a' }
};

// ---- talk ----
const talkQ = [];
function say(who, role, face, text, choices, extra = '', after) { talkQ.push({ who, role, face, text, choices: choices || [{ t: 'Aye' }], extra, after }); if ($('modal').hidden) nextTalk(); }
function nextTalk() {
  const q = talkQ.shift(), m = $('modal'); if (!q) { m.hidden = true; return; } m.hidden = false; dropStick();
  m.innerHTML = `<section role="dialog" aria-modal="true" aria-label="${esc(q.who)}"><div class="who">${q.face ? portrait(q.face) : ''}<div><h2>${esc(q.who)}</h2><p>${esc(q.role || '')}</p></div></div><p class="txt">${esc(q.text)}</p>${q.extra}<div class="ch">${q.choices.map((c, i) => `<button data-i="${i}">${esc(c.t)}${c.s ? `<small>${esc(c.s)}</small>` : ''}</button>`).join('')}</div></section>`;
  m.querySelectorAll('.ch button').forEach(b => b.onclick = () => { const c = q.choices[b.dataset.i]; Snd.play('tap'); if (c.stay) c.f && c.f(m); if (!c.stay) { m.hidden = true; const wait = talkQ.splice(0); c.f && c.f(); talkQ.push(...wait); if (m.hidden) nextTalk(); } });
  m.querySelector('.ch button').focus({ preventScroll: true }); q.after && q.after(m);
}
let toastT; function toast(t, ms = 2800) { const e = $('toast'); e.textContent = t; e.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove('on'), ms); }

// ---- harbour ----
let tab = 'market', qty = 1;
const oneQty = [1, 5, 99];
function openPort(i) { G.port = i; tab = 'market'; $('sheet').className = ''; $('sheet').hidden = false; dropStick(); drawPort(); }
function closeSheet() { $('sheet').hidden = true; $('sheet').className = ''; G.port = -1; G.base = -1; G.chart = false; G.log = false; }
function drawPort() {
  const i = G.port, p = PORTS[i], sc = $('sheet').querySelector('.body')?.scrollTop || 0;
  const tabs = [['market', 'Market'], ['yard', 'Shipyard'], ['crew', 'Tavern'], ['jobs', 'Notices']];
  let h = '';
  if (tab === 'market') {
    h = `<div class="lede"><span>Hold ${holdUsed()} of ${holdMax()} crates</span><div class="seg" role="group" aria-label="Amount">${oneQty.map(q => `<button data-q="${q}" class="${q === qty ? 'on' : ''}" aria-pressed="${q === qty}">${q === 99 ? 'All' : q}</button>`).join('')}</div></div>`;
    h += `<div class="row"><div><b>Lamp oil</b><small>${Math.floor(S.oil)} of ${OILMAX} flasks aboard. Burned by a bright lamp in the Murk.</small></div><span></span><button class="buy" data-oil="1" ${S.oil > OILMAX - 1 || S.coin < 3 ? 'disabled' : ''}>Buy<small> at 3</small></button></div>`;
    h += GOODS.map((g, k) => {
      const b = buyPrice(i, k), s = sellPrice(i, k), have = S.cargo[k], best = bestKnown(k, i), lv = level(S.stock[i][k]);
      const tag = p.makes.includes(g.id) ? '<small class="good">Made here' : p.wants.includes(g.id) ? '<small class="want">Wanted here' : '<small>Traded here';
      return `<div class="row"><div><b>${g.name}</b>${have ? ` · ${have} aboard` : ''}${tag}, stock ${lv}</small>${best ? `<small>Sold for ${best.p} at ${best.n}</small>` : ''}</div><button data-sell="${k}" ${have ? '' : 'disabled'}>Sell<small> at ${s}</small></button><button class="buy" data-buy="${k}" ${S.coin < b || S.stock[i][k] < 1 || holdUsed() >= holdMax() ? 'disabled' : ''}>Buy<small> at ${b}</small></button></div>`;
    }).join('');
  } else if (tab === 'yard') {
    const miss = Math.ceil(hullMax() - S.hull), cost = Math.ceil(miss * .6 * D().cost);
    h = `<div class="row"><div><b>Repairs</b><small>${miss ? `${miss} strength missing` : 'Not a scratch on you'}</small></div><span></span><button class="buy" data-fix="1" ${miss && S.coin > 0 ? '' : 'disabled'}>Mend<small> for ${Math.min(cost, S.coin)}</small></button></div>`;
    h += UPGRADES.map(u => { const l = S.up[u.id]; return `<div class="row"><div><b>${u.name}</b><span class="pips">${[1, 2, 3].map(n => `<i class="${l >= n ? 'on' : ''}"></i>`).join('')}</span><small>${u.what[l]}${l < 3 ? `, next: ${u.what[l + 1].toLowerCase()}` : ', the best there is'}</small></div><span></span>${l < 3 ? `<button class="buy" data-up="${u.id}" ${S.coin < upCost(l) ? 'disabled' : ''}>Fit<small> for ${upCost(l)}</small></button>` : '<b>Done</b>'}</div>`; }).join('');
    if (S.flag[i] === 'guild' && !S.lining) h += `<div class="row"><div><b>Heat lining</b><small>Keeps the hull cool in the Glassfields, for good</small></div><span></span><button class="buy" data-line="1" ${S.coin < 260 ? 'disabled' : ''}>Fit<small> for 260</small></button></div>`;
    h += shipSale(i) + fleetRows();
  } else if (tab === 'crew') {
    h = CREW.map(c => { const got = S.crew.includes(c.id), here = c.port === i; if (!got && !here) return ''; return `<div class="row crew">${portrait(c.face)}<div><b>${c.name}</b>, ${c.job.toLowerCase()}<small>${c.does}</small><small>“${c.line}”${!got && std('league') < c.need ? ` Wants ${c.need} standing with the Harbour League, you have ${Math.round(std('league'))}.` : ''}</small></div>${got ? '<b>Aboard</b>' : `<button class="buy" data-hire="${c.id}" ${S.coin < c.cost || std('league') < c.need ? 'disabled' : ''}>Hire<small> for ${c.cost}</small></button>`}</div>`; }).join('');
    h = `<p style="font-weight:700;padding:4px 0 8px">${esc(rumour(i))}</p>` + h;
    if (S.flag[i] === 'loose' && S.lit.includes(0) && !S.stair) h += `<div class="row"><div><b>A diversion</b><small>Tansy Crook will lead the ships away from the Weeping Stair. You still have to go ashore.</small></div><span></span><button class="buy" data-div="1" ${S.coin < 150 ? 'disabled' : ''}>Hire<small> for 150</small></button></div>`;
    if (S.flag[i] === 'loose' && S.papers < S.day + 3) h += `<div class="row"><div><b>Forged papers</b><small>Searchlights in Ledger Reach let you pass for 12 days</small></div><span></span><button class="buy" data-paper="1" ${S.coin < 90 ? 'disabled' : ''}>Buy<small> for 90</small></button></div>`;
    if ([...PORTS, ...HOLDS].some(p => !known(p.x, p.z))) h += `<div class="row"><div><b>A scrap of chart</b><small>Marks a harbour or island you haven’t found</small></div><span></span><button class="buy" data-scrap="1" ${S.coin < 40 ? 'disabled' : ''}>Buy<small> for 40</small></button></div>`;
    const else_ = CREW.filter(c => !S.crew.includes(c.id) && c.port !== i); if (else_.length) h += `<p style="padding:10px 0;color:var(--soft)">Talk at the bar is that ${else_[0].name}, a ${else_[0].job.toLowerCase()}, is looking for work at ${PORTS[else_[0].port].name}.</p>`;
  } else {
    const f = S.flag[i]; h = `<div class="lede"><span><i class="dot" style="background:${FAC[f].hex}"></i>${FAC[f].name}: ${tierOf(std(f)).toLowerCase()}, ${Math.round(std(f))}</span></div>`;
    if (i === 3 && S.debt > 0) h += `<div class="row"><div><b>Your debt</b><small>${S.debt} coin, and ${D().debt} more each day</small></div><button data-debt="100" ${S.coin < 1 ? 'disabled' : ''}>Pay<small> 100</small></button><button class="buy" data-debt="99999" ${S.coin < 1 ? 'disabled' : ''}>Pay<small> all you can</small></button></div>`;
    const j = S.board[i] || []; h += j.map((q, n) => `<div class="row"><div><b>${esc(jobTitle(q))}</b><small>${esc(jobText(q))}</small></div><span></span><button class="buy" data-job="${n}" ${S.jobs.length >= 4 || (q.type === 'haul' && holdUsed() + q.n > holdMax()) ? 'disabled' : ''}>${q.type === 'haul' && holdUsed() + q.n > holdMax() ? 'No room' : 'Take'}</button></div>`).join('') || '<p style="padding:10px 0">The board is bare. New notices go up every two days.</p>';
    if (S.jobs.length) h += '<p style="font-weight:800;padding-top:14px">Under way</p>' + S.jobs.map((q, n) => `<div class="row"><div><b>${esc(jobTitle(q))}</b><small>${esc(jobText(q))}</small></div><span></span><button data-drop="${n}">Drop</button></div>`).join('');
  }
  $('sheet').innerHTML = `<header>${portrait(p.face)}<div><h2>${p.name}</h2><p class="flagline"><i class="dot" style="background:${FAC[S.flag[i]].hex}"></i>Flies ${FAC[S.flag[i]].name} colours</p><p><b>${p.host}</b>, ${p.role.toLowerCase().replace('it is her turn', 'whose turn it is')}. “${p.line}”</p></div></header><div class="tabs" role="tablist">${tabs.map(t => `<button role="tab" data-t="${t[0]}" class="${tab === t[0] ? 'on' : ''}" aria-selected="${tab === t[0]}">${t[1]}</button>`).join('')}</div><div class="body">${h}</div><footer><span>${S.coin} coin</span>${G.foot ? '' : '<button id="walk">Walk ashore</button>'}<button id="cast" class="main">${G.foot ? 'Back outside' : 'Cast off'}</button></footer>`;
  const b = $('sheet').querySelector('.body'); b.scrollTop = sc;
  const on = (sel, f) => $('sheet').querySelectorAll(sel).forEach(e => e.onclick = () => { f(e.dataset, e); drawPort(); });
  on('[data-t]', d => { tab = d.t; b.scrollTop = 0; Snd.play('tap'); }); on('[data-q]', d => { qty = +d.q; });
  on('[data-buy]', d => trade(i, +d.buy, 1)); on('[data-sell]', d => trade(i, +d.sell, -1));
  on('[data-oil]', () => { let n = qty; while (n-- && S.coin >= 3 && S.oil <= OILMAX - 1) { S.coin -= 3; S.oil++; } Snd.play('buy'); });
  on('[data-fix]', () => { const m = hullMax() - S.hull, e = .6 * D().cost, c = Math.min(S.coin, Math.ceil(m * e)); S.coin -= c; S.hull = Math.min(hullMax(), S.hull + Math.ceil(c / e)); Snd.play('buy'); });
  on('[data-up]', d => { S.coin -= upCost(S.up[d.up]); S.up[d.up]++; if (d.up === 'hull') S.hull = hullMax(); Snd.play('good'); refit(); });
  on('[data-hire]', d => { const c = CREW.find(q => q.id === d.hire); S.coin -= c.cost; S.crew.push(c.id); Snd.play('good'); });
  on('[data-line]', () => { S.coin -= 260; S.lining = 1; Snd.play('good'); }); on('[data-paper]', () => { S.coin -= 90; S.papers = S.day + 12; Snd.play('good'); toast('“Your name is Agnes. Try to look like an Agnes.”', 3500); }); on('[data-scrap]', () => { if (chartScrap()) { S.coin -= 40; Snd.play('good'); } });
  on('[data-div]', () => { S.coin -= 150; S.stair = 2; G.ships.filter(s => s.tag === 'stair').forEach(s => { s.state = 'gone'; s.tag = null; }); Snd.play('good'); moved({ loose: 4 }); toast('By the time you get there, they will be chasing something else', 4000); });
  on('[data-debt]', d => { const n = Math.min(S.coin, S.debt, +d.debt); S.coin -= n; S.debt -= n; Snd.play('coin'); if (S.debt <= 0) { S.debt = 0; S.bail = 0; const m = moved({ office: 15, league: 5 }); say('Fenwick Tolliver', 'Customs clerk, visibly moved', PORTS[3].face, `“Paid. In full. I have never used this stamp.” He looks for it for some time.\n\nThe Magpie’s Debt is, for the first time, only a name.\n\n${m}.`, [{ t: 'Frame the receipt' }]); } });
  on('[data-job]', d => { const j = S.board[i].splice(+d.job, 1)[0]; if (!j) return; S.jobs.push(j); { const p = j.type === 'hunt' ? j : PORTS[j.to]; reveal(p.x, p.z, 130); } Snd.play('good'); }); on('[data-drop]', d => S.jobs.splice(+d.drop, 1)); fleetClicks(on, i, false);
  $('cast').onclick = castOff; if ($('walk')) $('walk').onclick = () => { Snd.play('tap'); closeSheet(); startFoot(isleOf('port', i), 'port'); };
}

// ---- chart ----
let picked = null, mapBase = null; const MV = { x: 0, z: 0, w: 1240 }, SPAN = SEA * 2;
const mapKeep = () => { const r = $('map') ? $('map').parentElement.getBoundingClientRect() : { width: 1, height: 1 }, q = Math.min(r.width, r.height) || 1, mx = Math.max(0, SEA - MV.w * r.width / q / 2), mz = Math.max(0, SEA - MV.w * r.height / q / 2); MV.w = clamp(MV.w, 420, SPAN); MV.x = clamp(MV.x, -mx, mx); MV.z = clamp(MV.z, -mz, mz); }; // MV.w is how much sea the shorter side shows
function openChart() {
  G.chart = true; dropStick(); const s = $('sheet'); s.className = 'chart'; s.hidden = false; picked = null; MV.w = 1240; MV.x = P.x; MV.z = P.z; if (waterNow() === 'home') { MV.x = MV.z = 0; }
  s.innerHTML = `<div class="map"><canvas id="map"></canvas><div class="zoom"><button id="zin" aria-label="Zoom in">+</button><button id="zout" aria-label="Zoom out">−</button><button id="zall">Whole sea</button></div></div><div class="info" id="mapinfo"></div><footer><button id="cset" hidden>Set course</button><button id="chop" hidden>Sail straight there</button><button id="cclose" class="main" style="margin-left:auto">Back to the helm</button></footer>`;
  $('cclose').onclick = () => { Snd.play('tap'); closeSheet(); };
  $('cset').onclick = () => { S.course = picked.goal ? null : { x: picked.x, z: picked.z, n: picked.name }; Snd.play('good'); closeSheet(); toast(`Course set for ${picked.name}`); };
  $('chop').onclick = () => { const i = picked.hi; closeSheet(); hopTo(i); };
  const zoom = w => { Snd.play('tap'); if (picked) { MV.x = picked.x; MV.z = picked.z; } MV.w = w; mapKeep(); drawChart(); };
  $('zin').onclick = () => zoom(MV.w / 1.6); $('zout').onclick = () => zoom(MV.w * 1.6); $('zall').onclick = () => { if (MV.w >= SPAN - 1) { MV.x = P.x; MV.z = P.z; zoom(1240); } else zoom(SPAN); };
  mapKeep(); chartBase(); drawChart();
  const m = $('map'), pts = new Map(); let moved_ = 0, gap = 0, due = 0; const redraw = () => { if (!due) due = requestAnimationFrame(() => { due = 0; if (G.chart && $('map')) drawChart(1); }); };
  m.onpointerdown = e => { try { m.setPointerCapture(e.pointerId); } catch { } pts.set(e.pointerId, [e.clientX, e.clientY]); if (pts.size === 1) moved_ = 0; else moved_ = 99; gap = 0; };
  m.onpointermove = e => {
    const o = pts.get(e.pointerId); if (!o) return; const q = m.getBoundingClientRect(), k = MV.w / Math.min(q.width, q.height), dx = e.clientX - o[0], dy = e.clientY - o[1]; moved_ += Math.hypot(dx, dy); pts.set(e.pointerId, [e.clientX, e.clientY]);
    if (pts.size === 1) { if (moved_ > 8) { MV.x -= dx * k; MV.z -= dy * k; mapKeep(); redraw(); } }
    else { const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (gap) { MV.w *= gap / d; MV.x -= dx * k / 2; MV.z -= dy * k / 2; mapKeep(); redraw(); } gap = d; }
  };
  m.onpointercancel = e => { pts.delete(e.pointerId); gap = 0; };
  m.onpointerup = e => {
    pts.delete(e.pointerId); gap = 0; if (moved_ > 8) return; const r = m.getBoundingClientRect(), k = MV.w / Math.min(r.width, r.height), x = MV.x + (e.clientX - r.left - r.width / 2) * k, z = MV.z + (e.clientY - r.top - r.height / 2) * k;
    let b = null, bd = Math.max(40, 30 * k); for (const p of chartPins()) { const d = Math.hypot(p.x - x, p.z - z); if (d < bd) { bd = d; b = p; } } picked = b; if (b) Snd.play('tap'); drawChart();
  };
  m.onwheel = e => { e.preventDefault(); MV.w *= e.deltaY > 0 ? 1.12 : 1 / 1.12; mapKeep(); redraw(); };
}
const chartPins = () => [...PORTS.map((p, i) => ({ x: p.dx, z: p.dz, name: p.name, i, c: p })), ...LIGHTS.map((p, i) => ({ ...p, li: i, c: p })), ...HOLDS.map((p, i) => ({ x: p.dx, z: p.dz, name: p.name, hi: i, c: p })), ...S.pageKnown.filter(n => !S.pages.includes(n)).map(n => ({ x: PAGES[n].x, z: PAGES[n].z, name: PAGES[n].name, pg: n, c: PAGES[n] }))].filter(p => known(p.c.x, p.c.z));
// the whole sea is painted once when the chart opens, then slid about
function chartBase() {
  const M = 1200; if (!mapBase) { mapBase = document.createElement('canvas'); mapBase.width = mapBase.height = M; }
  const q = mapBase.getContext('2d'), im = q.createImageData(M, M), D32 = new Uint32Array(im.data.buffer), t = U.uSdf.value.image, d = t.data, N = t.width, w = SEA * 2 + 80, bo = beaconAt(), rgb = (r, g, b) => 0xff000000 | b << 16 | g << 8 | r;
  const lit = [...PORTS.map((p, i) => [p.x, p.z, PORTR(i)]), ...LIGHTS.map((p, i) => [p.x, p.z, litR[i]]), ...(bo === undefined ? [] : [[HOLDS[bo].x, HOLDS[bo].z, 85]])].filter(l => l[2] > 1).map(([x, z, r]) => [x, z, (r * .9) ** 2]);
  const kn = Float32Array.from({ length: 576 }, (_, n) => S.map[n / 24 | 0] >> n % 24 & 1), at = (i, j) => kn[clamp(j, 0, 23) * 24 + clamp(i, 0, 23)];
  const LL = rgb(255, 217, 168), LD = rgb(122, 78, 122), SL = rgb(92, 200, 178), WL = rgb(28, 150, 145), SD = rgb(78, 42, 90), WD = rgb(62, 30, 73), F1 = rgb(38, 18, 46), F2 = rgb(44, 22, 53);
  for (let j = 0; j < M; j++) { const z = j * 2 - SEA, fz = z / 100 + 11.5, jz = Math.floor(fz), tz = fz - jz, b = clamp(Math.round((z / w + .5) * N), 0, N - 1) * N, wz = Math.cos(z * .06) * 5;
    for (let i = 0; i < M; i++) { const x = i * 2 - SEA, fx = x / 100 + 11.5, ix = Math.floor(fx), tx = fx - ix, k = (at(ix, jz) * (1 - tx) + at(ix + 1, jz) * tx) * (1 - tz) + (at(ix, jz + 1) * (1 - tx) + at(ix + 1, jz + 1) * tx) * tz; if (k < .42) { D32[j * M + i] = (i + j) % 26 < 2 ? F2 : F1; continue; }
      const v = d[(b + clamp(Math.round((x / w + .5) * N), 0, N - 1)) * 4] - 128; let L = 0; const wx = Math.sin(x * .05) * 5 + wz; for (const l of lit) { const dx = x - l[0] + wx, dz = z - l[1] + wx; if (dx * dx + dz * dz < l[2]) { L = 1; break; } } D32[j * M + i] = v < 0 ? L ? LL : LD : L ? v < 26 ? SL : WL : v < 26 ? SD : WD; } }
  q.putImageData(im, 0, 0);
}
function drawChart(quick) {
  const c = $('map'), box = c.parentElement.getBoundingClientRect(), bw = Math.max(200, Math.floor(box.width)), bh = Math.max(200, Math.floor(box.height)), css = Math.min(bw, bh), pr = Math.min(devicePixelRatio || 1, 2); if (c.width !== Math.round(bw * pr) || c.height !== Math.round(bh * pr)) { c.style.width = bw + 'px'; c.style.height = bh + 'px'; c.width = Math.round(bw * pr); c.height = Math.round(bh * pr); }
  const g = c.getContext('2d'), k = Math.min(c.width, c.height) / MV.w, X = x => (x - MV.x) * k + c.width / 2, Y = z => (z - MV.z) * k + c.height / 2, far = MV.w > 1700, F = far ? 12.5 : css < 520 ? 13.5 : 16, on = (x, z) => Math.abs(X(x) - c.width / 2) < c.width * .53 && Math.abs(Y(z) - c.height / 2) < c.height * .53;
  g.imageSmoothingEnabled = true; g.fillStyle = '#26122e'; g.fillRect(0, 0, c.width, c.height); g.drawImage(mapBase, X(-SEA), Y(-SEA), SPAN * k, SPAN * k);
  g.textAlign = 'center'; g.lineJoin = 'round';
  g.fillStyle = 'rgba(255,241,214,.34)'; g.font = `800 ${(far ? 20 : 28) * pr}px "Grenze Gotisch",serif`; for (const [w, x, z] of [['reach', 0, -1130], ['tangle', 0, 1165], ['hush', -930, 60], ['glass', 930, 60]]) g.fillText(WATER[w].n, X(x), Y(z));
  g.strokeStyle = 'rgba(255,241,214,.6)'; g.fillStyle = 'rgba(255,241,214,.8)'; g.lineWidth = (far ? 1 : 1.5) * pr; g.setLineDash([5 * pr, 5 * pr]);
  for (const r of ROADS) { g.beginPath(); let up_ = 0; for (const s of r.seg) { if (known(s.x, s.z)) { up_ ? g.lineTo(X(s.x), Y(s.z)) : g.moveTo(X(s.x), Y(s.z)); up_ = 1; } else up_ = 0; } g.stroke(); for (const f of [.35, .7]) { const [x, z, a] = roadPoint(r, r.L * f); if (!known(x, z)) continue; g.save(); g.translate(X(x), Y(z)); g.rotate(-a); g.beginPath(); g.moveTo(0, 6 * pr); g.lineTo(4.5 * pr, -5 * pr); g.lineTo(-4.5 * pr, -5 * pr); g.fill(); g.restore(); } } g.setLineDash([]);
  const tags = [], tag = (t, x, y, col, rank) => tags.push({ t, x, y, col, rank });
  if (!far) { g.strokeStyle = '#ffd08a'; g.lineWidth = 2 * pr; WRECKS.forEach((o, i) => { if (S.wreckAt[i] > S.day || !on(o.x, o.z) || !known(o.x, o.z)) return; const x = X(o.x), y = Y(o.z), q = 3 * pr; g.beginPath(); g.moveTo(x - q, y - q); g.lineTo(x + q, y + q); g.moveTo(x + q, y - q); g.lineTo(x - q, y + q); g.stroke(); }); }
  { const seen = [...S.conv.map(c => ({ x: c.x, z: c.z, f: c.f, on: S.spy > S.day })), ...G.ships.filter(s => !s.mine && s.state !== 'sinking').map(s => ({ x: s.x, z: s.z, f: s.fac, on: S.spy > S.day }))]; const tow = owned().filter(i => built(i, 'lookout')); for (const q of seen) if (known(q.x, q.z) && (q.on || tow.some(i => Math.hypot(HOLDS[i].x - q.x, HOLDS[i].z - q.z) < 260))) { g.fillStyle = FAC[q.f].hex; g.strokeStyle = '#2b1236'; g.lineWidth = pr; g.beginPath(); g.arc(X(q.x), Y(q.z), 3.2 * pr, 0, 7); g.fill(); g.stroke(); } }
  const m = far ? .8 : 1;
  HOLDS.forEach((p, i) => { if (!on(p.x, p.z) || !known(p.x, p.z)) return; const own = S.hold[i].own; g.fillStyle = own ? '#ffe28a' : FAC[p.claim].hex; g.strokeStyle = S.hold[i].raid ? '#ff5d4d' : '#2b1236'; g.lineWidth = 2 * pr; g.beginPath(); g.rect(X(p.x) - 5 * pr * m, Y(p.z) - 5 * pr * m, 10 * pr * m, 10 * pr * m); g.fill(); g.stroke(); tag(p.name, X(p.x), Y(p.z) + (19 - (1 - m) * 12) * pr, own ? '#ffe28a' : '#dcc3d8', own ? 1 : 4); });
  PORTS.forEach((p, i) => { if (!on(p.x, p.z) || !known(p.x, p.z)) return; g.fillStyle = FAC[S.flag[i]].hex; g.strokeStyle = '#2b1236'; g.lineWidth = 2 * pr; g.beginPath(); g.arc(X(p.x), Y(p.z), 6 * pr * m, 0, 7); g.fill(); g.stroke(); tag(p.name, X(p.x), Y(p.z) + 18 * pr, S.seen[i] ? '#fff1d6' : '#dcc3d8', 2); });
  LIGHTS.forEach((p, i) => { if (!on(p.x, p.z)) return; const lt = S.lit.includes(i); g.fillStyle = lt ? '#ffe28a' : '#1d0d24'; g.strokeStyle = '#ffe28a'; g.lineWidth = 2 * pr; g.beginPath(); g.moveTo(X(p.x), Y(p.z) - 11 * pr * m); g.lineTo(X(p.x) + 6 * pr * m, Y(p.z) + 5 * pr * m); g.lineTo(X(p.x) - 6 * pr * m, Y(p.z) + 5 * pr * m); g.closePath(); g.fill(); g.stroke(); tag(p.name, X(p.x), Y(p.z) - 15 * pr, '#ffe28a', 3); });
  S.pageKnown.forEach(n => { if (S.pages.includes(n)) return; const s = PAGES[n], x = X(s.x), y = Y(s.z); g.strokeStyle = '#2b1236'; g.lineWidth = 2 * pr; g.fillStyle = '#ff5d4d'; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y - 15 * pr); g.lineTo(x + 11 * pr, y - 11 * pr); g.lineTo(x, y - 7 * pr); g.stroke(); g.fill(); tag(s.name, x, y + 13 * pr, '#ff8d72', 1); });
  // names are drawn most important first, and any that would sit on another is left out until you zoom in
  g.font = `800 ${F * pr}px "Alegreya Sans",sans-serif`; const took = []; for (const q of tags.sort((a, b) => a.rank - b.rank)) { const w = g.measureText(q.t).width / 2 + 4 * pr, x = clamp(q.x, w, c.width - w), h = F * pr * .5, y = q.y - h * .6; if (took.some(o => Math.abs(o.x - x) < o.w + w - 4 * pr && Math.abs(o.y - y) < h + o.h - 1)) continue; took.push({ x, y, w, h }); g.lineWidth = 4 * pr; g.strokeStyle = '#2b1236'; g.strokeText(q.t, x, q.y); g.fillStyle = q.col; g.fillText(q.t, x, q.y); }
  const t = target(); if (t) { g.strokeStyle = '#ff5d4d'; g.lineWidth = 3 * pr; const x = X(t.x), y = Y(t.z), e = 12 * pr, cx = clamp(x, e, c.width - e), cy = clamp(y, e, c.height - e); g.beginPath(); if (cx === x && cy === y) { g.arc(x, y, 14 * pr, 0, 7); g.stroke(); } else { const a = Math.atan2(y - cy, x - cx); g.fillStyle = '#ff5d4d'; g.moveTo(cx + Math.cos(a) * 10 * pr, cy + Math.sin(a) * 10 * pr); g.lineTo(cx + Math.cos(a + 2.4) * 10 * pr, cy + Math.sin(a + 2.4) * 10 * pr); g.lineTo(cx + Math.cos(a - 2.4) * 10 * pr, cy + Math.sin(a - 2.4) * 10 * pr); g.closePath(); g.fill(); } }
  if (picked) { g.strokeStyle = '#fff'; g.lineWidth = 2 * pr; g.beginPath(); g.arc(X(picked.x), Y(picked.z), 18 * pr, 0, 7); g.stroke(); }
  g.save(); g.translate(X(P.x), Y(P.z)); g.rotate(-P.a); g.fillStyle = '#fff'; g.strokeStyle = '#2b1236'; g.lineWidth = 3 * pr; g.beginPath(); g.moveTo(0, 12 * pr); g.lineTo(8 * pr, -9 * pr); g.lineTo(0, -4 * pr); g.lineTo(-8 * pr, -9 * pr); g.closePath(); g.stroke(); g.fill(); g.restore();
  if (quick) return; const I = $('mapinfo'), mine = picked && picked.hi !== undefined && S.hold[picked.hi].own; $('cset').hidden = !picked; $('chop').hidden = !(mine && G.mode === 'sea' && hopReady());
  if (!picked) I.innerHTML = `<b>${waterNow() === 'home' ? 'The Marrow Sea' : WATER[waterNow()].n}</b><br>Tap a harbour, light or island. Drag to move, pinch to zoom.<br><span class="key">` + FACS.map(f => `<span><i class="dot" style="background:${FAC[f].hex}"></i>${FAC[f].name}</span>`).join('') + '</span>';
  else if (picked.li !== undefined) I.innerHTML = `<b>${picked.name}</b><br>${S.lit.includes(picked.li) ? 'Burning, thanks to you.' : LIGHTHINT[picked.li]}`;
  else if (picked.pg !== undefined) I.innerHTML = `<b>${picked.name}</b><br>A lost captain hid something here. Land, and look for the red flag.`;
  else if (picked.hi !== undefined) { const h = HOLDS[picked.hi], H = S.hold[picked.hi]; I.innerHTML = `<b>${h.name}</b><br>${H.own ? `Yours. ${Math.floor(H.coin)} coin waiting.${H.raid ? ` Raid due in ${Math.max(0, H.raid.day - Math.floor(S.day))} days.` : ''}${S.hop > S.day ? ` The crew can bring you straight here again in ${Math.ceil(S.hop - S.day)} days.` : ''}` : `An island you could take. Claimed by the ${FAC[h.claim].name}. ${h.gift}.`}`; }
  else { const p = PORTS[picked.i], n = l => l.map(q => GOODS.find(o => o.id === q).name.toLowerCase()).join(', '); I.innerHTML = `<b>${p.name}</b>, ${FAC[S.flag[picked.i]].name}<br>${!portOpen(picked.i) ? 'It doesn’t open to strangers. Someone from the Undertide would have to vouch for you.' : S.seen[picked.i] ? `Makes ${n(p.makes)}.<br>Wants ${n(p.wants)}.` : 'You have not put in here yet, so you don’t know its trade.'}`; }
}
const LIGHTHINT = ['Cold, but sound. Needs 10 flasks of lamp oil.', 'Three Office ships on watch, and guards ashore. Beat them, slip in with a shaded lamp, or pay for a diversion at Cobblemouth. Then 10 flasks of oil.', 'Four bells guard the lamp and want ringing in the right order. Then 10 flasks of oil.', 'Its lens was smashed and three pieces lie in the Murk nearby. Then 10 flasks of oil.', 'The first light, and the Office’s seat. Relight the other four first.'];

// ---- your ships, at any dock ----
const shipSale = i => { const l = { league: 'sloop', loose: 'raider', guild: 'oiler', office: 'cutter', tide: 'skiff' }[S.flag[i]], full = S.fleet.length >= fleetMax(), low = std(S.flag[i]) < 15; return `<div class="sec">Your ships</div>` + [l, 'hauler'].map(k => { const c = VALUE[k]; return `<div class="row"><div><b>${k === 'hauler' ? 'Hauler' : KNAME[k]}</b><small>${k === 'hauler' ? 'No guns. Carries 10 more crates with you, or trades by herself' : `${Math.round(KIND[k].hp * 1.5)} strength, ${KIND[k].shots} ${KIND[k].shots > 1 ? 'guns' : 'gun'}`}${full ? `. You can run ${fleetMax()} besides your own${owned().length ? '' : '. An island base makes room'}` : k !== 'hauler' && low ? `. Needs 15 standing with the ${FAC[S.flag[i]].name}` : ''}</small></div><span></span><button class="buy" data-ship="${k}" ${full || S.coin < c || k !== 'hauler' && low ? 'disabled' : ''}>Buy<small> for ${c}</small></button></div>`; }).join(''); };
const spare = () => S.hold.map((h, i) => i).filter(i => mine(i));
function fleetRows() {
  if (!S.fleet.length) return '<p style="padding:10px 0;color:var(--soft)">None yet. Buy one here, or beat a ship, come alongside and keep her. Each captain costs 3 coin a day.</p>';
  return S.fleet.map((f, n) => { const miss = Math.ceil(f.max - f.hp), c = Math.ceil(miss * .5); return `<div class="fl"><b>${esc(f.name)}</b>, ${KNAME[f.kind].toLowerCase()}<small>${esc(f.cap)} ${HABITS[f.habit].t}. Strength ${Math.ceil(f.hp)} of ${f.max}.${f.post === 'trade' ? ` Trading, ${f.made || 0} coin sent home.` : f.post === 'guard' ? ` Guarding ${holdName(f.at)}.` : ''}</small><div class="posts"><button data-post="${n},with" class="${f.post === 'with' ? 'on' : ''}">With me</button><button data-post="${n},trade" class="${f.post === 'trade' ? 'on' : ''}">Trade alone</button>${spare().map(i => `<button data-post="${n},guard,${i}" class="${f.post === 'guard' && f.at === i ? 'on' : ''}">Guard ${holdName(i)}</button>`).join('')}${miss > 1 ? `<button data-mend="${n}" ${S.coin < 1 ? 'disabled' : ''}>Mend for ${Math.min(c, S.coin)}</button>` : ''}<button data-sellship="${n}">Sell for ${Math.round(VALUE[f.kind] * .35)}</button></div></div>`; }).join('');
}
function fleetClicks(on) {
  on('[data-ship]', d => { S.coin -= VALUE[d.ship]; const e = addShip(d.ship, pick(SHIPNAMES[KIND[d.ship].civil ? 'hauler' : KIND[d.ship].fac])); Snd.play('good'); toast(`${e.cap} is your new captain, and ${HABITS[e.habit].t}`, 3500); });
  on('[data-post]', d => { const [n, p, i] = d.post.split(','), f = S.fleet[n]; if (p === 'trade' && f.kind === 'oiler') { } f.post = p; f.at = i === undefined ? -1 : +i; while (holdUsed() > holdMax() && S.cargo.some(q => q)) { const k = S.cargo.findIndex(q => q); S.cargo[k]--; } Snd.play('tap'); });
  on('[data-mend]', d => { const f = S.fleet[d.mend], c = Math.min(S.coin, Math.ceil((f.max - f.hp) * .5)); S.coin -= c; f.hp = Math.min(f.max, f.hp + c * 2); Snd.play('buy'); });
  on('[data-sellship]', (d, e) => { if (!e.dataset.sure) { e.dataset.sure = 1; } const f = S.fleet[d.sellship]; say(`Sell the ${f.name}?`, f.cap, null, `You would get ${Math.round(VALUE[f.kind] * .35)} coin.`, [{ t: 'Keep her' }, { t: 'Sell her', f: () => { S.coin += Math.round(VALUE[f.kind] * .35); S.fleet = S.fleet.filter(q => q !== f); Snd.play('coin'); if (G.port >= 0) drawPort(); else if (G.base >= 0) drawHoldSheet(); } }]); });
}
function openOrders() { say('Orders', `${S.fleet.filter(f => f.post === 'with').length} sailing with you`, null, '', ORDERS.map(o => ({ t: o.n + (o.id === S.order ? ' (now)' : ''), s: o.s, f: () => { S.order = o.id; } }))); }

// ---- an island you hold ----
let btab = 'build';
function openHold(i) { tieUp(HOLDS[i].dx, HOLDS[i].dz); G.base = i; btab = 'build'; const H = S.hold[i], c = Math.floor(H.coin); if (c) { H.coin -= c; S.coin += c; Snd.play('coin'); toast(`${c} coin was waiting for you`); } $('sheet').className = ''; $('sheet').hidden = false; dropStick(); drawHoldSheet(); save(1); }
function drawHoldSheet() {
  const i = G.base, h = HOLDS[i], H = S.hold[i], sc = $('sheet').querySelector('.body')?.scrollTop || 0; let b = '';
  if (btab === 'build') {
    const wood = S.cargo[gi('timber')] + H.store[gi('timber')], miss = Math.ceil(hullMax() - S.hull), rate = h.dear ? .9 : .5, cost = h.free ? 0 : Math.ceil(miss * rate);
    if (H.raid) b += `<div class="lede" style="color:var(--lamp)">${FAC[H.raid.f].name} raid due in ${Math.max(0, H.raid.day - Math.floor(S.day))} days</div>`;
    if (h.free || built(i, 'slipway')) b += `<div class="row"><div><b>Repairs</b><small>${miss > 0 ? `${miss} strength missing` : 'Not a scratch on you'}</small></div><span></span><button class="buy" data-fix="1" ${miss > 0 && (S.coin || !cost) ? '' : 'disabled'}>Mend<small> ${cost ? 'for ' + Math.min(cost, S.coin) : 'free'}</small></button></div>`;
    b += `<div class="lede"><span>${H.b.length} of ${h.plots} plots built</span><span>${wood} timber</span></div>` + BUILD.map(q => { const have = H.b.includes(q.id), other = q.not && H.b.includes(q.not), dup = (q.id === 'beacon' || q.id === 'mooring') && owned().some(o => o !== i && built(o, q.id)), never = h.dark && q.id === 'beacon', no = other || dup || never || H.b.length >= h.plots || S.coin < q.coin || wood < q.wood; return `<div class="row"><div><b>${q.name}</b><small>${q.does}${never ? '. The people here will not have it' : dup ? '. You can only have one' : other ? '. Not beside the ' + BUILD.find(z => z.id === q.not).name.toLowerCase() : ''}</small></div><span></span>${have ? `<button data-raze="${q.id}">Clear</button>` : `<button class="buy" data-build="${q.id}" ${no ? 'disabled' : ''}>${q.coin} coin<small> and ${q.wood} timber</small></button>`}</div>`; }).join('');
  } else if (btab === 'store') {
    b = `<div class="lede"><span>Stored ${inStore(i)} of ${storeMax(i)}. Hold ${holdUsed()} of ${holdMax()}</span><div class="seg">${oneQty.map(q => `<button data-q="${q}" class="${q === qty ? 'on' : ''}">${q === 99 ? 'All' : q}</button>`).join('')}</div></div>` + GOODS.map((g, k) => S.cargo[k] || H.store[k] ? `<div class="row"><div><b>${g.name}</b><small>${S.cargo[k]} aboard, ${H.store[k]} ashore</small></div><button data-put="${k}" ${S.cargo[k] && inStore(i) < storeMax(i) ? '' : 'disabled'}>Leave</button><button class="buy" data-take="${k}" ${H.store[k] && holdUsed() < holdMax() ? '' : 'disabled'}>Load</button></div>` : '').join('') + '<p style="padding:10px 0;color:var(--soft)">Goods left here are safe unless the island is raided.</p>';
  } else if (btab === 'people') {
    const g = garrison(i); b = `<div class="fl"><b>${H.folk} people live here</b><small>The island earns ${holdIncome(i)} coin a day and keeps up to ${holdIncome(i) * 10} until you call.${S.spare ? ` ${S.spare} castaways aboard are looking for a longhouse.` : ''}</small></div><div class="fl"><b>Defences: ${g > 5 ? 'strong' : g > 3 ? 'decent' : g > 1.8 ? 'thin' : 'a bucket and a whistle'}</b><small>A battery, more people or one of your ships on guard all help. Two lost raids in a row and the island is gone.</small></div><div class="fl"><b>What is good about it</b><small>${h.gift}.</small></div><div class="fl"><b>What is not</b><small>${h.flaw}.</small></div>`;
  } else b = fleetRows();
  $('sheet').innerHTML = `<header>${portrait(h.face)}<div><h2>${h.name}</h2><p>${esc(h.folk)}. Flying your colours.</p></div></header><div class="tabs" role="tablist">${[['build', 'Build'], ['store', 'Stores'], ['people', 'People'], ['ships', 'Ships']].map(t => `<button role="tab" data-t="${t[0]}" class="${btab === t[0] ? 'on' : ''}">${t[1]}</button>`).join('')}</div><div class="body">${b}</div><footer><span>${S.coin} coin</span><button id="walk">Walk ashore</button><button id="cast" class="main">Cast off</button></footer>`;
  const el = $('sheet').querySelector('.body'); el.scrollTop = sc; const on = (sel, f) => $('sheet').querySelectorAll(sel).forEach(e => e.onclick = () => { f(e.dataset, e); if (G.base >= 0) drawHoldSheet(); });
  on('[data-t]', d => { btab = d.t; el.scrollTop = 0; Snd.play('tap'); }); on('[data-q]', d => { qty = +d.q; });
  on('[data-fix]', () => { const m = hullMax() - S.hull, r = h.dear ? .9 : .5; if (h.free) S.hull = hullMax(); else { const c = Math.min(S.coin, Math.ceil(m * r)); S.coin -= c; S.hull = Math.min(hullMax(), S.hull + Math.ceil(c / r)); } Snd.play('buy'); });
  on('[data-build]', d => { const q = BUILD.find(z => z.id === d.build), t = gi('timber'); S.coin -= q.coin; let w = q.wood; const a = Math.min(w, S.cargo[t]); S.cargo[t] -= a; H.store[t] -= w - a; H.b.push(q.id); drawHold(i); Snd.play('good'); if (q.id === 'beacon') toast(moved({ league: 5, tide: -5 })); if (q.id === 'mooring') toast(moved({ tide: 5, league: -3 })); if (q.id === 'longhouse' && S.spare) { H.folk = Math.min(8, H.folk + S.spare); S.spare = 0; } save(1); });
  on('[data-raze]', d => say('Clear the plot?', BUILD.find(z => z.id === d.raze).name, null, 'You get nothing back for it.', [{ t: 'Leave it standing' }, { t: 'Clear it', f: () => { H.b = H.b.filter(z => z !== d.raze); drawHold(i); drawHoldSheet(); } }]));
  on('[data-put]', d => { let n = qty; while (n-- && S.cargo[d.put] && inStore(i) < storeMax(i)) { S.cargo[d.put]--; H.store[d.put]++; } Snd.play('buy'); }); on('[data-take]', d => { let n = qty; while (n-- && H.store[d.take] && holdUsed() < holdMax()) { S.cargo[d.take]++; H.store[d.take]--; } Snd.play('buy'); });
  fleetClicks(on); $('cast').onclick = leaveBase; $('walk').onclick = () => { Snd.play('tap'); closeSheet(); startFoot(ISLES.find(s => s.kind === 'hold' && s.i === i), 'walk'); };
}

// ---- voyage log ----
let ltab = 'voyage';
function openLog() { G.log = true; dropStick(); $('sheet').className = 'log'; $('sheet').hidden = false; drawLog(); }
function drawLog() {
  let b = ''; const row = (t, s, d) => `<div class="fl"><b>${t}</b><small>${s}</small>${d || ''}</div>`, done = i => S.lit.includes(i);
  if (ltab === 'voyage') {
    const t = target(); b += '<div class="sec">Next</div>' + (t ? row(esc(t.t), 'The arrow at the top left points the way.') : row('Nothing pressing', 'The sea is yours. Trade, build, or cause a fuss.'));
    b += '<div class="sec">The five lights</div>' + LIGHTS.map((l, i) => row(l.name, done(i) ? 'Burning, thanks to you.' : i === 4 && S.end === 'dark' ? 'Dark, because you chose it.' : LIGHTHINT[i])).join('');
    if (S.promise) b += row(S.promise > 0 ? 'Your promise to the Undertide' : 'You made the Undertide no promise', S.promise > 0 ? 'Burn each lamp low for an hour first, so people can move. Each light takes 14 flasks.' : 'They heard you the first time.');
    if (S.jobs.length) b += '<div class="sec">Jobs</div>' + S.jobs.map(j => row(esc(jobTitle(j)), esc(jobText(j)))).join('');
    b += `<div class="sec">The six before you, ${S.pages.length} of 6</div>` + (S.secret ? row('Oriel has told you everything', 'You are the seventh captain, and the last.') : S.pages.length === 6 ? row('Six pages, one name', 'Take them to Oriel at Pennywhistle.') : row('You are not the first captain Oriel sent', 'Harbours in the outer waters remember the others. Each can tell you where one of them hid a page.')) + S.pageKnown.filter(n => !S.pages.includes(n)).map(n => row(PAGES[n].name, `Something is hidden there, in ${WATER[PAGES[n].w].n}, under a red flag.`)).join('') + S.pages.map(n => row(PAGETXT[n][0], esc(PAGETXT[n][1]))).join('');
    b += '<div class="sec">Waters</div>' + Object.keys(WATER).filter(k => k !== 'home').map(k => row(WATER[k].n, S.wat[k] ? WATER[k].s : `Not visited. It lies ${{ tangle: 'south', glass: 'east', hush: 'west', reach: 'north' }[k]} of Home Waters.`)).join('');
    b += '<div class="sec">Money</div>' + row(S.debt > 0 ? `You owe ${S.debt} coin` : 'You owe nobody anything', S.debt > 0 ? `It grows by ${D().debt} a day. Pay the clerk at Tarrow Quay, under Notices. Above 3,600 the Bailiff comes looking.` : 'The receipt is framed.');
    if (S.marks.length) b += `<div class="sec">Keeper’s marks, ${S.marks.length} of ${MARKS.length}</div>` + S.marks.map(m => row('', MARKS[m] || '')).join('');
  } else if (ltab === 'who') b = FACS.map(f => { const v = std(f), n = S.flag.filter(q => q === f).length; return row(`<i class="dot" style="background:${FAC[f].hex}"></i>${FAC[f].name}: ${tierOf(v).toLowerCase()}, ${Math.round(v)}`, `${FAC[f].lead}. ${FAC[f].want}. Holds ${n} harbour${n === 1 ? '' : 's'}. Fleet: ${AGES[ageOf(f)].n.toLowerCase()}. At war with ${FACS.filter(q => atWar(f, q)).map(q => FAC[q].name).join(' and ')}.`, `<div class="meter"><i class="${v < 0 ? 'bad' : ''}" style="${v < 0 ? `right:50%;width:${-v / 2}%` : `left:50%;width:${v / 2}%`}"></i></div>`); }).join('') + '<p style="padding:12px 0;color:var(--soft)">Below −14 their ships attack on sight. At 15 they sell you ships and charters. At 50 they fight beside you when it matters. Deliver their notices, spare their crews or fight their enemies to rise.</p>';
  else if (ltab === 'ships') b = fleetRows().replace(/<div class="posts">.*?<\/div>/g, '') + (S.fleet.length ? '<p style="padding:12px 0;color:var(--soft)">Dock anywhere to change a captain’s post or mend a ship.</p>' : '');
  else b = S.news.map(n => row(`Day ${n.d}`, esc(n.t))).join('') || '<p style="padding:12px 0">Nothing yet. Give it a week.</p>';
  $('sheet').innerHTML = `<header><div><h2>Voyage log</h2><p>Day ${Math.floor(S.day) + 1}. ${D().n}.</p></div></header><div class="tabs" role="tablist">${[['voyage', 'Voyage'], ['who', 'Factions'], ['ships', 'Ships'], ['news', 'News']].map(t => `<button role="tab" data-t="${t[0]}" class="${ltab === t[0] ? 'on' : ''}">${t[1]}</button>`).join('')}</div><div class="body">${b}</div><footer><span>${S.coin} coin</span><button id="cclose" class="main">Back to the helm</button></footer>`;
  $('sheet').querySelectorAll('[data-t]').forEach(e => e.onclick = () => { ltab = e.dataset.t; Snd.play('tap'); drawLog(); }); $('cclose').onclick = () => { Snd.play('tap'); closeSheet(); };
}

// ---- menu ----
function openMenu() {
  const sw = (k, n) => ({ t: `${n}: ${Snd[k] ? 'on' : 'off'}`, f: () => { Snd.set(k, !Snd[k]); try { localStorage.setItem('gullmarrow-' + k, Snd[k] ? 1 : 0); } catch { } openMenu(); } });
  say('Menu', `Day ${Math.floor(S.day) + 1}, ${S.lit.length} of 5 lights burning`, null, (canStore ? 'Your voyage saves itself every few seconds.\n\n' : 'This app is not keeping saves by itself. Copy a save code before you close it.\n\n') + (TOUCH ? 'Drag anywhere on the sea to steer. Fire aims at the nearest enemy for you. Red circles show where enemy shots will land, so turn or Surge out of them.' : 'Steer with W A S D or the arrow keys. Click the water or press Space to fire. Shift surges, L shades the lamp, E does the yellow button, M opens the chart, J the log, O gives orders. Red circles show where enemy shots will land.'),
    [{ t: 'Back to the helm' }, { t: 'Copy a save code', s: 'A piece of text that holds this whole voyage', f: openCode }, { t: 'Load a save code', f: openLoad }, { t: `Difficulty: ${D().n}`, s: D().s, f: () => { S.diff = (S.diff + 1) % 3; openMenu(); } }, { t: `Factions grow over time: ${S.grow ? 'on' : 'off'}`, s: 'Off stops them getting stronger, raiding you or taking harbours', f: () => { S.grow = !S.grow; openMenu(); } }, sw('music', 'Music'), sw('fx', 'Sound effects'), { t: 'Test the sound', f: soundTest }, { t: 'About the lamp', f: () => say('The lamp', '', null, 'Bright: you see further and eels keep away, but it burns oil in the Murk and enemies spot you from far off.\n\nShaded: no oil burned and you slip past patrols, but the eels come looking.\n\nWhere a lighthouse burns there is no Murk, and you need no oil at all.') }, { t: 'Start a new voyage', f: () => say('Start again?', '', null, 'This voyage will be lost for good, unless you copy its save code first.', [{ t: 'Keep this voyage' }, { t: 'Start again', f: askNew }]) }], window.claude ? '<claude-share></claude-share>' : '');
}
function openCode() {
  const t = makeCode(); let ok = false; say('Save code', `Day ${Math.floor(S.day) + 1}`, null, 'Paste this somewhere safe, such as a note. Load it here or on another device to carry on.', [
    { t: 'Copy it', stay: 1, f: m => { const a = m.querySelector('textarea'), b = m.querySelector('.ch button'); a.focus(); a.select(); a.setSelectionRange(0, t.length); try { ok = document.execCommand('copy'); } catch { } const yes = () => { b.textContent = 'Copied'; }; if (ok) yes(); else if (navigator.clipboard) navigator.clipboard.writeText(t).then(yes, () => { b.textContent = 'Press and hold the box, then Copy'; }); else b.textContent = 'Press and hold the box, then Copy'; } }, { t: 'Done' }], `<textarea readonly aria-label="Save code">${t}</textarea>`);
}
function openLoad() {
  say('Load a save code', '', null, 'Paste a code that starts with GULL1.', [
    { t: 'Load it', stay: 1, f: m => { const d = readCode(m.querySelector('textarea').value); if (!d) { Snd.play('no'); m.querySelector('.ch button').textContent = 'That code isn’t complete. Try again'; return; } m.hidden = true; talkQ.length = 0; begin(d); save(1); toast('Welcome back, Captain'); } }, { t: 'Never mind' }], '<textarea aria-label="Paste a save code" autocapitalize="off" autocorrect="off" spellcheck="false"></textarea>');
}

function soundTest() {
  const line = () => { const e = $('modal').querySelector('#snd'); if (e) e.textContent = Snd.status(); }, ring = async () => { if (Snd.way === 'tape') await Tape.ready; [392, 523.3, 587.3].forEach((f, i) => setTimeout(() => Snd.bell(f), 250 + i * 400)); setTimeout(line, 1200); };
  Snd.start(); say('Sound test', 'You should hear three bells', null, (Snd.fx ? '' : 'Sound effects are switched off in the Menu, so nothing will ring.\n\n') + 'Turn the volume up with the side buttons while they ring. The game has two ways of making sound, and some apps only allow one.', [
    { t: 'Ring them again', stay: 1, f: () => { Snd.start(); ring(); } }, { t: 'I hear nothing. Try the other way', stay: 1, f: () => { Snd.swap(); line(); ring(); } }, { t: 'Done', f: openMenu }], '<p id="snd" style="margin-top:12px;font-size:15px"></p>', ring);
}
