// Sound is all synthesised here: a small generative sea tune plus effects.
const iOS = () => /iP(hone|ad|od)/.test(navigator.userAgent) || navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1;
const wavOf = (d, rate) => { const n = d.length, b = new Uint8Array(44 + n * 2), v = new DataView(b.buffer), w = (o, t) => { for (let i = 0; i < t.length; i++) b[o + i] = t.charCodeAt(i); }; w(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); w(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, rate, true); v.setUint32(28, rate * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); w(36, 'data'); v.setUint32(40, n * 2, true); for (let i = 0; i < n; i++) v.setInt16(44 + i * 2, Math.max(-1, Math.min(1, d[i])) * 32000, true); return b; };
const dataUrl = b => { let t = ''; for (const q of b) t += String.fromCharCode(q); return 'data:audio/wav;base64,' + btoa(t); };
// There are two ways to make sound. "live" plays the synthesiser straight out. "tape" has the synthesiser
// record everything first, then plays the recordings like songs, for apps that keep live web sound silent.
const Tape = {
  on: false, pool: [], band: {}, url: {}, last: {}, ready: null, err: '',
  mk(loop) { const e = document.createElement('audio'); e.loop = !!loop; e.preload = 'auto'; e.setAttribute('playsinline', ''); e.setAttribute('x-webkit-airplay', 'deny'); e.src = this.hush || (this.hush = dataUrl(wavOf(new Float32Array(800), 8000))); e.onerror = () => { const b = this.raw[e.src]; if (b) { this.err = 'blob refused'; e.src = dataUrl(b); if (!loop || this.band[this.mood] === e) this.go(e); } }; return e; },
  go(e) { const q = e.play(); if (q) q.then(() => { e.ok = 1; }, x => { if (x && x.name === 'NotAllowedError') e.ok = 0; this.err = x && x.name || 'refused'; }); },
  // must run inside a tap: an iPhone only lets a player speak once a tap has started it
  bless() { if (!this.pool.length) { for (let i = 0; i < 8; i++) this.pool.push(this.mk()); for (const m of ['sea', 'port', 'fight']) this.band[m] = this.mk(1); } for (const e of [...this.pool, ...Object.values(this.band)]) if (!e.ok && e.paused) this.go(e); },
  start() { this.on = true; this.bless(); if (!this.ready) this.ready = this.record().catch(x => { this.err = String(x && x.message || x); }); },
  async cut(sec, fn, rate = 22050) {
    const A = window.OfflineAudioContext || window.webkitOfflineAudioContext, c = new A(1, Math.ceil(sec * rate), rate), o = c.createGain(); o.connect(c.destination); const nb = c.createBuffer(1, rate * 2, rate), d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const rig = Object.create(Snd); Object.assign(rig, { ac: c, nb, fg: o, mg: o, raw: true, fx: true, at: 0 }); fn(rig, o); return (await c.startRendering()).getChannelData(0);
  },
  raw: {}, blob(b) { const u = URL.createObjectURL(new Blob([b], { type: 'audio/wav' })); this.raw[u] = b; return u; },
  async record() {
    const R = 22050, list = ['tap', 'buy', 'coin', 'no', 'good', 'gun', 'splash', 'hit', 'lamp', 'surge', 'sink', 'eel', 'light', ...BELLS.map(b => 'bell' + b.f)], len = k => k === 'light' ? 3.6 : k.startsWith('bell') ? 2.3 : k === 'sink' ? 1.5 : 1, tot = list.reduce((a, k) => a + len(k), 0);
    const all = await this.cut(tot, rig => { let t = 0; for (const k of list) { rig.at = t; if (k.startsWith('bell')) rig.bell(+k.slice(4)); else rig.play(k); t += len(k); } }); let t = 0; for (const k of list) { this.url[k] = this.blob(wavOf(all.subarray(Math.round(t * R), Math.round((t + len(k)) * R)), R)); t += len(k); }
    if (!Snd.seq) Snd.tune(); for (const mood of ['sea', 'port', 'fight']) { const bars = mood === 'sea' ? 48 : Snd.seq.length, e = mood === 'fight' ? .155 : mood === 'port' ? .185 : .225, L = bars * e * 6, d = await this.cut(L + 1, (rig, o) => { o.gain.value = 1.3; for (let b = 0; b < bars; b++) rig.playBar(b, b * e * 6, mood); }), n = Math.round(L * R), m = d.slice(0, n); for (let i = n; i < d.length; i++) m[i - n] += d[i]; this.url[mood] = this.blob(wavOf(m, R)); const el = this.band[mood], ok = el.ok; el.src = this.url[mood]; el.ok = ok; this.mood = ''; }
  },
  play(k, v) { const u = this.url[k], now = performance.now(); if (!this.on || !u || !Snd.fx || v < .3 || now - (this.last[k] || 0) < 90) return; this.last[k] = now; const idle = this.pool.filter(e => e.paused || e.ended), e = idle.find(e => e.k === k) || idle[0] || this.pool[0]; if (e.k !== k) { e.k = k; e.src = u; } else try { e.currentTime = 0; } catch { } try { e.volume = v; } catch { } this.go(e); },
  tick() { if (!this.on) return; const w = document.hidden || !Snd.music ? '' : Snd.mood, now = performance.now(); if (Snd.mood === 'fight') this.hot = now; const m = w && now - (this.hot || -1e9) < 5000 && w === 'sea' ? 'fight' : w; if (m === this.mood || m && !this.url[m]) return; this.mood = m; for (const k in this.band) if (k !== m) this.band[k].pause(); if (m) this.go(this.band[m]); },
  wake() { this.bless(); const b = this.band[this.mood]; if (b && b.paused) this.go(b); },
  stop() { this.on = false; this.mood = ''; for (const e of [...this.pool, ...Object.values(this.band)]) e.pause(); }
};
const Snd = {
  way: 'live',
  ac: null, music: true, fx: true, mood: 'sea', next: 0, bar: 0,
  // iPhones mute web sound with the ring/silent switch unless the page asks to be treated as media.
  // Newer systems take the request directly; older ones need a silent media element playing.
  unmute() {
    const on = this.music || this.fx; try { if (navigator.audioSession) navigator.audioSession.type = on ? 'playback' : 'ambient'; } catch { }
    if (!iOS() || this.way === 'tape') { this.el && this.el.pause(); return; }
    if (!on) { this.el && this.el.pause(); return; }
    if (!this.el) this.el = Tape.mk(1);
    if (this.el.paused) { const q = this.el.play(); q && q.catch(() => { }); }
  },
  // Called at the end of every tap: the only moment an iPhone reliably lets sound start or restart.
  wake() {
    if (document.hidden) return; if (this.way === 'tape') { this.unmute(); return Tape.wake(); } this.unmute(); const c = this.ac; if (!c) return; const now = performance.now();
    if (c.state === 'closed') { this.ac = null; return this.start(); }
    if (c.state !== 'running') { const q = c.resume(); q && q.catch(() => { }); if (!this.badAt) this.badAt = now; else if (now - this.badAt > 2500) { this.badAt = 0; this.ac = null; try { c.close().catch(() => { }); } catch { } this.start(); } return; }
    this.badAt = 0; if (this.seenAt && now - this.seenAt > 1500 && c.currentTime === this.seenT) { const q = c.suspend(); q && q.then(() => c.resume()).catch(() => { }); } // says running, but stuck
    if (!this.seenAt || now - this.seenAt > 1500) { this.seenAt = now; this.seenT = c.currentTime; }
  },
  swap() { if (this.way === 'live') { if (this.ac) { this.ac.close().catch(() => { }); this.ac = null; } this.way = 'tape'; } else { Tape.stop(); this.way = 'live'; } try { localStorage.setItem('gullmarrow-way', this.way); } catch { } this.start(); },
  started() { return this.way === 'tape' ? Tape.on : !!this.ac; },
  start() {
    if (!this.timer) this.timer = setInterval(() => this.way === 'tape' ? Tape.tick() : this.tick(), 90); if (this.way === 'tape') { this.unmute(); Tape.start(); return; }
    this.unmute(); if (this.ac) { this.wake(); return; }
    const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
    try { this.ac = new A(); } catch { return; }
    this.seenAt = this.badAt = 0; { const q = this.ac.resume(); q && q.catch(() => { }); }
    const c = this.ac, o = c.createDynamicsCompressor(); o.connect(c.destination);
    this.mg = c.createGain(); this.mg.gain.value = this.music ? .9 : 0; this.mg.connect(o);
    this.fg = c.createGain(); this.fg.gain.value = this.fx ? .8 : 0; this.fg.connect(o);
    const b = this.nb = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const n = c.createBufferSource(); n.buffer = b; n.loop = true; const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 420; const g = c.createGain(); g.gain.value = .045; const l = c.createOscillator(), lg = c.createGain(); l.frequency.value = .13; lg.gain.value = .025; l.connect(lg); lg.connect(g.gain); n.connect(f); f.connect(g); g.connect(this.fg); n.start(); l.start();
    this.next = c.currentTime + .1; this.tune(); 
  },
  status() { if (this.way === 'tape') return `Way: recorded. Clips: ${Object.keys(Tape.url).length} of 20. Players ready: ${Tape.pool.filter(e => e.ok).length} of 8. Last trouble: ${Tape.err || 'none'}.`; const c = this.ac; return !c ? 'This app offers no web sound' : `Way: live. Engine: ${c.state}. Clock: ${c.currentTime.toFixed(1)}. Media mode: ${navigator.audioSession ? navigator.audioSession.type : 'not offered'}. Helper: ${!this.el ? 'not needed' : this.el.error ? 'refused' : this.el.paused ? 'stopped' : 'playing'}.`; },
  set(k, v) { this[k] = v; this.unmute(); if (this.ac) (k === 'music' ? this.mg : this.fg).gain.value = v ? (k === 'music' ? .9 : .8) : 0; },
  // D dorian, 6/8. Two four-bar phrases grown from a seed, answered and varied.
  tune() {
    const r = rng(1311), sc = [0, 2, 3, 5, 7, 9, 10], n = d => 293.66 * Math.pow(2, (sc[((d % 7) + 7) % 7] + 12 * Math.floor(d / 7)) / 12); this.n = n;
    const cells = [[0, 3], [0, 2, 3], [0, 1, 2, 3, 5], [0, 3, 5], [0, 2, 3, 4]];
    const phrase = (roots, end) => { let d = 4; return roots.map((q, b) => { const c = b === 3 ? [0, 3] : cells[r() * 5 | 0]; return c.map((s, i) => { const chord = [q, q + 2, q + 4, q + 7]; if (s % 3 === 0) d = chord.reduce((a, x) => Math.abs(x - d) + r() * 1.5 < Math.abs(a - d) ? x : a, chord[r() * 4 | 0]); else d += r() < .5 ? 1 : -1; if (b === 3 && i === 1) d = end; return [s, d, (c[i + 1] ?? 6) - s]; }); }); };
    const R1 = [0, 6 - 7, 0, 4], R2 = [2, 6, 3, 0], a = phrase(R1, 4), a2 = a.slice(0, 3).concat([[[0, 1, 3], [3, 0, 3]]]), b = phrase(R2, 4), b2 = phrase([5, 2, 4, 0], 0);
    this.seq = [...a, ...a2, ...b, ...a2, ...b, ...b2]; this.roots = [...R1, 0, -1, 4, 0, ...R2, 0, -1, 4, 0, ...R2, 5, 2, 4, 0];
  },
  tone(f, t, d, v, type, out, lp = 2400) { const c = this.ac, o = c.createOscillator(), g = c.createGain(), l = c.createBiquadFilter(); o.type = type; o.frequency.value = f; l.type = 'lowpass'; l.frequency.value = lp; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .015); g.gain.exponentialRampToValueAtTime(.0008, t + d); o.connect(l); l.connect(g); g.connect(out); o.start(t); o.stop(t + d + .05); return o; },
  noise(t, d, v, f, out, type = 'lowpass') { const c = this.ac, s = c.createBufferSource(), g = c.createGain(), l = c.createBiquadFilter(); s.buffer = this.nb; l.type = type; l.frequency.setValueAtTime(f, t); l.frequency.exponentialRampToValueAtTime(Math.max(60, f * .2), t + d); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0008, t + d); s.connect(l); l.connect(g); g.connect(out); s.start(t, Math.random()); s.stop(t + d + .05); },
  tick() {
    const c = this.ac; if (!c || c.state !== 'running') return; if (this.next < c.currentTime - 1) this.next = c.currentTime + .05;
    while (this.next < c.currentTime + .35) { this.next += this.playBar(this.bar, this.next, this.mood); this.bar++; }
  },
  playBar(bar, t, mood) {
    const fight = mood === 'fight', port = mood === 'port', e = fight ? .155 : port ? .185 : .225, i = bar % this.seq.length, q = this.roots[i], m = this.mg, rest = !fight && !port && (bar % 48) >= 32;
    if (!rest) for (const [s, d, l] of this.seq[i]) { const f = this.n(d), len = l * e * 1.25 + .12; this.tone(f, t + s * e, len, .1, 'sawtooth', m, 1300); this.tone(f * 1.006, t + s * e, len, .07, 'sawtooth', m, 1100); }
    for (const [s, d] of [[0, q - 14], [2, q - 5], [3, q - 10], [5, q - 7]]) this.tone(this.n(d), t + s * e, .5, s ? .09 : .2, 'triangle', m);
    if (fight) for (const s of [0, 2, 3, 5]) this.noise(t + s * e, s % 3 ? .06 : .2, s % 3 ? .1 : .4, s % 3 ? 2500 : 170, m);
    if (port) for (const s of [2, 5]) this.noise(t + s * e, .05, .07, 5000, m, 'highpass');
    return e * 6;
  },
  play(k, v = 1) {
    if (this.way === 'tape' && !this.raw) return Tape.play(k, v); const c = this.ac; if (!this.raw && (!c || !this.fx || c.state !== 'running')) return; const t = this.raw ? this.at : c.currentTime, o = this.fg, T = (f, a, d, g, ty = 'triangle') => this.tone(f, t + a, d, g * v, ty, o, 5000);
    if (k === 'gun') { this.noise(t, .5, .8 * v, 900, o); const s = T(110, 0, .3, .6, 'sine'); s.frequency.exponentialRampToValueAtTime(35, t + .3); }
    if (k === 'splash') this.noise(t, .4, .22 * v, 1800, o, 'bandpass');
    if (k === 'hit') { this.noise(t, .3, .7 * v, 1500, o); T(80, 0, .2, .6, 'square'); }
    if (k === 'coin') { T(1175, 0, .12, .16); T(1568, .07, .25, .16); }
    if (k === 'buy') T(660, 0, .09, .18);
    if (k === 'no') T(150, 0, .16, .25, 'square');
    if (k === 'tap') T(520, 0, .05, .1);
    if (k === 'lamp') { T(440, 0, .18, .14, 'sine'); T(880, .06, .25, .08, 'sine'); }
    if (k === 'surge') this.noise(t, .8, .4, 2600, o, 'bandpass');
    if (k === 'sink') { this.noise(t, 1.3, .8, 700, o); T(62, 0, .9, .5, 'sine'); }
    if (k === 'eel') { const s = T(260, 0, .3, .2, 'sawtooth'); s.frequency.exponentialRampToValueAtTime(700, t + .25); }
    if (k === 'light') [293.7, 440, 587.3, 740, 880, 1174.7].forEach((f, i) => { T(f, i * .16, 2.6, .16); T(f * 2.01, i * .16, 1.4, .05, 'sine'); });
    if (k === 'good') [587, 740, 880].forEach((f, i) => T(f, i * .09, .35, .14));
  },
  bell(f) { if (this.way === 'tape' && !this.raw) return Tape.play('bell' + f, 1); const c = this.ac; if (!c || !this.fx) return; const t = this.raw ? this.at : c.currentTime;[[1, .3, 2.2], [2.01, .14, 1.5], [2.76, .1, 1], [5.4, .05, .5]].forEach(([m, g, d]) => this.tone(f * m, t, d, g, 'sine', this.fg, 8000)); }
};

{ let w = null; try { w = localStorage.getItem('gullmarrow-way'); } catch { } Snd.way = w === 'live' || w === 'tape' ? w : window.ONE_FILE && iOS() ? 'tape' : 'live'; }
