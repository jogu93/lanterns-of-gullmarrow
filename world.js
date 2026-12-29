// World data: islands, ports, lighthouses, tide roads, goods, people.
// x runs east, z runs south. The sea spans -600..600 on both axes.
const SEA = 600;
const rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const angDiff = (a, b) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };

const GOODS = [
  { id: 'plum', name: 'Saltplums', base: 10 },
  { id: 'rope', name: 'Tarred rope', base: 18 },
  { id: 'ink', name: 'Inkstone', base: 32 },
  { id: 'silk', name: 'Moth silk', base: 46 },
  { id: 'spring', name: 'Clock springs', base: 70 },
  { id: 'glass', name: 'Bell glass', base: 110 },
  { id: 'grain', name: 'Grain', base: 9 },
  { id: 'timber', name: 'Timber', base: 15 },
  { id: 'powder', name: 'Powder', base: 60 },
  { id: 'pearl', name: 'Undertide pearl', base: 135 }
];

// dock: compass angle of the jetty (radians, 0 = south, PI/2 = east)
const PORTS = [
  { name: 'Pennywhistle', x: -60, z: 440, R: 36, dock: 2.5, makes: ['plum', 'rope'], wants: ['silk', 'glass', 'grain'], flag: 'league', roof: 0xff5d4d,
    host: 'Oriel Tamsin', role: 'Last keeper of the harbour lamp', face: { skin: '#c98d6b', hair: '#f4ead8', hat: 'bun', bg: '#17a398', coat: '#ff5d4d', specs: 1 },
    line: 'Mind the third plank, Captain. It minds nobody.' },
  { name: 'Cobblemouth', x: -390, z: 340, R: 40, dock: 1.2, makes: ['rope', 'timber'], wants: ['plum', 'spring', 'grain'], flag: 'loose', roof: 0xffb84d,
    host: 'Barnaby Oake', role: 'Ropewalk foreman', face: { skin: '#8a5a3c', hair: '#2a1033', hat: 'cap', bg: '#ffb84d', coat: '#17736e', beard: 1 },
    line: 'Everything here is tied to something. Including the mayor.' },
  { name: 'Saint Anchovy', x: 260, z: 400, R: 38, dock: 3.6, makes: ['plum', 'silk', 'grain'], wants: ['rope', 'ink', 'timber'], flag: 'league', roof: 0x7cc6b8,
    host: 'Mother Pilchard', role: 'Abbess of the fish market', face: { skin: '#f0c3a0', hair: '#7a3b2e', hat: 'hood', bg: '#ff8d72', coat: '#4d2459' },
    line: 'Bless you, Captain, and bless your cargo, at the going rate.' },
  { name: 'Tarrow Quay', x: -470, z: 10, R: 40, dock: 1.6, makes: ['ink', 'spring'], wants: ['silk', 'plum', 'powder', 'rope'], flag: 'office', roof: 0x9d7bd8,
    host: 'Fenwick Tolliver', role: 'Clockmaker and customs clerk', face: { skin: '#e8b48f', hair: '#c9cbd6', hat: 'brim', bg: '#9d7bd8', coat: '#2b1236', specs: 1, beard: 1 },
    line: 'You are four minutes early. I shall have to look busy.' },
  { name: 'Umberhithe', x: 30, z: 110, R: 34, dock: 0.3, makes: ['silk', 'grain'], wants: ['rope', 'powder', 'spring'], flag: 'league', roof: 0xff8d72,
    host: 'Ines Corvane', role: 'Keeper of the moth houses', face: { skin: '#5f3b2b', hair: '#1d0d24', hat: 'bun', bg: '#ffe28a', coat: '#ff5d4d' },
    line: 'Speak softly near the moths. They repeat things.' },
  { name: 'Kettle Deep', x: 480, z: 130, R: 42, dock: 4.4, makes: ['glass', 'powder'], wants: ['ink', 'timber', 'plum'], flag: 'guild', roof: 0x17a398,
    host: 'Hob Garrity', role: 'Master of the glass furnaces', face: { skin: '#d98f6c', hair: '#c4472f', hat: 'cap', bg: '#e8503f', coat: '#3a3a55', beard: 1 },
    line: 'We boil the sea and sell what is left. Honest work.' },
  { name: 'Nine Widows', x: -230, z: -250, R: 40, dock: 0.9, makes: ['pearl', 'ink'], wants: ['glass', 'silk', 'grain'], flag: 'tide', roof: 0xffe28a,
    host: 'The Fourth Widow', role: 'It is her turn to talk', face: { skin: '#f2d2bd', hair: '#1d0d24', hat: 'hood', bg: '#6b3a7a', coat: '#1d0d24' },
    line: 'My sisters say sell. I say wait. We are never all wrong.' },
  { name: 'Lastpenny', x: 350, z: -260, R: 38, dock: 5.6, makes: ['glass', 'timber'], wants: ['spring', 'silk', 'pearl'], flag: 'guild', roof: 0xff5d4d,
    host: 'Jory Half-Bell', role: 'Runs the furthest tavern there is', face: { skin: '#a8714e', hair: '#ff8d72', hat: 'brim', bg: '#17736e', coat: '#ffb84d' },
    line: 'North of here the charts just say "no". Drink?' }
];

const LIGHTS = [
  { name: 'Candlewick Rock', x: 110, z: 300, R: 15, r: 215 },
  { name: 'The Weeping Stair', x: -250, z: 170, R: 32, r: 235 },
  { name: 'Bellmouth', x: 290, z: 40, R: 15, r: 240 },
  { name: 'Thornlight', x: -430, z: -340, R: 17, r: 250 },
  { name: 'Gullmarrow Light', x: 60, z: -430, R: 24, r: 330 }
];

// Islands the player can take. ask: goods the people there need before they invite you.
const HOLDS = [
  { name: 'Mutton Rock', x: -112, z: 262, R: 25, dock: 2.2, plots: 3, claim: 'league', price: 400, guard: ['raider', 'raider'], gift: 'Sheltered water: repairs here are free', flaw: 'Only three plots. The sheep will not leave', folk: 'Nessa Quill, shepherd', ask: { timber: 4, grain: 4 }, plea: '“Forty-one sheep, one roof, and the roof is mostly sheep now. Bring timber and grain and you can call the place anything you like.”', face: { skin: '#f0c3a0', hair: '#c76b3a', hat: 'hood', bg: '#79b866', coat: '#fff1d6' } },
  { name: 'Old Bellows', x: 246, z: -112, R: 27, dock: 5.2, plots: 4, claim: 'guild', price: 800, guard: ['oiler', 'raider'], gift: 'Warm vents: workshops run twice as fast', flaw: 'The ground shakes, and repairs cost coin', folk: 'Corin Ashby, retired engineer', ask: { rope: 5, powder: 2 }, plea: '“She breathes, this island. In for five days, out for five. I need rope to tie things down and powder to argue with her.”', face: { skin: '#8a5a3c', hair: '#c9cbd6', hat: 'cap', bg: '#e8503f', coat: '#3a3a55', specs: 1, beard: 1 } },
  { name: 'Slackwater', x: -88, z: -92, R: 25, dock: 0.6, plots: 4, claim: 'tide', price: 600, guard: ['skiff', 'skiff'], gift: 'Hard to find: raids come half as often', flaw: 'No beacon may be lit here, ever', folk: 'Low Marrin, eel-doctor', ask: { grain: 5, glass: 1 }, plea: '“We have been hungry quietly. We are good at quietly. Grain for the children, and one pane of glass so they can see what the fuss is about.”', face: { skin: '#5f3b2b', hair: '#1d0d24', hat: 'hood', bg: '#4d2459', coat: '#17736e' } },
  { name: 'Tern Hold', x: 446, z: 336, R: 28, dock: 4.0, plots: 5, claim: 'office', price: 1200, guard: ['cutter', 'cutter', 'barge'], gift: 'On the trade lane: 9 extra coin a day in tolls', flaw: 'Everyone wants it: raids come twice as often', folk: 'Sergeant Dunmore, unpaid since spring', ask: { plum: 6, silk: 2 }, plea: '“Eleven of us, one fort, no wages. Feed us and find us shirts that are not grey, and the gate was open when you got here.”', face: { skin: '#e8b48f', hair: '#3b3550', hat: 'cap', bg: '#8a8ea6', coat: '#8a8ea6', beard: 1 } }
];
const ISLENAMES = ['Biscuit', 'The Knuckle', 'Widow’s Thimble', 'Little Ask', 'Greater Ask', 'Tuppence', 'Cold Shoulder', 'The Sulk', 'Parson’s Hat', 'Nobody’s', 'Spare Rib', 'The Afterthought', 'Hen Island', 'No Hens', 'Damp Hollow', 'The Elbow', 'Second Chance', 'Crumb', 'The Lodger', 'Long Pause', 'Mind Your Head', 'Gossip', 'The Yawn', 'Old Receipt'];

const BELLS = [
  { name: 'coral', hex: 0xff5d4d, f: 392, dx: 46, dz: 14 }, { name: 'cream', hex: 0xfff1d6, f: 440, dx: 12, dz: 48 },
  { name: 'jade', hex: 0x4fe0c4, f: 523.3, dx: -46, dz: 10 }, { name: 'violet', hex: 0xb98cff, f: 587.3, dx: -8, dz: -48 }
];
const SHARDS = [{ x: -505, z: -270 }, { x: -340, z: -395 }, { x: -480, z: -425 }];

const CREW = [
  { id: 'maren', name: 'Odd Maren', job: 'Gunner', port: 1, cost: 160, need: 0, does: 'Guns reload a quarter faster.', face: { skin: '#e8b48f', hair: '#ff5d4d', hat: 'none', bg: '#17736e', coat: '#2b1236' }, line: 'I was sacked for accuracy.' },
  { id: 'plume', name: 'Tobias Plume', job: 'Stowmaster', port: 2, cost: 220, need: 12, does: 'Finds room for 6 more crates.', face: { skin: '#5f3b2b', hair: '#2a1033', hat: 'cap', bg: '#ffb84d', coat: '#17a398', specs: 1 }, line: 'There is always room. It is a matter of attitude.' },
  { id: 'bask', name: 'Doctor Bask', job: 'Ship’s carpenter', port: 5, cost: 320, need: 20, does: 'Mends the hull slowly while you sail.', face: { skin: '#c98d6b', hair: '#f4ead8', hat: 'none', bg: '#9d7bd8', coat: '#ff8d72', beard: 1 }, line: 'People, planks. Same stitches.' },
  { id: 'finch', name: 'Ysolde Finch', job: 'Tide reader', port: 6, cost: 420, need: 28, does: 'Surge recovers twice as fast and tide roads push harder.', face: { skin: '#8a5a3c', hair: '#ffe28a', hat: 'brim', bg: '#ff5d4d', coat: '#4d2459' }, line: 'The sea is only a slow kind of road.' }
];

const UPGRADES = [
  { id: 'hull', name: 'Hull', what: ['100 strength', '150 strength', '205 strength', '270 strength'] },
  { id: 'guns', name: 'Guns', what: ['1 mortar', '2 mortars', '3 mortars', '4 mortars'] },
  { id: 'sail', name: 'Sails', what: ['Patched canvas', 'Quick', 'Quicker', 'Quickest'] },
  { id: 'hold', name: 'Hold', what: ['12 crates', '18 crates', '24 crates', '32 crates'] },
  { id: 'lamp', name: 'Lamp', what: ['Tin lamp', 'Wider light', 'Wide light, sips oil', 'Widest light, sips oil'] }
];
const UPCOST = [150, 380, 800];
const HULL = [100, 150, 205, 270], HOLD = [12, 18, 24, 32], LAMP = [50, 60, 70, 82], OILMAX = 40;

const SHIPNAMES = {
  office: ['Diligence', 'Form Nine', 'Second Notice', 'Due Process', 'The Ledger', 'Final Reminder', 'Countersigned', 'In Triplicate'],
  loose: ['Bad Tooth', 'Sour Gull', 'Nettle', 'Cousin Spite', 'Wet Match', 'The Rude Word'],
  league: ['Show of Hands', 'Fair Share', 'Aunt Winifred', 'Any Other Business', 'Common Sense'],
  guild: ['Hot Work', 'Slag', 'Second Firing', 'Mind the Drums', 'Clinker'],
  tide: ['Hush', 'Soft Landing', 'Not Yet', 'Grey Morning', 'Under the Stairs'],
  hauler: ['Butterdish', 'Patient Ox', 'Marigold', 'Long Lunch', 'Fair Enough', 'Second Breakfast']
};
const ROGUES = ['Pike Mulcahy', 'Salt Bettany', 'Grin Hollis', 'Captain Nobody', 'Nettie Grubb', 'Old Wen Barrow'];

// ---- islands ----
const ISLES = [];
{
  const r = rng(77);
  const shape = o => Object.assign(o, { a: r() * 6.28, b: r() * 6.28, c: r() * 6.28 });
  PORTS.forEach((p, i) => { ISLES.push(shape({ x: p.x, z: p.z, R: p.R, kind: 'port', i, name: p.name })); });
  LIGHTS.forEach((p, i) => { ISLES.push(shape({ x: p.x, z: p.z, R: p.R, kind: 'light', i, name: p.name })); });
  HOLDS.forEach((p, i) => { ISLES.push(shape({ x: p.x, z: p.z, R: p.R, kind: 'hold', i, name: p.name })); });
}
const shoreR = (s, th) => s.R * (1 + .13 * Math.sin(2 * th + s.a) + .09 * Math.sin(3 * th + s.b) + .05 * Math.sin(5 * th + s.c));
const dirX = Math.sin, dirZ = Math.cos;
[...PORTS, ...LIGHTS, ...HOLDS].forEach((p, i) => { if (p.dock === undefined) return; const q = shoreR(ISLES[i], p.dock) + 13; p.dx = p.x + dirX(p.dock) * q; p.dz = p.z + dirZ(p.dock) * q; });

// signed distance to the nearest shore; negative is on land
function sdf(x, z) {
  let m = 1e9;
  for (const s of ISLES) {
    const dx = x - s.x, dz = z - s.z, d = Math.sqrt(dx * dx + dz * dz);
    if (d - s.R * 1.3 > m) continue;
    m = Math.min(m, d - shoreR(s, Math.atan2(dx, dz)));
  }
  return m;
}

// ---- tide roads: one-way currents, ports joined in a ring, plus a spur ----
const ROADS = [
  [0, [40, 372], [110, 352], 2], [2, [300, 300], [390, 190], 5], [5, [440, 20], [405, -140], 7], [7, [220, -320], [60, -310], [-90, -230], 6],
  [6, [-190, -120], [-300, -60], 3], [3, [-370, 110], [-325, 240], 1], [1, [-290, 385], [-180, 355], 0],
  [4, [-10, 220], [-20, 330], 0], [2, [190, 260], [130, 190], 4]
].map(pts => {
  const p = pts.map(k => typeof k === 'number' ? [PORTS[k].dx, PORTS[k].dz] : k), out = [];
  const g = i => p[clamp(i, 0, p.length - 1)];
  for (let i = 0; i < p.length - 1; i++) for (let k = 0; k < 14; k++) {
    const t = k / 14, a = g(i - 1), b = g(i), c = g(i + 1), d = g(i + 2);
    out.push([0, 1].map(j => .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t)));
  }
  out.push(p[p.length - 1]);
  let L = 0; const seg = [];
  for (let i = 0; i < out.length - 1; i++) { const dx = out[i + 1][0] - out[i][0], dz = out[i + 1][1] - out[i][1], l = Math.hypot(dx, dz); seg.push({ x: out[i][0], z: out[i][1], ux: dx / l, uz: dz / l, l, s: L }); L += l; }
  return { seg, L, from: pts[0], to: pts[pts.length - 1] };
});
const ROADW = 11;
function flowAt(x, z) {
  let best = ROADW, fx = 0, fz = 0;
  for (const r of ROADS) for (const g of r.seg) {
    const t = clamp((x - g.x) * g.ux + (z - g.z) * g.uz, 0, g.l), d = Math.hypot(x - g.x - g.ux * t, z - g.z - g.uz * t);
    if (d < best) { best = d; const k = Math.min(1, (ROADW - d) / 5); fx = g.ux * k; fz = g.uz * k; }
  }
  return [fx, fz];
}
const roadPoint = (r, s) => { for (const g of r.seg) if (s <= g.s + g.l) return [g.x + g.ux * (s - g.s), g.z + g.uz * (s - g.s), Math.atan2(g.ux, g.uz)]; const g = r.seg[r.seg.length - 1]; return [g.x, g.z, Math.atan2(g.ux, g.uz)]; };

// ---- loose islets, kept clear of roads, docks and quest spots ----
{
  const r = rng(4242); let n = 0, tries = 0, nm = 0;
  while (n < 34 && tries++ < 4000) {
    const x = (r() * 2 - 1) * 560, z = (r() * 2 - 1) * 560, R = 7 + r() * r() * 22;
    if (sdf(x, z) < R * 1.3 + 34) continue;
    const f = ROADS.some(q => q.seg.some(g => Math.hypot(x - g.x, z - g.z) < R * 1.3 + 24));
    if (f || SHARDS.some(q => Math.hypot(x - q.x, z - q.z) < R * 1.3 + 22) || LIGHTS.some(q => Math.hypot(x - q.x, z - q.z) < R * 1.3 + 72)) continue;
    ISLES.push({ x, z, R, kind: R > 13 ? 'isle' : 'rock', name: R > 13 ? ISLENAMES[nm++ % ISLENAMES.length] : '', a: r() * 6.28, b: r() * 6.28, c: r() * 6.28 }); n++;
  }
}
