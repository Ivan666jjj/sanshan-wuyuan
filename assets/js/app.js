/* 三山五园 · 数字复原总站 — 交互脚本（无依赖，外置文件） */
(function () {
  'use strict';

  var docEl = document.documentElement;
  docEl.classList.add('js');

  var reduceMotion = false;
  try {
    reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch (e) { reduceMotion = false; }

  function onReady(fn) {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', fn);
    } else {
      fn();
    }
  }

  /* ---------- 页眉滚动状态 ---------- */
  function initHeader() {
    var header = document.querySelector('[data-header]');
    if (!header) return;
    var ticking = false;
    function update() {
      ticking = false;
      if (window.scrollY > 8) header.classList.add('scrolled');
      else header.classList.remove('scrolled');
    }
    window.addEventListener('scroll', function () {
      if (!ticking) {
        ticking = true;
        window.requestAnimationFrame(update);
      }
    }, { passive: true });
    update();
  }

  /* ---------- 移动端导航 ---------- */
  function initMobileNav() {
    var toggle = document.querySelector('[data-nav-toggle]');
    var panel = document.querySelector('[data-mobile-nav]');
    if (!toggle || !panel) return;

    function setOpen(open) {
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      if (open) panel.removeAttribute('hidden');
      else panel.setAttribute('hidden', '');
      document.body.classList.toggle('nav-open', open);
    }

    toggle.addEventListener('click', function () {
      var open = toggle.getAttribute('aria-expanded') === 'true';
      setOpen(!open);
    });

    panel.addEventListener('click', function (ev) {
      var link = ev.target.closest ? ev.target.closest('a') : null;
      if (link) setOpen(false);
    });

    document.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') {
        setOpen(false);
        toggle.focus();
      }
    });

    window.addEventListener('resize', function () {
      if (window.innerWidth > 960 && toggle.getAttribute('aria-expanded') === 'true') {
        setOpen(false);
      }
    });

    setOpen(false);
  }

  /* ---------- 板块渐显 ---------- */
  function initReveal() {
    var items = Array.prototype.slice.call(document.querySelectorAll('[data-reveal]'));
    if (!items.length) return;

    if (reduceMotion || !('IntersectionObserver' in window)) {
      items.forEach(function (el) { el.classList.add('is-visible'); });
      return;
    }

    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });

    items.forEach(function (el) { observer.observe(el); });
  }

  /* ---------- 示意地图：悬停 / 聚焦高亮与状态读数 ---------- */
  function initMap() {
    var svg = document.querySelector('.map-svg');
    if (!svg) return;
    var nodes = Array.prototype.slice.call(svg.querySelectorAll('.map-node'));
    var readout = document.querySelector('[data-map-readout]');
    var defaultText = readout ? readout.textContent : '';
    var activeNode = null;

    function activate(node) {
      if (activeNode === node) return;
      if (activeNode) activeNode.classList.remove('is-active');
      activeNode = node;
      nodes.forEach(function (n) { n.classList.toggle('is-active', n === node); });
      svg.classList.toggle('has-active', !!node);
      if (readout) {
        readout.textContent = node ? (node.getAttribute('data-readout') || defaultText) : defaultText;
      }
    }

    nodes.forEach(function (node) {
      node.addEventListener('pointerenter', function () { activate(node); });
      node.addEventListener('focus', function () { activate(node); });
      node.addEventListener('blur', function () { if (activeNode === node) activate(null); });
    });

    svg.addEventListener('pointerleave', function () { activate(null); });
    svg.addEventListener('focusout', function (ev) {
      if (!svg.contains(ev.relatedTarget)) activate(null);
    });
  }

  onReady(function () {
    initHeader();
    initMobileNav();
    initReveal();
    initMap();
  });
})();
