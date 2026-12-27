(function () {
  var D = window.SSWY_RESTORE;
  if (!D) return;
  var root = document.getElementById('rp-grid');
  var titleEl = document.getElementById('rp-title');
  var introEl = document.getElementById('rp-intro');
  var tiersEl = document.getElementById('rp-tiers');
  var footEl = document.getElementById('rp-foot');
  if (titleEl) titleEl.textContent = '小批量复原 · ' + (D.batches ? D.batches.length + ' 批' : '第一批') + '（' + D.scenes.length + ' 景）';
  if (introEl) introEl.textContent = D.intro;

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  var MAP_LM = {
    foxiangge: 'foxiangge', paiyundian: 'paiyundian', shiqikongqiao: 'shiqikongqiao', donggongmen: 'donggongmen',
    yufengta: 'yufengta', yuquanbaotu: 'yuquanbaotu', temple: 'dongyuemiao',
    xiangshansi: 'xiangshansi', qinzhengdian: 'qinzhengdian', jianxinzhai: 'jianxinzhai', xiangshangate: 'donggongmen_xs',
    enyousi: 'enyousi', enmusi: 'enmusi', jiujingsanshi: 'jiujingsanshi', xihuayuan: 'xihuayuan'
  };
  var jump = document.getElementById('rp-jump');
  if (jump && D.batches) {
    D.batches.forEach(function (b) {
      var a = document.createElement('a');
      a.href = '#batch-' + b.n;
      var cnt = D.scenes.filter(function (x) { return x.batch === b.n; }).length;
      a.textContent = '第' + (b.n === 1 ? '一' : b.n === 2 ? '二' : b.n === 3 ? '三' : b.n === 4 ? '四' : '五') + '批 · ' + cnt + ' 景';
      jump.appendChild(a);
    });
  }

  (D.tiers || []).forEach(function (t) {
    var li = el('li');
    var head = el('strong');
    var b = el('b', null, t.k);
    head.appendChild(b);
    head.appendChild(document.createTextNode(t.name));
    li.appendChild(head);
    li.appendChild(document.createTextNode(t.note));
    tiersEl.appendChild(li);
  });

  var lastBatch = null;
  D.scenes.forEach(function (s) {
    if (s.batch && s.batch !== lastBatch) {
      lastBatch = s.batch;
      var bmeta = (D.batches || []).filter(function (b) { return b.n === s.batch; })[0];
      var count = D.scenes.filter(function (x) { return x.batch === s.batch; }).length;
      var bh = el('h2', 'rp-batch', '第' + (s.batch === 1 ? '一' : s.batch === 2 ? '二' : s.batch === 3 ? '三' : s.batch === 4 ? '四' : s.batch === 5 ? '五' : s.batch) + '批 · ' + count + ' 景' + (bmeta ? ' · ' + bmeta.label.split('·').slice(-1)[0].trim() : ''));
      bh.id = 'batch-' + s.batch;
      root.appendChild(bh);
    }
    var card = el('article', 'rp-card');
    card.id = s.id;
    if (s.gardenId) card.setAttribute('data-garden', s.gardenId);

    var fig = el('figure', 'rp-fig');
    var mainImg = document.createElement('img');
    mainImg.src = s.render || s.hero;
    mainImg.alt = s.garden + ' · ' + s.name + (s.render ? ' AI 考据复原图（基于自建三维模型）' : ' 复原渲染');
    mainImg.loading = 'lazy';
    mainImg.decoding = 'async';
    fig.appendChild(mainImg);
    var aiNote = el('figcaption', 'rp-ai-note', s.render ? 'AI 考据复原图 · 以自建 3D 模型为基准（千问生图）· 非考古测绘' : '三维建模渲染（Cycles）');
    fig.appendChild(aiNote);

    var thumbs = el('div', 'rp-thumbs');
    var views = [];
    if (s.render) views.push({ k: 'ai', label: 'AI 复原图', src: s.render, thumb: s.renderThumb });
    (s.views || []).forEach(function (v) { views.push(v); });
    views.forEach(function (v, idx) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'rp-thumb' + (idx === 0 ? ' is-active' : '');
      btn.setAttribute('aria-label', s.name + ' ' + v.label + '视图');
      var im = document.createElement('img');
      im.src = v.thumb || v.src.replace(/\.webp$/, '-680.webp');
      im.dataset.full = v.src;
      im.alt = '';
      im.loading = 'lazy';
      im.decoding = 'async';
      btn.appendChild(im);
      btn.addEventListener('click', function () {
        mainImg.src = v.src;
        mainImg.alt = s.garden + ' · ' + s.name + ' · ' + v.label;
        if (aiNote) aiNote.textContent = v.k === 'ai' ? 'AI 考据复原图 · 以自建 3D 模型为基准（千问生图）· 非考古测绘' : ('三维建模渲染（Cycles）· ' + v.label);
        thumbs.querySelectorAll('.rp-thumb').forEach(function (x) { x.classList.remove('is-active'); });
        btn.classList.add('is-active');
      });
      thumbs.appendChild(btn);
    });
    fig.appendChild(thumbs);
    card.appendChild(fig);

    var body = el('div', 'rp-body');
    var meta = el('div', 'rp-meta');
    if (s.batch) meta.appendChild(el('span', 'rp-tag', '第' + (s.batch === 1 ? '一' : s.batch === 2 ? '二' : s.batch === 3 ? '三' : s.batch === 4 ? '四' : s.batch === 5 ? '五' : s.batch) + '批'));
    meta.appendChild(el('span', 'rp-tag', s.garden + ' · ' + s.modern));
    meta.appendChild(el('span', 'rp-tag', s.status));
    meta.appendChild(el('span', 'rp-tag tier', '依据 ' + s.tier + ' 级'));
    body.appendChild(meta);

    body.appendChild(el('h2', null, s.name));
    if (s.en) body.appendChild(el('p', 'rp-en', s.en));
    body.appendChild(el('p', 'rp-dims', s.dims));
    body.appendChild(el('p', 'rp-note', s.note));

    var links = el('div', 'rp-links');
    var a1 = el('a', 'rp-link', '在三维舆图中查看 →');
    a1.href = MAP_LM[s.id] ? ('../map3d/?g=' + s.gardenId + '&lm=' + MAP_LM[s.id]) : '../map3d/';
    var a2 = el('a', 'rp-link', '下载 GLB 模型');
    a2.href = s.model;
    a2.download = s.id + '.glb';
    links.appendChild(a1);
    links.appendChild(a2);
    body.appendChild(links);

    var more = el('div', 'rp-more');
    var colH = el('div', 'rp-detail-col');
    colH.appendChild(el('p', 'rp-sub', '复原热点 · glTF 局部坐标'));
    var hs = el('ul', 'rp-list');
    (s.hotspots || []).forEach(function (h) {
      var li = el('li');
      var b = el('b', null, h.n);
      li.appendChild(b);
      li.appendChild(document.createTextNode('：' + h.d + ' '));
      li.appendChild(el('span', 'p', '[' + h.p.join(', ') + ']'));
      hs.appendChild(li);
    });
    colH.appendChild(hs);

    var colS = el('div', 'rp-detail-col');
    colS.appendChild(el('p', 'rp-sub', '依据与来源'));
    var srcs = el('ul', 'rp-list');
    (s.sources || []).forEach(function (src) {
      var li = el('li');
      if (src.u) {
        var a = document.createElement('a');
        a.href = src.u;
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
        a.textContent = src.t;
        li.appendChild(a);
      } else {
        li.appendChild(el('b', null, src.t));
      }
      li.appendChild(document.createTextNode(' · ' + src.a + ' · ' + src.l));
      srcs.appendChild(li);
    });
    colS.appendChild(srcs);
    more.appendChild(colH);
    more.appendChild(colS);

    card.appendChild(body);
    card.appendChild(more);
    root.appendChild(card);
  });

  if (footEl) {
    var p1 = el('p', null, D.licenseNote);
    var p2 = el('p', null, '流程：查公开影像和文献 → 标注依据等级 → Blender 建模 → Cycles 渲染四视图 → 用千问图生图生成 AI 复原图 → 记录热点与来源。模型、渲染和 AI 图都是示意复原，不能当作考古测绘；AI 图已标注生成方式。');
    footEl.appendChild(p1);
    footEl.appendChild(p2);
  }
})();
