/* 三山五园 · 导览小导游（Blender 模型 + Three.js 小型渲染，可拖动）
   由 guide.js 触发，空闲时懒加载 three，不阻塞首屏 */
const MODEL_URL = new URL('../guide/guide-sswy.glb', import.meta.url).href;
let state = 'idle';
let running = false;
let canvas, ctx3, renderer, scene, camera, model, head, clock, shadow;
let raf = 0;

async function boot() {
  canvas = document.getElementById('sg-bot-canvas');
  if (!canvas) return;
  ctx3 = canvas.getContext('webgl2', { alpha: true, antialias: true, premultipliedAlpha: true })
    || canvas.getContext('webgl', { alpha: true, antialias: true, premultipliedAlpha: true });
  if (!ctx3) { canvas.classList.add('is-off'); return; }
  const THREE = await import('../../demo/growth/vendor/three.module.js');
  const { GLTFLoader } = await import('../../map3d/vendor/GLTFLoader.js');
  renderer = new THREE.WebGLRenderer({ canvas, context: ctx3, alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(26, 1, 0.1, 20);
  camera.position.set(0.35, 0.92, 3.55);
  camera.lookAt(0, 0.66, 0);
  const hemi = new THREE.HemisphereLight(0xfff6e8, 0x3a4a44, 1.05);
  scene.add(hemi);
  const key = new THREE.DirectionalLight(0xfff1dc, 2.2);
  key.position.set(1.6, 2.4, 2.8);
  scene.add(key);
  const fill = new THREE.DirectionalLight(0xbcd6ff, 0.7);
  fill.position.set(-2, 1.2, 1.5);
  scene.add(fill);
  // soft ground shadow
  const shCanvas = document.createElement('canvas'); shCanvas.width = shCanvas.height = 128;
  const sctx = shCanvas.getContext('2d');
  const grd = sctx.createRadialGradient(64, 64, 4, 64, 64, 62);
  grd.addColorStop(0, 'rgba(0,0,0,.34)'); grd.addColorStop(0.55, 'rgba(0,0,0,.14)'); grd.addColorStop(1, 'rgba(0,0,0,0)');
  sctx.fillStyle = grd; sctx.fillRect(0, 0, 128, 128);
  const shTex = new THREE.CanvasTexture(shCanvas);
  shadow = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.4), new THREE.MeshBasicMaterial({ map: shTex, transparent: true, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.005;
  scene.add(shadow);
  const loader = new GLTFLoader();
  model = await new Promise((resolve) => {
    loader.load(MODEL_URL, (gltf) => resolve(gltf.scene), undefined, (err) => {
      console.warn('[guide-bot] model load failed', err);
      resolve(null);
    });
  });
  if (!model) { canvas.classList.add('is-off'); return; }
  model.traverse((o) => { if (o.isMesh) { o.frustumCulled = false; if (o.material) o.material.roughness = Math.min(1, (o.material.roughness ?? 0.8)); } });
  model.position.y = 0.02;
  scene.add(model);
  head = model.getObjectByName('Head') || null;
  clock = new THREE.Clock();
  resize();
  window.addEventListener('resize', resize);
  running = true;
  loop();
}

function resize() {
  if (!renderer || !canvas) return;
  const w = canvas.clientWidth || 92, h = canvas.clientHeight || 92;
  renderer.setSize(w, h, false);
  if (camera) { camera.aspect = w / h; camera.updateProjectionMatrix(); }
}

function loop() {
  if (!running) return;
  raf = requestAnimationFrame(loop);
  if (document.hidden) return;
  const t = clock ? clock.getElapsedTime() : 0;
  if (model) {
    let bob = 0.018, speed = 1.7, tilt = 0.03;
    if (state === 'thinking') { bob = 0.026; speed = 4.2; tilt = 0.07; }
    if (state === 'speaking') { bob = 0.032; speed = 5.6; tilt = 0.06; }
    model.position.y = 0.02 + Math.sin(t * speed) * bob;
    model.rotation.z = Math.sin(t * speed * 0.5) * tilt * 0.6;
    model.rotation.y = Math.sin(t * 0.6) * 0.09 + 0.12;
    if (head) {
      head.rotation.y = Math.sin(t * 0.9) * 0.12;
      head.rotation.x = state === 'speaking' ? Math.sin(t * 5.2) * 0.055 : Math.sin(t * 1.2) * 0.025;
    }
  }
  if (renderer && scene && camera) renderer.render(scene, camera);
}

window.SSWYBot = {
  setState(s) { state = s || 'idle'; },
  redraw() { resize(); },
  get ready() { return running; }
};

function start() {
  if ('requestIdleCallback' in window) window.requestIdleCallback(() => { boot().catch(() => {}); }, { timeout: 2200 });
  else setTimeout(() => { boot().catch(() => {}); }, 400);
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
else start();
