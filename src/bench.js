// Мастерская: верстак, на котором разложены детали, и тёмный фон за ним.
// Кадр верстака: u вправо, w от зрителя, z вверх, ноль в середине столешницы. Единицы — миллиметры.
import * as THREE from 'three';
import { baseName } from './catalog.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), D2R = Math.PI / 180, clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const smooth = t => { t = clamp(t, 0, 1); return t * t * t * (t * (t * 6 - 15) + 10); };
const num = n => +(n.match(/\d+/)?.[0] || 1), row = (u, w, du, dw = 0, cols = 99) => i => [u + du * (i % cols), w + dw * Math.floor(i / cols)];

export const TOP = { w: 3400, d: 3000, near: { wide: -340, tall: -260 }, mid: V(345, 0, 0) };      // столешница; mid — точка модели над нулём раскладки, near — насколько столешница сдвинута к зрителю
// Места на верстаке: широкий экран и телефон, где верстак стоит к зрителю торцом
const ZONES = {
  wide: { topb: [-645, 455], sides: [-215, 455], backb: [215, 455], liningt: [645, 482], top: [-645, -65], back: [-215, -65], liningb: [215, -65], loops: [652, -78], long: [-315, -490], small: [345, -506] },
  tall: { topb: [-418, 830], sides: [0, 830], backb: [418, 830], liningt: [-418, 310], loops: [6, 310], liningb: [418, 310], top: [-212, -210], back: [212, -210], long: [-10, -640], small: [0, -1010] },
};
// Где на верстаке собирают гитару своими руками: середина собранной гитары. Она лежит вдоль переднего края, головой вправо
const SPOT = { wide: [0, -925], tall: [0, -1400] }, MIDDLE = V(365, 0, 0);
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
  [/^Carbon/, 'long', i => [-82, -99 - i * 26], [0, 0, 0], 0, n => n],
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
  [/^(UTB|XBrace|ToneBar|Finger\d|Rosette|Pad)/, 'topb', [0, 0], [180, 0, 90]],
  [/^LiningTop/, 'liningt', [0, 0], [0, 0, 90]],
  [/^End(Pin|Screw)/, 'small', [18, -88], [0, 0, 20]],
  [/^End(Graft|Lines)/, 'small', [30, -142], [0, 90, 0]],
  [/^NeckBlock/, 'sides', [-58, 30], [0, 0, 90], 0, n => n],
  [/^TailBlock/, 'sides', [62, 10], [0, 90, 20], 0, n => n],
  [/^Side(s$|Brace)/, 'sides', [0, 0], [0, 0, 90]],
  [/^LiningBack/, 'liningb', [0, 0], [0, 0, 90]],
  [/^Label/, 'small', [-150, -165], [0, 0, 90]],
  [/^Back(Brace|Strip$)/, 'backb', [0, 0], [0, 0, 90]],
  [/^BindBack/, 'loops', [18, 14], [0, 0, 90], 18],
  [/^PurfBack/, 'loops', [-4, 26], [0, 0, 90], 40],
  [/^Back/, 'back', [0, 0], [180, 0, 90]],
  [/./, 'small', [-150, -145], [0, 0, 0]],
];
const SPAN = .32;      // какую часть всего хода занимает путь одной детали
// Лады и точки встают по одной, начиная с первой: им в общем ходе отведено больше времени (WAIT — во сколько раз), а путь каждой короче.
// Лады снимают сразу за струнами, не дожидаясь колков и порожка: EARLY — когда уходит последний
const TURNS = /^(Fret|Dot|SideDot)/, WAIT = LAY.map(([re]) => re.source.startsWith('^Fret') ? 4 : re.source.startsWith('^Dot') ? 6 : re.source.startsWith('^SideDot') ? 5 : 1), SHORT = .1, EARLY = .03;
const START = WAIT.map((_, i) => WAIT.slice(0, i).reduce((a, b) => a + b, 0)), ALL = START[LAY.length - 2], byNumber = new Intl.Collator('en', { numeric: true }).compare;

/** Разложить детали: сборка = { list, c0 и c1 — середина в гитаре и на столе, q — поворот, pts — углы на столе, late — когда трогается } */
export function plan(meshes, form, frame) {
  const sets = new Map(); frame.updateMatrix();
  for (const m of meshes) { const n = baseName(m.name), i = LAY.findIndex(r => r[0].test(n)), k = i + (LAY[i][5]?.(n) || ''); if (!sets.has(k)) sets.set(k, { i, n, list: [] }); sets.get(k).list.push(m); }
  const seen = [], v = V(), back = frame.quaternion.clone().invert(), turn = form === 'tall' ? -90 : 0;
  const count = i => [...sets.values()].filter(s => s.i === i).length;
  /** Когда деталь трогается при разборке, 0…1. Собирают в обратном порядке, поэтому первый лад уходит последним */
  const late = (i, j, n) => {
    if (!TURNS.test(n)) return clamp(START[i] / ALL + Math.min(j, 20) * .002, 0, 1) * (1 - SPAN);
    const end = (START[i] + WAIT[i]) / ALL * (1 - SPAN), from = n.startsWith('Fret') ? EARLY : START[i] / ALL * (1 - SPAN); return end - (end - from) * (j + 1) / count(i);
  };
  return [...sets.values()].sort((a, b) => a.i - b.i || (TURNS.test(a.n) ? byNumber(a.n, b.n) : 0)).map(({ i, n, list }) => {
    const [, zone, at, r0, h = 0, , own] = LAY[i], rot = own?.(n) || r0, j = seen[i] = (seen[i] ?? -1) + 1, [u, w] = typeof at === 'function' ? at(j) : at, [zu, zw] = ZONES[form][zone];
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(rot[0] * D2R, rot[1] * D2R, (rot[2] + turn) * D2R, 'ZYX')), see = back.clone().multiply(q), b = new THREE.Box3();
    for (const m of list) { const p = m.geometry.attributes.position; for (let i = 0; i < p.count; i++) b.expandByPoint(v.fromBufferAttribute(p, i).applyQuaternion(see)); }
    const s = b.getSize(V()), c0 = b.getCenter(V()).applyQuaternion(see.clone().invert()), c = V(zu + u, zw + w, h + s.z / 2), pts = [];
    for (let k = 0; k < 8; k++) pts.push(V(c.x + (k & 1 ? .5 : -.5) * s.x, c.y + (k & 2 ? .5 : -.5) * s.y, c.z + (k & 4 ? .5 : -.5) * s.z).applyMatrix4(frame.matrix));
    const turnBack = q.clone().invert().multiply(frame.quaternion), half = [0, 1, 2, 3, 4, 5, 6, 7].map(k => V(k & 1 ? .5 : -.5, k & 2 ? .5 : -.5, k & 4 ? .5 : -.5).multiply(s).applyQuaternion(turnBack));      // углы детали от её середины, в осях модели
    const a = { list, zone, q, c0, half, c1: c.applyMatrix4(frame.matrix), pts, w: 0, free: { q: new THREE.Quaternion(), c: V(0, 0, 0) }, late: late(i, j, n), span: TURNS.test(n) ? SHORT : SPAN, drag: V(0, 0, 0), dragTo: V(0, 0, 0), from: 0 };
    for (const m of list) m.userData.part = a; return a;
  });
}
const UP = V(0, 0, 1), N = V(), M = V(), over = (a, b) => N.copy(UP).applyQuaternion(a).dot(M.copy(UP).applyQuaternion(b)) < -.5;      // деталь переворачивается лицом вниз
const I = new THREE.Quaternion(), R = new THREE.Quaternion(), Q0 = new THREE.Quaternion(), C = V(), C0 = V(), T = V();
/** Место сборки на переднем крае. k: 0 — гитара там, где обычно, 1 — на месте сборки. -> поворот q и сдвиг p гитары */
export function spot(form, frame, k) {
  const q = new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), (frame.rotation.z - Math.PI) * k), to = V(...SPOT[form], 0).applyMatrix4(frame.matrix).setZ(0);
  return { k, q, p: MIDDLE.clone().lerp(to, k).sub(MIDDLE.clone().applyQuaternion(q)) };
}
/** Ход E, при котором сборка a прошла долю t своего пути, и наоборот */
export const share = (a, E) => clamp((E - a.late) / a.span, 0, 1);
/** Поставить сборку туда, где она находится при ходе E: сначала вверх, потом вбок с поворотом, потом вниз на стол.
 *  При сборке руками ход у каждой детали свой (own), гитара стоит на месте H, а взятая деталь летит за указателем (free, w) */
export function put(a, E, H) {
  const t = a.own ?? share(a, E), s = smooth((t - .14) / .72), reach = H?.flip ? Math.max(...a.half.map(v => v.length())) * .8 : 0; a.t = Math.max(t, a.w, H?.away || 0);
  C0.copy(a.c0); Q0.copy(I); if (H) { Q0.copy(H.q); C0.applyQuaternion(H.q).add(H.p); }
  const z0 = C0.z, lift = 190 + (reach && over(Q0, a.q) ? reach : 0);
  R.slerpQuaternions(Q0, a.q, s); C.lerpVectors(C0, a.c1, s); C.z = z0 + (a.c1.z - z0) * smooth((t - .4) / .6) + lift * smooth(t / .4) * (1 - smooth((t - .52) / .48));
  C.addScaledVector(a.drag, a.own !== undefined ? s : clamp(1 - Math.abs(E - a.from) / .12, 0, 1)); if (a.w > 0) { const up = reach && over(R, a.free.q) ? reach * Math.sin(Math.PI * a.w) : 0; R.slerp(a.free.q, a.w); C.lerp(a.free.c, a.w); C.z += up; } T.copy(a.c0).applyQuaternion(R); C.sub(T);      // сдвинутая деталь при сборке и разборке возвращается на свой путь
  for (const m of a.list) { m.quaternion.copy(R); m.position.copy(C); }
}

/** Свет мастерской, который отражается в лаке и металле: лампа над столом, окно слева, темнота вокруг. Оси кадра верстака */
function roomLight(renderer) {
  const s = new THREE.Scene(); s.background = new THREE.Color(.05, .047, .043);
  const panel = (c, k, w, h, p) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide })); m.up.set(0, 0, 1); m.position.set(...p); m.lookAt(0, 0, 0); s.add(m); };
  panel('#ffe3bd', 9, 4.2, 2.2, [1.5, 3.2, 8.5]); panel('#e9f0ff', 3.4, 4.5, 5, [-9, 1, 4.5]); panel('#ffdcb0', 1.5, 9, 6, [3, -8, 7]); panel('#8a7a68', .3, 16, 5, [0, 9.5, 2]); panel('#4a3628', .4, 18, 18, [0, 0, -5]);
  const g = new THREE.PMREMGenerator(renderer), t = g.fromScene(s, .04).texture; g.dispose(); return t;
}

const GRID = [512, 452];
/** Цвет фона в точке экрана p, 0…1. Второе число — место для мелкой ряби, которая не даёт плавному переходу идти ступенями */
/** Цвет свечения за верстаком, его задаёт тема */
export const haze = { value: new THREE.Vector3(36, 31, 26) };
export const GLOW = `uniform vec3 uHaze;vec3 glow(vec2 p,vec2 n){float r=fract(sin(dot(n,vec2(12.9898,78.233)))*43758.5453);return (mix(uHaze,vec3(2.),smoothstep(0.,.72,distance(p,vec2(.5))))+r-.5)/255.;}
`;
export class Bench {
  constructor(renderer) {
    this.renderer = renderer; const F = this.frame = new THREE.Group(); F.visible = false; this.uniforms = { uHaze: haze, uRoom: { value: 0 }, uShade: { value: null }, uWood: { value: null }, uWoodN: { value: null }, uView: { value: new THREE.Vector2(1, 1) } };
    this.ready = Promise.all([['top', 1], ['top-n', 0]].map(([n, srgb]) => new THREE.TextureLoader().loadAsync(`assets/bench/${n}.webp`).then(t => { t.wrapS = t.wrapT = THREE.MirroredRepeatWrapping; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; }))).then(([a, b]) => { this.uniforms.uWood.value = a; this.uniforms.uWoodN.value = b; this.env = roomLight(renderer); });
    // взгляд сверху: по нему считается, на что ложится деталь и где под ней тень
    const cam = this.cam = new THREE.OrthographicCamera(-TOP.w / 2, TOP.w / 2, TOP.d / 2, -TOP.d / 2, 1, 1100); cam.position.z = 1000; cam.layers.set(2); F.add(cam);
    const rt = o => new THREE.WebGLRenderTarget(...GRID, o); this.map = rt({ minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }); this.soft = rt({ minFilter: THREE.LinearMipmapLinearFilter, generateMipmaps: true }); this.uniforms.uShade.value = this.soft.texture;
    const pass = (low, out) => new THREE.ShaderMaterial({ side: THREE.DoubleSide, blending: THREE.NoBlending, vertexShader: `varying float h;void main(){vec4 p=modelViewMatrix*vec4(position,1.);h=1000.+p.z;gl_Position=projectionMatrix*p;${low ? 'gl_Position.z=-gl_Position.z;' : ''}}`, fragmentShader: `varying float h;void main(){${out}}` });
    const pack = 'float v=clamp((h+20.)/400.,0.,.9999)*255.;gl_FragColor=vec4(floor(v)/255.,fract(v),0.,1.);'; this.high = pass(false, pack); this.low = pass(true, pack); this.near = pass(true, 'gl_FragColor=vec4(exp(-max(h,0.)/24.));');
    this.#top(); this.#back();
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
          vec3 c=texture2D(uWood,gW,gFar*4.).rgb;c=mix(vec3(dot(c,vec3(.3,.55,.15))),c,.7)*vec3(.47,.45,.455)*mix(.82,1.18,h1(i+7.));
          gSeam=1.-smoothstep(.5,1.6+px,d);c*=1.-.72*gSeam/(1.+px*.5);
          vec2 q=vB/vec2(${TOP.w}.,${TOP.d}.)+.5;float a=textureLod(uShade,q,1.).a*.3+textureLod(uShade,q,2.5).a*.4+textureLod(uShade,q,4.).a*.5;
          diffuseColor.rgb=c*(1.-.78*min(1.,a));`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=roughness+.16*(.5-dot(diffuseColor.rgb,vec3(1.)));')
        .replace('#include <normal_fragment_maps>', 'vec3 nw=texture2D(uWoodN,gW,gFar*4.).xyz*2.-1.;normal=normalize(normal+normalMatrix*vec3(nw.xy*.55*(1.-min(1.,gFar)),0.));')
        .replace('#include <opaque_fragment>', `vec2 e=vec2(${TOP.w / 2}.,${TOP.d / 2}.)-abs(vB);diffuseColor.a=uRoom*smoothstep(0.,520.,e.x)*smoothstep(0.,520.,e.y);      // к краям стол уходит в темноту
          #include <opaque_fragment>`);
    };
    const t = new THREE.Mesh(g, m); t.receiveShadow = true; t.renderOrder = -1e6; this.frame.add(t); this.top = t;
  }
  /** Фон как в рендерах Guitar CAD: почти чёрный, с мягким тёплым свечением посередине экрана */
  #back() {
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, toneMapped: false, uniforms: this.uniforms, vertexShader: 'void main(){gl_Position=vec4(position.xy,.99999,1.);}',
      fragmentShader: `uniform vec2 uView;uniform float uRoom;${GLOW}void main(){gl_FragColor=vec4(glow(gl_FragCoord.xy/uView,gl_FragCoord.xy),uRoom);}` });
    const w = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m); w.renderOrder = -2e6; w.frustumCulled = false; this.frame.add(w);
  }
  /** form: wide или tall. floor — высота столешницы в осях модели */
  set(form, floor) { this.form = form; this.frame.position.set(TOP.mid.x, TOP.mid.y, floor); this.frame.rotation.z = (form === 'tall' ? 90 : 180) * D2R; this.turned = form === 'tall'; this.top.rotation.z = this.cam.rotation.z = this.turned ? Math.PI / 2 : 0; this.shift = TOP.near[form]; this.top.position.y = this.cam.position.y = this.shift; this.frame.updateMatrix(); }
  /** До каких мест от середины стола можно двигать детали: дальше он тонет в темноте */
  get half() { const a = TOP.w / 2 - 330, b = TOP.d / 2 - 330; return this.turned ? [b, a] : [a, b]; }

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
