// 2D 示意画公用：纸张颗粒、暗角、圆角矩形、标签
import { seeded, FONT_UI } from './util.js';

export const W = 1280;
export const H = 800;

export function rrect(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.lineTo(x + w - rr, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
  ctx.lineTo(x + w, y + h - rr);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
  ctx.lineTo(x + rr, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
  ctx.lineTo(x, y + rr);
  ctx.quadraticCurveTo(x, y, x + rr, y);
  ctx.closePath();
}

export function grain(ctx, seed = 7, n = 2200, alpha = 0.055) {
  const rnd = seeded(seed);
  for (let i = 0; i < n; i++) {
    const a = alpha * rnd();
    ctx.fillStyle = rnd() < 0.55 ? `rgba(74,52,26,${a})` : `rgba(255,250,236,${a * 1.4})`;
    ctx.fillRect(rnd() * W, rnd() * H, 1 + rnd() * 2.2, 1 + rnd() * 2.2);
  }
}

export function vignette(ctx, strength = 0.26) {
  const g = ctx.createRadialGradient(W / 2, H * 0.46, H * 0.34, W / 2, H * 0.5, W * 0.7);
  g.addColorStop(0, 'rgba(0,0,0,0)');
  g.addColorStop(1, `rgba(62,38,14,${strength})`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
}

export function pill(ctx, text, x, y, opts = {}) {
  const { bg = 'rgba(251,245,233,0.86)', fg = '#3f362c', size = 16, weight = 600, padX = 11, padY = 6, border = 'rgba(90,68,40,0.25)' } = opts;
  ctx.font = `${weight} ${size}px ${FONT_UI}`;
  const tw = ctx.measureText(text).width;
  const w = tw + padX * 2;
  const h = size + padY * 2;
  rrect(ctx, x, y, w, h, h / 2);
  ctx.fillStyle = bg;
  ctx.fill();
  ctx.strokeStyle = border;
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = fg;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x + padX, y + h / 2 + 1);
  return { w, h };
}

/** 远山（两层） + 玉峰塔剪影，复原与现状共用构图 */
export function drawHills(ctx, { far = '#c3c9bc', near = '#a8b5a9', tower = '#7d8a82', withTower = true } = {}) {
  ctx.fillStyle = far;
  ctx.beginPath();
  ctx.moveTo(0, 452);
  ctx.bezierCurveTo(110, 402, 210, 408, 300, 380);
  ctx.bezierCurveTo(390, 352, 470, 400, 600, 392);
  ctx.bezierCurveTo(720, 384, 820, 348, 940, 378);
  ctx.bezierCurveTo(1050, 404, 1170, 392, 1280, 418);
  ctx.lineTo(1280, 500);
  ctx.lineTo(0, 500);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = near;
  ctx.beginPath();
  ctx.moveTo(0, 486);
  ctx.bezierCurveTo(150, 452, 290, 466, 420, 446);
  ctx.bezierCurveTo(560, 424, 690, 464, 820, 452);
  ctx.bezierCurveTo(960, 440, 1100, 460, 1280, 446);
  ctx.lineTo(1280, 520);
  ctx.lineTo(0, 520);
  ctx.closePath();
  ctx.fill();

  if (withTower) {
    // 玉峰塔：八角七级楼阁式，西山一带 1860 年后仍存的塔影
    const tx = 268;
    const baseY = 392;
    ctx.fillStyle = tower;
    ctx.beginPath();
    ctx.moveTo(tx - 15, baseY);
    ctx.lineTo(tx - 11, baseY - 56);
    ctx.lineTo(tx - 6, baseY - 56);
    ctx.lineTo(tx - 4, baseY - 74);
    ctx.lineTo(tx, baseY - 92);
    ctx.lineTo(tx + 4, baseY - 74);
    ctx.lineTo(tx + 6, baseY - 56);
    ctx.lineTo(tx + 11, baseY - 56);
    ctx.lineTo(tx + 15, baseY);
    ctx.closePath();
    ctx.fill();
    for (let i = 0; i < 5; i++) {
      ctx.fillRect(tx - 13 + i * 0.4, baseY - 12 - i * 11, 26 - i * 0.8, 2.4);
    }
  }
}
