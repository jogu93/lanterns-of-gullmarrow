// The four outer waters: what is different in each, what floats in them, and the six captains who came before.
const WATER = {
  home: { n: 'Home Waters', s: 'Eight harbours, five lighthouses, and most of the people who know your name.' },
  tangle: { n: 'The Tangle', fac: 'loose', s: 'A drowned forest where the Loose Ends live. The channels are too narrow for big ships and full of wrecks worth searching. Sound carries here: every gun you fire tells someone where you are.' },
  glass: { n: 'The Glassfields', fac: 'guild', s: 'Hot shallows over the Furnace Guild’s fires. Steam vents throw ships about, so watch for the red rings. Your hull slowly heats up. Harbours cool it, and Guild shipyards sell a lining that keeps it cool for good.' },
  hush: { n: 'The Hush', fac: 'tide', s: 'The Undertide’s home, and the Murk at its deepest. Everything is backwards here: a bright lamp draws the eels, and a shaded one keeps you safe. Follow the chiming posts.' },
  reach: { n: 'Ledger Reach', fac: 'office', s: 'Candle Office water. Searchlights sweep the lanes, and anyone caught without papers is chased. The Loose Ends sell forged papers in their taverns, or you can slip between the beams.' }
};
const waterNow = () => waterAt(P.x, P.z), portOpen = i => !((i === 9 || i === 10) && S.pim < 2);
const papersOk = () => has('lyle') || S.papers > S.day || std('office') >= 15 || owned().some(i => HOLDS[i].papers), cool = () => S.lining || std('guild') >= 30;

// ---- the chart fills in as you go: 24 rows of 24 squares, 100 paces each ----
const homeMap = () => Array.from({ length: 24 }, (_, j) => j < 6 || j > 17 ? 0 : 0b000000111111111111000000);
const known = (x, z) => !!(S.map[clamp(Math.floor(z / 100) + 12, 0, 23)] >> clamp(Math.floor(x / 100) + 12, 0, 23) & 1);
function reveal(x, z, r) { for (let j = 0; j < 24; j++) for (let i = 0; i < 24; i++) if (Math.hypot((i - 11.5) * 100 - x, (j - 11.5) * 100 - z) < r) S.map[j] |= 1 << i; }
function chartScrap() { const o = [...PORTS, ...HOLDS].filter(p => !known(p.x, p.z)); if (!o.length) return false; const p = o.sort((a, b) => Math.hypot(a.x - P.x, a.z - P.z) - Math.hypot(b.x - P.x, b.z - P.z))[R() * Math.min(3, o.length) | 0]; reveal(p.x, p.z, 160); toast(`The scrap shows ${p.name}, in ${WATER[waterAt(p.x, p.z)].n}`, 4500); return true; }

// ---- lamps near the camera get the shader’s few light slots ----
const spotsNow = [];
function nearLamps(cx, cz) {
  const l = PORTS.map((p, i) => [p.x, p.z, PORTR(i)]), b = beaconAt(); if (b !== undefined) l.push([HOLDS[b].x, HOLDS[b].z, 85]); for (const s of spotsNow) l.push([s.x, s.z, 24]);
  return l.sort((a, b) => Math.hypot(a[0] - cx, a[1] - cz) - a[2] - Math.hypot(b[0] - cx, b[1] - cz) + b[2]);
}

// ---- floating things, modelled once and shared ----
const propMesh = (() => {
  const vent = new Kit(); vent.add(cyl(2, 5, 2.2, 9), 0x8f4a3a, 0, .2, 0).add(cyl(1.4, 1.4, .5, 9), 0xffb84d, 0, 1.4, 0); for (let i = 0; i < 5; i++) vent.add(ico(1.1), 0xb5603f, Math.sin(i * 1.26) * 4.6, .2, Math.cos(i * 1.26) * 4.6);
  const chime = new Kit(); chime.add(cyl(.2, .3, 9, 5), 0x6b4fa0, 0, 3.6, 0).add(box(3, .3, .3), 0x6b4fa0, 0, 8, 0).add(cyl(.3, .8, 1.3, 7), 0xb98cff, 1.2, 7, 0).add(cyl(.2, .6, 1, 7), 0x8fd8c8, -1.1, 7.1, 0);
  const raft = new Kit(); raft.add(box(7, .8, 6), 0xb97a50, 0, .6, 0).add(cyl(.15, .2, 6, 5), 0x7a3b2e, -2, 3.6, 0).add(box(2.6, 1.7, .1), 0xfff1d6, -.7, 5.6, 0).add(box(1.6, 1.4, 1.6), 0xe0a870, 1.8, 1.6, 1.4);
  const trunk = new Kit(); trunk.add(cyl(.35, .8, 8, 6), 0x4d3a30, 0, 3, 0, .08, 0, .12).add(cyl(.15, .3, 3, 5), 0x4d3a30, 1.1, 5.4, 0, 0, 0, -1).add(ico(1.7), 0x5c8f4a, -.6, 7.6, .3, 0, 0, 0, [1.2, .5, 1.2]).add(ico(1), 0x79a352, 2.2, 6.2, 0, 0, 0, 0, [1.2, .5, 1.2]);
  const shard = new Kit(); shard.add(cone(1.1, 6, 5), 0x9fe8dc, 0, 2, 0, .2, 0, .15).add(cone(.8, 4, 5), 0xffd08a, 1.5, 1.2, .5, 0, 0, -.35).add(cone(.6, 3, 5), 0xd8fff6, -1.2, 1, .7, .3, 0, .4);
  const reed = new Kit(); for (let i = 0; i < 6; i++) reed.add(cyl(.08, .14, 5 + i % 3, 4), 0x8d6bd0, Math.sin(i * 1.05) * 1.3, 2, Math.cos(i * 1.05) * 1.3, .1, 0, (i % 3 - 1) * .15); reed.add(ico(.4), 0xd8c4ff, .4, 5, .4).add(ico(.35), 0xd8c4ff, -.9, 5.6, -.4);
  const buoy = new Kit(); buoy.add(cyl(1, 1.6, 1.8, 7), 0xd9dbe6, 0, .7, 0).add(cone(.8, 2.4, 6), 0x3b3550, 0, 2.7, 0);
  return { vent, chime, raft, trunk, shard, reed, buoy };
})();
const geoOf = {}, propGeo = k => geoOf[k] || (geoOf[k] = k === 'wreck' ? shipModel('hauler').userData.body.geometry : propMesh[k].geo());
const FLOATS = [...WRECKS.map((o, i) => ({ ...o, k: 'wreck', i })), ...VENTS.map((o, i) => ({ ...o, k: 'vent', i })), ...CHIMES.map((o, i) => ({ ...o, k: 'chime', i }))];
const beamG = new T3.CylinderGeometry(11, .7, 1, 12, 1, true).translate(0, .5, 0).rotateX(Math.PI / 2), beamM = new T3.MeshBasicMaterial({ color: 0xeaf6ff, transparent: true, opacity: .16, depthWrite: false, side: T3.DoubleSide });
// scenery that belongs to a water, strewn by position so it is always in the same place
const STREW = ['trunk', 'shard', 'reed', 'buoy'].map(k => pool(propGeo(k), solid, 70, true)); let strewAt = '';
const strewHash = (i, j) => { const v = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return v - Math.floor(v); };
function strew(cx, cz) {
  const C = 17, ci = Math.round(cx / C), cj = Math.round(cz / C), key = (ci >> 1) + ',' + (cj >> 1); if (key === strewAt) return; strewAt = key; const n = [0, 0, 0, 0], W = Math.ceil(Math.min(230, U.uFade.value.y) / C);
  for (let j = -W; j <= W; j++) for (let i = -W; i <= W; i++) {
    const a = strewHash(ci + i, cj + j), x = (ci + i + a * .8) * C, z = (cj + j + strewHash(cj + j, ci + i) * .8) * C, w = waterAt(x, z); if (w === 'home') continue; const q = w === 'tangle' ? 0 : w === 'glass' ? 1 : w === 'hush' ? 2 : 3; if (n[q] >= 70) continue; let X = x, Z = z;
    if (q === 3) { if ((ci + i) % 5 || (cj + j) % 5) continue; X = (ci + i) * C; Z = (cj + j) * C; if (sdf(X, Z) < 12) continue; } else { const d = sdf(x, z); if (d < -1 || d > (q === 0 ? 11 : 7) || a > (q ? .7 : .85)) continue; if ([...PORTS, ...HOLDS].some(p => Math.hypot(p.dx - x, p.dz - z) < 26)) continue; }
    put(STREW[q], n[q]++, X, 0, Z, q === 3 ? 1 : .8 + a * .5, undefined, undefined, a * 40);
  }
  STREW.forEach((m, q) => wipe(m, n[q]));
}
function showFloats(t) {
  const cx = U.uF.value.x, cz = U.uF.value.y, far = U.uFade.value.y + 20; if (G.mode !== 'sea') return;
  for (const o of FLOATS) { const near = Math.abs(o.x - cx) < far && Math.abs(o.z - cz) < far && !(o.k === 'wreck' && S.wreckAt[o.i] > S.day); if (near && !o.g) { o.g = new T3.Group(); o.m = new T3.Mesh(propGeo(o.k), solid); if (o.k === 'wreck') { o.m.rotation.set(.22, 0, .62); o.m.position.y = -2.2; } o.g.add(o.m); o.g.rotation.y = o.p || 0; if (o.k !== 'wreck') { o.gl = glow(o.k === 'vent' ? 0xff8d4d : 0xb98cff, o.k === 'vent' ? 13 : 17); o.gl.position.y = o.k === 'vent' ? 2 : 7; o.g.add(o.gl); } else { o.gl = glow(0xffe28a, 8); o.gl.position.y = 3; o.g.add(o.gl); } o.g.position.set(o.x, 0, o.z); scene.add(o.g); } if (o.g) { o.g.visible = near; if (near && o.k !== 'vent') { o.g.position.y = waveH(o.x, o.z, t) * .6; o.g.rotation.z = Math.sin(t * 1.3 + o.i) * .06 + (o.ring || 0) * Math.sin(t * 9) * .2; } } }
  spotsNow.length = 0; for (const s of TOWERS) { const on = s.g && s.g.visible; if (on && !s.beam) { s.beam = new T3.Mesh(beamG, beamM); scene.add(s.beam); } if (s.beam) s.beam.visible = !!on; if (!on) continue; const a = (s.sweep % 2 ? 1 : -1) * t * .3 + s.sweep * 1.7, r = 62 + 34 * Math.sin(t * .23 + s.sweep * 2.1), x = s.x + Math.sin(a) * r, z = s.z + Math.cos(a) * r; spotsNow.push({ x, z, s }); s.beam.position.set(s.x, s.eye, s.z); s.beam.lookAt(x, 0, z); s.beam.scale.set(1, 1, Math.hypot(r, s.eye)); }
  if (G.enc) { const e = G.enc; e.g.position.y = waveH(e.x, e.z, t) * .7; e.g.rotation.z = Math.sin(t * 1.1) * .05; }
}

// ---- moment to moment ----
function stepWater(dt, t) {
  const w = waterNow(); if ((G.mapT = (G.mapT || 0) - dt) < 0) { G.mapT = .6; reveal(P.x, P.z, 175); }
  if (w !== G.water && !G.fightT) { const first = !S.wat[w] && w !== 'home'; G.water = w; if (first) { S.wat[w] = 1; Snd.play('good'); say(WATER[w].n, w === 'hush' && S.pim < 2 ? 'No harbour here will open to a stranger yet' : `Mostly held by the ${FAC[WATER[w].fac].name}`, FACES[WATER[w].fac], WATER[w].s, [{ t: 'Steady as she goes' }]); save(1); } else toast(WATER[w].n, 1800); }
  // heat
  const hot = w === 'glass' && !cool() && !PORTS.some((p, i) => Math.hypot(P.x - p.x, P.z - p.z) < PORTR(i)); S.heat = clamp(S.heat + dt * (hot ? 1.15 : -6), 0, 100); if (S.heat >= 100 && (G.burnT = (G.burnT || 0) - dt) < 0) { G.burnT = 2; hurt(4); toast('The hull is scorching. Reach a harbour or leave the Glassfields!', 2200); } else if (S.heat > 60 && !G.heatTold) { G.heatTold = 1; toast('The hull is getting hot. Harbours cool it.', 3500); } if (S.heat < 5) G.heatTold = 0;
  if (w === 'glass') for (const v of VENTS) { if (Math.abs(v.x - P.x) > 170 || Math.abs(v.z - P.z) > 170) continue; v.t = (v.t ?? v.r * 6) - dt; if (v.t < 0) { v.t = 6.5 + R() * 3; G.shots.push({ x0: v.x, z0: v.z, tx: v.x, tz: v.z, t: 0, T: 1.9 * D().T, dmg: 6, by: { vent: 1 }, r: 15 }); } }
  if (G.kick) { P.x += G.kick.x * dt; P.z += G.kick.z * dt; const k = Math.exp(-2.6 * dt); G.kick.x *= k; G.kick.z *= k; if (Math.hypot(G.kick.x, G.kick.z) < 1) G.kick = null; }
  if (w === 'hush') for (const c of CHIMES) { c.ring = Math.max(0, (c.ring || 0) - dt * .5); if (Math.hypot(c.x - P.x, c.z - P.z) < 30) { if (!c.in) { c.in = 1; c.ring = 1; Snd.bell(BELLS[c.f].f); } } else c.in = 0; }
  if (w === 'reach' && !G.dead) {
    const s = spotsNow.find(q => Math.hypot(q.x - P.x, q.z - P.z) < 23); G.quietT = Math.max(0, (G.quietT || 0) - dt); if (s && !G.quietT) { G.beamT = (G.beamT || 0) + dt; if (G.beamT > .7) { G.beamT = 0; if (papersOk()) { G.quietT = 40; Snd.play('tap'); toast('Your papers pass. The searchlight moves on.', 2200); } else { G.quietT = 34; Snd.play('no'); toast('“Papers!” The searchlight has you. Cutters are coming.', 3200); for (let i = 0; i < (ageOf('office') > 1 ? 3 : 2); i++) { const q = openSpot(95, 135); if (q) spawn(i > 1 ? 'barge' : 'cutter', q[0], q[1], { tag: 'patrol', seenT: 24 }); } } } } else G.beamT = 0;
  }
  stepEnc(dt);
}
function loud() { if (waterNow() !== 'tangle') return; if (!S.tips.loud) { S.tips.loud = 1; toast('The shot echoes for miles. Everyone in the Tangle heard that.', 3500); } G.ships.forEach(s => { if (foe(s) && up(s) && Math.hypot(s.x - P.x, s.z - P.z) < 240) s.seenT = Math.max(s.seenT, 9); }); }
const wreckBy = () => P.v < 15 && WRECKS.findIndex((o, i) => !(S.wreckAt[i] > S.day) && Math.hypot(o.x - P.x, o.z - P.z) < 17);
function searchWreck(i) {
  S.wreckAt[i] = S.day + 12; const room = holdMax() - holdUsed(), k = pick([1, 2, 3, 7, 8, 9]), n = Math.min(room, k === 9 ? 1 : 2 + (R() * 3 | 0)), c = 20 + (R() * 50 | 0); S.coin += c; S.cargo[k] += n; S.st.wrecks = (S.st.wrecks || 0) + 1; Snd.play('coin'); burst(P.x, 3, P.z, 10, [0xe0a870, 0xffe28a], 8, 9);
  toast(`${c} coin${n ? ` and ${n} ${GOODS[k].name.toLowerCase()}` : '. No room in the hold for the rest'}`, 3000);
  if (waterNow() === 'tangle' && R() < .3) { for (let j = 0; j < 2; j++) { const q = openSpot(80, 115); if (q) spawn('raider', q[0], q[1], { tag: 'patrol', fac: 'loose', seenT: 20 }); } setTimeout(() => toast('Somebody was using that wreck as bait', 3000), 3200); }
}

// ---- small scenes at sea ----
const give = (k, n) => { const m = Math.min(n, holdMax() - holdUsed()); S.cargo[gi(k)] += Math.max(0, m); return m; };
const ENC = [
  { who: 'Resigned clerks', role: 'Six of them, on a door', f: 'office', x: '“We all resigned at once, and then we realised it was the Office’s boat.” They have a filing cabinet with them. It seems to be load-bearing.', o: () => [{ t: 'Take them aboard', s: 'They will settle on an island of yours', f: () => { S.spare += 2; return moved({ league: 2, office: -2 }) + '. Two of them can bake.'; } }, { t: 'Buy the cabinet for 30 coin', s: 'It is full of blank forms', f: () => { if (S.coin < 30) return 'You turn out your pockets. They turn out theirs, in sympathy.'; S.coin -= 30; S.papers = Math.max(S.papers, S.day + 8); return 'Good for eight days of convincing papers in Ledger Reach.'; } }] },
  { who: 'A becalmed hauler', role: 'The mast is in three pieces', f: 'hauler', x: '“It’s all right, we’re only sinking slowly.” There is a child on deck keeping score of the waves.', o: () => [{ t: 'Give them 3 timber', s: `You have ${S.cargo[gi('timber')]}`, f: () => { if (S.cargo[gi('timber')] < 3) return 'You haven’t three to give. You leave them a bucket and feel badly about it.'; S.cargo[gi('timber')] -= 3; S.coin += 70; return 'They insist on paying 70 coin. ' + moved({ league: 5 }) + '.'; } }, { t: 'Tow them for an hour', s: 'Costs a little time', f: () => { S.day += .3; return moved({ league: 3 }) + '. The child awards you eleven points.'; } }] },
  { who: 'Two patrols, arguing', role: 'Office and Guild, over a line on the water', f: 'guild', x: 'Each captain has a chart that puts the border on the other side of the other captain. They both turn to you.', o: () => [{ t: 'It’s Guild water', f: () => moved({ guild: 6, office: -3 }) + '.' }, { t: 'It’s Office water', f: () => moved({ office: 6, guild: -3 }) + '.' }, { t: 'What line?', s: 'Neither will thank you. Someone is bound to laugh', f: () => moved({ loose: 4 }) + '. By nightfall it is a joke in every tavern in the Tangle.' }] },
  { who: 'The floating market', role: 'Four boats tied together. It is only ever here in the Murk', f: 'tide', x: '“We don’t advertise.” The stallholder uncovers one shallow basket. The pearls in it are the only light for a mile.', o: () => { const c = 95; return [{ t: `Buy a pearl for ${c} coin`, s: 'Worth more almost anywhere', f: () => { if (S.coin < c || holdUsed() >= holdMax()) return 'You haven’t the coin, or the room. She covers the basket again, kindly.'; S.coin -= c; give('pearl', 1); return 'She wraps it in a leaf and tells you its name.'; } }, { t: 'Swap 3 grain for one', s: `You have ${S.cargo[gi('grain')]}`, f: () => { if (S.cargo[gi('grain')] < 3) return 'You have not got three grain. She has not got all night.'; S.cargo[gi('grain')] -= 3; give('pearl', 1); return moved({ tide: 3 }) + '. She looks like she got the better of it.'; } }]; } },
  { who: 'A boat full of moths', role: 'One keeper, very still', f: 'league', x: '“Don’t breathe on them. They’re bound for Umberhithe and they’re in a mood.” Several of the moths are repeating, in a tiny voice, something about a buried strongbox.', o: () => [{ t: 'Listen carefully', f: () => { const c = 40 + (R() * 60 | 0); S.coin += c; return `They were right about the strongbox. ${c} coin.`; } }, { t: 'Escort them a mile', f: () => { give('silk', 1); return moved({ league: 3 }) + '. The keeper pays you in moth silk.'; } }] },
  { who: 'A raider, waving a tablecloth', role: 'Out of powder, out of luck, out of biscuits', f: 'loose', x: '“Look. I could pretend this is an ambush, or you could just share your lunch.”', o: () => [{ t: 'Share lunch', s: `Costs 2 saltplums. You have ${S.cargo[0]}`, f: () => { if (S.cargo[0] < 2) return 'You have no plums. You share an awkward silence instead.'; S.cargo[0] -= 2; chartScrap(); return moved({ loose: 7 }) + '. She draws you a map on the tablecloth.'; } }, { t: 'Relieve her of the ship’s cat', s: 'It was hers, but it has opinions', f: () => moved({ loose: -2 }) + '. The cat stays one night, eats the best rope, and leaves with a passing hauler.' }] },
  { who: 'A buoy with a letterbox', role: 'Collection: whenever', f: null, x: 'There are nine letters in it, all addressed to “Whoever is lighting the lamps”.', o: () => [{ t: 'Read them all', f: () => { S.coin += 25; return 'Six are thank-yous. Two are complaints about the glare. One is just a drawing of a boat with a very big smile, and 25 coin in small change.'; } }, { t: 'Answer the complaints', f: () => moved({ tide: 4 }) + '. You are not sure they will get there, but it seemed polite.' }] },
  { who: 'An Undertide ferry', role: 'Forty people and no lamp', f: 'tide', x: 'You nearly ran them down. Somebody was holding up a hand to stop you, and has been for some time.', o: () => [{ t: 'Shade the lamp and see them past', f: () => { S.bright = 0; return moved({ tide: 6 }) + '. The last person off the stern gives you a nod that feels like a medal.'; } }, { t: 'Give them 5 flasks of oil', s: 'For stoves, they say, not for lamps', f: () => { if (S.oil < 5) return 'You have barely enough for yourself. They have noticed.'; S.oil -= 5; return moved({ tide: 5, league: 1 }) + '.'; } }] },
  { who: 'Captain Nobody’s cousin', role: 'Selling second-hand weather', f: 'loose', x: '“Slightly used breeze? One careful owner.” It is a bottle. There is, somehow, a breeze in it.', o: () => [{ t: 'Buy it for 20 coin', f: () => { if (S.coin < 20) return 'Even at that price, no.'; S.coin -= 20; S.fed = S.day + 3; return 'You uncork it. For three days the sails are never quite empty.'; } }, { t: 'Ask what the catch is', f: () => 'He thinks for a long while. “It’s a bit salty,” he admits.' }] }
];
function stepEnc(dt) {
  const e = G.enc; if (e) { if (Math.hypot(e.x - P.x, e.z - P.z) > 290) { scene.remove(e.g); G.enc = null; } return; }
  if (G.fightT || G.boss || G.raid || !S.lit.length) return; if ((G.encT = (G.encT ?? 45) - dt) > 0) return; G.encT = 60 + R() * 60; const q = openSpot(115, 165); if (!q || nearPort(q[0], q[1], 110)) { G.encT = 8; return; }
  let o = ENC.map((_, i) => i).filter(i => !S.enc.includes(i)); if (!o.length) { S.enc = []; o = ENC.map((_, i) => i); } const i = pick(o), g = new T3.Group(), gl = glow(0xffe9a3, 15); g.add(new T3.Mesh(propGeo('raft'), solid), gl); gl.position.y = 6; const f = figure({ skin: '#c98d6b', coat: '#17a398', hat: 'brim', s: 1.6 }); f.position.set(.6, 1, -.6); g.add(f); g.position.set(q[0], 0, q[1]); scene.add(g); G.enc = { x: q[0], z: q[1], i, g };
}
function hail() { const e = G.enc, E = ENC[e.i]; S.enc.push(e.i); P.v = 0; scene.remove(e.g); G.enc = null; const done = r => { if (r) say(E.who, '', E.f && FACES[E.f], r, [{ t: 'Sail on' }]); save(1); }; say(E.who, E.role, E.f && FACES[E.f], E.x, [...E.o().map(c => ({ t: c.t, s: c.s, f: () => { Snd.play('good'); done(c.f()); } })), { t: 'Leave them to it' }]); }

// ---- the six before you ----
const PAGEOF = { 8: 5, 9: 2, 10: 3, 11: 4, 12: 0, 13: 1 };
const HOSTSAY = {
  8: '“The sixth of you asked to see one list, very politely, and read a different one. We never recovered the oilcloth it was wrapped in. There is a red flag on an island near here that nobody has filled in a form for.”',
  9: '“The third one stayed a whole winter. Mended our roofs. When the boats came looking, that one left so nobody else would have to. There’s a red flag, if you know where to look, and I do.”',
  10: '“The fourth captain couldn’t carry a tune. We were fond of them anyway. They tied something in oilcloth under a red flag and asked us to forget it. We remember everything, so that was silly.”',
  11: '“Number four? Five? One of you came through here with their boots smoking. Paid for the lining and never came back to have it fitted. Left something on an island first. Red flag. Can’t miss it.”',
  12: '“The first one got this far with no ship and one shoe. We sold them the other shoe. They buried a packet under a red flag and swore a lot.”',
  13: '“The second captain wouldn’t say who sent them. Went white when we guessed. There’s a red flag they planted, and nobody’s robbed it. We do have standards, on Tuesdays.”'
};
const PAGETXT = [
  ['First captain', '“Oriel gave me ten flasks and a blessing. I lit Candlewick, and that same night the Office put it out again and took my ship. I thought it was bad luck. The clerk said, very kindly, that they had been told to expect me.”'],
  ['Second captain', '“I asked the Loose Ends who told on me. They laughed. ‘Who knew you were going?’ they said. One person knew I was going. I don’t want to write it down, so I will only say she makes very good soup.”'],
  ['Third captain', '“The people in the Hush took me in. I told them about the lamps, and they told me about the lamp at Pennywhistle, the little harbour one. It wasn’t the Office who put that out. Somebody inside put it out for them.”'],
  ['Fourth captain', '“Grandmother Eft says a keeper came to her once, years back, crying. The Office had her son. One small lamp and he goes home, they told her. She did it. He went home. She never told him why it was dark.”'],
  ['Fifth captain', '“I found my own name on a Guild list, under Expected Losses. Five ships, five captains, all in debt, all from Pennywhistle. She sends people who can’t say no. I think she hopes one of us will be better at it than she was.”'],
  ['Sixth captain', '“I got into the ledger room. The note on the ship isn’t signed by a banker. It’s signed O. Tamsin. She borrowed against the ship to pay for the ship to undo the thing she did. I’m not angry. I’m going back to have it out with her, over soup.”\n\nThere is no more after that.']
];
function foundPage(n) {
  S.pages.push(n); const c = 120, k = S.pages.length; S.coin += c; Snd.play('light'); const [who, tx] = PAGETXT[n]; news(`Found a page from the ${who.toLowerCase()}’s log.`);
  say(who, `Page ${k} of 6, and ${c} coin sewn into the oilcloth`, null, tx, [{ t: k === 6 ? 'That is all of them' : 'Keep it dry' }]); if (k === 6) say('The six before you', '', null, 'Six pages, six hands, one name. The Magpie’s Debt was never the Office’s idea.\n\nOriel Tamsin will be at Pennywhistle. She always is.', [{ t: 'Set course for Pennywhistle', f: () => { S.course = { x: PORTS[0].dx, z: PORTS[0].dz, n: 'Pennywhistle' }; } }, { t: 'Not yet' }]); save(1);
}
function outerDock(i) {
  const n = PAGEOF[i]; if (n === undefined || S.pages.includes(n) || S.pageKnown.includes(n)) return; S.pageKnown.push(n); const s = PAGES[n], p = PORTS[i]; reveal(s.x, s.z, 130);
  say(p.host, p.role, p.face, (S.pageKnown.length > 1 ? '' : '“You’re the seventh, then. From Pennywhistle, with the lamps.”\n\n') + HOSTSAY[i] + `\n\nThey mark ${s.name} on your chart.`, [{ t: `Set course for ${s.name}`, f: () => { S.course = { x: s.x, z: s.z, n: s.name }; } }, { t: S.pageKnown.length > 1 ? 'Later' : 'Seventh?', s: 'It is on the chart when you want it' }]);
}
function confront() {
  S.secret = 1; say('Oriel Tamsin', 'She looks at the pages for a long time', PORTS[0].face, '“My boy was nine. They said one small lamp. I put it out with my own fingers, and by winter they had put out the other five and nobody could stop them, because they already had me.”\n\n“I have been sending people to fix it ever since. I should have gone myself. I was ashamed, and then I was old.”', [
    { t: 'You should tell the League', s: 'She will stand up and say it. The debt is struck out', f: () => { S.secret = 2; S.debt = 0; S.bail = 0; done(moved({ league: 12, tide: 8 }) + '. The hall is quiet, and then Mother Pilchard gets up and moves over to make room on the bench.\n\nThe League pays off the Magpie’s Debt by a show of hands. It is close, but it carries.'); } },
    { t: 'Keep it between us', s: 'She gives you what she saved', f: () => { S.secret = 3; S.coin += 900; done(moved({ league: 4 }) + '. She presses 900 coin on you, in a jar that used to hold plums. “For the seventh,” she says. “You’re the last. I promise you’re the last.”'); } },
    { t: 'Ask about the soup', s: 'It is what the sixth captain came back for', f: () => { S.secret = 4; S.debt = Math.round(S.debt / 2); S.hull = hullMax(); done(moved({ league: 8 }) + '. The sixth captain did come back. She is upstairs, in fact, asleep, and has been doing the accounts. She has halved your debt already. She was only waiting for you to ask.'); } }]);
  const done = t => { news('Oriel Tamsin told somebody the truth.'); Snd.play('light'); save(1); say('Oriel Tamsin', '', PORTS[0].face, t, [{ t: 'Finish the soup' }]); };
}
// sail straight to an island you hold, once every ten days
const hopReady = () => S.day >= S.hop && !G.fightT && !G.boss && !G.raid;
function hopTo(i) { const h = spot(i); S.hop = S.day + (S.war ? 6 : 10); S.day += .7; G.ships.filter(s => s.mine !== 3).forEach(removeShip); G.ships.forEach(s => { s.x = h.dx + dirX(h.dock) * 40; s.z = h.dz + dirZ(h.dock) * 40; }); G.shots = []; G.eels = []; P.x = h.dx + dirX(h.dock) * 10; P.z = h.dz + dirZ(h.dock) * 10; P.a = h.dock + Math.PI; P.v = 0; camD = 0; musterFleet(); Snd.play('surge'); toast(`The crew know the way blindfold. ${h.name}, most of a day later.`, 3500); save(1); }
