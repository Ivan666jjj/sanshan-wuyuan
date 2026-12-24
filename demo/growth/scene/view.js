// 渲染层：渲染器、相机、轨道控制与自适应尺寸
import * as THREE from '../vendor/three.module.js';
import { OrbitControls } from '../vendor/OrbitControls.js';
import { createWorld } from './hall.js';

export function createView(canvas, { still = false, onInteract = () => {} } = {}) {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  } catch (err) {
    return null;
  }
  if (!renderer.getContext()) return null;

  const coarse = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
  const dprCap = coarse ? 1.6 : 2;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, dprCap));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.setClearColor(0x000000, 0);

  const world = createWorld();
  const maxAniso = renderer.capabilities.getMaxAnisotropy();
  for (const t of world.textures) t.anisotropy = Math.min(8, maxAniso);
  if (coarse) {
    world.sun.shadow.mapSize.set(1024, 1024);
  }

  const camera = new THREE.PerspectiveCamera(35, 1, 0.5, 460);
  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.dampingFactor = 0.075;
  controls.enablePan = false;
  controls.rotateSpeed = 0.55;
  controls.zoomSpeed = 0.6;
  controls.minDistance = 24;
  controls.maxDistance = 80;
  controls.minPolarAngle = 0.52;
  controls.maxPolarAngle = 1.47;
  controls.target.set(0, 6.0, 1.4);
  controls.autoRotate = !still;
  controls.autoRotateSpeed = 0.55;
  controls.addEventListener('start', () => {
    controls.autoRotate = false;
    onInteract();
  });

  let narrowClass = null;
  function frameCamera(force = false) {
    const aspect = camera.aspect;
    const narrow = aspect < 0.82;
    if (!force && narrow === narrowClass) return;
    narrowClass = narrow;
    controls.autoRotate = false;
    if (narrow) {
      camera.fov = 46;
      camera.position.set(46, 38, 66);
      controls.minDistance = 40;
      controls.maxDistance = 140;
    } else {
      camera.fov = 35;
      camera.position.set(27.5, 17.5, 33.5);
      controls.minDistance = 24;
      controls.maxDistance = 80;
    }
    controls.target.set(narrow ? 1.4 : 0, narrow ? 10.2 : 6.0, narrow ? 1.0 : 1.4);
    camera.updateProjectionMatrix();
    controls.update();
  }

  function resize(force = false) {
    const host = canvas.parentElement;
    const w = Math.max(1, host.clientWidth);
    const h = Math.max(1, host.clientHeight);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    frameCamera(force);
    camera.updateProjectionMatrix();
    renderer.shadowMap.needsUpdate = true;
  }

  function apply(p) {
    world.apply(p);
    renderer.shadowMap.needsUpdate = true;
  }

  function render(now) {
    world.update(now);
    controls.update();
    renderer.render(world.scene, camera);
  }

  resize(true);

  return {
    renderer,
    camera,
    controls,
    world,
    resize,
    apply,
    render,
    setStill: (v) => {
      if (v) controls.autoRotate = false;
      world.setSway(v ? 0 : 1);
      renderer.shadowMap.needsUpdate = true;
    },
  };
}
