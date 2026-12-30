// Islands you hold, and the ships you own.
const BUILD = [
  { id: 'slipway', name: 'Slipway', does: 'Repairs here, and room for one more ship', coin: 250, wood: 4 },
  { id: 'store', name: 'Storehouse', does: 'Stores 60 crates instead of 20', coin: 120, wood: 3 },
  { id: 'workshop', name: 'Workshop', does: 'Turns stored timber and inkstone into powder', coin: 200, wood: 3 },
  { id: 'longhouse', name: 'Longhouse', does: 'Homes for 8 people. Each pays 2 coin a day', coin: 150, wood: 5 },
  { id: 'lookout', name: 'Lookout', does: 'More warning of raids, and every ship nearby on your chart', coin: 100, wood: 3 },
  { id: 'battery', name: 'Battery', does: 'Fires on attackers and stiffens the garrison', coin: 220, wood: 2 },
  { id: 'garden', name: 'Kitchen garden', does: 'Grows 1 grain a day and sends you off quicker for 5 days', coin: 90, wood: 1 },
  { id: 'beacon', name: 'Beacon', does: 'Clears the Murk around the island. The League approves, the Undertide do not', coin: 180, wood: 3, not: 'mooring' },
  { id: 'mooring', name: 'Dark mooring', does: 'Keeps eels friendly nearby. The Undertide approve, the League do not', coin: 180, wood: 3, not: 'beacon' }
];
const freshHolds = () => HOLDS.map(() => ({ own: 0, b: [], store: GOODS.map(() => 0), coin: 0, folk: 0, raid: null, lost: 0, clear: 0, hp: 100, since: 0, reb: null, grum: 0, seen: 0, force: 0 }));
const mine = i => S.hold[i].own, built = (i, b) => S.hold[i].own && S.hold[i].b.includes(b), inStore = i => S.hold[i].store.reduce((a, b) => a + b, 0), storeMax = i => built(i, 'store') ? 60 : 20;
const holdName = i => spotName(i), owned = () => HOLDS.map((h, i) => i).filter(mine);
const holdIncome = i => 4 + S.hold[i].folk * 2 + (HOLDS[i].toll || 0);
const garrison = i => i > 99 ? 1 + S.fort[i - 100].g * 1.7 + S.fleet.filter(f => f.post === 'guard' && f.at === i).length * 1.6 : 1 + S.hold[i].folk / 4 + (built(i, 'battery') ? 2.5 : 0) + S.fleet.filter(f => f.post === 'guard' && f.at === i).length * 1.6;

function holdAct(i) {
  if (mine(i)) return openHold(i);
  const h = HOLDS[i], H = S.hold[i], f = S.held[i], own = f === 'free' ? 'Run by mutineers, for now' : `Claimed by the ${FAC[f].name}`, asks = Object.entries(h.ask).map(([g, n]) => [gi(g), n]), can = asks.every(([k, n]) => S.cargo[k] >= n), list = asks.map(([k, n]) => `${n} ${GOODS[k].name.toLowerCase()}`).join(' and ');
  if (H.clear === 2) return startFoot(ISLES.find(s => s.kind === 'hold' && s.i === i), 'storm');
  if (owned().length > (S.war ? 7 : 3)) { P.v = 0; return say(h.name, `${h.folk}`, h.face, S.war ? 'They would have you, but you already hold eight islands. Any more and you would need a clerk, and we know where that ends.' : 'They would have you, but you already hold four islands, and nobody can mind five. Not even you.', [{ t: 'Fair enough' }]); }
  P.v = 0; say(h.name, `${h.folk}. ${own}`, h.face, `${h.plea}\n\n${h.gift}. ${h.flaw}. Room for ${h.plots} buildings.`, [
    { t: `Give them ${list}`, s: can ? 'You will be asked to stay. No one takes offence' : `You have ${asks.map(([k]) => S.cargo[k]).join(' and ')}. Come back with the rest`, f: () => { if (!can) { Snd.play('no'); return; } asks.forEach(([k, n]) => { S.cargo[k] -= n; }); takeHold(i, 'ask'); } },
    ...(f === 'free' ? [{ t: `Win them over for ${Math.round(h.price / 5)} coin`, s: 'They want a better roof and a say in things. You can promise both', f: () => { const c = Math.round(h.price / 5); if (S.coin < c) { Snd.play('no'); toast('Not enough coin'); return; } S.coin -= c; takeHold(i, 'mutiny'); } }, ...(H.reb && H.reb.was !== 'you' ? [{ t: `Talk them back round for the ${FAC[H.reb.was].name}`, s: `${FAC[H.reb.was].name} +12, and 90 coin`, f: () => { const w = H.reb.was; S.coin += 90; giveSpot(i, w); Snd.play('good'); news(`${h.name} was talked out of its mutiny.`); toast(moved({ [w]: 12 })); save(1); } }] : [])] : []), ...(warOn() && FACS.includes(f) && !signed(f) && std(f) >= signNeed(f) && DEMAND[f].ok() ? [{ t: 'Ask them to sign the Accord', s: DEMAND[f].t, f: () => sign(f) }] : []), ...(f === 'free' ? [] : [{ t: `Charter it for ${h.price} coin`, s: std(f) < 15 ? `The ${FAC[f].name} would want 15 standing. You have ${Math.round(std(f))}` : `Bought fair and square from the ${FAC[f].name}`, f: () => { if (S.coin < h.price || std(f) < 15) { Snd.play('no'); toast(std(f) < 15 ? 'They do not trust you with it yet' : 'Not enough coin'); return; } S.coin -= h.price; S.fac[f].coin += h.price; takeHold(i, 'charter'); } }]),
    { t: 'Take it by force', s: `Beat ${h.guard.length} ships, then land. Costs ${signed(f) ? '40 standing and their name on the Accord' : '15 standing'}, and the people leave`, f: () => { H.clear = 1; (S.war && f !== h.claim ? h.guard.map(() => pick(FAC[f].kinds)) : h.guard).forEach((k, n) => { const a = h.dock + (n - 1) * .9, d = h.R + 42; const s = spawn(k, h.x + dirX(a) * d, h.z + dirZ(a) * d, { tag: 'guard', ...(S.war ? { fac: f } : {}), hold: i, seenT: 30 }); s.home = [h.dx, h.dz]; }); toast('The guard ships are slipping their moorings', 3600); } },
    { t: 'Leave it be' }]);
}
function takeHold(i, how) {
  const h = HOLDS[i], H = S.hold[i], was = S.held[i], tore = how === 'force' && signed(was); if (tore) S.accord = S.accord.filter(q => q !== was); if (S.war) S.war.camps = S.war.camps.filter(c => c.id !== i); Object.assign(H, { reb: null, grum: 0, seen: Math.floor(S.day), force: how === 'force' ? 1 : 0, own: 1, clear: 0, hp: 100, raid: null, lost: 0, folk: how === 'force' ? 0 : how === 'ask' || how === 'mutiny' ? 4 : 2, since: Math.floor(S.day) }); Snd.play('light'); drawFlags(); save(1); news(`${h.name} is flying your colours.`);
  const m = how === 'force' ? moved({ loose: 3, [was]: tore ? -40 : -15 }) : how === 'ask' ? moved({ league: 2, [was]: 2 }) : how === 'mutiny' ? moved({ league: 1 }) : moved({ [was]: 4 });
  say(h.name, 'Yours', h.face, how === 'force' ? `The last of them row away without looking back. It is very quiet, and it is yours.\n\n${m}.` : `Somebody has found a flag. Somebody else has found a pole. ${how === 'mutiny' ? 'Everybody stays. They have already drawn up a rota, and you are on it.' : how === 'ask' ? 'Four people stay on, and they have opinions about where things should go.' : 'The papers are signed, and two people stay to show you where the well is.'}\n\n${m}.`, [{ t: 'Look around', f: () => openHold(i) }]); checkSea();
}
function loseHold(i, why, to) { const H = S.hold[i], h = HOLDS[i]; if (to) S.held[i] = to; Object.assign(H, { since: Math.floor(S.day), grum: 0, lost: 0, own: 0, b: H.b.slice(0, 1), store: GOODS.map(() => 0), coin: 0, folk: 0, raid: null, clear: 0 }); S.fleet.forEach(f => { if (f.at === i) { f.post = 'with'; f.at = -1; } }); drawHold(i); drawFlags(); news(`${h.name} was lost${why}.`); toast(`${h.name} has been taken from you`, 4500); checkSea(); }
const raidFoes = () => { const l = FACS.filter(f => hates(f) && !signed(f)); return l.length ? l : ['loose']; };
function dayHolds(day) {
  owned().forEach(i => {
    const H = S.hold[i], h = HOLDS[i], cap = holdIncome(i) * 10; H.coin = Math.min(cap, H.coin + holdIncome(i)); H.hp = Math.min(100, H.hp + 8);
    const room = () => inStore(i) < storeMax(i); if (built(i, 'garden') && room()) H.store[gi('grain')]++;
    if (built(i, 'workshop')) for (let n = 0; n < (h.fast ? 2 : 1); n++) if (H.store[gi('timber')] && H.store[gi('ink')]) { H.store[gi('timber')]--; H.store[gi('ink')]--; H.store[gi('powder')]++; }
    if (built(i, 'longhouse') && H.folk < 8 && day % 3 === 0) { H.folk++; if (S.spare) { S.spare--; H.folk = Math.min(8, H.folk + 1); } }
    if (h.grows && day % h.grows[1] === 0 && room()) H.store[gi(h.grows[0])]++;
    if (h.homely && H.folk < 4 && day % 3 === 0) H.folk++;
    if (i === 1 && day % 12 === 0 && H.coin > 20) { H.coin -= 20; news('Old Bellows shook again. Twenty coin of crockery.'); }
    if (!H.raid && !S.war && day - H.since > 16 && S.grow && !G.boss && !G.foot && !owned().some(q => S.hold[q].raid)) {
      const p = (.022 + .012 * Math.max(...raidFoes().map(ageOf))) * (h.hidden ? .5 : h.hot ? 2 : 1); if (R() < p) { H.raid = { day: day + (built(i, 'lookout') ? 9 : 6), f: pick(raidFoes()), plan: 'none' }; }
    }
    if (!warOn() && H.raid && day >= H.raid.day) { if (Math.hypot(P.x - h.dx, P.z - h.dz) < 330) liveRaid(i); else autoRaid(i); }
  });
}
function warnRaid(i) {
  const H = rec(i), q = H.raid, pay = 70 + 60 * ageOf(q.f); news(`${FAC[q.f].name} ships are gathering against ${holdName(i)}.`); Snd.play('no');
  say('Raid coming', `${holdName(i)}, in ${q.day - Math.floor(S.day)} days`, FACES[q.f], `${FAC[q.f].name} ships have been seen counting your roofs. The garrison is ${garrison(i) > 3.5 + ageOf(q.f) ? 'confident' : garrison(i) > 2 ? 'nervous but willing' : 'two people and a bucket'}.`, [
    { t: 'I’ll be there', s: 'Sail back before they arrive and fight them off', f: () => { courseTo(i); } },
    { t: 'Leave it to the garrison', s: i > 99 ? 'A stronger garrison or a guard ship improves the odds' : 'A battery, more people or a guard ship improve the odds' },
    { t: `Pay them ${pay} coin`, s: 'They go away, for now', f: () => { if (S.coin < pay) { Snd.play('no'); toast('Not enough coin. The raid is still coming'); return; } S.coin -= pay; S.fac[q.f].coin += pay; H.raid = null; H.since = Math.floor(S.day); Snd.play('coin'); } }]);
}
function liveRaid(i) {
  const H = rec(i), h = spot(i), f = H.raid.f, n = 2 + Math.min(2, ageOf(f)) + (warOn() ? D().more + (S.war.star === f ? 1 : 0) : 0); H.raid = null; H.since = Math.floor(S.day); H.hp = 100; G.raid = { i, f }; toast(`${h.name} is under attack!`, 4500);
  for (let q = 0; q < n; q++) { let a = h.dock + (q - (n - 1) / 2) * .5, d = h.R + 105; for (let t = 0; t < 12 && (sdf(h.x + dirX(a) * d, h.z + dirZ(a) * d) < 15); t++) a += .4; spawn(pick(FAC[f].kinds), h.x + dirX(a) * d, h.z + dirZ(a) * d, { tag: 'raid', fac: f, raid: i, seenT: 9 }); }
}
function endRaid(i, won, auto) {
  if (G.raid && G.raid.def) return endCamp(!won); const H = rec(i), by = G.raid ? G.raid.f : auto; G.raid = null; if (won) { cheer(6); S.fac[by].rob = (S.fac[by].rob || 0) + 1; H.lost = 0; S.coin += 60; toast(`${holdName(i)} is safe${auto ? '. The garrison held' : ''}. 60 coin from the wrecks.`, 4200); news(`A raid on ${holdName(i)} was beaten off.`); Snd.play('good'); return; }
  H.lost++; H.coin = 0; cheer(-6); if (i > 99) { if (H.g > 0) { H.g--; toast(`${holdName(i)} was plundered, and its garrison is thinner. It may not stand another.`, 5000); news(`${holdName(i)} was plundered.`); } else { giveSpot(i, by); news(`${holdName(i)} fell to the ${FAC[by].name}.`); } return; }
  H.store = H.store.map(n => n >> 1); H.folk = Math.max(0, H.folk - 2); if (H.b.length && R() < .5) { H.b.pop(); drawHold(i); } if (H.lost > 1) loseHold(i, ' after a second raid', S.war ? by : undefined); else { toast(`${holdName(i)} was plundered. One more defeat and it is gone.`, 5000); news(`${holdName(i)} was plundered.`); }
}
function autoRaid(i) { const f = rec(i).raid.f; rec(i).raid = null; rec(i).since = Math.floor(S.day); endRaid(i, garrison(i) * (.6 + R() * .9) > 2 + ageOf(f) * 1.3, f); }
function stepRaid(dt) {
  if (!G.raid) return; if (G.raid.def) return stepCamp(); const { i } = G.raid, H = rec(i), h = spot(i), l = G.ships.filter(s => s.raid === i && !s.beaten); if (!l.length) return endRaid(i, true); if (H.hp <= 0) { l.forEach(s => { s.state = 'gone'; s.tag = null; }); return endRaid(i, false); }
  if (Math.hypot(P.x - h.dx, P.z - h.dz) > 430) { l.forEach(removeShip); return endRaid(i, garrison(i) * (.6 + R() * .9) > l.length, G.raid.f); }
  if ((i > 99 ? H.g > 1 : built(i, 'battery')) && (G.batT = (G.batT || 0) - dt) < 0) { const t = l.find(s => Math.hypot(s.x - h.x, s.z - h.z) < 105); if (t) { G.batT = 2.6; fire({ x: h.x, z: h.z }, t.x + t.vx * 1.4, t.z + t.vz * 1.4, 16, 'mate', 1.4); } }
}

// ---- your ships ----
const HABITS = [{ id: 'bold', t: 'never retreats' }, { id: 'quick', t: 'reloads fast' }, { id: 'kind', t: 'tows the wounded' }, { id: 'sharp', t: 'hits harder' }];
const CAPS = ['Abel Crumb', 'Dorrit Vane', 'Sorrel Pike', 'Mim Oakley', 'Jonas Quay', 'Perpetua Finn', 'Wick Tallow', 'Hester Blythe', 'Odo Marsh'];
const fleetMax = () => Math.min(S.war ? 5 : 3, 1 + (yours().filter(i => i > 99).length > 2 ? 1 : 0) + owned().filter(i => built(i, 'slipway')).length + (yours().length ? 1 : 0));
const VALUE = { sloop: 340, hauler: 280, cutter: 260, raider: 240, skiff: 240, barge: 480, oiler: 320 };
function addShip(kind, name, hp = 1) { const used = S.fleet.map(f => f.cap), k = KIND[kind]; const e = { id: ++S.tick, kind, name, cap: pick(CAPS.filter(c => !used.includes(c))), habit: R() * HABITS.length | 0, max: Math.round(k.hp * 1.5), hp: 0, post: 'with', at: -1, owe: 0 }; e.hp = Math.round(e.max * hp); S.fleet.push(e); return e; }
function musterFleet() {
  G.ships.filter(s => s.mine === 1).forEach(removeShip); let n = 0; for (const f of S.fleet) if (f.post === 'with') { let a = P.a + Math.PI + (n % 2 ? .7 : -.7), d = 20 + (n >> 1) * 13; for (let t = 0; t < 14 && sdf(P.x + Math.sin(a) * d, P.z + Math.cos(a) * d) < 9; t++) { a += .45; d += 2; } const s = spawn(f.kind, P.x + Math.sin(a) * d, P.z + Math.cos(a) * d, { mine: 1, ref: f, slot: n }); s.max = f.max; s.hp = f.hp; s.name = f.name; s.a = P.a; n++; }
}
const ORDERS = [{ id: 'with', n: 'With me', s: 'They keep formation and share your target' }, { id: 'spread', n: 'Spread', s: 'They pick their own targets' }, { id: 'screen', n: 'Screen', s: 'They put themselves in the way' }, { id: 'off', n: 'Break off', s: 'They stop fighting and stay behind you' }];
function hurtMate(s, dmg) { if (s.state === 'sinking') return; s.hp -= dmg; if (s.ref) s.ref.hp = Math.max(1, s.hp); burst(s.x, 3, s.z, 7, [0xe0a870, 0xb8433a], 9, 11); Snd.play('hit', .4); if (s.hp <= 0) { s.state = 'sinking'; s.sinkT = 0; Snd.play('sink', .7); burst(s.x, 3, s.z, 22, [0xe0a870, 0xfff1d6], 14, 15); if (s.ref) { S.fleet = S.fleet.filter(f => f !== s.ref); S.spare = (S.spare || 0) + 1; news(`The ${s.name} was lost. ${s.ref.cap} was pulled out of the water.`); toast(`The ${s.name} is gone. ${s.ref.cap} is safe.`, 4200); } } }
function dayFleet() {
  for (const f of [...S.fleet]) {
    if (S.coin >= 3) { S.coin -= 3; f.owe = 0; } else if (++f.owe > 8) { S.fleet = S.fleet.filter(q => q !== f); G.ships.filter(s => s.ref === f).forEach(s => { s.mine = 0; s.ref = null; s.state = 'gone'; }); toast(`${f.cap} has not been paid and has sailed off in the ${f.name}`, 4500); continue; }
    if (f.post !== 'with') f.hp = Math.min(f.max, f.hp + 6);
    if (f.post === 'trade') {
      let b = null; for (let a = 0; a < PORTS.length; a++) for (let c = 0; c < PORTS.length; c++) if (a !== c && !hates(S.flag[a]) && !hates(S.flag[c])) GOODS.forEach((g, k) => { if (S.stock[a][k] < 6) return; const v = (price(c, k) - price(a, k)) * .8; if (!b || v > b.v) b = { v, a, c, k }; });
      if (b && b.v > 0) { const n = f.kind === 'hauler' ? 3 : 2; S.stock[b.a][b.k] -= n; S.stock[b.c][b.k] += n; const c = Math.min(f.kind === 'hauler' ? 22 : 12, Math.round(b.v * n * .3)); S.coin += c; S.st.earned += c; f.made = (f.made || 0) + c; }
      if (R() < .012 * (1 + ageOf('loose'))) { f.hp -= 25; if (f.hp <= 0) { S.fleet = S.fleet.filter(q => q !== f); news(`The ${f.name} did not come back from her trade run.`); toast(`The ${f.name} was lost on a trade run`, 4200); } else news(`The ${f.name} was chased, and came home with holes in her.`); }
    }
  }
}
