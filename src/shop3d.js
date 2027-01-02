// Верстак гитарного мастера: клеёная буковая столешница, тиски, станок для гибки обечаек, go-bar дека и ручной инструмент.
// Оси: x вправо, y от зрителя, z вверх, ноль на столешнице. Миллиметры.
import * as THREE from 'three';
const V2 = (x, y) => new THREE.Vector2(x, y), V3 = (x, y, z) => new THREE.Vector3(x, y, z), PI = Math.PI;
export const BENCH = { x0: -1120, x1: 1120, y0: -810, y1: 895, h: 78, fx: 700 };
// На телефоне стол тот же и стоит так же, передом к зрителю, но глубже: детали лежат в несколько рядов. BACK — насколько он там сдвинут к зрителю
const DEEP = { ...BENCH, x0: -760, x1: 760, y1: 1030, fx: 430 }; export const BACK = -820;
let seed = 11; const rnd = (a = 1, b) => { seed = seed * 16807 % 2147483647; const r = seed / 2147483647; return b === undefined ? r * a : a + r * (b - a); };

const LOADS = [];
/** Снимок: при обрыве связи ещё две попытки, а если не вышло, следующий вход в мастерскую начнёт заново */
async function fetchOne(l) {
  for (let k = 0; ; k++) try { l.t.image = await new THREE.ImageLoader().loadAsync(`assets/bench/${l.n}.webp`); l.t.needsUpdate = true; return; } catch (e) { if (k === 2) throw e; await new Promise(ok => setTimeout(ok, 500 + 1500 * k)); }
}
const fetchAll = () => Promise.all(LOADS.map(l => l.p ??= fetchOne(l).catch(e => { l.p = null; throw e; })));
const load = (n, srgb) => { const t = new THREE.Texture(); LOADS.push({ n, t, p: null }); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
const TEX = {};
const tex = n => TEX[n] ??= load(n, !/-/.test(n));      // -n рельеф, -r шероховатость

/** Дерево по фотографии в натуральную величину. grain — вдоль какой оси детали идут волокна, lam — ширина ламелей, ply — фанера: толщина слоя и ось */
function wood({ map = 'oak', size = 900, grain = 0, lam = 0, lamAxis = 1, ply = 0, plyAxis = 2, tint = '#ffffff', sat = 1, rough = .6, top = null }) {
  const m = new THREE.MeshStandardMaterial({ color: '#fff', roughness: rough }); tex(map); tex('worn'); tex('worn-r');
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { tM: { value: tex(map + '') }, tW: { value: tex('worn') }, tR: { value: tex('worn-r') }, uG: { value: V3(+(grain === 0), +(grain === 1), +(grain === 2)) }, uS: { value: size },
      uL: { value: lam }, uLA: { value: V3(+(lamAxis === 0), +(lamAxis === 1), +(lamAxis === 2)) }, uP: { value: ply }, uPA: { value: V3(+(plyAxis === 0), +(plyAxis === 1), +(plyAxis === 2)) }, uC: { value: new THREE.Color(tint) }, uSat: { value: sat }, uTop: { value: top ? 1 : 0 }, uShade: top?.shade || { value: null }, uMarks: { value: top?.marks || null }, uTurn: top?.turn || { value: 0 }, uMid: top?.mid || { value: V2(0, 0) }, uSz: { value: top?.size || V2(1, 1) } });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vP,vO;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvP=position;vO=normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vP,vO;uniform sampler2D tM,tW,tR,uShade,uMarks;uniform vec3 uG,uLA,uPA,uC;uniform vec2 uMid,uSz;uniform float uTurn;uniform float uS,uL,uP,uSat,uTop;uniform mat3 normalMatrix;
      float h1(float n){return fract(sin(n*91.7+3.1)*4375.5);}vec2 gUv;float gW;vec3 gNn;`)
      .replace('#include <map_fragment>', `
        vec3 an=abs(vO);vec3 a=an.x>an.y&&an.x>an.z?vec3(1,0,0):an.y>an.z?vec3(0,1,0):vec3(0,0,1);
        float end=dot(a,uG);vec3 c3=end>.5?vec3(uG.y,uG.z,uG.x):vec3(1)-a-uG;float al=dot(vP,end>.5?vec3(1)-uG-c3:uG),ac=dot(vP,c3);
        float li=uL>0.?floor(dot(vP,uLA)/uL):0.,r1=h1(li),r2=h1(li+41.);gUv=vec2(ac/uS+r1*7.3,al/uS+r2*5.1);
        vec3 c=texture2D(tM,gUv).rgb;if(end>.5)c=mix(c,vec3(dot(c,vec3(.33))),.3)*.62;
        float g=dot(c,vec3(.3,.55,.15));c=mix(vec3(g),c,uSat)*uC*mix(uTop>.5?.88:.9,uTop>.5?1.1:1.08,r1);
        if(uL>0.){float y=dot(vP,uLA)-li*uL,d=min(y,uL-y),px=fwidth(y);c*=1.-.5*(1.-smoothstep(.15,.5+px,d))/(1.+px*.8);}
        if(uP>0.&&dot(a,uPA)<.5){float k=dot(vP,uPA)/uP,f=abs(fract(k*.5)-.5)*2.,w=fwidth(k);c*=mix(.72,1.06,smoothstep(.5-w,.5+w,f));}
        gW=texture2D(tR,vP.xy/1400.).g;
        if(uTop>.5){vec3 w=texture2D(tW,vP.xy/1900.+.2).rgb;float l=dot(w,vec3(.33));c*=mix(1.,clamp(l*6.5,.45,1.25),.5);
          vec2 tp=uTurn>.5?vec2(vP.y,-vP.x):vP.xy;vec4 k=texture2D(uMarks,(tp-uMid)/uSz+.5)*step(.5,a.z);c=mix(c*(1.-.75*k.r),vec3(.62,.55,.42),k.g*.35);
          vec2 q=(tp-uMid)/uSz+.5;float s=textureLod(uShade,q,1.).a*.34+textureLod(uShade,q,2.5).a*.42+textureLod(uShade,q,4.).a*.5;c*=1.-.8*min(1.,s)*step(.5,a.z);gW=mix(gW,.2,k.b);}
        diffuseColor.rgb=c;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(roughness+(gW-.45)*.5*(.35+.65*uTop),.18,1.);');
  };
  m.customProgramCacheKey = () => 'benchwood'; return m;
}
const metal = (color, rough = .35) => new THREE.MeshStandardMaterial({ color, metalness: 1, roughness: rough });
const paint = (color, rough = .5) => new THREE.MeshStandardMaterial({ color, roughness: rough });

// ---------- заготовки ----------
const slab = (pts, t, b = 1) => { const s = pts instanceof THREE.Shape ? pts : new THREE.Shape(pts.map(p => V2(...p))); return new THREE.ExtrudeGeometry(s, { depth: t - 2 * b, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: b < 1 ? 1 : 2, curveSegments: 20 }).translate(0, 0, b); };
const rect = (w, h, r = 0) => { const s = new THREE.Shape(), x = -w / 2, y = -h / 2; if (!r) { s.moveTo(x, y).lineTo(-x, y).lineTo(-x, -y).lineTo(x, -y).closePath(); return s; } s.moveTo(x + r, y).lineTo(-x - r, y).absarc(-x - r, y + r, r, -PI / 2, 0).lineTo(-x, -y - r).absarc(-x - r, -y - r, r, 0, PI / 2).lineTo(x + r, -y).absarc(x + r, -y - r, r, PI / 2, PI).lineTo(x, y + r).absarc(x + r, y + r, r, PI, PI * 1.5); return s; };
/** Брусок: середина низа в нуле */
const box = (w, d, h, b = 1.5, r = 0) => slab(rect(w, d, r), h, b);
const stand = g => g.rotateX(PI / 2);      // плоскость рисунка становится вертикальной: y → z
const cyl = (r, h, r2 = r, n = 28) => new THREE.CylinderGeometry(r2, r, h, n).rotateX(PI / 2).translate(0, 0, h / 2);
const turn = (pts, n = 40) => new THREE.LatheGeometry(pts.map(p => V2(...p)), n).rotateX(PI / 2);      // точёная: [радиус, высота]
const along = (g, a, b) => { const d = V3(...b).sub(V3(...a)), q = new THREE.Quaternion().setFromUnitVectors(V3(0, 0, 1), d.clone().normalize()); return g.applyQuaternion(q).translate(...a); };
const rod = (a, b, r, n = 14) => along(cyl(r, V3(...a).distanceTo(V3(...b)), r, n), a, b);
const bent = (pts, r, n = 60) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => V3(...p))), n, r, 6);
const spring = (a, b, r, w, turns) => { const L = V3(...a).distanceTo(V3(...b)), P = []; for (let i = 0; i <= turns * 7; i++) { const t = i / (turns * 7), f = t * turns * 2 * PI; P.push(V3(Math.cos(f) * r, Math.sin(f) * r, t * L)); } return along(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P), turns * 7, w, 4), a, b); };
/** Винт с резьбой */
const screw = (a, b, r, pitch = 3.5) => { const L = V3(...a).distanceTo(V3(...b)), n = Math.ceil(L / pitch) * 2, P = []; for (let i = 0; i <= n; i++) P.push([r - (i % 2) * r * .2, i / n * L]); return along(turn([[0, 0], ...P, [0, L]], r < 5 ? 8 : r < 10 ? 12 : 18), a, b); };

/** Склеить сетки с одним материалом: рисовать их по одной дорого. Координаты остаются в осях группы */
function weld(list) {
  const sets = new Map(), v = V3(); for (const m of list) { const k = m.material.uuid + m.castShadow; if (!sets.has(k)) sets.set(k, []); sets.get(k).push(m); }
  return [...sets.values()].map(own => {
    if (own.length === 1) return own[0];
    let n = 0, t = 0; for (const { geometry: g } of own) { n += g.attributes.position.count; t += g.index ? g.index.count : g.attributes.position.count; }
    const P = new Float32Array(n * 3), N = new Float32Array(n * 3), I = new Uint32Array(t), K = new THREE.Matrix3(); let a = 0, b = 0;
    for (const m of own) {
      m.updateMatrix(); K.getNormalMatrix(m.matrix); const { position: p, normal: q } = m.geometry.attributes, x = m.geometry.index;
      for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(m.matrix).toArray(P, (a + i) * 3); v.fromBufferAttribute(q, i).applyMatrix3(K).normalize().toArray(N, (a + i) * 3); }
      if (x) for (let i = 0; i < x.count; i++) I[b++] = a + x.getX(i); else for (let i = 0; i < p.count; i++) I[b++] = a + i;
      a += p.count; m.geometry.dispose();
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setIndex(new THREE.BufferAttribute(I, 1));
    const o = new THREE.Mesh(g, own[0].material); o.castShadow = own[0].castShadow; o.receiveShadow = true; return o;
  });
}
/** Вогнутость чаши под декой, координаты модели гитары */
const DISH = (x, y) => Math.max(0, x - 590) ** 2 / 7620 + y * y / 15240 * THREE.MathUtils.smoothstep(x, 520, 600);

// Где лежит ручной инструмент: [на компьютере, на телефоне], каждый раз x, y, поворот. Коврик только для гитары. Порядок как в #pad
const PLACES = [[[105, 700, 1.52]], [[-130, 530, .03]], [[-170, 625, .02]], [[-815, -450, -1.55], [549, -480, -1.53]], [[-769, -454, -1.57], [596, -484, -1.56]], [[-723, -460, -1.6]], [], [[-655, -570, 1.45]]];

export class Workshop extends THREE.Group {
  /** shade — мягкая тень от деталей на столе, mid и size — какой прямоугольник стола она покрывает, outline — контур корпуса для станка */
  constructor({ shade, mid, turn, size, outline }) {
    super(); this.solid = []; this.outline = outline;
    this.M = {
      beech: wood({ size: 760, tint: '#8f7761', sat: .5, rough: .55 }), beechY: wood({ size: 760, grain: 1, tint: '#7f6a57', sat: .5, rough: .55 }), beechZ: wood({ size: 500, grain: 2, tint: '#33271c', sat: .5, rough: .8 }), deepwood: new THREE.MeshBasicMaterial({ color: '#0b0705' }), low: wood({ size: 760, tint: '#33271c', sat: .6, rough: .6 }),
      birch: wood({ map: 'maple', size: 620, tint: '#b39e84', sat: .66, ply: 1.5, plyAxis: 1, rough: .55 }), birchFlat: wood({ map: 'maple', size: 620, tint: '#b39e84', sat: .66, ply: 1.5, plyAxis: 2, rough: .55 }),
      maple: wood({ map: 'maple', size: 420, tint: '#d6bd9b', sat: .72, rough: .42 }), mapleY: wood({ map: 'maple', size: 420, grain: 1, tint: '#d6bd9b', sat: .72, rough: .42 }), spruce: wood({ map: 'maple', size: 420, tint: '#ffe2b0', rough: .55 }), cedar: wood({ map: 'maple', size: 420, tint: '#c99a63', rough: .6 }), glass: paint('#d8c8a4', .4), rose: wood({ size: 320, grain: 0, tint: '#8f4a2e', rough: .38 }), dark: wood({ size: 320, grain: 0, tint: '#4a2a1c', rough: .35 }),
      steel: metal('#d6d8db', .36), worn: metal('#7f8184', .5), iron: metal('#3a3b3d', .55), brass: metal('#c89a4e', .28), alu: metal('#dfe1e4', .46), blue: metal('#3c4047', .3),
      red: paint('#6a1a14', .38), black: paint('#151515', .5), rubber: paint('#1d1b1a', .85), cork: paint('#b98e5c', .95), felt: paint('#3a2f28', 1), white: paint('#e6e0d2', .5), green: paint('#3b4a3a', .9), paper: paint('#6b4636', 1), grit: paint('#4b3a31', 1), grey: paint('#8d949b', .55),
    };
    const marks = this.#marks(); this.M.top = wood({ size: 760, lam: 52, lamAxis: 1, tint: '#9f8770', sat: .5, rough: .5, top: { shade, mid, turn, size, marks } });
    this.near = this.#group(0, 0, 0, () => this.#bench(BENCH)); this.deep = this.#group(0, 0, 0, () => this.#bench(DEEP)); this.#tools(); this.loaded = fetchAll();
  }
  #add(g, m, x = 0, y = 0, z = 0, r = 0, cast = true) { const o = new THREE.Mesh(g, this.M[m] || m); o.position.set(x, y, z); o.rotation.z = r; o.castShadow = cast; o.receiveShadow = true; (this.at || this).add(o); if (cast) this.solid.push(o); return o; }
  /** Телефон: стол глубже, инструмента меньше, тиски мешали бы брать детали */
  tall(on) {
    this.small = on; for (const g of this.children) if (g.isGroup) g.visible = g !== this.prop && (!on || [this.mat, this.rest, this.go, this.bend].includes(g)); this.near.visible = !on; this.deep.visible = on;
    this.go.position.set(on ? -418 : -745, on ? 790 : 660, 0); this.bend.position.set(on ? 372 : 605, on ? 850 : 715, 0);
    this.#lay(false);
    this.hand.forEach((g, i) => { const p = PLACES[i]?.[+on]; g.visible = !!p; if (p) { g.position.set(p[0], p[1], 1); g.rotation.z = p[2]; } });
    this.solid.forEach(m => { if (m.parent !== this) m.visible = m.parent.visible; });
  }
  /** Место коврика. На телефоне он переезжает под собранную гитару, которая лежит к зрителю нижним краем */
  #lay(whole) { const m = this.mat, t = this.small && whole; m.rotation.z = t ? PI / 2 : 0; m.position.set(t ? 0 : this.small ? -23 : -45, t ? 60 : this.small ? -580 : -590, 0); m.scale.x = t ? .62 : this.small ? .85 : .9; }
  /** on — пока собирают гитару, подставка с коврика убрана. whole — гитара собрана и лежит посреди стола */
  clear(on, whole) { this.#lay(whole); if (this.rest) { this.rest.visible = !on; this.rest.children.forEach(m => { m.visible = !on; }); } }
  #group(x, y, r, fn, z = 0) { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.z = r; this.add(g); const at = this.at; this.at = g; fn(g); this.#weld(g, [...g.children]); this.at = at; return g; }
  #weld(g, list) { const done = weld(list); for (const m of list) if (!done.includes(m)) { g.remove(m); const i = this.solid.indexOf(m); if (i >= 0) this.solid.splice(i, 1); } for (const m of done) if (m.parent !== g) { g.add(m); if (m.castShadow) this.solid.push(m); } }
  /** Следы работы: порезы, вмятины, капли клея и круги от банок */
  #marks() {
    const c = document.createElement('canvas'), k = Math.min(innerWidth, innerHeight) < 600 ? .5 : .75; c.width = 4096 * k; c.height = 3600 * k; const g = c.getContext('2d'); g.scale(k, k); g.fillStyle = '#000'; g.fillRect(0, 0, 4096, 3600); g.globalCompositeOperation = 'lighter'; const X = () => rnd(4096), Y = () => rnd(3600);
    for (let i = 0; i < 520; i++) { const x = X(), y = Y(), a = rnd(-.5, .5) + (rnd() < .35 ? PI / 2 : 0), l = rnd(14, 190); g.strokeStyle = `rgb(${rnd(40, 170) | 0} 0 0)`; g.lineWidth = rnd(.5, 1.7); g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * l / 2 + rnd(-4, 4), y + Math.sin(a) * l / 2 + rnd(-4, 4), x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
    for (let i = 0; i < 420; i++) { g.fillStyle = `rgb(${rnd(50, 190) | 0} 0 0)`; g.beginPath(); g.ellipse(X(), Y(), rnd(1, 4), rnd(1, 3), rnd(3), 0, 7); g.fill(); }
    for (let i = 0; i < 60; i++) { const x = X(), y = Y(), n = rnd(2, 6); for (let k = 0; k < n; k++) { g.fillStyle = `rgb(0 ${rnd(60, 190) | 0} 200)`; g.beginPath(); g.ellipse(x + rnd(-20, 20), y + rnd(-14, 14), rnd(2, 9), rnd(2, 7), rnd(3), 0, 7); g.fill(); } }
    for (let i = 0; i < 7; i++) { const x = X(), y = Y(), r = rnd(45, 62); g.strokeStyle = 'rgb(70 0 60)'; g.lineWidth = rnd(3, 6); g.beginPath(); g.arc(x, y, r, rnd(6), rnd(6) + 4); g.stroke(); }
    for (let i = 0; i < 26; i++) { const x = X(), y = Y(), r = rnd(90, 420), q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `rgb(${rnd(20, 62) | 0} 0 0)`); q.addColorStop(1, 'rgb(0 0 0 / 0)'); g.fillStyle = q; g.fillRect(x - r, y - r, 2 * r, 2 * r); }
    const t = new THREE.CanvasTexture(c); t.anisotropy = 8; return t;
  }
  #bench({ x0, x1, y0, y1, h, fx }) {
    const W = x1 - x0, D = y1 - y0, cap = 78, cy = (y0 + y1) / 2;
    const top = new THREE.Shape(); top.moveTo(x0 + cap, y0).lineTo(x1 - cap, y0).lineTo(x1 - cap, y1).lineTo(x0 + cap, y1).closePath(); const g = slab(top, h, 3.5).translate(0, 0, -h); this.top = this.#add(g, 'top', 0, 0, 0, 0, false); this.top.castShadow = true;
    for (const s of [-1, 1]) { this.#add(box(cap - 1, D + 8, h + 1, 4), 'beechY', s * (W / 2 - cap / 2), cy, -h, 0, false); for (const y of [y0 + 120, cy, y1 - 120]) this.#add(cyl(9, 1.2), 'rose', s * (W / 2 - cap / 2), y, .6, 0, false); }
    // царга, ноги и нижняя балка: они уходят в темноту под столом
    this.#add(box(W - 260, 40, 130, 3), 'low', 0, y0 + 70, -h - 130, 0, false); this.#add(box(W - 300, 60, 120, 3), 'deepwood', 0, y0 + 120, -720, 0, false);
    for (const s of [-1, 1]) for (const y of [y0 + 110, y1 - 110]) this.#add(box(110, 110, 780, 4), 'beechZ', s * (W / 2 - 220), y, -h - 780, 0, false);
    const hole = new THREE.MeshBasicMaterial({ color: '#070402' }), edge = new THREE.MeshStandardMaterial({ color: '#4a2c17', roughness: .8 }); for (let x = x0 + 190; x < x1 - 150; x += 128) { const m = new THREE.Mesh(new THREE.CircleGeometry(9.5, 28), hole); m.position.set(x, y0 + 72, .25); this.at.add(m); const e = new THREE.Mesh(new THREE.RingGeometry(9.2, 10.8, 32), edge); e.position.set(x, y0 + 72, .3); this.at.add(e); }
    // передние тиски с деревянной губкой: утоплены заподлицо со столом
    this.#add(box(350, 62, 130, 7, 10), 'beech', fx, y0 - 66, -132, 0, true); for (const s of [-1, 1]) this.#add(rod([fx + s * 130, y0 - 40, -95], [fx + s * 130, y0 + 20, -95], 13), 'steel'); this.#add(screw([fx, y0 - 190, -95], [fx, y0, -95], 15, 7), 'worn'); this.#add(rod([fx, y0 - 205, -95], [fx, y0 - 97, -95], 24), 'iron'); this.#add(rod([fx - 130, y0 - 180, -128], [fx + 130, y0 - 180, -62], 10), 'beech'); for (const s of [-1, 1]) this.#add(new THREE.SphereGeometry(15, 20, 14), 'beech', fx + s * 130, y0 - 180, -95 + s * 33);
  }
  // ---------- инструмент ----------
  #tools() {
    this.bend = this.#bender(605, 715, -.04); this.#gobar(-745, 660, .02); this.#vise(-985, -440, 1.62); this.#pad(-45, -590);
    for (let i = 0; i < 6; i++) this.#spool(-255 + (i % 3) * 68 + rnd(-5, 5), 730 + Math.floor(i / 3) * 70 + rnd(-5, 5), i);
    this.#bridgeClamp(800, -560, .5); this.#plane(935, -235, 1.1, 1); this.#chips();
  }
  /** Станок для гибки обечаек: фанерные формы, прижим талии с винтом, стальные ленты, пружины */
  #bender(x, y, r) {
    return this.#group(x, y, r, () => {
      const O = this.outline, P = O.filter(p => p[1] >= 0).sort((a, b) => a[0] - b[0]), x0 = P[0][0], x1 = P.at(-1)[0], L = x1 - x0, hump = P.map(([a, b]) => [a - x0 - L / 2, b + 62]), form = [[-L / 2, 0], [L / 2, 0], ...hump.slice().reverse()];
      this.#add(box(860, 130, 18, 1), 'birchFlat', 0, 0);
      for (const d of [-44, -22, 0, 22, 44]) this.#add(stand(slab(form, 15, .6)), 'birch', 0, d + 7.5, 18);
      for (const s of [-1, 1]) { const c = [[-L / 2 + 30, 0], [L / 2 - 30, 0], [L / 2 - 30, 150], [L / 2 - 60, 176], [-L / 2 + 70, 176], [-L / 2 + 30, 140]]; this.#add(stand(slab(c, 17, 1)), 'birch', 0, s * 66 + 8.5, 18); for (const a of [-170, -20, 150]) this.#add(new THREE.SphereGeometry(6, 14, 10), 'black', a, s * 76, 52); }
      // обечайка между стальными лентами
      for (const [o, m, w] of [[1.2, 'blue', 128], [4.2, 'rose', 118], [7.2, 'blue', 128]]) { const a = hump.map(([u, v]) => V2(u, v)), N = a.map((p, i) => { const q = a[Math.max(0, i - 1)], e = a[Math.min(a.length - 1, i + 1)], n = V2(-(e.y - q.y), e.x - q.x).normalize(); return n; }); const t = m === 'rose' ? 2.4 : .6, up = a.map((p, i) => [p.x + N[i].x * (o + t), p.y + N[i].y * (o + t)]), lo = a.map((p, i) => [p.x + N[i].x * o, p.y + N[i].y * o]).reverse(); this.#add(stand(slab([...up, ...lo], w, .2)), m, 0, w / 2, 18); }
      // стойка из профиля, прижим талии и винт с ручкой
      const waist = hump.reduce((m, p) => p[0] > -60 && p[0] < 110 && p[1] < m[1] ? p : m, [0, 999]), wx = waist[0], wz = waist[1] + 18;
      this.#add(box(60, 34, 500, 2), 'alu', wx, 92); for (const s of [-1, 1]) this.#add(box(5, 2, 480, .3), 'iron', wx + s * 14, 74, 10);
      this.#add(box(74, 150, 62, 3), 'alu', wx, 40, 440); const caul = [[-62, 0], [-40, -17], [-15, -25], [15, -25], [40, -17], [62, 0], [62, 120], [-62, 120]]; for (const d of [-44, -22, 0, 22, 44]) this.#add(stand(slab(caul, 15, .6)), 'birch', wx, d + 7.5, wz + 34); for (const s of [-1, 1]) this.#add(stand(slab(rect(104, 84), 15, 1)), 'birch', wx, s * 60 + 7.5, wz + 100);
      this.#add(screw([wx, 0, wz + 150], [wx, 0, 570], 9, 5), 'steel'); this.#add(rod([wx, 0, 562], [wx + 86, 0, 570], 7), 'iron'); this.#add(turn([[0, 0], [9, 2], [12, 22], [11, 48], [7, 62], [0, 64]], 24), 'black', wx + 84, 0, 570);
      for (const s of [-1, 1]) { this.#add(box(40, 156, 46, 4, 6), 'maple', s * (L / 2 + 16), 0, 96); this.#add(spring([s * (L / 2 + 10), -88, 118], [s * 60, -88, 78], 7, 1.3, 46), 'steel'); this.#add(new THREE.TorusGeometry(15, 1.8, 10, 30).rotateX(PI / 2), 'steel', s * 42, -88, 76); }
      // блок с регулятором нагрева
      this.#add(box(150, 70, 80, 3, 5), 'grey', wx - 130, 60, 470); this.#add(box(50, 2, 34, .4), 'black', wx - 105, 24, 492); const led = new THREE.Mesh(new THREE.PlaneGeometry(30, 9).rotateX(PI / 2), new THREE.MeshBasicMaterial({ color: '#ff5a2a' })); led.position.set(wx - 105, 22.5, 514); this.at.add(led);
    });
  }
  /** Go-bar дека: между двумя щитами гнутые рейки прижимают пружины к верхней деке, пока сохнет клей. Дека лежит изнанкой вверх в вогнутой чаше */
  #gobar(x, y, r) {
    this.go = this.#group(x, y, r, () => {
      const W = 620, D = 450, H = 430; this.#add(box(W, D, 34, 1.5), 'birchFlat'); this.#add(box(W, D, 26, 1.5), 'birchFlat', 0, 0, H);
      for (const a of [-1, 1]) for (const b of [-1, 1]) { const u = a * (W / 2 - 22), v = b * (D / 2 - 18); this.#add(cyl(11, H - 34), 'alu', u, v, 34); this.#add(cyl(5, 24), 'steel', u, v, H + 26); this.#add(cyl(11, 8, 11, 6), 'steel', u, v, H + 27); }
      const rim = rect(W - 70, D - 24, 60); rim.holes.push(new THREE.Path(rect(W - 96, D - 50, 48).getPoints(12))); this.#add(slab(rim, 35), 'maple', 0, 0, 34);
      const dish = new THREE.PlaneGeometry(W - 90, D - 44, 40, 24), p = dish.attributes.position; for (let i = 0; i < p.count; i++) { const a = p.getX(i), b = p.getY(i), u = Math.abs(a) - (W / 2 - 93), v = Math.abs(b) - (D / 2 - 70); if (u > 0 && v > 0) { const k = Math.min(1, 48 / Math.hypot(u, v)); p.setXY(i, Math.sign(a) * (W / 2 - 93 + u * k), Math.sign(b) * (D / 2 - 70 + v * k)); } p.setZ(i, DISH(600 - p.getX(i), p.getY(i)) - .6); } dish.computeVertexNormals(); this.#add(dish, 'paper', 0, 0, 61, 0, false);
    });
  }
  /** Кладёт в go-bar деку и пружины из самой модели гитары: геометрия общая, второй раз не загружается */
  glue(meshes) {
    if (this.glued || !this.go) return; const get = n => meshes.find(m => m.name === n), B = ['UTB', 'XBrace1', 'XBrace2', 'ToneBar1', 'ToneBar2', 'Finger1B', 'Finger1T', 'Finger2B', 'Finger2T', 'RosetteB', 'RosetteT', 'BridgePlate', 'PadB', 'PadT'].map(get), top = get('Top'); if (!top || B.includes(undefined)) return;
    this.glued = true; this.at = this.go; const put = (m, w) => { const o = this.#add(m.geometry, w, 600, 0, 61); o.rotation.set(0, PI, 0); return o; }; put(top, 'cedar');
    const ray = new THREE.Raycaster(), at = (o, x, y) => { ray.set(V3(x, y, -60), V3(0, 0, 1)); const raw = new THREE.Mesh(o.geometry, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })); return ray.intersectObject(raw)[0]?.point.z; };
    const bows = [], add = (...a) => bows.push(this.#add(...a));
    // рейки вдоль каждой пружины: [пружина, доли длины]
    const bars = { UTB: [.12, .37, .63, .88], XBrace1: [.1, .3, .7, .9], XBrace2: [.1, .3, .5, .7, .9], ToneBar1: [.15, .5, .85], ToneBar2: [.15, .5, .85], Finger1B: [.5], Finger1T: [.5], Finger2B: [.5], Finger2T: [.5], RosetteB: [.5], RosetteT: [.5], BridgePlate: [.4, .6] };
    for (const m of B) {
      const o = put(m, 'spruce'), P = m.geometry.attributes.position, b = new THREE.Box3().setFromBufferAttribute(P), c = b.getCenter(V3(0, 0, 0)); let k = 0; for (let i = 0; i < P.count; i++) k += (P.getX(i) - c.x) * (P.getY(i) - c.y);
      const along = b.max.x - b.min.x < 12 || m.name === 'BridgePlate' ? 0 : Math.sign(k), d = along ? 4 : 0;
      for (const t of bars[m.name] || []) {
        const x0 = along ? b.min.x + d + (b.max.x - b.min.x - 2 * d) * t : c.x, y = along < 0 ? b.max.y - d - (b.max.y - b.min.y - 2 * d) * t : b.min.y + d + (b.max.y - b.min.y - 2 * d) * t; let best = null;
        for (let q = -14; q <= 14; q++) { const z = at(o, x0 + q, y); if (z !== undefined && (!best || z < best[1] - .05)) best = [x0 + q, z, q]; } if (!best) continue;
        const a = 600 - best[0], h = 61 - best[1], k = (26 + rnd(14)) * (a < 0 ? -1 : 1), q = rnd(-10, 10), H = 430; add(bent([[a, y, h + 4], [a + k * .75, y + q * .7, h + (H - h) * .25], [a + k, y + q, (H + h) / 2], [a + k * .75, y + q * .7, h + (H - h) * .75], [a, y, H - 2]], 2.9, 14), 'glass'); add(cyl(4.6, 15, 4.6, 14), 'black', a, y, h); add(cyl(4.6, 14, 4.6, 14), 'black', a, y, H - 14);
      }
    }
    this.at = null; this.#weld(this.go, bows); if (this.small) this.tall(true);
  }
  /** Поворотные гитарные тиски: чугунные башни, деревянные губки с мягкой накладкой, маховик */
  #vise(x, y, r) {
    this.grip = this.#group(x, y, r, () => {
      this.#add(turn([[0, 0], [78, 0], [80, 6], [76, 16], [58, 22], [54, 52], [0, 52]]), 'red'); for (let i = 0; i < 4; i++) this.#add(cyl(7, 6, 7, 6), 'steel', Math.cos(i * PI / 2 + .6) * 67, Math.sin(i * PI / 2 + .6) * 67, 15);
      for (const s of [-1, 1]) this.#add(box(390, 9, 42, 1), 'black', -40, s * 38, 52); this.#add(screw([-230, 0, 72], [150, 0, 72], 9, 5), 'steel');
      const tower = (tx, s) => { this.#add(box(96, 66, 48, 5, 8), 'red', tx, 0, 50); this.#add(turn([[0, 0], [44, 0], [44, 34], [39, 40], [39, 66], [35, 74], [20, 78], [0, 78]]), 'red', tx, 0, 96); this.#add(cyl(9, 16), 'steel', tx, 0, 172); this.#add(cyl(13, 9, 13, 6), 'steel', tx, 0, 174);
        this.#add(box(16, 92, 70, 5, 4), 'red', tx + s * 42, 0, 104); this.#add(box(21, 168, 84, 8, 7), 'mapleY', tx + s * 60, 0, 98); this.#add(box(8, 166, 82, 2), 'rubber', tx + s * 74, 0, 99); };
      tower(70, -1); tower(-150, 1);
      this.#add(new THREE.TorusGeometry(54, 9, 16, 48).rotateY(PI / 2), 'red', -256, 0, 72); for (const a of [0, 1, 2]) this.#add(rod([-256, 0, 72], [-256, Math.cos(a * 2.094) * 50, 72 + Math.sin(a * 2.094) * 50], 7), 'red'); this.#add(rod([-272, 0, 72], [-226, 0, 72], 17), 'red'); this.#add(rod([-262, 40, 106], [-334, 40, 106], 11), 'black');
    });
  }
  /** Подставка поднимается к грифу, k — на какую долю */
  raise(k) { if (this.prop) this.prop.scale.z = Math.min(1, Math.max(.05, k)); }
  /** Подставка под гриф: встаёт под него, когда гриф уже на гитаре. Держит за шейку, голова висит свободно. H — место гитары */
  hold(H, meshes) { if (H) this.#support('prop', H, meshes); else if (this.prop) { this.prop.visible = false; this.prop.children.forEach(m => { m.visible = false; }); } }
  /** Такая же ждёт гитару на коврике */
  ready(H, meshes) { this.#support('rest', H, meshes); }
  #support(key, H, meshes) {
    const X = 105, neck = meshes.find(m => m.name === 'Neck' && m.userData.used) || meshes.find(m => m.name === 'Neck'), raw = new THREE.Mesh(neck.geometry, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })), ray = new THREE.Raycaster(V3(X, 0, -200), V3(0, 0, 1)), z = ray.intersectObject(raw)[0].point.z;
    this.updateWorldMatrix(true, false); const at = V3(X, 0, z).applyQuaternion(H.q).add(H.p), M = this.parent.parent.parent.matrixWorld, p = this.worldToLocal(at.applyMatrix4(M)), h = p.z - 2.5;
    this[key] ??= this.#group(0, 0, 0, () => {
      const arc = [-32, -24, -16, -8, 0, 8, 16, 24, 32].map(y => [y, h + y * y / 46]), up = arc.map(([y, v]) => [y, v + 2.5]);
      this.#add(stand(slab([[-62, 0], [62, 0], [62, 16], [44, h + 22], [32, h + 22.3], ...arc.slice().reverse(), [-32, h + 22.3], [-44, h + 22], [-62, 16]], 74, 2)), 'maple', 0, 37, 0); this.#add(stand(slab([...arc, ...up.slice().reverse()], 76, .3)), 'cork', 0, 38, 0);
    });
    const g = this[key]; g.scale.z = 1; g.position.set(p.x, p.y, 0); g.rotation.z = Math.PI / 2; g.visible = true; g.children.forEach(m => { m.visible = true; });
  }
  /** Кожаный коврик, на котором собирают гитару, подставка под гриф и мелкий инструмент */
  #pad(x, y) {
    const from = this.children.length + 1;
    this.mat = this.#group(x, y, 0, () => {
      const leather = new THREE.MeshStandardMaterial({ color: '#8a7563', map: tex('leather'), normalMap: tex('leather-n'), roughness: .72 }); for (const t of [leather.map, leather.normalMap]) { t.repeat.set(1 / 420, 1 / 420); }
      this.#add(slab(rect(1240, 384, 16), 5, 1.6), leather, 0, 0, 0, 0, true);
      // ладовый молоток: латунный боёк и ореховая ручка
      this.#group(x - 420, y + 20, .28, () => { this.#add(rod([-150, 0, 20], [112, 0, 20], 9), 'beech'); this.#add(turn([[0, 0], [9, 2], [13, 30], [14, 80], [9, 120], [0, 122]].map(([a, b]) => [a, b]), 24).rotateY(PI / 2), 'dark', -210, 0, 19); this.#add(rod([118, -38, 20], [118, 34, 20], 15), 'brass'); this.#add(rod([118, 34, 20], [118, 44, 20], 13), 'white'); this.#add(rod([118, -52, 20], [118, -38, 20], 12), 'brass'); }, 5);
      // ладовая пила
      this.#group(x - 20, y + 68, -.06, () => { this.#add(stand(slab([[-150, 0], [150, 0], [150, 46], [-150, 52]], .9, .2)), 'steel', 0, 0, 6); this.#add(box(304, 7, 12, 1.5), 'brass', 0, 0, 50); this.#add(stand(slab([[-262, 4], [-150, 12], [-150, 46], [-262, 40], [-274, 24]], 22, 5)), 'rose', 0, 11, 6); }, 5).rotation.set(1.35, 0, 0, 'ZXY');
      // радиусный брусок для шлифовки накладки
      this.#group(x + 90, y - 62, .03, () => { this.#add(box(360, 54, 26, 3), 'maple'); this.#add(box(356, 52, 1.6, .3), 'paper', 0, 0, -1); this.#add(box(300, 22, 9, 3, 8), 'dark', 0, 0, 25); }, 6);
      // стамески
      [[16, 0], [10, 1], [6, 2]].forEach(([w, i]) => this.#group(x + 330 + i * 46, y + 118 - i * 6, -1.5 - i * .04, () => { this.#add(slab([[0, -w / 2], [118, -w / 2], [118, w / 2], [0, w / 2]], 3, .5), 'steel', 0, 0, 8); this.#add(rod([118, 0, 10], [142, 0, 10], 4), 'steel'); this.#add(turn([[0, 0], [8, 0], [9, 8], [8, 14], [12, 40], [13, 80], [10, 104], [0, 108]], 26).rotateY(PI / 2), 'rose', 142, 0, 12); this.#add(rod([141, 0, 12], [151, 0, 12], 9.5), 'brass'); }, 4));
      // стальная линейка и карандаш
      this.#group(x - 300, y - 92, -.02, () => { this.#add(box(460, 28, 1.3, .2), 'steel'); const ink = new THREE.MeshBasicMaterial({ color: '#1a1a1a' }); for (let i = 0; i <= 45; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(.7, i % 5 ? 6 : 11), ink); m.position.set(-225 + i * 10, -14 + (i % 5 ? 3 : 5.5), 1.5); this.at.add(m); } }, 5);
      this.#group(x - 190, y - 52, .16, () => { this.#add(rod([-80, 0, 4], [78, 0, 4], 3.8, 6), 'red'); this.#add(along(cyl(3.8, 16, .6, 6), [78, 0, 4], [94, 0, 4]), 'maple'); this.#add(along(cyl(.9, 4, .2, 6), [91, 0, 4], [95, 0, 4]), 'black'); }, 5);
    }); this.hand = this.children.slice(from - 1).filter(o => o.isGroup && o !== this.mat);
  }
  /** Катушечная струбцина: две деревянные шайбы с пробкой на шпильке */
  #spool(x, y, i) { const h = 128; this.#group(x, y, rnd(6), () => { this.#add(turn([[0, 0], [21, 0], [23, 3], [23, 24], [21, 27], [0, 27]]), 'maple', 0, 0, 9); this.#add(cyl(20, 3), 'cork', 0, 0, 36); this.#add(cyl(8, 9, 8, 6), 'steel'); this.#add(screw([0, 0, 2], [0, 0, h + 34], 3.4, 2.6), 'steel'); const z = 74 + i % 4 * 9; this.#add(cyl(20, 3), 'cork', 0, 0, z); this.#add(turn([[0, 0], [21, 0], [23, 3], [23, 24], [21, 27], [0, 27]]), 'maple', 0, 0, z + 3); this.#add(cyl(6, 8), 'steel', 0, 0, z + 30); for (const s of [-1, 1]) { const w = this.#add(new THREE.SphereGeometry(8, 14, 10).scale(1.1, .3, .9), 'steel', s * 12, 0, z + 38); w.rotation.y = -s * .5; } }); }
  /** Струбцина для бриджа: через розетку */
  #bridgeClamp(x, y, r) { this.#group(x, y, r, () => { const s = new THREE.Shape([[-130, -50], [-92, -84], [110, -66], [110, -38], [-60, -46], [-84, -22], [-84, 22], [-60, 46], [110, 38], [110, 66], [-92, 84], [-130, 50]].map(p => V2(...p))); this.#add(slab(s, 24, 3), 'alu'); this.#add(screw([92, 96, 12], [92, -26, 12], 5.5, 3), 'steel'); this.#add(along(turn([[0, 0], [22, 0], [24, 4], [24, 16], [20, 20], [0, 20]], 9), [92, 92, 12], [92, 120, 12]), 'black'); this.#add(rod([92, -38, 12], [92, -24, 12], 8), 'white'); }); }
  /** Латунный рубанок, который держат пальцами */
  #plane(x, y, r, k) { this.#group(x, y, r, () => { const body = new THREE.Shape(); body.absellipse(0, 0, 44 * k, 19 * k, 0, 7); const h = new THREE.Path(); h.absellipse(3 * k, 0, 34 * k, 14 * k, 0, 7); body.holes.push(h); this.#add(slab(body, 22 * k, 1.5), 'brass'); const sole = new THREE.Shape(); sole.absellipse(0, 0, 43 * k, 18 * k, 0, 7); this.#add(slab(sole, 5 * k, .8), 'brass'); const b = this.#add(slab(rect(62 * k, 22 * k, 6 * k), 2.4 * k, .4), 'steel', 14 * k, 0, 20 * k); b.rotation.y = -.75; this.#add(rod([6 * k, -16 * k, 17 * k], [6 * k, 16 * k, 17 * k], 3 * k), 'steel'); const c = this.#add(cyl(8 * k, 7 * k), 'brass', 4 * k, 0, 22 * k); c.rotation.y = -.75; }); }
  /** Стружка от рубанка */
  #chips() { const m = wood({ map: 'maple', size: 200, tint: '#ffdca8', rough: .7 }); m.side = THREE.DoubleSide; this.#group(0, 0, 0, () => { for (let i = 0; i < 13; i++) { const n = 26, w = rnd(5, 13), turns = rnd(.8, 2.4), R = rnd(4, 10), P = [], I = []; for (let k = 0; k <= n; k++) { const t = k / n, a = t * turns * 2 * PI, q = R * (1 + t * .5); P.push(Math.cos(a) * q, t * 10, Math.sin(a) * q, Math.cos(a) * q, t * 10 + w, Math.sin(a) * q); if (k < n) I.push(2 * k, 2 * k + 1, 2 * k + 2, 2 * k + 1, 2 * k + 3, 2 * k + 2); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); this.#add(g, m, rnd(880, 1010), rnd(-370, -190), R * 1.4, rnd(6)); } }); }
}
