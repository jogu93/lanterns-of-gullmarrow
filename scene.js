// Drawing: shaders, low-poly models, islands, water, pools.
const T3 = THREE;
const C = { plum: 0x35183f, sky: 0x4a2158 };
const canvas = document.getElementById('sea');
const renderer = new T3.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setClearColor(C.sky);
const scene = new T3.Scene();
const camera = new T3.PerspectiveCamera(40, 1, 2, 900);

const NL = 16;
const U = {
  uT: { value: 0 }, uL: { value: Array.from({ length: NL }, () => new T3.Vector3(0, 0, 0)) },
  uF: { value: new T3.Vector2() }, uFade: { value: new T3.Vector2(150, 226) }, uSdf: { value: null }
};
const COMMON = `
uniform float uT; uniform vec3 uL[${NL}]; uniform vec2 uF; uniform vec2 uFade;
float h2(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float murkN(vec2 w){return vn(w*.045+vec2(uT*.12,uT*.05))*.65+vn(w*.12-vec2(uT*.1,-uT*.13))*.35;}
float lightAt(vec2 w,float n){float m=0.;for(int i=0;i<${NL};i++){float r=uL[i].z;if(r>1.){float d=distance(w,uL[i].xy)+(n-.5)*min(30.,r*.42);m=max(m,1.-smoothstep(r*.8,r,d));}}return m;}
const vec3 SKY=vec3(.29,.129,.345);
vec4 wat(vec2 w){vec4 a=vec4(smoothstep(570.,680.,-w.y),smoothstep(570.,680.,w.y),smoothstep(570.,680.,-w.x),smoothstep(570.,680.,w.x));a.zw*=1.-max(a.x,a.y);return a;}
vec3 dayTint(vec3 c,vec4 a){c=mix(c,vec3(dot(c,vec3(.34)))*vec3(.86,1.02,1.16),a.x*.6);c=mix(c,c*vec3(.9,.86,.62)+vec3(.09,.02,.0),a.y);c=mix(c,c*vec3(.8,.76,1.12)+vec3(.03,.0,.05),a.z);return mix(c,c*vec3(1.05,.92,.8)+vec3(.24,.07,-.02),a.w);}
vec3 murkTint(vec3 m,vec4 a){m+=vec3(-.02,.03,.03)*a.x;m+=vec3(-.05,.045,-.09)*a.y;m*=mix(vec3(1.),vec3(.62,.75,1.25),a.z);return m+vec3(.11,.005,-.09)*a.w;}
vec3 distant(vec3 c,vec2 w){return mix(c,SKY,smoothstep(uFade.x,uFade.y,distance(w,uF)));}
`;

// solid, flat-shaded, vertex-coloured material; falls to plum silhouettes in the Murk
const solid = new T3.ShaderMaterial({
  uniforms: U, side: T3.DoubleSide,
  vertexShader: `attribute vec3 tint; varying vec3 vC,vW;
  void main(){ vec4 p=vec4(position,1.); vC=tint;
  #ifdef USE_INSTANCING
  p=instanceMatrix*p;
  #endif
  #ifdef USE_INSTANCING_COLOR
  vC*=instanceColor;
  #endif
  vec4 w=modelMatrix*p; vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
  fragmentShader: COMMON + `varying vec3 vC,vW;
  void main(){ vec3 n=normalize(cross(dFdx(vW),dFdy(vW))); if(dot(n,cameraPosition-vW)<0.)n=-n;
  float d=dot(n,normalize(vec3(-.55,.72,.42))); float s=.62+.38*smoothstep(-.25,.75,d); 
  vec3 c=vC*mix(vec3(.72,.62,.95),vec3(1.06,1.02,.96),smoothstep(.62,.98,s))*(.55+.5*s);
  float l=lightAt(vW.xz,murkN(vW.xz)); vec3 m=murkTint(vec3(.23,.10,.29)*(.55+.75*s)+vC*.05,wat(vW.xz));
  gl_FragColor=vec4(distant(mix(m,c,l),vW.xz),1.); }`
});

const seaMat = new T3.ShaderMaterial({
  uniforms: U,
  vertexShader: `varying vec3 vW; uniform float uT;
  float wv(vec2 p){return .55*sin(p.x*.075+uT*1.1)+.45*sin(p.y*.095-uT*1.35)+.3*sin((p.x+p.y)*.14+uT*1.9);}
  void main(){ vec4 w=modelMatrix*vec4(position,1.); w.y+=wv(w.xz); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
  fragmentShader: COMMON + `varying vec3 vW; uniform sampler2D uSdf;
  void main(){ vec2 w=vW.xz; float n=murkN(w); float l=lightAt(w,n);
  float d=(texture2D(uSdf,w/${(SEA * 2 + 80).toFixed(1)}+.5).r*255.-128.)*40./127.;
  float a=vn(w*vec2(.17,.3)+vec2(uT*.35,-uT*.2)), b=vn(w*vec2(.17,.3)+vec2(-uT*.25,uT*.3)+40.);
  vec3 deep=vec3(.055,.50,.50), mid=vec3(.09,.62,.585), pale=vec3(.47,.86,.74);
  vec3 c=mix(deep,mid,smoothstep(-.6,.8,vW.y+(a-.5)*.9));
  float sh=d+(a-.5)*5.; c=mix(c,vec3(.20,.74,.66),step(sh,15.)); c=mix(c,pale,step(sh,7.));
  float cr=abs(a-b); c=mix(c,vec3(.78,.96,.88),(1.-smoothstep(.012,.03,cr))*smoothstep(.52,.7,vn(w*.045+9.))*.6);
  float f=d-2.2-1.1*sin(uT*1.2+w.x*.09+w.y*.07); c=mix(c,vec3(1.,.97,.9),max(step(f,0.),(1.-step(.55,abs(f-2.4+(b-.5)*2.)))*.8));
  vec3 m=mix(vec3(.16,.065,.205),vec3(.275,.12,.335),smoothstep(.3,.75,n)); m=mix(m,vec3(.40,.19,.45),(1.-smoothstep(.0,.035,abs(n-.56)))*.55);
  vec4 wa=wat(w); c=dayTint(c,wa); m=murkTint(m,wa); float e=l*(1.-l)*4.; vec3 o=mix(m,c,smoothstep(.35,.65,l)); o=mix(o,vec3(.98,.55,.50),e*e*.6);
  gl_FragColor=vec4(distant(o,w),1.); }`
});
const waveH = (x, z, t) => .55 * Math.sin(x * .075 + t * 1.1) + .45 * Math.sin(z * .095 - t * 1.35) + .3 * Math.sin((x + z) * .14 + t * 1.9);
{
  const N = 1024, d = new Uint8Array(N * N * 4), W = SEA * 2 + 80;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const v = clamp(sdf(((i + .5) / N - .5) * W, ((j + .5) / N - .5) * W) * 127 / 40 + 128, 0, 255), k = (j * N + i) * 4; d[k] = d[k + 1] = d[k + 2] = v; d[k + 3] = 255;
  }
  const t = new T3.DataTexture(d, N, N, T3.RGBAFormat); t.magFilter = t.minFilter = T3.LinearFilter; t.needsUpdate = true; U.uSdf.value = t;
}
const sea = new T3.Mesh(new T3.PlaneGeometry(500, 500, 90, 90).rotateX(-Math.PI / 2), seaMat); sea.frustumCulled = false; scene.add(sea);

// ---- model kit: merges coloured primitives into one mesh ----
class Kit {
  constructor() { this.p = []; this.c = []; }
  add(geo, col, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1) {
    const g = geo.index ? geo.toNonIndexed() : geo, k = Array.isArray(s) ? s : [s, s, s];
    const m = new T3.Matrix4().compose(new T3.Vector3(x, y, z), new T3.Quaternion().setFromEuler(new T3.Euler(rx, ry, rz)), new T3.Vector3(...k));
    const a = g.attributes.position, v = new T3.Vector3(), q = new T3.Color();
    for (let i = 0; i < a.count; i++) { v.fromBufferAttribute(a, i).applyMatrix4(m); this.p.push(v.x, v.y, v.z); q.set(typeof col === 'function' ? col(a.getX(i), a.getY(i), a.getZ(i), i) : col); this.c.push(q.r, q.g, q.b); }
    return this;
  }
  tri(col, ...v) { const q = new T3.Color(col); for (const p of v) { this.p.push(...p); this.c.push(q.r, q.g, q.b); } return this; }
  quad(col, a, b, c, d) { return this.tri(col, a, b, c, a, c, d); }
  geo() { const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(this.p, 3)); g.setAttribute('tint', new T3.Float32BufferAttribute(this.c, 3)); return g; }
  mesh() { return new T3.Mesh(this.geo(), solid); }
}
const box = (a, b, c) => new T3.BoxGeometry(a, b, c), cyl = (a, b, h, n = 8) => new T3.CylinderGeometry(a, b, h, n), ico = (r, d = 0) => new T3.IcosahedronGeometry(r, d), cone = (r, h, n = 8) => new T3.ConeGeometry(r, h, n);
const roofG = (w, h, d) => { const k = new Kit(), a = w / 2, b = d / 2; k.quad(0, [-a, 0, b], [a, 0, b], [a, h, 0], [-a, h, 0]).quad(0, [a, 0, -b], [-a, 0, -b], [-a, h, 0], [a, h, 0]).tri(0, [a, 0, b], [a, 0, -b], [a, h, 0]).tri(0, [-a, 0, -b], [-a, 0, b], [-a, h, 0]); return k.geo(); };

const glowTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.18, 'rgba(255,255,255,.75)'); r.addColorStop(.5, 'rgba(255,255,255,.2)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return new T3.CanvasTexture(c); })();
function glow(col, s) { const m = new T3.Sprite(new T3.SpriteMaterial({ map: glowTex, color: col, depthWrite: false, transparent: true, opacity: .8 })); m.scale.set(s, s, 1); return m; }
const lampMat = new T3.MeshBasicMaterial({ color: 0xffe9a3 });

// ---- ships: bow points to +z ----
const LOOK = {
  player: { L: 11, W: 2.5, H: 2.1, hull: 0xb8433a, band: 0xffe28a, low: 0x6b2338, deck: 0xe0a870, sail: 0xfff1d6, sail2: 0xff5d4d, masts: 2, cabin: 0x17a398 },
  cutter: { L: 10, W: 2.2, H: 1.9, hull: 0xd9dbe6, band: 0x2b1236, low: 0x8a8ea6, deck: 0xb9a6a0, sail: 0x3b3550, sail2: 0xd9dbe6, masts: 1, cabin: 0x3b3550 },
  barge: { L: 15, W: 4, H: 2.9, hull: 0xc3c6d6, band: 0x2b1236, low: 0x74788f, deck: 0xb9a6a0, sail: 0x3b3550, sail2: 0xd9dbe6, masts: 2, cabin: 0x3b3550 },
  raider: { L: 10, W: 2, H: 1.7, hull: 0x3f6b4f, band: 0xffb84d, low: 0x274438, deck: 0xc98d5b, sail: 0xe8903a, sail2: 0x9c3d2a, masts: 2, cabin: 0x274438, lateen: 1 },
  hauler: { L: 12, W: 3.8, H: 2.6, hull: 0xf0b04a, band: 0xfff1d6, low: 0xa8662c, deck: 0xe0a870, sail: 0x8fd8c8, sail2: 0xfff1d6, masts: 1, cabin: 0xc76b3a, crates: 1 },
  sloop: { L: 10.5, W: 2.4, H: 2, hull: 0xb8433a, band: 0xfff1d6, low: 0x6b2338, deck: 0xe0a870, sail: 0xffd9c2, sail2: 0x17a398, masts: 1, cabin: 0xe0a870 },
  oiler: { L: 13, W: 3.6, H: 2.7, hull: 0x7a4a3a, band: 0xffb84d, low: 0x3d2530, deck: 0xb97a50, sail: 0xffb84d, sail2: 0x7a4a3a, masts: 1, cabin: 0xe8503f, drums: 1 },
  skiff: { L: 9, W: 1.7, H: 1.3, hull: 0x2f2348, band: 0xb98cff, low: 0x1d1530, deck: 0x5b4a7a, sail: 0x4d3a78, sail2: 0x2f2348, masts: 1, cabin: 0x2f2348, lateen: 1 },
  snuffer: { L: 30, W: 7, H: 5, hull: 0x55506b, band: 0xff5d4d, low: 0x2f2a42, deck: 0x8b7f92, sail: 0x1d1530, sail2: 0xff5d4d, masts: 3, cabin: 0x2f2a42, bell: 1 }
};
function shipModel(kind, extra = 0, mine = false) {
  const o = mine ? { ...LOOK[kind], sail: 0xfff1d6, sail2: 0xff5d4d, band: 0xffe28a } : LOOK[kind], k = new Kit(), { L, W, H } = o, N = 9, st = [];
  for (let i = 0; i <= N; i++) { const t = i / N, w = W * Math.pow(Math.sin(Math.PI * (.2 + .8 * t) * .985 + .02), .62) * (t > .97 ? .12 : 1), sheer = H * (1 + .55 * Math.pow(Math.abs(t - .42) / .58, 2.2)); st.push({ z: (t - .5) * L, w: Math.max(.08, w), y: sheer }); }
  for (let i = 0; i < N; i++) {
    const a = st[i], b = st[i + 1];
    for (const s of [-1, 1]) {
      const lv = [[1, 1], [1.02, .74], [.97, .55], [.55, -.35]], col = [o.hull, o.band, o.low];
      for (let j = 0; j < 3; j++) k.quad(col[j], [s * a.w * lv[j][0], a.y * lv[j][1], a.z], [s * b.w * lv[j][0], b.y * lv[j][1], b.z], [s * b.w * lv[j + 1][0], b.y * lv[j + 1][1], b.z], [s * a.w * lv[j + 1][0], a.y * lv[j + 1][1], a.z]);
    }
    k.quad(o.deck, [-a.w * .96, a.y * .8, a.z], [a.w * .96, a.y * .8, a.z], [b.w * .96, b.y * .8, b.z], [-b.w * .96, b.y * .8, b.z]);
  }
  const s0 = st[0]; k.quad(o.low, [-s0.w, s0.y, s0.z], [s0.w, s0.y, s0.z], [s0.w * .55, -s0.y * .35, s0.z], [-s0.w * .55, -s0.y * .35, s0.z]);
  k.add(box(W * 1.45, H * .8, L * .2), o.cabin, 0, H * 1.35, -L * .37).add(box(W * 1.65, H * .16, L * .24), o.band, 0, H * 1.8, -L * .37);
  k.add(cyl(.1 * H, .16 * H, L * .3, 5), o.low, 0, H * 1.5, L * .56, 1.25);
  const pos = [[.06], [-.12, .22], [-.2, .06, .3]][o.masts - 1];
  pos.forEach((q, i) => {
    const h = L * (i === 0 && o.masts > 1 ? .82 : .74), mz = q * L, by = H * .8; k.add(cyl(.09 * H, .14 * H, h, 6), o.low, 0, by + h / 2, mz);
    if (o.lateen) { const y = by + h * .16; for (let j = 0; j < 4; j++) { const a = j / 4, b = (j + 1) / 4, f = t => [Math.sin(t * 3.1) * .8, y + h * .85 * (1 - t), mz - 1 + t * L * .32], g = t => [Math.sin(t * 3.1) * .5, y, mz - 1 + t * L * .32]; k.quad(j % 2 ? o.sail2 : o.sail, f(a), f(b), g(b), g(a)); } return; }
    const n = 6, sw = W * 1.75, sh = h * .66, y0 = by + h * .2;
    for (const sg of [-1, 1]) for (let j = 0; j < n / 2; j++) for (let v = 0; v < 3; v++) {
      const P = (u, w) => { const a = sg * u * sw * (1 - .2 * w), b = Math.sin(w * 2.9 + .15) * L * .12 * (1 - u * u * .55) + .2; return [a * .86 + b * .5, y0 + w * sh, mz - a * .5 + b * .86]; }, a = j / 3, b = (j + 1) / 3;
      k.quad(j % 2 ? o.sail2 : o.sail, P(a, v / 3), P(b, v / 3), P(b, (v + 1) / 3), P(a, (v + 1) / 3));
    }
    k.add(cyl(.08 * H, .08 * H, sw * 2.1, 5), o.low, 0, y0, mz + .3, 0, .52, Math.PI / 2).add(cyl(.07 * H, .07 * H, sw * 1.7, 5), o.low, 0, y0 + sh, mz + .3, 0, .52, Math.PI / 2);
    k.tri(o.sail2, [0, by + h, mz], [0, by + h * .9, mz], [0, by + h * .95, mz - L * .2]);
  });
  for (let i = 0; i < 1 + extra; i++) for (const s of [-1, 1]) k.add(cyl(.2 * H, .24 * H, H * .6, 6), 0x2b1236, s * W * .55, H * 1.05, L * (.12 - i * .1), .5, 0, -s * .5);
  if (o.crates) k.add(box(1.7, 1.5, 1.7), 0xc98d5b, 1, 3, -1.6, 0, .3).add(box(1.4, 1.2, 1.4), 0xb8433a, -1.1, 2.9, -1.2, 0, .1).add(ico(.9), 0xfff1d6, -.8, 3, 3.6);
  if (o.drums) for (let i = 0; i < 3; i++) k.add(cyl(.8, .8, 1.7, 8), 0xe8503f, i % 2 ? .9 : -.9, 3, -2.4 + i * 1.7);
  if (o.bell) k.add(cone(4.2, 7, 10), 0xd9a94f, 0, H * 1.9, L * .5).add(cyl(4.5, 4.5, .7, 10), 0xffe28a, 0, H * 1.25, L * .5).add(box(1, 1, 9), 0x2f2a42, 0, H * 2.6, L * .36, .3);
  const g = new T3.Group(), body = k.mesh(); g.add(body);
  const lamp = new T3.Mesh(ico(H * .28, 0), lampMat); lamp.position.set(0, H * 2.25, -L * .47); g.add(lamp);
  const gl = glow(kind === 'player' || mine ? 0xffd27a : kind === 'skiff' ? 0xb98cff : kind === 'hauler' ? 0xfff1d6 : kind === 'raider' ? 0xff9a3d : 0xff6b5a, L * .95); gl.position.copy(lamp.position); g.add(gl); g.userData = { body, gl, lamp };
  const sh = new T3.Mesh(shadowG, shadowM); sh.scale.set(W * 1.5, 1, L * .6); sh.position.set(W * .55, .25, -.6); g.add(sh);
  return g;
}
const shadowG = new T3.CircleGeometry(1, 18).rotateX(-Math.PI / 2), shadowM = new T3.MeshBasicMaterial({ color: 0x12233a, transparent: true, opacity: .32, depthWrite: false });

// ---- islands, towns, lighthouses ----
const towers = [];
function tree(k, x, y, z, r, s) {
  const lean = (r() - .5) * .5, h = (2.6 + r() * 2.4) * s; k.add(cyl(.18 * s, .32 * s, h, 5), 0x7a3b2e, x, y + h / 2, z, 0, 0, lean);
  const c = r() < .28 ? [0xff8d72, 0xffb39c] : [0x3f8f5c, 0x79b866], tx = x - Math.sin(lean) * h * .5; k.add(ico(1.9 * s), c[0], tx, y + h, z, 0, r() * 6, 0, [1.15, .5, 1.15]).add(ico(1.3 * s), c[1], tx + .2, y + h + .75 * s, z, 0, r() * 6, 0, [1.1, .5, 1.1]);
}
function house(k, x, y, z, ry, s, roof, r) {
  const w = 3.4 * s, h = (2.6 + r() * 1.8) * s, d = 2.8 * s, wall = [0xfff1d6, 0xffd9c2, 0xf2e2f0, 0xffe9b8][r() * 4 | 0];
  k.add(box(w, h + 3, d), wall, x, y + h / 2 - 1.5, z, 0, ry).add(roofG(w * 1.2, 1.9 * s, d * 1.3), roof, x, y + h, z, 0, ry).add(box(.5 * s, 1.5 * s, .5 * s), 0x7a3b2e, x + Math.cos(ry) * w * .28, y + h + 1.4 * s, z - Math.sin(ry) * w * .28);
  for (const q of [-.25, .25]) k.add(box(.6 * s, .8 * s, d * 1.03), 0x4d2459, x + Math.cos(ry) * w * q, y + h * .6, z - Math.sin(ry) * w * q, 0, ry);
}
// the Weeping Stair's two flights: from ring, to ring, heights, compass angle
ISLES.find(s => s.kind === 'light' && s.i === 1).gaps = [[.8, .66, 2.2, 6.2, 5.4], [.52, .39, 6.4, 11.3, 2.3]];
const PALS = { glass: [0xf0a868, 0xffd08a, 0xc9603f, 0xd98a4a, 0xb8603c, 0xffb87a], hush: [0xc9a8c8, 0xe6cfe6, 0x7d5a96, 0x5f7f9c, 0x4f6a8c, 0x86a3b8], tangle: [0xb99a62, 0xd9bf82, 0x7d5c3c, 0x4f7a45, 0x3f6a3f, 0x79a352], reach: [0xc9c4cc, 0xe6e2e6, 0x8f8a9c, 0xa3a8a0, 0x8f978f, 0xc3c9bf] };
ISLES.forEach((s, id) => { s.id = id; });
function buildIsle(s) {
  const id = s.id;
  const r = rng(900 + id), k = new Kit(), M = 40, stair = s.kind === 'light' && s.i === 1, big = s.kind === 'port' || s.kind === 'isle' || s.kind === 'hold', H = s.kind === 'port' || s.kind === 'hold' ? 7 : s.kind === 'light' ? 5.5 : s.kind === 'isle' ? 8 + r() * 7 : 4 + r() * 5;
  s.blk = [];
  const prof = stair ? [[1.05, -2], [.96, 1.2], [.76, 2.4], [.7, 6], [.48, 6.6], [.42, 11], [0, 11.6]] : s.kind === 'port' || s.kind === 'hold' ? [[1.05, -2], [.97, .7], [.84, 1.5], [.7, 2.3], [.5, 3.4], [.27, 6], [0, 7.4]] : big ? [[1.05, -2], [.95, .9], [.82, 1.8], [.72, H * .62], [.5, H * .8], [.25, H], [0, H * 1.1]] : [[1.06, -2], [.96, 1.2], [.84, H * .6], [.62, H * .85], [.4, H], [.2, H * 1.04], [0, H * 1.05]];
  const jit = prof.map(() => Array.from({ length: M }, () => (r() - .5)));
  const P = (i, j) => { j = (j + M) % M; const th = j / M * 6.2832, q = shoreR(s, th) * prof[i][0] * (1 + (i > 1 && i < 6 ? jit[i][j] * .08 : 0)); return [dirX(th) * q, prof[i][1] + (i > 1 && i < 6 ? jit[i][j] * prof[i][1] * .22 : 0), dirZ(th) * q]; };
  const pal = big ? [0xf3c98f, 0xffdfae, 0xd98a6a, 0x8cc070, 0x74b068, 0x9ccb78] : [0x8f4a5a, 0xb5656b, 0xcd7d76, 0xdd9583, 0xe3a48c, 0xeab79a];
  if (s.kind === 'port' || s.kind === 'hold') pal[2] = 0xe9bd87;
  const wt = waterAt(s.x, s.z); if (PALS[wt]) PALS[wt].forEach((c, i) => { pal[i] = c; });
  if (stair) [0xf3c98f, 0xe3a48c, 0x9a5563, 0xeab79a, 0x9a5563, 0xf3c9a8].forEach((c, i) => { pal[i] = c; });
  for (let i = 0; i < 6; i++) for (let j = 0; j < M; j++) k.quad(pal[i], P(i, j), P(i, j + 1), P(i + 1, j + 1), P(i + 1, j));
  // height of the ground at a point relative to the island's middle, matching the mesh
  s.hgt = (x, z) => { let th = Math.atan2(x, z); if (th < 0) th += 6.2832; const f = th / 6.2832 * M, j = Math.floor(f), t = f - j, d = Math.hypot(x, z); let pr = null; for (let i = 6; i >= 0; i--) { const a = P(i, j), b = P(i, j + 1), rr = lerp(Math.hypot(a[0], a[2]), Math.hypot(b[0], b[2]), t), y = lerp(a[1], b[1], t); if (rr >= d) return pr ? lerp(pr[1], y, (d - pr[0]) / ((rr - pr[0]) || 1)) : y; pr = [rr, y]; } return -1; };
  const top = (q, th) => { let i = 0; while (i < 5 && prof[i + 1][0] > q) i++; return lerp(prof[i + 1][1], prof[i][1], (q - prof[i + 1][0]) / (prof[i][0] - prof[i + 1][0])); };
  const g = new T3.Group(); g.position.set(s.x, 0, s.z); s.g = g;
  if (s.kind === 'port' || s.kind === 'hold') {
    const p = s.kind === 'port' ? PORTS[s.i] : HOLDS[s.i], R = th => shoreR(s, th), j0 = R(p.dock) * .82, j1 = R(p.dock) + 9, n = 7;
    k.add(box(3, .5, j1 - j0), 0xb97a50, dirX(p.dock) * (j0 + j1) / 2, 2, dirZ(p.dock) * (j0 + j1) / 2, 0, p.dock);
    for (let i = 0; i <= n; i++) for (const q of [-1.5, 1.5]) { const d = lerp(j0, j1, i / n); k.add(cyl(.25, .25, 5, 5), 0x7a3b2e, dirX(p.dock) * d + dirZ(p.dock) * q, .6, dirZ(p.dock) * d - dirX(p.dock) * q); }
    const pole = [dirX(p.dock) * j0 * .96 + dirZ(p.dock) * 3.4, dirZ(p.dock) * j0 * .96 - dirX(p.dock) * 3.4]; k.add(cyl(.16, .2, 11, 5), 0xfff1d6, pole[0], 6, pole[1]); s.pole = [pole[0], 10, pole[1]];
    if (s.kind === 'port') for (let i = 0; i < 15; i++) { const th = p.dock + (i % 2 ? 1 : -1) * (.16 + (i >> 1) * .19) , q = [.72, .55, .8][i % 3], d = R(th) * q; s.blk.push([dirX(th) * d, dirZ(th) * d, 2.6]); house(k, dirX(th) * d, top(q), dirZ(th) * d, th + (r() - .5) * .4, 1.05 + r() * .45, i % 4 === 3 ? 0x4d2459 : p.roof, r); }
    // each town has one landmark
    const L = s.kind === 'port' ? s.i : 99; if (L < 99) { s.blk.push([0, 0, 3.2]); k.add(cyl(2.2, 2.8, 9, 8), 0xfff1d6, 0, 10, 0); }
    if (L === 9) { for (let i = 0; i < p.plots; i++) { const th = p.dock + (i - (p.plots - 1) / 2) * .62, d = R(th) * .56; s.plots = (s.plots || []).concat([[dirX(th) * d, top(.56), dirZ(th) * d, th]]); k.add(cyl(3, 3.2, .9, 8), 0xe0b58a, dirX(th) * d, top(.56) + .1, dirZ(th) * d); } }
    else if (L % 4 === 0) { k.add(cone(3.4, 5, 8), p.roof, 0, 17, 0); }
    else if (L % 4 === 1) { k.add(ico(3, 1), p.roof, 0, 15, 0); k.add(cyl(.2, .2, 6, 5), 0x4d2459, 0, 19, 0); }
    else if (L % 4 === 2) { for (let i = 0; i < 4; i++) k.add(box(1.5, 8, .3), p.roof, Math.cos(i * 1.571 + .5) * 4.4, 14 + Math.sin(i * 1.571 + .5) * 4.4, 3, 0, 0, i * 1.571 + .5 - 1.571); }
    else { k.add(cyl(2.9, 2.2, 3, 8), p.roof, 0, 15.5, 0).add(cone(1.6, 7, 6), 0x4d2459, 0, 20, 0); }
    for (let i = 0; i < 14; i++) { const th = p.dock + 1.6 + r() * 3, q = .35 + r() * .4, d = R(th) * q; tree(k, dirX(th) * d, top(q) - .3, dirZ(th) * d, r, 1 + r() * .5); }
  } else if (s.kind === 'light') {
    const big5 = s.i === 4 ? 1.45 : 1, y = stair ? 11.4 : 5 * 1.02, h = 17 * big5;
    for (let i = 0; i < 5; i++) k.add(cyl((2.9 - i * .28) * big5, (3.2 - i * .28) * big5, h / 5, 10), i % 2 ? [0xff5d4d, 0x17a398, 0xffb84d, 0x9d7bd8, 0xff5d4d][s.i] : 0xfff1d6, 0, y + h * (i + .5) / 5, 0);
    k.add(cyl(3 * big5, 2.4 * big5, .7, 10), 0x4d2459, 0, y + h + .3, 0).add(cone(2.6 * big5, 2.6 * big5, 10), 0x4d2459, 0, y + h + 5.1 * big5, 0);
    for (let i = 0; i < 5; i++) k.add(cyl(.12, .12, 3.4 * big5, 4), 0x4d2459, Math.sin(i * 1.257) * 1.8 * big5, y + h + 2.1 * big5, Math.cos(i * 1.257) * 1.8 * big5);
    s.blk.push([0, 0, 3.4 * big5]); if (!stair) house(k, 6 * big5, y - .6, 2, .6, 1.1, 0x4d2459, r);
    if (stair) s.gaps.forEach(([q0, q1, y0, y1, th]) => { for (let i = 0; i < 7; i++) { const t = i / 6, d = shoreR(s, th) * lerp(q0, q1, t); k.add(box(6.4, 1.2, 2.2), 0xfff1d6, dirX(th) * d, lerp(y0, y1, t) + .1, dirZ(th) * d, 0, th); } });
    const ly = y + h + 2.1 * big5, on = new T3.Group(), bulb = new T3.Mesh(cyl(1.4 * big5, 1.4 * big5, 2.8 * big5, 8), lampMat), gl = glow(0xffe28a, 34 * big5); on.add(bulb, gl);
    const beam = new T3.Group(), bg = new T3.CylinderGeometry(9, .8, 95, 10, 1, true).translate(0, 47.5, 0).rotateX(Math.PI / 2), c = []; const a = bg.attributes.position; for (let i = 0; i < a.count; i++) { const f = 1 - a.getZ(i) / 95; c.push(1, .93, .68, f * .42); } bg.setAttribute('color', new T3.Float32BufferAttribute(c, 4));
    const bm = new T3.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: T3.DoubleSide }); beam.add(new T3.Mesh(bg, bm)); const b2 = new T3.Mesh(bg, bm); b2.rotation.y = Math.PI; beam.add(b2); on.add(beam);
    on.position.y = ly; on.visible = false; g.add(on); towers[s.i] = { on, beam, x: s.x, z: s.z, y: ly };
  } else {
    if (big) for (let i = 0; i < s.R * .7; i++) { const th = r() * 6.28, q = r() * .6, d = shoreR(s, th) * q; tree(k, dirX(th) * d, top(q) - .5, dirZ(th) * d, r, 1 + r() * .6); }
    for (let i = 0; i < 4; i++) { const th = r() * 6.28, d = shoreR(s, th) * 1.02; k.add(ico(1.2 + r() * 1.6), 0xb5656b, dirX(th) * d, .3, dirZ(th) * d, r(), r() * 6, r()); }
  }
  if (s.post) { const y = H; k.add(cyl(1.5, 2.6, 13, 6), 0xd9dbe6, 0, y + 6, 0).add(cyl(2.6, 2, 1.6, 6), 0x3b3550, 0, y + 13, 0).add(cone(2.4, 2, 6), 0x8a8ea6, 0, y + 16.4, 0); s.eye = y + 14.4; const gl = glow(0xeaf6ff, 14); gl.position.y = s.eye; g.add(gl); }
  if (s.page !== undefined) { k.add(cyl(.2, .3, 7, 5), 0x7a3b2e, 0, H * 1.1 + 3, 0).add(box(3.4, 1.8, .1), 0xb8433a, 1.7, H * 1.1 + 5.4, 0); }
  if (s.kind === 'light') s.y = stair ? 11.4 : 5.1;
  s.mesh = k.mesh(); g.add(s.mesh); g.traverse(o => { o.updateMatrixWorld(); }); scene.add(g);
  if (s.kind === 'hold') drawHold(s.i); if (s.kind === 'port' || s.kind === 'hold') drawFlags();
}
// islands are modelled the first time they come near, and hidden again when far away
function showIsles(cx, cz) { const far = U.uFade.value.y * 1.12 + 45; let made = 0; for (const s of ISLES) { const d = Math.hypot(s.x - cx, s.z - cz) - s.R; if (d < far + 90 && !s.g && (made < 1 || d < far)) { buildIsle(s); made++; } if (s.g) s.g.visible = d < far + (s.kind === 'light' ? 60 : 0); } }

// ---- bells and lens shards ----
const bellObjs = BELLS.map(b => {
  const k = new Kit(); k.add(cyl(2.4, 3, 1.6, 8), 0x4d2459, 0, .4, 0); for (let i = 0; i < 4; i++) k.add(cyl(.18, .22, 7, 4), 0xfff1d6, Math.sin(i * 1.571) * 1.3, 4, Math.cos(i * 1.571) * 1.3, Math.cos(i * 1.571) * -.17, 0, Math.sin(i * 1.571) * .17); k.add(cyl(.5, 1.5, 2, 8), b.hex, 0, 5, 0).add(cone(1, 1.2, 6), b.hex, 0, 8, 0);
  const g = new T3.Group(), gl = glow(b.hex, 16); gl.position.y = 5; g.add(k.mesh(), gl); g.position.set(LIGHTS[2].x + b.dx, 0, LIGHTS[2].z + b.dz); scene.add(g); return { g, gl };
});
const shardObjs = SHARDS.map(s => { const m = new T3.Mesh(ico(1.6), new T3.MeshBasicMaterial({ color: 0xa8fff0 })); m.scale.set(.7, 1.6, .7); const g = new T3.Group(), gl = glow(0x7dffe6, 22); g.add(m, gl); g.position.set(s.x, 3, s.z); g.visible = false; scene.add(g); return g; });

// ---- instanced pools ----
const tintGeo = (g, col = 0xffffff) => new Kit().add(g, col).geo(), dummy = new T3.Object3D(), ZERO = new T3.Matrix4().makeScale(0, 0, 0), _c = new T3.Color();
function pool(geo, mat, n, colored) { const m = new T3.InstancedMesh(geo, mat, n); m.frustumCulled = false; if (colored) { m.instanceColor = new T3.InstancedBufferAttribute(new Float32Array(n * 3).fill(1), 3); } for (let i = 0; i < n; i++) m.setMatrixAt(i, ZERO); scene.add(m); return m; }
const bitsM = pool(tintGeo(ico(1)), solid, 260, true), bits = []; 
const puffM = pool(tintGeo(ico(1, 1), 0x6b3a7a), solid, 110, true);
const flat = (col, op) => new T3.MeshBasicMaterial({ color: col, transparent: true, opacity: op, depthWrite: false, side: T3.DoubleSide });
const streakM = pool(new T3.PlaneGeometry(.45, 6).rotateX(-Math.PI / 2), flat(0xeafff5, .5), 170);
const wakeM = pool(new T3.CircleGeometry(1, 10).rotateX(-Math.PI / 2), flat(0xf2fff8, .5), 90), wakes = [];
const ringM = pool(new T3.RingGeometry(.8, 1, 28).rotateX(-Math.PI / 2), flat(0xff5d4d, .95), 40), discM = pool(new T3.CircleGeometry(1, 24).rotateX(-Math.PI / 2), flat(0xff5d4d, .28), 40);
const ballM = pool(tintGeo(ico(.75), 0x2b1236), new T3.MeshBasicMaterial({ color: 0x1d0d24 }), 60);
const aimM = new T3.Mesh(new T3.RingGeometry(.86, 1, 4, 1).rotateX(-Math.PI / 2), flat(0xffe28a, .9)); aimM.visible = false; scene.add(aimM);
const eelBody = pool(tintGeo(ico(1, 0), 0xff6f91), new T3.MeshBasicMaterial({ color: 0xe0527c }), 100);
const crateG = new Kit().add(box(2, 2, 2), 0xe0a870).add(box(2.2, .5, 2.2), 0x7a3b2e).geo();
function put(m, i, x, y, z, sx, sy = sx, sz = sx, ry = 0) { dummy.position.set(x, y, z); dummy.rotation.set(0, ry, 0); dummy.scale.set(sx, sy, sz); dummy.updateMatrix(); m.setMatrixAt(i, dummy.matrix); }
const wipe = (m, from) => { for (let i = from; i < m.count; i++) m.setMatrixAt(i, ZERO); m.instanceMatrix.needsUpdate = true; };
function burst(x, y, z, n, col, sp = 10, up = 12, s = .8) { for (let i = 0; i < n && bits.length < 260; i++) { const a = Math.random() * 6.28, q = Math.random() * sp; bits.push({ x, y, z, vx: Math.cos(a) * q, vz: Math.sin(a) * q, vy: up * (.4 + Math.random() * .8), t: 0, m: .6 + Math.random() * .6, s: s * (.5 + Math.random()), c: Array.isArray(col) ? col[i % col.length] : col }); } }
function stepPools(dt) {
  for (let i = bits.length - 1; i >= 0; i--) { const b = bits[i]; b.t += dt; b.vy -= 26 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; if (b.t > b.m || b.y < -1) bits.splice(i, 1); }
  bits.forEach((b, i) => { put(bitsM, i, b.x, b.y, b.z, b.s * (1 - b.t / b.m)); bitsM.setColorAt(i, _c.set(b.c)); }); wipe(bitsM, bits.length); bitsM.instanceColor.needsUpdate = true;
  for (let i = wakes.length - 1; i >= 0; i--) if ((wakes[i].t += dt) > 1.7) wakes.splice(i, 1);
  wakes.forEach((w, i) => { const q = w.t / 1.7; put(wakeM, i, w.x, waveH(w.x, w.z, U.uT.value) + .2, w.z, w.s * (.5 + q) * (1 - q * q)); }); wipe(wakeM, wakes.length);
}
const lightJS = (x, z) => { let m = 0; for (const l of U.uL.value) if (l.z > 1) m = Math.max(m, 1 - clamp((Math.hypot(x - l.x, z - l.y) - l.z * .75) / (l.z * .35), 0, 1)); return m; };
const puffs = Array.from({ length: 110 }, () => ({ x: Math.random() * 340, z: Math.random() * 340, s: 4 + Math.random() * 8, k: 0, p: Math.random() * 6 }));
function stepAir(dt, cx, cz) {
  const t = U.uT.value, W = 340;
  puffs.forEach((p, i) => { p.x += dt * 1.6; const x = cx + ((p.x - cx) % W + W) % W - W / 2, z = cz + ((p.z - cz) % W + W) % W - W / 2, want = lightJS(x, z) > .02 || sdf(x, z) < 4 ? 0 : 1; p.k = lerp(p.k, want, Math.min(1, dt * 2.4)); const s = p.s * p.k * (1 + .08 * Math.sin(t + p.p)); if (s < .1) puffM.setMatrixAt(i, ZERO); else put(puffM, i, x, s * .12, z, s * 1.5, s * .48, s, p.p); }); puffM.instanceMatrix.needsUpdate = true;
  let n = 0; for (const r of ROADS) if (cx > r.x0 - 150 && cx < r.x1 + 150 && cz > r.z0 - 150 && cz < r.z1 + 150) for (let s = (t * (r.fast ? 24 : 13)) % 15, i = 0; s < r.L; s += 15, i++) { const [x, z, a] = roadPoint(r, s); if (Math.abs(x - cx) > 150 || Math.abs(z - cz) > 150 || n > 168) continue; const o = ((i * 37) % 7 - 3) * 2.3, px = x + Math.cos(a) * o, pz = z - Math.sin(a) * o; put(streakM, n++, px, waveH(px, pz, t) + .3, pz, 1, 1, .15 + .85 * roadPull(r, s), a); } wipe(streakM, n);
}
let maxDpr = 2;
function resize() { const w = innerWidth, h = innerHeight; renderer.setPixelRatio(Math.min(devicePixelRatio || 1, maxDpr)); renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }
addEventListener('resize', resize); resize();

// ---- flags, island buildings and people on foot ----
const flagG = new T3.PlaneGeometry(4.6, 2.6, 4, 1).translate(2.3, 0, 0);
function setFlag(s, hex) { if (!s.fl) { s.fl = new T3.Mesh(flagG, new T3.MeshBasicMaterial({ side: T3.DoubleSide })); s.fl.position.set(...s.pole); s.g.add(s.fl); } s.fl.material.color.set(hex); s.fl.visible = !!hex; }
function drawFlags() { ISLES.forEach(s => { if (!s.pole) return; if (s.kind === 'port') setFlag(s, FAC[S.flag[s.i]].hex); if (s.kind === 'hold') setFlag(s, S.hold[s.i].own ? '#ffe28a' : FAC[HOLDS[s.i].claim].hex); }); }
const BLOOK = {
  slipway: k => { k.add(box(4, .5, 6), 0xb97a50, 0, .8, 0, .15).add(box(.4, 3.5, 5), 0x7a3b2e, -1.8, 2, 0).add(box(.4, 3.5, 5), 0x7a3b2e, 1.8, 2, 0).add(box(1.6, 1.2, 4), 0xb8433a, 0, 1.7, 0); },
  store: k => { k.add(box(4.6, 3.4, 3.8), 0xe0a870, 0, 1.7, 0).add(roofG(5.4, 2.2, 5), 0x4d2459, 0, 3.4, 0).add(box(1.4, 2, .3), 0x7a3b2e, 0, 1, 2); },
  workshop: k => { k.add(box(4, 3, 3.6), 0xfff1d6, 0, 1.5, 0).add(roofG(4.8, 1.8, 4.6), 0xe8503f, 0, 3, 0).add(cyl(.5, .7, 6, 6), 0x7a4a3a, 1.4, 3.5, -.6); },
  longhouse: k => { k.add(box(6, 2.8, 3), 0xffe9b8, 0, 1.4, 0).add(roofG(6.8, 2.4, 4), 0x17a398, 0, 2.8, 0).add(box(.9, 1.1, 3.1), 0x4d2459, -1.8, 1.6, 0).add(box(.9, 1.1, 3.1), 0x4d2459, 1.8, 1.6, 0); },
  lookout: k => { for (const a of [-1, 1]) for (const b of [-1, 1]) k.add(cyl(.18, .22, 8, 5), 0x7a3b2e, a, 4, b); k.add(box(3.2, .4, 3.2), 0xb97a50, 0, 8, 0).add(cone(2.4, 1.8, 4), 0xff5d4d, 0, 10.6, 0).add(box(1.6, 1.4, 1.6), 0xfff1d6, 0, 9, 0); },
  battery: k => { k.add(cyl(3, 3.3, 2, 8), 0x8a8ea6, 0, 1, 0); for (let i = 0; i < 3; i++) { const a = i * 2.09; k.add(cyl(.35, .5, 2.6, 6), 0x2b1236, Math.sin(a) * 1.6, 2.7, Math.cos(a) * 1.6, 1, a, 0); } },
  garden: k => { for (let i = 0; i < 4; i++) k.add(box(4.4, .4, .7), 0x7a4a3a, 0, .5, -1.8 + i * 1.2); for (let i = 0; i < 12; i++) k.add(ico(.5), i % 3 ? 0x79b866 : 0xff8d72, -1.7 + (i % 4) * 1.1, 1, -1.8 + (i >> 2) * 1.2); },
  beacon: k => { k.add(cyl(1.2, 1.8, 7, 8), 0xfff1d6, 0, 3.5, 0).add(cyl(1.7, 1.4, .5, 8), 0x4d2459, 0, 7.2, 0).add(ico(1.2), 0xffe28a, 0, 8.6, 0); },
  mooring: k => { for (let i = 0; i < 5; i++) { const a = i * 1.257; k.add(cyl(.2, .4, 4.5, 5), 0x4d3a78, Math.sin(a) * 2, 2.2, Math.cos(a) * 2, .2 * Math.cos(a), 0, -.2 * Math.sin(a)); } k.add(ico(1.1), 0xb98cff, 0, 1.6, 0); }
};
function drawHold(i) {
  const s = ISLES.find(q => q.kind === 'hold' && q.i === i); if (s.bg) { s.g.remove(s.bg); s.bg.geometry.dispose(); s.bg = null; } if (!s.plots) return; const k = new Kit(), b = S.hold[i].b;
  b.forEach((id, n) => { const q = new Kit(); BLOOK[id](q); const g = q.geo(), a = g.attributes.position, c = g.attributes.tint, [x, y, z, th] = s.plots[n], cs = Math.cos(th), sn = Math.sin(th); for (let v = 0; v < a.count; v++) { const px = a.getX(v), pz = a.getZ(v); k.p.push(x + px * cs + pz * sn, y + .4 + a.getY(v), z - px * sn + pz * cs); k.c.push(c.getX(v), c.getY(v), c.getZ(v)); } });
  if (b.length) { s.bg = k.mesh(); s.g.add(s.bg); }
}
function figure(o) {
  const k = new Kit(); k.add(cyl(.42, .62, 1.3, 7), o.coat, 0, 1.15, 0).add(cyl(.16, .16, .6, 5), 0x2b1236, -.22, .3, 0).add(cyl(.16, .16, .6, 5), 0x2b1236, .22, .3, 0).add(ico(.42, 1), o.skin, 0, 2.15, 0).add(cyl(.12, .12, .9, 5), o.coat, .55, 1.3, .25, -.8, 0, .3).add(cyl(.12, .12, .9, 5), o.coat, -.55, 1.25, 0, 0, 0, -.25);
  if (o.hat === 'cap') k.add(cyl(.42, .46, .3, 8), o.hatc || 0x3b3550, 0, 2.5, 0).add(box(.6, .1, .4), 0x1d0d24, 0, 2.4, .4); else if (o.hat === 'brim') k.add(cyl(.8, .8, .1, 10), o.hatc || 0x2b1236, 0, 2.45, 0).add(cyl(.34, .42, .4, 8), o.hatc || 0x2b1236, 0, 2.65, 0); else if (o.hat === 'hood') k.add(cone(.6, 1, 7), o.coat, 0, 2.5, -.1); else k.add(ico(.44), o.hair || 0x4d2459, 0, 2.36, -.1, 0, 0, 0, [1, .7, 1]);
  const g = new T3.Group(), m = k.mesh(); g.add(m); const gl = glow(o.glow || 0xffd27a, 4); gl.position.set(.8, 1.5, .6); gl.visible = !!o.lamp; g.add(gl); g.userData = { gl, m }; const sh = new T3.Mesh(shadowG, shadowM); sh.scale.set(.8, 1, .8); sh.position.y = .12; g.add(sh); g.scale.setScalar(o.s || 1.15); return g;
}
const markG = new T3.OctahedronGeometry(.7), marker = hex => { const g = new T3.Group(), m = new T3.Mesh(markG, new T3.MeshBasicMaterial({ color: hex })), gl = glow(hex, 7); m.scale.set(.7, 1.3, .7); g.add(m, gl); return g; };
