/* 三山五园 — 显示模式：跟随系统（默认）/ 浅色 / 深色，三态循环并记忆 */
(function () {
  var KEY = 'sswy-theme';
  var root = document.documentElement;
  var mode = 'auto';
  try {
    var v = localStorage.getItem(KEY);
    if (v === 'light' || v === 'dark' || v === 'auto') mode = v;
  } catch (e) {}
  var mq = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
  function isDark() {
    return mode === 'dark' || (mode === 'auto' && mq && mq.matches);
  }
  function apply() {
    if (mode === 'auto') root.removeAttribute('data-theme');
    else root.setAttribute('data-theme', mode);
    var labels = { auto: '自动', light: '浅色', dark: '深色' };
    var btns = document.querySelectorAll('[data-theme-toggle]');
    for (var i = 0; i < btns.length; i++) {
      var b = btns[i];
      var lab = b.querySelector('[data-theme-label]');
      if (lab) lab.textContent = labels[mode];
      b.setAttribute('aria-label', '显示模式：' + labels[mode] + '（点击切换）');
      b.setAttribute('title', '显示模式：' + labels[mode] + ' · 点击切换 自动 / 浅色 / 深色');
      b.setAttribute('data-mode', mode);
    }
    var metas = document.querySelectorAll('meta[name="theme-color"]');
    for (var j = 0; j < metas.length; j++) metas[j].setAttribute('content', isDark() ? '#101214' : '#ECEBE4');
    try { document.dispatchEvent(new CustomEvent('sswy-theme-change', { detail: { mode: mode, dark: isDark() } })); } catch (e2) {}
  }
  function bind() {
    var btns = document.querySelectorAll('[data-theme-toggle]');
    for (var i = 0; i < btns.length; i++) {
      (function (b) {
        if (b.__sswyBound) return;
        b.__sswyBound = true;
        b.addEventListener('click', function () {
          mode = mode === 'auto' ? 'light' : (mode === 'light' ? 'dark' : 'auto');
          try { localStorage.setItem(KEY, mode); } catch (e) {}
          apply();
        });
      })(btns[i]);
    }
    apply();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bind);
  else bind();
  if (mq) {
    if (mq.addEventListener) mq.addEventListener('change', apply);
    else if (mq.addListener) mq.addListener(apply);
  }
  window.SSWYTheme = { get mode() { return mode; }, isDark: isDark, apply: apply };
})();
