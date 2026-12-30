// Factions, standing, and the economy that pays for them.
const FACS = ['office', 'league', 'guild', 'loose', 'tide'];
const FAC = {
  office: { name: 'Candle Office', lead: 'Sable Quench', hex: '#d9dbe6', kinds: ['cutter', 'cutter', 'barge'], start: -20, want: 'Light sold by the hour, with receipts' },
  league: { name: 'Harbour League', lead: 'Mother Pilchard', hex: '#ff5d4d', kinds: ['sloop'], start: 10, want: 'Free light and open trade' },
  guild: { name: 'Furnace Guild', lead: 'Hob Garrity', hex: '#ffb84d', kinds: ['oiler'], start: 0, want: 'To own the glass and oil every lamp needs' },
  loose: { name: 'Loose Ends', lead: 'Tansy Crook', hex: '#79b866', kinds: ['raider'], start: -20, want: 'Nobody in charge, themselves included' },
  tide: { name: 'Undertide', lead: 'Sill Varrow', hex: '#b98cff', kinds: ['skiff'], start: -5, want: 'The Murk left alone. They live in it' }
};
const WARS = ['office loose', 'office tide', 'guild tide', 'league loose', 'guild loose'];
const atWar = (a, b) => a !== b && (a === 'you' || b === 'you' ? hates(a === 'you' ? b : a) : a === 'free' || b === 'free' || !(signed(a) && signed(b)) && (WARS.includes(a + ' ' + b) || WARS.includes(b + ' ' + a)));
const AGES = [{ n: 'Lamps out', day: 0, cost: 0 }, { n: 'Colours up', day: 12, cost: 260 }, { n: 'Lines drawn', day: 30, cost: 650 }, { n: 'All hands', day: 55, cost: 1250 }];
const DIFF = [
  { n: 'Fair wind', s: 'Slower shots, half the oil, no cargo lost when you sink', T: 1.25, oil: .5, dmg: .7, grow: .7, debt: 10, hp: 1, v: 1, load: 1, lead: 0, foes: 0, sight: 1, sink: .12, cost: 1, sell: 1, eels: 1, more: 0 },
  { n: 'Salt', s: 'The way it is meant to be played', T: 1, oil: 1, dmg: 1, grow: 1, debt: 10, hp: 1, v: 1, load: 1, lead: 0, foes: 0, sight: 1, sink: .25, cost: 1, sell: 1, eels: 1, more: 0 },
  { n: 'Black water', s: 'Tough, fast ships in bigger packs that aim where you are going. Thin profits, dear repairs, and a third of your coin gone when you sink', T: .64, oil: 1.3, dmg: 1.35, grow: 1.7, debt: 30, hp: 2, v: 1.14, load: .72, lead: .33, foes: 1, sight: 1.3, sink: .35, cost: 1.2, sell: .93, eels: 1.6, more: 1, r: 6.6 }
];
const D = () => DIFF[S.diff] || DIFF[1], upCost = l => Math.round(UPCOST[l] * D().cost / 10) * 10;

const std = f => S.std[f], tierOf = v => v <= -50 ? 'Marked' : v < -14 ? 'Unwelcome' : v < 15 ? 'Nobody' : v < 50 ? 'Useful' : 'One of ours';
// apply standing changes and return a sentence describing them
function moved(o) { const out = []; for (const f in o) { if (f === 'you') continue; const a = S.std[f], b = clamp(a + o[f], -100, 100); S.std[f] = b; if (b !== a) out.push(`${FAC[f].name} ${b > a ? '+' : '−'}${Math.abs(Math.round(b - a))}`); } return out.join(', '); }
const hates = f => std(f) < -14;
const news = t => { S.news.unshift({ d: Math.floor(S.day) + 1, t }); if (S.news.length > 22) S.news.pop(); };
const ageOf = f => (S.fac[f] || {}).age || 0;

function freshRealm() {
  const stock = PORTS.map((p, i) => GOODS.map((g, k) => p.makes.includes(g.id) ? 27 : p.wants.includes(g.id) ? 5 : 11));
  return { std: { ...Object.fromEntries(FACS.map(f => [f, FAC[f].start])), you: 100, free: 0 }, fac: Object.fromEntries([...FACS, 'you', 'free'].map(f => [f, { coin: 150, age: 0, rob: 0 }])), flag: PORTS.map(p => p.flag), stock, war: null, fort: freshFort(), held: HOLDS.map(h => h.claim), accord: [], mood: 70, docked: 0, sub: { pay: 0, barge: 0 }, conv: [], news: [], tick: 0, learn: { dark: 0 } };
}
// ---- prices come from what is in the storehouse ----
const factor = n => 1.72 * Math.exp(-n / 23);
const price = (i, k) => GOODS[k].base * factor(S.stock[i][k]);
const deal = i => { const v = std(S.flag[i]); return v < -14 ? -.15 : v >= 15 ? Math.min(.1, .03 + v * .0014) : 0; };
const buyPrice = (i, k) => Math.max(2, Math.ceil(price(i, k) * (1.05 - deal(i)))), sellPrice = (i, k) => Math.max(1, Math.min(buyPrice(i, k) - 1, Math.floor(price(i, k) * (.92 + deal(i) * .5) * D().sell)));
const level = n => n < 8 ? 'low' : n > 20 ? 'full' : 'fair';
function trade(i, k, dir) {
  let n = qty, did = 0;
  while (n--) {
    if (dir > 0) { const c = buyPrice(i, k); if (S.coin < c || holdUsed() >= holdMax() || S.stock[i][k] < 1) break; S.coin -= c; S.cargo[k]++; S.stock[i][k]--; }
    else { if (!S.cargo[k]) break; const c = sellPrice(i, k); if (PORTS[i].wants.includes(GOODS[k].id)) likes(i, 1.5); S.coin += c; S.cargo[k]--; S.st.earned += c; S.stock[i][k]++; }
    did++;
  }
  if (did) { S.st.trades++; Snd.play(dir > 0 ? 'buy' : 'coin'); } else Snd.play('no'); note(i);
}
const note = i => { S.seen[i] = GOODS.map((g, k) => sellPrice(i, k)); };
function bestKnown(k, not) { let b = null; for (const i in S.seen) if (+i !== not && S.seen[i][k] && (!b || S.seen[i][k] > b.p)) b = { p: S.seen[i][k], n: PORTS[i].name }; return b && b.p > sellPrice(not, k) ? b : null; }
function rumour(i) {
  if (S.news.length && Math.floor(S.day) % 3 === 0) return `The talk is all of one thing. ${S.news[0].t}`;
  let b = null; PORTS.forEach((p, j) => { if (j !== i) GOODS.forEach((g, k) => { const v = S.stock[j][k] - (p.wants.includes(g.id) ? 4 : 0) + ((j * 7 + k * 3 + Math.floor(S.day)) % 5); if (!b || v < b.v) b = { v, j, k }; }); });
  return `A sailor swears ${PORTS[b.j].name} is nearly out of ${GOODS[b.k].name.toLowerCase()} and paying for it.`;
}

// ---- cargoes: every hauler at sea is a real one ----
const NEED = { glass: 'timber', spring: 'rope', powder: 'ink' };
// daily output per maker, set so the whole sea makes slightly more than it uses
const RATE = GOODS.map(g => { const w = PORTS.filter(p => p.wants.includes(g.id)).length, m = PORTS.filter(p => p.makes.includes(g.id)).length; return (w * 1.5 + (PORTS.length - w) * .45) * 1.12 / m; });
const gi = id => GOODS.findIndex(g => g.id === id);
function newConvoy() {
  let b = null; for (let t = 0; t < 40; t++) {
    const a = R() * PORTS.length | 0, c = R() * PORTS.length | 0, k = R() * GOODS.length | 0; if (a === c || S.stock[a][k] < 9 || Math.hypot(PORTS[a].x - PORTS[c].x, PORTS[a].z - PORTS[c].z) > 1100 || atWar(S.flag[a], S.flag[c]) && R() < .7) continue;
    const v = (factor(S.stock[c][k]) - factor(S.stock[a][k])) * GOODS[k].base ** .55; if (v > 0 && (!b || v > b.v)) b = { v, a, c, k };
  }
  if (!b) return; const n = Math.min(6, S.stock[b.a][b.k] - 5 | 0); if (n < 2) return; S.stock[b.a][b.k] -= n; S.conv.push({ id: ++S.tick, a: b.a, b: b.c, k: b.k, n, x: PORTS[b.a].dx, z: PORTS[b.a].dz, f: S.flag[b.a] });
}
const worth = c => Math.round(GOODS[c.k].base * c.n);
function dropConvoy(c, robbed) { const i = S.conv.indexOf(c); if (i < 0) return; S.conv.splice(i, 1); if (robbed) { S.fac[c.f].coin -= worth(c) * .5; if (S.stock[c.b][c.k] < 6) news(`${PORTS[c.b].name} is short of ${GOODS[c.k].name.toLowerCase()} after a cargo was lost.`); } }
function landConvoy(c) { S.stock[c.b][c.k] = Math.min(40, S.stock[c.b][c.k] + c.n); const v = worth(c) * .022; S.fac[c.f].coin += v; S.fac[S.flag[c.b]].coin += v; S.conv.splice(S.conv.indexOf(c), 1); }
function stepRealm(dt) {
  for (const c of [...S.conv]) { if (c.live) continue; const p = PORTS[c.b], dx = p.dx - c.x, dz = p.dz - c.z, d = Math.hypot(dx, dz); if (d < 14) { landConvoy(c); continue; } c.x += dx / d * 10 * dt; c.z += dz / d * 10 * dt; }
  if (S.conv.length < 15 && R() < dt * .8) newConvoy();
  const d = Math.floor(S.day); while (S.lastDay < d) { S.lastDay++; dayTick(S.lastDay); }
}
function dayTick(day) {
  PORTS.forEach((p, i) => GOODS.forEach((g, k) => {
    const q = S.stock[i]; if (p.makes.includes(g.id)) { const nd = NEED[g.id]; if (nd) { const m = gi(nd); const full = q[m] >= 1; if (full) q[m] -= 1; q[k] = Math.min(36, q[k] + RATE[k] * (full ? 1.1 : .45)); } else q[k] = Math.min(36, q[k] + RATE[k]); }
    q[k] = Math.max(0, q[k] - (p.wants.includes(g.id) ? 1.5 : .45) * (.7 + R() * .6)); if (q[k] < 1 && R() < .25) q[k] += 2;
  }));
  const quiet = G.boss || G.foot;
  for (const f of FACS) {
    const F = S.fac[f], n = S.flag.filter(q => q === f).length; F.coin = F.coin * (F.coin > 0 ? .965 : 1) + n * 7 + (f === 'office' ? 7 : 0) - 14 - F.age * 9 - (n > 4 ? (n - 4) * 12 : 0);
    const nx = AGES[F.age + 1]; if (S.grow && !quiet && nx && day * D().grow >= nx.day && F.coin >= nx.cost) { F.coin -= nx.cost; F.age++; news(`Money has reached the ${FAC[f].name} fleet. Its ships are ${['', 'sailing in pairs', 'armoured now', 'out in full strength'][F.age]}.`); toast(`${FAC[f].name}: stronger ships are out`, 4200); }
    if (F.coin < -60) { F.coin = 160; if (F.age) { F.age--; news(`${FAC[f].name} crews have gone unpaid, and the best ships are laid up.`); } else if (n > 1 && !S.war) { const t = FACS.filter(q => q !== f).sort((a, b) => S.fac[b].coin - S.fac[a].coin)[0]; flip([...S.flag.keys()].filter(i => S.flag[i] === f && i).pop(), t); } }
  }
  // hungry harbours change flags: shortages decide where, money decides who
  if (day % 6 === 0 && day > 8 && S.grow && !quiet && !S.war) {
    const hungry = i => S.stock[i].filter(q => q < 6).length, t = [2, 4, 7, 10, 12].filter(i => hungry(i) >= 3).sort((a, b) => hungry(b) - hungry(a))[0];
    if (t !== undefined && R() < .6) { const c = FACS.filter(f => f !== S.flag[t] && S.flag.filter(q => q === f).length < 5), sum = c.reduce((a, f) => a + Math.max(50, S.fac[f].coin), 0); let z = R() * sum, w = c[0]; for (const f of c) { z -= Math.max(50, S.fac[f].coin); if (z <= 0) { w = f; break; } } S.fac[w].coin -= 200; flip(t, w); }
  }
  if (S.debt > 0) { S.debt += D().debt; if (S.debt > 3600 && day % 12 === 0) S.bail = 1; }
  if (day % 4 === 0) FACS.forEach(f => { if (S.std[f] < FAC[f].start) S.std[f]++; });
  dayFleet(day); dayHolds(day); warDay(day); moodDay(day);
}
function flip(i, f) { if (i === undefined || i < 1) return; const was = S.flag[i]; S.flag[i] = f; news(`${PORTS[i].name} has taken down the flag of the ${FAC[was].name} and raised that of the ${FAC[f].name}.`); toast(`${PORTS[i].name} now flies ${FAC[f].name} colours`, 4200); drawFlags(); }

// ---- notices, posted by whoever holds the harbour ----
function makeBoard(i) {
  const d = Math.floor(S.day / 2); if (S.boardDay[i] === d && S.board[i]) return; S.boardDay[i] = d; const out = [], own = S.flag[i], f = FACS.includes(own) ? own : 'league';
  const open = PORTS.map((p, n) => n).filter(n => n !== i && portOpen(n)).sort((a, b) => Math.hypot(PORTS[a].x - PORTS[i].x, PORTS[a].z - PORTS[i].z) - Math.hypot(PORTS[b].x - PORTS[i].x, PORTS[b].z - PORTS[i].z)).slice(0, 7), to = pick(open); const n = 2 + (R() * 4 | 0), dist = Math.hypot(PORTS[i].x - PORTS[to].x, PORTS[i].z - PORTS[to].z);
  out.push({ type: 'haul', fac: f, to, n, what: R() * 5 | 0, pay: Math.round((30 + dist * .13 + n * 9) / 5) * 5 });
  const foe = own === 'you' ? (l => l.length ? l : ['loose'])(FACS.filter(hates)) : FACS.filter(q => atWar(q, f)); if (foe.length) for (let q = 0; q < 60; q++) { const x = clamp(PORTS[i].x + (R() * 2 - 1) * 260, -1120, 1120), z = clamp(PORTS[i].z + (R() * 2 - 1) * 260, -1120, 1120); if (sdf(x, z) > 30 && PORTS.every(p => Math.hypot(p.x - x, p.z - z) > 120)) { out.push({ type: 'hunt', fac: f, foe: pick(foe), who: R() * ROGUES.length | 0, x, z, pay: 120 + S.lit.length * 45 + (R() * 5 | 0) * 10 }); break; } }
  const low = GOODS.map((g, k) => k).sort((a, b) => S.stock[i][a] - S.stock[i][b])[0]; if (S.stock[i][low] < 7) { const m = 3 + (R() * 3 | 0); out.push({ type: 'supply', fac: f, to: i, k: low, n: m, pay: Math.round(GOODS[low].base * m * 1.9 / 5) * 5 }); }
  S.board[i] = out;
}
const PARCEL = ['wedding hats', 'sealed letters', 'other people’s teeth', 'choir bells', 'very old cheese'];
const jobTitle = j => j.type === 'haul' ? `Carry ${PARCEL[j.what]} to ${PORTS[j.to].name}` : j.type === 'supply' ? `Bring ${j.n} ${GOODS[j.k].name.toLowerCase()} to ${PORTS[j.to].name}` : `Stop ${ROGUES[j.who]}`;
const jobText = j => (j.type === 'haul' ? `Takes up ${j.n} crates. Pays ${j.pay} coin on arrival` : j.type === 'supply' ? `They have run short. Pays ${j.pay} coin, well over the market` : `${j.foe === 'tide' ? 'An' : 'A'} ${FAC[j.foe || 'loose'].name} captain. Pays ${j.pay} coin when sunk or boarded`) + (j.fac ? `, and 5 standing with the ${FAC[j.fac].name}.` : '.');
