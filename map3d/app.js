/* 三山五园 · 四园三维舆图（试作）
 * 数据：window.SSWY_MAP_DATA（data.js，由 OSM / 高德 POI / 万方文献摘要生成）
 * 说明：地形为高程场推演、建筑为示意体量，非考古测绘。
 */
import * as THREE from '../demo/growth/vendor/three.module.js';
import { OrbitControls } from '../demo/growth/vendor/OrbitControls.js';
import { GLTFLoader } from './vendor/GLTFLoader.js';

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

const prefersReduced = typeof window.matchMedia === 'function'
  && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const ORDER = ['qingyiyuan', 'jingmingyuan', 'jingyiyuan', 'changchunyuan'];
const MODEL_FOR_ID = {
  foxiangge: 'foxiangge', paiyundian: 'paiyundian', shiqikongqiao: 'shiqikongqiao',
  donggongmen: 'donggongmen', donggongmen_xs: 'donggongmen',
  yufengta: 'yufengta', dongyuemiao: 'temple',
  qinzhengdian: 'qinzhengdian', xiangshansi: 'xiangshansi', jianxinzhai: 'jianxinzhai',
  jiujingsanshi: 'jiujingsanshi', enmusi: 'shanchumen', enyousi: 'shanchumen',
};
const MODEL_SCALE = { default: 0.2, shiqikongqiao: 0.16, paiyundian: 0.17, xiangshansi: 0.17, donggongmen: 0.18, shanchumen: 0.3, jiujingsanshi: 0.26, qinzhengdian: 0.23, jianxinzhai: 0.28, temple: 0.24 };
const MODEL_ROT = {};
const gltfLoader = new GLTFLoader();
const modelCache = new Map();
function loadModel(name) {
  if (!modelCache.has(name)) {
    modelCache.set(name, gltfLoader.loadAsync(`./models/${name}.glb`).then((gltf) => gltf.scene).catch((err) => {
      console.warn('[map3d] model load failed:', name, err);
      return null;
    }));
  }
  return modelCache.get(name);
}
async function preloadModelsFor(g) {
  const names = new Set();
  for (const lm of g.landmarks || []) {
    const n = MODEL_FOR_ID[lm.id];
    if (n) names.add(n);
  }
  const pairs = await Promise.all([...names].map(async (n) => [n, await loadModel(n)]));
  const map = {};
  for (const [n, sc] of pairs) if (sc) map[n] = sc;
  state.models = map;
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
};

/* ---------------- 基础工具 ---------------- */
function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

function hash2(x, z) {
  const s = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453;
  return s - Math.floor(s);
}

function heightAt(g, x, z) {
  let h = 0;
  const peaks = g.peaksLocal || [];
  for (const p of peaks) {
    const dx = (x - p.x) / p.rx;
    const dz = (z - p.z) / p.rz;
    const v = (p.top - g.baseElev) * Math.exp(-(dx * dx + dz * dz));
    if (v > h) h = v;
  }
  let rel = (h * (g.vexag || 1)) / 10;
  // 轻微地形起伏，避免完全光滑
  rel += (hash2(x * 0.31, z * 0.29) - 0.5) * 0.12;
  return LAND_Y + Math.max(0, rel);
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
  renderer.toneMappingExposure = 1.02;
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

function buildTerrain(g, world) {
  const ex = g.extent;
  const margin = 26;
  const minX = ex.minX - margin;
  const maxX = ex.maxX + margin;
  const minZ = ex.minZ - margin;
  const maxZ = ex.maxZ + margin;
  const N = 150;
  const W = maxX - minX;
  const D = maxZ - minZ;
  const geo = new THREE.PlaneGeometry(W, D, N, N);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  const colors = [];
  const cLow = new THREE.Color(g.id === 'jingyiyuan' ? '#c2ac78' : '#b7bd8d');
  const cMid = new THREE.Color(g.id === 'jingyiyuan' ? '#a86f3c' : '#8b9a6b');
  const cHigh = new THREE.Color(g.id === 'jingyiyuan' ? '#854a2f' : '#647a5c');
  const c = new THREE.Color();
  let maxH = 1;
  const heights = new Float32Array(pos.count);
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
  for (let i = 0; i < pos.count; i++) {
    const t = clamp((heights[i] - 0.1) / maxH, 0, 1);
    if (t < 0.5) c.copy(cLow).lerp(cMid, t * 2);
    else c.copy(cMid).lerp(cHigh, (t - 0.5) * 2);
    // 细碎色变
    const x = pos.getX(i), z = pos.getZ(i);
    const n = (hash2(x * 0.7, z * 0.6) - 0.5) * 0.09;
    c.offsetHSL(0, 0, n);
    colors.push(c.r, c.g, c.b);
  }
  setColorAttr(geo, colors);
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.98, metalness: 0 }));
  mesh.name = 'terrain';
  mesh.receiveShadow = true;
  world.add(mesh);

  // 远处大地面（避免边缘露底）
  const far = new THREE.Mesh(new THREE.PlaneGeometry(2400, 2400), makeMat('#e7e0cf', { roughness: 1 }));
  far.rotation.x = -Math.PI / 2;
  far.position.set((minX + maxX) / 2, 0.02, (minZ + maxZ) / 2);
  world.add(far);
}

function buildWater(g, world) {
  for (const w of g.water || []) {
    if (!w.pts || w.pts.length < 3) continue;
    const shape = new THREE.Shape();
    w.pts.forEach(([x, z], i) => {
      if (i === 0) shape.moveTo(x, -z);
      else shape.lineTo(x, -z);
    });
    shape.closePath();
    const geo = new THREE.ShapeGeometry(shape);
    geo.rotateX(-Math.PI / 2);
    const mesh = new THREE.Mesh(geo, makeMat('#4f8188', { roughness: 0.22, metalness: 0.08, transparent: true, opacity: 0.9 }));
    mesh.position.y = g.waterLevel ?? WATER_Y;
    mesh.renderOrder = 1;
    world.add(mesh);
  }
}

function polyLoop(points, y, color, dashed = false, opacity = 0.9) {
  const pts = points.map(([x, z]) => new THREE.Vector3(x, y, z));
  if (pts.length < 2) return null;
  const geo = new THREE.BufferGeometry().setFromPoints([...pts, pts[0]]);
  const mat = dashed
    ? new THREE.LineDashedMaterial({ color: new THREE.Color(color), dashSize: 1.4, gapSize: 0.9, transparent: true, opacity })
    : new THREE.LineBasicMaterial({ color: new THREE.Color(color), transparent: true, opacity });
  const line = new THREE.Line(geo, mat);
  if (dashed) line.computeLineDistances();
  return line;
}

function buildBoundaries(g, world) {
  const b = g.boundary;
  if (b && b.pts && b.pts.length > 2) {
    // 半透明历史范围面
    const shape = new THREE.Shape();
    b.pts.forEach(([x, z], i) => { if (i === 0) shape.moveTo(x, -z); else shape.lineTo(x, -z); });
    shape.closePath();
    const fillGeo = new THREE.ShapeGeometry(shape);
    fillGeo.rotateX(-Math.PI / 2);
    const fill = new THREE.Mesh(fillGeo, new THREE.MeshBasicMaterial({ color: 0xb58c46, transparent: true, opacity: 0.1, depthWrite: false }));
    fill.position.y = 0.2;
    world.add(fill);
    const line = polyLoop(b.pts, 0.24, '#a8833f', true, 0.95);
    if (line) world.add(line);
  }
  if (g.parkBoundary && g.parkBoundary.length > 2) {
    const line = polyLoop(g.parkBoundary, 0.2, '#5e7d55', false, 0.65);
    if (line) world.add(line);
  }
}

function buildPath(g, world) {
  const pts = g.path || [];
  if (pts.length < 2) return;
  const out = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const [x0, z0] = pts[i];
    const [x1, z1] = pts[i + 1];
    const steps = Math.max(4, Math.round(Math.hypot(x1 - x0, z1 - z0) / 2));
    for (let k = 0; k <= steps; k++) {
      const t = k / steps;
      const x = x0 + (x1 - x0) * t;
      const z = z0 + (z1 - z0) * t;
      let y = heightAt(g, x, z) + 0.12;
      if (g.waterLevel != null) y = Math.max(y, (g.waterLevel || WATER_Y) + 0.12);
      out.push(new THREE.Vector3(x, y, z));
    }
  }
  const geo = new THREE.BufferGeometry().setFromPoints(out);
  const mat = new THREE.LineDashedMaterial({ color: 0xb58c46, dashSize: 1.1, gapSize: 0.7, transparent: true, opacity: 0.9 });
  const line = new THREE.Line(geo, mat);
  line.computeLineDistances();
  world.add(line);
}

function makeBuilding(lm, g) {
  const x = lm.x, z = lm.z;
  let y = heightAt(g, x, z);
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
    if (lm.type === 'bridge') y = Math.max(y, waterY + 0.04);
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

function buildTrees(g, world) {
  const counts = { jingyiyuan: 520, qingyiyuan: 190, jingmingyuan: 150, changchunyuan: 110 };
  const count = counts[g.id] || 120;
  const rng = mulberry32(g.id.length * 7919 + 13);
  const ex = g.extent;
  const minX = ex.minX - 8, maxX = ex.maxX + 8, minZ = ex.minZ - 8, maxZ = ex.maxZ + 8;
  const water = g.water || [];
  const autumn = g.id === 'jingyiyuan';
  const palette = autumn ? ['#9c4a2a', '#b5672f', '#c9903c', '#7d803f', '#a8562e'] : ['#5f7a55', '#6f8a5f', '#4f6a4c', '#7c8f63'];
  const geo = new THREE.ConeGeometry(0.42, 1.25, 5);
  geo.translate(0, 0.625, 0);
  const mat = new THREE.MeshStandardMaterial({ roughness: 0.95, metalness: 0 });
  const inst = new THREE.InstancedMesh(geo, mat, count);
  const dummy = new THREE.Object3D();
  const color = new THREE.Color();
  let placed = 0, guard = 0;
  while (placed < count && guard < count * 12) {
    guard += 1;
    const x = minX + rng() * (maxX - minX);
    const z = minZ + rng() * (maxZ - minZ);
    let inWater = false;
    for (const w of water) {
      if (pointInPoly(x, z, w.pts)) { inWater = true; break; }
    }
    if (inWater) continue;
    const h = heightAt(g, x, z);
    if (autumn && h < 0.55 && rng() < 0.72) continue;
    if (!autumn && h > 0.5 && rng() < 0.45) continue;
    const sc = 0.7 + rng() * 0.9;
    dummy.position.set(x, h, z);
    dummy.scale.set(sc, sc * (0.9 + rng() * 0.4), sc);
    dummy.rotation.y = rng() * Math.PI * 2;
    dummy.updateMatrix();
    inst.setMatrixAt(placed, dummy.matrix);
    color.set(palette[Math.floor(rng() * palette.length)]);
    inst.setColorAt(placed, color);
    placed += 1;
  }
  inst.count = placed;
  inst.instanceMatrix.needsUpdate = true;
  if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
  inst.frustumCulled = false;
  inst.castShadow = true;
  world.add(inst);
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
  wanshoushan: [-11, 1.8],
  yuquanshan: [-6, 0.9],
  paiyundian: [-1, -0.2],
  enyousi: [-1.5, 1.6],
  enmusi: [2.8, -0.8],
  haidianpark: [-3.5, 1.4],
  jiujingsanshi: [-3.5, 1.2],
  xihuayuan: [0, 0.8],
  yufengta: [0, 0.6],
  foxiangge: [1.5, 1.0],
  donggongmen_xs: [0, 0.4],
};

function buildLandmarks(g, world) {
  const labels = [];
  for (const lm of g.landmarks || []) {
    let anchorY = heightAt(g, lm.x, lm.z) + 0.6;
    let anchorX = lm.x;
    let anchorZ = lm.z;
    let cls = 'is-exist';
    const gone = /已毁|示意/.test(lm.status || '');
    if (gone) cls = 'is-gone';
    if (lm.type === 'peak') cls = 'is-terrain';
    if (lm.type === 'water') cls = 'is-water';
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
}

function clearCard() {
  state.selected = null;
  card.root.hidden = true;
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
  state.scene.fog = new THREE.Fog(new THREE.Color('#e7e0cf'), dist * 1.25, dist * 2.9);
  const sun = state.sun;
  if (sun) {
    sun.position.set(cx + w * 0.18, dist * 0.85, cz + d * 0.35);
    sun.target.position.set(cx, 0.5, cz);
    sun.target.updateMatrixWorld();
    const r = Math.max(w, d) * 0.65;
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
  await preloadModelsFor(g);
  if (token !== state.buildToken) return;
  state.gid = gid;
  state.g = g;
  clearCard();
  // remove labels
  state.labels.forEach((l) => l.el.remove());
  state.labels = [];
  disposeWorld();

  const world = new THREE.Group();
  state.world = world;
  state.scene.add(world);

  buildTerrain(g, world);
  buildWater(g, world);
  buildTrees(g, world);
  buildBoundaries(g, world);
  buildPath(g, world);
  buildLandmarks(g, world);

  setCameraForGarden(g);
  updatePanel(g);
  applyLabelsVisibility();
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

function main() {
  state.renderer = initRenderer();
  state.scene = new THREE.Scene();
  state.scene.background = new THREE.Color('#e7e0cf');
  state.camera = new THREE.PerspectiveCamera(42, stage.clientWidth / Math.max(1, stage.clientHeight), 0.5, 4000);

  const hemi = new THREE.HemisphereLight(0xfff8ea, 0x6b6952, 0.95);
  state.scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xfff1d6, 2.5);
  sun.position.set(180, 260, 120);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.02;
  state.scene.add(sun);
  state.scene.add(sun.target);
  state.sun = sun;
  const fill = new THREE.DirectionalLight(0xcfe0ee, 0.45);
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
  buildGarden(state.gid);
  animate();
}

main();
