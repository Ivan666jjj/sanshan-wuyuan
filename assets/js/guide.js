/* 三山五园 · 导览助手（可拖动 3D 小导游 + 站内资料问答 + 语音朗读） */
(function () {
  'use strict';
  if (window.__sswyGuideLoaded) return;
  window.__sswyGuideLoaded = true;
  var API = 'https://sswy-ai-guide.pages.dev';
  var history = [];
  var focusScene = '';
  var voiceOn = true;
  try { voiceOn = localStorage.getItem('sswy-guide-voice') !== '0'; } catch (e) {}
  var speech = { items: [], current: -1, stopped: true, loading: 0, nextLoad: 0, started: false };

  function initFocus() {
    try {
      var q = new URLSearchParams(location.search);
      if (q.get('lm')) focusScene = q.get('lm');
      var h = (location.hash || '').replace(/^#/, '');
      if (/^[a-z0-9_-]{2,32}$/i.test(h)) focusScene = h;
    } catch (e) {}
  }
  initFocus();
  document.addEventListener('click', function (e) {
    var c = e.target && e.target.closest ? e.target.closest('.rp-card') : null;
    if (c && c.id) focusScene = c.id;
  });
  window.addEventListener('hashchange', function () {
    var h = (location.hash || '').replace(/^#/, '');
    if (/^[a-z0-9_-]{2,32}$/i.test(h)) focusScene = h;
  });

  var root = document.createElement('div');
  root.className = 'sg-root';
  root.innerHTML =
    '<div class="sg-bot" id="sg-bot" role="button" tabindex="0" aria-label="导览小导游：拖动可移动，点击打开对话" aria-controls="sg-panel" aria-expanded="false">' +
      '<canvas class="sg-bot-canvas" id="sg-bot-canvas" width="184" height="184" aria-hidden="true"></canvas>' +
      '<span class="sg-bot-lbl">导览</span>' +
    '</div>' +
    '<section class="sg-panel" id="sg-panel" role="dialog" aria-modal="false" aria-labelledby="sg-title" hidden>' +
      '<header class="sg-head"><div><b id="sg-title">导览助手</b><span class="sg-sub">只依据站内公开资料回答</span></div>' +
        '<div class="sg-head-btns">' +
          '<button type="button" class="sg-icon-btn sg-voice" id="sg-voice" aria-pressed="true" aria-label="语音朗读：开" title="语音朗读：开">' +
            '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9H4Z"/><path class="sg-wave" d="M16 8.5a5 5 0 0 1 0 7M18.6 6a8.5 8.5 0 0 1 0 12"/></svg>' +
          '</button>' +
          '<button type="button" class="sg-icon-btn sg-close" id="sg-close" aria-label="关闭导览">×</button>' +
        '</div>' +
      '</header>' +
      '<div class="sg-msgs" id="sg-msgs" aria-live="polite"></div>' +
      '<div class="sg-chips" id="sg-chips"></div>' +
      '<form class="sg-form" id="sg-form" autocomplete="off"><textarea class="sg-input" id="sg-input" rows="1" maxlength="300" placeholder="问三山五园、复原进度或某一景的依据" aria-label="输入问题"></textarea><button type="submit" class="sg-send" id="sg-send" disabled>发送</button></form>' +
      '<div class="sg-foot">AI 回答可能出错，请以页面标明的来源与依据等级为准。</div>' +
    '</section>';
  document.body.appendChild(root);

  var bot = root.querySelector('#sg-bot');
  var panel = root.querySelector('#sg-panel');
  var closeBtn = root.querySelector('#sg-close');
  var voiceBtn = root.querySelector('#sg-voice');
  var msgsEl = root.querySelector('#sg-msgs');
  var chipsEl = root.querySelector('#sg-chips');
  var form = root.querySelector('#sg-form');
  var input = root.querySelector('#sg-input');
  var sendBtn = root.querySelector('#sg-send');
  var started = false;
  var busy = false;

  function botState(s) { if (window.SSWYBot && window.SSWYBot.setState) window.SSWYBot.setState(s); }

  /* ---------- 可拖动小导游 ---------- */
  var drag = { active: false, moved: false, sx: 0, sy: 0, ox: 0, oy: 0 };
  function placeBot(x, y) {
    var w = bot.offsetWidth || 92, h = bot.offsetHeight || 110;
    var nx = Math.max(8, Math.min(window.innerWidth - w - 8, x));
    var ny = Math.max(8, Math.min(window.innerHeight - h - 8, y));
    bot.style.left = nx + 'px'; bot.style.top = ny + 'px';
    bot.style.right = 'auto'; bot.style.bottom = 'auto';
  }
  function initPos() {
    try {
      var p = JSON.parse(localStorage.getItem('sswy-bot-pos') || 'null');
      if (p && typeof p.x === 'number' && typeof p.y === 'number') {
        if (p.x >= 0 && p.y >= 0 && p.x < window.innerWidth - 20 && p.y < window.innerHeight - 20) placeBot(p.x, p.y);
      }
    } catch (e) {}
  }
  bot.addEventListener('pointerdown', function (e) {
    if (e.button !== undefined && e.button !== 0) return;
    drag.active = true; drag.moved = false;
    var r = bot.getBoundingClientRect();
    drag.sx = e.clientX; drag.sy = e.clientY; drag.ox = r.left; drag.oy = r.top;
    try { bot.setPointerCapture(e.pointerId); } catch (err) {}
    bot.classList.add('is-drag');
  });
  bot.addEventListener('pointermove', function (e) {
    if (!drag.active) return;
    var dx = e.clientX - drag.sx, dy = e.clientY - drag.sy;
    if (!drag.moved && Math.hypot(dx, dy) > 5) drag.moved = true;
    if (drag.moved) { e.preventDefault(); placeBot(drag.ox + dx, drag.oy + dy); }
  });
  function endDrag(e) {
    if (!drag.active) return;
    drag.active = false; bot.classList.remove('is-drag');
    if (drag.moved) {
      try {
        var r = bot.getBoundingClientRect();
        localStorage.setItem('sswy-bot-pos', JSON.stringify({ x: Math.round(r.left), y: Math.round(r.top) }));
      } catch (err) {}
    } else {
      toggle(panel.hidden);
    }
    try { bot.releasePointerCapture(e.pointerId); } catch (err) {}
  }
  bot.addEventListener('pointerup', endDrag);
  bot.addEventListener('pointercancel', function () { drag.active = false; bot.classList.remove('is-drag'); });
  bot.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(panel.hidden); }
  });
  window.addEventListener('resize', function () {
    if (bot.style.left) { var r = bot.getBoundingClientRect(); placeBot(r.left, r.top); }
  });

  /* ---------- 语音朗读 ---------- */
  function updateVoiceUI() {
    voiceBtn.setAttribute('aria-pressed', voiceOn ? 'true' : 'false');
    voiceBtn.setAttribute('aria-label', '语音朗读：' + (voiceOn ? '开' : '关'));
    voiceBtn.setAttribute('title', '语音朗读：' + (voiceOn ? '开' : '关'));
    voiceBtn.classList.toggle('is-off', !voiceOn);
  }
  function stopAudio() {
    speech.stopped = true;
    var items = speech.items || [];
    for (var i = 0; i < items.length; i++) {
      try { items[i].audio.pause(); } catch (e) {}
      try { items[i].audio.removeAttribute('src'); items[i].audio.load(); } catch (e) {}
    }
    speech = { items: [], current: -1, stopped: true, loading: 0, nextLoad: 0, started: false };
    botState(busy ? 'thinking' : 'idle');
  }
  function splitSpeech(text) {
    var s = String(text || '').replace(/\s+/g, ' ').trim();
    if (!s) return [];
    if (s.length <= 24) return [s];
    var clauses = s.match(/[^。！？；!?;]+[。！？；!?;]?/g) || [s];
    var pieces = [];
    function addClause(c) {
      c = c.trim();
      if (!c) return;
      if (c.length <= 46) { pieces.push(c); return; }
      var parts = c.split(/([，,、：:])/);
      var buf = '';
      for (var i = 0; i < parts.length; i++) {
        var p = parts[i];
        if (!p) continue;
        if (/^[，,、：:]$/.test(p)) { buf += p; continue; }
        if ((buf + p).length > 46 && buf) { pieces.push(buf.trim()); buf = p; }
        else buf += p;
      }
      if (buf.trim()) pieces.push(buf.trim());
    }
    for (var i = 0; i < clauses.length; i++) addClause(clauses[i]);
    if (pieces.length && pieces[0].length > 26) {
      var first = pieces[0], cut = -1;
      for (var k = 12; k < Math.min(28, first.length); k++) {
        if (/[，,、：:；;]/.test(first[k])) { cut = k + 1; break; }
      }
      if (cut < 0) cut = Math.min(22, Math.max(12, Math.floor(first.length / 2)));
      var tail = first.slice(cut).trim();
      pieces.splice(0, 1, first.slice(0, cut).trim(), tail);
    }
    while (pieces.length > 4) {
      var last = pieces.pop();
      pieces[pieces.length - 1] += last;
    }
    return pieces.filter(function (x) { return x; });
  }
  function speak(text) {
    if (!voiceOn) return;
    var clean = String(text || '').split(/\n?\s*依据：/)[0].replace(/\s+/g, ' ').trim();
    if (!clean) return;
    if (clean.length > 320) clean = clean.slice(0, 320);
    stopAudio();
    var segs = splitSpeech(clean);
    if (!segs.length) { botState('idle'); return; }
    var state = { items: [], current: -1, stopped: false, loading: 0, nextLoad: 0, started: false };
    speech = state;
    botState('thinking');
    for (var i = 0; i < segs.length; i++) {
      state.items.push({
        idx: i,
        url: API + '/api/tts?text=' + encodeURIComponent(segs[i]),
        audio: new Audio(),
        ready: false,
        failed: false,
      });
    }
    function playFrom(i) {
      if (state.stopped) return;
      if (i >= state.items.length) { botState('idle'); return; }
      var it = state.items[i];
      if (it.failed) { playFrom(i + 1); return; }
      state.current = i;
      if (!it.ready) {
        it.audio.addEventListener('canplay', function () {
          if (!state.stopped && state.current === i) playFrom(i);
        }, { once: true });
        return;
      }
      it.audio.addEventListener('playing', function () {
        if (!state.stopped) botState('speaking');
      }, { once: true });
      it.audio.addEventListener('ended', function () {
        if (!state.stopped) playFrom(i + 1);
      }, { once: true });
      it.audio.addEventListener('error', function () {
        if (!state.stopped) playFrom(i + 1);
      }, { once: true });
      var p = it.audio.play();
      if (p && typeof p.catch === 'function') {
        p.catch(function () { if (!state.stopped) botState('idle'); });
      }
    }
    function startLoad() {
      while (!state.stopped && state.loading < 3 && state.nextLoad < state.items.length) {
        (function (it) {
          state.loading++;
          var done = false;
          function finish(ok) {
            if (done) return;
            done = true;
            state.loading--;
            it.ready = ok;
            it.failed = !ok;
            if (!state.started && ok) {
              state.started = true;
              playFrom(0);
            }
            startLoad();
            if (!state.started && state.nextLoad >= state.items.length && state.loading === 0) {
              var anyOk = state.items.some(function (x) { return x.ready; });
              if (!anyOk) botState('idle');
            }
          }
          it.audio.preload = 'auto';
          it.audio.addEventListener('canplay', function () { finish(true); }, { once: true });
          it.audio.addEventListener('error', function () { finish(false); }, { once: true });
          it.audio.src = it.url;
          try { it.audio.load(); } catch (e) {}
        })(state.items[state.nextLoad++]);
      }
    }
    startLoad();
  }
  updateVoiceUI();
  voiceBtn.addEventListener('click', function () {
    voiceOn = !voiceOn;
    try { localStorage.setItem('sswy-guide-voice', voiceOn ? '1' : '0'); } catch (e) {}
    updateVoiceUI();
    if (!voiceOn) stopAudio();
  });

  /* ---------- 对话 ---------- */
  var SUGGESTIONS = ['圆明园现在复原了多少景？', '三山五园分别指哪些？', '佛香阁的复原依据是什么？', '玉峰塔在哪个园？'];
  function el(tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; }
  function scrollBottom() { msgsEl.scrollTop = msgsEl.scrollHeight; }
  function addMsg(role, text) {
    var m = el('div', 'sg-msg ' + role, text);
    msgsEl.appendChild(m); scrollBottom(); return m;
  }
  function buildChips() {
    chipsEl.replaceChildren();
    SUGGESTIONS.forEach(function (q) {
      var b = el('button', 'sg-chip', q);
      b.type = 'button';
      b.addEventListener('click', function () { ask(q); });
      chipsEl.appendChild(b);
    });
  }
  function setStarted() {
    if (started) return; started = true;
    msgsEl.replaceChildren();
    msgsEl.appendChild(el('div', 'sg-msg note', '可以问三山五园的位置与历史、站内复原进度，或某一景的依据和热点。回答只使用本站公开资料。'));
    buildChips();
  }
  function toggle(open) {
    panel.hidden = !open;
    bot.setAttribute('aria-expanded', open ? 'true' : 'false');
    if (open) { setStarted(); setTimeout(function () { input.focus(); }, 30); }
    else { stopAudio(); }
  }
  closeBtn.addEventListener('click', function () { toggle(false); bot.focus(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !panel.hidden) toggle(false); });
  input.addEventListener('input', function () {
    sendBtn.disabled = !input.value.trim() || busy;
    input.style.height = 'auto';
    input.style.height = Math.min(104, input.scrollHeight) + 'px';
  });
  input.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); form.requestSubmit(); }
  });

  function errText(code) {
    if (code === 'rate_limited') return '请求有点频繁，请稍后再试。';
    if (code === 'daily_limit') return '今天的额度用完了，明天再来。';
    if (code === 'not_configured') return '导览服务还没配置好。';
    if (code === 'digest_unavailable') return '站内资料暂时读取失败，请稍后再试。';
    if (code === 'upstream_timeout' || code === 'upstream_error' || code === 'empty_answer' || code === 'upstream_bad_json') return '服务暂时没有正常返回，请稍后再试。';
    return '暂时连不上导览服务，请检查网络后重试。';
  }

  async function ask(question) {
    var q = String(question || '').trim().slice(0, 300);
    if (!q || busy) return;
    setStarted();
    chipsEl.replaceChildren();
    stopAudio();
    busy = true; sendBtn.disabled = true; botState('thinking');
    input.value = ''; input.style.height = 'auto';
    addMsg('user', q);
    var botMsg = addMsg('bot', '');
    var typing = el('span', 'sg-typing', '正在查站内资料…');
    botMsg.appendChild(typing);
    var answer = '';
    try {
      var res = await fetch(API + '/api/ask', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: q, sceneId: focusScene || '', stream: true, history: history.slice(-6) }),
      });
      if (!res.ok) {
        var code = '';
        try { code = (await res.json()).error || ''; } catch (e) {}
        typing.remove(); botMsg.className = 'sg-msg err'; botMsg.textContent = errText(code);
        busy = false; sendBtn.disabled = !input.value.trim(); botState('idle'); scrollBottom(); return;
      }
      var reader = res.body.getReader(); var decoder = new TextDecoder(); var buf = '';
      typing.remove();
      while (true) {
        var chunk = await reader.read();
        if (chunk.done) break;
        buf += decoder.decode(chunk.value, { stream: true });
        var lines = buf.split('\n'); buf = lines.pop() || '';
        for (var i = 0; i < lines.length; i++) {
          var t = lines[i].trim();
          if (t.indexOf('data:') !== 0) continue;
          var payload = t.slice(5).trim();
          if (!payload || payload === '[DONE]') continue;
          try {
            var obj = JSON.parse(payload);
            if (obj && typeof obj.delta === 'string' && obj.delta) {
              answer += obj.delta; botMsg.textContent = answer; scrollBottom();
            }
          } catch (e) {}
        }
      }
      if (!answer) { botMsg.className = 'sg-msg err'; botMsg.textContent = '这次没有返回内容，请再试一次。'; botState('idle'); }
      else {
        history.push({ role: 'user', content: q });
        history.push({ role: 'assistant', content: answer });
        history = history.slice(-6);
        botState('idle');
        speak(answer);
      }
    } catch (e) {
      if (typing.parentNode) typing.remove();
      botMsg.className = 'sg-msg err'; botMsg.textContent = errText('network'); botState('idle');
    }
    busy = false; sendBtn.disabled = !input.value.trim();
  }
  form.addEventListener('submit', function (e) { e.preventDefault(); ask(input.value); });
  initPos();
})();
