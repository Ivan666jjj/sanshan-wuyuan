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
  var activeSpeech = null;
  function stopAudio() {
    if (activeSpeech) {
      try { activeSpeech.stop(); } catch (e) {}
      activeSpeech = null;
    }
    botState(busy ? 'thinking' : 'idle');
  }
  function stripSpeechText(full) {
    var raw = String(full || '');
    var m = raw.search(/\n[ \t]*(?:依据|Sources?)[ \t]*[：:]/i);
    if (m >= 0) raw = raw.slice(0, m);
    return raw.replace(/\s+/g, ' ').trim()
      .replace(/```[a-zA-Z0-9_-]*/g, '').replace(/`/g, '')
      .replace(/\*\*/g, '').replace(/__/g, '');
  }
  function createSpeech(apiBase) {
    var state = {
      stopped: false, items: [], loading: 0, nextLoad: 0,
      started: false, current: -1, waitingNext: false, allEnded: false,
      spokenUpTo: 0, normText: ''
    };
    activeSpeech = state;
    function addSeg(text) {
      if (state.stopped) return;
      var seg = String(text || '').replace(/\s+/g, ' ').trim();
      if (!seg) return;
      var q = '/api/tts?text=' + encodeURIComponent(seg);
      var it = {
        idx: state.items.length,
        url: apiBase + q + '&stream=1',
        fallbackUrl: apiBase + q,
        audio: new Audio(), ready: false, failed: false, triedFallback: false
      };
      state.items.push(it);
      if (!state.started) botState('thinking');
      startLoad();
      if (state.waitingNext && state.started) {
        state.waitingNext = false;
        playFrom(it.idx);
      }
    }
    function playFrom(i) {
      if (state.stopped) return;
      if (i >= state.items.length) {
        if (!state.allEnded) { state.waitingNext = true; return; }
        botState('idle');
        return;
      }
      var it = state.items[i];
      if (it.failed) { playFrom(i + 1); return; }
      state.current = i;
      if (!it.ready) return;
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
            } else if (!state.stopped && ok && state.current === it.idx) {
              playFrom(it.idx);
            }
            startLoad();
            if (!state.stopped && !state.started && state.nextLoad >= state.items.length && state.loading === 0) {
              var anyOk = state.items.some(function (x) { return x.ready; });
              if (!anyOk && state.allEnded) botState('idle');
            }
          }
          function attach(useFallback) {
            function cleanup() {
              it.audio.removeEventListener('canplay', onCan);
              it.audio.removeEventListener('error', onErr);
            }
            function onCan() { cleanup(); finish(true); }
            function onErr() {
              cleanup();
              if (!useFallback && !it.triedFallback) {
                it.triedFallback = true;
                it.audio.src = it.fallbackUrl;
                try { it.audio.load(); } catch (e) { finish(false); return; }
                attach(true);
              } else {
                finish(false);
              }
            }
            it.audio.addEventListener('canplay', onCan);
            it.audio.addEventListener('error', onErr);
          }
          it.audio.preload = 'auto';
          attach(false);
          it.audio.src = it.url;
          try { it.audio.load(); } catch (e) { finish(false); }
        })(state.items[state.nextLoad++]);
      }
    }
    function extract() {
      var s = state.normText;
      while (!state.stopped && state.spokenUpTo < s.length) {
        var rem = s.slice(state.spokenUpTo);
        if (!rem.trim()) break;
        var first = state.items.length === 0;
        var maxSent = first ? 30 : 48;
        var maxComma = first ? 24 : 42;
        var minComma = first ? 6 : 10;
        var minSent = first ? 5 : 8;
        var cut = -1;
        var lim = Math.min(rem.length, maxSent);
        for (var i = 0; i < lim; i++) {
          if ('。！？；!?;'.indexOf(rem[i]) >= 0 && i + 1 >= minSent) { cut = i + 1; break; }
        }
        if (cut < 0) {
          var lim2 = Math.min(rem.length, maxComma);
          for (var j = 0; j < lim2; j++) {
            if ('，,、：:'.indexOf(rem[j]) >= 0 && j + 1 >= minComma) { cut = j + 1; break; }
          }
        }
        if (cut < 0) {
          var hard = first ? 26 : 44;
          if (rem.length >= hard) cut = hard;
        }
        if (cut < 0) break;
        var seg = rem.slice(0, cut).trim();
        state.spokenUpTo += cut;
        while (state.spokenUpTo < s.length && s[state.spokenUpTo] === ' ') state.spokenUpTo++;
        if (seg) addSeg(seg);
      }
    }
    function push(fullText) {
      if (state.stopped) return;
      var s = stripSpeechText(fullText);
      if (s.length < state.spokenUpTo) return;
      if (s === state.normText && s.length === state.spokenUpTo) return;
      state.normText = s;
      extract();
    }
    function end(fullText) {
      if (state.stopped) return;
      push(fullText);
      if (state.stopped) return;
      state.allEnded = true;
      var rest = state.normText.slice(state.spokenUpTo).trim();
      if (rest) {
        while (rest.length > 54) {
          var cut = -1;
          for (var i = 42; i < Math.min(54, rest.length); i++) {
            if ('，,、：:。！？；!?;'.indexOf(rest[i]) >= 0) { cut = i + 1; break; }
          }
          if (cut < 0) cut = 46;
          addSeg(rest.slice(0, cut));
          rest = rest.slice(cut).trim();
          if (state.stopped) return;
        }
        if (rest) addSeg(rest);
      }
      state.spokenUpTo = state.normText.length;
      if (!state.items.length) { botState('idle'); return; }
      if (state.waitingNext) { state.waitingNext = false; botState('idle'); return; }
      if (!state.started && state.loading === 0 && state.nextLoad >= state.items.length && !state.items.some(function (x) { return x.ready; })) {
        botState('idle');
      }
    }
    function stop() {
      state.stopped = true;
      for (var i = 0; i < state.items.length; i++) {
        try { state.items[i].audio.pause(); } catch (e) {}
        try { state.items[i].audio.removeAttribute('src'); state.items[i].audio.load(); } catch (e) {}
      }
      state.items = [];
      if (activeSpeech === state) activeSpeech = null;
    }
    return { push: push, end: end, stop: stop };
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
    var speechCtl = voiceOn ? createSpeech(API) : null;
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
        if (speechCtl) speechCtl.stop();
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
            if (obj && typeof obj.replace === 'string') {
              answer = obj.replace; botMsg.textContent = answer; scrollBottom();
              if (speechCtl) speechCtl.push(answer);
            } else if (obj && typeof obj.delta === 'string' && obj.delta) {
              answer += obj.delta; botMsg.textContent = answer; scrollBottom();
              if (speechCtl) speechCtl.push(answer);
            }
          } catch (e) {}
        }
      }
      if (!answer) {
        botMsg.className = 'sg-msg err'; botMsg.textContent = '这次没有返回内容，请再试一次。';
        if (speechCtl) speechCtl.stop();
        botState('idle');
      } else {
        history.push({ role: 'user', content: q });
        history.push({ role: 'assistant', content: answer });
        history = history.slice(-6);
        if (speechCtl) speechCtl.end(answer);
        else botState('idle');
      }
    } catch (e) {
      if (typing.parentNode) typing.remove();
      botMsg.className = 'sg-msg err'; botMsg.textContent = errText('network');
      if (speechCtl) speechCtl.stop();
      botState('idle');
    }
    busy = false; sendBtn.disabled = !input.value.trim();
  }
  form.addEventListener('submit', function (e) { e.preventDefault(); ask(input.value); });
  initPos();
})();
