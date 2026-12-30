// World data: islands, ports, lighthouses, tide roads, goods, people.
// x runs east, z runs south. The sea spans -1200..1200 on both axes.
// The first version's whole map is the middle quarter, Home Waters, and keeps its exact shape so old voyages load.
const SEA = 1200, HOMEW = 620;
const waterAt = (x, z) => z < -HOMEW ? 'reach' : z > HOMEW ? 'tangle' : x < -HOMEW ? 'hush' : x > HOMEW ? 'glass' : 'home';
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
    line: 'North of here the charts just say "no". Drink?' },
  // the outer waters
  { name: 'Countersign', x: -150, z: -930, R: 40, dock: 0.5, makes: ['spring', 'ink'], wants: ['glass', 'silk', 'plum'], flag: 'office', roof: 0xc9cbd6,
    host: 'Registrar Stroud', role: 'Stamps things, then stamps the stamp', face: { skin: '#e8b48f', hair: '#8a8ea6', hat: 'bun', bg: '#8a8ea6', coat: '#d9dbe6', specs: 1 },
    line: 'Name, vessel, and reason for being. Take your time with the third.' },
  { name: 'Softly', x: -900, z: -230, R: 36, dock: 1.9, makes: ['pearl', 'silk'], wants: ['timber', 'grain', 'glass'], flag: 'tide', roof: 0x6b4fa0,
    host: 'Grandmother Eft', role: 'Remembers who used to live where', face: { skin: '#e9d3cf', hair: '#f2f0ff', hat: 'hood', bg: '#4d3a78', coat: '#35205c' },
    line: 'You walk loudly, but you mean well. Mind the baby.' },
  { name: 'Undersong', x: -920, z: 330, R: 38, dock: 1.0, makes: ['pearl', 'rope'], wants: ['grain', 'spring', 'timber'], flag: 'tide', roof: 0x8d6bd0,
    host: 'Tam Lowwater', role: 'Tunes the bells that keep boats off the rocks', face: { skin: '#5f3b2b', hair: '#b98cff', hat: 'none', bg: '#35205c', coat: '#17736e' },
    line: 'Shh. Hear that? That one is a quarter-tone flat. Lives depend on it.' },
  { name: 'Cinder Row', x: 930, z: -70, R: 40, dock: 4.9, makes: ['glass', 'powder'], wants: ['ink', 'timber', 'grain'], flag: 'guild', roof: 0xe8503f,
    host: 'Bettrice Flint', role: 'Forewoman of the hot shift', face: { skin: '#a8714e', hair: '#1d0d24', hat: 'cap', bg: '#ffb84d', coat: '#7a3b2e', specs: 1 },
    line: 'If your boots are smoking, you are standing in the wrong place. Or the right one.' },
  { name: 'Knot', x: -430, z: 900, R: 38, dock: 3.3, makes: ['timber', 'plum'], wants: ['powder', 'rope', 'pearl'], flag: 'loose', roof: 0x5c8f4a,
    host: 'Tansy Crook', role: 'Not in charge. Ask anyone. Ask her', face: { skin: '#c98d6b', hair: '#ff5d4d', hat: 'brim', bg: '#79b866', coat: '#274438' },
    line: 'No rules here. Well, one. Well, it is more of a list.' },
  { name: 'Elsewhere', x: 500, z: 930, R: 38, dock: 2.7, makes: ['grain', 'rope'], wants: ['glass', 'silk', 'powder'], flag: 'loose', roof: 0xb97a50,
    host: 'Dob Harrow', role: 'Landlord of an inn that floats, mostly', face: { skin: '#d98f6c', hair: '#7a3b2e', hat: 'none', bg: '#274438', coat: '#ff8d72', beard: 1 },
    line: 'You are looking for someone who does not want finding. Everybody here is. Pint?' }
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
  { free: 1, name: 'Mutton Rock', x: -112, z: 262, R: 25, dock: 2.2, plots: 3, claim: 'league', price: 400, guard: ['raider', 'raider'], gift: 'Sheltered water: repairs here are free', flaw: 'Only three plots. The sheep will not leave', folk: 'Nessa Quill, shepherd', ask: { timber: 4, grain: 4 }, plea: '“Forty-one sheep, one roof, and the roof is mostly sheep now. Bring timber and grain and you can call the place anything you like.”', face: { skin: '#f0c3a0', hair: '#c76b3a', hat: 'hood', bg: '#79b866', coat: '#fff1d6' } },
  { fast: 1, dear: 1, name: 'Old Bellows', x: 246, z: -112, R: 27, dock: 5.2, plots: 4, claim: 'guild', price: 800, guard: ['oiler', 'raider'], gift: 'Warm vents: workshops run twice as fast', flaw: 'The ground shakes, and repairs cost coin', folk: 'Corin Ashby, retired engineer', ask: { rope: 5, powder: 2 }, plea: '“She breathes, this island. In for five days, out for five. I need rope to tie things down and powder to argue with her.”', face: { skin: '#8a5a3c', hair: '#c9cbd6', hat: 'cap', bg: '#e8503f', coat: '#3a3a55', specs: 1, beard: 1 } },
  { hidden: 1, dark: 1, name: 'Slackwater', x: -88, z: -92, R: 25, dock: 0.6, plots: 4, claim: 'tide', price: 600, guard: ['skiff', 'skiff'], gift: 'Hard to find: raids come half as often', flaw: 'No beacon may be lit here, ever', folk: 'Low Marrin, eel-doctor', ask: { grain: 5, glass: 1 }, plea: '“We have been hungry quietly. We are good at quietly. Grain for the children, and one pane of glass so they can see what the fuss is about.”', face: { skin: '#5f3b2b', hair: '#1d0d24', hat: 'hood', bg: '#4d2459', coat: '#17736e' } },
  { name: 'Tern Hold', x: 446, z: 336, R: 28, dock: 4.0, plots: 5, claim: 'office', price: 1200, guard: ['cutter', 'cutter', 'barge'], gift: 'On the trade lane: 9 extra coin a day in tolls', flaw: 'Everyone wants it: raids come twice as often', folk: 'Sergeant Dunmore, unpaid since spring', ask: { plum: 6, silk: 2 }, plea: '“Eleven of us, one fort, no wages. Feed us and find us shirts that are not grey, and the gate was open when you got here.”', face: { skin: '#e8b48f', hair: '#3b3550', hat: 'cap', bg: '#8a8ea6', coat: '#8a8ea6', beard: 1 }, toll: 9, hot: 1 },
  { name: 'The Paperweight', x: -640, z: -930, R: 26, dock: 1.0, plots: 4, claim: 'office', price: 900, guard: ['cutter', 'cutter'], papers: 1, hot: 1, gift: 'A cellar of blank forms: searchlights in Ledger Reach wave you through', flaw: 'They want the forms back: raids come twice as often', folk: 'Clerk Third Class Oddy', ask: { ink: 4, silk: 2 }, plea: '“I was sent to guard the forms in the year of the big fog. Nobody has sent a form to say I can stop. I could use ink, and a coat.”', face: { skin: '#f0c3a0', hair: '#c9cbd6', hat: 'none', bg: '#c9cbd6', coat: '#3b3550', specs: 1 } },
  { name: 'Fort Sufferance', x: 430, z: -900, R: 28, dock: 5.9, plots: 5, claim: 'office', price: 1200, guard: ['cutter', 'barge', 'barge'], toll: 14, hot: 1, gift: 'The toll gate of the north: 14 extra coin a day', flaw: 'The Office takes it personally: raids come twice as often', folk: 'Gate-warden Pell', ask: { powder: 3, grain: 6 }, plea: '“Four hundred ships a year through this gate and not one has said good morning. Bring us supper and fireworks and we will forget which side we are on.”', face: { skin: '#8a5a3c', hair: '#1d0d24', hat: 'cap', bg: '#d9dbe6', coat: '#8a8ea6' } },
  { name: 'Lullaby', x: -800, z: 60, R: 25, dock: 1.3, plots: 4, claim: 'tide', price: 700, guard: ['skiff', 'skiff', 'skiff'], hidden: 1, dark: 1, gift: 'The Murk folds round it: raids come half as often', flaw: 'No beacon may be lit here, ever', folk: 'Wen of the cots', ask: { silk: 2, grain: 5 }, plea: '“This is where we put the little ones to sleep. It is a lot of little ones. Blankets, please, and porridge, and quieter boots.”', face: { skin: '#e9d3cf', hair: '#4d3a78', hat: 'bun', bg: '#6b4fa0', coat: '#8fd8c8' } },
  { name: 'The Cradle', x: -1020, z: -470, R: 26, dock: 0.9, plots: 4, claim: 'tide', price: 800, guard: ['skiff', 'skiff', 'skiff'], grows: ['pearl', 4], dark: 1, gift: 'Old oyster beds: one pearl every four days', flaw: 'No beacon may be lit here, ever', folk: 'Orrin Deepstep, oyster warden', ask: { rope: 6, timber: 4 }, plea: '“The beds need new frames and I need a new knee. You can do something about one of those. Rope and timber.”', face: { skin: '#5f3b2b', hair: '#f2f0ff', hat: 'hood', bg: '#35205c', coat: '#4d3a78', beard: 1 } },
  { name: 'Kiln Island', x: 790, z: -400, R: 27, dock: 0.2, plots: 4, claim: 'guild', price: 900, guard: ['oiler', 'oiler'], fast: 1, dear: 1, gift: 'The ground is an oven: workshops run twice as fast', flaw: 'Everything warps, so repairs cost more', folk: 'Ash and Ember Dunn, twins', ask: { timber: 6, ink: 3 }, plea: '“We make bricks.” “We made a brick.” “The rest cracked.” Bring timber for the fire and ink, so they can write to complain.', face: { skin: '#d98f6c', hair: '#ff8d72', hat: 'none', bg: '#e8503f', coat: '#ffb84d' } },
  { name: 'Pane', x: 1010, z: 350, R: 25, dock: 4.3, plots: 3, claim: 'guild', price: 800, guard: ['oiler', 'raider'], grows: ['glass', 5], gift: 'A beach of melted sand: one crate of bell glass every five days', flaw: 'Only three plots. The rest cuts your feet', folk: 'Isolde Prism, hermit', ask: { plum: 6, pearl: 1 }, plea: '“I came for the view. You can see your own face in every direction, which turns out to be a lot of face. Saltplums, and one nice round pearl to look at instead.”', face: { skin: '#c98d6b', hair: '#8fd8c8', hat: 'none', bg: '#8fd8c8', coat: '#fff1d6' } },
  { name: 'Snag', x: -80, z: 860, R: 25, dock: 2.9, plots: 3, claim: 'loose', price: 500, guard: ['raider', 'raider'], free: 1, grows: ['timber', 1], gift: 'Built on wrecks: free repairs, and a crate of timber every day', flaw: 'Only three plots. The rest is still a ship', folk: 'Mags Holloway, salvager', ask: { rope: 5, plum: 5 }, plea: '“Forty wrecks and one kettle. I tie the big ones down so they don’t wander. Rope, love, and something to eat that isn’t limpets.”', face: { skin: '#a8714e', hair: '#c9cbd6', hat: 'brim', bg: '#5c8f4a', coat: '#b97a50' } },
  { name: 'The Rafters', x: 900, z: 900, R: 27, dock: 4.6, plots: 5, claim: 'loose', price: 700, guard: ['raider', 'raider', 'raider'], homely: 1, hot: 1, gift: 'A roof big enough for everyone: people arrive without a longhouse', flaw: 'So does trouble: raids come twice as often', folk: 'The Reverend Moth, who is not one', ask: { grain: 7, timber: 4 }, plea: '“Somebody dropped a cathedral roof here. No cathedral. We live in the ceiling. Grain and timber, and we shall sing for you, whether you like it or not.”', face: { skin: '#f0c3a0', hair: '#7a3b2e', hat: 'hood', bg: '#b97a50', coat: '#ff5d4d' } }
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
  { id: 'lyle', name: 'Lyle Penhallow', job: 'Former inspector', port: 8, cost: 300, need: 0, does: 'Forges papers, so Ledger Reach searchlights let you pass.', face: { skin: '#e8b48f', hair: '#3b3550', hat: 'brim', bg: '#c9cbd6', coat: '#9d7bd8', specs: 1 }, line: 'I resigned in triplicate. Nobody has accepted any of them.' },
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
  PORTS.slice(0, 8).forEach((p, i) => { ISLES.push(shape({ x: p.x, z: p.z, R: p.R, kind: 'port', i, name: p.name })); });
  LIGHTS.forEach((p, i) => { ISLES.push(shape({ x: p.x, z: p.z, R: p.R, kind: 'light', i, name: p.name })); });
  HOLDS.slice(0, 4).forEach((p, i) => { ISLES.push(shape({ x: p.x, z: p.z, R: p.R, kind: 'hold', i, name: p.name })); });
}
const shoreR = (s, th) => s.R * (1 + .13 * Math.sin(2 * th + s.a) + .09 * Math.sin(3 * th + s.b) + .05 * Math.sin(5 * th + s.c));
const dirX = Math.sin, dirZ = Math.cos;
{ const r = rng(505), a = () => r() * 6.28; // the outer harbours and islands, listed after the home ones are settled
  var OUTER = [...PORTS.slice(8).map((p, i) => ({ x: p.x, z: p.z, R: p.R, kind: 'port', i: i + 8, name: p.name, a: a(), b: a(), c: a() })), ...HOLDS.slice(4).map((p, i) => ({ x: p.x, z: p.z, R: p.R, kind: 'hold', i: i + 4, name: p.name, a: a(), b: a(), c: a() }))]; }
[...ISLES, ...OUTER].forEach(s => { const p = s.kind === 'port' ? PORTS[s.i] : s.kind === 'hold' ? HOLDS[s.i] : null; if (!p) return; const q = shoreR(s, p.dock) + 13; p.dx = p.x + dirX(p.dock) * q; p.dz = p.z + dirZ(p.dock) * q; });
const isleOf = (kind, i) => ISLES.find(s => s.kind === kind && s.i === i);

// signed distance to the nearest shore; negative is on land
let GRID = null; const CELL = 100, GN = 26; // nearby islands by square, so a big sea costs no more than a small one
function sdf(x, z) {
  let m = GRID ? 90 : 1e9; const L = GRID ? GRID[clamp(Math.floor(z / CELL) + 13, 0, GN - 1) * GN + clamp(Math.floor(x / CELL) + 13, 0, GN - 1)] : ISLES;
  for (const s of L) {
    const dx = x - s.x, dz = z - s.z, d = Math.sqrt(dx * dx + dz * dz);
    if (d - s.R * 1.3 > m) continue;
    m = Math.min(m, d - shoreR(s, Math.atan2(dx, dz)));
  }
  return m;
}

// ---- tide roads: one-way currents, ports joined in a ring, plus a spur ----
const makeRoad = pts => {
  const p = pts.map(k => typeof k === 'number' ? [PORTS[k].dx, PORTS[k].dz] : k), out = [];
  const g = i => p[clamp(i, 0, p.length - 1)];
  for (let i = 0; i < p.length - 1; i++) for (let k = 0; k < 14; k++) {
    const t = k / 14, a = g(i - 1), b = g(i), c = g(i + 1), d = g(i + 2);
    out.push([0, 1].map(j => .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t)));
  }
  out.push(p[p.length - 1]);
  let L = 0; const seg = [];
  for (let i = 0; i < out.length - 1; i++) { const dx = out[i + 1][0] - out[i][0], dz = out[i + 1][1] - out[i][1], l = Math.hypot(dx, dz); seg.push({ x: out[i][0], z: out[i][1], ux: dx / l, uz: dz / l, l, s: L }); L += l; }
  const X = out.map(q => q[0]), Z = out.map(q => q[1]); return { x0: Math.min(...X), x1: Math.max(...X), z0: Math.min(...Z), z1: Math.max(...Z), seg, L, from: pts[0], to: pts[pts.length - 1] };
};
const ROADS = [
  [0, [40, 372], [110, 352], 2], [2, [300, 300], [390, 190], 5], [5, [440, 20], [405, -140], 7], [7, [220, -320], [60, -310], [-90, -230], 6],
  [6, [-190, -120], [-300, -60], 3], [3, [-370, 110], [-325, 240], 1], [1, [-290, 385], [-180, 355], 0],
  [4, [-10, 220], [-20, 330], 0], [2, [190, 260], [130, 190], 4]
].map(makeRoad);
const ROADW = 11;
function flowAt(x, z) {
  let best = ROADW, fx = 0, fz = 0;
  for (const r of ROADS) if (x > r.x0 - 12 && x < r.x1 + 12 && z > r.z0 - 12 && z < r.z1 + 12) for (const g of r.seg) {
    const t = clamp((x - g.x) * g.ux + (z - g.z) * g.uz, 0, g.l), d = Math.hypot(x - g.x - g.ux * t, z - g.z - g.uz * t);
    if (d < best) { best = d; const k = Math.min(1, (ROADW - d) / 5) * (r.fast ? 1.9 : 1) * roadPull(r, g.s + t); fx = g.ux * k; fz = g.uz * k; }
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

// ---- the outer waters: harbours, islands and roads first, then loose islets, thick in the Tangle ----
ISLES.push(...OUTER); [
  [0, [1, [-320,360], [-240,460], [-280,640], [-440,820], 12]],
  [1, [12, [-440,820], [-240,740], [-40,540], [-20,380], 0]],
  [0, [2, [220,320], [360,420], [360,580], [420,740], [540,860], 13]],
  [1, [13, [540,860], [540,1000], [420,940], [380,780], [220,620], [160,460], [220,320], 2]],
  [0, [12, [-425,815], [-335,840], [-300,960], [-120,980], [60,980], [240,980], [420,1040], [600,1000], [580,820], [540,860], 13]],
  [0, [5, [400,100], [480,220], [680,100], [840,-60], 11]],
  [1, [11, [840,-60], [680,-80], [520,-80], [380,-100], [300,-200], 7]],
  [0, [3, [-400,0], [-520,-60], [-580,100], [-740,260], [-860,380], 10]],
  [0, [10, [-860,380], [-1000,380], [-1000,220], [-1000,60], [-900,-100], [-840,-260], 9]],
  [1, [9, [-840,-260], [-660,-280], [-480,-200], [-300,-160], [-180,-200], 6]],
  [1, [10, [-860,380], [-700,440], [-540,560], [-380,500], [-320,360], 1]],
  [0, [7, [300,-200], [300,-420], [200,-540], [40,-700], [-100,-860], 8]],
  [1, [8, [-100,-860], [-140,-680], [-140,-500], [-100,-320], [-180,-200], 6]]
].forEach(([fast, pts]) => { const q = makeRoad(pts); if (fast) q.fast = 1; ROADS.push(q); });
const OUTNAMES = {
  tangle: ['Splinter', 'The Coat Hook', 'Lost Boot', 'Uncle', 'Second Uncle', 'The Wrong Turn', 'Wet Matches', 'Hatstand', 'The Other Wrong Turn', 'Kindling', 'Nobody’s Fault', 'The Tooth', 'Old Rope', 'Mostly Mud', 'Squint', 'The Bannister', 'Third Uncle', 'Dead Reckon'],
  glass: ['Blister', 'Hot Penny', 'The Ladle', 'Singe', 'Little Kiln', 'The Marble', 'Toast', 'Bright Idea', 'Spent Match', 'The Bubble', 'Ouch', 'Clinker Isle'],
  hush: ['Hem', 'Whisper', 'The Pillow', 'Dimity', 'Soft Landing', 'Moth Rest', 'Nearly Home', 'The Held Breath', 'Tiptoe', 'Low Lamp', 'Shawl', 'The Yawning'],
  reach: ['Form One', 'Form Two', 'The Missing Form', 'Ditto', 'The Margin', 'Footnote', 'Appendix', 'See Overleaf', 'The Inkwell', 'Carbon Copy', 'Paragraph', 'Small Print']
};
{
  const r = rng(9091), want = { tangle: 74, glass: 24, hush: 26, reach: 24 }, got = { tangle: 0, glass: 0, hush: 0, reach: 0 }, nm = { tangle: 0, glass: 0, hush: 0, reach: 0 };
  for (let t = 0; t < 14000; t++) {
    const x = (r() * 2 - 1) * 1150, z = (r() * 2 - 1) * 1150, w = waterAt(x, z), big = r() < (w === 'tangle' ? .2 : .55); if (w === 'home' || got[w] >= want[w]) continue; if (Math.abs(x) < 660 && Math.abs(z) < 660) continue;
    const R = big ? 14.5 + r() * 12 : w === 'tangle' ? 8 + r() * 5 : 7 + r() * 5.5, gap = w === 'tangle' ? 20 : 40;
    if (sdf(x, z) < R * 1.3 + gap || ROADS.some(q => q.seg.some(g => Math.hypot(x - g.x, z - g.z) < R * 1.3 + 17)) || ISLES.some(s => s.kind !== 'rock' && s.kind !== 'isle' && Math.hypot(x - s.x, z - s.z) < s.R + R + 48)) continue;
    const isle = R > 13; ISLES.push({ x, z, R, kind: isle ? 'isle' : 'rock', name: isle ? OUTNAMES[w][nm[w]++ % OUTNAMES[w].length] : '', a: r() * 6.28, b: r() * 6.28, c: r() * 6.28, w }); got[w]++;
  }
}
// six pages of the earlier captains’ logs, each on a beach you have to be told about
const PAGES = [['tangle', -700, 1000], ['tangle', 160, 760], ['hush', -760, -380], ['hush', -1050, 120], ['glass', 1000, -420], ['reach', 760, -860]].map(([w, x, z]) => { const s = ISLES.filter(s => s.kind === 'isle' && s.w === w && s.page === undefined).sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z))[0]; s.page = -1; return s; }); PAGES.forEach((s, i) => { s.page = i; });
// things that make each water its own: searchlight towers, steam vents, wrecks, bell posts
const spots = (seed, n, w, clear, gap, road = 0) => { const r = rng(seed), out = []; for (let t = 0; t < 5000 && out.length < n; t++) { const x = (r() * 2 - 1) * 1130, z = (r() * 2 - 1) * 1130, d = sdf(x, z); if (waterAt(x, z) !== w || d < clear || d > clear + 90 || out.some(o => Math.hypot(o.x - x, o.z - z) < gap) || [...PORTS, ...HOLDS].some(p => Math.hypot(p.dx - x, p.dz - z) < 70) || road && ROADS.some(q => q.seg.some(g => Math.hypot(g.x - x, g.z - z) < road))) continue; out.push({ x, z, p: r() * 6.28, r: r() }); } return out; };
const VENTS = spots(31, 26, 'glass', 17, 85, 14), WRECKS = [...spots(41, 16, 'tangle', 7, 110, 15), ...spots(42, 4, 'glass', 8, 200, 15), ...spots(43, 4, 'hush', 8, 200, 15), ...spots(44, 4, 'reach', 8, 200, 15)];
const TOWERS = ISLES.filter(s => s.kind === 'rock' && s.w === 'reach').slice(0, 11); TOWERS.forEach((s, i) => { s.post = 1; s.sweep = i; });
const CHIMES = []; for (const q of ROADS) for (let l = 60; l < q.L - 40; l += 105) { const [x, z, a] = roadPoint(q, l); if (waterAt(x, z) === 'hush') { const s = CHIMES.length % 2 ? 1 : -1, X = x + Math.cos(a) * 14 * s, Z = z - Math.sin(a) * 14 * s; if (sdf(X, Z) > 7) CHIMES.push({ x: X, z: Z, f: CHIMES.length % 4 }); } }
{ GRID = Array.from({ length: GN * GN }, (_, k) => { const x = (k % GN - 13 + .5) * CELL, z = ((k / GN | 0) - 13 + .5) * CELL; return ISLES.filter(s => Math.hypot(s.x - x, s.z - z) < s.R * 1.3 + 71 + 92); }); }

// Last of all, so that no island moves: end every tide road short of its harbours. Each harbour's gap widens until
// the roads that meet there no longer touch, and every road fades in and out instead of starting at full pull.
{
  const pt = (r, l) => roadPoint(r, clamp(l, 0, r.L)), cut = ROADS.map(() => [0, 0]);
  { const r = ROADS[15], o = ROADS[2].seg; let l = 60; while (l < r.L && !o.some(g => { const q = pt(r, l); return Math.hypot(q[0] - g.x, q[1] - g.z) < 34; })) l += 3; cut[15][1] = r.L - l; } // this one would cross another on its way in, so it stops there instead
  PORTS.forEach((p, i) => {
    const ends = []; ROADS.forEach((r, n) => { if (r.from === i) ends.push([r, n, 0]); if (r.to === i && !cut[n][1]) ends.push([r, n, 1]); });
    const at = (e, l) => pt(e[0], e[2] ? e[0].L - l : l), off = (e, g) => { let l = 0; while (l < e[0].L * .4 && Math.hypot(at(e, l)[0] - p.dx, at(e, l)[1] - p.dz) < g) l += 3; return l; };
    let g = 48; for (; g < 150; g += 4) { let ok = 1; for (let a = 0; a < ends.length && ok; a++) for (let b = 0; b < a && ok; b++) { const la = off(ends[a], g), lb = off(ends[b], g); for (let u = 0; u < 150 && ok; u += 6) for (let v = 0; v < 150; v += 6) { const A = at(ends[a], la + u), B = at(ends[b], lb + v); if (Math.hypot(A[0] - B[0], A[1] - B[1]) < 23) { ok = 0; break; } } } if (ok) break; }
    ends.forEach(e => { cut[e[1]][e[2]] = off(e, g); }); p.gap = g;
  });
  ROADS.forEach((r, n) => { const [a, b] = cut[n], end = r.L - b, seg = []; for (const g of r.seg) { const s0 = Math.max(g.s, a), s1 = Math.min(g.s + g.l, end); if (s1 - s0 < .01) continue; seg.push({ ...g, x: g.x + g.ux * (s0 - g.s), z: g.z + g.uz * (s0 - g.s), l: s1 - s0, s: s0 - a }); } r.seg = seg; r.L = end - a; });
}
const roadPull = (r, s) => clamp(Math.min(s, r.L - s) / 28, 0, 1);
