// Мастерская: верстак, на котором разложены детали, и стена за ним.
// Кадр верстака: u вправо, w от зрителя, z вверх, ноль в середине столешницы. Единицы — миллиметры.
import * as THREE from 'three';
import { baseName } from './catalog.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), D2R = Math.PI / 180, clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const smooth = t => { t = clamp(t, 0, 1); return t * t * t * (t * (t * 6 - 15) + 10); };
const num = n => +(n.match(/\d+/)?.[0] || 1), row = (u, w, du, dw = 0, cols = 99) => i => [u + du * (i % cols), w + dw * Math.floor(i / cols)];

export const TOP = { w: 2900, d: 2160, near: { wide: -260, tall: -120 }, mid: V(345, 0, 0) };      // столешница; mid — точка модели над нулём раскладки, near — насколько столешница сдвинута к зрителю
// Места на верстаке: широкий экран и телефон, где верстак стоит к зрителю торцом
const ZONES = {
  wide: { topb: [-425, 455], sides: [0, 455], backb: [425, 455], top: [-425, -65], back: [0, -65], loops: [432, -65], long: [-315, -490], small: [345, -506] },
  tall: { sides: [-212, 830], backb: [212, 830], topb: [-212, 310], loops: [218, 310], top: [-212, -210], back: [212, -210], long: [-10, -640], small: [0, -1010] },
};
// Порядок строк — порядок, в котором гитару разбирают: [шаблон имени, место, от середины места, поворот: x, y, затем в плоскости стола, на какой высоте лежит, по каким частям делится]
const LAY = [
  [/^(String|Wrap)/, 'long', i => [24, -148 - i * 8], [90, 0, 0], 0, n => 's' + num(n)],
  [/^Pin/, 'small', row(-12, 62, 17), [0, 90, 90], 0, n => 'p' + num(n)],
  [/^SaddleBone/, 'small', [28, 20], [0, 90, 90]],
  [/^Pickguard/, 'small', [-240, 10], [0, 0, 70]],
  [/^Logo/, 'small', [112, 38], [0, 15, 0]],
  [/^Tuner.*Bushing/, 'small', row(168, -82, 24, -24, 3), [0, 15, 0], 0, n => n.slice(0, 7)],
  [/^Tuner/, 'small', row(172, 52, 62, -66, 3), [0, 15, 90], 0, n => n.slice(0, 7)],
  [/^HeadOverlay/, 'small', [215, 140], [0, 15, 0]],
  [/^Nut/, 'small', [28, 0], [0, 0, 90]],
  [/^Bridge$/, 'small', [-215, 138], [0, 0, 90]],
  [/^Ros(Ring|Wh|Bl)/, 'small', [-105, 22], [0, 0, 0]],
  [/^Strap/, 'small', [70, -88], [0, 0, 60]],
  [/^Fret/, 'long', i => [-285 + i * 21.5, -62], [0, 0, 0], 0, n => n],
  [/^Dot/, 'long', row(205, -4, 13, -15, 6), [0, 0, 0], 0, n => n],
  [/^SideDot/, 'long', row(205, -44, 11), [0, 0, 0], 0, n => n],
  [/^Fingerboard/, 'long', [-70, 2], [0, 0, 0]],
  [/^Truss/, 'long', [-82, -112], [0, 0, 0]],
  [/^Insert/, 'small', row(262, -84, 17, -18, 2), [0, 0, 0], 0, n => n],
  [/^Neck$/, 'long', [0, 92], [90, 0, 0]],
  [/^HeelCap/, 'small', [112, 4], [0, 0, 90]],
  [/^Shim/, 'small', row(-222, -102, 72), [0, 0, 0], 0, n => n, n => /Heel/.test(n) ? [0, 90, 0] : null],
  [/^Bolt/, 'small', row(-85, -84, 0, -15, 1), [0, 0, 0], 0, n => n, n => /Tongue/.test(n) ? [0, 90, 0] : null],
  [/^BindTop/, 'loops', [-10, 0], [0, 0, 90]],
  [/^PurfTop/, 'loops', [12, -18], [0, 0, 90], 9],
  [/^Top$/, 'top', [0, 0], [0, 0, 90]],
  [/^BridgePlate/, 'small', [0, 138], [0, 0, 90]],
  [/^(UTB|XBrace|ToneBar|Finger\d|Rosette|Pad|LiningTop)/, 'topb', [0, 0], [180, 0, 90]],
  [/^EndPin/, 'small', [18, -88], [0, 0, 20]],
  [/^End(Graft|Lines)/, 'small', [30, -142], [0, 90, 0]],
  [/^NeckBlock/, 'sides', [-58, 30], [0, 0, 90], 0, n => n],
  [/^TailBlock/, 'sides', [62, 10], [0, 90, 20], 0, n => n],
  [/^Side(s$|Brace)/, 'sides', [0, 0], [0, 0, 90]],
  [/^(Lining|BackBrace|BackStrip$)/, 'backb', [0, 0], [0, 0, 90]],
  [/^BindBack/, 'loops', [18, 14], [0, 0, 90], 18],
  [/^PurfBack/, 'loops', [-4, 26], [0, 0, 90], 40],
  [/^Back/, 'back', [0, 0], [180, 0, 90]],
  [/./, 'small', [-150, -145], [0, 0, 0]],
];
const SPAN = .32;      // какую часть всего хода занимает путь одной детали

/** Разложить детали: сборка = { list, c0 и c1 — середина в гитаре и на столе, q — поворот, pts — углы на столе, late — когда трогается } */
export function plan(meshes, form, frame) {
  const sets = new Map(); frame.updateMatrix();
  for (const m of meshes) { const n = baseName(m.name), i = LAY.findIndex(r => r[0].test(n)), k = i + (LAY[i][5]?.(n) || ''); if (!sets.has(k)) sets.set(k, { i, n, list: [] }); sets.get(k).list.push(m); }
  const seen = [], v = V(), back = frame.quaternion.clone().invert(), turn = form === 'tall' ? -90 : 0;
  return [...sets.values()].sort((a, b) => a.i - b.i).map(({ i, n, list }) => {
    const [, zone, at, r0, h = 0, , own] = LAY[i], rot = own?.(n) || r0, j = seen[i] = (seen[i] ?? -1) + 1, [u, w] = typeof at === 'function' ? at(j) : at, [zu, zw] = ZONES[form][zone];
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(rot[0] * D2R, rot[1] * D2R, (rot[2] + turn) * D2R, 'ZYX')), see = back.clone().multiply(q), b = new THREE.Box3();
    for (const m of list) { const p = m.geometry.attributes.position; for (let i = 0; i < p.count; i++) b.expandByPoint(v.fromBufferAttribute(p, i).applyQuaternion(see)); }
    const s = b.getSize(V()), c0 = b.getCenter(V()).applyQuaternion(see.clone().invert()), c = V(zu + u, zw + w, h + s.z / 2), pts = [];
    for (let k = 0; k < 8; k++) pts.push(V(c.x + (k & 1 ? .5 : -.5) * s.x, c.y + (k & 2 ? .5 : -.5) * s.y, c.z + (k & 4 ? .5 : -.5) * s.z).applyMatrix4(frame.matrix));
    const a = { list, zone, q, c0, c1: c.applyMatrix4(frame.matrix), pts, late: clamp(i / (LAY.length - 2) + Math.min(j, 20) * .002, 0, 1) * (1 - SPAN), drag: V(0, 0, 0), dragTo: V(0, 0, 0), from: 0 };
    for (const m of list) m.userData.part = a; return a;
  });
}
const I = new THREE.Quaternion(), R = new THREE.Quaternion(), C = V(), T = V();
/** Поставить сборку туда, где она находится при ходе E: сначала вверх, потом вбок с поворотом, потом вниз на стол */
export function put(a, E) {
  const t = clamp((E - a.late) / SPAN, 0, 1), s = smooth((t - .14) / .72); a.t = t;
  R.slerpQuaternions(I, a.q, s); C.lerpVectors(a.c0, a.c1, s); C.z = a.c0.z + (a.c1.z - a.c0.z) * smooth((t - .4) / .6) + 190 * smooth(t / .4) * (1 - smooth((t - .52) / .48));
  C.addScaledVector(a.drag, clamp(1 - Math.abs(E - a.from) / .12, 0, 1)); T.copy(a.c0).applyQuaternion(R); C.sub(T);      // сдвинутая деталь при сборке и разборке возвращается на свой путь
  for (const m of a.list) { m.quaternion.copy(R); m.position.copy(C); }
}

/** Свет мастерской, который отражается в лаке и металле: лампа над столом, окно слева, тёмные стены. Оси кадра верстака */
function roomLight(renderer) {
  const s = new THREE.Scene(); s.background = new THREE.Color(.075, .066, .052);
  const panel = (c, k, w, h, p) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide })); m.up.set(0, 0, 1); m.position.set(...p); m.lookAt(0, 0, 0); s.add(m); };
  panel('#ffe3bd', 9, 4.2, 2.2, [1.5, 3.2, 8.5]); panel('#e9f0ff', 3.4, 4.5, 5, [-9, 1, 4.5]); panel('#ffdcb0', 1.5, 9, 6, [3, -8, 7]); panel('#7d8a63', .5, 16, 5, [0, 9.5, 2]); panel('#6b4630', .55, 18, 18, [0, 0, -5]);
  const g = new THREE.PMREMGenerator(renderer), t = g.fromScene(s, .04).texture; g.dispose(); return t;
}

const GRID = [512, 320];
export class Bench {
  constructor(renderer) {
    this.renderer = renderer; const F = this.frame = new THREE.Group(); F.visible = false; this.uniforms = { uRoom: { value: 0 }, uShade: { value: null }, uWood: { value: null }, uWoodN: { value: null }, uWall: { value: null } };
    this.ready = Promise.all([['top', 1], ['top-n', 0], ['wall', 1]].map(([n, srgb]) => new THREE.TextureLoader().loadAsync(`assets/bench/${n}.webp`).then(t => { t.wrapS = t.wrapT = THREE.MirroredRepeatWrapping; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; }))).then(([a, b, c]) => { c.wrapT = THREE.ClampToEdgeWrapping; c.generateMipmaps = false; c.minFilter = THREE.LinearFilter;      // снимок и так размыт, а с уменьшенными копиями на стыке круга виден шов
      Object.assign(this.uniforms.uWood, { value: a }); this.uniforms.uWoodN.value = b; this.uniforms.uWall.value = c; this.env = roomLight(renderer); });
    // взгляд сверху: по нему считается, на что ложится деталь и где под ней тень
    const cam = this.cam = new THREE.OrthographicCamera(-TOP.w / 2, TOP.w / 2, TOP.d / 2, -TOP.d / 2, 1, 1100); cam.position.z = 1000; cam.layers.set(2); F.add(cam);
    const rt = o => new THREE.WebGLRenderTarget(...GRID, o); this.map = rt({ minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }); this.soft = rt({ minFilter: THREE.LinearMipmapLinearFilter, generateMipmaps: true }); this.uniforms.uShade.value = this.soft.texture;
    const pass = (low, out) => new THREE.ShaderMaterial({ side: THREE.DoubleSide, blending: THREE.NoBlending, vertexShader: `varying float h;void main(){vec4 p=modelViewMatrix*vec4(position,1.);h=1000.+p.z;gl_Position=projectionMatrix*p;${low ? 'gl_Position.z=-gl_Position.z;' : ''}}`, fragmentShader: `varying float h;void main(){${out}}` });
    const pack = 'float v=clamp((h+20.)/400.,0.,.9999)*255.;gl_FragColor=vec4(floor(v)/255.,fract(v),0.,1.);'; this.high = pass(false, pack); this.low = pass(true, pack); this.near = pass(true, 'gl_FragColor=vec4(exp(-max(h,0.)/24.));');
    this.#top(); this.#wall();
  }
  #top() {
    const g = new THREE.PlaneGeometry(TOP.w, TOP.d), m = new THREE.MeshStandardMaterial({ color: '#fff', roughness: .62, transparent: true }), U = this.uniforms;
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vB;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvB=position.xy;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
        varying vec2 vB;uniform sampler2D uWood,uWoodN,uShade;uniform float uRoom;uniform mat3 normalMatrix;
        const float P=212.;vec2 gW;float gFar,gSeam;
        float h1(float n){return fract(sin(n*91.7)*4375.5);}`)
        .replace('#include <map_fragment>', `
          // столешница склеена из досок: у каждой своё место на снимке и чуть свой тон
          float i=floor(vB.y/P),y=vB.y-i*P,px=fwidth(vB.y),d=min(y,P-y);gW=vec2(vB.x/1150.+h1(i)*3.,vB.y/1150.+h1(i+40.)*3.);
          gFar=smoothstep(560.,${TOP.d / 2}.,abs(vB.y))+smoothstep(900.,${TOP.w / 2}.,abs(vB.x));      // к краям стола резкость уходит, как на снимке
          vec3 c=texture2D(uWood,gW,gFar*4.).rgb;c=mix(vec3(dot(c,vec3(.3,.55,.15))),c,.7)*vec3(1.12,1.1,1.14)*mix(.8,1.2,h1(i+7.));
          gSeam=1.-smoothstep(.5,1.6+px,d);c*=1.-.72*gSeam/(1.+px*.5);
          vec2 q=vB/vec2(${TOP.w}.,${TOP.d}.)+.5;float a=textureLod(uShade,q,1.).a*.3+textureLod(uShade,q,2.5).a*.4+textureLod(uShade,q,4.).a*.5;
          diffuseColor.rgb=c*(1.-.78*min(1.,a));`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=roughness+.16*(.5-dot(diffuseColor.rgb,vec3(1.)));')
        .replace('#include <normal_fragment_maps>', 'vec3 nw=texture2D(uWoodN,gW,gFar*4.).xyz*2.-1.;normal=normalize(normal+normalMatrix*vec3(nw.xy*.55*(1.-min(1.,gFar)),0.));')
        .replace('#include <opaque_fragment>', `vec2 e=vec2(${TOP.w / 2}.,${TOP.d / 2}.)-abs(vB);diffuseColor.a=uRoom*smoothstep(0.,34.,min(e.x,e.y));
          #include <opaque_fragment>`);
    };
    const t = new THREE.Mesh(g, m); t.receiveShadow = true; t.renderOrder = -1e6; this.frame.add(t); this.top = t;
  }
  #wall() {
    // снимок стены идёт по кругу четыре раза, через раз отражённый, поэтому швов нет, с какой стороны ни посмотри
    const r = 1780, tile = 2 * Math.PI * r / 4, h = tile * 971 / 1600, low = -640;
    const g = new THREE.CylinderGeometry(r, r, 4200, 96, 1), m = new THREE.ShaderMaterial({ side: THREE.BackSide, transparent: true, depthWrite: false, uniforms: this.uniforms,
      vertexShader: 'varying vec3 v;void main(){v=vec3(position.x,-position.z,position.y+1000.);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `uniform sampler2D uWall;uniform float uRoom;varying vec3 v;
        void main(){float a=atan(v.x,v.y)/1.5707963+.5,y=(v.z-(${low.toFixed(1)}))/${h.toFixed(1)};
          vec3 c=texture2D(uWall,vec2(a,clamp(y,.01,.99))).rgb;
          float l=exp(-pow(abs(v.x+150.)/1500.,2.))*.35+.5;      // лампа освещает середину стены, по бокам темнее
          c*=l*mix(1.,.42,smoothstep(.5,1.05,y))*(1.-.85*smoothstep(1.,1.6,y))*vec3(1.05,.95,.84);
          c=mix(vec3(.016,.011,.008),c,smoothstep(-.02,.3,y));      // ниже стола темно
          gl_FragColor=vec4(c,uRoom);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }` });
    const w = new THREE.Mesh(g, m); w.rotation.x = Math.PI / 2; w.position.z = 1000; w.renderOrder = -2e6; w.frustumCulled = false; this.frame.add(w);
  }
  /** form: wide или tall. floor — высота столешницы в осях модели */
  set(form, floor) { this.form = form; this.frame.position.set(TOP.mid.x, TOP.mid.y, floor); this.frame.rotation.z = (form === 'tall' ? 90 : 180) * D2R; this.turned = form === 'tall'; this.top.rotation.z = this.cam.rotation.z = this.turned ? Math.PI / 2 : 0; this.shift = TOP.near[form]; this.top.position.y = this.cam.position.y = this.shift; this.frame.updateMatrix(); }
  get half() { return this.turned ? [TOP.d / 2, TOP.w / 2] : [TOP.w / 2, TOP.d / 2]; }

  #pass(scene, all, list, mat, rt) {
    const r = this.renderer, keep = [r.getRenderTarget(), r.shadowMap.autoUpdate, scene.overrideMaterial]; for (const m of all) m.layers.disable(2); for (const m of list) m.layers.enable(2);
    r.shadowMap.autoUpdate = false; scene.overrideMaterial = mat; r.setRenderTarget(rt); r.clear(); r.render(scene, this.cam); [, r.shadowMap.autoUpdate, scene.overrideMaterial] = keep; r.setRenderTarget(keep[0]);
  }
  /** Мягкая тень там, где детали касаются стола */
  shade(scene, all) { this.#pass(scene, all, all.filter(m => m.visible), this.near, this.soft); }
  #read(scene, all, list, mat) {
    this.#pass(scene, all, list, mat, this.map); const [w, h] = GRID, b = new Uint8Array(w * h * 4), o = new Float32Array(w * h).fill(-1e3); this.renderer.readRenderTargetPixels(this.map, 0, 0, w, h, b);
    for (let i = 0; i < o.length; i++) if (b[i * 4 + 3]) o[i] = (b[i * 4] + b[i * 4 + 1] / 255) / 255 * 400 - 20; return o;
  }
  /** Взяли деталь: запоминаем её низ и всё, на что она может лечь. -> функция: сдвиг по столу, мм -> на сколько её поднять */
  lift(scene, all, part) {
    const mine = part.list.filter(m => m.visible), under = this.#read(scene, all, mine, this.low), on = this.#read(scene, all, all.filter(m => m.visible && !mine.includes(m)), this.high), [w, h] = GRID, cells = [], kx = w / TOP.w, ky = h / TOP.d, v = V(), M = this.frame.matrix.clone().invert(), K = new THREE.Matrix4(); let low = 1e3;
    for (const m of mine) { m.updateMatrix(); K.multiplyMatrices(M, m.matrix); const p = m.geometry.attributes.position; for (let i = 0; i < p.count; i++) low = Math.min(low, v.fromBufferAttribute(p, i).applyMatrix4(K).z); }      // низ по самой детали: струна тоньше клетки
    for (let i = 0; i < under.length; i++) if (under[i] > -900) cells.push(i % w, i / w | 0, under[i]);
    return (u, v) => { if (this.turned) [u, v] = [v, -u]; const dx = Math.round(u * kx), dy = Math.round(v * ky); let z = -low; for (let i = 0; i < cells.length; i += 3) { const x = cells[i] + dx, y = cells[i + 1] + dy; if (x >= 0 && y >= 0 && x < w && y < h) z = Math.max(z, on[y * w + x] - cells[i + 2]); } return z; };
  }
}
