// 程序化清式歇山殿宇（形制示意）与庭院：几何构建 + 生长进度模型
import * as THREE from '../vendor/three.module.js';
import { createMaterials } from './materials.js';
import {
  clamp01, seg, easeOutCubic, easeInOutCubic, easeOutBack, boxGeo, concatGeos, gridSurface,
} from './util.js';

export const STAGES = [
  { key: 'site', label: '场地', desc: '夯土场院、青砖墁地与月河水面先铺开', range: [0.0, 0.11] },
  { key: 'base', label: '台基', desc: '汉白玉须弥座自地面升起，束腰、上枋层层叠出', range: [0.06, 0.27] },
  { key: 'steps', label: '踏跺', desc: '月台前的踏跺与丹陛御路逐级落位', range: [0.22, 0.37] },
  { key: 'cols', label: '柱网', desc: '檐柱与金柱自柱顶石上依次立起', range: [0.32, 0.52] },
  { key: 'beams', label: '梁枋', desc: '大额枋、平板枋与斗栱在柱头合拢', range: [0.48, 0.66] },
  { key: 'roof', label: '屋顶', desc: '举折曲面自檐口向上生长，正脊、垂脊与山花落定', range: [0.62, 0.84] },
  { key: 'deco', label: '匾额·装修', desc: '隔扇门窗合围，御书匾额悬于明间檐下', range: [0.78, 0.92] },
  { key: 'trees', label: '树木', desc: '松柏与银杏长成，庭院收束成形', range: [0.86, 1.0] },
];

const H = {
  baseTop: 1.6,
  colH: 5.2,
  colZ: 7.4,
  colX: 11.3,
  eave: 8.14,
  rise: 4.9,
  W2: 13.7,
  D2: 9.8,
  R: 9.4,
  VG: 0.46,
};
const COL_TOP = H.baseTop + H.colH; // 6.8
const STEP_RUN = 0.42;
const STEP_RISE = 0.2;
const STEP_N = 8;
const STEP_Z0 = 15.7;

export function createWorld() {
  const { m, textures } = createMaterials();
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0xf0ddbf, 62, 170);

  /* ================= 天空穹顶 ================= */
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      cTop: { value: new THREE.Color(0xe6cfa6) },
      cMid: { value: new THREE.Color(0xf6e8cf) },
      cBot: { value: new THREE.Color(0xefd8b6) },
      sunDir: { value: new THREE.Vector3(26, 34, 20).normalize() },
    },
    vertexShader: `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `
      varying vec3 vDir;
      uniform vec3 cTop; uniform vec3 cMid; uniform vec3 cBot; uniform vec3 sunDir;
      void main() {
        float h = clamp(vDir.y * 0.5 + 0.5, 0.0, 1.0);
        vec3 col = mix(cBot, cMid, smoothstep(0.42, 0.56, h));
        col = mix(col, cTop, smoothstep(0.56, 0.95, h));
        float s = max(dot(normalize(vDir), normalize(sunDir)), 0.0);
        col += vec3(1.0, 0.86, 0.62) * pow(s, 18.0) * 0.28;
        gl_FragColor = vec4(col, 1.0);
      }`,
  });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(260, 32, 16), skyMat);
  scene.add(sky);

  /* ================= 灯光 ================= */
  const hemi = new THREE.HemisphereLight(0xfff2dd, 0x9a7b57, 0.95);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xffe1b4, 2.35);
  sun.position.set(26, 36, 21);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.left = -30;
  sun.shadow.camera.right = 30;
  sun.shadow.camera.top = 30;
  sun.shadow.camera.bottom = -26;
  sun.shadow.camera.near = 6;
  sun.shadow.camera.far = 100;
  sun.shadow.bias = -0.0005;
  sun.shadow.normalBias = 0.035;
  scene.add(sun);
  scene.add(sun.target);
  sun.target.position.set(0, 3, 2);
  const fill = new THREE.DirectionalLight(0xc9dbe6, 0.42);
  fill.position.set(-22, 16, -18);
  scene.add(fill);

  /* ================= 场地 ================= */
  const ground = new THREE.Group();
  const plate = new THREE.Mesh(new THREE.BoxGeometry(84, 0.92, 64), m.earth);
  plate.position.y = -0.46;
  plate.receiveShadow = true;
  ground.add(plate);
  const paving = new THREE.Mesh(new THREE.BoxGeometry(54, 0.12, 44), m.paving);
  paving.position.y = 0.02;
  paving.receiveShadow = true;
  ground.add(paving);
  const flatDisc = (r, mat, sx, sz, x, y, z) => {
    const g = new THREE.CircleGeometry(r, 40);
    g.rotateX(-Math.PI / 2);
    const mesh = new THREE.Mesh(g, mat);
    mesh.scale.set(sx, 1, sz);
    mesh.position.set(x, y, z);
    mesh.receiveShadow = true;
    return mesh;
  };
  ground.add(flatDisc(1, m.grass, 11, 7.4, -33.5, 0.02, 12.5));
  ground.add(flatDisc(1, m.grass, 9, 6, 33.5, 0.02, -11));
  ground.add(flatDisc(1, m.grass, 8, 5, -34, 0.02, -10));
  const pond = flatDisc(1, m.water, 7.2, 4.3, -33.5, 0.035, 12.5);
  pond.castShadow = false;
  ground.add(pond);
  // 池岸汀步
  const bankGeos = [];
  for (let i = 0; i < 9; i++) {
    const a = -0.4 + i * 0.36;
    bankGeos.push(boxGeo(1.5, 0.22, 0.9, -33.5 + Math.cos(a) * 8.2, 0.11, 12.5 + Math.sin(a) * 5.2, 0, -a, 0));
  }
  const bank = new THREE.Mesh(concatGeos(bankGeos), m.marblePlain);
  bank.castShadow = true;
  bank.receiveShadow = true;
  ground.add(bank);
  scene.add(ground);

  /* ================= 建筑组（原点 = 台基底面中心） ================= */
  const hall = new THREE.Group();
  scene.add(hall);

  /* ---- 台基（须弥座五层 + 月台），合并为一个网格 ---- */
  const tiers = [
    [30.0, 20.4, 0.26],
    [29.2, 19.6, 0.2],
    [28.6, 19.0, 0.52],
    [29.6, 20.0, 0.22],
    [30.6, 21.0, 0.4],
  ];
  const baseGeos = [];
  let cy = 0;
  for (const [w, d, h] of tiers) {
    baseGeos.push(boxGeo(w, h, d, 0, cy + h / 2, 0));
    cy += h;
  }
  baseGeos.push(boxGeo(14.0, 1.6, 5.2, 0, 0.8, 13.1));
  baseGeos.push(boxGeo(14.8, 0.3, 5.8, 0, 0.15, 13.1));
  baseGeos.push(boxGeo(14.4, 0.16, 5.6, 0, 1.52, 13.1));
  const baseMesh = new THREE.Mesh(concatGeos(baseGeos), m.marble);
  baseMesh.castShadow = true;
  baseMesh.receiveShadow = true;
  hall.add(baseMesh);

  /* ---- 栏杆（望柱 + 栏板 + 寻杖），合并为一个网格，自台面向上长出 ---- */
  const railGeos = [];
  const railRun = (x1, z1, x2, z2) => {
    const dx = x2 - x1;
    const dz = z2 - z1;
    const len = Math.hypot(dx, dz);
    const ang = -Math.atan2(dz, dx);
    const mx = (x1 + x2) / 2;
    const mz = (z1 + z2) / 2;
    railGeos.push(boxGeo(len, 0.12, 0.24, mx, 0.06, mz, 0, ang, 0));
    railGeos.push(boxGeo(len - 0.3, 0.5, 0.1, mx, 0.48, mz, 0, ang, 0));
    railGeos.push(boxGeo(len, 0.12, 0.16, mx, 0.92, mz, 0, ang, 0));
    const n = Math.max(2, Math.round(len / 1.7) + 1);
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1);
      const px = x1 + dx * t;
      const pz = z1 + dz * t;
      railGeos.push(boxGeo(0.22, 1.06, 0.22, px, 0.53, pz));
      railGeos.push(boxGeo(0.32, 0.1, 0.32, px, 1.1, pz));
    }
  };
  railRun(-15.0, -10.3, 15.0, -10.3);
  railRun(-15.0, -10.3, -15.0, 10.3);
  railRun(15.0, -10.3, 15.0, 10.3);
  railRun(-15.0, 10.3, -7.35, 10.3);
  railRun(7.35, 10.3, 15.0, 10.3);
  railRun(-6.85, 10.6, -6.85, 15.3);
  railRun(6.85, 10.6, 6.85, 15.3);
  railRun(-6.85, 15.3, -2.45, 15.3);
  railRun(2.45, 15.3, 6.85, 15.3);
  const railMesh = new THREE.Mesh(concatGeos(railGeos), m.marblePlain);
  railMesh.position.y = H.baseTop;
  railMesh.castShadow = true;
  railMesh.receiveShadow = true;
  const railGroup = new THREE.Group();
  railGroup.add(railMesh);
  hall.add(railGroup);

  /* ---- 踏跺（三级 flights，逐级落位） + 丹陛御路 ---- */
  const stepMeshes = [];
  const flights = [
    { x: -4.6, w: 4.4 },
    { x: 0, w: 4.2 },
    { x: 4.6, w: 4.4 },
  ];
  for (const f of flights) {
    for (let k = 0; k < STEP_N; k++) {
      const zLen = (k + 1) * STEP_RUN;
      const g = new THREE.BoxGeometry(f.w, STEP_RISE, zLen);
      g.translate(0, STEP_RISE / 2, 0);
      const mesh = new THREE.Mesh(g, m.marble);
      mesh.position.set(f.x, k * STEP_RISE, STEP_Z0 + zLen / 2);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.visible = false;
      hall.add(mesh);
      stepMeshes.push({ mesh, k, baseY: k * STEP_RISE, baseZ: STEP_Z0 + zLen / 2 });
    }
  }
  const rampLen = Math.hypot(STEP_N * STEP_RUN, STEP_N * STEP_RISE) + 0.3;
  const ramp = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.2, rampLen), m.danbi);
  const RAMP_POS = new THREE.Vector3(0, 0.88, STEP_Z0 + (STEP_N * STEP_RUN) / 2);
  ramp.position.copy(RAMP_POS);
  ramp.rotation.x = Math.atan2(STEP_N * STEP_RISE, STEP_N * STEP_RUN);
  ramp.castShadow = true;
  ramp.receiveShadow = true;
  ramp.visible = false;
  hall.add(ramp);

  /* ---- 柱网（檐柱 16 + 金柱 8）与柱顶石 ---- */
  const columnDefs = [];
  for (const x of [2.3, -2.3, 6.8, -6.8, 11.3, -11.3]) {
    columnDefs.push({ x, z: H.colZ, r: 0.33, inner: false });
  }
  columnDefs.push({ x: H.colX, z: 2.5, r: 0.33, inner: false });
  columnDefs.push({ x: H.colX, z: -2.5, r: 0.33, inner: false });
  columnDefs.push({ x: -H.colX, z: 2.5, r: 0.33, inner: false });
  columnDefs.push({ x: -H.colX, z: -2.5, r: 0.33, inner: false });
  for (const x of [3.2, -3.2, 8.8, -8.8]) {
    for (const z of [2.6, -2.6]) columnDefs.push({ x, z, r: 0.37, inner: true });
  }
  for (const x of [2.3, -2.3, 6.8, -6.8, 11.3, -11.3]) {
    columnDefs.push({ x, z: -H.colZ, r: 0.33, inner: false });
  }
  const columns = columnDefs.map((d, i) => {
    const g = new THREE.CylinderGeometry(d.r * 0.9, d.r, H.colH, 12);
    g.translate(0, H.colH / 2, 0);
    const mesh = new THREE.Mesh(g, m.column);
    mesh.position.set(d.x, H.baseTop, d.z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.visible = false;
    hall.add(mesh);
    const sg = new THREE.CylinderGeometry(0.52, 0.58, 0.2, 14);
    const stone = new THREE.Mesh(sg, m.marblePlain);
    stone.position.set(d.x, H.baseTop + 0.1, d.z);
    stone.castShadow = true;
    stone.receiveShadow = true;
    stone.visible = false;
    hall.add(stone);
    return { mesh, stone, i, n: columnDefs.length, inner: d.inner };
  });

  /* ---- 梁枋：大额枋（彩画）+ 平板枋 ---- */
  const beamDefs = [
    { w: 22.6, h: 0.56, d: 0.42, x: 0, y: COL_TOP + 0.28, z: H.colZ, len: 22.6 },
    { w: 22.6, h: 0.56, d: 0.42, x: 0, y: COL_TOP + 0.28, z: -H.colZ, len: 22.6 },
    { w: 0.42, h: 0.56, d: 14.8, x: H.colX, y: COL_TOP + 0.28, z: 0, len: 14.8 },
    { w: 0.42, h: 0.56, d: 14.8, x: -H.colX, y: COL_TOP + 0.28, z: 0, len: 14.8 },
    { w: 17.6, h: 0.5, d: 0.38, x: 0, y: COL_TOP + 0.25, z: 2.6, len: 17.6 },
    { w: 17.6, h: 0.5, d: 0.38, x: 0, y: COL_TOP + 0.25, z: -2.6, len: 17.6 },
    { w: 0.38, h: 0.5, d: 5.2, x: 8.8, y: COL_TOP + 0.25, z: 0, len: 5.2 },
    { w: 0.38, h: 0.5, d: 5.2, x: -8.8, y: COL_TOP + 0.25, z: 0, len: 5.2 },
  ];
  const beams = beamDefs.map((b, i) => {
    const mat = m.beam.clone();
    mat.map = m.beam.map.clone();
    mat.map.repeat.set(Math.max(1, b.len / 2.5), 1);
    mat.map.needsUpdate = true;
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(b.w, b.h, b.d), mat);
    mesh.position.set(b.x, b.y, b.z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.visible = false;
    hall.add(mesh);
    return { mesh, baseY: b.y, i, n: beamDefs.length };
  });
  const flatDefs = [
    [22.6, 0.16, 0.56, 0, 7.44, H.colZ],
    [22.6, 0.16, 0.56, 0, 7.44, -H.colZ],
    [0.56, 0.16, 14.8, H.colX, 7.44, 0],
    [0.56, 0.16, 14.8, -H.colX, 7.44, 0],
  ];
  const flatGroup = new THREE.Group();
  for (const [w, h, d, x, y, z] of flatDefs) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m.flatBeam);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    flatGroup.add(mesh);
  }
  flatGroup.visible = false;
  hall.add(flatGroup);

  /* ---- 斗栱（简化：坐斗 + 翘 + 昂 + 升），合并为青/绿两个网格 ---- */
  const dgBlue = [];
  const dgGreen = [];
  const dgUnit = (x, z, axis) => {
    dgGreen.push(boxGeo(0.36, 0.2, 0.36, x, 0.1, z));
    if (axis === 'x') {
      dgBlue.push(boxGeo(0.8, 0.15, 0.16, x, 0.3, z));
      dgBlue.push(boxGeo(0.16, 0.16, 0.94, x, 0.45, z + Math.sign(z) * 0.12));
      dgBlue.push(boxGeo(0.16, 0.13, 1.12, x, 0.57, z + Math.sign(z) * 0.24));
      dgGreen.push(boxGeo(0.2, 0.14, 0.2, x + 0.3, 0.43, z));
      dgGreen.push(boxGeo(0.2, 0.14, 0.2, x - 0.3, 0.43, z));
    } else {
      dgBlue.push(boxGeo(0.16, 0.15, 0.8, x, 0.3, z));
      dgBlue.push(boxGeo(0.94, 0.16, 0.16, x + Math.sign(x) * 0.12, 0.45, z));
      dgBlue.push(boxGeo(1.12, 0.13, 0.16, x + Math.sign(x) * 0.24, 0.57, z));
      dgGreen.push(boxGeo(0.2, 0.14, 0.2, x, 0.43, z + 0.3));
      dgGreen.push(boxGeo(0.2, 0.14, 0.2, x, 0.43, z - 0.3));
    }
  };
  for (let x = -11.0; x <= 11.01; x += 1.1) {
    dgUnit(x, H.colZ, 'x');
    dgUnit(x, -H.colZ, 'x');
  }
  for (let z = -6.6; z <= 6.61; z += 1.1) {
    dgUnit(H.colX, z, 'z');
    dgUnit(-H.colX, z, 'z');
  }
  const dgGroup = new THREE.Group();
  dgGroup.position.y = 7.52;
  const dgBlueMesh = new THREE.Mesh(concatGeos(dgBlue), m.dgBlue);
  const dgGreenMesh = new THREE.Mesh(concatGeos(dgGreen), m.dgGreen);
  for (const mesh of [dgBlueMesh, dgGreenMesh]) {
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    dgGroup.add(mesh);
  }
  dgGroup.visible = false;
  hall.add(dgGroup);

  /* ================= 屋顶（歇山：举折曲面 + 翼角起翘） ================= */
  const { eave, rise, W2, D2, R, VG } = H;
  const prof = (a) => clamp01((Math.abs(a) - 0.55) / 0.45);
  const cornerLift = (a, v) => 0.85 * Math.pow(prof(a), 2.2) * Math.pow(1 - v, 2);
  const cornerFlare = (a, v) => 0.8 * Math.pow(prof(a), 2.0) * Math.pow(1 - v, 2);
  const mainPoint = (u, v, sz) => {
    const vv = Math.min(v / VG, 1);
    const xMax = W2 - (W2 - R) * vv;
    const fl = cornerFlare(u, v);
    const su = Math.sign(u) || 1;
    return [
      u * xMax + su * fl,
      rise * Math.pow(v, 1.45) + cornerLift(u, v),
      sz * (D2 * (1 - v) + fl * 0.7),
    ];
  };
  const endPoint = (s, q, sx) => {
    const v = VG * (1 - q);
    const zHalf = D2 * (1 - v);
    const fl = cornerFlare(s, v);
    const xa = R + (W2 - R) * q + fl;
    const ss = Math.sign(s) || 1;
    return [
      sx * xa,
      rise * Math.pow(v, 1.45) + cornerLift(s, v),
      s * zHalf + ss * fl * 0.7,
    ];
  };
  const roofGeos = [];
  const mainUV = (s, t) => [s * 34, t * 3.5];
  for (const sz of [1, -1]) {
    roofGeos.push(gridSurface(28, 14, (s, t) => {
      const p = mainPoint(s * 2 - 1, t, sz);
      const uv = mainUV(s, t);
      return [p[0], p[1], p[2], uv[0], uv[1]];
    }));
  }
  for (const sx of [1, -1]) {
    roofGeos.push(gridSurface(14, 10, (s, t) => {
      const p = endPoint(s * 2 - 1, t, sx);
      return [p[0], p[1], p[2], s * 12, t * 2.2];
    }));
  }
  const roofGroup = new THREE.Group();
  roofGroup.position.y = eave;
  roofGroup.visible = false;
  hall.add(roofGroup);
  const roofMesh = new THREE.Mesh(concatGeos(roofGeos), m.roof);
  roofMesh.castShadow = true;
  roofMesh.receiveShadow = true;
  roofGroup.add(roofMesh);

  // 连檐（檐口朱红压边）
  const trimGeos = [
    boxGeo(2 * W2 + 0.4, 0.2, 0.22, 0, -0.06, D2 - 0.1),
    boxGeo(2 * W2 + 0.4, 0.2, 0.22, 0, -0.06, -(D2 - 0.1)),
    boxGeo(0.22, 0.2, 2 * D2 + 0.4, W2 - 0.1, -0.06, 0),
    boxGeo(0.22, 0.2, 2 * D2 + 0.4, -(W2 - 0.1), -0.06, 0),
  ];
  const trim = new THREE.Mesh(concatGeos(trimGeos), m.eave);
  trim.castShadow = true;
  roofGroup.add(trim);

  // 山花（两端红色三角） + 金色团花
  const zg = D2 * (1 - VG);
  const yG = rise * Math.pow(VG, 1.45);
  const gableShape = new THREE.Shape();
  gableShape.moveTo(-zg, yG);
  gableShape.lineTo(zg, yG);
  gableShape.lineTo(0, rise);
  gableShape.closePath();
  for (const sx of [1, -1]) {
    const gg = new THREE.ShapeGeometry(gableShape);
    gg.rotateY(Math.PI / 2);
    gg.translate(sx * (R - 0.05), 0, 0);
    const gm = new THREE.Mesh(gg, m.gable);
    gm.castShadow = true;
    roofGroup.add(gm);
    const coin = new THREE.Mesh(new THREE.CircleGeometry(0.34, 18), m.gold);
    coin.rotation.y = sx * (Math.PI / 2);
    coin.position.set(sx * (R + 0.02), yG + (rise - yG) * 0.42, 0);
    roofGroup.add(coin);
  }

  // 脊饰组：正脊、吻兽、四条垂脊/戗脊（随屋顶后段淡入）
  const ridgeGroup = new THREE.Group();
  roofGroup.add(ridgeGroup);
  const ridgeMats = [m.ridge.clone(), m.ridge.clone()];
  ridgeMats.forEach((mm) => {
    mm.transparent = true;
    mm.opacity = 0;
  });
  for (const sz of [1, -1]) {
    const pts = [];
    for (let k = 0; k <= 20; k++) {
      const v = k / 20;
      const p = mainPoint(1, v, sz);
      pts.push(new THREE.Vector3(p[0] * 0.985, p[1] + 0.1, p[2] * 0.985));
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 22, 0.17, 5, false), ridgeMats[0]);
    tube.castShadow = true;
    ridgeGroup.add(tube);
  }
  const ridgeBox = new THREE.Mesh(new THREE.BoxGeometry(2 * R + 0.5, 0.44, 0.4), ridgeMats[1]);
  ridgeBox.position.set(0, rise + 0.18, 0);
  ridgeBox.castShadow = true;
  ridgeGroup.add(ridgeBox);
  for (const sx of [1, -1]) {
    const wen = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.66, 0.46), ridgeMats[1]);
    wen.position.set(sx * (R + 0.1), rise + 0.56, 0);
    wen.rotation.z = sx * -0.16;
    wen.castShadow = true;
    ridgeGroup.add(wen);
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.34, 0.32), ridgeMats[1]);
    tail.position.set(sx * (R - 0.08), rise + 0.82, 0);
    tail.rotation.z = sx * 0.4;
    ridgeGroup.add(tail);
  }
  ridgeGroup.visible = false;

  /* ---- 装修：隔扇门窗与墙身（自下而上合围） ---- */
  const encGroup = new THREE.Group();
  encGroup.position.y = H.baseTop;
  hall.add(encGroup);
  const encPanels = [];
  const encH = 5.25;
  const frontEdges = [-8.8, -5.6, -2.0, 2.0, 5.6, 8.8];
  for (let i = 0; i < 5; i++) {
    const w = frontEdges[i + 1] - frontEdges[i] - 0.08;
    const g = new THREE.BoxGeometry(w, encH, 0.16);
    g.translate(0, encH / 2, 0);
    const mesh = new THREE.Mesh(g, m.lattice);
    mesh.position.set((frontEdges[i] + frontEdges[i + 1]) / 2, 0, 2.6);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.visible = false;
    encGroup.add(mesh);
    encPanels.push(mesh);
  }
  for (const sx of [1, -1]) {
    const g = new THREE.BoxGeometry(0.16, encH, 5.16);
    g.translate(0, encH / 2, 0);
    const mesh = new THREE.Mesh(g, m.wall);
    mesh.position.set(sx * 8.8, 0, 0);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.visible = false;
    encGroup.add(mesh);
    encPanels.push(mesh);
  }
  const backEdges = [-8.8, -2.9, 2.9, 8.8];
  for (let i = 0; i < 3; i++) {
    const w = backEdges[i + 1] - backEdges[i] - 0.08;
    const g = new THREE.BoxGeometry(w, encH, 0.16);
    g.translate(0, encH / 2, 0);
    const mesh = new THREE.Mesh(g, m.wall);
    mesh.position.set((backEdges[i] + backEdges[i + 1]) / 2, 0, -2.6);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.visible = false;
    encGroup.add(mesh);
    encPanels.push(mesh);
  }

  /* ---- 匾额（悬于明间檐下，前倾） ---- */
  const plaque = new THREE.Mesh(
    new THREE.BoxGeometry(3.2, 1.14, 0.14),
    [m.gold, m.gold, m.gold, m.gold, m.plaque, m.gold],
  );
  const PLAQUE_POS = new THREE.Vector3(0, 6.3, 7.92);
  plaque.position.copy(PLAQUE_POS);
  plaque.rotation.x = 0.1;
  plaque.castShadow = true;
  plaque.visible = false;
  hall.add(plaque);

  /* ================= 树木与山石 ================= */
  const ico = new THREE.IcosahedronGeometry(1, 1);
  const swayers = [];
  const treeDefs = [
    [-18.2, 10.8, 'ginkgo', 1.05],
    [18.4, 10.2, 'ginkgo', 0.98],
    [-17.6, -8.8, 'pine', 1.12],
    [17.8, -8.4, 'pine', 1.16],
    [-12.6, -13.4, 'cypress', 0.98],
    [12.8, -13.6, 'pine', 0.92],
    [24.6, 1.6, 'pine', 1.2],
    [-25.2, -2.2, 'cypress', 1.06],
    [-36.0, 18.2, 'ginkgo', 0.9],
    [27.6, 14.2, 'pine', 0.96],
    [-35.2, 6.2, 'pine', 0.9],
    [25.6, 17.0, 'cypress', 0.78],
  ];
  const trees = treeDefs.map(([x, z, kind, s], idx) => {
    const g = new THREE.Group();
    g.position.set(x, 0.04, z);
    const trunkH = (kind === 'ginkgo' ? 3.9 : kind === 'cypress' ? 2.9 : 3.4) * s;
    const trunkR = (kind === 'ginkgo' ? 0.27 : 0.22) * s;
    const tg = new THREE.CylinderGeometry(trunkR * 0.7, trunkR, trunkH, 7);
    tg.translate(0, trunkH / 2, 0);
    const trunk = new THREE.Mesh(tg, m.trunk);
    trunk.castShadow = true;
    trunk.receiveShadow = true;
    g.add(trunk);
    let defs;
    if (kind === 'ginkgo') {
      defs = [
        [1.95, 1.55, 1.75, 0, trunkH * 0.92, 0, 'ginkgo'],
        [1.4, 1.2, 1.35, 0.95, trunkH * 1.16, 0.3, 'ginkgo2'],
        [1.22, 1.05, 1.15, -0.88, trunkH * 1.07, -0.25, 'ginkgo'],
        [0.95, 0.9, 0.9, 0.1, trunkH * 1.36, 0.1, 'ginkgo2'],
      ];
    } else if (kind === 'cypress') {
      defs = [
        [1.05, 2.2, 1.05, 0, trunkH * 0.82, 0, 'cypress'],
        [0.8, 1.5, 0.8, 0, trunkH * 1.22, 0, 'cypress'],
        [0.52, 0.95, 0.52, 0, trunkH * 1.52, 0, 'cypress'],
      ];
    } else {
      defs = [
        [2.15, 1.0, 2.05, 0, trunkH * 0.88, 0, 'pine'],
        [1.72, 0.92, 1.66, 0.38, trunkH * 1.06, 0.22, 'pine2'],
        [1.36, 0.84, 1.3, -0.32, trunkH * 1.22, -0.16, 'pine'],
        [0.9, 0.7, 0.86, 0.12, trunkH * 1.38, 0.1, 'pine2'],
      ];
    }
    const blobs = defs.map(([sx, sy, sz, bx, by, bz, matName], j) => {
      const mesh = new THREE.Mesh(ico, m[matName]);
      mesh.position.set(bx * s, by, bz * s);
      mesh.scale.set(0.001, 0.001, 0.001);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.visible = false;
      g.add(mesh);
      return { mesh, sx: sx * s, sy: sy * s, sz: sz * s, start: 0.2 + j * 0.11 };
    });
    g.visible = false;
    scene.add(g);
    const phase = idx * 1.37 + 0.4;
    swayers.push({ g, phase });
    return { g, trunk, blobs, idx, n: treeDefs.length };
  });

  const rockDefs = [
    [-24.8, 9.2, 1.5, 0.9, 1.1, 0.4],
    [-26.4, 12.6, 1.1, 0.7, 0.9, 1.7],
    [22.2, -15.4, 1.7, 1.0, 1.2, 2.6],
    [-27.2, 18.4, 1.2, 0.75, 1.0, 3.3],
    [31.0, 8.6, 1.9, 1.0, 1.3, 5.1],
  ];
  const rocks = rockDefs.map(([x, z, sx, sy, sz, rot], i) => {
    const mesh = new THREE.Mesh(ico, m.rock);
    mesh.position.set(x, 0.04, z);
    mesh.rotation.y = rot;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.visible = false;
    mesh.userData = { sx, sy, sz };
    scene.add(mesh);
    return { mesh, i, n: rockDefs.length };
  });

  /* ================= 进度模型：一切状态只由 p 推出，天然可逆 ================= */
  function apply(p) {
    const tt = {};
    for (const st of STAGES) tt[st.key] = seg(p, st.range[0], st.range[1]);
    const T = tt;

    // 场地
    {
      const e = easeOutCubic(T.site);
      ground.visible = T.site > 0.001;
      ground.scale.set(0.86 + 0.14 * e, 1, 0.86 + 0.14 * e);
      ground.position.y = (1 - e) * -1.6;
    }
    // 台基
    {
      const e = easeOutBack(T.base, 1.05);
      baseMesh.visible = T.base > 0.002;
      baseMesh.scale.set(1.05 - 0.05 * easeOutCubic(T.base), Math.max(0.001, e), 1.05 - 0.05 * easeOutCubic(T.base));
    }
    // 栏杆
    {
      const e = easeOutCubic(T.base);
      railGroup.visible = T.base > 0.5;
      railMesh.scale.y = Math.max(0.001, seg(T.base, 0.5, 1));
      void e;
    }
    // 踏跺
    {
      for (const s of stepMeshes) {
        const delay = (s.k / STEP_N) * 0.55;
        const e = easeOutCubic(clamp01((T.steps - delay) / 0.45));
        s.mesh.visible = e > 0.004;
        s.mesh.scale.y = Math.max(0.001, e);
        s.mesh.position.z = s.baseZ + (1 - e) * 0.5;
      }
      const er = easeOutCubic(seg(T.steps, 0.55, 1));
      ramp.visible = er > 0.004;
      ramp.position.set(RAMP_POS.x, RAMP_POS.y + (1 - er) * 0.7, RAMP_POS.z + (1 - er) * 1.0);
    }
    // 柱网
    {
      for (const c of columns) {
        const delay = (c.i / c.n) * 0.62;
        const local = clamp01((T.cols - delay) / 0.38);
        const eb = easeOutCubic(clamp01(local / 0.22));
        c.stone.visible = eb > 0.004;
        c.stone.scale.setScalar(Math.max(0.001, eb));
        const e = easeOutBack(clamp01((local - 0.12) / 0.88), 1.3);
        c.mesh.visible = local > 0.12;
        c.mesh.scale.y = Math.max(0.001, e);
      }
    }
    // 梁枋
    {
      for (const b of beams) {
        const delay = (b.i / b.n) * 0.6;
        const local = clamp01((T.beams - delay) / 0.4);
        const e = easeOutCubic(local);
        b.mesh.visible = local > 0.002;
        b.mesh.position.y = b.baseY + (1 - e) * 2.4;
        b.mesh.scale.y = 0.35 + 0.65 * e;
        b.mesh.scale.x = 0.96 + 0.04 * e;
        b.mesh.scale.z = 0.96 + 0.04 * e;
      }
      const ef = easeOutCubic(seg(T.beams, 0.55, 1));
      flatGroup.visible = ef > 0.004;
      flatGroup.position.y = (1 - ef) * 0.8;
      flatGroup.scale.y = 0.4 + 0.6 * ef;
    }
    // 斗栱
    {
      const local = seg(T.beams, 0.7, 1);
      const e = easeOutBack(local, 1.4);
      dgGroup.visible = local > 0.004;
      dgGroup.scale.set(0.97 + 0.03 * local, Math.max(0.001, e), 0.97 + 0.03 * local);
    }
    // 屋顶
    {
      const e = easeInOutCubic(T.roof);
      roofGroup.visible = T.roof > 0.002;
      roofGroup.scale.y = Math.max(0.001, e);
      roofGroup.scale.x = 0.9 + 0.1 * e;
      roofGroup.scale.z = 0.9 + 0.1 * e;
      const er = easeOutCubic(seg(T.roof, 0.52, 1));
      ridgeGroup.visible = er > 0.004;
      ridgeMats[0].opacity = er;
      ridgeMats[1].opacity = er;
    }
    // 装修
    {
      for (let i = 0; i < encPanels.length; i++) {
        const delay = (i / encPanels.length) * 0.6;
        const local = clamp01((T.deco - delay) / 0.4);
        const e = easeOutCubic(local);
        encPanels[i].visible = local > 0.004;
        encPanels[i].scale.y = Math.max(0.001, e);
      }
    }
    // 匾额
    {
      const local = seg(T.deco, 0.5, 1);
      const e = easeOutBack(local, 1.7);
      plaque.visible = local > 0.004;
      plaque.scale.setScalar(Math.max(0.001, e));
      plaque.position.set(PLAQUE_POS.x, PLAQUE_POS.y + (1 - easeOutCubic(local)) * 0.7, PLAQUE_POS.z);
    }
    // 树木
    {
      for (const tr of trees) {
        const delay = (tr.idx / tr.n) * 0.5;
        const local = clamp01((T.trees - delay) / (1 - delay));
        tr.g.visible = local > 0.002;
        const et = easeOutCubic(clamp01(local / 0.5));
        tr.trunk.scale.y = Math.max(0.001, et);
        const trScale = 0.7 + 0.3 * et;
        tr.trunk.scale.x = trScale;
        tr.trunk.scale.z = trScale;
        for (const b of tr.blobs) {
          const eb = easeOutBack(clamp01((local - b.start) / (1 - b.start)), 1.6);
          b.mesh.visible = eb > 0.004;
          b.mesh.scale.set(Math.max(0.001, b.sx * eb), Math.max(0.001, b.sy * eb), Math.max(0.001, b.sz * eb));
        }
      }
      for (const r of rocks) {
        const delay = 0.35 + (r.i / r.n) * 0.3;
        const e = easeOutBack(clamp01((T.trees - delay) / (1 - delay)), 1.5);
        r.mesh.visible = e > 0.004;
        r.mesh.scale.set(Math.max(0.001, r.mesh.userData.sx * e), Math.max(0.001, r.mesh.userData.sy * e), Math.max(0.001, r.mesh.userData.sz * e));
      }
    }
  }

  let swayAmp = 1;
  function update(now) {
    for (const s of swayers) {
      s.g.rotation.z = Math.sin(now * 0.0008 + s.phase) * 0.016 * swayAmp;
      s.g.rotation.x = Math.cos(now * 0.00065 + s.phase * 1.3) * 0.01 * swayAmp;
    }
  }

  return {
    scene,
    sun,
    apply,
    update,
    setSway: (v) => {
      swayAmp = v;
    },
    textures,
  };
}
