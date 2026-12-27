/* 三山五园 · 四园三维舆图（试作）
 * 数据：window.SSWY_MAP_DATA（data.js，由 OSM / 高德 POI / 万方文献摘要生成）
 * 说明：地形为高程场推演、建筑为示意体量，非考古测绘。
 */
import * as THREE from '../demo/growth/vendor/three.module.js';
import { OrbitControls } from '../demo/growth/vendor/OrbitControls.js';
import { GLTFLoader } from './vendor/GLTFLoader.js';
import { mergeGeometries } from './utils/BufferGeometryUtils.js';
import { MeshoptDecoder } from './vendor/meshopt_decoder.module.js';

const DATA = window.SSWY_MAP_DATA;
if (!DATA || !DATA.gardens) {
  throw new Error('map3d data missing');
}
const stage = document.getElementById('stage');
const tabsEl = document.getElementById('garden-tabs');
const panel = {
  kicker: document.getElementById('panel-kicker'),
  title: document.getElementById('panel-title'),
  modern: document.getElementById('panel-modern'),
  summary: document.getElementById('panel-summary'),
  stats: document.getElementById('panel-stats'),
  lit: document.getElementById('panel-lit'),
};
const card = {
  root: document.getElementById('lm-card'),
  status: document.getElementById('lm-status'),
  name: document.getElementById('lm-name'),
  en: document.getElementById('lm-en'),
  note: document.getElementById('lm-note'),
  coord: document.getElementById('lm-coord'),
  src: document.getElementById('lm-src'),
  close: document.getElementById('lm-close'),
};
const btnRotate = document.getElementById('btn-rotate');
const btnLabels = document.getElementById('btn-labels');
const btnReset = document.getElementById('btn-reset');
const loadingEl = document.getElementById('loading');
const loadingText = document.getElementById('loading-text');
function setLoading(text) {
  if (!loadingEl) return;
  loadingEl.hidden = false;
  loadingEl.classList.remove('is-out');
  if (loadingText && text) loadingText.textContent = text;
}
function hideLoading() {
  if (!loadingEl) return;
  loadingEl.classList.add('is-out');
  setTimeout(() => { if (loadingEl.classList.contains('is-out')) loadingEl.hidden = true; }, 380);
}

const prefersReduced = typeof window.matchMedia === 'function'
  && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const ORDER = ['qingyiyuan', 'jingmingyuan', 'jingyiyuan', 'changchunyuan'];
const MODEL_FOR_ID = {
  foxiangge: 'foxiangge', paiyundian: 'paiyundian', shiqikongqiao: 'shiqikongqiao',
  donggongmen: 'donggongmen', donggongmen_xs: 'xiangshangate',
  yufengta: 'yufengta', yuquanbaotu: 'yuquanbaotu', dongyuemiao: 'temple',
  qinzhengdian: 'qinzhengdian', xiangshansi: 'xiangshansi', jianxinzhai: 'jianxinzhai',
  jiujingsanshi: 'jiujingsanshi', enmusi: 'enmusi', enyousi: 'enyousi', xihuayuan: 'xihuayuan',
};
const MODEL_SCALE = { default: 0.24, shiqikongqiao: 0.18, paiyundian: 0.14, xiangshansi: 0.19, donggongmen: 0.17, xiangshangate: 0.18, yuquanbaotu: 0.2, xihuayuan: 0.16, shanchumen: 0.36, jiujingsanshi: 0.21, qinzhengdian: 0.2, jianxinzhai: 0.17, temple: 0.17, enyousi: 0.34, enmusi: 0.34 };
const MODEL_ROT = {};
const RESTORE_FOR_ID = {
  foxiangge: 'foxiangge', paiyundian: 'paiyundian', shiqikongqiao: 'shiqikongqiao', donggongmen: 'donggongmen',
  yufengta: 'yufengta', yuquanbaotu: 'yuquanbaotu', dongyuemiao: 'temple',
  xiangshansi: 'xiangshansi', qinzhengdian: 'qinzhengdian', jianxinzhai: 'jianxinzhai', donggongmen_xs: 'xiangshangate',
  enyousi: 'enyousi', enmusi: 'enmusi', jiujingsanshi: 'jiujingsanshi', xihuayuan: 'xihuayuan',
};
const RESTORE_TIER = {
  foxiangge: 'B', paiyundian: 'B', shiqikongqiao: 'B', donggongmen: 'B', yufengta: 'B', yuquanbaotu: 'C', temple: 'C',
  xiangshansi: 'C', qinzhengdian: 'C', jianxinzhai: 'B', xiangshangate: 'B', enyousi: 'A', enmusi: 'A',
  jiujingsanshi: 'C', xihuayuan: 'C',
};
const gltfLoader = new GLTFLoader();
gltfLoader.setMeshoptDecoder(MeshoptDecoder);
const modelCache = new Map();
function decorateModel(root) {
  root.traverse((o) => {
    if (!o.isMesh) return;
    o.castShadow = true;
    o.receiveShadow = true;
    const mats = Array.isArray(o.material) ? o.material : [o.material];
    for (const m of mats) {
      if (!m || m.userData.__ribbed) continue;
      if (/roof|glaze|tile/i.test(m.name || '')) {
        m.userData.__ribbed = true;
        // 程序化瓦垄：沿 x 向的明暗条纹，远处自动淡出防摩尔纹
        m.onBeforeCompile = (shader) => {
          shader.vertexShader = shader.vertexShader
            .replace('#include <common>', '#include <common>\nvarying vec3 vTilePos;')
            .replace('#include <begin_vertex>', '#include <begin_vertex>\nvTilePos = position;');
          shader.fragmentShader = shader.fragmentShader
            .replace('#include <common>', '#include <common>\nvarying vec3 vTilePos;')
            .replace('#include <color_fragment>', `#include <color_fragment>
              float ribF = vTilePos.x * 7.5;
              float ribW = fwidth(ribF);
              float rib = sin(ribF) * 0.5 + 0.5;
              float ribMask = 1.0 - smoothstep(0.35, 1.0, ribW);
              diffuseColor.rgb *= mix(1.0, 0.80 + 0.20 * rib, ribMask * 0.7);
            `);
        };
        m.customProgramCacheKey = () => 'sswy-rib-' + m.name;
        m.needsUpdate = true;
      }
    }
  });
  return root;
}

function loadModel(name) {
  if (!modelCache.has(name)) {
    modelCache.set(name, gltfLoader.loadAsync(`./models/${name}.glb`).then((gltf) => decorateModel(gltf.scene)).catch((err) => {
      console.warn('[map3d] model load failed:', name, err);
      return null;
    }));
  }
  return modelCache.get(name);
}
async function loadModelsFor(g) {
  const names = new Set();
  for (const lm of g.landmarks || []) {
    const n = MODEL_FOR_ID[lm.id];
    if (n) names.add(n);
  }
  const pairs = await Promise.all([...names].map(async (n) => [n, await loadModel(n)]));
  const map = {};
  for (const [n, sc] of pairs) if (sc) map[n] = sc;
  return map;
}
const WATER_Y = 0.28;
const LAND_Y = 0.12;

const state = {
  gid: ORDER[0],
  g: null,
  renderer: null,
  scene: null,
  camera: null,
  controls: null,
  world: null,
  labels: [],
  waterLabels: [],
  autoRotate: !prefersReduced,
  showLabels: true,
  selected: null,
  center: new THREE.Vector3(),
  homePos: new THREE.Vector3(),
  homeTarget: new THREE.Vector3(),
  raf: 0,
  clock: new THREE.Clock(),
  models: {},
  buildToken: 0,
  sun: null,
  dem: null,
  wm: null,
  wmGid: null,
  pads: null,
  padsGid: null,
  treeMats: [],
  waterMats: [],
  pendingLm: null,
};

/* ---------------- 基础工具 ---------------- */
function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

function hash2(x, z) {
  const s = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453;
  return s - Math.floor(s);
}

/* ---------------- DEM 高程（AWS Terrain Tiles，PNG 16bit 编码） ---------------- */
const DEM_CACHE = new Map();
function loadDem(g) {
  if (!g.dem || !g.dem.url) return Promise.resolve(null);
  if (!DEM_CACHE.has(g.dem.url)) {
    DEM_CACHE.set(g.dem.url, new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        try {
          const n = g.dem.n;
          const cv = document.createElement('canvas');
          cv.width = n + 1; cv.height = n + 1;
          const cx = cv.getContext('2d', { willReadFrequently: true });
          cx.drawImage(img, 0, 0, n + 1, n + 1);
          const px = cx.getImageData(0, 0, n + 1, n + 1).data;
          const data = new Float32Array((n + 1) * (n + 1));
          const sc = g.dem.scale || 0.5;
          for (let i = 0; i < data.length; i++) data[i] = (px[i * 4] * 256 + px[i * 4 + 1]) * sc;
          resolve({ data, n });
        } catch (err) {
          console.warn('[map3d] dem decode failed', err);
          resolve(null);
        }
      };
      img.onerror = () => { console.warn('[map3d] dem load failed', g.dem.url); resolve(null); };
      img.src = g.dem.url;
    }));
  }
  return DEM_CACHE.get(g.dem.url);
}

function demElev(x, z) {
  const d = state.dem;
  if (!d) return null;
  const fx = clamp((x - d.minX) / (d.maxX - d.minX), 0, 1) * d.n;
  const fz = clamp((z - d.minZ) / (d.maxZ - d.minZ), 0, 1) * d.n;
  const i = Math.min(d.n - 1, Math.floor(fx));
  const j = Math.min(d.n - 1, Math.floor(fz));
  const tx = fx - i, tz = fz - j, w = d.n + 1;
  const a = d.data[j * w + i], b = d.data[j * w + i + 1];
  const c = d.data[(j + 1) * w + i], e = d.data[(j + 1) * w + i + 1];
  return a + (b - a) * tx + (c - a) * tz + (a - b - c + e) * tx * tz;
}

function baseHeightAt(g, x, z) {
  const el = demElev(x, z);
  if (el != null) {
    const dm = el - (g.baseElev ?? 48);
    const k = g.vexag ?? 1;
    // 低处（10 米以内）近真实比例，高处按 vexag 放大，避免平原被过度夸张
    return LAND_Y + (Math.max(0, Math.min(dm, 10)) + Math.max(0, dm - 10) * k) / 10;
  }
  let h = 0;
  const peaks = g.peaksLocal || [];
  for (const p of peaks) {
    const dx = (x - p.x) / p.rx;
    const dz = (z - p.z) / p.rz;
    const v = (p.top - g.baseElev) * Math.exp(-(dx * dx + dz * dz));
    if (v > h) h = v;
  }
  let rel = (h * (g.vexag || 1)) / 10;
  const n = Math.sin(x * 0.21 + z * 0.17) * 0.5 + Math.sin(x * 0.47 - z * 0.33) * 0.28 + (hash2(x * 0.73, z * 0.61) - 0.5) * 0.5;
  rel += Math.max(0, n) * Math.min(1.15, rel * 0.12 + 0.035);
  return LAND_Y + Math.max(0, rel);
}

function waterPolys(g) {
  if (!state.wm || state.wmGid !== g.id) {
    state.wm = (g.water || []).filter((w) => w.pts && w.pts.length > 2).map((w) => {
      const xs = w.pts.map((p) => p[0]);
      const zs = w.pts.map((p) => p[1]);
      return { pts: w.pts, minX: Math.min(...xs), maxX: Math.max(...xs), minZ: Math.min(...zs), maxZ: Math.max(...zs) };
    });
    state.wmGid = g.id;
  }
  return state.wm;
}

function segDist(x, z, a, b) {
  const dx = b[0] - a[0], dz = b[1] - a[1];
  const L2 = dx * dx + dz * dz;
  if (!L2) return Math.hypot(x - a[0], z - a[1]);
  const t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / L2, 0, 1);
  return Math.hypot(x - (a[0] + t * dx), z - (a[1] + t * dz));
}

// 湖底下挖 + 岸线过渡：避免山体高斯/真实地形盖住水面
function carvesWater(g, x, z, h) {
  const wy = g.waterLevel ?? WATER_Y;
  const band = g.shoreBand ?? 3.0;
  let out = h;
  for (const w of waterPolys(g)) {
    if (x < w.minX - band || x > w.maxX + band || z < w.minZ - band || z > w.maxZ + band) continue;
    if (pointInPoly(x, z, w.pts)) return Math.min(out, wy - 0.55);
    let d = Infinity;
    for (let i = 0, j = w.pts.length - 1; i < w.pts.length; j = i++) {
      const dd = segDist(x, z, w.pts[j], w.pts[i]);
      if (dd < d) d = dd;
    }
    const lim = wy - 0.05;
    if (d < band && out > lim) {
      const t = d / band;
      out = lim + (out - lim) * t * t * (3 - 2 * t);
    }
  }
  return out;
}

// 建筑基址整平：把建筑半径内的地形压平到台基高程，自然形成台地
function padsFor(g) {
  if (!state.pads || state.padsGid !== g.id) {
    const arr = [];
    for (const lm of g.landmarks || []) {
      const n = lm ? MODEL_FOR_ID[lm.id] : null;
      if (!lm || ['peak', 'water', 'bridge'].includes(lm.type) || (['spring', 'park'].includes(lm.type) && !n)) continue;
      let r = 3.0;
      if (n === 'foxiangge') r = 4.4;
      else if (n === 'paiyundian') r = 4.2;
      else if (n === 'yufengta') r = 2.8;
      else if (n === 'donggongmen') r = 3.4;
      else if (n === 'xiangshangate') r = 3.2;
      else if (n === 'yuquanbaotu') r = 5.6;
      else if (n === 'xihuayuan') r = 3.2;
      else if (n === 'xiangshansi') r = 4.4;
      else if (lm.type === 'temple') r = 3.6;
      arr.push({ x: lm.x, z: lm.z, r, flat: n === 'yuquanbaotu' ? 3.5 : 0, y: baseHeightAt(g, lm.x, lm.z) });
    }
    state.pads = arr;
    state.padsGid = g.id;
  }
  return state.pads;
}

function applyPad(g, x, z, h) {
  for (const p of padsFor(g)) {
    const dx = x - p.x, dz = z - p.z;
    if (dx > p.r || dx < -p.r || dz > p.r || dz < -p.r) continue;
    const d = Math.hypot(dx, dz);
    if (d < p.r) {
      const flat = p.flat || 0;
      const t = d <= flat ? 0 : (d - flat) / Math.max(0.001, p.r - flat);
      h = p.y + (h - p.y) * t * t * (3 - 2 * t);
    }
  }
  return h;
}

function heightAt(g, x, z) {
  return carvesWater(g, x, z, applyPad(g, x, z, baseHeightAt(g, x, z)));
}

function setColorAttr(geo, colors) {
  geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(colors), 3));
}

function makeMat(color, opts = {}) {
  return new THREE.MeshStandardMaterial({
    color: new THREE.Color(color),
    roughness: opts.roughness ?? 0.82,
    metalness: opts.metalness ?? 0.02,
    flatShading: opts.flatShading ?? false,
    transparent: opts.transparent ?? false,
    opacity: opts.opacity ?? 1,
    side: opts.side ?? THREE.FrontSide,
  });
}

/* ---------------- 建筑示意体量 ---------------- */
const COL = {
  stone: '#d8cfbc',
  wall: '#9a3e2c',
  wallDark: '#7d3326',
  tile: '#4f5a55',
  tileGreen: '#6c7d5e',
  gilded: '#b08a45',
  whiteStone: '#e6dfd0',
  pagoda: '#ddd5c4',
};

function box(w, h, d, color, y = 0, opts = {}) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), makeMat(color, opts));
  mesh.position.y = y + h / 2;
  return mesh;
}

function makeHall(opts = {}) {
  const w = opts.w ?? 3.2;
  const d = opts.d ?? 1.9;
  const h = opts.h ?? 1.5;
  const roofColor = opts.roof ?? COL.tile;
  const bodyColor = opts.body ?? COL.wall;
  const grp = new THREE.Group();
  // 台基
  grp.add(box(w * 1.28, 0.28, d * 1.3, COL.stone, 0));
  // 墙体与柱
  const bodyH = h * 0.62;
  grp.add(box(w, bodyH, d, bodyColor, 0.28));
  // 檐口
  grp.add(box(w * 1.18, 0.09, d * 1.22, COL.tile, 0.28 + bodyH));
  // 屋顶（四坡）
  const roofH = h * 0.46;
  const roofGeo = new THREE.ConeGeometry(0.72, 1, 4, 1);
  roofGeo.rotateY(Math.PI / 4);
  const roof = new THREE.Mesh(roofGeo, makeMat(roofColor, { roughness: 0.7 }));
  roof.scale.set(w * 1.02, roofH, d * 1.04);
  roof.position.y = 0.28 + bodyH + 0.09 + roofH / 2;
  grp.add(roof);
  if (opts.doubleRoof) {
    const r2 = roof.clone();
    r2.scale.set(w * 0.7, roofH * 0.62, d * 0.72);
    r2.position.y += roofH * 0.72;
    grp.add(r2);
  }
  return grp;
}

function makePagoda(tiers, radius, totalH, opts = {}) {
  const grp = new THREE.Group();
  const baseH = opts.baseH ?? 0;
  if (baseH > 0) {
    grp.add(box(radius * 3.4, baseH, radius * 3.4, COL.stone, 0));
  }
  let y = baseH;
  const usable = totalH - baseH;
  const tierH = usable / (tiers + 0.9);
  for (let i = 0; i < tiers; i++) {
    const r = radius * (1 - i * 0.075);
    const bh = tierH * 0.62;
    const body = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.9, r * 0.94, bh, 8), makeMat(opts.body ?? COL.pagoda, { roughness: 0.85 }));
    body.position.y = y + bh / 2;
    grp.add(body);
    const eave = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.46, r * 1.32, tierH * 0.2, 8), makeMat(opts.roof ?? COL.tile, { roughness: 0.7 }));
    eave.position.y = y + bh + tierH * 0.1;
    grp.add(eave);
    y += bh + tierH * 0.2;
  }
  const spire = new THREE.Mesh(new THREE.ConeGeometry(radius * 0.26, tierH * 1.2, 8), makeMat(opts.spire ?? COL.gilded, { roughness: 0.4, metalness: 0.35 }));
  spire.position.y = y + tierH * 0.6;
  grp.add(spire);
  return grp;
}

function makeGate() {
  const grp = new THREE.Group();
  grp.add(box(2.2, 1.0, 0.7, COL.wall, 0));
  const roofGeo = new THREE.ConeGeometry(0.72, 1, 4, 1);
  roofGeo.rotateY(Math.PI / 4);
  const roof = new THREE.Mesh(roofGeo, makeMat(COL.tile, { roughness: 0.7 }));
  roof.scale.set(2.5, 0.7, 0.95);
  roof.position.y = 1.35;
  grp.add(roof);
  return grp;
}

function makeBridge() {
  const grp = new THREE.Group();
  const len = 15; // 约 150 米
  grp.add(box(len, 0.22, 2.0, COL.stone, 0.62));
  grp.add(box(len, 0.1, 0.16, COL.whiteStone, 0.9).translateX(0.95));
  grp.add(box(len, 0.1, 0.16, COL.whiteStone, 0.9).translateX(-0.95));
  for (let i = -7; i <= 7; i += 2) {
    const pier = box(0.32, 0.62, 1.5, COL.stone, 0);
    pier.position.x = i * 0.95;
    grp.add(pier);
  }
  return grp;
}

function makeTemple() {
  const grp = new THREE.Group();
  const main = makeHall({ w: 2.6, d: 1.6, h: 1.4, roof: COL.tile });
  main.position.y = 0.1;
  grp.add(main);
  const l = makeHall({ w: 1.2, d: 0.9, h: 0.8, roof: COL.tile });
  l.position.set(-2.0, 0.05, 0.5);
  const r = makeHall({ w: 1.2, d: 0.9, h: 0.8, roof: COL.tile });
  r.position.set(2.0, 0.05, 0.5);
  grp.add(l, r);
  return grp;
}

function makePavilion() {
  const grp = new THREE.Group();
  grp.add(box(1.3, 0.18, 1.3, COL.stone, 0));
  const roofGeo = new THREE.ConeGeometry(1.0, 1, 6, 1);
  const roof = new THREE.Mesh(roofGeo, makeMat(COL.tileGreen, { roughness: 0.75 }));
  roof.scale.set(1.0, 0.75, 1.0);
  roof.position.y = 1.05;
  grp.add(roof);
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.55, 0.6, 6), makeMat(COL.wall));
  post.position.y = 0.48;
  grp.add(post);
  return grp;
}

function makeSpring() {
  const grp = new THREE.Group();
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.55, 0.8, 28), makeMat('#cfc6b2', { side: THREE.DoubleSide }));
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.03;
  const water = new THREE.Mesh(new THREE.CircleGeometry(0.55, 28), makeMat('#4f8188', { roughness: 0.2, metalness: 0.1 }));
  water.rotation.x = -Math.PI / 2;
  water.position.y = 0.04;
  grp.add(ring, water);
  return grp;
}

function makeParkMarker() {
  const grp = new THREE.Group();
  const ring = new THREE.Mesh(new THREE.RingGeometry(1.6, 1.75, 40), makeMat('#6f8659', { side: THREE.DoubleSide }));
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.04;
  grp.add(ring);
  return grp;
}

function makeTowerSmall(color) {
  const grp = new THREE.Group();
  grp.add(box(1.0, 1.4, 1.0, COL.wall));
  const roofGeo = new THREE.ConeGeometry(0.8, 1, 4, 1);
  roofGeo.rotateY(Math.PI / 4);
  const roof = new THREE.Mesh(roofGeo, makeMat(color || COL.tile));
  roof.scale.set(1.2, 0.7, 1.2);
  roof.position.y = 1.85;
  grp.add(roof);
  return grp;
}

/* ---------------- 场景构建 ---------------- */
function initRenderer() {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' });
  } catch (err) {
    document.getElementById('fallback').hidden = false;
    throw err;
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(stage.clientWidth, stage.clientHeight);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  stage.appendChild(renderer.domElement);
  return renderer;
}

function disposeWorld() {
  if (!state.world) return;
  state.world.traverse((o) => {
    if (o.isMesh) {
      o.geometry?.dispose();
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      mats.forEach((m) => { if (m) m.dispose(); });
    }
    if (o.isLine) {
      o.geometry?.dispose();
      o.material?.dispose?.();
    }
  });
  state.scene.remove(state.world);
  state.world = null;
}

let TERRAIN_DETAIL = null;
function makeTerrainDetail() {
  if (TERRAIN_DETAIL) return TERRAIN_DETAIL;
  const S = 256;
  const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
  const vnoise = (x, y) => {
    const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
    const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  };
  const fbm = (x, y) => vnoise(x, y) * 0.5 + vnoise(x * 2.1, y * 2.1) * 0.28 + vnoise(x * 4.3, y * 4.3) * 0.14 + vnoise(x * 8.7, y * 8.7) * 0.08;
  const cm = document.createElement('canvas'); cm.width = S; cm.height = S;
  const cx = cm.getContext('2d'); const im = cx.createImageData(S, S);
  const cn = document.createElement('canvas'); cn.width = S; cn.height = S;
  const nx = cn.getContext('2d'); const inrm = nx.createImageData(S, S);
  const hgt = new Float32Array(S * S);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const v = fbm(x / S * 17, y / S * 17);
    const fine = hash(x * 0.73, y * 0.61);
    hgt[y * S + x] = v * 0.72 + fine * 0.28;
    const g = 202 + Math.floor(v * 53);
    const i = (y * S + x) * 4;
    im.data[i] = Math.max(0, g - 3); im.data[i + 1] = g; im.data[i + 2] = Math.max(0, g - 12); im.data[i + 3] = 255;
  }
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const l = hgt[y * S + (x + S - 1) % S], r = hgt[y * S + (x + 1) % S];
    const u = hgt[((y + S - 1) % S) * S + x], d = hgt[((y + 1) % S) * S + x];
    const dx = (l - r) * 2.8, dy = (u - d) * 2.8;
    const len = Math.hypot(dx, dy, 1);
    const i = (y * S + x) * 4;
    inrm.data[i] = Math.round((dx / len * 0.5 + 0.5) * 255);
    inrm.data[i + 1] = Math.round((dy / len * 0.5 + 0.5) * 255);
    inrm.data[i + 2] = Math.round((1 / len * 0.5 + 0.5) * 255);
    inrm.data[i + 3] = 255;
  }
  cx.putImageData(im, 0, 0); nx.putImageData(inrm, 0, 0);
  const map = new THREE.CanvasTexture(cm); map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping; map.repeat.set(26, 26); map.anisotropy = 4;
  const normal = new THREE.CanvasTexture(cn);
  normal.wrapS = normal.wrapT = THREE.RepeatWrapping; normal.repeat.set(26, 26); normal.anisotropy = 4;
  TERRAIN_DETAIL = { map, normal };
  return TERRAIN_DETAIL;
}

function buildTerrain(g, world) {
  const ex = g.extent;
  const margin = 42;
  const minX = ex.minX - margin;
  const maxX = ex.maxX + margin;
  const minZ = ex.minZ - margin;
  const maxZ = ex.maxZ + margin;
  const N = 170;
  const W = maxX - minX;
  const D = maxZ - minZ;
  const geo = new THREE.PlaneGeometry(W, D, N, N);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  const colors = [];
  const autumn = g.id === 'jingyiyuan';
  const pal = autumn
    ? { low: '#a8985f', mid: '#b1783f', high: '#86492f', fA: '#c4ae76', fB: '#9fa972' }
    : { low: '#89a064', mid: '#6b8a55', high: '#b3a277', fA: '#c2b27a', fB: '#95a86b' };
  const cLow = new THREE.Color(pal.low);
  const cMid = new THREE.Color(pal.mid);
  const cHigh = new THREE.Color(pal.high);
  const cFA = new THREE.Color(pal.fA);
  const cFB = new THREE.Color(pal.fB);
  const cMud = new THREE.Color('#55695f');
  const cSand = new THREE.Color('#cbbd98');
  const cRock = new THREE.Color('#9c907a');
  const c = new THREE.Color();
  const c2 = new THREE.Color();
  const wy = g.waterLevel ?? WATER_Y;
  const heights = new Float32Array(pos.count);
  let maxH = 1;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i) + (minX + maxX) / 2;
    const z = pos.getZ(i) + (minZ + maxZ) / 2;
    const h = heightAt(g, x, z);
    heights[i] = h;
    if (h > maxH) maxH = h;
    pos.setX(i, x);
    pos.setZ(i, z);
    pos.setY(i, h);
  }
  const span = Math.max(0.6, maxH - LAND_Y);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    let wet = false;
    for (const w of waterPolys(g)) {
      if (x >= w.minX && x <= w.maxX && z >= w.minZ && z <= w.maxZ && pointInPoly(x, z, w.pts)) { wet = true; break; }
    }
    if (wet) {
      c.copy(cMud);
      colors.push(c.r, c.g, c.b);
      continue;
    }
    const t = clamp((heights[i] - LAND_Y) / span, 0, 1);
    if (t < 0.45) c.copy(cLow).lerp(cMid, t / 0.45);
    else c.copy(cMid).lerp(cHigh, (t - 0.45) / 0.55);
    // 平地的田畴拼块（呼应圆明园沙盘的周边田园质感）
    if (t < 0.07) {
      const px = Math.floor((x + 400) / 11);
      const pz = Math.floor((z + 400) / 8);
      const f = ((Math.sin(px * 12.9898 + pz * 78.233) * 43758.5453) % 1 + 1) % 1;
      c2.copy(f > 0.5 ? cFA : cFB);
      c.lerp(c2, 0.42);
    }
    const n = (hash2(x * 0.7, z * 0.6) - 0.5) * 0.1;
    c.offsetHSL(0, 0, n);
    // 陡坡露岩土（用已采样的高度网格求坡，避免重复 heightAt）
    const cols = N + 1;
    const col = i % cols, row = (i / cols) | 0;
    const hc = (cc, rr) => heights[clamp(rr, 0, N) * cols + clamp(cc, 0, N)];
    const slope = Math.hypot((hc(col + 1, row) - hc(col - 1, row)) / (2 * (W / N)), (hc(col, row + 1) - hc(col, row - 1)) / (2 * (D / N)));
    if (slope > 0.4) c.lerp(cRock, Math.min(0.62, (slope - 0.4) * 0.85));
    // 谷地/山脚轻微压暗，增加起伏层次
    const avgN = (hc(col + 1, row) + hc(col - 1, row) + hc(col, row + 1) + hc(col, row - 1)) / 4;
    const ao = clamp(1 - Math.max(0, avgN - heights[i]) * 0.24, 0.78, 1);
    c.multiplyScalar(ao);
    // 岸线沙洲（仅贴近水面的岸带）
    if (heights[i] < wy + 0.22) {
      for (const w of waterPolys(g)) {
        if (x >= w.minX - 3 && x <= w.maxX + 3 && z >= w.minZ - 3 && z <= w.maxZ + 3) {
          c.lerp(cSand, 0.6 * (1 - clamp((heights[i] - wy) / 0.22, 0, 1)));
          break;
        }
      }
    }
    colors.push(c.r, c.g, c.b);
  }
  setColorAttr(geo, colors);
  geo.computeVertexNormals();
  const detail = makeTerrainDetail();
  const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({
    vertexColors: true, map: detail.map, normalMap: detail.normal,
    normalScale: new THREE.Vector2(0.45, 0.45), roughness: 0.96, metalness: 0,
  }));
  mesh.name = 'terrain';
  mesh.receiveShadow = true;
  mesh.castShadow = true;
  world.add(mesh);

  // 远处地面（避免边缘露底）
  const far = new THREE.Mesh(new THREE.PlaneGeometry(3600, 3600), new THREE.MeshStandardMaterial({ color: new THREE.Color('#93a473'), roughness: 1 }));
  far.rotation.x = -Math.PI / 2;
  far.position.set((minX + maxX) / 2, 0.0, (minZ + maxZ) / 2);
  world.add(far);

  buildBackdrop(g, world, (minX + maxX) / 2, (minZ + maxZ) / 2, Math.max(W, D));
}

function buildBackdrop(g, world, cx, cz, span) {
  // 远山剪影两圈：柔和、雾化，像沙盘远处的西山
  // 半径须大于地形半对角线（≈0.71×span），否则山环会切进地形
  const layers = [
    { r: span * 0.95, h0: 8, h1: 21, color: '#839889', phase: 0.7, op: 1 },
    { r: span * 1.2, h0: 12, h1: 32, color: '#9db2a8', phase: 2.3, op: 1 },
    { r: span * 1.48, h0: 16, h1: 46, color: '#b6c6c2', phase: 4.1, op: 1 },
  ];
  const segs = 160;
  for (const L of layers) {
    const pos = [];
    const idx = [];
    for (let i = 0; i <= segs; i++) {
      const a = (i / segs) * Math.PI * 2;
      const rr = L.r * (1 + 0.05 * Math.sin(a * 3 + L.phase));
      const x = cx + Math.cos(a) * rr;
      const z = cz + Math.sin(a) * rr;
      const h = L.h0 + (L.h1 - L.h0) * (0.5 + 0.30 * Math.sin(a * 5 + L.phase) + 0.18 * Math.sin(a * 11 + 1.3) + 0.12 * Math.sin(a * 23 + L.phase * 2));
      pos.push(x, -1.5, z, x, h, z);
      if (i < segs) {
        const k = i * 2;
        idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    const mat = new THREE.MeshBasicMaterial({ color: new THREE.Color(L.color), side: THREE.DoubleSide, fog: true });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.renderOrder = -1;
    world.add(mesh);
  }
}

function buildWater(g, world) {
  const wy = g.waterLevel ?? WATER_Y;
  const uniforms = {
    uTime: { value: 0 },
    uDeep: { value: new THREE.Color('#1f5468') },
    uShallow: { value: new THREE.Color('#3f8794') },
    uSky: { value: new THREE.Color('#a9c9d5') },
    uSun: { value: new THREE.Color('#ffdfa8') },
    uSunDir: { value: new THREE.Vector3(-0.55, 0.42, 0.55).normalize() },
  };
  state.waterMats = state.waterMats || [];
  const vert = `
    varying vec3 vWorld;
    void main() {
      vec4 wp = modelMatrix * vec4(position, 1.0);
      vWorld = wp.xyz;
      gl_Position = projectionMatrix * viewMatrix * wp;
    }`;
  const frag = `
    uniform float uTime;
    uniform vec3 uDeep; uniform vec3 uShallow; uniform vec3 uSky; uniform vec3 uSun; uniform vec3 uSunDir;
    varying vec3 vWorld;
    float h21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
    float n2(vec2 p) { vec2 i = floor(p), f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f);
      return mix(mix(h21(i), h21(i + vec2(1.0, 0.0)), u.x), mix(h21(i + vec2(0.0, 1.0)), h21(i + vec2(1.0, 1.0)), u.x), u.y); }
    void main() {
      vec2 p = vWorld.xz;
      float t = uTime;
      float w1 = sin(p.x * 0.9 + t * 0.9) * cos(p.y * 0.8 - t * 0.7);
      float w2 = sin(p.x * 2.3 - p.y * 1.7 + t * 1.4) * 0.5;
      float w3 = sin(p.x * 4.7 + p.y * 3.1 - t * 2.1) * 0.25;
      float ripple = n2(p * 1.7 + vec2(t * 0.32, -t * 0.2)) - 0.5;
      float ripple2 = n2(p * 3.1 + vec2(-t * 0.25, t * 0.18)) - 0.5;
      vec3 N = normalize(vec3(
        w1 * 0.07 + w2 * 0.05 + w3 * 0.035 + ripple * 0.20 + ripple2 * 0.09,
        1.0,
        w2 * 0.06 - w1 * 0.04 - w3 * 0.03 + ripple * 0.17 - ripple2 * 0.08));
      vec3 V = normalize(cameraPosition - vWorld);
      vec3 L = normalize(uSunDir);
      float ndv = max(dot(N, V), 0.0);
      float fres = mix(0.05, 0.9, pow(1.0 - ndv, 4.0));
      float depth = n2(p * 0.23 + vec2(3.1, 7.7));
      vec3 base = mix(uDeep, uShallow, 0.34 + 0.34 * depth + 0.08 * w1);
      vec3 H = normalize(L + V);
      float glint = pow(max(dot(N, H), 0.0), 60.0);
      vec3 reflCol = mix(uSky, uSun, glint * 0.55);
      vec3 col = mix(base, reflCol, fres * 0.72);
      col += uSun * pow(max(dot(N, H), 0.0), 380.0) * 1.15;
      gl_FragColor = vec4(col, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`;
  const waterMat = new THREE.ShaderMaterial({
    uniforms, vertexShader: vert, fragmentShader: frag,
    transparent: false, depthWrite: true,
  });
  state.waterMats.push(waterMat);
  const bankMat = new THREE.MeshStandardMaterial({ color: new THREE.Color('#c8bfa6'), roughness: 0.95, metalness: 0 });
  for (const w of g.water || []) {
    if (!w.pts || w.pts.length < 3) continue;
    const shape = new THREE.Shape();
    w.pts.forEach(([x, z], i) => { if (i === 0) shape.moveTo(x, -z); else shape.lineTo(x, -z); });
    shape.closePath();
    const geo = new THREE.ShapeGeometry(shape);
    geo.rotateX(-Math.PI / 2);
    const mesh = new THREE.Mesh(geo, waterMat);
    mesh.position.y = wy;
    mesh.renderOrder = 1;
    world.add(mesh);

    // 石驳岸：沿多边形边缘的窄带（略微抬高于水面）
    const pts = w.pts;
    const bankPos = [];
    const bankIdx = [];
    const half = 0.3;
    for (let i = 0; i < pts.length; i++) {
      const p0 = pts[i], p1 = pts[(i + 1) % pts.length];
      const dx = p1[0] - p0[0], dz = p1[1] - p0[1];
      const len = Math.hypot(dx, dz) || 1;
      const nx = -dz / len, nz = dx / len;
      const y = wy + 0.045;
      bankPos.push(p0[0] + nx * half, y, p0[1] + nz * half, p0[0] - nx * half, y, p0[1] - nz * half,
                    p1[0] + nx * half, y, p1[1] + nz * half, p1[0] - nx * half, y, p1[1] - nz * half);
      const k = i * 4;
      bankIdx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3);
    }
    const bgeo = new THREE.BufferGeometry();
    bgeo.setAttribute('position', new THREE.Float32BufferAttribute(bankPos, 3));
    bgeo.setIndex(bankIdx);
    bgeo.computeVertexNormals();
    const bank = new THREE.Mesh(bgeo, bankMat);
    bank.renderOrder = 2;
    world.add(bank);
  }
}

function drapeLine(g, pts, yOff, color, dashed = false, opacity = 0.9) {
  const out = [];
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const steps = Math.max(1, Math.ceil(len / 1.6));
    for (let k = 0; k < steps; k++) {
      const t = k / steps;
      const x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t;
      out.push(new THREE.Vector3(x, heightAt(g, x, z) + yOff, z));
    }
  }
  if (out.length < 2) return null;
  out.push(out[0].clone());
  const geo = new THREE.BufferGeometry().setFromPoints(out);
  const mat = dashed
    ? new THREE.LineDashedMaterial({ color: new THREE.Color(color), dashSize: 1.4, gapSize: 0.9, transparent: true, opacity })
    : new THREE.LineBasicMaterial({ color: new THREE.Color(color), transparent: true, opacity });
  const line = new THREE.Line(geo, mat);
  if (dashed) line.computeLineDistances();
  return line;
}

function drapeFill(g, pts, color, opacity) {
  const xs = pts.map((p) => p[0]), zs = pts.map((p) => p[1]);
  const minX = Math.min(...xs), maxX = Math.max(...xs), minZ = Math.min(...zs), maxZ = Math.max(...zs);
  const step = Math.max(2, Math.max(maxX - minX, maxZ - minZ) / 44);
  const nx = Math.ceil((maxX - minX) / step), nz = Math.ceil((maxZ - minZ) / step);
  const grid = [];
  for (let j = 0; j <= nz; j++) {
    grid.push([]);
    for (let i = 0; i <= nx; i++) {
      const x = minX + (maxX - minX) * i / nx, z = minZ + (maxZ - minZ) * j / nz;
      grid[j].push(pointInPoly(x, z, pts) ? [x, heightAt(g, x, z) + 0.06, z] : null);
    }
  }
  const pos = [];
  for (let j = 0; j < nz; j++) {
    for (let i = 0; i < nx; i++) {
      const a = grid[j][i], b = grid[j][i + 1], c = grid[j + 1][i], d = grid[j + 1][i + 1];
      if (!a || !b || !c || !d) continue;
      pos.push(...a, ...c, ...b, ...b, ...c, ...d);
    }
  }
  if (!pos.length) return null;
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.computeVertexNormals();
  return new THREE.Mesh(geo, new THREE.MeshBasicMaterial({
    color: new THREE.Color(color), transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide,
  }));
}

function buildBoundaries(g, world) {
  const b = g.boundary;
  if (b && b.pts && b.pts.length > 2) {
    const fill = drapeFill(g, b.pts, 0xb58c46, 0.18);
    if (fill) world.add(fill);
    const line = drapeLine(g, b.pts, 0.1, '#a8833f', true, 0.95);
    if (line) world.add(line);
  }
  if (g.parkBoundary && g.parkBoundary.length > 2) {
    const line = drapeLine(g, g.parkBoundary, 0.08, '#5e7d55', false, 0.65);
    if (line) world.add(line);
  }
}

function buildPath(g, world) {
  const pts = g.path || [];
  if (pts.length < 2) return;
  const samples = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const [x0, z0] = pts[i];
    const [x1, z1] = pts[i + 1];
    const steps = Math.max(4, Math.round(Math.hypot(x1 - x0, z1 - z0) / 0.8));
    for (let k = 0; k < steps; k++) {
      const t = k / steps;
      samples.push([x0 + (x1 - x0) * t, z0 + (z1 - z0) * t]);
    }
  }
  samples.push(pts[pts.length - 1]);
  const half = 0.34;
  const pos = [];
  const idx = [];
  const wy = g.waterLevel ?? WATER_Y;
  for (let i = 0; i < samples.length; i++) {
    const a = samples[Math.max(0, i - 1)];
    const b = samples[Math.min(samples.length - 1, i + 1)];
    const dx = b[0] - a[0], dz = b[1] - a[1];
    const len = Math.hypot(dx, dz) || 1;
    const nx = -dz / len, nz = dx / len;
    const [x, z] = samples[i];
    const y = Math.max(heightAt(g, x, z) + 0.13, wy + 0.1);
    pos.push(x + nx * half, y, z + nz * half, x - nx * half, y, z - nz * half);
    if (i < samples.length - 1) {
      const k = i * 2;
      idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: new THREE.Color('#9c8a66'), roughness: 1.0, side: THREE.DoubleSide }));
  mesh.receiveShadow = true;
  world.add(mesh);
}

function makeBuilding(lm, g) {
  const x = lm.x, z = lm.z;
  let y = lm.type === 'peak' ? baseHeightAt(g, x, z) : heightAt(g, x, z);
  const waterY = g.waterLevel ?? WATER_Y;
  const modelName = MODEL_FOR_ID[lm.id];
  const src = modelName ? state.models[modelName] : null;
  if (src) {
    const obj = src.clone(true);
    obj.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    const s = MODEL_SCALE[modelName] ?? MODEL_SCALE.default;
    obj.scale.setScalar(s);
    if (MODEL_ROT[lm.id]) obj.rotation.y = MODEL_ROT[lm.id];
    const grp = new THREE.Group();
    grp.add(obj);
    if (lm.type === 'bridge' || lm.type === 'spring' || lm.id === 'xihuayuan') y = Math.max(y, waterY + 0.04);
    grp.position.set(x, y, z);
    return grp;
  }
  const grp = new THREE.Group();
  switch (lm.type) {
    case 'pagoda3': {
      const heightU = ((lm.heightM || 41) * (g.vexag || 1)) / 10;
      grp.add(makePagoda(3, 1.55, heightU, { baseH: heightU * 0.26, body: '#9a3e2c', roof: COL.gilded, spire: COL.gilded }));
      y += 0.1;
      break;
    }
    case 'pagoda7': {
      const heightU = ((lm.heightM || 47.7) * (g.vexag || 1)) / 10;
      grp.add(makePagoda(7, 1.25, heightU, { body: COL.pagoda, roof: '#b9b099', spire: COL.gilded }));
      break;
    }
    case 'hall': {
      const w = lm.id === 'jiujingsanshi' ? 4.2 : 3.4;
      const d = lm.id === 'jiujingsanshi' ? 2.0 : 2.0;
      const h = lm.id === 'jiujingsanshi' ? 1.15 : (lm.heightM ? lm.heightM * (g.vexag || 1) / 10 : 1.6);
      grp.add(makeHall({ w, d, h, roof: lm.id === 'paiyundian' ? COL.gilded : COL.tile, doubleRoof: lm.id === 'paiyundian' }));
      break;
    }
    case 'gate':
      grp.add(makeGate());
      break;
    case 'bridge':
      y = Math.max(y, waterY + 0.05);
      grp.add(makeBridge());
      break;
    case 'temple':
      grp.add(makeTemple());
      break;
    case 'pavilion':
      grp.add(makePavilion());
      break;
    case 'spring':
      y = Math.max(y, waterY);
      grp.add(makeSpring());
      break;
    case 'park':
      grp.add(makeParkMarker());
      break;
    case 'tower':
      grp.add(makeTowerSmall());
      break;
    default:
      return null;
  }
  grp.scale.setScalar(1.42);
  grp.position.set(x, y, z);
  return grp;
}

function pointInPoly(x, z, pts) {
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const xi = pts[i][0], zi = pts[i][1], xj = pts[j][0], zj = pts[j][1];
    if (((zi > z) !== (zj > z)) && (x < (xj - xi) * (z - zi) / (zj - zi) + xi)) inside = !inside;
  }
  return inside;
}

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

let TREE_GEO = null;
let TRUNK_GEO = null;
let CONIFER_GEO = null;

function addVertexShade(geo, base, span, y0, y1, noise) {
  const pos = geo.attributes.position;
  const col = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const t = clamp((pos.getY(i) - y0) / (y1 - y0), 0, 1);
    const nz = (Math.sin(pos.getX(i) * 9.1 + pos.getY(i) * 7.3 + pos.getZ(i) * 11.7) * 43758.5453) % 1;
    const sh = clamp(base + span * t + (nz - 0.5) * noise, 0, 1.35);
    col[i * 3] = sh;
    col[i * 3 + 1] = sh;
    col[i * 3 + 2] = sh * 0.97;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
}

function getTreeGeos() {
  if (TREE_GEO) return [TREE_GEO, TRUNK_GEO, CONIFER_GEO];
  const parts = [];
  const specs = [
    [1.0, 0, 0, 0, 0.86],
    [0.74, 0.64, -0.06, 0.16, 0.84],
    [0.7, -0.56, 0.0, -0.24, 0.84],
    [0.58, 0.1, 0.42, -0.06, 0.82],
    [0.48, -0.08, -0.32, 0.34, 0.82],
  ];
  for (const [r, x, y, z, sy] of specs) {
    const geo = new THREE.IcosahedronGeometry(r, 1);
    geo.scale(1, sy, 1);
    geo.translate(x, y, z);
    if (geo.attributes.uv) geo.deleteAttribute('uv');
    parts.push(geo);
  }
  TREE_GEO = mergeGeometries(parts, false);
  addVertexShade(TREE_GEO, 0.68, 0.4, -0.92, 1.25, 0.12);

  TRUNK_GEO = new THREE.CylinderGeometry(0.075, 0.135, 1, 6);
  TRUNK_GEO.translate(0, 0.5, 0);

  // 针叶树：三层圆锥叠成（松柏）
  const cones = [[0.66, 1.05, 0.6], [0.52, 0.95, 1.12], [0.37, 0.85, 1.62]];
  const cparts = [];
  for (const [r, h, y] of cones) {
    const g = new THREE.ConeGeometry(r, h, 7, 1, false).toNonIndexed();
    g.translate(0, y, 0);
    if (g.attributes.uv) g.deleteAttribute('uv');
    cparts.push(g);
  }
  CONIFER_GEO = mergeGeometries(cparts, false);
  addVertexShade(CONIFER_GEO, 0.62, 0.36, 0.05, 2.05, 0.14);
  return [TREE_GEO, TRUNK_GEO, CONIFER_GEO];
}


let REED_GEO = null;
function getReedGeo() {
  if (REED_GEO) return REED_GEO;
  const blades = [];
  let sd = 77;
  const rr = () => ((sd = (sd * 1664525 + 1013904223) >>> 0) / 4294967296);
  for (let i = 0; i < 5; i++) {
    const g = new THREE.ConeGeometry(0.035, 1, 4, 1, false).toNonIndexed();
    g.translate(0, 0.5, 0);
    g.rotateZ((rr() - 0.5) * 0.55);
    g.rotateX((rr() - 0.5) * 0.5);
    g.translate((rr() - 0.5) * 0.22, 0, (rr() - 0.5) * 0.22);
    if (g.attributes.uv) g.deleteAttribute('uv');
    g.deleteAttribute('normal');
    blades.push(g);
  }
  REED_GEO = mergeGeometries(blades, false);
  REED_GEO.computeVertexNormals();
  return REED_GEO;
}

// 湖岸荷叶与芦苇：沿水面边界向内偏移撒点
function buildShorePlants(g, world) {
  if (!g.water || !g.water.length) return;
  const wy = g.waterLevel ?? WATER_Y;
  const mobile = typeof window !== 'undefined' && window.innerWidth < 800;
  const rng = mulberry32((g.id.length + 11) * 9173 + 3);
  const pads = [];
  const reeds = [];
  const padCols = ['#4f7a44', '#5f8b4c', '#6f9857', '#7aa25e'].map((c) => new THREE.Color(c));
  const reedCols = ['#8d9a58', '#a7a060', '#b7a869'].map((c) => new THREE.Color(c));
  for (const w of waterPolys(g)) {
    const pts = w.pts;
    let area = 0, cx = 0, cz = 0;
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i], b = pts[(i + 1) % pts.length];
      area += a[0] * b[1] - b[0] * a[1];
      cx += a[0]; cz += a[1];
    }
    area = Math.abs(area) / 2;
    if (area < 140) continue;
    cx /= pts.length; cz /= pts.length;
    const segs = [];
    let total = 0;
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i], b = pts[(i + 1) % pts.length];
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      total += len;
      segs.push({ a, b, t: total });
    }
    const pick = () => {
      const r = rng() * total;
      let i = 0;
      while (i < segs.length - 1 && segs[i].t < r) i++;
      const seg = segs[i];
      const u = rng();
      return [seg.a[0] + (seg.b[0] - seg.a[0]) * u, seg.a[1] + (seg.b[1] - seg.a[1]) * u];
    };
    const k = mobile ? 0.5 : 1;
    const nPad = Math.round(clamp(area * 0.03, 24, 260) * k);
    for (let i = 0; i < nPad; i++) {
      const [px, pz] = pick();
      const dx = cx - px, dz = cz - pz;
      const L = Math.hypot(dx, dz) || 1;
      const off = 0.6 + rng() * 3.0;
      const x = px + dx / L * off, z = pz + dz / L * off;
      if (!pointInPoly(x, z, pts)) continue;
      pads.push({ x, z, r: 0.2 + rng() * 0.24, rot: rng() * 6.28, col: padCols[Math.floor(rng() * padCols.length)] });
    }
    const nReed = Math.round(clamp(area * 0.016, 12, 150) * k);
    for (let i = 0; i < nReed; i++) {
      const [px, pz] = pick();
      const dx = cx - px, dz = cz - pz;
      const L = Math.hypot(dx, dz) || 1;
      const off = 0.15 + rng() * 0.75;
      const x = px + dx / L * off, z = pz + dz / L * off;
      if (!pointInPoly(x, z, pts)) continue;
      reeds.push({ x, z, h: 0.45 + rng() * 0.45, w: 0.75 + rng() * 0.5, rot: rng() * 6.28, col: reedCols[Math.floor(rng() * reedCols.length)] });
    }
  }
  const dummy = new THREE.Object3D();
  if (pads.length) {
    const pg = new THREE.CircleGeometry(1, 7);
    pg.rotateX(-Math.PI / 2);
    const pm = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.82, metalness: 0, side: THREE.DoubleSide });
    const mesh = new THREE.InstancedMesh(pg, pm, pads.length);
    pads.forEach((p, i) => {
      dummy.position.set(p.x, wy + 0.035, p.z);
      dummy.rotation.set(0, p.rot, 0);
      dummy.scale.set(p.r, 1, p.r);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      mesh.setColorAt(i, p.col);
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.frustumCulled = false;
    world.add(mesh);
  }
  if (reeds.length) {
    const rg = getReedGeo();
    const rm = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, metalness: 0 });
    const mesh = new THREE.InstancedMesh(rg, rm, reeds.length);
    reeds.forEach((r, i) => {
      dummy.position.set(r.x, wy + 0.02, r.z);
      dummy.rotation.set(0, r.rot, 0);
      dummy.scale.set(r.w, r.h, r.w);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      mesh.setColorAt(i, r.col);
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.frustumCulled = false;
    world.add(mesh);
  }
}

function buildTrees(g, world) {
  const mobile = typeof window !== 'undefined' && window.innerWidth < 800;
  const counts = { jingyiyuan: 7200, qingyiyuan: 10000, jingmingyuan: 3600, changchunyuan: 3500 };
  const count = Math.round((counts[g.id] || 1200) * (mobile ? 0.36 : 1));
  const rng = mulberry32((g.id.length + 3) * 7919 + 17);
  const ex = g.extent;
  const minX = ex.minX - 34, maxX = ex.maxX + 34, minZ = ex.minZ - 34, maxZ = ex.maxZ + 34;
  const water = g.water || [];
  const hist = g.boundary && g.boundary.pts && g.boundary.pts.length > 2 ? g.boundary.pts : null;
  const inWater = (x, z) => {
    for (const w of water) if (pointInPoly(x, z, w.pts)) return true;
    return false;
  };
  const nearLandmark = (x, z) => {
    for (const lm of g.landmarks || []) {
      if (lm.type === 'peak' || lm.type === 'water') continue;
      const dx = x - lm.x, dz = z - lm.z;
      if (dx * dx + dz * dz < 6.5) return true;
    }
    return false;
  };
  const autumn = g.id === 'jingyiyuan';
  const palette = autumn
    ? ['#b0522b', '#c46934', '#d18c3f', '#9c4b29', '#849347', '#d59e4b', '#a47f3f']
    : ['#558049', '#658e55', '#77a05e', '#84aa68', '#4c7343', '#93b673', '#618755'];
  const colors = palette.map((h) => new THREE.Color(h));

  const trees = [];
  let guard = 0;
  while (trees.length < count && guard < count * 14) {
    guard += 1;
    // 聚集式散布：随机中心 + 局部偏移，更像林地而不是均匀撒点
    const cxp = minX + rng() * (maxX - minX);
    const czp = minZ + rng() * (maxZ - minZ);
    const k = 2 + Math.floor(rng() * 4);
    for (let j = 0; j < k && trees.length < count; j++) {
      const x = cxp + (rng() - 0.5) * 9;
      const z = czp + (rng() - 0.5) * 9;
      if (x < minX || x > maxX || z < minZ || z > maxZ) continue;
      if (inWater(x, z) || nearLandmark(x, z)) continue;
      // 畅春园历史范围内只保留疏林草地，露出遗址感与范围
      if (hist && pointInPoly(x, z, hist) && rng() > 0.22) continue;
      const h = heightAt(g, x, z);
      const t = clamp((h - LAND_Y) / (g.peaksLocal && g.peaksLocal.length ? (g.id === 'jingyiyuan' ? 40 : 18) : 1), 0, 1);
      const p = autumn ? (0.35 + 0.55 * Math.min(1, t * 2.2)) : (0.42 + 0.35 * t);
      if (rng() > p) continue;
      const conifer = rng() < (autumn ? 0.1 : 0.16);
      const scale = (0.6 + rng() * 0.85) * (conifer ? 0.85 : 1);
      const trunkH = (0.5 + rng() * 0.55) * scale * (conifer ? 0.8 : 1);
      trees.push({
        x, z, y: h - 0.25 * scale,
        trunkH,
        crownR: (0.46 + rng() * 0.46) * scale * (conifer ? 0.62 : 1),
        crownY: conifer ? 0.95 : 0.6,
        sy: conifer ? 1.9 : (0.85 + rng() * 0.3),
        rot: rng() * Math.PI * 2,
        conifer,
        color: conifer ? new THREE.Color(autumn ? '#746f42' : '#4c6f4a') : colors[Math.floor(rng() * colors.length)],
      });
    }
  }

  // 湖畔垂柳：沿湖面边界取点，种在岸线外侧
  if (water.length) {
    const wc = new THREE.Color('#b0cc8c');
    for (const w of water) {
      const pts = w.pts;
      let cx = 0, cz = 0;
      for (const [x, z] of pts) { cx += x; cz += z; }
      cx /= pts.length; cz /= pts.length;
      const step = Math.max(1, Math.floor(pts.length / 26));
      for (let i = 0; i < pts.length; i += step) {
        const [px, pz] = pts[i];
        const dx = px - cx, dz = pz - cz;
        const len = Math.hypot(dx, dz) || 1;
        const off = 1.1 + rng() * 1.6;
        const x = px + (dx / len) * off + (rng() - 0.5) * 1.2;
        const z = pz + (dz / len) * off + (rng() - 0.5) * 1.2;
        if (inWater(x, z) || nearLandmark(x, z)) continue;
        const h = heightAt(g, x, z);
        const scale = 0.7 + rng() * 0.55;
        trees.push({ x, z, y: h - 0.18 * scale, trunkH: 0.75 * scale, crownR: 0.62 * scale, crownY: 0.72, sy: 1.12, rot: rng() * 6.28, color: wc });
      }
    }
  }

  const [treeGeo, trunkGeo, coniferGeo] = getTreeGeos();
  // 树冠微风摆动：按实例位置给相位，树梢摆幅大于根部
  const makeWind = (mat, key, lo, hi, amp) => {
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = { value: 0 };
      mat.userData.shader = shader;
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nuniform float uTime;')
        .replace('#include <begin_vertex>', `#include <begin_vertex>
          float swayK = smoothstep(${lo.toFixed(2)}, ${hi.toFixed(2)}, position.y);
          float swayPh = instanceMatrix[3].x * 0.13 + instanceMatrix[3].z * 0.11;
          transformed.x += sin(uTime * 1.25 + swayPh) * ${amp.toFixed(3)} * swayK;
          transformed.z += cos(uTime * 1.05 + swayPh * 1.3) * ${(amp * 0.7).toFixed(3)} * swayK;
        `);
    };
    mat.customProgramCacheKey = () => key;
    state.treeMats.push(mat);
  };
  state.treeMats = [];
  const leafMat = new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.93, metalness: 0 });
  makeWind(leafMat, 'sswy-tree-leaf', -0.7, 1.2, 0.10);
  const coniferMat = new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.94, metalness: 0 });
  makeWind(coniferMat, 'sswy-tree-conifer', 0.1, 2.0, 0.075);
  const trunkMat = new THREE.MeshStandardMaterial({ color: new THREE.Color('#6a4b36'), roughness: 0.96, metalness: 0 });

  const decid = trees.filter((t) => !t.conifer);
  const conif = trees.filter((t) => t.conifer);
  const canopy = new THREE.InstancedMesh(treeGeo, leafMat, decid.length);
  const conifers = new THREE.InstancedMesh(coniferGeo, coniferMat, conif.length);
  const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, trees.length);
  const dummy = new THREE.Object3D();
  let ti = 0;
  for (let i = 0; i < decid.length; i++) {
    const t = decid[i];
    dummy.position.set(t.x, t.y + t.trunkH + t.crownR * t.crownY, t.z);
    dummy.rotation.set(0, t.rot, 0);
    dummy.scale.set(t.crownR, t.crownR * t.sy, t.crownR);
    dummy.updateMatrix();
    canopy.setMatrixAt(i, dummy.matrix);
    canopy.setColorAt(i, t.color);
    dummy.position.set(t.x, t.y, t.z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(t.crownR * 1.15, t.trunkH, t.crownR * 1.15);
    dummy.updateMatrix();
    trunks.setMatrixAt(ti++, dummy.matrix);
  }
  for (let i = 0; i < conif.length; i++) {
    const t = conif[i];
    dummy.position.set(t.x, t.y + t.trunkH * 0.82, t.z);
    dummy.rotation.set(0, t.rot, 0);
    dummy.scale.set(t.crownR * 1.55, t.crownR * 1.62, t.crownR * 1.55);
    dummy.updateMatrix();
    conifers.setMatrixAt(i, dummy.matrix);
    conifers.setColorAt(i, t.color);
    dummy.position.set(t.x, t.y, t.z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(t.crownR * 1.05, t.trunkH * 0.85, t.crownR * 1.05);
    dummy.updateMatrix();
    trunks.setMatrixAt(ti++, dummy.matrix);
  }
  for (const m of [canopy, conifers, trunks]) {
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
    m.frustumCulled = false;
    m.castShadow = true;
  }
  canopy.receiveShadow = false;
  conifers.receiveShadow = false;
  world.add(canopy, conifers, trunks);
}

function makeLabel(text, cls, onClick, aria) {
  const el = document.createElement('button');
  el.type = 'button';
  el.className = `m3-label ${cls || ''}`.trim();
  const dot = document.createElement('i');
  dot.setAttribute('aria-hidden', 'true');
  const span = document.createElement('span');
  span.textContent = text;
  el.append(dot, span);
  if (aria) el.setAttribute('aria-label', aria);
  if (onClick) el.addEventListener('click', (e) => { e.stopPropagation(); onClick(); });
  else el.tabIndex = -1;
  stage.appendChild(el);
  return el;
}

const LABEL_OFFSETS = {
  xianglufeng: [15, 0.2],
  wanshoushan: [-9.5, 2.1],
  yuquanshan: [-6, 0.9],
  paiyundian: [-1, -0.2],
  enyousi: [-1.5, 1.6],
  enmusi: [2.8, -0.8],
  haidianpark: [-3.5, 1.4],
  jiujingsanshi: [-3.5, 1.2],
  xihuayuan: [0, 0.8],
  yuquanbaotu: [0, 0.8],
  yufengta: [0, 0.6],
  foxiangge: [6.5, 1.5],
  donggongmen_xs: [0, 0.9],
};

function buildLandmarks(g, world, onlyStatic = false) {
  const labels = [];
  const lmNames = new Set();
  for (const lm of g.landmarks || []) {
    lmNames.add(lm.name);
    let anchorY = heightAt(g, lm.x, lm.z) + 0.6;
    let anchorX = lm.x;
    let anchorZ = lm.z;
    let cls = 'is-exist';
    const gone = /已毁|示意/.test(lm.status || '');
    if (gone) cls = 'is-gone';
    if (lm.type === 'peak') cls = 'is-terrain';
    if (lm.type === 'water') cls = 'is-water';
    if (onlyStatic) {
      if (MODEL_FOR_ID[lm.id]) continue;
      if (lm.type === 'peak') anchorY = heightAt(g, lm.x, lm.z) + 0.35;
      else if (lm.type === 'water') anchorY = (g.waterLevel ?? WATER_Y) + 0.2;
      const offS = LABEL_OFFSETS[lm.id];
      if (offS) { anchorX += offS[0]; anchorY += offS[1]; }
      const elS = makeLabel(lm.name, cls, () => selectLandmark(lm, elS, g), `${lm.name} · ${lm.status || ''}`);
      labels.push({ el: elS, anchor: new THREE.Vector3(anchorX, anchorY, anchorZ), lm, kind: 'lm' });
      continue;
    }
    const mesh = makeBuilding(lm, g);
    if (mesh) {
      world.add(mesh);
      mesh.updateMatrixWorld(true);
      const box3 = new THREE.Box3().setFromObject(mesh);
      anchorY = box3.max.y + 0.35;
    } else if (lm.type === 'peak') {
      anchorY = heightAt(g, lm.x, lm.z) + 0.35;
    } else if (lm.type === 'water') {
      anchorY = (g.waterLevel ?? WATER_Y) + 0.2;
    }
    const off = LABEL_OFFSETS[lm.id];
    if (off) { anchorX += off[0]; anchorY += off[1]; }
    const el = makeLabel(lm.name, cls, () => selectLandmark(lm, el, g), `${lm.name} · ${lm.status || ''}`);
    labels.push({ el, anchor: new THREE.Vector3(anchorX, anchorY, anchorZ), lm, kind: 'lm' });
  }
  for (const w of g.waterLabels || []) {
    if (lmNames.has(w.name)) continue;
    const el = makeLabel(w.name, 'is-water', null, w.name);
    labels.push({ el, anchor: new THREE.Vector3(w.x, (g.waterLevel ?? WATER_Y) + 0.25, w.z), kind: 'water' });
  }
  // 历史范围标注
  if (g.boundary && g.boundary.pts && g.boundary.pts.length > 2) {
    const xs = g.boundary.pts.map((p) => p[0]);
    const zs = g.boundary.pts.map((p) => p[1]);
    const cx = (Math.min(...xs) + Math.max(...xs)) / 2;
    const cz = Math.min(...zs) + 9;
    const el = makeLabel('畅春园历史范围（文献估算）', 'is-terrain', null, '历史范围示意');
    labels.push({ el, anchor: new THREE.Vector3(cx, 1.3, cz), kind: 'range' });
  }
  state.labels = labels;
}

const TYPE_LABEL = {
  pagoda3: '楼阁', pagoda7: '佛塔', hall: '殿宇', gate: '山门', bridge: '桥梁',
  temple: '寺宇', pavilion: '亭榭', peak: '山峰', water: '水系', spring: '泉池', park: '园址', tower: '楼阁',
};

function selectLandmark(lm, el, g) {
  state.selected = lm;
  state.labels.forEach((l) => l.el.classList.toggle('is-active', Boolean(el) && l.el === el));
  card.root.hidden = false;
  card.status.textContent = `${lm.status || ''} · ${TYPE_LABEL[lm.type] || lm.type || ''}`;
  card.name.textContent = lm.name;
  card.en.textContent = lm.en || '';
  card.note.textContent = lm.note || '';
  card.coord.textContent = `WGS84  ${lm.lat.toFixed(5)}°N, ${lm.lng.toFixed(5)}°E`;
  card.src.replaceChildren();
  (lm.src || []).forEach((s) => {
    const span = document.createElement('span');
    span.textContent = s;
    card.src.appendChild(span);
  });
  const rbox = document.getElementById('lm-restore');
  if (rbox) {
    const rid = RESTORE_FOR_ID[lm.id];
    if (rid) {
      rbox.hidden = false;
      const rimg = document.getElementById('lm-restore-img');
      rimg.src = `../assets/restore/ai/${rid}-760.webp`;
      rimg.alt = `${lm.name} AI 考据复原图`;
      document.getElementById('lm-restore-title').textContent = `${lm.name} · AI 复原图册`;
      document.getElementById('lm-restore-tier').textContent = `依据 ${RESTORE_TIER[rid] || ''} 级 · 千问图生图`;
      document.getElementById('lm-restore-link').href = `../restoration/#${rid}`;
    } else {
      rbox.hidden = true;
    }
  }
}

function clearCard() {
  state.selected = null;
  card.root.hidden = true;
  const rbox = document.getElementById('lm-restore');
  if (rbox) rbox.hidden = true;
  state.labels.forEach((l) => l.el.classList.remove('is-active'));
  document.querySelectorAll('.m3-lm-chip.is-active').forEach((x) => x.classList.remove('is-active'));
}

/* ---------------- 相机与 UI ---------------- */
function setCameraForGarden(g) {
  const ex = g.extent;
  const cx = (ex.minX + ex.maxX) / 2;
  const cz = (ex.minZ + ex.maxZ) / 2;
  const w = ex.maxX - ex.minX;
  const d = ex.maxZ - ex.minZ;
  const wide = stage.clientWidth >= 1024;
  const isXS = g.id === 'jingyiyuan';
  const shift = wide ? -w * (isXS ? 0.16 : 0.07) : 0;
  const distF = isXS ? 0.86 : (g.id === 'qingyiyuan' ? 0.73 : 0.66);
  const dist = Math.max(w, d * 1.15) * distF;
  state.center.set(cx + shift, 1.2, cz + (isXS ? d * 0.07 : 0));
  state.homeTarget.copy(state.center);
  const phi = THREE.MathUtils.degToRad(60);
  const theta = THREE.MathUtils.degToRad(22);
  state.homePos.set(
    state.center.x + dist * Math.sin(phi) * Math.sin(theta),
    state.center.y + dist * Math.cos(phi) + 2.2,
    state.center.z + dist * Math.sin(phi) * Math.cos(theta),
  );
  state.camera.position.copy(state.homePos);
  state.controls.target.copy(state.homeTarget);
  state.camera.near = Math.max(0.5, dist / 400);
  state.camera.far = dist * 8;
  state.camera.updateProjectionMatrix();
  state.controls.minDistance = dist * 0.22;
  state.controls.maxDistance = dist * 2.4;
  state.controls.update();
  state.scene.fog = new THREE.Fog(new THREE.Color(isDarkScheme() ? '#151d25' : '#e9ddc6'), dist * 1.35, dist * 3.4);
  const sun = state.sun;
  if (sun) {
    sun.position.set(cx - w * 0.32, dist * 0.62, cz + d * 0.42);
    sun.target.position.set(cx, 0.5, cz);
    sun.target.updateMatrixWorld();
    const sd = new THREE.Vector3(sun.position.x - cx, sun.position.y, sun.position.z - cz).normalize();
    if (state.waterMats) for (const m of state.waterMats) m.uniforms.uSunDir.value.copy(sd);
    const r = Math.max(w, d) + 26;
    const sc = sun.shadow.camera;
    sc.left = -r; sc.right = r; sc.top = r; sc.bottom = -r;
    sc.near = 10; sc.far = dist * 3.2;
    sc.updateProjectionMatrix();
  }
}

function updatePanel(g) {
  panel.kicker.textContent = `三维舆图 · 试作 · ${g.mountain}`;
  panel.title.textContent = g.name;
  panel.modern.textContent = g.modern || '';
  panel.summary.textContent = g.summary || '';
  panel.stats.replaceChildren();
  (g.stats || []).forEach((s) => {
    const li = document.createElement('li');
    li.textContent = s;
    panel.stats.appendChild(li);
  });
  panel.lit.replaceChildren();
  (g.lit || []).forEach((r) => {
    const li = document.createElement('li');
    const b = document.createElement('b');
    b.textContent = r.t;
    const sp = document.createElement('span');
    sp.textContent = `${r.a} · ${r.j}`;
    li.append(b, sp);
    panel.lit.appendChild(li);
  });
  tabsEl.querySelectorAll('.m3-tab').forEach((btn) => {
    btn.setAttribute('aria-selected', String(btn.dataset.gid === g.id));
  });
  const lmList = document.getElementById('panel-landmarks');
  if (lmList) {
    lmList.replaceChildren();
    (g.landmarks || []).forEach((lm) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'm3-lm-chip' + (/已毁|示意/.test(lm.status || '') ? ' is-gone' : '');
      b.textContent = lm.name;
      b.addEventListener('click', () => {
        const entry = state.labels.find((l) => l.lm === lm);
        selectLandmark(lm, entry ? entry.el : null, g);
        lmList.querySelectorAll('.m3-lm-chip').forEach((x) => x.classList.toggle('is-active', x === b));
      });
      lmList.appendChild(b);
    });
  }
}

async function buildGarden(gid) {
  const g = DATA.gardens[gid];
  if (!g) return;
  const token = ++state.buildToken;
  setLoading('加载高程与地形…');
  const dem = await loadDem(g);
  if (token !== state.buildToken) return;
  state.gid = gid;
  state.g = g;
  if (dem) {
    const ex = g.extent;
    const m = g.dem.margin ?? 42;
    state.dem = { ...dem, minX: ex.minX - m, maxX: ex.maxX + m, minZ: ex.minZ - m, maxZ: ex.maxZ + m };
  } else {
    state.dem = null;
  }
  state.wm = null;
  state.wmGid = null;
  state.pads = null;
  state.padsGid = null;
  state.treeMats = [];
  state.models = {};
  clearCard();
  state.labels.forEach((l) => l.el.remove());
  state.labels = [];
  state.waterMats = [];
  disposeWorld();

  const world = new THREE.Group();
  state.world = world;
  state.scene.add(world);
  // 模型并行加载；地形/水系/树海先构建并渲染，建筑与完整标注随后补上
  const modelP = loadModelsFor(g);

  buildTerrain(g, world);
  buildWater(g, world);
  buildShorePlants(g, world);
  buildTrees(g, world);
  buildBoundaries(g, world);
  buildPath(g, world);
  buildLandmarks(g, world, true);
  setCameraForGarden(g);
  updatePanel(g);
  applyLabelsVisibility();
  setLoading('加载建筑模型…');

  const models = await modelP;
  if (token !== state.buildToken) return;
  state.models = models;
  state.labels.forEach((l) => l.el.remove());
  state.labels = [];
  buildLandmarks(g, world, false);
  applyLabelsVisibility();
  // 模型就绪后再让阴影贴图精确覆盖一次
  if (state.sun) state.sun.shadow.needsUpdate = true;
  hideLoading();
  if (state.pendingLm) {
    const lmid = state.pendingLm;
    state.pendingLm = null;
    const entry = state.labels.find((l) => l.lm && l.lm.id === lmid);
    if (entry) selectLandmark(entry.lm, entry.el, g);
  }
}

function applyLabelsVisibility() {
  state.labels.forEach((l) => {
    l.el.classList.toggle('is-hidden', !state.showLabels);
  });
}

function projectLabels() {
  const w = stage.clientWidth;
  const h = stage.clientHeight;
  if (!w || !h) return;
  const v = new THREE.Vector3();
  for (const l of state.labels) {
    if (!state.showLabels) continue;
    v.copy(l.anchor).project(state.camera);
    if (v.z > 1 || v.z < -1 || v.x < -1.06 || v.x > 1.06 || v.y < -1.06 || v.y > 1.06) {
      l.el.style.opacity = '0';
      l.el.style.pointerEvents = 'none';
      continue;
    }
    const sx = (v.x * 0.5 + 0.5) * w;
    const sy = (-v.y * 0.5 + 0.5) * h;
    l.el.style.opacity = '1';
    l.el.style.pointerEvents = l.kind === 'lm' ? 'auto' : 'none';
    l.el.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -100%)`;
  }
}

function animate() {
  state.raf = requestAnimationFrame(animate);
  const t = state.clock.getElapsedTime();
  if (state.waterMats) {
    for (const m of state.waterMats) m.uniforms.uTime.value = t;
  }
  if (state.treeMats) {
    for (const m of state.treeMats) if (m.userData.shader) m.userData.shader.uniforms.uTime.value = t;
  }
  state.controls.update();
  state.renderer.render(state.scene, state.camera);
  projectLabels();
}

function onResize() {
  const w = stage.clientWidth;
  const h = stage.clientHeight;
  if (!w || !h) return;
  state.camera.aspect = w / h;
  state.camera.updateProjectionMatrix();
  state.renderer.setSize(w, h);
}

/* ---------------- 启动 ---------------- */
function initUI() {
  tabsEl.replaceChildren();
  ORDER.forEach((gid) => {
    const g = DATA.gardens[gid];
    if (!g) return;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'm3-tab';
    btn.setAttribute('role', 'tab');
    btn.dataset.gid = gid;
    btn.textContent = g.name;
    btn.setAttribute('aria-selected', String(gid === state.gid));
    btn.addEventListener('click', () => buildGarden(gid));
    tabsEl.appendChild(btn);
  });

  btnRotate.addEventListener('click', () => {
    state.autoRotate = !state.autoRotate;
    state.controls.autoRotate = state.autoRotate;
    btnRotate.setAttribute('aria-pressed', String(state.autoRotate));
  });
  btnLabels.addEventListener('click', () => {
    state.showLabels = !state.showLabels;
    btnLabels.setAttribute('aria-pressed', String(state.showLabels));
    applyLabelsVisibility();
    if (!state.showLabels) {
      state.labels.forEach((l) => { l.el.style.opacity = '0'; });
    }
  });
  btnReset.addEventListener('click', () => {
    state.camera.position.copy(state.homePos);
    state.controls.target.copy(state.homeTarget);
    state.controls.update();
  });
  card.close.addEventListener('click', clearCard);
  stage.addEventListener('keydown', (e) => { if (e.key === 'Escape') clearCard(); });
  window.addEventListener('keydown', (e) => { if (e.key === 'Escape') clearCard(); });
  window.addEventListener('resize', onResize);
}

function isDarkScheme() {
  if (window.SSWYTheme && typeof window.SSWYTheme.isDark === 'function') return window.SSWYTheme.isDark();
  return !!(window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
}
function makeSkyTexture() {
  const dark = isDarkScheme();
  const c = document.createElement('canvas');
  c.width = 64; c.height = 512;
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, 512);
  if (dark) {
    g.addColorStop(0, '#0d1218');
    g.addColorStop(0.42, '#17212a');
    g.addColorStop(0.72, '#222d37');
    g.addColorStop(1, '#1b242d');
  } else {
    g.addColorStop(0, '#a9c6d8');
    g.addColorStop(0.42, '#dfe3d6');
    g.addColorStop(0.72, '#f0e2c6');
    g.addColorStop(1, '#ead8b8');
  }
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 512);
  // 轻微抖动，消除 8bit 渐变色带
  const im = ctx.getImageData(0, 0, 64, 512);
  const d = im.data;
  for (let i = 0; i < d.length; i += 4) {
    const nz = (Math.random() - 0.5) * 3;
    d[i] = clamp(d[i] + nz, 0, 255);
    d[i + 1] = clamp(d[i + 1] + nz, 0, 255);
    d[i + 2] = clamp(d[i + 2] + nz, 0, 255);
  }
  ctx.putImageData(im, 0, 0);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeEnvTexture(renderer) {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 128;
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, 128);
  g.addColorStop(0, '#86aac8');
  g.addColorStop(0.42, '#d6ddd2');
  g.addColorStop(0.52, '#f3e3c6');
  g.addColorStop(0.64, '#b9a98a');
  g.addColorStop(1, '#6d6452');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 128);
  const rg = ctx.createRadialGradient(72, 40, 1, 72, 40, 40);
  rg.addColorStop(0, 'rgba(255,238,196,1)');
  rg.addColorStop(0.35, 'rgba(255,232,180,0.55)');
  rg.addColorStop(1, 'rgba(255,232,180,0)');
  ctx.fillStyle = rg;
  ctx.fillRect(20, 0, 110, 90);
  const tex = new THREE.CanvasTexture(c);
  tex.mapping = THREE.EquirectangularReflectionMapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  const pmrem = new THREE.PMREMGenerator(renderer);
  const env = pmrem.fromEquirectangular(tex).texture;
  tex.dispose();
  pmrem.dispose();
  return env;
}

function main() {
  state.renderer = initRenderer();
  state.scene = new THREE.Scene();
  state.scene.background = makeSkyTexture();
  try {
    state.scene.environment = makeEnvTexture(state.renderer);
    state.scene.environmentIntensity = 0.45;
  } catch (err) {
    console.warn('[map3d] env map failed', err);
  }
  state.camera = new THREE.PerspectiveCamera(42, stage.clientWidth / Math.max(1, stage.clientHeight), 0.5, 4000);

  const hemi = new THREE.HemisphereLight(0xe4eef5, 0x6f6549, 0.46);
  state.scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xffdfae, 2.85);
  sun.position.set(180, 260, 120);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.bias = -0.0008;
  sun.shadow.normalBias = 0.035;
  state.scene.add(sun);
  state.scene.add(sun.target);
  state.sun = sun;
  const fill = new THREE.DirectionalLight(0xbdd6e8, 0.32);
  fill.position.set(-140, 90, -160);
  state.scene.add(fill);

  state.controls = new OrbitControls(state.camera, state.renderer.domElement);
  state.controls.enableDamping = true;
  state.controls.dampingFactor = 0.07;
  state.controls.enablePan = false;
  state.controls.minPolarAngle = THREE.MathUtils.degToRad(14);
  state.controls.maxPolarAngle = THREE.MathUtils.degToRad(80);
  state.controls.autoRotate = state.autoRotate;
  state.controls.autoRotateSpeed = 0.42;

  initUI();
  btnRotate.setAttribute('aria-pressed', String(state.autoRotate));
  const q = new URLSearchParams(window.location.search);
  const qg = q.get('g');
  const qlm = q.get('lm');
  if (qlm) state.pendingLm = qlm;
  buildGarden(ORDER.includes(qg) ? qg : state.gid);
  animate();
  document.addEventListener('sswy-theme-change', () => {
    if (!state.scene) return;
    state.scene.background = makeSkyTexture();
    if (state.scene.fog) state.scene.fog.color.set(isDarkScheme() ? '#151d25' : '#e9ddc6');
  });
}

main();
