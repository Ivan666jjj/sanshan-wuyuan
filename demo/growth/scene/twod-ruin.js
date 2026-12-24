// 2D 遗址现状示意（程序自绘）：台基残石、柱础、踏跺残石与荒草
import { seeded, FONT_UI } from './util.js';
import { W, H, rrect, grain, vignette, pill, drawHills } from './twod-common.js';

function blob(ctx, x, y, rx, ry, fill) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
}

function tuft(ctx, x, y, s, col) {
  ctx.strokeStyle = col;
  ctx.lineWidth = 2.1 * s;
  ctx.lineCap = 'round';
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath();
    ctx.moveTo(x + i * 3 * s, y);
    ctx.quadraticCurveTo(x + i * 5.5 * s, y - 11 * s, x + i * 9 * s + (i % 2 ? 4 : -3) * s, y - 19 * s);
    ctx.stroke();
  }
}

function barePine(ctx, x, baseY, s) {
  ctx.strokeStyle = '#5e4c3c';
  ctx.lineCap = 'round';
  ctx.lineWidth = 9 * s;
  ctx.beginPath();
  ctx.moveTo(x, baseY);
  ctx.quadraticCurveTo(x - 8 * s, baseY - 70 * s, x + 2 * s, baseY - 130 * s);
  ctx.stroke();
  ctx.lineWidth = 5 * s;
  const branch = (x0, y0, dx, dy, w) => {
    ctx.lineWidth = w * s;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.quadraticCurveTo(x0 + dx * 0.5, y0 + dy * 0.75, x0 + dx, y0 + dy);
    ctx.stroke();
  };
  branch(x - 2 * s, baseY - 86 * s, -58 * s, -36 * s, 5);
  branch(x + 1 * s, baseY - 108 * s, 62 * s, -30 * s, 4.4);
  branch(x + 2 * s, baseY - 130 * s, -16 * s, -44 * s, 3.8);
  branch(x - 40 * s, baseY - 108 * s, -26 * s, -24 * s, 3);
  branch(x + 36 * s, baseY - 124 * s, 24 * s, -26 * s, 3);
  // 稀疏残叶
  ctx.fillStyle = 'rgba(70,92,68,0.75)';
  const rnd = seeded(Math.round(x * 3 + baseY));
  for (let i = 0; i < 16; i++) {
    blob(ctx, x + (rnd() - 0.5) * 130 * s, baseY - (96 + rnd() * 70) * s, 13 * s, 6 * s, 'rgba(74,96,72,0.6)');
  }
}

function pine(ctx, x, baseY, s) {
  ctx.fillStyle = '#5f4f40';
  ctx.beginPath();
  ctx.moveTo(x - 7 * s, baseY);
  ctx.lineTo(x - 4 * s, baseY - 122 * s);
  ctx.lineTo(x + 4 * s, baseY - 122 * s);
  ctx.lineTo(x + 7 * s, baseY);
  ctx.closePath();
  ctx.fill();
  for (const [dx, dy, rx, ry, col] of [
    [0, -118, 64, 22, '#3d5546'],
    [-20, -146, 54, 20, '#45604f'],
    [16, -160, 46, 18, '#3d5546'],
    [0, -188, 35, 16, '#4a6654'],
  ]) {
    blob(ctx, x + dx * s, baseY + dy * s, rx * s, ry * s, col);
    blob(ctx, x + (dx - 10) * s, baseY + (dy - 6) * s, rx * 0.45 * s, ry * 0.5 * s, 'rgba(104,128,104,0.5)');
  }
}

export function drawRuins(ctx) {
  ctx.clearRect(0, 0, W, H);
  // 阴天
  const sky = ctx.createLinearGradient(0, 0, 0, 480);
  sky.addColorStop(0, '#cfc7b6');
  sky.addColorStop(0.6, '#e3dbca');
  sky.addColorStop(1, '#d9cfba');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, 480);
  for (const [x, y, s] of [[300, 108, 1.0], [820, 86, 1.2], [1080, 170, 0.8]]) {
    blob(ctx, x, y, 86 * s, 20 * s, 'rgba(240,236,226,0.55)');
    blob(ctx, x + 40 * s, y - 9 * s, 50 * s, 17 * s, 'rgba(240,236,226,0.5)');
  }
  drawHills(ctx, { far: '#b9bcb1', near: '#9fa89f', tower: '#73807a' });

  // 枯黄地面
  const ground = ctx.createLinearGradient(0, 452, 0, H);
  ground.addColorStop(0, '#cabd9c');
  ground.addColorStop(0.5, '#b6a785');
  ground.addColorStop(1, '#9b8c70');
  ctx.fillStyle = ground;
  ctx.fillRect(0, 452, W, H - 452);

  // 残存铺装
  ctx.fillStyle = 'rgba(190,182,160,0.45)';
  for (const [x, y, w, h, r] of [[330, 622, 150, 34, 0.03], [880, 640, 130, 30, -0.02], [560, 690, 190, 40, 0.01], [700, 612, 90, 22, -0.04]]) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(r);
    ctx.fillRect(-w / 2, -h / 2, w, h);
    ctx.restore();
  }
  ctx.strokeStyle = 'rgba(110,96,72,0.28)';
  ctx.lineWidth = 1.2;
  for (let i = 0; i < 9; i++) {
    ctx.beginPath();
    ctx.moveTo(320 + i * 24, 626 + (i % 3) * 6);
    ctx.lineTo(360 + i * 24, 650 + (i % 2) * 4);
    ctx.stroke();
  }

  // 干涸的月河与芦苇
  ctx.fillStyle = '#96a49e';
  ctx.beginPath();
  ctx.ellipse(196, 668, 148, 40, -0.04, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(120,132,120,0.55)';
  for (const [x, y, rx, ry] of [[150, 664, 46, 8], [246, 682, 34, 6], [206, 650, 26, 5]]) {
    blob(ctx, x, y, rx, ry, 'rgba(126,138,124,0.55)');
  }
  const rnd = seeded(99);
  for (let i = 0; i < 26; i++) {
    const x = 52 + i * 11 + rnd() * 6;
    const y = 672 + Math.sin(i * 0.7) * 18 + rnd() * 6;
    ctx.strokeStyle = i % 3 === 0 ? '#8c8250' : '#766f47';
    ctx.lineWidth = 2.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + 3, y - 26, x + (i % 2 ? 12 : -8), y - 46 - rnd() * 14);
    ctx.stroke();
  }

  // 消失殿宇的虚线轮廓（记忆提示）
  ctx.save();
  ctx.setLineDash([7, 8]);
  ctx.strokeStyle = 'rgba(70,60,48,0.34)';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(332, 436);
  ctx.quadraticCurveTo(430, 428, 520, 352);
  ctx.lineTo(560, 302);
  ctx.lineTo(720, 302);
  ctx.lineTo(760, 352);
  ctx.quadraticCurveTo(850, 428, 948, 436);
  ctx.stroke();
  for (const x of [412, 492, 576, 704, 788, 868]) {
    ctx.beginPath();
    ctx.moveTo(x, 470);
    ctx.lineTo(x, 556);
    ctx.stroke();
  }
  ctx.restore();

  // 遗址土丘与残石
  ctx.fillStyle = 'rgba(70,55,35,0.14)';
  ctx.beginPath();
  ctx.ellipse(640, 610, 320, 24, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(388, 604);
  ctx.lineTo(396, 574);
  ctx.lineTo(440, 566);
  ctx.lineTo(470, 580);
  ctx.lineTo(522, 572);
  ctx.lineTo(560, 586);
  ctx.lineTo(640, 578);
  ctx.lineTo(700, 590);
  ctx.lineTo(760, 576);
  ctx.lineTo(806, 566);
  ctx.lineTo(858, 578);
  ctx.lineTo(886, 600);
  ctx.lineTo(860, 614);
  ctx.lineTo(700, 618);
  ctx.lineTo(600, 612);
  ctx.lineTo(470, 618);
  ctx.lineTo(398, 614);
  ctx.closePath();
  const gMound = ctx.createLinearGradient(0, 566, 0, 620);
  gMound.addColorStop(0, '#d9d0bd');
  gMound.addColorStop(1, '#b3a88f');
  ctx.fillStyle = gMound;
  ctx.fill();
  ctx.strokeStyle = '#8d826c';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  // 残石缝与阴影
  ctx.strokeStyle = 'rgba(100,88,68,0.5)';
  ctx.lineWidth = 1.4;
  for (const [x1, y1, x2, y2] of [[430, 572, 436, 606], [500, 580, 506, 612], [560, 590, 566, 610], [660, 590, 664, 614], [742, 584, 748, 612], [820, 574, 826, 608], [470, 596, 560, 600], [700, 602, 800, 594]]) {
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(90,78,60,0.28)';
  for (const [x, y, w, h] of [[404, 600, 40, 6], [610, 604, 70, 6], [830, 596, 44, 7]]) ctx.fillRect(x, y, w, h);

  // 柱础
  for (const x of [412, 492, 576, 704, 788, 868]) {
    blob(ctx, x, 572, 16, 6.5, '#ded6c5');
    ctx.strokeStyle = '#8b806b';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.ellipse(x, 572, 16, 6.5, 0, 0, Math.PI * 2);
    ctx.stroke();
    blob(ctx, x, 570, 7, 2.8, '#b9ae98');
    blob(ctx, x, 572, 16, 3, 'rgba(90,78,60,0.28)');
  }
  // 两截烧残的柱身
  const stump = (x, h) => {
    ctx.fillStyle = '#7c3e2f';
    ctx.beginPath();
    ctx.moveTo(x - 9, 570);
    ctx.lineTo(x - 8, 570 - h);
    ctx.lineTo(x - 3, 570 - h - 5);
    ctx.lineTo(x + 2, 570 - h + 2);
    ctx.lineTo(x + 7, 570 - h - 4);
    ctx.lineTo(x + 9, 570);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(40,28,22,0.55)';
    ctx.fillRect(x - 7, 570 - h * 0.42, 14, h * 0.42);
    ctx.fillStyle = 'rgba(40,28,22,0.35)';
    ctx.fillRect(x - 8, 570 - h - 2, 16, 5);
  };
  stump(492, 34);
  stump(788, 17);

  // 倾倒的梁枋与散落条石
  const beam = (x, y, len, th, rot, col) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    rrect(ctx, -len / 2, -th / 2, len, th, 3);
    ctx.fillStyle = col;
    ctx.fill();
    ctx.fillStyle = 'rgba(30,22,16,0.4)';
    ctx.fillRect(-len / 2, -th / 2, len * 0.22, th);
    ctx.restore();
  };
  beam(628, 626, 118, 15, 0.22, '#5f4c3b');
  beam(742, 634, 60, 12, -0.16, '#57463a');
  ctx.fillStyle = '#c6bca6';
  for (const [x, y, w, h, r] of [[540, 668, 44, 13, 0.08], [700, 676, 56, 12, -0.05], [838, 660, 38, 12, 0.12], [452, 688, 30, 10, -0.1], [930, 700, 40, 12, 0.04]]) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(r);
    rrect(ctx, -w / 2, -h / 2, w, h, 3);
    ctx.fillStyle = '#c6bca6';
    ctx.fill();
    ctx.strokeStyle = '#8d826c';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();
  }

  // 踏跺残石（半埋）
  ctx.fillStyle = '#c9bfa9';
  ctx.beginPath();
  ctx.moveTo(464, 618);
  ctx.lineTo(560, 618);
  ctx.lineTo(590, 652);
  ctx.lineTo(452, 652);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(110,96,72,0.5)';
  ctx.lineWidth = 1.3;
  for (let i = 1; i < 4; i++) {
    const y = 618 + i * 8.5;
    ctx.beginPath();
    ctx.moveTo(464 - i * 3, y);
    ctx.lineTo(560 + i * 7.5, y);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(160,150,128,0.9)';
  ctx.beginPath();
  ctx.moveTo(700, 620);
  ctx.lineTo(800, 620);
  ctx.lineTo(830, 650);
  ctx.lineTo(730, 655);
  ctx.closePath();
  ctx.fill();
  // 断成两截的丹陛石
  ctx.save();
  ctx.translate(690, 636);
  ctx.rotate(0.12);
  ctx.fillStyle = '#9d927c';
  ctx.fillRect(-46, -8, 54, 18);
  ctx.restore();
  ctx.save();
  ctx.translate(764, 646);
  ctx.rotate(-0.2);
  ctx.fillStyle = '#a79c84';
  ctx.fillRect(-24, -8, 48, 17);
  ctx.restore();

  // 荒草
  for (let i = 0; i < 120; i++) {
    const x = rnd() * W;
    const y = 600 + rnd() * 190;
    if (x > 400 && x < 890 && y < 620) continue;
    tuft(ctx, x, y, 0.8 + rnd() * 0.9, rnd() < 0.5 ? 'rgba(122,114,66,0.85)' : 'rgba(100,96,58,0.8)');
  }
  for (const [x, y, s] of [[420, 568, 1], [524, 574, 0.9], [648, 580, 1.1], [812, 568, 1], [866, 600, 0.9], [452, 650, 1.1], [836, 650, 1]]) {
    tuft(ctx, x, y, s, 'rgba(120,116,66,0.9)');
  }

  // 树：劫后余松与枯干
  pine(ctx, 336, 592, 0.94);
  pine(ctx, 966, 592, 0.9);
  barePine(ctx, 146, 740, 1.75);
  barePine(ctx, 1140, 752, 1.55);

  // 标注
  const tag = (text, tx, ty, px, py) => {
    ctx.strokeStyle = 'rgba(62,52,40,0.6)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(tx, ty);
    ctx.lineTo(px, py);
    ctx.stroke();
    ctx.fillStyle = 'rgba(62,52,40,0.8)';
    ctx.beginPath();
    ctx.arc(px, py, 3.2, 0, Math.PI * 2);
    ctx.fill();
    const r = pill(ctx, text, tx - 26, ty - 16, { size: 15 });
    void r;
  };
  tag('台基遗址', 430, 704, 462, 610);
  tag('柱础', 540, 540, 576, 567);
  tag('踏跺残石', 610, 726, 596, 648);
  tag('散落条石', 870, 712, 742, 674);
  tag('荒草', 300, 690, 360, 648);

  // 角落题记
  ctx.font = `600 15px ${FONT_UI}`;
  ctx.fillStyle = 'rgba(60,48,34,0.66)';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText('遗址现状示意 · 程序自绘 · 非实测', 22, H - 18);

  grain(ctx, 29, 2600, 0.06);
  vignette(ctx, 0.3);
}
