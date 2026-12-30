// Act two: the fight for the whole sea. Twenty-six places, five factions and you. Also mutinies, and two errands the fight throws up.
FAC.you = { name: 'Your own', lead: 'You', hex: '#ffe28a', kinds: ['sloop'], start: 100, want: 'To be left in peace, in charge' };
FAC.free = { name: 'Mutineers', lead: 'Nobody, yet', hex: '#8f7f99', kinds: ['raider', 'cutter'], start: 0, want: 'Better pay and a say' };
const PLACES = [...HOLDS.map((h, i) => i), ...PORTS.map((p, i) => 100 + i)], ENOUGH = 14, FORTCOST = [0, 200, 400, 700];
const freshFort = () => PORTS.map((p, i) => ({ g: 0, like: i ? 0 : 50, raid: null, since: 0, hp: 100, lost: 0, clear: 0, coin: 0, reb: null, grum: 0, seen: 0, force: 0 }));
const warOn = () => !!S.war && !S.war.over, signed = f => S.accord.includes(f), today = () => Math.floor(S.day);
const spot = id => id > 99 ? PORTS[id - 100] : HOLDS[id], rec = id => id > 99 ? S.fort[id - 100] : S.hold[id], spotName = id => spot(id).name;
const ownerOf = id => id > 99 ? S.flag[id - 100] : S.hold[id].own ? 'you' : S.held[id];
const tally = f => PLACES.filter(id => ownerOf(id) === f).length, yours = () => PLACES.filter(id => ownerOf(id) === 'you');
const isleFor = id => ISLES.find(s => s.kind === (id > 99 ? 'port' : 'hold') && s.i === id % 100);
const theF = f => f === 'free' ? 'mutineers' : f === 'you' ? 'you' : 'the ' + FAC[f].name, flies = f => f === 'you' ? 'Flies your own colours' : f === 'free' ? 'Run by mutineers, for now' : `Flies ${FAC[f].name} colours`;
const trade_ = i => ['you', 'free'].includes(S.flag[i]) ? PORTS[i].flag : S.flag[i]; // what the harbour is good at does not change with its flag
const days = n => n <= 0 ? 'today' : n === 1 ? 'in 1 day' : `in ${n} days`, courseTo = id => { S.course = { x: spot(id).dx, z: spot(id).dz, n: spotName(id) }; };
const threatTo = id => rec(id).raid || S.war && S.war.camps.find(c => c.id === id) || null;

// ---- how it starts ----
function startWar(late) {
  S.war = { day0: today(), camps: [], over: 0, how: '', fallen: '', warned: '', truce: 0, paid: 0, gift: {}, nobody: 0, star: '', starT: 0, risen: 0, last: today() }; PLACES.forEach(id => { rec(id).seen = today(); }); for (const h of S.hold) h.lost = 0; news('Every faction is counting its harbours.'); Snd.play('light'); save(1);
  say('Oriel Tamsin', late ? 'She has been waiting for you to come back' : 'A week later, with a chart', PORTS[0].face, '“There’s the lamps settled. Now look at this.” She has coloured in the chart. There is hardly any white left on it.\n\n“The Office used to hold the sea, and everyone else held a grudge. Now the chair’s empty and all five of them have noticed. Fourteen harbours, twelve islands. Whoever holds most of them gets to be the next Office.”', [{ t: 'And if nobody does?' }]);
  say('Oriel Tamsin', 'Two ways this ends well', PORTS[0].face, `“Then it had better be you. Hold ${ENOUGH} of the 26 and nobody can start this again.”\n\n“Or get all five to sign one bit of paper. It has never been done. They can’t agree which way up the paper goes.”\n\nHarbours can be won over or taken, under Notices. The log has a new page called Sea. And watch your crews: a fight like this makes everybody’s people restless, not just theirs.`, [{ t: 'Show me the chart', f: openChart }, { t: 'Leave it with me' }]);
}

// ---- places change hands ----
function giveSpot(id, f, why = '') {
  const was = ownerOf(id), r = rec(id); if (was === f) return; G.ships.filter(s => s.tag === 'guard' && s.hold === id).forEach(s => { s.state = 'gone'; s.tag = null; });
  if (id > 99) { S.flag[id - 100] = f; Object.assign(r, { g: f === 'you' ? 1 : 0, like: r.like >> 1, raid: null, clear: 0, coin: 0, hp: 100 }); delete S.boardDay[id - 100]; if (was === 'you') { S.fleet.forEach(q => { if (q.at === id) { q.post = 'with'; q.at = -1; } }); toast(`${spotName(id)} has been lost to ${theF(f)}`, 4500); } }
  else if (r.own) loseHold(id, why || ` to ${theF(f)}`, f); else S.held[id] = f;
  Object.assign(r, { since: today(), seen: today(), lost: 0, grum: 0, force: 0, reb: f === 'free' ? { was, day: today() } : null }); if (S.war) S.war.camps = S.war.camps.filter(c => c.id !== id); drawFlags(); checkSea();
}
function checkSea() {
  if (!warOn()) return; const w = S.war, n = yours().length; if (n >= ENOUGH) return winSea('hold'); if (S.accord.length > 2 && FACS.every(f => signed(f) || !tally(f))) return winSea('accord');
  const l = FACS.map(f => [tally(f), f]).sort((a, b) => b[0] - a[0])[0]; if (w.fallen && tally(w.fallen) < 12) { news(`The ${FAC[w.fallen].name} no longer hold the sea.`); toast(`The ${FAC[w.fallen].name} have lost their grip on the sea`, 4500); w.fallen = ''; }
  if (l[0] >= ENOUGH && !w.fallen && !signed(l[1])) { w.fallen = l[1]; news(`The ${FAC[l[1]].name} hold most of the sea.`); (G.ask = G.ask || []).push(() => say('The sea has an owner', `${FAC[l[1]].name}, ${l[0]} places of 26`, FACES[l[1]], `It isn’t you.\n\nTheir harbours will charge you 15 coin to dock while they stay on top, unless they like you. But the other four are frightened now, and frightened people sign things: they will want less standing from you.\n\nTake them below 12 places and it is over.`, [{ t: 'Right, then' }])); }
  else if (l[0] >= 11 && w.warned !== l[1]) { w.warned = l[1]; news(`The ${FAC[l[1]].name} hold ${l[0]} places, and want more.`); toast(`The ${FAC[l[1]].name} hold ${l[0]} places. At ${ENOUGH} the sea is theirs.`, 5500); }
}
function winSea(how) {
  const w = S.war; w.over = 1; w.how = how; w.camps = []; w.day1 = today(); w.fallen = ''; PLACES.forEach(id => { const r = rec(id); r.raid = null; r.grum = 0; }); G.ships.forEach(s => { if (['raid', 'camp', 'guard', 'mutiny'].includes(s.tag)) { s.state = 'gone'; s.tag = null; } }); G.raid = null; G.ask = []; Snd.play('light'); G.zoom = 2.1; G.zoomT = 5; news(how === 'hold' ? 'Most of the sea flies one captain’s colours.' : 'All five factions have signed the same piece of paper.'); save(1);
  const r = [['Days of the fight', w.day1 - w.day0], ['Places you hold', `${yours().length} of 26`], ['Factions signed', `${S.accord.length} of 5`], ['Mutinies seen', w.risen], ['Ships and eels beaten', S.st.sunk], ['Days at sea', today() + 1]];
  say('The Marrow Sea', how === 'hold' ? 'One flag' : 'The Accord', PORTS[0].face, how === 'hold' ? '“Fourteen,” says Oriel, and puts her pencil down.\n\nNobody surrenders, exactly. They just stop arriving. The Guild sends a price list. The Office sends a form to register you as weather. The Loose Ends steal one of your flags, as a compliment.\n\n“Now then,” she says. “You’re what they were all afraid of. What sort are you going to be?”' : 'It takes a table from each harbour, pushed together, and none of them are the same height. Hob Garrity brings his own chair. Tansy Crook signs with a drawing. Sill Varrow asks for the lamp to be turned down, and for the first time anybody can remember, somebody from the Office gets up and does it.\n\nThe paper is mostly about fish. It holds.', [{ t: 'Keep sailing', s: 'The fight is over. The sea is still here' }], `<table style="margin-top:12px">${r.map(q => `<tr><td>${q[0]}</td><td>${q[1]}</td></tr>`).join('')}</table>`);
}

// ---- winning a harbour over, taking it, keeping it ----
const likeNeed = i => S.flag[i] === 'free' ? 60 : std(S.flag[i]) >= 50 ? 70 : 100;
function likes(i, n) { if (!warOn() || S.flag[i] === 'you') return; const r = S.fort[i], b = r.like; r.like = Math.min(100, r.like + n); if (b < likeNeed(i) && r.like >= likeNeed(i)) { toast(`${PORTS[i].name} would fly your colours if you asked. See Notices.`, 4500); } }
function askPort(i) {
  const f = S.flag[i], m = f === 'free' ? '' : moved({ [f]: signed(f) ? -5 : -12 }); giveSpot(100 + i, 'you'); Snd.play('light'); news(`${PORTS[i].name} asked to fly your colours.`); save(1);
  say(PORTS[i].host, `${PORTS[i].name} is yours`, PORTS[i].face, `“We had a vote. Well, we had an argument, and then we were tired.” Your flag goes up a little crooked, and nobody fixes it.\n\nIt will put by 8 coin a day for you and sell to you cheaply. A garrison is worth paying for.${m ? `\n\n${m}.` : ''}`, [{ t: 'Good' }]);
}
function forcePort(i) {
  const f = S.flag[i], p = PORTS[i], r = S.fort[i], n = Math.min(5, 3 + ageOf(f)); closeSheet(); r.clear = 1; P.x = p.dx + dirX(p.dock) * 12; P.z = p.dz + dirZ(p.dock) * 12; P.a = p.dock; P.v = 8; musterFleet();
  for (let q = 0; q < n; q++) { let a = p.dock + (q - (n - 1) / 2) * .4, d = p.R + 92; for (let t = 0; t < 14 && sdf(p.x + dirX(a) * d, p.z + dirZ(a) * d) < 15; t++) a += .4; const s = spawn(pick(FAC[f].kinds), p.x + dirX(a) * d, p.z + dirZ(a) * d, { fac: f, tag: 'guard', hold: 100 + i, seenT: 30 }); s.home = [p.dx, p.dz]; } toast(`${n} ships are coming out to defend ${p.name}`, 4000);
}
function flagPort(i) {
  const f = S.flag[i], tore = signed(f); if (tore) S.accord = S.accord.filter(q => q !== f); const m = moved({ [f]: tore ? -40 : -25, ...(f === 'loose' ? {} : { loose: 3 }) }); giveSpot(100 + i, 'you'); S.fort[i].force = 1; S.last = i; Snd.play('light'); news(`${PORTS[i].name} was taken by force.`); save(1);
  say(PORTS[i].host, `${PORTS[i].name} is yours`, PORTS[i].face, `They watch you put the flag up and nobody claps. “We’ll see,” says a voice at the back.\n\nPeople who were taken, not asked, are quicker to mutiny. Call in now and then.${tore ? `\n\nThe ${FAC[f].name} have torn their name off the Accord.` : ''}\n\n${m}.`, [{ t: 'Fair enough', f: () => { tieUp(PORTS[i].dx, PORTS[i].dz); makeBoard(i); note(i); openPort(i); } }]);
}
// asks: what each faction wants before it will sign
const DEMAND = {
  league: { t: '10 grain for the winter stores', ok: () => S.cargo[gi('grain')] >= 10, pay: () => { S.cargo[gi('grain')] -= 10; }, say: '“All in favour?” says Mother Pilchard. A forest of hands goes up. She counts them twice, because she enjoys it.' },
  guild: { t: '6 powder and 3 bell glass, as samples', ok: () => S.cargo[gi('powder')] >= 6 && S.cargo[gi('glass')] >= 3, pay: () => { S.cargo[gi('powder')] -= 6; S.cargo[gi('glass')] -= 3; }, say: 'Hob Garrity reads every clause aloud, including the page numbers, and then signs hard enough to go through the table.' },
  loose: { t: 'You to beat Captain Nobody at sea', ok: () => S.war.nobody > 1, pay: () => { }, say: '“You beat Nobody!” says Tansy Crook. “Everybody always says that and it’s never been true before.” She draws a small picture of a gull. It counts.' },
  tide: { t: '3 pearls, and your promise kept or a dark mooring on one of your islands', ok: () => S.cargo[gi('pearl')] >= 3 && (S.promise > 0 || mooringAt() !== undefined), pay: () => { S.cargo[gi('pearl')] -= 3; }, say: 'Sill Varrow signs in the dark, by feel, and it is the neatest name on the page.' },
  office: { t: '1,500 coin in filing fees, and they will tear up what is left of your debt', ok: () => S.coin >= 1500, pay: () => { S.coin -= 1500; S.debt = 0; S.bail = 0; }, say: '“This makes us equals,” says the clerk, checking. “In triplicate.” It takes them three days to find a stamp that says Yes.' }
};
const signNeed = f => S.war.fallen && S.war.fallen !== f ? 15 : 30;
function sign(f) { DEMAND[f].pay(); S.accord.push(f); S.std[f] = Math.max(S.std[f], 40); S.war.camps = S.war.camps.filter(c => c.f !== f || !signed(ownerOf(c.id))); PLACES.forEach(id => { const r = rec(id).raid; if (r && r.f === f) rec(id).raid = null; }); Snd.play('light'); news(`The ${FAC[f].name} signed the Accord.`); save(1); const left = FACS.filter(q => !signed(q) && tally(q)); say(`The ${FAC[f].name} sign`, `${S.accord.length} of 5`, FACES[f], `${DEMAND[f].say}\n\nThey will not attack you, or anyone else who signs.${left.length ? ` Still to sign: ${left.map(q => FAC[q].name).join(', ')}.` : ''}`, [{ t: 'Mind the ink' }]); checkSea(); }
function callNobody(i) { S.war.nobody = 1; const p = PORTS[i], q = (() => { for (let t = 0; t < 60; t++) { const a = R() * 6.28, x = p.x + Math.sin(a) * 210, z = p.z + Math.cos(a) * 210; if (Math.abs(x) < 1100 && Math.abs(z) < 1100 && sdf(x, z) > 24 && !nearPort(x, z, 130)) return [x, z]; } return [p.dx + dirX(p.dock) * 90, p.dz + dirZ(p.dock) * 90]; })(); S.war.nox = q[0]; S.war.noz = q[1]; reveal(q[0], q[1], 120); toast('Captain Nobody is waiting offshore', 3500); }
// the harbour’s part of the Notices page
function portWar(i) {
  if (!S.war) return ''; const f = S.flag[i], r = S.fort[i], id = 100 + i, th = threatTo(id); let h = `<div class="sec">Who holds ${esc(PORTS[i].name)}</div>`; const btn = (k, t, s, off) => `<button class="buy" data-war="${k}" ${off ? 'disabled' : ''}>${t}${s ? `<small>${s}</small>` : ''}</button>`, row = (t, s, b) => `<div class="row"><div><b>${t}</b><small>${s}</small></div><span></span>${b || ''}</div>`;
  if (th) h += `<div class="lede" style="color:var(--lamp)">${FAC[th.f].name} ships arrive ${days(th.day - today())}</div>`;
  if (f === 'you') { const c = FORTCOST[r.g + 1]; h += row(`Garrison: ${['nobody', 'a watch', 'a proper wall', 'guns on every roof'][r.g]}`, `It earns you ${portPay(i)} coin a day. ${r.force ? 'Taken by force, so it is quicker to mutiny. ' : ''}One of your ships on guard here also helps.`, r.g < 3 ? btn('fort', 'Build', ` for ${c}`, S.coin < c) : '<b>Done</b>'); if (r.grum) h += row('People are unhappy', 'You came, which is most of what they wanted.'); }
  else if (S.war.over) h += row(flies(f), 'The fight is over. Leave them to it.');
  else {
    const n = likeNeed(i), l = Math.floor(r.like); h += `<div class="fl"><b>Goodwill ${l} of ${n}</b><div class="tal"><i style="width:${Math.min(100, l / n * 100)}%;background:var(--jade)"></i></div><small>Deliver here, sell them what they want, or give money. At ${n} they will fly your colours if you ask.${f === 'free' ? ' Mutineers are easier to talk to.' : ''}</small></div>`;
    h += l >= n ? row('Ask them', f === 'free' ? 'They are looking for someone better' : `${FAC[f].name} ${signed(f) ? '−5' : '−12'}`, btn('ask', 'Ask')) : row('A gift to the town', 'Five goodwill', btn('gift', 'Give', ` ${giftCost()} coin`, S.coin < giftCost()));
    if (f === 'free' && r.reb && r.reb.was !== 'you') h += row('Talk them round', `Send them back to ${theF(r.reb.was)}. ${FAC[r.reb.was].name} +12, and 90 coin`, btn('calm', 'Talk'));
    if (i) h += row('Take it by force', `Beat ${f === 'free' ? 3 : Math.min(5, 3 + ageOf(f))} ships, then dock and raise your flag. ${f === 'free' ? 'Nobody else will mind' : `${FAC[f].name} −${signed(f) ? 40 : 25}${signed(f) ? ', and they leave the Accord' : ''}`}`, btn('force', 'Attack')); else h += '<p style="padding:8px 0;color:var(--soft)">Nobody would open fire on Pennywhistle. That includes you.</p>';
  }
  if (warOn() && FAC[f].start < 50 && f !== 'free') {
    h += `<div class="sec">The Accord, ${S.accord.length} of 5</div>`; if (signed(f)) h += row(`The ${FAC[f].name} have signed`, 'They will not attack you or anyone else who has.');
    else { const need = signNeed(f), v = Math.round(std(f)), d = DEMAND[f], ok = d.ok(); h += row(`Ask the ${FAC[f].name} to sign`, `They want ${need} standing (you have ${v}). They also want: ${d.t.charAt(0).toLowerCase() + d.t.slice(1)}${ok ? ', which you have' : ''}.`, btn('sign', 'Sign', '', v < need || !ok)); if (f === 'loose' && v >= need && S.war.nobody < 1) h += row('Send word to Captain Nobody', 'They will wait for you just offshore', btn('nobody', 'Send')); const sent = S.war.gift[f] === today(); h += row('Send an envoy with presents', sent ? 'One a day is polite. Two looks worried' : `${FAC[f].name} +5`, btn('envoy', 'Send', ' 120 coin', sent || S.coin < 120)); }
  } return h + '<div class="sec">On the board</div>';
}
function portWarClick(i, k) {
  const f = S.flag[i], r = S.fort[i]; if (k === 'gift') { S.coin -= giftCost(); Snd.play('coin'); likes(i, 5); } if (k === 'fort') { S.coin -= FORTCOST[r.g + 1]; r.g++; Snd.play('good'); } if (k === 'ask') askPort(i); if (k === 'sign') sign(f); if (k === 'nobody') { callNobody(i); Snd.play('good'); }
  if (k === 'envoy') { S.coin -= 120; S.war.gift[f] = today(); Snd.play('coin'); toast(moved({ [f]: 5 })); } if (k === 'calm') { const w = r.reb.was; S.coin += 90; giveSpot(100 + i, w); Snd.play('good'); news(`${PORTS[i].name} was talked out of its mutiny.`); toast(`${moved({ [w]: 12 })}. They take the ${FAC[w].name} flag out of the drawer again.`, 4500); }
  if (k === 'force') say(`Attack ${PORTS[i].name}?`, flies(f), null, `Its ships will come out to meet you. ${G.foot ? 'Go back to your ship first.' : `If you beat them, dock again and raise your flag.`}`, [{ t: 'Not today' }, ...(G.foot ? [] : [{ t: 'Attack', s: f === 'free' ? 'They are nobody’s friends' : `Costs ${signed(f) ? 40 : 25} standing with the ${FAC[f].name} if you win`, f: () => forcePort(i) }])]);
}
const giftCost = () => Math.round((50 + 8 * S.flag.filter(f => f === 'you').length) * D().cost / 5) * 5;
const portPay = i => 8 + S.fort[i].g * 2;

// ---- what the factions do about it ----
const defence = id => { const o = ownerOf(id); return o === 'you' ? garrison(id) : o === 'free' ? 1.5 : 1.7 + ageOf(o) * .9 + (tally(o) < 3 ? 1.6 : 0) + (id > 99 && PORTS[id - 100].flag === o ? .7 : 0); };
// one faction at a time has the wind behind it, and presses hard until it signs, stumbles or runs out of luck
const push = f => 2 + ageOf(f) * 1.1 + (S.war.star === f ? 1.5 + D().more * .9 + (S.diff ? .4 : 0) : 0);
function newStar(day) { const w = S.war, l = FACS.filter(f => !signed(f) && tally(f) > 1); if (day < w.starT && l.includes(w.star)) return; const old = w.star; w.star = w.starT || day - w.day0 > 3 ? l.map(f => [f, tally(f) + R() * 5 - (f === old ? 12 : 0) - (tally(f) > 12 ? 9 : 0)]).sort((a, b) => b[1] - a[1]).map(q => q[0])[0] || '' : ''; if (!w.star) return; w.starT = day + 30 + (R() * 15 | 0); S.fac[w.star].coin = Math.max(S.fac[w.star].coin, 0) + 250; news(`The ${FAC[w.star].name} have a new plan, and it is a map with everything coloured in.`); toast(`The ${FAC[w.star].name} are making their move for the whole sea`, 5000); }
const reach_ = (f, id) => { let d = 1e9; for (const q of PLACES) if (ownerOf(q) === f) d = Math.min(d, Math.hypot(spot(q).x - spot(id).x, spot(q).z - spot(id).z)); return d > 1e8 ? 400 : d; };
function plan(f, day) {
  const lead = FACS.map(q => [tally(q), q]).sort((a, b) => b[0] - a[0])[0], n = yours().length; let sum = 0; const c = [];
  for (const id of PLACES) {
    const o = ownerOf(id), r = rec(id); if (o === f || id === 100 || threatTo(id) || day - r.since < 9 || r.clear || FACS.includes(o) && tally(o) < 3) continue; let w = o === 'free' ? 1.6 : o === 'you' ? signed(f) ? 0 : hates(f) ? 1.1 - std(f) / 60 : std(f) < 15 ? .4 : .08 : signed(f) && signed(o) ? 0 : atWar(f, o) ? 1 : .22;
    if (o === 'you' && n > 9 && !signed(f)) w = Math.max(w, .3) * 1.5; if (o === lead[1] && lead[0] >= 10) w *= S.diff ? 1.25 : 2; if (o === 'you' && id < 99) w *= HOLDS[id].hidden ? .5 : HOLDS[id].hot ? 1.6 : 1; if (o === S.war.fallen) w *= 1.7; const d = reach_(f, id) / 420; w /= 1 + d * d; if (w > 0) { sum += w; c.push([w, id]); }
  }
  if (!c.length) return; let z = R() * sum, id = c[0][1]; for (const [w, q] of c) if ((z -= w) <= 0) { id = q; break; } S.fac[f].coin -= 55; const o = ownerOf(id);
  if (o === 'you') { const r = rec(id); r.raid = { day: day + (id < 99 && built(id, 'lookout') ? 8 : 5), f }; r.since = day; } else { S.war.camps.push({ f, id, day: day + 4 + (R() * 3 | 0) }); if (known(spot(id).x, spot(id).z)) news(`${FAC[f].name} ships are gathering against ${spotName(id)}.`); }
}
function warDay(day) {
  yours().filter(id => id > 99).forEach(id => { const r = rec(id); r.coin = Math.min(140, (r.coin || 0) + portPay(id - 100)); r.hp = Math.min(100, r.hp + 8); });
  const w = S.war, quiet = G.boss || G.foot; if (!warOn()) return; if (S.grow) newStar(day);
  for (const f of FACS) { S.fac[f].coin += PLACES.filter(id => id < 99 && ownerOf(id) === f).length * 4; if (signed(f) && std(f) < 20) S.std[f] = 20; }
  for (const id of yours()) { const r = rec(id); if (r.raid && day >= r.raid.day && !G.raid && !quiet) { if (Math.hypot(P.x - spot(id).dx, P.z - spot(id).dz) < 330) liveRaid(id); else autoRaid(id); if (w.over) return; } }
  for (const c of [...w.camps]) if (day >= c.day && w.camps.includes(c) && !quiet) { if (Math.hypot(P.x - spot(c.id).dx, P.z - spot(c.id).dz) < 330) { if (!G.raid) liveCamp(c); } else { w.camps.splice(w.camps.indexOf(c), 1); const f = c.f, o = ownerOf(c.id); if (o === f || signed(f) && signed(o)) continue; const won = push(f) * (.6 + R() * .9) > defence(c.id); campDone(c.id, f, o, won); if (w.over) return; } }
  if (S.grow && !quiet && day > w.truce) for (const f of FACS) if (w.camps.length + yours().filter(id => rec(id).raid).length < (S.diff ? 4 : 3) + D().more && (S.fac[f].coin > -20 || w.star === f) && day - w.day0 > 1 && R() < .085 * D().grow * (1 + ageOf(f) * .12) * (w.star === f ? 3 : 1)) plan(f, day);
  mutinyDay(day); checkSea();
}
function campDone(id, f, o, won) { const known_ = known(spot(id).x, spot(id).z); if (won) { giveSpot(id, f); if (known_) { news(`${spotName(id)} fell to the ${FAC[f].name}.`); toast(`${spotName(id)} has fallen to the ${FAC[f].name}`, 4200); } S.fac[f].coin += 30; } else { rec(id).since = today() - 4; S.fac[f].coin -= 20; S.fac[f].rob = (S.fac[f].rob || 0) + 1; if (known_) news(`${spotName(id)} held out against the ${FAC[f].name}.`); } }
function liveCamp(c) {
  const h = spot(c.id), o = ownerOf(c.id), n = 2 + Math.min(2, ageOf(c.f)) + D().more, m = o === 'free' ? 1 : 2; S.war.camps.splice(S.war.camps.indexOf(c), 1); if (o === c.f) return; rec(c.id).hp = 100; G.raid = { i: c.id, f: c.f, def: o, a: 0, d: 0 };
  const put_ = (f, q, k, d0, side) => { let a = h.dock + (q - (k - 1) / 2) * .5; for (let t = 0; t < 14 && sdf(h.x + dirX(a) * d0, h.z + dirZ(a) * d0) < 15; t++) a += .4; spawn(pick(FAC[f].kinds), h.x + dirX(a) * d0, h.z + dirZ(a) * d0, { fac: f, tag: 'camp', team: side, raid: c.id }); }; for (let q = 0; q < n; q++) put_(c.f, q, n, h.R + 105, 'a'); for (let q = 0; q < m; q++) put_(o, q, m, h.R + 48, 'd');
  Snd.play('no'); (G.ask = G.ask || []).unshift(() => say(`${h.name} is under attack`, `${FAC[c.f].name} against ${theF(o)}`, FACES[c.f] || null, `You happen to be here. Whoever you help will remember it, and so will whoever you don’t.`, [{ t: `Defend ${h.name}`, s: `Sink the ${FAC[c.f].name} ships. ${FACS.includes(o) ? FAC[o].name + ' +8' : 'The town +25 goodwill'}` }, { t: `Help the ${FAC[c.f].name}`, s: `Sink the defenders. ${FAC[c.f].name} +8 if the place falls` }, { t: 'Keep out of it' }]));
}
function stepCamp() {
  const q = G.raid, h = spot(q.i), r = rec(q.i), a = G.ships.filter(s => s.raid === q.i && s.team === 'a' && !s.beaten), far = Math.hypot(P.x - h.dx, P.z - h.dz) > 430; if (a.length && r.hp > 0 && !far) return;
  const won = far ? a.length * (.7 + R() * .8) > defence(q.i) : r.hp <= 0; endCamp(won);
}
function endCamp(won) {
  const q = G.raid; G.raid = null; G.ships.filter(s => s.raid === q.i).forEach(s => { s.state = s.state === 'roam' ? 'gone' : s.state; s.tag = null; s.raid = null; }); rec(q.i).hp = 100; campDone(q.i, q.f, q.def, won);
  if (!won && q.a) { if (q.i > 99 && S.flag[q.i - 100] !== 'you') likes(q.i - 100, 25); toast(`${spotName(q.i)} is safe, and knows who to thank. ${FACS.includes(q.def) ? moved({ [q.def]: 8 }) : '25 goodwill'}.`, 4500); } else if (won && q.d) toast(`${spotName(q.i)} has fallen, with your help. ${moved({ [q.f]: 8 })}.`, 4500);
}

// ---- mutinies: theirs ----
function rise(id, quietly) {
  const was = ownerOf(id); if (was === 'free') return; const w = S.war; w.risen++; w.last = today(); giveSpot(id, 'free', ' to its own people'); if (id > 99) S.fort[id - 100].like = Math.max(S.fort[id - 100].like, was === 'you' ? 10 : 25); news(`Mutiny at ${spotName(id)}. ${was === 'you' ? 'Your flag' : `The ${FAC[was].name} flag`} came back by post.`); Snd.play('no'); if (was !== 'you') cheer(-6); if (quietly) return;
  if (!known(spot(id).x, spot(id).z)) return toast(`There is talk of a mutiny against ${theF(was)}, somewhere far off`, 4200);
  (G.ask = G.ask || []).push(() => ownerOf(id) === 'free' && say(`Mutiny at ${spotName(id)}`, was === 'you' ? 'They have had enough of you' : `They have had enough of the ${FAC[was].name}`, was === 'you' ? spot(id).face || null : FACES[was], (was === 'you' ? 'Your flag came back by the evening boat, washed and folded, with a note that says “No hard feelings.”' : pick(['It started over biscuits. By morning the governor was in a rowing boat with his furniture.', 'Nobody had been paid since the last flag but one. Somebody pointed this out, loudly, near a drum.', 'They asked for a rota. They were given a speech about loyalty. They have written their own rota.'])) + `\n\nThe place belongs to nobody now, and that won’t last two weeks. Whoever gets there first can win them over cheaply${was === 'you' ? '' : `, or talk them back round for the ${FAC[was].name}`}.`, [{ t: 'Set course', f: () => courseTo(id) }, { t: 'Let them enjoy it' }]));
}
function mutinyDay(day) {
  const w = S.war, y = yours(); if (S.std.free < 0 && day % 3 === 0) S.std.free++;
  // mutineers do not last: they go home, or somebody louder arrives
  for (const id of PLACES) { const r = rec(id); if (ownerOf(id) === 'free' && r.reb && day - r.reb.day > 11 && R() < .2) { const o = FACS.filter(f => tally(f)).sort((a, b) => reach_(a, id) - reach_(b, id)).slice(0, 2), f = r.reb.was !== 'you' && R() < .5 ? r.reb.was : pick(o.length ? o : FACS); giveSpot(id, f); news(`The mutiny at ${spotName(id)} is over. The ${FAC[f].name} sent soup.`); if (w.over) return; } if (r.grum && ownerOf(id) === 'you' && day >= r.grum) { r.grum = 0; rise(id); return; } }
  if (!S.grow || day - w.last < 6) return;
  for (const f of FACS) {
    const F = S.fac[f], n = tally(f), l = PLACES.filter(id => ownerOf(id) === f && id !== 100 && day - rec(id).since > 5 && !threatTo(id)); if (n < 2 || !l.length) continue;
    if (R() < .011 * (F.coin < 0 ? 2.6 : 1) * (n > 9 ? 2 : n > 6 ? 1.4 : 1) * (w.star === f && S.diff && n < 14 ? .45 : 1) * (n > 15 ? 2 : 1) * (1 + Math.min(2, F.rob || 0) * .4) * (w.paid > day ? 2.2 : 1)) { F.rob = 0; if (w.star === f) w.starT = day; if (F.age > 1 && R() < .35) { F.age--; w.risen++; w.last = day; w.rogue = day + 8; news(`A mutiny in the ${FAC[f].name} fleet. Its best captains have walked out.`); toast(`Mutiny in the ${FAC[f].name} fleet. Their ships are weaker, and there are mutineers about.`, 5000); } else rise(l.sort((a, b) => reach_('league', b) + R() * 500 - reach_('league', a) - R() * 500)[0]); return; }
  }
  // yours: people you never visit, or took without asking
  if (y.length > 2 && !(w.paid > day)) for (const id of y) { const r = rec(id), away = day - (r.seen || 0); if (id === 100 || r.grum || r.raid || away < 6) continue; if (R() < .0045 * D().grow ** .5 * (away > 14 ? 3 : 1) * (y.length > 8 ? 1.6 : 1) * (r.force ? 1.8 : 1) * (r.lost ? 1.8 : 1)) { r.grum = day + 5; w.last = day; (G.ask = G.ask || []).push(() => grumble(id)); return; } }
}
function grumble(id) {
  if (ownerOf(id) !== 'you' || !rec(id).grum) return; const c = 60 + yours().length * 10; news(`There are meetings being held at ${spotName(id)}.`); Snd.play('no'); say('A letter, unsigned', `From ${spotName(id)}`, null, `“We don’t want to make a fuss. But nobody has seen you in ${Math.max(6, today() - rec(id).seen)} days, the roof leaks, and Doris has started making speeches.”\n\nIf nothing changes, ${spotName(id)} will mutiny ${days(rec(id).grum - today())}.`, [
    { t: 'I’ll go and see them', s: 'Turning up is enough', f: () => courseTo(id) }, { t: `Send ${c} coin for the roof`, s: 'Settles it from here', f: () => { if (S.coin < c) { Snd.play('no'); toast('Not enough coin. They are still holding meetings.'); return; } S.coin -= c; rec(id).grum = 0; rec(id).seen = today(); Snd.play('coin'); toast('Doris has been put in charge of the roof'); } }, { t: 'Let them grumble', s: 'They might even mean it' }]);
}
function visited(id) { const r = rec(id); r.seen = today(); if (r.grum) { r.grum = 0; toast('They are so surprised to see you that they forget what they were angry about', 4500); } if (id > 99 && r.coin >= 1 && ownerOf(id) === 'you') { const c = Math.floor(r.coin); r.coin = 0; S.coin += c; Snd.play('coin'); setTimeout(() => toast(`${spotName(id)} has put by ${c} coin for you`, 3000), 300); } }

// ---- mutinies: yours, afloat ----
const moodOf = f => f.mood ?? 70, moodText = v => v > 74 ? 'Would follow you anywhere' : v > 45 ? 'Content' : v > 25 ? 'Muttering' : 'Close to mutiny';
function cheer(n) { S.mood = clamp(S.mood + n, 0, 100); S.fleet.forEach(f => { f.mood = clamp(moodOf(f) + n, 0, 100); }); }
function moodDay(day) {
  const long = day - (S.docked || 0) > 5, gripe = S.lit.length > 1 && S.diff ? (S.war ? .05 : .03) : .015; S.mood = clamp(S.mood + (S.coin < 20 ? -3 : 0) + (long ? -3 : S.mood < 55 ? 1 : S.mood > 60 ? -2 : 0) - (R() < gripe ? 24 : 0), 0, 100);
  const was = S.fleet.map(moodOf);
  for (const f of S.fleet) f.mood = clamp(moodOf(f) + (f.owe ? -14 : 0) + (f.post === 'with' && long ? -3 : moodOf(f) < 55 ? 1 : moodOf(f) > 60 ? -2 : 0) - (R() < gripe * 1.3 ? 24 : 0) - (f.hp < f.max * .3 ? 3 : 0) - (S.fleet.length > 3 ? .5 : 0), 0, 100);
  S.fleet.forEach((f, i) => { if (was[i] >= 38 && f.mood < 38) toast(`${f.cap} of the ${f.name} is muttering. A round at a tavern might help.`, 4500); });
  if (day - (S.mutAt || -9) < 8 || G.boss) return; const f = S.fleet.find(q => q.post === 'with' && moodOf(q) < 25);
  if (f && R() < .4) { S.mutAt = day; (G.ask = G.ask || []).push(() => S.fleet.includes(f) && captainMutiny(f)); } else if (S.mood < 25 && R() < .4) { S.mutAt = day; (G.ask = G.ask || []).push(crewMutiny); }
}
function captainMutiny(f) {
  const c = 60 + Math.round(VALUE[f.kind] * .15), go = () => { S.fleet = S.fleet.filter(q => q !== f); return G.ships.find(s => s.ref === f); }; Snd.play('no'); P.v = 0;
  say(f.cap, `Captain of the ${f.name}, not in formation`, null, `The ${f.name} has turned across your bow. Her people are lined up along the rail with their arms folded, all of them, like a very small choir.\n\n“We’ve been talking,” says ${f.cap}.`, [
    { t: `Pay them properly, ${c} coin`, s: 'They stay, and mean it', f: () => { if (S.coin < c) { Snd.play('no'); return say(f.cap, '', null, '“That’s an empty purse, Captain. We can see it from here.” They give you a few more days, out of embarrassment.', [{ t: 'Thank you' }], '', () => { f.mood = 34; }); } S.coin -= c; f.mood = 80; Snd.play('coin'); toast(`The ${f.name} falls back into line`); } },
    { t: 'Let them go', s: `You lose the ${f.name}`, f: () => { const s = go(); if (s) { s.mine = 0; s.ref = null; s.state = 'gone'; } news(`The ${f.name} left your fleet. Nobody was shouting, which made it worse.`); toast(`${f.cap} waves once and turns away`); } },
    { t: 'Stop them', s: 'She will fight. Beat her and you can take her back', f: () => { const s = go(); if (!s) return; s.mine = 0; s.ref = null; s.tag = 'mutiny'; s.fac = 'free'; s.slot = undefined; s.tgt = null; s.seenT = 30; s.load = 2.5; news(`Mutiny aboard the ${f.name}.`); if (S.war) S.war.risen++; toast(`The ${f.name} has run out her guns`, 3500); } }]);
}
function crewMutiny() {
  const c = Math.max(40, Math.round(S.coin * .15)), won = has('maren') || has('bask') ? .75 : .5; Snd.play('no'); P.v = 0;
  say('The crew want a word', 'All of them, on deck, with the wheel tied', null, 'Somebody has written a list. It covers pay, plums, being sunk, not being asked about being sunk, and the smell.\n\nThey have not decided whether this is a mutiny. They would like to hear from you first.', [
    { t: `Share out ${c} coin`, s: 'It settles most of the list', f: () => { if (S.coin < c) { S.mood = 32; Snd.play('no'); return say('The crew', '', null, 'You turn the purse upside down. A button falls out. They decide it would be cruel to go on.', [{ t: 'I kept that button for luck' }]); } S.coin -= c; S.mood = 80; Snd.play('coin'); toast('They untie the wheel, and one of them apologises to it'); } },
    { t: 'A day off, here and now', s: 'Costs you a day', f: () => { S.day += 1; S.mood = 62; Snd.play('good'); toast('Everyone sleeps, or fishes. You are taught a card game that has no rules.', 4000); } },
    { t: 'Remind them whose ship it is', s: won > .6 ? 'Your best hands are on your side' : 'It might work', f: () => { if (R() < won) { S.mood = 50; Snd.play('good'); return toast('There is a long pause. Then somebody laughs, and it is over.', 3800); } const n = Math.floor(S.coin * .25); S.coin -= n; S.cargo = S.cargo.map(q => q - (q >> 1)); S.mood = 60; Snd.play('sink', .4); if (S.war) S.war.risen++; news('A captain was seen in a rowing boat, being followed by their own ship.'); say('It did not work', 'You are in the rowing boat', null, `They sail round you for an afternoon, discussing it. By evening they have shared out ${n} coin and half the cargo, feel dreadful, and let you back aboard.\n\nNobody ever mentions it.`, [{ t: 'Nor will I' }]); } }]);
}

// ---- two errands ----
const PAYSHIPS = [['The Round Number', 'barge'], ['The Even Split', 'cutter']];
const farSpot = (x0, z0, lo, hi) => { for (let t = 0; t < 300; t++) { const a = R() * 6.28, d = lo + R() * (hi - lo), x = x0 + Math.sin(a) * d, z = z0 + Math.cos(a) * d; if (Math.abs(x) < 1050 && Math.abs(z) < 1050 && sdf(x, z) > 26 && !nearPort(x, z, 150)) return { x, z }; } return { x: 120, z: 260 }; };
const haven = () => portOpen(9) ? 9 : 6;
function errands(i) { // on docking
  if (!warOn()) return; const q = S.sub, d = today() - S.war.day0;
  if (q.pay === 0 && d >= 3) {
    q.pay = 1; q.at = [farSpot(P.x, P.z, 260, 430), farSpot(P.x, P.z, 420, 640)]; q.got = []; q.at.forEach(a => reveal(a.x, a.z, 110));
    return say('Somebody at the bar', 'Counting out loud', { ...FACES.loose, hat: 'cap', bg: '#4d2459', beard: 0 }, '“Look at this. I got this for joining a mutiny.” It is a brand new coin with no year on it.\n\n“And my sister got this for putting one down.” It is the same coin.\n\n“Somebody’s paying both sides. Two pay ships, the Round Number and the Even Split. I’ve marked where they wait. If you happened to open a strongbox, there’d be a ledger in it.”', [{ t: 'I might happen to', s: 'Two marks on your chart. Beat both ships', f: () => save(1) }]);
  }
  if (q.pay === 3 && i === 3) return paymaster();
  if (q.barge === 0 && d >= 7 && q.pay !== 1) {
    const a = farSpot(PORTS[haven()].x, PORTS[haven()].z, 420, 640); q.barge = 1; q.bx = a.x; q.bz = a.z; reveal(a.x, a.z, 110);
    return say('A note under your plate', 'Very neat handwriting', null, '“To whoever is lighting the lamps. We are thirty-one clerks and one barge, the Due Process. We were told to shell a village for being late with its paperwork. We have said no.\n\nWe have never said no before and are not sure what happens next. We are hiding at the place marked. Please come before the Office does. Yours faithfully, All Of Us.”', [{ t: 'I’ll fetch them', s: 'Marked on your chart. They will need an escort', f: () => save(1) }]);
  }
  if (q.barge === 2 && i === haven()) { const s = G.ships.find(o => o.tag === 'escort' && up(o)); if (s && Math.hypot(s.x - P.x, s.z - P.z) < 190) bargeHome(s); }
}
function paymaster() {
  const done = (n, t) => { S.sub.pay = n; Snd.play('light'); save(1); say('Sable Quench', '', FACES.quench, t, [{ t: 'Good day' }]); };
  say('Sable Quench', 'In Fenwick Tolliver’s back room, with a kettle', FACES.quench, '“You sank my ship, Captain. One has to do something.”\n\nThe ledger is open in front of her. Two columns, exactly equal. “I insure people against the war. Then I make sure there is one. It is the most honest work I have ever done: everybody gets precisely what they paid for.”', [
    { t: 'Read the ledger out in the street', s: 'All five factions +8, and nobody attacks anybody for 12 days', f: () => { const m = moved(Object.fromEntries(FACS.map(f => [f, 8]))); S.war.truce = today() + 12; S.war.camps = []; PLACES.forEach(id => { rec(id).raid = null; }); news('Somebody was paying both sides. Everybody has gone home to think.'); done(10, `You get as far as the second page before the shutters start to open. By the fourth, every flag in the harbour is at half mast, out of embarrassment.\n\n“That was my pension,” says Quench.\n\n${m}.`); } },
    { t: 'Take over the payroll', s: '900 coin, and for 20 days their crews mutiny and yours don’t', f: () => { S.coin += 900; S.war.paid = today() + 20; S.mood = 90; S.fleet.forEach(f => { f.mood = 90; }); done(11, '“Oh, you’ll be good at this,” she says, and slides the strongbox across. It is not a compliment, and you both know it.\n\nThe coins have no year on them. You find yourself checking.'); } },
    { t: 'Offer her a job', s: 'Every harbour you hold gets a stronger garrison. Office +10, League −6', f: () => { yours().filter(id => id > 99).forEach(id => { rec(id).g = Math.min(3, rec(id).g + 1); }); S.war.quench = 1; const m = moved({ office: 10, league: -6 }); done(12, `She thinks about it for exactly one minute, by the clock.\n\n“Your walls are a disgrace. I’ll need a desk.” From now on any harbour that joins you gets a proper wall on its first day.\n\n${m}.`); } }]);
}
function meetBarge() { const q = S.sub; q.barge = 2; q.bhp = 1; q.waves = 0; P.v = 0; G.ships.filter(s => s.tag === 'waiting').forEach(removeShip); bargeOut(q.bx, q.bz); save(1); say('All Of Us', 'Thirty-one clerks, lined up by height', FACES.office, `“You came! We made an agenda.” The first item is Not Being Caught. There are no other items.\n\nThe Undertide have said they can hide a barge at ${PORTS[haven()].name}, if somebody gets it there.`, [{ t: 'Stay close behind me', s: 'Keep her afloat. Office ships will come looking' }]); }
function bargeOut(x, z) { const s = spawn('barge', x, z, { mine: 3, tag: 'escort', slot: 5, name: 'Due Process' }); s.max = 210; s.hp = Math.max(30, 210 * (S.sub.bhp || 1)); return s; }
function bargeHome(s) {
  const q = S.sub, room = S.fleet.length < fleetMax(), hp = clamp(s.hp / s.max, .4, 1); q.barge = 10; removeShip(s); const e = room ? addShip('barge', 'Due Process', hp) : null; if (e) e.mood = 95; else S.coin += 500; const m = moved({ tide: 10, loose: 5, office: -8 }); news('Thirty-one clerks said no, and got away with it.');
  say(PORTS[haven()].host, 'She has already found them blankets', PORTS[haven()].face, `The clerks come ashore in alphabetical order. By nightfall they have catalogued the biscuits.\n\n${e ? `“You have the barge,” says All Of Us. “We voted. ${e.cap} knows how to steer it, in theory.” The Due Process joins your fleet.` : 'They sell the barge to a man with no questions and give you the 500 coin.'}\n\n${m}.\n\nWord of it is travelling.`, [{ t: 'Good for them' }]);
  if (warOn()) { const l = PLACES.filter(id => ownerOf(id) === 'office' && known(spot(id).x, spot(id).z)); if (l.length && tally('office') > 1) rise(pick(l)); } musterFleet(); save(1);
}
function bargeLost() { const q = S.sub; if (q.barge !== 2) return; q.barge = 1; const a = farSpot(PORTS[haven()].x, PORTS[haven()].z, 420, 640); q.bx = a.x; q.bz = a.z; reveal(a.x, a.z, 110); news('The Due Process was sunk. All thirty-one clerks were very wet and quite cross.'); (G.ask = G.ask || []).push(() => say('All Of Us', 'By letter, slightly damp', FACES.office, '“We were sunk. Nobody was hurt, although the filing was. We have borrowed another barge, given it the same name so as not to confuse anyone, and marked a new place to meet.\n\nShall we try again? Yours faithfully, All Of Us.”', [{ t: 'Try again' }])); }
// moment to moment, at sea
function stepWar(dt) {
  if (G.ask && G.ask.length && !G.fightT && !G.boss && !G.dead && !(G.zoomT > 0)) { const f = G.ask.shift(); f(); return; }
  if (!warOn() || G.boss || G.dead) return; const q = S.sub, w = S.war, N = Math.hypot;
  if (q.pay === 1) q.at.forEach((a, i) => { if (!q.got.includes(i) && N(a.x - P.x, a.z - P.z) < 205 && !G.ships.some(s => s.payN === i)) { const s = spawn(PAYSHIPS[i][1], a.x, a.z, { tag: 'hunt', fac: 'free', payN: i, mul: i ? 1.8 : 1.3 }); s.name = PAYSHIPS[i][0]; s.home_ = a; spawn('raider', a.x + 18, a.z + 10, { tag: 'hunt', fac: 'free', pal: i }); } });
  if (w.nobody === 1 && N(w.nox - P.x, w.noz - P.z) < 205 && !G.ships.some(s => s.nob)) { const s = spawn('raider', w.nox, w.noz, { tag: 'hunt', fac: 'free', nob: 1, mul: 2.6 }); s.name = 'Captain Nobody'; s.mesh.scale.setScalar(1.25); }
  if (q.barge === 1 && N(q.bx - P.x, q.bz - P.z) < 205 && !G.ships.some(s => s.tag === 'waiting')) { const s = spawn('barge', q.bx, q.bz, { tag: 'waiting', fac: 'office', civil: 1, name: 'Due Process' }); s.state = 'wait'; }
  if (q.barge === 2) {
    const s = G.ships.find(o => o.tag === 'escort'); if (!s) { const p = openSpot(26, 60); if (p) bargeOut(p[0], p[1]); } else if (s.state === 'sinking') { if (!s.told) { s.told = 1; bargeLost(); } } else q.bhp = s.hp / s.max;
    if (s && !G.fightT && q.waves < 3 && !nearPort(P.x, P.z, 150) && (G.waveT = (G.waveT ?? 14) - dt) < 0) { G.waveT = 34; q.waves++; for (let i = 0; i < 1 + Math.min(2, q.waves - 1 + D().more); i++) { const p = openSpot(120, 160); if (p) { const o = spawn(i > 1 ? 'barge' : 'cutter', p[0], p[1], { tag: 'patrol', seenT: 40 }); o.look = 0; } } toast(['“Unauthorised barge!” Office cutters are coming.', 'They have found you again. Protect the barge.', 'One last try, by the look of it.'][q.waves - 1], 3800); }
  }
}
function warBeat(s) { // a ship you beat that mattered here
  if (s.tag === 'camp' && G.raid) G.raid[s.team] = 1;
  if (s.payN !== undefined && S.sub.pay === 1) { S.sub.got.push(s.payN); const c = 160; S.coin += c; Snd.play('coin'); if (S.sub.got.length < 2) toast(`${c} coin with no year on it, and half a ledger. One pay ship left.`, 4500); else { S.sub.pay = 3; (G.ask = G.ask || []).push(() => say('The two halves of a ledger', '160 coin, and an address', null, 'Put together, the pages show every mutiny and every raid, paid for in advance, on both sides. The handwriting is beautiful.\n\nThe address is Tarrow Quay. The back room of the customs house.', [{ t: 'Set course for Tarrow Quay', f: () => courseTo(103) }, { t: 'Let them wait' }])); } save(1); }
  if (s.nob && S.war) { S.war.nobody = 2; news('You beat Nobody. It is being talked about.'); (G.ask = G.ask || []).push(() => say('Captain Nobody', 'Hat in hand. It is a very big hat', FACES.loose, '“Well, that’s that ruined. Sixty years of ‘Nobody beats me’, and now it isn’t even a joke.”\n\nGo to any harbour the Loose Ends hold, and they will sign.', [{ t: 'It was still a good joke' }])); save(1); }
}
function warTarget(dock) {
  const q = S.sub, w = S.war, N = Math.hypot, by = (a, b) => N(a.x - P.x, a.z - P.z) - N(b.x - P.x, b.z - P.z);
  if (q.barge === 2) return { ...dock(haven()), t: `Bring the Due Process to ${PORTS[haven()].name}` };
  if (q.pay === 1) { const a = q.at.map((p, i) => ({ ...p, i })).filter(p => !q.got.includes(p.i)).sort(by)[0]; if (a) return { x: a.x, z: a.z, t: `Stop ${PAYSHIPS[a.i][0].replace('The', 'the')}, a pay ship` }; }
  if (q.pay === 3) return { ...dock(3), t: 'Find the paymaster at Tarrow Quay' }; if (w.nobody === 1) return { x: w.nox, z: w.noz, t: 'Beat Captain Nobody' }; if (q.barge === 1) return { x: q.bx, z: q.bz, t: 'Meet the Due Process' };
}
function warGoal(dock) {
  const n = yours().length, left = FACS.filter(f => !signed(f) && tally(f)), l = PORTS.map((p, i) => i).filter(i => S.flag[i] !== 'you' && portOpen(i));
  if (S.accord.length > 1 && left.length < 4 && n < 9) { const i = l.filter(i => left.includes(S.flag[i])).sort((a, b) => Math.hypot(PORTS[a].x - P.x, PORTS[a].z - P.z) - Math.hypot(PORTS[b].x - P.x, PORTS[b].z - P.z))[0]; if (i !== undefined) return { ...dock(i), t: `The Accord, ${S.accord.length} of 5. Ask the ${FAC[S.flag[i]].name} at ${PORTS[i].name}` }; }
  const s = i => Math.hypot(PORTS[i].x - P.x, PORTS[i].z - P.z) * (1.25 - Math.min(1, S.fort[i].like / likeNeed(i))), i = l.sort((a, b) => s(a) - s(b))[0]; return i === undefined ? null : { ...dock(i), t: `You hold ${n} of ${ENOUGH} places. ${S.fort[i].like >= likeNeed(i) ? 'Ask' : 'Win over'} ${PORTS[i].name}` };
}
// ---- the Sea page of the log ----
function seaPage(row) {
  const w = S.war, me = yours().length; if (!w) return row('Nobody is fighting over the whole sea yet', 'They are all watching the towers. When the last one is settled, one way or another, that will change.') + '<div class="sec">Your people</div>' + row(`The crew: ${moodText(S.mood).toLowerCase()}`, 'Sinking, long days at sea and an empty purse wear them down. Victories, harbours and a round at the tavern cheer them up.');
  const all = [['you', me], ...FACS.map(f => [f, tally(f)]), ['free', tally('free')]].filter(q => q[1] || q[0] !== 'free').sort((a, b) => b[1] - a[1]); let b = w.over ? row(w.how === 'hold' ? 'The sea flies your colours' : 'The Accord holds', `Settled on day ${w.day1 + 1}.`) : `<p style="padding:4px 0 6px">Hold ${ENOUGH} of the 26 places, or get all five factions to sign the Accord.${w.truce > S.day ? ` There is a truce for ${Math.ceil(w.truce - S.day)} more days.` : w.star && !signed(w.star) ? ` The ${FAC[w.star].name} are pushing hardest just now.` : ''}</p>`;
  b += all.map(([f, n]) => `<div class="fl"><b>${f === 'you' ? 'You' : FAC[f].name}, ${n}</b>${signed(f) ? ' · signed' : ''}<div class="tal"><i style="width:${n / 26 * 100}%;background:${FAC[f].hex}"></i><u style="left:${ENOUGH / 26 * 100}%"></u></div></div>`).join('') + `<p style="padding:6px 0;color:var(--soft)">The line marks ${ENOUGH}.</p>`;
  const th = [...yours().filter(id => rec(id).raid).map(id => ({ id, ...rec(id).raid })), ...w.camps.filter(c => known(spot(c.id).x, spot(c.id).z))].sort((a, b) => a.day - b.day); if (!w.over) b += '<div class="sec">On the move</div>' + (th.map(c => row(`${spotName(c.id)}, ${days(c.day - today())}`, `The ${FAC[c.f].name} against ${theF(ownerOf(c.id))}.${ownerOf(c.id) === 'you' ? '' : ' Be there and you can take a side.'}`)).join('') || row('Nobody, that you know of', 'It won’t last.'));
  const mu = PLACES.filter(id => ownerOf(id) === 'free' && known(spot(id).x, spot(id).z)), gr = yours().filter(id => rec(id).grum); if (mu.length || gr.length) b += '<div class="sec">Mutinies</div>' + gr.map(id => row(spotName(id), `Your people there will mutiny ${days(rec(id).grum - today())} unless you call in.`)).join('') + mu.map(id => row(spotName(id), 'In the hands of mutineers. Whoever arrives first can win them over cheaply.')).join('');
  if (!w.over) b += `<div class="sec">The Accord, ${S.accord.length} of 5</div>` + FACS.map(f => row(`<i class="dot" style="background:${FAC[f].hex}"></i>${FAC[f].name}: ${signed(f) ? 'signed' : tally(f) ? `${Math.round(std(f))} of ${signNeed(f)} standing` : 'gone from the sea'}`, signed(f) || !tally(f) ? '' : DEMAND[f].t + '. Sign at any harbour they hold.')).join('');
  const q = S.sub; if (q.pay || q.barge) b += '<div class="sec">Errands</div>' + (q.pay ? row('Both sides of the ledger', q.pay === 1 ? `Somebody is paying both sides. Pay ships stopped: ${q.got.length} of 2.` : q.pay === 3 ? 'The paymaster is in the back room of the customs house at Tarrow Quay.' : 'You found the paymaster. ' + { 10: 'The whole sea heard about it.', 11: 'You are the paymaster now.', 12: 'She works for you. She has a desk.' }[q.pay]) : '') + (q.barge ? row('The ship that said no', q.barge === 1 ? 'Meet the Due Process at the mark on your chart.' : q.barge === 2 ? `Bring the Due Process safely to ${PORTS[haven()].name}. She follows you.` : 'Thirty-one clerks are safe, and cataloguing things.') : '');
  if (me) b += '<div class="sec">Your places</div>' + yours().map(id => row(spotName(id), `${garrison(id) > 5 ? 'Strongly held' : garrison(id) > 3 ? 'Decently held' : 'Thinly held'}. You were last there ${today() - rec(id).seen < 1 ? 'today' : `${today() - rec(id).seen} days ago`}.`)).join(''); return b + '<div class="sec">Your people</div>' + row(`The crew: ${moodText(S.mood).toLowerCase()}`, 'Sinking, long days at sea and an empty purse wear them down. Victories, harbours and a round at the tavern cheer them up.');
}
