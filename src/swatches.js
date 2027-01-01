// Образцы рисует тот же шейдер, что и гитару: дощечка и деталь всегда совпадают.
import * as THREE from 'three';
import { createLook } from './materials.js';
import { studio } from './stage.js';

const cache = new Map();
/** Лак на образце: у глянцевого отражается окно с чётким краем, у матового ровная мягкая дымка */
function lacquer(g, W, H, matte) {
  const y = H / 2;
  if (matte) { const a = g.createRadialGradient(W * .56, y - 20, 0, W * .56, y - 20, W * .62); a.addColorStop(0, 'rgb(232 236 255 / .34)'); a.addColorStop(1, 'rgb(232 236 255 / .10)'); g.fillStyle = a; g.fillRect(0, 0, W, H); return; }
  const a = g.createLinearGradient(0, y - 110, 0, y + 110); a.addColorStop(0, 'rgb(240 245 255 / .85)'); a.addColorStop(1, 'rgb(240 245 255 / .35)'); g.fillStyle = a;
  for (const [x, w] of [[.46, .2], [.7, .07]]) { g.beginPath(); g.moveTo(W * (x + .16), 0); g.lineTo(W * (x + w + .16), 0); g.lineTo(W * (x + w - .16), H); g.lineTo(W * (x - .16), H); g.fill(); }
}
/** Дощечки 64 × 112 мм; для металла — шарик. k — во сколько раз крупнее, такие лежат под именем «порода@k».
 *  Их рисует рендер самой гитары (stage) её же программами: свой означал бы ещё одну сборку всех шейдеров */
export async function drawSwatches(stage, jobs, k = 1) {
  for (const [id, d] of jobs) if (d.kind === 'shot') cache.set(k > 1 ? id + '@' + k : id, d.src);
  const todo = jobs.map(([id, d]) => [k > 1 ? id + '@' + k : id, d]).filter(([id]) => !cache.has(id)); if (!todo.length) return cache;
  const W = 288 * k, H = 504 * k, scene = new THREE.Scene(), ready = [];
  await Promise.all(todo.map(async ([key, d], i) => { const metal = d.metal !== undefined, look = createLook('x', 'none', { mini: true }); try { await look.set(d.kind === 'wood' ? d : { ...d, matte: !metal }); ready.push({ i, key, d, metal, look }); } catch { /* образец останется пустым */ } }));
  // числом и видом источники те же, что у гитары, поэтому программы подходят; светит только первый
  const l = new THREE.DirectionalLight('#fff6ea', 2.2), dark = new THREE.SpotLight('#fff', 0, 0, .5, 1, 0); l.position.set(3, 5, 7); dark.castShadow = true; dark.shadow.mapSize.set(16, 16); scene.add(l, new THREE.DirectionalLight('#fff', 0), new THREE.HemisphereLight('#fff', '#fff', 0), dark, dark.target);
  const cam = new THREE.OrthographicCamera(-32, 32, 56, -56, 1, 400); cam.position.z = 200;
  const plank = new THREE.PlaneGeometry(112, 64).translate(-114, 32, 0), ball = new THREE.SphereGeometry(31, 64, 40), m = new THREE.Mesh(plank); scene.add(m); const done = [];
  stage.aside(W, H, r => {
    scene.environment = studio(r); scene.environmentIntensity = .7;
    for (const { key, d, metal, look } of ready.sort((a, b) => a.i - b.i)) {
      m.material = look.base; m.geometry = metal ? ball : plank; m.rotation.z = metal ? 0 : Math.PI / 2; m.position.set(metal ? 0 : 32, metal ? 0 : 114, 0);
      const h = metal ? W : H; r.setViewport(0, 0, W, h); cam.top = metal ? 32 : 56; cam.bottom = -cam.top; cam.updateProjectionMatrix();
      r.render(scene, cam); const c = document.createElement('canvas'); c.width = W; c.height = h; const g = c.getContext('2d'); g.drawImage(r.domElement, 0, H - h, W, h, 0, 0, W, h); if (d.finish !== undefined) { g.scale(k, k); lacquer(g, W / k, h / k, d.finish); } done.push([key, c]);
    }
    scene.environment.dispose(); dark.shadow.dispose();
  });
  for (const { d, look } of ready) { if (d.kind === 'wood') look.u.uMapA.value.dispose(); look.base.dispose(); look.hot.dispose(); }      // вырезки нужны только здесь, память видеокарты возвращаем plank.dispose(); ball.dispose();
  await Promise.all(done.map(async ([key, c]) => cache.set(key, URL.createObjectURL(await new Promise(ok => c.toBlob(ok))))));      // сжатие идёт в стороне от страницы
  return cache;
}
