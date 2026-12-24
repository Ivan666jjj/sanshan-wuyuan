// 2D 复原示意（程序自绘，非外部图片）：乾隆盛期清式殿宇与庭院意象
import { seeded, FONT_SERIF, FONT_UI } from './util.js';
import { W, H, rrect, grain, vignette, drawHills } from './twod-common.js';

const CX = 640;
const TOP = 560; // 台明上皮
const EAVE = 440;
const RIDGE = 302;

function blob(ctx, x, y, rx, ry, fill) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
}

function pine(ctx, x, baseY, s, tone = 0) {
  const trunk = ['#6b4b35', '#64503f'][tone];
  const dark = ['#2f563b', '#3d5a48'][tone];
  const mid = ['#3d6c48', '#4c6c57'][tone];
  const light = ['#52855c', '#62856c'][tone];
  ctx.fillStyle = trunk;
  ctx.beginPath();
  ctx.moveTo(x - 7 * s, baseY);
  ctx.lineTo(x - 4 * s, baseY - 122 * s);
  ctx.lineTo(x + 4 * s, baseY - 122 * s);
  ctx.lineTo(x + 7 * s, baseY);
  ctx.closePath();
  ctx.fill();
  const layers = [
    [0, -118, 64, 22],
    [-20, -146, 54, 20],
    [16, -160, 46, 18],
    [0, -188, 35, 16],
  ];
  for (const [dx, dy, rx, ry] of layers) {
    blob(ctx, x + dx * s, baseY + dy * s, rx * s, ry * s, dark);
    blob(ctx, x + (dx - 6) * s, baseY + (dy - 5) * s, rx * 0.7 * s, ry * 0.72 * s, mid);
    blob(ctx, x + (dx - 15) * s, baseY + (dy - 8) * s, rx * 0.36 * s, ry * 0.42 * s, light);
  }
}

function ginkgo(ctx, x, baseY, s, seed = 3) {
  ctx.fillStyle = '#6b4b35';
  ctx.beginPath();
  ctx.moveTo(x - 8 * s, baseY);
  ctx.lineTo(x - 5 * s, baseY - 110 * s);
  ctx.lineTo(x + 5 * s, baseY - 110 * s);
  ctx.lineTo(x + 8 * s, baseY);
  ctx.closePath();
  ctx.fill();
  const parts = [
    [0, -152, 68, 56, '#d79b3a'],
    [-44, -128, 46, 40, '#e3ad4e'],
    [42, -134, 48, 42, '#cd8e33'],
    [4, -192, 44, 38, '#eec163'],
    [-22, -110, 34, 28, '#e7b352'],
    [26, -168, 28, 26, '#dca044'],
  ];
  for (const [dx, dy, rx, ry, col] of parts) blob(ctx, x + dx * s, baseY + dy * s, rx * s, ry * s, col);
  const rnd = seeded(seed * 977 + 11);
  for (let i = 0; i < 34; i++) {
    const a = rnd() * Math.PI * 2;
    const r = Math.sqrt(rnd());
    ctx.fillStyle = rnd() < 0.5 ? 'rgba(250,214,130,0.85)' : 'rgba(190,120,36,0.75)';
    ctx.beginPath();
    ctx.arc(x + Math.cos(a) * r * 66 * s, baseY - 150 * s + Math.sin(a) * r * 54 * s, 2.6 * s, 0, Math.PI * 2);
    ctx.fill();
  }
}

function tuft(ctx, x, y, s, col) {
  ctx.strokeStyle = col;
  ctx.lineWidth = 2 * s;
  ctx.lineCap = 'round';
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath();
    ctx.moveTo(x + i * 3 * s, y);
    ctx.quadraticCurveTo(x + i * 5 * s, y - 10 * s, x + i * 8 * s, y - 18 * s);
    ctx.stroke();
  }
}

function drawHall(ctx) {
  // 落影
  ctx.fillStyle = 'rgba(70,45,20,0.16)';
  ctx.beginPath();
  ctx.ellipse(CX, 606, 340, 24, 0, 0, Math.PI * 2);
  ctx.fill();

  // ---- 台基（须弥座） ----
  const gBase = ctx.createLinearGradient(0, 560, 0, 610);
  gBase.addColorStop(0, '#efe9db');
  gBase.addColorStop(1, '#d6ccb8');
  ctx.fillStyle = gBase;
  ctx.fillRect(384, 562, 512, 44);
  ctx.strokeStyle = '#b3a68c';
  ctx.lineWidth = 1.6;
  ctx.strokeRect(384, 562, 512, 44);
  ctx.beginPath();
  ctx.moveTo(386, 574);
  ctx.lineTo(894, 574);
  ctx.moveTo(392, 594);
  ctx.lineTo(888, 594);
  ctx.strokeStyle = 'rgba(150,134,104,0.65)';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  // 束腰小柱间
  ctx.fillStyle = 'rgba(150,134,104,0.35)';
  for (let x = 404; x < 890; x += 24) ctx.fillRect(x, 576, 2, 17);

  // 月台
  ctx.fillStyle = '#e9e2d2';
  ctx.fillRect(506, 598, 268, 18);
  ctx.strokeStyle = '#b3a68c';
  ctx.strokeRect(506, 598, 268, 18);

  // 栏杆（望柱 + 寻杖）
  ctx.strokeStyle = 'rgba(247,242,231,0.95)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(388, 548);
  ctx.lineTo(506, 548);
  ctx.moveTo(774, 548);
  ctx.lineTo(892, 548);
  ctx.moveTo(512, 586);
  ctx.lineTo(768, 586);
  ctx.stroke();
  ctx.fillStyle = '#f6f1e6';
  ctx.strokeStyle = '#b9ac93';
  ctx.lineWidth = 1;
  const post = (x, y) => {
    ctx.fillRect(x - 3, y - 18, 6, 18);
    ctx.strokeRect(x - 3, y - 18, 6, 18);
  };
  for (let x = 392; x <= 504; x += 16) post(x, 562);
  for (let x = 776; x <= 888; x += 16) post(x, 562);
  for (let x = 514; x <= 766; x += 18) post(x, 600);

  // ---- 踏跺（三出陛） ----
  const flight = (x0, x1, top, bottom, n) => {
    const g = ctx.createLinearGradient(0, top, 0, bottom);
    g.addColorStop(0, '#e6dfcf');
    g.addColorStop(1, '#c8bda6');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(x0, top);
    ctx.lineTo(x1, top);
    ctx.lineTo(x1 + 12, bottom);
    ctx.lineTo(x0 - 12, bottom);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(130,114,88,0.55)';
    ctx.lineWidth = 1.2;
    for (let i = 1; i < n; i++) {
      const t = i / n;
      const y = top + (bottom - top) * t;
      const dx = 12 * t;
      ctx.beginPath();
      ctx.moveTo(x0 - dx, y);
      ctx.lineTo(x1 + dx, y);
      ctx.stroke();
    }
  };
  flight(462, 520, 616, 650, 6);
  flight(760, 818, 616, 650, 6);
  flight(588, 692, 616, 650, 6);
  // 丹陛御路
  ctx.fillStyle = '#d3c8b0';
  ctx.beginPath();
  ctx.moveTo(616, 617);
  ctx.lineTo(664, 617);
  ctx.lineTo(676, 650);
  ctx.lineTo(604, 650);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(120,104,80,0.55)';
  ctx.lineWidth = 1.4;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(120,104,80,0.5)';
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.arc(640, 626 + i * 9, 6 - i * 1.2, 0.4, 4.6);
    ctx.stroke();
  }

  // ---- 墙身与隔扇 ----
  ctx.fillStyle = '#9a3b2a';
  ctx.fillRect(470, 462, 24, 100);
  ctx.fillRect(786, 462, 24, 100);
  // 明间、次间隔扇
  const bay = (x0, x1, doors) => {
    const g = ctx.createLinearGradient(0, 462, 0, 562);
    g.addColorStop(0, '#e3c58a');
    g.addColorStop(1, '#d2ae6c');
    ctx.fillStyle = g;
    ctx.fillRect(x0, 462, x1 - x0, 100);
    ctx.strokeStyle = '#7b2e1f';
    ctx.lineWidth = 4;
    ctx.strokeRect(x0 + 2, 464, x1 - x0 - 4, 96);
    ctx.lineWidth = 2.5;
    for (let x = x0 + 18; x < x1 - 6; x += 18) {
      ctx.beginPath();
      ctx.moveTo(x, 464);
      ctx.lineTo(x, 562);
      ctx.stroke();
    }
    for (let y = 486; y < 560; y += 22) {
      ctx.beginPath();
      ctx.moveTo(x0 + 4, y);
      ctx.lineTo(x1 - 4, y);
      ctx.stroke();
    }
    if (!doors) {
      ctx.fillStyle = '#93382a';
      ctx.fillRect(x0 + 4, 524, x1 - x0 - 8, 36);
    } else {
      ctx.fillStyle = '#6b281b';
      ctx.fillRect(x0 + 4, 528, x1 - x0 - 8, 32);
      ctx.strokeStyle = 'rgba(214,176,104,0.6)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo((x0 + x1) / 2, 466);
      ctx.lineTo((x0 + x1) / 2, 560);
      ctx.stroke();
    }
  };
  bay(506, 574, false);
  bay(576, 704, true);
  bay(706, 774, false);

  // ---- 檐柱 ----
  const cols = [412, 492, 576, 704, 788, 868];
  for (const x of cols) {
    const g = ctx.createLinearGradient(x - 8, 0, x + 8, 0);
    g.addColorStop(0, '#7f2c20');
    g.addColorStop(0.45, '#b54732');
    g.addColorStop(1, '#8a2f22');
    ctx.fillStyle = g;
    ctx.fillRect(x - 8, 458, 16, 102);
    ctx.fillStyle = 'rgba(255,220,190,0.28)';
    ctx.fillRect(x - 5, 460, 3, 98);
    blob(ctx, x, 561, 13, 5, '#ece5d6');
    ctx.strokeStyle = '#b3a68c';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.ellipse(x, 561, 13, 5, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // ---- 额枋彩画 + 平板枋 + 斗栱 ----
  ctx.fillStyle = '#1c4254';
  ctx.fillRect(392, 430, 496, 7);
  const gBeam = ctx.createLinearGradient(0, 437, 0, 459);
  gBeam.addColorStop(0, '#2a6376');
  gBeam.addColorStop(1, '#1c4a5d');
  ctx.fillStyle = gBeam;
  ctx.fillRect(392, 437, 496, 22);
  for (let i = 0; i < 8; i++) {
    const x = 398 + i * 62;
    ctx.fillStyle = i % 2 ? '#2d6f5b' : '#245a72';
    ctx.fillRect(x, 440, 50, 16);
    ctx.strokeStyle = 'rgba(226,192,114,0.9)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(x, 440, 50, 16);
    ctx.fillStyle = 'rgba(226,192,114,0.9)';
    ctx.beginPath();
    ctx.arc(x + 25, 448, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(226,192,114,0.95)';
  ctx.fillRect(392, 437, 496, 2);
  ctx.fillRect(392, 457, 496, 2);
  // 斗栱排
  for (let x = 396; x < 886; x += 15) {
    ctx.fillStyle = '#2f6f5c';
    ctx.fillRect(x, 420, 10, 10);
    ctx.fillStyle = '#255e78';
    ctx.fillRect(x + 2, 415, 7, 6);
    ctx.fillStyle = 'rgba(232,214,170,0.85)';
    ctx.fillRect(x + 4, 421, 2, 2);
  }

  // ---- 屋顶（歇山） ----
  const leftTip = [332, 436];
  const rightTip = [948, 436];
  const yG = 352;
  const gL = 520;
  const gR = 760;
  const rL = 560;
  const rR = 720;
  const roofPath = () => {
    ctx.beginPath();
    ctx.moveTo(leftTip[0], leftTip[1]);
    ctx.quadraticCurveTo(430, 428, gL, yG);
    ctx.lineTo(rL, RIDGE);
    ctx.lineTo(rR, RIDGE);
    ctx.lineTo(gR, yG);
    ctx.quadraticCurveTo(850, 428, rightTip[0], rightTip[1]);
    ctx.quadraticCurveTo(CX, 452, leftTip[0], leftTip[1]);
    ctx.closePath();
  };
  roofPath();
  const gRoof = ctx.createLinearGradient(0, RIDGE - 10, 0, 452);
  gRoof.addColorStop(0, '#5f6e76');
  gRoof.addColorStop(0.55, '#4a5861');
  gRoof.addColorStop(1, '#36424a');
  ctx.fillStyle = gRoof;
  ctx.fill();
  // 瓦垄
  ctx.save();
  roofPath();
  ctx.clip();
  ctx.strokeStyle = 'rgba(20,27,33,0.34)';
  ctx.lineWidth = 2;
  for (let i = 0; i <= 40; i++) {
    const t = i / 40;
    const xt = rL + (rR - rL) * t;
    const xb = 352 + (928 - 352) * t;
    ctx.beginPath();
    ctx.moveTo(xt, RIDGE + 4);
    ctx.quadraticCurveTo((xt + xb) / 2 + (t - 0.5) * 14, 388, xb, 448);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(255,236,200,0.10)';
  ctx.lineWidth = 10;
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.moveTo(rL + 16 + i * 42, RIDGE + 8);
    ctx.lineTo(gL + 14 + i * 46, yG + 4);
    ctx.stroke();
  }
  ctx.restore();

  // 山花
  const gable = (gx, dir) => {
    ctx.beginPath();
    ctx.moveTo(dir > 0 ? rL : rR, RIDGE + 2);
    ctx.lineTo(gx, yG + 2);
    ctx.lineTo(gx - dir * 6, yG - 30);
    ctx.lineTo(dir > 0 ? rL : rR, RIDGE + 2);
    ctx.closePath();
    ctx.fillStyle = '#9f3c2b';
    ctx.fill();
    ctx.strokeStyle = '#6d281c';
    ctx.lineWidth = 2;
    ctx.stroke();
    blob(ctx, gx - dir * 10, yG - 14, 7, 7, '#d7ae5c');
  };
  gable(gL, 1);
  gable(gR, -1);

  // 正脊、吻兽、垂脊/戗脊
  ctx.strokeStyle = '#29383e';
  ctx.fillStyle = '#29383e';
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.lineWidth = 7;
  const ridgeLine = (pts) => {
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    ctx.stroke();
  };
  ridgeLine([[rL, RIDGE], [gL + 6, yG + 4], [leftTip[0] + 6, leftTip[1] - 2]]);
  ridgeLine([[rR, RIDGE], [gR - 6, yG + 4], [rightTip[0] - 6, rightTip[1] - 2]]);
  rrect(ctx, rL - 14, RIDGE - 12, rR - rL + 28, 14, 6);
  ctx.fillStyle = '#29383e';
  ctx.fill();
  ctx.fillStyle = 'rgba(214,174,94,0.9)';
  ctx.fillRect(rL - 6, RIDGE - 9, rR - rL + 12, 2);
  // 吻兽
  for (const [x, d] of [[rL - 12, -1], [rR + 12, 1]]) {
    ctx.fillStyle = '#29383e';
    ctx.beginPath();
    ctx.ellipse(x, RIDGE - 14, 11, 16, d * 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(x - d * 4, RIDGE - 30, 6, 10, d * -0.6, 0, Math.PI * 2);
    ctx.fill();
  }
  // 翼角金饰
  for (const [x, y] of [leftTip, rightTip]) {
    blob(ctx, x, y - 2, 5, 5, '#d7ae5c');
  }
  // 连檐
  ctx.strokeStyle = '#96392a';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(leftTip[0], leftTip[1] + 2);
  ctx.quadraticCurveTo(CX, 455, rightTip[0], rightTip[1] + 2);
  ctx.stroke();

  // ---- 匾额（自右向左：勤 政 殿） ----
  rrect(ctx, 610, 396, 60, 26, 3);
  ctx.fillStyle = '#143759';
  ctx.fill();
  ctx.strokeStyle = '#d9b25e';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#e8c477';
  ctx.font = `700 16px ${FONT_SERIF}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ['殿', '政', '勤'].forEach((ch, i) => ctx.fillText(ch, 624 + i * 16, 410));

  // ---- 宫灯 ----
  for (const x of [556, 724]) {
    ctx.strokeStyle = '#5b3a22';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(x, 459);
    ctx.lineTo(x, 472);
    ctx.stroke();
    const g = ctx.createRadialGradient(x - 3, 478, 1, x, 481, 12);
    g.addColorStop(0, '#e7684a');
    g.addColorStop(1, '#b23524');
    blob(ctx, x, 482, 10, 12, g);
    ctx.fillStyle = '#d7ae5c';
    ctx.fillRect(x - 6, 469, 12, 3);
    ctx.fillRect(x - 5, 493, 10, 3);
  }
}

export function drawRestored(ctx) {
  ctx.clearRect(0, 0, W, H);
  // 天空
  const sky = ctx.createLinearGradient(0, 0, 0, 470);
  sky.addColorStop(0, '#ecd5ad');
  sky.addColorStop(0.55, '#f7e9cf');
  sky.addColorStop(1, '#f3ddb9');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, 480);
  // 暖阳
  const sunG = ctx.createRadialGradient(1012, 132, 8, 1012, 132, 190);
  sunG.addColorStop(0, 'rgba(255,248,226,0.95)');
  sunG.addColorStop(0.28, 'rgba(255,236,196,0.55)');
  sunG.addColorStop(1, 'rgba(255,236,196,0)');
  ctx.fillStyle = sunG;
  ctx.fillRect(800, 0, 430, 340);
  blob(ctx, 1012, 132, 46, 46, 'rgba(255,246,224,0.95)');
  // 云
  for (const [x, y, s] of [[250, 110, 1.1], [770, 78, 0.85], [1130, 190, 0.7]]) {
    ctx.fillStyle = 'rgba(255,250,238,0.5)';
    blob(ctx, x, y, 68 * s, 17 * s, 'rgba(255,250,238,0.5)');
    blob(ctx, x + 36 * s, y - 8 * s, 40 * s, 15 * s, 'rgba(255,250,238,0.45)');
    blob(ctx, x - 40 * s, y + 4 * s, 36 * s, 12 * s, 'rgba(255,250,238,0.4)');
  }
  drawHills(ctx, { far: '#c3c9bc', near: '#a8b5a9', tower: '#7d8a82' });

  // 地面
  const grass = ctx.createLinearGradient(0, 452, 0, H);
  grass.addColorStop(0, '#d5d1a3');
  grass.addColorStop(0.45, '#c3c190');
  grass.addColorStop(1, '#a9a878');
  ctx.fillStyle = grass;
  ctx.fillRect(0, 452, W, H - 452);

  // 中轴御道与庭院铺装
  ctx.fillStyle = 'rgba(222,213,194,0.9)';
  ctx.beginPath();
  ctx.moveTo(300, 610);
  ctx.lineTo(980, 610);
  ctx.lineTo(1110, 730);
  ctx.lineTo(170, 730);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(120,100,70,0.14)';
  ctx.lineWidth = 1;
  for (let i = 1; i < 7; i++) {
    const y = 610 + i * 17;
    const k = i / 7;
    ctx.beginPath();
    ctx.moveTo(300 - 130 * k, y);
    ctx.lineTo(980 + 130 * k, y);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(206,196,174,0.85)';
  ctx.beginPath();
  ctx.moveTo(556, 650);
  ctx.lineTo(724, 650);
  ctx.lineTo(860, 800);
  ctx.lineTo(420, 800);
  ctx.closePath();
  ctx.fill();

  // 月河（池）与睡莲
  const pond = ctx.createLinearGradient(60, 630, 340, 700);
  pond.addColorStop(0, '#a7c8c0');
  pond.addColorStop(1, '#7da6a6');
  ctx.fillStyle = pond;
  ctx.beginPath();
  ctx.ellipse(196, 668, 150, 42, -0.04, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.45)';
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.ellipse(190 + i * 18 - 30, 664 + i * 7, 34 - i * 4, 6, 0, Math.PI * 0.1, Math.PI * 0.9);
    ctx.stroke();
  }
  for (const [x, y] of [[140, 676], [210, 686], [252, 664]]) {
    blob(ctx, x, y, 9, 4.5, '#6f9b7a');
    blob(ctx, x + 4, y - 4, 4, 3.4, '#eab7b0');
  }
  ctx.fillStyle = 'rgba(214,205,186,0.9)';
  for (const [x, y, rx] of [[60, 646, 20], [92, 634, 14], [318, 692, 16]]) {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, rx * 0.45, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // 后排树
  pine(ctx, 336, 592, 0.92);
  pine(ctx, 966, 586, 0.96);
  ginkgo(ctx, 276, 600, 0.82, 5);
  pine(ctx, 1044, 618, 1.0, 1);

  drawHall(ctx);

  // 前排框景松与灌木
  pine(ctx, 118, 760, 1.9);
  pine(ctx, 1168, 772, 2.0, 1);
  for (const [x, y, s] of [[360, 706, 1.2], [922, 712, 1.3], [470, 690, 0.9]]) {
    blob(ctx, x, y, 34 * s, 14 * s, '#5f7f4a');
    blob(ctx, x - 14 * s, y - 6 * s, 22 * s, 11 * s, '#74945b');
    blob(ctx, x + 18 * s, y - 4 * s, 20 * s, 10 * s, '#6b8a52');
  }
  // 草丛
  const rnd = seeded(42);
  for (let i = 0; i < 70; i++) {
    const x = rnd() * W;
    const y = 640 + rnd() * 150;
    if (x > 470 && x < 820 && y < 720) continue;
    tuft(ctx, x, y, 0.8 + rnd() * 0.9, rnd() < 0.5 ? 'rgba(92,112,62,0.75)' : 'rgba(128,138,78,0.7)');
  }
  // 落叶
  for (let i = 0; i < 26; i++) {
    const x = 60 + rnd() * 1160;
    const y = 560 + rnd() * 230;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rnd() * 3);
    ctx.fillStyle = rnd() < 0.5 ? 'rgba(226,170,70,0.85)' : 'rgba(206,132,44,0.8)';
    ctx.beginPath();
    ctx.ellipse(0, 0, 5, 2.4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  // 飞鸟
  ctx.strokeStyle = 'rgba(70,62,52,0.7)';
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  for (const [x, y, s] of [[820, 150, 1], [858, 132, 0.8], [884, 164, 0.7]]) {
    ctx.beginPath();
    ctx.moveTo(x - 9 * s, y);
    ctx.quadraticCurveTo(x - 4 * s, y - 6 * s, x, y);
    ctx.quadraticCurveTo(x + 4 * s, y - 6 * s, x + 9 * s, y);
    ctx.stroke();
  }

  // 角落题记
  ctx.font = `600 15px ${FONT_UI}`;
  ctx.fillStyle = 'rgba(70,56,38,0.66)';
  ctx.textAlign = 'right';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText('复原示意 · 程序自绘 · 非实测', W - 22, H - 18);

  grain(ctx, 11);
  vignette(ctx, 0.24);
}
