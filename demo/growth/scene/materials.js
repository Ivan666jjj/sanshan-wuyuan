// 程序化贴图与材质：全部在浏览器里现画，不加载任何外部图片
import * as THREE from '../vendor/three.module.js';
import { canvasTex, seeded, FONT_SERIF } from './util.js';

export function createMaterials() {
  const rnd = seeded(20261224);

  // ---- 汉白玉 / 台基石材 ----
  const marbleTex = canvasTex(256, 256, (c, w, h) => {
    c.fillStyle = '#e7e0d1';
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < 260; i++) {
      const x = rnd() * w;
      const y = rnd() * h;
      const r = 6 + rnd() * 34;
      c.fillStyle = rnd() < 0.5 ? 'rgba(255,252,244,0.16)' : 'rgba(150,138,116,0.10)';
      c.beginPath();
      c.ellipse(x, y, r, r * 0.5, rnd() * 3, 0, Math.PI * 2);
      c.fill();
    }
    c.strokeStyle = 'rgba(140,128,108,0.16)';
    c.lineWidth = 1;
    for (let i = 0; i < 5; i++) {
      c.beginPath();
      c.moveTo(rnd() * w, 0);
      c.bezierCurveTo(rnd() * w, h * 0.3, rnd() * w, h * 0.7, rnd() * w, h);
      c.stroke();
    }
  });

  // ---- 丹陛御路：云纹浅浮雕意象 ----
  const danbiTex = canvasTex(128, 256, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, '#d9d0bd');
    g.addColorStop(1, '#c9bea8');
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
    c.strokeStyle = 'rgba(120,104,80,0.45)';
    c.lineWidth = 3;
    for (let k = 0; k < 5; k++) {
      const cy = 26 + k * 48;
      c.beginPath();
      c.arc(w / 2, cy, 18, 0.3 * Math.PI, 1.9 * Math.PI);
      c.stroke();
      c.beginPath();
      c.arc(w / 2 + 16, cy + 10, 9, 0, 1.6 * Math.PI);
      c.stroke();
      c.beginPath();
      c.arc(w / 2 - 22, cy + 14, 9, 0, 1.5 * Math.PI);
      c.stroke();
    }
    c.strokeStyle = 'rgba(255,250,238,0.45)';
    c.lineWidth = 1.5;
    c.strokeRect(8, 8, w - 16, h - 16);
  });

  // ---- 青砖墁地 ----
  const brickTex = canvasTex(256, 256, (c, w, h) => {
    c.fillStyle = '#71787a';
    c.fillRect(0, 0, w, h);
    const rows = 8;
    const bh = h / rows;
    const palette = ['#8d9697', '#838c8e', '#98a0a0', '#7c8688', '#8f9899'];
    for (let r = 0; r < rows; r++) {
      const off = (r % 2) * 32;
      for (let x = -64 + off; x < w; x += 64) {
        c.fillStyle = palette[Math.floor(rnd() * palette.length)];
        c.fillRect(x + 2, r * bh + 2, 60, bh - 4);
        c.fillStyle = 'rgba(255,255,255,0.06)';
        c.fillRect(x + 2, r * bh + 2, 60, 3);
      }
    }
  }, { repeat: [11, 9] });

  // ---- 夯土场院 ----
  const earthTex = canvasTex(256, 256, (c, w, h) => {
    c.fillStyle = '#c8aa7f';
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < 380; i++) {
      const r = 4 + rnd() * 22;
      c.fillStyle = rnd() < 0.5 ? 'rgba(255,238,206,0.10)' : 'rgba(120,90,55,0.10)';
      c.beginPath();
      c.ellipse(rnd() * w, rnd() * h, r, r * 0.6, rnd() * 3, 0, Math.PI * 2);
      c.fill();
    }
  }, { repeat: [6, 5] });

  // ---- 隔扇门窗（木棂 + 窗纸 + 裙板） ----
  const latticeTex = canvasTex(192, 384, (c, w, h) => {
    const wood = '#7b2e1f';
    c.fillStyle = wood;
    c.fillRect(0, 0, w, h);
    const cols = 3;
    const rows = 6;
    const pad = 12;
    const gx = pad;
    const gy = 18;
    const cw = (w - gx * 2) / cols;
    const ch = (h * 0.72 - gy) / rows;
    for (let i = 0; i < cols; i++) {
      for (let j = 0; j < rows; j++) {
        const x = gx + i * cw + 5;
        const y = gy + j * ch + 5;
        const pw = cw - 10;
        const ph = ch - 10;
        const g = c.createLinearGradient(x, y, x + pw, y + ph);
        g.addColorStop(0, '#f4e0ae');
        g.addColorStop(1, '#dfbd7e');
        c.fillStyle = g;
        c.fillRect(x, y, pw, ph);
        c.strokeStyle = 'rgba(123,46,31,0.85)';
        c.lineWidth = 3;
        c.strokeRect(x, y, pw, ph);
        c.lineWidth = 2;
        for (let k = 1; k < 3; k++) {
          c.beginPath();
          c.moveTo(x + (pw * k) / 3, y);
          c.lineTo(x + (pw * k) / 3, y + ph);
          c.stroke();
        }
        for (let k = 1; k < 4; k++) {
          c.beginPath();
          c.moveTo(x, y + (ph * k) / 4);
          c.lineTo(x + pw, y + (ph * k) / 4);
          c.stroke();
        }
      }
    }
    // 裙板
    c.fillStyle = '#6b281b';
    c.fillRect(10, h * 0.74, w - 20, h * 0.22);
    c.strokeStyle = 'rgba(214,176,104,0.75)';
    c.lineWidth = 3;
    c.strokeRect(20, h * 0.755, w - 40, h * 0.19);
    c.strokeStyle = 'rgba(214,176,104,0.4)';
    c.lineWidth = 2;
    c.beginPath();
    c.ellipse(w / 2, h * 0.85, w * 0.22, h * 0.055, 0, 0, Math.PI * 2);
    c.stroke();
  });

  // ---- 朱红墙身 ----
  const wallTex = canvasTex(128, 128, (c, w, h) => {
    c.fillStyle = '#a53f2c';
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < 160; i++) {
      c.fillStyle = rnd() < 0.5 ? 'rgba(255,210,170,0.05)' : 'rgba(70,20,10,0.07)';
      c.fillRect(rnd() * w, rnd() * h, 3 + rnd() * 10, 2 + rnd() * 6);
    }
  });

  // ---- 额枋彩画（青绿 + 金线） ----
  const beamTex = canvasTex(256, 64, (c, w, h) => {
    c.fillStyle = '#1f4f68';
    c.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 64) {
      c.fillStyle = x % 128 === 0 ? '#2b6a58' : '#245a73';
      c.fillRect(x + 8, 8, 48, h - 16);
      c.strokeStyle = 'rgba(224,190,112,0.9)';
      c.lineWidth = 2;
      c.strokeRect(x + 8, 8, 48, h - 16);
      c.fillStyle = 'rgba(224,190,112,0.9)';
      c.beginPath();
      c.arc(x + 32, h / 2, 6, 0, Math.PI * 2);
      c.fill();
    }
    c.fillStyle = 'rgba(224,190,112,0.95)';
    c.fillRect(0, 2, w, 3);
    c.fillRect(0, h - 5, w, 3);
    c.fillStyle = 'rgba(240,232,214,0.5)';
    for (let x = 16; x < w; x += 16) {
      c.fillRect(x, h / 2 - 14, 2, 6);
      c.fillRect(x, h / 2 + 8, 2, 6);
    }
  });
  beamTex.wrapS = THREE.RepeatWrapping;

  // ---- 青灰筒瓦（瓦垄条纹，横向平铺） ----
  const roofTex = canvasTex(128, 128, (c, w, h) => {
    c.fillStyle = '#3d4a52';
    c.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 16) {
      const g = c.createLinearGradient(x, 0, x + 16, 0);
      g.addColorStop(0, '#2c363d');
      g.addColorStop(0.28, '#55626b');
      g.addColorStop(0.5, '#6c7b84');
      g.addColorStop(0.74, '#4e5c65');
      g.addColorStop(1, '#2c363d');
      c.fillStyle = g;
      c.fillRect(x, 0, 16, h);
    }
    for (let y = 0; y < h; y += 32) {
      c.fillStyle = 'rgba(18,24,28,0.34)';
      c.fillRect(0, y, w, 4);
      c.fillStyle = 'rgba(255,255,255,0.08)';
      c.fillRect(0, y + 4, w, 2);
    }
  }, { repeat: [1, 1] });
  roofTex.wrapS = roofTex.wrapT = THREE.RepeatWrapping;

  // ---- 御书匾额（按清宫旧制自右向左读：视觉左→右为「殿 政 勤」） ----
  const plaqueTex = canvasTex(512, 192, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#1a4166');
    g.addColorStop(1, '#0f2c49');
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
    c.strokeStyle = '#d9b25e';
    c.lineWidth = 12;
    c.strokeRect(8, 8, w - 16, h - 16);
    c.lineWidth = 3;
    c.strokeRect(26, 26, w - 52, h - 52);
    c.fillStyle = '#e8c477';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = `700 116px ${FONT_SERIF}`;
    c.shadowColor = 'rgba(0,0,0,0.45)';
    c.shadowBlur = 6;
    c.shadowOffsetY = 3;
    const chars = ['殿', '政', '勤'];
    chars.forEach((ch, i) => c.fillText(ch, 118 + i * 138, h / 2 + 6));
    c.shadowColor = 'transparent';
    c.fillStyle = '#b33a2a';
    c.fillRect(34, h - 58, 26, 26);
  });

  const std = (o) => new THREE.MeshStandardMaterial(o);

  const m = {
    marble: std({ color: 0xffffff, map: marbleTex, roughness: 0.86, metalness: 0.0 }),
    marblePlain: std({ color: 0xe3dccd, roughness: 0.88 }),
    danbi: std({ color: 0xffffff, map: danbiTex, roughness: 0.8 }),
    paving: std({ color: 0xffffff, map: brickTex, roughness: 0.95 }),
    earth: std({ color: 0xffffff, map: earthTex, roughness: 1.0 }),
    grass: std({ color: 0x93a263, roughness: 1.0 }),
    water: std({ color: 0x6f9fa1, roughness: 0.18, metalness: 0.25, transparent: true, opacity: 0.88 }),
    column: std({ color: 0xa23527, roughness: 0.52, metalness: 0.02 }),
    wall: std({ color: 0xffffff, map: wallTex, roughness: 0.9 }),
    lattice: std({ color: 0xffffff, map: latticeTex, roughness: 0.72 }),
    beam: std({ color: 0xffffff, map: beamTex, roughness: 0.6, metalness: 0.05 }),
    flatBeam: std({ color: 0x1c4254, roughness: 0.6 }),
    dgBlue: std({ color: 0x255e78, roughness: 0.6 }),
    dgGreen: std({ color: 0x2f715d, roughness: 0.6 }),
    roof: std({ color: 0xf1f4f3, map: roofTex, roughness: 0.58, metalness: 0.1, side: THREE.DoubleSide }),
    ridge: std({ color: 0x2b4046, roughness: 0.42, metalness: 0.3 }),
    gold: std({ color: 0xd7ae5c, roughness: 0.32, metalness: 0.85 }),
    eave: std({ color: 0x8d3626, roughness: 0.7 }),
    gable: std({ color: 0x9b3a2b, roughness: 0.82, side: THREE.DoubleSide }),
    plaque: std({ color: 0xffffff, map: plaqueTex, roughness: 0.45, metalness: 0.15 }),
    trunk: std({ color: 0x6a4a35, roughness: 0.95 }),
    pine: std({ color: 0x31573b, roughness: 0.95, flatShading: true }),
    pine2: std({ color: 0x3f6b49, roughness: 0.95, flatShading: true }),
    cypress: std({ color: 0x2c4c3c, roughness: 0.95, flatShading: true }),
    ginkgo: std({ color: 0xd79b3a, roughness: 0.9, flatShading: true }),
    ginkgo2: std({ color: 0xe7b95c, roughness: 0.9, flatShading: true }),
    rock: std({ color: 0x9c968a, roughness: 0.98, flatShading: true }),
  };

  return { m, textures: [marbleTex, danbiTex, brickTex, earthTex, latticeTex, wallTex, beamTex, roofTex, plaqueTex] };
}
