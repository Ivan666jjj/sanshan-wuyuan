/* 三山五园 · 导览助手（站内资料问答，Apple/Qwen 式轻量控件） */
(function () {
  'use strict';
  if (window.__sswyGuideLoaded) return;
  window.__sswyGuideLoaded = true;
  var API = 'https://sswy-ai-guide.pages.dev';
  var history = [];
  var focusScene = '';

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
    '<button type="button" class="sg-fab" id="sg-fab" aria-controls="sg-panel" aria-expanded="false" aria-label="打开三山五园导览助手">' +
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 11.5a8.4 8.4 0 0 1-9 8.4 9 9 0 0 1-3.9-.9L3 20.5l1.7-4.6A8.2 8.2 0 0 1 3.6 11.5a8.4 8.4 0 0 1 9-8.4 8.4 8.4 0 0 1 8.4 8.4Z"/><path d="M8.5 10.5h7M8.5 13.5h4.5"/></svg>' +
      '<span>导览</span>' +
    '</button>' +
    '<section class="sg-panel" id="sg-panel" role="dialog" aria-modal="false" aria-labelledby="sg-title" hidden>' +
      '<header class="sg-head"><div><b id="sg-title">导览助手</b><span class="sg-sub">只依据站内公开资料回答</span></div><button type="button" class="sg-close" id="sg-close" aria-label="关闭导览">×</button></header>' +
      '<div class="sg-msgs" id="sg-msgs" aria-live="polite"></div>' +
      '<div class="sg-chips" id="sg-chips"></div>' +
      '<form class="sg-form" id="sg-form" autocomplete="off"><textarea class="sg-input" id="sg-input" rows="1" maxlength="300" placeholder="问三山五园、复原进度或某一景的依据" aria-label="输入问题"></textarea><button type="submit" class="sg-send" id="sg-send" disabled>发送</button></form>' +
      '<div class="sg-foot">AI 回答可能出错，请以页面标明的来源与依据等级为准。</div>' +
    '</section>';
  document.body.appendChild(root);

  var fab = root.querySelector('#sg-fab');
  var panel = root.querySelector('#sg-panel');
  var closeBtn = root.querySelector('#sg-close');
  var msgsEl = root.querySelector('#sg-msgs');
  var chipsEl = root.querySelector('#sg-chips');
  var form = root.querySelector('#sg-form');
  var input = root.querySelector('#sg-input');
  var sendBtn = root.querySelector('#sg-send');
  var started = false;
  var busy = false;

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
    var w = el('div', 'sg-msg note', '可以问三山五园的位置与历史、站内复原进度，或某一景的依据和热点。回答只使用本站公开资料。');
    msgsEl.appendChild(w);
    buildChips();
  }
  function toggle(open) {
    panel.hidden = !open;
    fab.setAttribute('aria-expanded', open ? 'true' : 'false');
    if (open) { setStarted(); setTimeout(function () { input.focus(); }, 30); }
  }
  fab.addEventListener('click', function () { toggle(panel.hidden); });
  closeBtn.addEventListener('click', function () { toggle(false); fab.focus(); });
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
    busy = true; sendBtn.disabled = true;
    input.value = ''; input.style.height = 'auto';
    addMsg('user', q);
    var bot = addMsg('bot', '');
    var typing = el('span', 'sg-typing', '正在查站内资料…');
    bot.appendChild(typing);
    var answer = '';
    try {
      var res = await fetch(API + '/api/ask', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: q, sceneId: focusScene || '', stream: true, history: history.slice(-6) }),
      });
      if (!res.ok) {
        var code = '';
        try { code = (await res.json()).error || ''; } catch (e) {}
        typing.remove();
        bot.className = 'sg-msg err';
        bot.textContent = errText(code);
        busy = false; sendBtn.disabled = !input.value.trim(); scrollBottom(); return;
      }
      var reader = res.body.getReader();
      var decoder = new TextDecoder();
      var buf = '';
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
              answer += obj.delta;
              bot.textContent = answer;
              scrollBottom();
            }
          } catch (e) {}
        }
      }
      if (!answer) { bot.className = 'sg-msg err'; bot.textContent = '这次没有返回内容，请再试一次。'; }
      else { history.push({ role: 'user', content: q }); history.push({ role: 'assistant', content: answer }); history = history.slice(-6); }
    } catch (e) {
      if (typing.parentNode) typing.remove();
      bot.className = 'sg-msg err';
      bot.textContent = errText('network');
    }
    busy = false; sendBtn.disabled = !input.value.trim();
  }
  form.addEventListener('submit', function (e) { e.preventDefault(); ask(input.value); });
})();
