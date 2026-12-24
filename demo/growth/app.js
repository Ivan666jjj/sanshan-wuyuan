// 入口：状态机、进度控制、2D 卷帘、模式切换与主循环
import { STAGES } from './scene/hall.js';
import { createView } from './scene/view.js';
import { drawRestored } from './scene/twod-restored.js';
import { drawRuins } from './scene/twod-ruin.js';

const $ = (s) => document.querySelector(s);
const clamp01 = (v) => Math.min(1, Math.max(0, v));

// 阶段切换边界 = 相邻两段 range 的中点；点阶段按钮时跳到该阶段“刚完成”的位置
const STAGE_BOUNDS = STAGES.map((st, i) => (i < STAGES.length - 1 ? (st.range[1] + STAGES[i + 1].range[0]) / 2 : 1.0001));
const stageDoneAt = (i) => (i < STAGES.length - 1 ? STAGE_BOUNDS[i] : 0.999);

const body = document.body;
const canvas = $('#gl');
const glWrap = $('#gl-wrap');
const cardStageIdx = $('#stage-index');
const cardStageLabel = $('#stage-label');
const cardStageDesc = $('#stage-desc');
const chipsBox = $('#stage-chips');
const playBtn = $('#play-btn');
const progressRange = $('#progress-range');
const progressOut = $('#progress-out');
const compare = $('#compare');
const curtainRange = $('#curtain-range');
const curtainOut = $('#curtain-out');
const toastEl = $('#toast');
const fallbackEl = $('#fallback');
const rotateHint = $('#rotate-hint');

const params = new URLSearchParams(location.search);
const prefersReduced = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const still = params.get('still') === '1' || prefersReduced;
const SPEED = 1 / 9.5; // 自动播放：约 9.5 秒走完全程

const state = {
  mode: '3d',
  p: 0,
  playing: false,
  stageIdx: -1,
  reduced: prefersReduced,
  still,
};

let three = null;
let last = performance.now();
let toastTimer = 0;

/* ---------------- 2D 卷帘对比 ---------------- */
function initCompare() {
  drawRestored($('#c-restored').getContext('2d'));
  drawRuins($('#c-ruin').getContext('2d'));
  const k0 = params.has('k') ? clamp01(parseFloat(params.get('k')) / 100) : 0.46;
  setCurtain(k0 * 100);
  curtainRange.addEventListener('input', () => setCurtain(parseFloat(curtainRange.value)));
  let dragging = false;
  const fromEvent = (e) => {
    const r = compare.getBoundingClientRect();
    setCurtain(clamp01((e.clientX - r.left) / r.width) * 100);
  };
  compare.addEventListener('pointerdown', (e) => {
    dragging = true;
    compare.setPointerCapture(e.pointerId);
    fromEvent(e);
  });
  compare.addEventListener('pointermove', (e) => {
    if (dragging) fromEvent(e);
  });
  const stop = (e) => {
    dragging = false;
    if (compare.hasPointerCapture(e.pointerId)) compare.releasePointerCapture(e.pointerId);
  };
  compare.addEventListener('pointerup', stop);
  compare.addEventListener('pointercancel', stop);
}

function setCurtain(kPct) {
  const k = Math.min(100, Math.max(0, kPct));
  compare.style.setProperty('--k', `${k}%`);
  compare.classList.toggle('is-all-restored', k >= 98.5);
  compare.classList.toggle('is-all-ruin', k <= 1.5);
  curtainRange.value = String(k);
  curtainOut.textContent = `${Math.round(k)}%`;
}

/* ---------------- 阶段按钮 ---------------- */
function buildChips() {
  chipsBox.textContent = '';
  STAGES.forEach((st, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'chip';
    b.dataset.stage = String(i);
    const num = document.createElement('i');
    num.textContent = String(i + 1);
    b.appendChild(num);
    b.appendChild(document.createTextNode(st.label));
    b.addEventListener('click', () => {
      state.playing = false;
      syncPlayBtn();
      setProgress(stageDoneAt(i) - 0.002);
    });
    chipsBox.appendChild(b);
  });
}

function stageIndexAt(p) {
  for (let i = 0; i < STAGE_BOUNDS.length; i++) {
    if (p < STAGE_BOUNDS[i]) return i;
  }
  return STAGES.length - 1;
}

/* ---------------- 进度与应用 ---------------- */
function setProgress(p, { silent = false } = {}) {
  const np = Math.round(clamp01(p) * 1000) / 1000;
  if (np === state.p) return;
  state.p = np;
  if (three) three.apply(np);
  syncProgressUI();
  if (!silent) {
    /* 用户拖动时由调用方决定是否暂停播放 */
  }
}

function syncProgressUI() {
  const p = state.p;
  progressRange.value = String(Math.round(p * 1000));
  progressRange.style.setProperty('--fill', `${(p * 100).toFixed(1)}%`);
  progressOut.textContent = `${Math.round(p * 100)}%`;

  const idx = stageIndexAt(p);
  if (idx !== state.stageIdx) {
    state.stageIdx = idx;
    cardStageIdx.textContent = `${idx + 1} / ${STAGES.length}`;
    cardStageLabel.textContent = STAGES[idx].label;
    cardStageDesc.textContent = STAGES[idx].desc;
  }
  const chips = chipsBox.children;
  for (let i = 0; i < chips.length; i++) {
    const c = chips[i];
    const isActive = i === idx && p < 1;
    c.classList.toggle('is-active', isActive);
    c.classList.toggle('is-done', p >= stageDoneAt(i) - 1e-6 && !isActive);
    if (isActive) c.setAttribute('aria-current', 'step');
    else c.removeAttribute('aria-current');
  }
  if (p >= 0.999) {
    for (const c of chips) c.classList.remove('is-active');
    for (const c of chips) c.classList.add('is-done');
  }
}

function syncPlayBtn() {
  playBtn.classList.toggle('is-playing', state.playing);
  playBtn.setAttribute('aria-label', state.playing ? '暂停自动播放' : state.p >= 0.999 ? '重播复原过程' : '自动播放复原过程');
}

function togglePlay() {
  if (state.playing) {
    state.playing = false;
  } else {
    if (state.p >= 0.999) setProgress(0);
    state.playing = true;
  }
  syncPlayBtn();
}

/* ---------------- 模式切换 ---------------- */
function setMode(mode) {
  state.mode = mode === '2d' ? '2d' : '3d';
  body.dataset.mode = state.mode;
  document.querySelectorAll('.mode-tab').forEach((t) => {
    const on = t.dataset.mode === state.mode;
    t.classList.toggle('is-active', on);
    t.setAttribute('aria-selected', on ? 'true' : 'false');
  });
  if (state.mode === '3d' && three) {
    requestAnimationFrame(() => three.resize());
  }
}

function toast(msg) {
  toastEl.textContent = msg;
  toastEl.classList.add('is-show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('is-show'), 2400);
}

/* ---------------- 主循环 ---------------- */
function frame(now) {
  const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
  last = now;
  if (state.playing) {
    const next = state.p + dt * SPEED;
    if (next >= 1) {
      setProgress(1);
      state.playing = false;
      syncPlayBtn();
    } else {
      setProgress(next, { silent: true });
    }
  }
  if (state.mode === '3d' && three) three.render(now);
  requestAnimationFrame(frame);
}

/* ---------------- 启动 ---------------- */
function boot() {
  buildChips();
  initCompare();

  const isCoarse = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
  try {
    three = createView(canvas, {
      still: still || isCoarse,
      onInteract: () => rotateHint.classList.add('is-hidden'),
    });
  } catch (err) {
    three = null;
  }

  if (!three) {
    fallbackEl.hidden = false;
    setMode('2d');
  } else if (still || isCoarse) {
    rotateHint.classList.add('is-hidden');
  }

  const p0 = params.has('p') ? clamp01(parseFloat(params.get('p'))) : state.reduced ? 1 : 0;
  state.p = p0;
  if (three) three.apply(p0);
  syncProgressUI();
  syncPlayBtn();

  const m0 = params.get('mode');
  if (m0 === '2d') setMode('2d');

  if (params.get('play') === '1' && p0 < 1) {
    state.playing = true;
    syncPlayBtn();
  }

  // 播放按钮 / 滑块
  playBtn.addEventListener('click', togglePlay);
  progressRange.addEventListener('input', () => {
    state.playing = false;
    syncPlayBtn();
    setProgress(parseFloat(progressRange.value) / 1000);
  });
  progressRange.addEventListener('pointerdown', () => rotateHint.classList.add('is-hidden'));

  document.querySelectorAll('.mode-tab').forEach((t) => {
    t.addEventListener('click', () => setMode(t.dataset.mode));
  });
  document.querySelectorAll('.garden-chip[data-pending]').forEach((el) => {
    el.addEventListener('click', () => toast(`${el.dataset.pending}：尚未开园，本原型只演示静宜园 · 勤政殿形制`));
  });

  // 键盘快捷键
  window.addEventListener('keydown', (e) => {
    const tag = (e.target && e.target.tagName) || '';
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    if (e.code === 'Space') {
      if (tag === 'BUTTON' || tag === 'A') return;
      e.preventDefault();
      if (state.mode !== '3d') setMode('3d');
      togglePlay();
    } else if (e.code === 'ArrowRight') {
      e.preventDefault();
      state.playing = false;
      syncPlayBtn();
      setProgress(state.p + 0.02);
    } else if (e.code === 'ArrowLeft') {
      e.preventDefault();
      state.playing = false;
      syncPlayBtn();
      setProgress(state.p - 0.02);
    } else if (e.key === 'r' || e.key === 'R') {
      state.playing = false;
      syncPlayBtn();
      setProgress(0);
    } else if (e.key >= '1' && e.key <= '8') {
      const i = Number(e.key) - 1;
      if (i < STAGES.length) {
        state.playing = false;
        syncPlayBtn();
        setProgress(stageDoneAt(i) - 0.002);
      }
    }
  });

  // 尺寸变化
  if (window.ResizeObserver && three) {
    const ro = new ResizeObserver(() => three.resize());
    ro.observe(glWrap);
  }
  window.addEventListener('resize', () => {
    if (three) three.resize();
  });

  // 调试/截图钩子（也方便总站 iframe 通过 postMessage 驱动，见 README）
  window.__sswy = {
    setProgress: (p) => {
      state.playing = false;
      syncPlayBtn();
      setProgress(p);
    },
    setMode,
    setCurtain: (k) => setCurtain(k),
    play: () => {
      if (!state.playing) togglePlay();
    },
    getState: () => ({ p: state.p, mode: state.mode, playing: state.playing, stage: STAGES[state.stageIdx]?.key }),
  };

  window.addEventListener('message', (ev) => {
    const d = ev.data;
    if (!d || typeof d !== 'object' || d.source !== 'sswy-parent') return;
    if (d.type === 'progress') window.__sswy.setProgress(Number(d.value) || 0);
    if (d.type === 'mode') setMode(d.mode);
    if (d.type === 'curtain') setCurtain(Number(d.value) || 0);
  });

  requestAnimationFrame((t) => {
    last = t;
    frame(t);
  });
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
else boot();
