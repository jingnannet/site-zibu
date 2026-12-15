/* 荆南杞梓 site-extra.js — 由 build_assets.js 从 src/js/modules 拼接生成，勿手改 */
(function(){
/* ==== module: core ==== */
/* JN.core — 共享上下文：root/host/页面类型判定/ready/loadIdx/事件总线 */
(function (JN) {
  'use strict';
  /* 注册表初始化（core 为第一个模块，必须保证 registry 存在） */
  JN.registry = JN.registry || {};
  /* 站点资源根：由 currentScript.src 推导（构建期拼接后仍可正确定位） */
  var ROOT = (document.currentScript && document.currentScript.src || '').replace(/site-extra\.js.*$/, '');
  var listeners = {};

  var ctx = {
    ROOT: ROOT,
    host: (function () {
      var p = location.pathname;
      var m = p.match(/\/site(-([a-z]+))?\//);
      if (m) return m[2] ? m[2] : 'site';
      var h = location.hostname;
      if (h === 'jingnan.net' || h === '127.0.0.1' || h === 'localhost') return 'site';
      return h.split('.')[0];
    })(),
    isHome: function () { return /(^|\/)index\.html$/.test(location.pathname) || location.pathname === '/'; },
    isContent: function () { return /\/(topics|authors)\//.test(location.pathname); },
    isExplore: function () { return /\/explore\.html$/.test(location.pathname); },
    ready: function (fn) {
      if (document.readyState !== 'loading') fn();
      else document.addEventListener('DOMContentLoaded', fn);
    },
    /* 索引懒加载：带缓存；失败 cb({}) 降级，不 alert 不阻塞 */
    loadIdx: function (cb) {
      if (window.IDX) { cb(window.IDX); return; }
      var s = document.createElement('script');
      s.src = ROOT + 'search-index.js';
      s.onload = function () { cb(window.IDX || {}); };
      s.onerror = function () { cb({}); };
      document.head.appendChild(s);
    },
    on: function (event, fn) { (listeners[event] = listeners[event] || []).push(fn); },
    emit: function (event, data) { (listeners[event] || []).forEach(function (fn) { fn(data); }); },
    curTheme: function () { return document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light'; }
  };

  JN.ctx = ctx;
  JN.registry.core = { init: function (c) { JN.ctx = c; } };
})(window.JN = window.JN || {});
/* ==== module: theme ==== */
/* JN.theme — 明暗切换：图标化（太阳/月亮）+ 包装 toggleTheme 触发重绘事件 */
(function (JN) {
  'use strict';
  var ICON_MENU = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h16"/></svg>';
  var ICON_MOON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>';
  var ICON_SUN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"/></svg>';

  function setThemeIcon(ctx) {
    var dark = ctx.curTheme() === 'dark';
    document.querySelectorAll('.theme-btn').forEach(function (b) { b.innerHTML = dark ? ICON_SUN : ICON_MOON; });
  }

  JN.registry.theme = {
    when: function (ctx) { return !!document.querySelector('.theme-btn'); },
    init: function (ctx) {
      ctx.ready(function () {
        document.querySelectorAll('.menu-btn').forEach(function (b) { b.innerHTML = ICON_MENU; });
        setThemeIcon(ctx);
        var _tt0 = window.toggleTheme;
        window.toggleTheme = function () {
          if (_tt0) _tt0.call(window);
          setTimeout(function () { setThemeIcon(ctx); ctx.emit('themechange'); }, 60);
        };
      });
    }
  };
})(window.JN = window.JN || {});
/* ==== module: painting ==== */
/* JN.painting — 画意背景双层：JPG 底图池随机 + SVG 角部画意随机（A5/X1 接线）
   SVG 池来自 assets/paintings/（每站 ≥2 画意 × 明暗，12-11 工笔/黑金定稿基调） */
(function (JN) {
  'use strict';
  /* 背景画：网上下载的中国古代画（处理后压缩版），明暗各一套 */
  var LIGHT_PAINTINGS = ['light_qianli', 'light_autumn', 'light_landscape2', 'light_bird', 'light_flowers1'];
  var DARK_PAINTINGS = ['dark_fan1', 'dark_landscape', 'dark_xiao1', 'dark_xiao3'];
  var PAINTINGS = LIGHT_PAINTINGS; /* 兼容旧引用，实际按主题取 */
  var SITE_FAV = { site: 'light_qianli', shi: 'light_bird', ci: 'light_flowers1', qu: 'light_autumn', xiaoshuo: 'light_landscape2', shishu: 'light_qianli', jingshu: 'light_qianli', guwen: 'light_autumn', zibu: 'light_flowers1', guwenzi: 'light_qianli', gelv: 'light_autumn', shangxi: 'light_flowers1', chengyu: 'light_bird' };
  var SITE_ICON = { site: 'magpie-plum', shi: 'oriole-magnolia', ci: 'kingfisher-lotus', qu: 'swallow-willow', xiaoshuo: 'butterfly-peony', shishu: 'maple-goose', jingshu: 'magpie-plum', guwen: 'swallow-willow', zibu: 'kingfisher-lotus', guwenzi: 'maple-goose', gelv: 'swallow-willow', shangxi: 'butterfly-peony', chengyu: 'butterfly-peony' };
  /* SVG 画意池：每站 2 画意（主选 + 备选），明暗同名 */
  var SVG_POOL = {
    site: ['magpie-plum', 'oriole-magnolia'], shi: ['oriole-magnolia', 'magpie-plum'],
    ci: ['kingfisher-lotus', 'butterfly-peony'], qu: ['swallow-willow', 'kingfisher-lotus'],
    xiaoshuo: ['butterfly-peony', 'swallow-willow'], shishu: ['maple-goose', 'magpie-plum'],
    jingshu: ['magpie-plum', 'maple-goose'], guwen: ['swallow-willow', 'oriole-magnolia'],
    zibu: ['kingfisher-lotus', 'magpie-plum'], guwenzi: ['maple-goose', 'swallow-willow'],
    gelv: ['swallow-willow', 'kingfisher-lotus'], shangxi: ['butterfly-peony', 'oriole-magnolia'],
    chengyu: ['butterfly-peony', 'magpie-plum']
  };

  /* 分站素材统一在主站 site/assets/，本地预览需跨目录指向（线上由域名解析） */
  var ASSET_ROOT = (function () {
    var m = location.pathname.match(/^(\/?)site(-[a-z]+)?\//);
    if (m && m[2]) return JN.ctx.ROOT.replace(/\/$/, '') + '/../site/';
    return JN.ctx.ROOT;
  })();

  /* SVG 画意：随机角部装饰（接线 applyPainting，X1 死代码已激活） */
  function applyPainting(ctx) {
    var d = document.getElementById('jn-painting'); if (!d) return;
    var pool = SVG_POOL[ctx.host] || SVG_POOL.site;
    var p = pool[Math.floor(Math.random() * pool.length)];
    var url = ASSET_ROOT + 'assets/paintings/' + p + '-' + ctx.curTheme() + '.svg';
    d.style.backgroundImage = 'url("' + url + '")';
    d.setAttribute('data-painting', p);
  }

  function setPaintingBg(ctx) {
    var bg = document.querySelector('.jn-page-bg'); if (!bg) return;
    var dark = ctx.curTheme() === 'dark';
    var pool = dark ? DARK_PAINTINGS : LIGHT_PAINTINGS;
    /* 本站最爱加权随机：池×2 + 本站最爱×2 */
    var weighted = pool.concat(pool);
    var fav = SITE_FAV[ctx.host];
    if (fav) { var favName = dark ? fav.replace('light_', 'dark_') : fav; if (dark && DARK_PAINTINGS.indexOf(favName) >= 0) weighted = weighted.concat([favName, favName]); else if (!dark && LIGHT_PAINTINGS.indexOf(fav) >= 0) weighted = weighted.concat([fav, fav]); }
    var p = weighted[Math.floor(Math.random() * weighted.length)];
    bg.style.backgroundImage = 'url("' + ASSET_ROOT + 'assets/backgrounds/processed/' + p + '.jpg")';
    bg.setAttribute('data-painting', p);
    applyPainting(ctx);
  }

  JN.registry.painting = {
    init: function (ctx) {
      ctx.ready(function () {
        var bg = document.createElement('div'); bg.className = 'jn-page-bg'; bg.setAttribute('aria-hidden', 'true');
        document.body.insertBefore(bg, document.body.firstChild);
        /* 画意 SVG 角部装饰层（T10 接线：#jn-painting 挂载点） */
        var art = document.createElement('div'); art.className = 'jn-painting-art'; art.id = 'jn-painting'; art.setAttribute('aria-hidden', 'true');
        document.body.insertBefore(art, bg.nextSibling);
        setPaintingBg(ctx);
        ctx.on('themechange', function () { setTimeout(function () { setPaintingBg(ctx); }, 80); });
      });
    }
  };
  JN.painting = { applyPainting: applyPainting, ASSET_ROOT: ASSET_ROOT, SVG_POOL: SVG_POOL };
})(window.JN = window.JN || {});
/* ==== module: nav ==== */
/* JN.nav — 顶/底栏图标注入（13 站专属 SVG + 主题色）、主站链接、当前站 active */
(function (JN) {
  'use strict';
  var NAV_C = { site: '#a8322a', shi: '#c25e6e', ci: '#4a90d9', qu: '#5aa469', xiaoshuo: '#e8a83c', shishu: '#9b7ec8', jingshu: '#4a90d9', guwen: '#c25e6e', zibu: '#5aa469', guwenzi: '#e8a83c', gelv: '#9b7ec8', shangxi: '#c25e6e', chengyu: '#4a90d9' };

  function navIcon(name, host) {
    var c = NAV_C[host] || '#a8322a';
    var P = {
      '主站': '<path d="M3 11l9-8 9 8"/><path d="M5 10v10h5v-6h4v6h5V10"/>',
      '诗': '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/><path d="M9 7h7M9 11h5"/>',
      '词': '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 9h10M7 13h10M7 17h6"/>',
      '曲': '<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>',
      '小说': '<path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20"/><path d="M9 6h6"/>',
      '史书': '<path d="M3 3h18v4H3z"/><path d="M4 7v13h16V7"/><path d="M9 11h6M9 15h4"/>',
      '经书': '<path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/>',
      '古文': '<path d="M12 19l7-7 3 3-7 7-3-3z"/><path d="M18 13l-1.5-7.5L2 2l3.5 14.5L13 18l5-5z"/><circle cx="11" cy="11" r="2"/>',
      '诸子': '<path d="M22 10v6M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/>',
      '古文字': '<path d="M4 7V4h16v3"/><path d="M9 20h6"/><path d="M12 4v16"/><path d="M7 12h10"/>',
      '格律': '<path d="M12 3v18"/><path d="M8 7v10M16 7v10"/><path d="M4 11v2M20 11v2"/>',
      '赏析': '<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>',
      '成语': '<path d="M12 3c-1.5 3-4.5 4.5-7.5 4.5C4.5 12 7 15 12 15c5 0 7.5-3 7.5-7.5-3 0-6-1.5-7.5-4.5z"/><path d="M12 15v6"/>'
    };
    return '<svg viewBox="0 0 24 24" fill="none" stroke="' + c + '" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">' + (P[name] || '') + '</svg>';
  }

  var NAV_ICONS = {
    '主站': navIcon('主站', 'site'), '诗': navIcon('诗', 'shi'), '词': navIcon('词', 'ci'),
    '曲': navIcon('曲', 'qu'), '小说': navIcon('小说', 'xiaoshuo'), '史书': navIcon('史书', 'shishu'),
    '经书': navIcon('经书', 'jingshu'), '古文': navIcon('古文', 'guwen'), '诸子': navIcon('诸子', 'zibu'),
    '古文字': navIcon('古文字', 'guwenzi'), '格律': navIcon('格律', 'gelv'), '赏析': navIcon('赏析', 'shangxi'),
    '成语': navIcon('成语', 'chengyu')
  };

  var HOST_LABEL = { shi: '诗', ci: '词', qu: '曲', xiaoshuo: '小说', shishu: '史书', jingshu: '经书', guwen: '古文', zibu: '诸子', guwenzi: '古文字', gelv: '格律', shangxi: '赏析', chengyu: '成语' };

  JN.registry.nav = {
    when: function (ctx) { return !!(document.querySelector('.bottom-nav') || document.querySelector('.topnav') || document.querySelector('.brand')); },
    init: function (ctx) {
      ctx.ready(function () {
        document.querySelectorAll('.brand').forEach(function (b) { b.setAttribute('href', 'https://jingnan.net'); });
        document.querySelectorAll('.topnav,.menu-panel').forEach(function (el) { if (!el.querySelector('a[href="https://jingnan.net"]')) el.insertAdjacentHTML('afterbegin', '<a href="https://jingnan.net">主站</a>'); });
        document.querySelectorAll('.bottom-nav').forEach(function (el) { if (!el.querySelector('a[href="https://jingnan.net"]')) el.insertAdjacentHTML('afterbegin', '<a href="https://jingnan.net"><span class="ico">' + NAV_ICONS['主站'] + '</span>主站</a>'); });
        var hk = location.hostname === 'jingnan.net' ? 'site' : location.hostname.split('.')[0];
        var me = hk === 'site' ? '主站' : (HOST_LABEL[hk] || '');
        document.querySelectorAll('.bottom-nav a').forEach(function (a) {
          var raw = a.textContent.trim();
          var ico = a.querySelector('.ico');
          var txt = raw.replace(/^[^\u4e00-\u9fa5]+/, '');
          if (ico && NAV_ICONS[txt]) ico.innerHTML = NAV_ICONS[txt];
          if (txt === me) a.classList.add('active');
        });
        document.querySelectorAll('.topnav a').forEach(function (a) { if (a.textContent.trim() === me) a.classList.add('active'); });
      });
    }
  };
})(window.JN = window.JN || {});
/* ==== module: seo ==== */
/* JN.seo — meta description / canonical / JSON-LD 动态注入 */
(function (JN) {
  'use strict';
  JN.registry.seo = {
    init: function (ctx) {
      ctx.ready(function () {
        if (!document.querySelector('meta[name="description"]')) {
          var m = document.createElement('meta'); m.name = 'description';
          var lead = document.querySelector('.lead');
          m.content = ((lead ? lead.innerText : '') || document.title || '荆南杞梓').replace(/\s+/g, ' ').trim().slice(0, 150);
          document.head.appendChild(m);
        }
        if (!document.querySelector('link[rel="canonical"]')) {
          var c = document.createElement('link'); c.rel = 'canonical'; c.href = location.origin + location.pathname;
          document.head.appendChild(c);
        }
        if (!document.querySelector('script[type="application/ld+json"]')) {
          var l = document.createElement('script'); l.type = 'application/ld+json';
          l.textContent = JSON.stringify({ '@context': 'https://schema.org', '@type': 'WebPage', 'name': document.title, 'url': location.origin + location.pathname });
          document.head.appendChild(l);
        }
      });
    }
  };
})(window.JN = window.JN || {});
/* ==== module: trad ==== */
/* JN.trad — 繁简切换（s2t-data.json 词组优先 + 单字映射；状态持久化） */
(function (JN) {
  'use strict';
  var tradOn = false, s2tMap = null, s2tPhr = [];
  var UI_SEL = '.topbar a,.brand,.menu-panel a,.bottom-nav a,.hero h1,.hero .sub,.hero .verse,.section h2,.section .lead,.theme-card h3,.theme-card .tag,.footer,.jn-cmd input';

  function loadS2T(ctx) {
    if (s2tMap) return Promise.resolve();
    return fetch(ctx.ROOT + 's2t-data.json').then(function (r) { return r.json(); })
      .then(function (d) { s2tMap = new Map(d.pairs || []); s2tPhr = d.phrases || []; })
      .catch(function () { s2tMap = new Map(); });
  }
  function cv(s) {
    if (!s2tMap) return s;
    var out = '', i = 0;
    while (i < s.length) {
      var hit = null;
      for (var j = 0; j < s2tPhr.length; j++) { var p = s2tPhr[j]; if (p && p[0] && s.slice(i, i + p[0].length) === p[0]) { hit = p; break; } }
      if (hit) { out += hit[1]; i += hit[0].length; }
      else { out += s2tMap.get(s.charAt(i)) || s.charAt(i); i++; }
    }
    return out;
  }
  function topBtn(title) { return document.querySelector('.jn-top-btn[title="' + title + '"]'); }
  function applyTrad() {
    document.querySelectorAll(UI_SEL).forEach(function (el) {
      if (el.dataset.uiOrig === undefined) el.dataset.uiOrig = el.tagName === 'INPUT' ? (el.getAttribute('placeholder') || '') : el.textContent;
      if (el.tagName === 'INPUT') el.setAttribute('placeholder', cv(el.dataset.uiOrig));
      else el.textContent = cv(el.dataset.uiOrig);
    });
    var b = topBtn('繁简切换'); if (b) b.textContent = '简';
  }
  function undoTrad() {
    document.querySelectorAll(UI_SEL).forEach(function (el) {
      if (el.dataset.uiOrig !== undefined) {
        if (el.tagName === 'INPUT') el.setAttribute('placeholder', el.dataset.uiOrig);
        else el.textContent = el.dataset.uiOrig;
      }
    });
    var b = topBtn('繁简切换'); if (b) b.textContent = '繁';
  }
  function setTrad(on, ctx) {
    if (on) { loadS2T(ctx).then(function () { tradOn = true; applyTrad(); }); }
    else { tradOn = false; undoTrad(); }
    try { localStorage.setItem('jnnz-trad', on ? '1' : '0'); } catch (e) { }
  }

  JN.trad = { cv: cv, setTrad: function (on, ctx) { setTrad(on, ctx); } };
  JN.registry.trad = {
    when: function (ctx) { return !!document.querySelector('.topact'); },
    init: function (ctx) {
      ctx.ready(function () {
        var topact = document.querySelector('.topact');
        if (topact) {
          var bTrad = document.createElement('button');
          bTrad.className = 'iconbtn jn-top-btn'; bTrad.textContent = '繁'; bTrad.title = '繁简切换';
          topact.appendChild(bTrad);
          bTrad.addEventListener('click', function () { setTrad(!tradOn, ctx); });
        }
        try { if (localStorage.getItem('jnnz-trad') === '1') setTrad(true, ctx); } catch (e) { }
      });
    }
  };
})(window.JN = window.JN || {});
/* ==== module: font ==== */
/* JN.font — 字号调节（三档循环，--jn-font-scale 缩放，状态持久化） */
(function (JN) {
  'use strict';
  var fontStep = 1;
  try { fontStep = parseInt(localStorage.getItem('jnnz-font') || '1', 10) || 1; } catch (e) { }

  function applyFont() { document.documentElement.style.setProperty('--jn-font-scale', String(1 + (fontStep - 1) * 0.12)); }
  function topBtn(title) { return document.querySelector('.jn-top-btn[title="' + title + '"]'); }
  function cycleFont() {
    fontStep = fontStep % 3 + 1;
    applyFont();
    try { localStorage.setItem('jnnz-font', String(fontStep)); } catch (e) { }
    var b = topBtn('字号调节'); if (b) b.textContent = '字' + (fontStep > 1 ? '·' + fontStep : '');
  }

  JN.registry.font = {
    when: function (ctx) { return !!document.querySelector('.topact'); },
    init: function (ctx) {
      ctx.ready(function () {
        applyFont();
        var topact = document.querySelector('.topact');
        if (topact) {
          var bFont = document.createElement('button');
          bFont.className = 'iconbtn jn-top-btn'; bFont.textContent = '字'; bFont.title = '字号调节';
          topact.appendChild(bFont);
          bFont.addEventListener('click', cycleFont);
        }
      });
    }
  };
})(window.JN = window.JN || {});
/* ==== module: mode ==== */
/* JN.mode — 沉浸阅读模式（隐藏一切导航；Escape 退出） */
(function (JN) {
  'use strict';
  var modeOn = false;
  function topBtn(title) { return document.querySelector('.jn-top-btn[title="' + title + '"]'); }

  function setMode(on) {
    modeOn = on;
    document.body.classList.toggle('jn-reading', on);
    var b = topBtn('沉浸阅读'); if (b) b.textContent = on ? '退' : '读';
    if (on) window.scrollTo(0, 0);
  }

  JN.registry.mode = {
    when: function (ctx) { return ctx.isContent() && !!document.querySelector('.topact'); },
    init: function (ctx) {
      ctx.ready(function () {
        var topact = document.querySelector('.topact');
        if (topact) {
          var bMode = document.createElement('button');
          bMode.className = 'iconbtn jn-top-btn'; bMode.textContent = '读'; bMode.title = '沉浸阅读';
          topact.appendChild(bMode);
          bMode.addEventListener('click', function () { setMode(!modeOn); });
        }
        document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && modeOn) setMode(false); });
      });
    }
  };
})(window.JN = window.JN || {});
/* ==== module: tts ==== */
/* JN.tts — 朗读：整页（全站）/ 逐条（内容页 .item 卡片"声"按钮） */
(function (JN) {
  'use strict';
  var readingItem = null;

  function readItem(it) {
    if (!window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    if (readingItem === it) { window.speechSynthesis.cancel(); readingItem = null; it.classList.remove('jn-reading-item'); return; }
    var t = it.textContent || '';
    var u = new SpeechSynthesisUtterance(t.slice(0, 600)); u.lang = 'zh-CN';
    readingItem = it; it.classList.add('jn-reading-item');
    u.onend = function () { readingItem = null; it.classList.remove('jn-reading-item'); };
    window.speechSynthesis.speak(u);
  }

  /* 内容页逐条朗读按钮：随 toc/pager 卡片化一起挂载（原 enhanceContent 逻辑） */
  function attachItemReadBtns() {
    var items = document.querySelectorAll('.item'); if (!items.length) return;
    items.forEach(function (it) {
      it.classList.add('jn-item');
      var h = it.querySelector('h2'); if (!h) return;
      it.dataset.jnTitle = h.textContent.trim();
      var rb = document.createElement('button'); rb.className = 'jn-read-btn'; rb.textContent = '声'; rb.title = '朗读这一条';
      rb.addEventListener('click', function (e) { e.stopPropagation(); readItem(it); });
      it.appendChild(rb);
    });
  }

  JN.registry.tts = {
    when: function (ctx) { return true; },
    init: function (ctx) {
      ctx.ready(function () {
        if (ctx.isContent()) attachItemReadBtns();
      });
    }
  };
  JN.tts = { readItem: readItem, readPage: function (ctx) {
    if (!window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    var main = document.querySelector('main') || document.body;
    var u = new SpeechSynthesisUtterance((main.innerText || '').slice(0, 1200)); u.lang = 'zh-CN';
    window.speechSynthesis.speak(u);
  } };
})(window.JN = window.JN || {});
/* ==== module: toc ==== */
/* JN.toc — 内容页页内目录（桌面悬浮 / 移动端按钮唤起，滚动联动高亮） */
(function (JN) {
  'use strict';
  JN.registry.toc = {
    when: function (ctx) { return ctx.isContent(); },
    init: function (ctx) {
      ctx.ready(function () {
        var items = document.querySelectorAll('.item'); if (!items.length) return;
        var main = document.querySelector('main') || document.body;
        var toc = document.createElement('nav'); toc.className = 'jn-toc';
        toc.innerHTML = '<div class="jn-toc-hd">目录<span class="jn-toc-x">收起</span></div><div class="jn-toc-list"></div>';
        var list = toc.querySelector('.jn-toc-list');
        var tocBtn = document.createElement('button'); tocBtn.className = 'jn-toc-btn'; tocBtn.textContent = '目录'; tocBtn.title = '页内目录';
        tocBtn.addEventListener('click', function () { toc.classList.toggle('open'); });
        document.body.appendChild(tocBtn);
        items.forEach(function (it, i) {
          var h = it.querySelector('h2'); if (!h) return;
          var a = document.createElement('a'); a.href = '#jn-i' + i; a.textContent = h.textContent.trim().slice(0, 18); a.title = h.textContent.trim();
          list.appendChild(a);
        });
        document.body.appendChild(toc);
        toc.querySelector('.jn-toc-x').addEventListener('click', function () { toc.classList.toggle('open'); });
        var cur = 0;
        function go(i) {
          if (i < 0 || i >= items.length) return;
          cur = i;
          items[i].scrollIntoView({ behavior: 'smooth', block: 'center' });
          items.forEach(function (it, j) { it.classList.toggle('jn-cur', j === i); });
        }
        var obs = new IntersectionObserver(function (es) {
          es.forEach(function (en) {
            if (en.isIntersecting) {
              var i = Array.prototype.indexOf.call(items, en.target);
              if (i >= 0) { cur = i; list.querySelectorAll('a').forEach(function (a, j) { a.classList.toggle('on', j === i); }); }
            }
          });
        }, { rootMargin: '-30% 0px -60% 0px' });
        items.forEach(function (it) { obs.observe(it); });
        list.querySelectorAll('a').forEach(function (a, i) { a.addEventListener('click', function (e) { e.preventDefault(); go(i); }); });
        ctx.jnGo = go; /* 供 pager 模块复用 */
      });
    }
  };
})(window.JN = window.JN || {});
/* ==== module: pager ==== */
/* JN.pager — 内容页上下篇导航（与 toc 共享条目序列） */
(function (JN) {
  'use strict';
  JN.registry.pager = {
    when: function (ctx) { return ctx.isContent(); },
    init: function (ctx) {
      ctx.ready(function () {
        var items = document.querySelectorAll('.item'); if (!items.length) return;
        var main = document.querySelector('main') || document.body;
        var nav = document.createElement('div'); nav.className = 'jn-pager';
        var prev = document.createElement('a'); prev.href = '#'; prev.textContent = '↑ 上一条';
        var next = document.createElement('a'); next.href = '#'; next.textContent = '下一条 ↓';
        nav.appendChild(prev); nav.appendChild(next); main.appendChild(nav);
        var cur = 0;
        function go(i) {
          if (i < 0 || i >= items.length) return;
          cur = i;
          items[i].scrollIntoView({ behavior: 'smooth', block: 'center' });
          items.forEach(function (it, j) { it.classList.toggle('jn-cur', j === i); });
        }
        prev.addEventListener('click', function (e) { e.preventDefault(); go(cur - 1); });
        next.addEventListener('click', function (e) { e.preventDefault(); go(cur + 1); });
      });
    }
  };
})(window.JN = window.JN || {});
/* ==== module: dims ==== */
/* JN.dims — 维度解析（parseDims 原样搬运，禁止重写）+ 维度面板渲染 + 切换器装配 */
(function (JN) {
  'use strict';
  var DYNASTY_ORDER = ['先秦', '周', '春秋', '战国', '秦', '汉', '西汉', '东汉', '三国', '晋', '西晋', '东晋', '十六国', '北凉', '北燕', '北魏', '北周', '北齐', '南朝', '宋', '齐', '梁', '陈', '隋', '唐', '初唐', '盛唐', '中唐', '晚唐', '武周', '后梁', '后唐', '后晋', '后汉', '后周', '五代', '五代十国', '北宋', '南宋', '辽', '金', '元', '元曲', '明', '清', '近代', '现代', '当代'];

  function normDynasty(d) {
    d = d.replace(/國/g, '国').replace(/漢/g, '汉').replace(/晉/g, '晋').replace(/齊/g, '齐').replace(/陳/g, '陈').replace(/樑/g, '梁').replace(/週/g, '周').replace(/隋/g, '隋');
    if (/五代|十国/.test(d)) return '五代十国';
    if (/初唐|盛唐|中唐|晚唐|武周/.test(d)) return '唐';
    if (/北宋/.test(d)) return '北宋';
    if (/南宋/.test(d)) return '南宋';
    if (/东汉/.test(d)) return '东汉';
    if (/西汉/.test(d)) return '西汉';
    if (/西晋/.test(d)) return '西晋';
    if (/东晋/.test(d)) return '东晋';
    if (/先秦|春秋|战国/.test(d)) return '先秦';
    return d;
  }

  function parseDims(host, idx) {
    var keys = Object.keys(idx);
    var topics = keys.filter(function (k) { return idx[k].indexOf('topics/') === 0; });
    var authors = keys.filter(function (k) { return idx[k].indexOf('authors/') === 0; });
    var dims = [];
    /* 文体维度：主站有 12 站 */
    if (host === 'site') dims.push({ key: 'wen', label: '文体', icon: '📚' });
    /* 题材维度：诗站非小作者键 */
    if (host === 'shi') { var st = topics.filter(function (k) { return k.indexOf('小作者-') !== 0 && k.indexOf('·') < 0; }); if (st.length > 3) dims.push({ key: 'uti', label: '题材', icon: '🌸', data: st }) }
    /* 诗站复合键"体裁·时代·作者"：派生时代/作者/体裁三维（增量，原 parseDims 主体保留） */
    if (host === 'shi') {
      var shiSeg = topics.filter(function (k) { return k.indexOf('·') >= 0; }).map(function (k) { return k.replace(/\.html$/, ''); });
      if (shiSeg.length > 3) {
        var era = {}, au = {}, gt = {};
        shiSeg.forEach(function (k) {
          var seg = k.split('·');
          if (seg[0]) gt[seg[0]] = (gt[seg[0]] || 0) + 1;
          if (seg[1]) { var nd = normDynasty(seg[1]); era[nd] = (era[nd] || 0) + 1; }
          if (seg[2] && seg[2] !== '其他作者') au[seg[2]] = (au[seg[2]] || 0) + 1;
        });
        var eraL = Object.keys(era);
        if (eraL.length > 3) {
          eraL.sort(function (a, b) { var ia = DYNASTY_ORDER.indexOf(a), ib = DYNASTY_ORDER.indexOf(b); return (ia < 0 ? 999 : ia) - (ib < 0 ? 999 : ib); });
          dims.push({ key: 'shi2', label: '时代', icon: '🕰️', data: eraL.map(function (d) { return { name: d, cnt: era[d] }; }) });
        }
        var auL = Object.keys(au).sort(function (a, b) { return au[b] - au[a]; });
        if (auL.length > 3) dims.push({ key: 'zuo2', label: '作者', icon: '👤', data: auL });
        var gtL = Object.keys(gt).sort(function (a, b) { return gt[b] - gt[a]; });
        if (gtL.length > 2) dims.push({ key: 'ti2', label: '体裁', icon: '📜', data: gtL });
      }
    }
    /* 时代维度：赏析站作者·朝代 */
    if (host === 'shangxi') {
      var ds = {};
      topics.forEach(function (k) {
        var d = null;
        if (k.indexOf('作者·') === 0) { var seg2 = k.replace(/\.html$/, '').split('·'); d = seg2[1]; }
        if (d) { var nd = normDynasty(d); ds[nd] = (ds[nd] || 0) + 1; }
      });
      var dlist = Object.keys(ds);
      if (dlist.length > 3) {
        dlist.sort(function (a, b) { var ia = DYNASTY_ORDER.indexOf(a), ib = DYNASTY_ORDER.indexOf(b); return (ia < 0 ? 999 : ia) - (ib < 0 ? 999 : ib); });
        dims.push({ key: 'shi', label: '时代', icon: '🕰️', data: dlist.map(function (d) { return { name: d, cnt: ds[d] }; }) });
      }
    }
    /* 作者维度：诗站作者页 */
    if (authors.length > 3) dims.push({ key: 'zuo', label: '作者', icon: '👤', data: authors });
    /* 小说/曲站：topics 多为作者名，做作者维度 */
    if ((host === 'xiaoshuo' || host === 'qu') && topics.length > 3) {
      var auNames = topics.map(function (k) { return k.replace(/\.html$/, ''); });
      dims.push({ key: 'zuoT', label: '作者', icon: '👤', data: auNames });
    }
    /* 名句维度：赏析站名句键 */
    if (host === 'shangxi') { var mj = topics.filter(function (k) { return k.indexOf('名句') === 0; }); if (mj.length > 3) dims.push({ key: 'mj', label: '名句', icon: '💬', data: mj }) }
    /* 名句维度（Q7）：诗/词站若索引含名句键则启用（数据驱动，空则不显示） */
    if (host === 'shi' || host === 'ci') { var mj2 = topics.filter(function (k) { return k.indexOf('名句') === 0; }); if (mj2.length > 3) dims.push({ key: 'mj', label: '名句', icon: '💬', data: mj2 }) }
    /* 体裁维度：词站词牌 / 诗站小作者体裁段 */
    if (host === 'ci') dims.push({ key: 'cip', label: '词牌', icon: '🎋', data: topics });
    if (host === 'shi') { var tt = {}; topics.forEach(function (k) { if (k.indexOf('小作者-') === 0) { var seg = k.replace(/\.html$/, '').split('-'); if (seg[1]) tt[seg[1]] = 1; } }); var tl = Object.keys(tt); if (tl.length > 3) dims.push({ key: 'ti', label: '体裁', icon: '📜', data: tl }) }
    /* 经典维度：经书站（十三经单字） */
    if (host === 'jingshu') {
      var jing = {}; topics.forEach(function (k) { var c = k.replace(/\.html$/, ''); jing[c] = 1; });
      var jl = Object.keys(jing);
      if (jl.length > 3) dims.push({ key: 'jing', label: '经典', icon: '📖', data: jl.sort() });
    }
    /* 诸子维度：诸子站（作者/学派单字） */
    if (host === 'zibu') {
      var zi = {}; topics.forEach(function (k) { var c = k.replace(/\.html$/, ''); zi[c] = 1; });
      var zl = Object.keys(zi);
      if (zl.length > 3) dims.push({ key: 'zj', label: '诸子', icon: '🎓', data: zl.sort() });
    }
    /* 首字维度：成语/古文/格律/史书等（索引键为单字） */
    if (host === 'chengyu' || host === 'guwen' || host === 'guwenzi' || host === 'shishu' || host === 'gelv') {
      var c0 = {}; topics.forEach(function (k) { var c = k.replace(/\.html$/, '').charAt(0); c0[c] = (c0[c] || 0) + 1; });
      if (Object.keys(c0).length > 3) dims.push({ key: 'zi', label: host === 'gelv' ? '按字' : '首字', icon: '🔤', data: Object.keys(c0).sort() });
    }
    /* 字体维度：古文字站 */
    if (host === 'guwenzi') { var ft = {}; topics.forEach(function (k) { var m = k.match(/^(甲骨|金文|篆书|隶书)/); if (m) ft[m[1]] = 1; }); var fl = Object.keys(ft); if (fl.length > 2) dims.push({ key: 'zt', label: '字体', icon: '🔤', data: fl }) }
    /* 站点特色维度（C7/T06：小站补足 ≥3 维度入口，数据驱动显隐） */
    if (host === 'xiaoshuo') {
      var xs = {}; topics.forEach(function (k) { var n = k.replace(/\.html$/, ''); var g = /演义|章回/.test(n) ? '演义章回' : /话本/.test(n) ? '话本' : /志怪/.test(n) ? '志怪' : '其他'; xs[g] = (xs[g] || 0) + 1; });
      var xl = Object.keys(xs).filter(function (g) { return xs[g] > 1; });
      if (xl.length > 1) dims.push({ key: 'uti', label: '题材', icon: '🌸', data: xl });
    }
    if (host === 'shishu') {
      var ss = {}; topics.forEach(function (k) { var n = k.replace(/\.html$/, ''); var g = /史传|纪传/.test(n) ? '史传' : /笔记/.test(n) ? '笔记' : /方志|地理/.test(n) ? '方志' : /奏议|疏/.test(n) ? '奏议' : '其他'; ss[g] = (ss[g] || 0) + 1; });
      var sl = Object.keys(ss).filter(function (g) { return ss[g] > 1; });
      if (sl.length > 1) dims.push({ key: 'uti', label: '体裁', icon: '📜', data: sl });
    }
    if (host === 'jingshu') {
      var jg = {}; topics.forEach(function (k) { var n = k.replace(/\.html$/, ''); jg[n] = 1; });
      var jgl = Object.keys(jg);
      if (jgl.length > 2) dims.push({ key: 'uti', label: '经典', icon: '📖', data: jgl.sort() });
    }
    if (host === 'zibu') {
      var zg = {}; topics.forEach(function (k) { var n = k.replace(/\.html$/, ''); var g = /医|药/.test(n) ? '医药' : /算/.test(n) ? '算学' : /道/.test(n) ? '道经' : /佛/.test(n) ? '佛经' : '其他'; zg[g] = (zg[g] || 0) + 1; });
      var zgl = Object.keys(zg).filter(function (g) { return zg[g] > 1; });
      if (zgl.length > 1) dims.push({ key: 'uti', label: '学派', icon: '🎓', data: zgl });
    }
    if (host === 'guwen') {
      var gw = {}; topics.forEach(function (k) { var n = k.replace(/\.html$/, ''); var g = /散文|文/.test(n) ? '散文' : /骈/.test(n) ? '骈文' : /赋/.test(n) ? '赋' : /书信|书/.test(n) ? '书信' : '其他'; gw[g] = (gw[g] || 0) + 1; });
      var gwl = Object.keys(gw).filter(function (g) { return gw[g] > 1; });
      if (gwl.length > 1) dims.push({ key: 'uti', label: '文体', icon: '✒️', data: gwl });
    }
    if (host === 'gelv') {
      var gl = {}; topics.forEach(function (k) { var n = k.replace(/\.html$/, ''); var g = /韵/.test(n) ? '韵部' : /词牌/.test(n) ? '词牌' : /平仄|格律/.test(n) ? '平仄' : /对联/.test(n) ? '对联' : /字音|音/.test(n) ? '字音' : '其他'; gl[g] = (gl[g] || 0) + 1; });
      var gll = Object.keys(gl).filter(function (g) { return gl[g] > 1; });
      if (gll.length > 1) dims.push({ key: 'uti', label: '类目', icon: '🎵', data: gll });
    }
    if (host === 'chengyu') {
      var cy = {}; topics.forEach(function (k) { var n = k.replace(/\.html$/, ''); cy[n.charAt(0)] = (cy[n.charAt(0)] || 0) + 1; });
      var cyl = Object.keys(cy).sort();
      if (cyl.length > 2) dims.push({ key: 'zi2', label: '首字', icon: '🔤', data: cyl });
    }
    if (host === 'qu') {
      var qq = {}; topics.forEach(function (k) { var n = k.replace(/\.html$/, ''); var g = /散曲/.test(n) ? '散曲' : /杂剧/.test(n) ? '杂剧' : /戏/.test(n) ? '戏曲' : '其他'; qq[g] = (qq[g] || 0) + 1; });
      var qql = Object.keys(qq).filter(function (g) { return qq[g] > 1; });
      if (qql.length > 1) dims.push({ key: 'uti', label: '体裁', icon: '🎐', data: qql });
    }
    return dims;
  }

  function renderDimPanel(host, dim, idx) {
    var panel = document.createElement('div'); panel.className = 'jn-dim-panel';
    function chip(href, label, cnt) { var a = document.createElement('a'); a.className = 'jn-dim-chip'; a.href = href; a.innerHTML = label + (cnt ? '<span class="jn-dim-cnt">' + cnt + '</span>' : ''); return a; }
    if (dim.key === 'shi') {
      /* 时代：横向时间轴 */
      var row = document.createElement('div'); row.className = 'jn-dim-row jn-dim-time';
      dim.data.forEach(function (d) {
        var match = Object.keys(idx).filter(function (k) { return idx[k].indexOf('topics/') === 0 && (k.indexOf('小作者-') === 0 ? k.indexOf('-' + d.name + '-') >= 0 : k.indexOf('作者·' + d.name + '·') >= 0); });
        if (match.length) row.appendChild(chip(idx[match[0]], d.name, match.length));
      });
      panel.appendChild(row);
    } else if (dim.key === 'zuo') {
      /* 作者：卡片网格（取前 36） */
      var grid = document.createElement('div'); grid.className = 'jn-dim-grid';
      dim.data.slice(0, 36).forEach(function (k) {
        var name = k.replace(/^authors\//, '').replace(/\.html$/, '');
        var a = document.createElement('a'); a.className = 'jn-dim-author'; a.href = idx[k];
        a.innerHTML = '<span class="jn-dim-ava">' + name.charAt(0) + '</span><span class="jn-dim-an">' + name + '</span>';
        grid.appendChild(a);
      });
      panel.appendChild(grid);
      if (dim.data.length > 36) { var more = document.createElement('div'); more.className = 'jn-dim-more'; more.textContent = '共 ' + dim.data.length + ' 位作者，用 Ctrl/⌘+K 搜名字直达'; panel.appendChild(more); }
    } else if (dim.key === 'mj') {
      /* 名句卡片墙（C6：赏析/诗/词；Q7 只做随机名句 + 出处跳转） */
      var mrow = document.createElement('div'); mrow.className = 'jn-dim-row jn-dim-mj';
      dim.data.slice(0, 12).forEach(function (k) {
        var card = document.createElement('a'); card.className = 'jn-dim-mjcard'; card.href = idx[k];
        card.innerHTML = '<span class="jn-dim-mjt">「' + k.replace(/^名句·?/, '') + '」</span><span class="jn-dim-mjs">出处 →</span>';
        mrow.appendChild(card);
      });
      panel.appendChild(mrow);
      var mm = document.createElement('div'); mm.className = 'jn-dim-more'; mm.textContent = '共 ' + dim.data.length + ' 个名句入口，点卡片直达出处'; panel.appendChild(mm);
    } else if (dim.key === 'cip') {
      /* 词牌：按首字分组 */
      var sorted = dim.data.slice().sort();
      var byFirst = {};
      sorted.forEach(function (k) { var c = k.replace(/\.html$/, '').replace(/^_+/, '').charAt(0); (byFirst[c] = byFirst[c] || []).push(k); });
      var gbox = document.createElement('div'); gbox.className = 'jn-dim-groups';
      Object.keys(byFirst).sort().forEach(function (c) {
        var g = document.createElement('div'); g.className = 'jn-dim-group';
        var gh = document.createElement('div'); gh.className = 'jn-dim-group-hd'; gh.textContent = '「' + c + '」 ' + byFirst[c].length + ' 个';
        var gr = document.createElement('div'); gr.className = 'jn-dim-row';
        byFirst[c].slice(0, 40).forEach(function (k) { gr.appendChild(chip(idx[k], k.replace(/\.html$/, '').replace(/^_+/, ''))); });
        g.appendChild(gh); g.appendChild(gr); gbox.appendChild(g);
      });
      panel.appendChild(gbox);
      var m2 = document.createElement('div'); m2.className = 'jn-dim-more'; m2.textContent = '共 ' + sorted.length + ' 个词牌，输入词牌名搜索直达'; panel.appendChild(m2);
    } else if (dim.key === 'zi') {
      /* 首字：按首字分组（成语/古文等） */
      var byFirst2 = {};
      dim.data.forEach(function (c) { (byFirst2[c] = byFirst2[c] || []).push(c); });
      var gbox2 = document.createElement('div'); gbox2.className = 'jn-dim-groups';
      dim.data.slice(0, 80).forEach(function (c) {
        var match = Object.keys(idx).filter(function (k) { return idx[k].indexOf('topics/') === 0 && k.replace(/\.html$/, '').charAt(0) === c; });
        var g = document.createElement('div'); g.className = 'jn-dim-group';
        var gh = document.createElement('div'); gh.className = 'jn-dim-group-hd'; gh.textContent = '「' + c + '」 ' + match.length + ' 条';
        var gr = document.createElement('div'); gr.className = 'jn-dim-row';
        match.slice(0, 30).forEach(function (k) { gr.appendChild(chip(idx[k], k.replace(/\.html$/, ''))); });
        g.appendChild(gh); g.appendChild(gr); gbox2.appendChild(g);
      });
      panel.appendChild(gbox2);
      var m3 = document.createElement('div'); m3.className = 'jn-dim-more'; m3.textContent = '共 ' + dim.data.length + ' 个首字，输入内容名搜索直达'; panel.appendChild(m3);
    } else if (dim.key === 'yn' || dim.key === 'zt' || dim.key === 'ti' || dim.key === 'jing' || dim.key === 'zj') {
      /* 韵部/字体/体裁/经典/诸子：chips */
      var row4 = document.createElement('div'); row4.className = 'jn-dim-row';
      dim.data.forEach(function (d) {
        var label = typeof d === 'object' ? d.name : d;
        var match = Object.keys(idx).filter(function (k) { return idx[k].indexOf('topics/') === 0 && k.indexOf(label) >= 0; });
        if (match.length) row4.appendChild(chip(idx[match[0]], label, match.length));
      });
      panel.appendChild(row4);
    } else if (dim.key === 'zuoT') {
      /* 小说/曲站作者：chips */
      var row6 = document.createElement('div'); row6.className = 'jn-dim-row';
      dim.data.forEach(function (name) {
        var match = Object.keys(idx).filter(function (k) { return idx[k].indexOf('topics/') === 0 && k.replace(/\.html$/, '') === name; });
        if (match.length) row6.appendChild(chip(idx[match[0]], name));
      });
      panel.appendChild(row6);
    } else if (dim.key === 'uti') {
      var row5 = document.createElement('div'); row5.className = 'jn-dim-row';
      dim.data.forEach(function (k) { row5.appendChild(chip(idx[k], k.replace(/\.html$/, ''))); });
      panel.appendChild(row5);
    }
    return panel;
  }

  function enhanceDimensions(host, idx) {
    var dims = parseDims(host, idx);
    if (!dims.length) return;
    /* 单维度大站：词牌/首字/经典/诸子/作者等本身需要分组，用维度面板展示 */
    if (dims.length === 1 && host !== 'site') {
      var dim = dims[0];
      if (dim.key === 'cip' || dim.key === 'zi' || dim.key === 'jing' || dim.key === 'zj' || dim.key === 'zuoT') {
        var anchor0 = document.querySelector('.footer'); if (!anchor0) return;
        var sec0 = document.createElement('section'); sec0.className = 'section jn-dims';
        var titles = { cip: '按词牌逛', zi: '按首字逛', jing: '按经典逛', zj: '按诸子逛', zuoT: '按作者逛' };
        var leads = { cip: '共 ' + dim.data.length + ' 个词牌，按首字分组，点一下直达。', zi: '共 ' + dim.data.length + ' 个首字入口，点一下直达。', jing: '共 ' + dim.data.length + ' 部经典，点一下直达。', zj: '共 ' + dim.data.length + ' 家诸子，点一下直达。', zuoT: '共 ' + dim.data.length + ' 位作者，点一下直达。' };
        var h20 = document.createElement('h2'); h20.textContent = titles[dim.key]; sec0.appendChild(h20);
        var lead0 = document.createElement('p'); lead0.className = 'lead'; lead0.textContent = leads[dim.key]; sec0.appendChild(lead0);
        var panel0 = renderDimPanel(host, dim, idx);
        sec0.appendChild(panel0);
        anchor0.parentNode.insertBefore(sec0, anchor0);
        return;
      }
    }
    if (dims.length < 2) {
      /* 单维度站：若该维度有分组面板形态则已渲染；否则隐藏模板空区（数据驱动显隐） */
      var only = dims[0];
      var grouped = only && (only.key === 'cip' || only.key === 'zi' || only.key === 'jing' || only.key === 'zj' || only.key === 'zuoT');
      var tplSec = document.querySelector('.jn-dims');
      if (tplSec && !grouped) tplSec.style.display = 'none';
      return;
    }
    /* 多维度站：移除模板空 dims 区，由本模块重建切换器 */
    var tplSec2 = document.querySelector('.jn-dims');
    if (tplSec2) tplSec2.parentNode.removeChild(tplSec2);
    var anchor = document.querySelector('.footer'); if (!anchor) return;
    var sec = document.createElement('section'); sec.className = 'section jn-dims';
    var h2 = document.createElement('h2'); h2.textContent = '换个维度逛'; sec.appendChild(h2);
    var lead = document.createElement('p'); lead.className = 'lead'; lead.textContent = '同一个库，不同的切法。点下面的标签切换。'; sec.appendChild(lead);
    var tabs = document.createElement('div'); tabs.className = 'jn-dim-tabs';
    var panels = document.createElement('div'); panels.className = 'jn-dim-panels';
    dims.forEach(function (dim, i) {
      var tab = document.createElement('button'); tab.className = 'jn-dim-tab' + (i === 0 ? ' on' : '');
      tab.innerHTML = '<span class="jn-dim-ico">' + dim.icon + '</span>' + dim.label;
      tab.addEventListener('click', function () {
        tabs.querySelectorAll('.jn-dim-tab').forEach(function (t) { t.classList.remove('on'); });
        tab.classList.add('on');
        panels.querySelectorAll('.jn-dim-panel').forEach(function (p, j) { p.style.display = j === i ? 'block' : 'none'; });
      });
      tabs.appendChild(tab);
      var panel = renderDimPanel(host, dim, idx);
      panel.style.display = i === 0 ? 'block' : 'none';
      panels.appendChild(panel);
    });
    sec.appendChild(tabs); sec.appendChild(panels);
    anchor.parentNode.insertBefore(sec, anchor);
  }

  JN.dims = { parseDims: parseDims, normDynasty: normDynasty, renderDimPanel: renderDimPanel, enhanceDimensions: enhanceDimensions };
  JN.registry.dims = {
    when: function (ctx) { return ctx.isHome(); },
    init: function (ctx) {
      ctx.ready(function () {
        ctx.loadIdx(function (idx) { enhanceDimensions(ctx.host, idx); });
      });
    }
  };
})(window.JN = window.JN || {});
/* ==== module: home ==== */
/* JN.home — 首页增强：数据概览 + 随机一瞥/随机名句 + 分类导航（含首字索引条） */
(function (JN) {
  'use strict';

  /* 分类归类：按站把 topics 键智能分组（原样搬运） */
  function stripHtml(k) { return k.replace(/\.html$/, ''); }
  function classify(host, keys) {
    var groups = {};
    function add(g, k) { (groups[g] = groups[g] || []).push(k); }
    if (host === 'ci') {
      /* 词站：词牌名（去掉前导下划线） */
      keys.forEach(function (k) { var n = stripHtml(k).replace(/^_+/, ''); add('词牌', k); groups['_label_' + n] = n; });
    } else if (host === 'shi') {
      /* 诗站：题材专题 vs 作者分卷 */
      keys.forEach(function (k) {
        var n = stripHtml(k);
        if (n.indexOf('小作者-') === 0) add('作者分卷', k);
        else add('题材专题', k);
      });
    } else if (host === 'chengyu' || host === 'guwen' || host === 'zibu' || host === 'guwenzi' || host === 'shishu' || host === 'jingshu') {
      /* 单字首站点：按首字分组（组可能很碎，前端做索引条） */
      keys.forEach(function (k) { var c = stripHtml(k).charAt(0); add(c || '其他', k); });
    } else {
      keys.forEach(function (k) { add('内容', k); });
    }
    return groups;
  }
  function isIndexSite(host) { return ['chengyu', 'guwen', 'zibu', 'guwenzi', 'shishu', 'jingshu'].indexOf(host) >= 0; }
  function showChar(c, arr, idx, sec) {
    var panel = sec.querySelector('.jn-index-panel'); if (!panel) return;
    sec.querySelectorAll('.jn-idx').forEach(function (b) { b.classList.toggle('on', b.textContent === c); });
    var h = document.createElement('div'); h.className = 'jn-index-hd';
    h.innerHTML = '<span>「' + c + '」开头 · ' + arr.length + ' 条</span>';
    panel.innerHTML = ''; panel.appendChild(h);
    var row = document.createElement('div'); row.className = 'jn-index-row';
    arr.slice(0, 120).forEach(function (k) {
      var a = document.createElement('a'); a.href = idx[k]; a.textContent = stripHtml(k); a.title = k; row.appendChild(a);
    });
    panel.appendChild(row);
    if (arr.length > 120) { var m = document.createElement('div'); m.className = 'jn-index-more'; m.textContent = '还有 ' + (arr.length - 120) + ' 条，用 Ctrl/⌘+K 搜索「' + c + '」查看全部'; panel.appendChild(m); }
  }
  function groupLabel(g) {
    if (g === '词牌') return '按词牌浏览';
    if (g === '题材专题') return '按题材浏览';
    if (g === '作者分卷') return '按作者分卷';
    if (g === '内容') return '分类浏览';
    return g;
  }

  function enhanceHome(ctx) {
    ctx.loadIdx(function (idx) {
      var keys = Object.keys(idx); if (!keys.length) return;
      var authors = keys.filter(function (k) { return idx[k].indexOf('authors/') === 0; });
      var topics = keys.filter(function (k) { return idx[k].indexOf('topics/') === 0; });
      var hero = document.querySelector('.hero');

      /* 数据概览 */
      var ov = document.createElement('div'); ov.className = 'jn-overview';
      var parts = [];
      if (authors.length) parts.push('<span class="jn-ov-n">' + authors.length + '</span>位作者');
      if (topics.length) parts.push('<span class="jn-ov-n">' + topics.length + '</span>个专题');
      if (!parts.length) parts.push('<span class="jn-ov-n">' + keys.length + '</span>条可直达内容');
      ov.innerHTML = parts.join('<span class="jn-ov-sep"> · </span>');
      if (hero) hero.appendChild(ov);

      /* 随机一瞥（儿童友好文案：换一条） */
      var btn = document.createElement('button'); btn.className = 'jn-luck'; btn.textContent = '◇ 换一条 · 翻到哪条算哪条';
      btn.addEventListener('click', function () { location.href = idx[keys[Math.floor(Math.random() * keys.length)]]; });
      if (hero) hero.appendChild(btn);

      /* 随机名句（赏析站名句键 / 全站名句键；Q7：只做随机名句 + 出处跳转） */
      var mjKeys = keys.filter(function (k) { return k.indexOf('名句') === 0; });
      if (mjKeys.length) {
        var mb = document.createElement('button'); mb.className = 'jn-luck jn-luck-mj'; mb.textContent = '💬 换一句名句';
        mb.addEventListener('click', function () { location.href = idx[mjKeys[Math.floor(Math.random() * mjKeys.length)]]; });
        if (hero) hero.appendChild(mb);
      }

      /* 分类导航区块 */
      if (topics.length) {
        var host = ctx.host;
        if (host !== 'site') {
          var sec = document.createElement('section'); sec.className = 'section jn-cat';
          var h2 = document.createElement('h2'); h2.textContent = '怎么逛 · 选个入口'; sec.appendChild(h2);
          var lead = document.createElement('p'); lead.className = 'lead';
          lead.textContent = '共 ' + topics.length + ' 个入口，点一下直达。也可以按 Ctrl/⌘+K 直接搜。';
          sec.appendChild(lead);

          if (isIndexSite(host)) {
            /* 单字首站点：首字索引条 + 点字展开该字下条目 */
            var groups = classify(host, topics);
            var chars = Object.keys(groups).sort();
            var bar = document.createElement('div'); bar.className = 'jn-index-bar';
            chars.forEach(function (c) {
              var b = document.createElement('button'); b.className = 'jn-idx'; b.textContent = c; b.title = groups[c].length + ' 条';
              b.addEventListener('click', function () { showChar(c, groups[c], idx, sec); });
              bar.appendChild(b);
            });
            sec.appendChild(bar);
            var panel = document.createElement('div'); panel.className = 'jn-index-panel'; panel.id = 'jn-index-panel';
            sec.appendChild(panel);
          } else {
            /* 词牌/题材/作者分卷：分组折叠块 */
            var groups = classify(host, topics);
            var gk = Object.keys(groups).filter(function (g) { return g.indexOf('_label_') !== 0; });
            gk.sort(function (a, b) { return groups[b].length - groups[a].length; });
            gk.forEach(function (g, gi) {
              var arr = groups[g].slice().sort();
              var box = document.createElement('div'); box.className = 'jn-cat-group' + (gi < 4 ? ' open' : '');
              var hd = document.createElement('div'); hd.className = 'jn-cat-hd';
              hd.innerHTML = '<span class="jn-cat-name">' + groupLabel(g) + '</span><span class="jn-cat-cnt">' + arr.length + '</span><span class="jn-cat-arrow">▾</span>';
              var bd = document.createElement('div'); bd.className = 'jn-cat-bd';
              arr.forEach(function (k) {
                var label = stripHtml(k).replace(/^_+/, '').replace(/^小作者-/, '');
                var a = document.createElement('a'); a.href = idx[k]; a.textContent = label; a.title = k; bd.appendChild(a);
              });
              hd.addEventListener('click', function () { box.classList.toggle('open'); });
              box.appendChild(hd); box.appendChild(bd); sec.appendChild(box);
            });
          }
          var anchor = document.getElementById('topics') || document.querySelector('.section');
          if (anchor && anchor.parentNode) anchor.parentNode.insertBefore(sec, anchor);
          else document.body.insertBefore(sec, document.querySelector('.footer'));
        }
      }
    });
  }

  /* 今日一条（X3 修复：UTC 固定算法，保证同日同条目） */
  function todayCard() {
    var today = document.getElementById('today-card'); if (!today) return;
    fetch('daily.json').then(function (r) { return r.json(); }).then(function (d) {
      if (!d || !d.length) return;
      var now = new Date();
      var start = Date.UTC(now.getUTCFullYear(), 0, 0);
      var dayOfYear = Math.floor((Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()) - start) / 86400000);
      var it = d[dayOfYear % d.length];
      today.innerHTML = '<h3>今日一条</h3><p><a href="' + it.url + '">' + it.title + '</a></p>';
    }).catch(function () { });
  }

  JN.registry.home = {
    when: function (ctx) { return ctx.isHome(); },
    init: function (ctx) {
      ctx.ready(function () {
        enhanceHome(ctx);
        todayCard();
      });
    }
  };
})(window.JN = window.JN || {});
/* ==== module: explore ==== */
/* JN.explore — 探索页：快捷入口 chips + 随机逛逛 */
(function (JN) {
  'use strict';
  function enhanceExplore(ctx) {
    ctx.loadIdx(function (idx) {
      var keys = Object.keys(idx); if (!keys.length) return;
      var topics = keys.filter(function (k) { return idx[k].indexOf('topics/') === 0; });
      if (!topics.length) return;
      var hero = document.querySelector('.hero'); if (!hero) return;
      var chips = document.createElement('div'); chips.className = 'jn-chips';
      topics.slice(0, 16).forEach(function (k) { var a = document.createElement('a'); a.href = idx[k]; a.textContent = k; chips.appendChild(a); });
      hero.appendChild(chips);
      var btn = document.createElement('button'); btn.className = 'jn-luck'; btn.textContent = '◇ 换一逛 · 随机看看';
      btn.addEventListener('click', function () { location.href = idx[keys[Math.floor(Math.random() * keys.length)]]; });
      hero.appendChild(btn);
    });
  }
  JN.registry.explore = {
    when: function (ctx) { return ctx.isExplore(); },
    init: function (ctx) {
      ctx.ready(function () { enhanceExplore(ctx); });
    }
  };
})(window.JN = window.JN || {});
/* ==== module: story ==== */
/* JN.story — 主站事件/人物/题材串联导航（节点经索引校验真实存在） */
(function (JN) {
  'use strict';
  var SITE_LABELS = { shi: '诗', ci: '词', qu: '曲', xiaoshuo: '小说', shishu: '史书', jingshu: '经书', guwen: '古文', zibu: '诸子', guwenzi: '古文字', gelv: '格律', shangxi: '赏析', chengyu: '成语' };

  function enhanceStory(ctx) {
    ctx.loadIdx(function (idx) {
      var host = ctx.host; if (host !== 'site') return;
      var anchor = document.querySelector('.footer'); if (!anchor) return;
      function findKey(name) {
        if (idx[name]) return idx[name];
        var ks = Object.keys(idx);
        for (var i = 0; i < ks.length; i++) { if (ks[i].indexOf(name) >= 0) return idx[ks[i]]; }
        return null;
      }
      function siteOf(url) { var m = url.match(/https?:\/\/([a-z]+)\.jingnan\.net/); return m ? SITE_LABELS[m[1]] || m[1] : ''; }
      /* 三组串联数据（节点都经索引校验真实存在） */
      var groups = [
        { t: '跟着名人读全站', d: '一个人，串起诗·词·赏析·史书', icon: '👤', items: [
          { n: '李白', tag: '诗仙' }, { n: '杜甫', tag: '诗圣' }, { n: '苏轼', tag: '词宗' }, { n: '李清照', tag: '词后' },
          { n: '辛弃疾', tag: '词龙' }, { n: '白居易', tag: '诗魔' }, { n: '王维', tag: '诗佛' }, { n: '孔子', tag: '至圣' }
        ] },
        { t: '跟着名句读经典', d: '一句名言，串起经·史·子·集', icon: '💬', items: [
          { n: '名句', tag: '总集' }, { n: '名句·《史记》', tag: '史' }, { n: '名句·《周易》', tag: '经' }, { n: '名句·《孟子》', tag: '子' },
          { n: '名句·《墨子》', tag: '子' }, { n: '名句·《尚书》', tag: '经' }, { n: '名句·《庄子》', tag: '子' }
        ] },
        { t: '跟着题材读全站', d: '一个主题，串起各站内容', icon: '🗺️', items: [
          { n: '冬雪', tag: '诗' }, { n: '月夜', tag: '诗' }, { n: '咏物', tag: '诗' }, { n: '思乡', tag: '诗' },
          { n: '山水', tag: '诗' }, { n: '怀古', tag: '诗' }, { n: '送别', tag: '诗' }
        ] }
      ];
      var wrap = document.createElement('section'); wrap.className = 'section jn-story';
      var h2 = document.createElement('h2'); h2.textContent = '换个方式逛 · 跟着读'; wrap.appendChild(h2);
      var lead = document.createElement('p'); lead.className = 'lead'; lead.textContent = '从一个名人、一句名句、一个题材出发，把全站的内容串起来读。'; wrap.appendChild(lead);
      groups.forEach(function (g) {
        var box = document.createElement('div'); box.className = 'jn-story-group';
        var hd = document.createElement('div'); hd.className = 'jn-story-hd';
        hd.innerHTML = '<span class="jn-story-ico">' + g.icon + '</span><span class="jn-story-t">' + g.t + '</span><span class="jn-story-d">' + g.d + '</span>';
        box.appendChild(hd);
        var row = document.createElement('div'); row.className = 'jn-story-row';
        var ok = 0;
        g.items.forEach(function (it) {
          var url = findKey(it.n); if (!url) return; ok++;
          var a = document.createElement('a'); a.className = 'jn-story-node'; a.href = url;
          var s = siteOf(url);
          a.innerHTML = '<span class="jn-sn-n">' + it.n + '</span><span class="jn-sn-t">' + (s ? it.tag + ' · ' + s : it.tag) + '</span>';
          row.appendChild(a);
        });
        if (ok) { box.appendChild(row); wrap.appendChild(box); }
      });
      anchor.parentNode.insertBefore(wrap, anchor);
    });
  }

  JN.registry.story = {
    when: function (ctx) { return ctx.isHome(); },
    init: function (ctx) {
      ctx.ready(function () { enhanceStory(ctx); });
    }
  };
})(window.JN = window.JN || {});
/* ==== module: related ==== */
/* JN.related — 内容页底部：相关专题 + 你可能想看 + 跨站入口 */
(function (JN) {
  'use strict';
  var SITE_NAMES = ['shi', 'ci', 'qu', 'xiaoshuo', 'shishu', 'jingshu', 'guwen', 'zibu', 'guwenzi', 'gelv', 'shangxi', 'chengyu'];
  var SITE_LABELS = { shi: '诗', ci: '词', qu: '曲', xiaoshuo: '小说', shishu: '史书', jingshu: '经书', guwen: '古文', zibu: '诸子', guwenzi: '古文字', gelv: '格律', shangxi: '赏析', chengyu: '成语' };
  var SITE_HOSTS = { shi: 'shi.jingnan.net', ci: 'ci.jingnan.net', qu: 'qu.jingnan.net', xiaoshuo: 'xiaoshuo.jingnan.net', shishu: 'shishu.jingnan.net', jingshu: 'jingshu.jingnan.net', guwen: 'guwen.jingnan.net', zibu: 'zibu.jingnan.net', guwenzi: 'guwenzi.jingnan.net', gelv: 'gelv.jingnan.net', shangxi: 'shangxi.jingnan.net', chengyu: 'chengyu.jingnan.net' };

  function enhanceRelated(ctx) {
    /* P1-1 修复：内容页索引仅在用户触发（⌘K/滚动到底/点击）时加载，首屏零索引请求（B2/Q5/§3.5） */
    var loaded = false;
    function ensureIdx(cb) {
      if (loaded) return;
      loaded = true;
      ctx.loadIdx(cb);
    }
    function renderRelated(idx) {
      var keys = Object.keys(idx); if (!keys.length) return;
      var topics = keys.filter(function (k) { return idx[k].indexOf('topics/') === 0; });
      if (!topics.length) return;
      var main = document.querySelector('main') || document.body;

      /* 名句摘录卡（C4/T07：内容页顶部随机一句相关名句，有出处） */
      var mjKeys = keys.filter(function (k) { return k.indexOf('名句') === 0; });
      if (mjKeys.length) {
        var mjTop = document.createElement('div'); mjTop.className = 'jn-mjcard';
        var mk = mjKeys[Math.floor(Math.random() * mjKeys.length)];
        mjTop.innerHTML = '<span class="jn-mjcard-t">「' + mk.replace(/^名句·?/, '') + '」</span><a class="jn-mjcard-s" href="' + idx[mk] + '">查看出处 →</a>';
        main.insertBefore(mjTop, main.firstChild);
      }

      var sec = document.createElement('div'); sec.className = 'jn-related';
      var h = document.createElement('h3'); h.textContent = '相关专题 · 换个角度看'; sec.appendChild(h);
      var row = document.createElement('div'); row.className = 'jn-related-row';
      var picks = []; var pool = topics.slice();
      for (var i = 0; i < Math.min(8, pool.length); i++) { var r = Math.floor(Math.random() * pool.length); picks.push(pool[r]); pool.splice(r, 1); }
      picks.forEach(function (k) { var a = document.createElement('a'); a.href = idx[k]; a.textContent = k; row.appendChild(a); });
      sec.appendChild(row);

      /* 你可能想看：基于当前页内容类型推荐同类 */
      var curPath = location.pathname;
      var similar = [];
      var isAuthor = /\/authors\//.test(curPath);
      var isTopic = /\/topics\//.test(curPath);
      if (isAuthor) {
        /* 作者页：推荐其他作者 + 该作者相关题材 */
        var auKeys = keys.filter(function (k) { return idx[k].indexOf('authors/') === 0; });
        var poolA = auKeys.slice();
        for (var ai = 0; ai < Math.min(6, poolA.length); ai++) { var ar = Math.floor(Math.random() * poolA.length); similar.push(poolA[ar]); poolA.splice(ar, 1); }
      } else if (isTopic) {
        /* 专题页：推荐同前缀专题（如"小作者-乐府-"同体裁）+ 名句 */
        var curTopic = curPath.split('/').pop().replace(/\.html$/, '');
        var prefix = curTopic.split('-').slice(0, 2).join('-');
        var samePre = topics.filter(function (k) { return k.indexOf(prefix) === 0 && k !== curTopic; });
        var poolT = samePre.length ? samePre : topics;
        for (var ti = 0; ti < Math.min(6, poolT.length); ti++) { var tr = Math.floor(Math.random() * poolT.length); similar.push(poolT[tr]); poolT.splice(tr, 1); }
      }
      if (similar.length) {
        var you = document.createElement('div'); you.className = 'jn-youlike';
        var yh = document.createElement('h3'); yh.textContent = isAuthor ? '你可能也想认识' : '你可能还想看'; you.appendChild(yh);
        var yr = document.createElement('div'); yr.className = 'jn-related-row';
        similar.forEach(function (k) {
          var label = isAuthor ? k.replace(/^authors\//, '').replace(/\.html$/, '') : k.replace(/\.html$/, '').replace(/^小作者-/, '');
          var a = document.createElement('a'); a.href = idx[k]; a.textContent = label; yr.appendChild(a);
        });
        you.appendChild(yr);
        sec.appendChild(you);
      }

      var me = ctx.host;
      var cross = document.createElement('div'); cross.className = 'jn-cross';
      var ch = document.createElement('span'); ch.textContent = '也去逛逛：'; cross.appendChild(ch);
      SITE_NAMES.forEach(function (s) { if (s === me) return; var a = document.createElement('a'); a.href = 'https://' + SITE_HOSTS[s]; a.textContent = SITE_LABELS[s]; cross.appendChild(a); });
      sec.appendChild(cross);
      main.appendChild(sec);
    }

    ctx.ready(function () {
      /* 触发器 1：滚动到底部附近（IntersectionObserver 观察页脚） */
      var footer = document.querySelector('.footer');
      if (footer && 'IntersectionObserver' in window) {
        var obs = new IntersectionObserver(function (entries) {
          entries.forEach(function (en) {
            if (en.isIntersecting && !loaded) {
              obs.disconnect();
              ensureIdx(renderRelated);
            }
          });
        }, { rootMargin: '200px' });
        obs.observe(footer);
      }
      /* 触发器 2：用户交互（点击/键盘）兜底 */
      var onUser = function () {
        if (!loaded) {
          document.removeEventListener('click', onUser);
          document.removeEventListener('keydown', onUser);
          ensureIdx(renderRelated);
        }
      };
      document.addEventListener('click', onUser);
      document.addEventListener('keydown', onUser);
    });
  }

  JN.registry.related = {
    when: function (ctx) { return ctx.isContent(); },
    init: function (ctx) {
      ctx.ready(function () { enhanceRelated(ctx); });
    }
  };
})(window.JN = window.JN || {});
/* ==== module: cmd ==== */
/* JN.cmd — ⌘K 命令面板 + 首页搜索联想（索引懒加载，失败降级隐藏） */
(function (JN) {
  'use strict';

  function attachSuggest(ctx, input) {
    var box = document.createElement('div'); box.className = 'jn-sug';
    if (input.parentNode) { input.parentNode.style.position = 'relative'; input.parentNode.appendChild(box); }
    var idx = null;
    function ensure(cb) { if (idx) { cb(idx); return; } ctx.loadIdx(function (d) { idx = d; cb(d); }); }
    function render(q) {
      ensure(function (d) {
        var keys = Object.keys(d);
        var hits = q ? keys.filter(function (k) { return k.indexOf(q) >= 0; }).slice(0, 8) : [];
        if (!hits.length) { box.classList.remove('open'); box.innerHTML = ''; return; }
        box.innerHTML = hits.map(function (k) { return '<a href="' + d[k] + '">' + k + '</a>'; }).join('');
        box.classList.add('open');
      });
    }
    input.addEventListener('input', function () { render(input.value.trim()); });
    input.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') { var first = box.querySelector('a'); if (first) { e.preventDefault(); location.href = first.getAttribute('href'); } }
      if (e.key === 'Escape') box.classList.remove('open');
    });
    document.addEventListener('click', function (e) { if (!box.contains(e.target) && e.target !== input) box.classList.remove('open'); });
  }

  JN.registry.cmd = {
    when: function (ctx) { return true; },
    init: function (ctx) {
      ctx.ready(function () {
        if (ctx.isHome()) { var q = document.getElementById('q'); if (q) attachSuggest(ctx, q); }
        var panel = document.createElement('div'); panel.className = 'jn-cmd';
        panel.innerHTML = '<div class="jn-cmd-box"><input id="jn-cmd-q" placeholder="搜索本站或全站，回车跳转…"><div id="jn-cmd-list"></div></div>';
        document.body.appendChild(panel);
        var idx = window.IDX || null;
        function loadIdx2(cb) { if (idx) { cb(idx); return; } ctx.loadIdx(function (d) { idx = d; cb(d); }); }
        function openCmd() { panel.classList.add('open'); var q = document.getElementById('jn-cmd-q'); q.value = ''; q.focus(); render(''); }
        function render(q) {
          loadIdx2(function (d) {
            var keys = Object.keys(d);
            var hits = q ? keys.filter(function (k) { return k.indexOf(q) >= 0; }).slice(0, 20) : keys.slice(0, 20);
            document.getElementById('jn-cmd-list').innerHTML = hits.map(function (k) { return '<a href="' + d[k] + '">' + k + '</a>'; }).join('');
          });
        }
        document.getElementById('jn-cmd-q').addEventListener('input', function (e) { render(e.target.value.trim()); });
        document.getElementById('jn-cmd-q').addEventListener('keydown', function (e) {
          if (e.key === 'Enter') { var a = document.querySelector('#jn-cmd-list a'); if (a) location.href = a.getAttribute('href'); }
          if (e.key === 'Escape') panel.classList.remove('open');
        });
        panel.addEventListener('click', function (e) { if (e.target === panel) panel.classList.remove('open'); });
        document.addEventListener('keydown', function (e) { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); openCmd(); } });
      });
    }
  };
})(window.JN = window.JN || {});
/* ==== module: cards ==== */
/* JN.cards — 主题卡片童趣图标（.theme-card 注入表情图标，全站） */
(function (JN) {
  'use strict';
  var SITE_EMOJI = { site: '🏮', shi: '📜', ci: '🎋', qu: '🎐', xiaoshuo: '📚', shishu: '🏛️', jingshu: '📖', guwen: '✒️', zibu: '🎓', guwenzi: '🔤', gelv: '🎵', shangxi: '🌸', chengyu: '🦋' };
  var SITE_LABELS = { shi: '诗', ci: '词', qu: '曲', xiaoshuo: '小说', shishu: '史书', jingshu: '经书', guwen: '古文', zibu: '诸子', guwenzi: '古文字', gelv: '格律', shangxi: '赏析', chengyu: '成语' };

  function siteHostOf(c) {
    var txt = c.textContent.trim();
    var a = c.closest ? c.closest('a') : null;
    if (a && a.href) { var m = a.href.match(/https?:\/\/([a-z]+)\.jingnan\.net/); if (m) return m[1]; if (/https?:\/\/jingnan\.net/.test(a.href)) return 'site'; }
    var ks = Object.keys(SITE_LABELS); for (var ki = 0; ki < ks.length; ki++) { if (SITE_LABELS[ks[ki]] === txt) return ks[ki]; }
    return null;
  }

  JN.registry.cards = {
    when: function (ctx) { return !!document.querySelector('.theme-card'); },
    init: function (ctx) {
      ctx.ready(function () {
        document.querySelectorAll('.theme-card').forEach(function (c) {
          var host = siteHostOf(c); if (!host) return;
          var em = SITE_EMOJI[host]; if (!em) return;
          /* 有 .glyph 的替换内容；没有的插入一个图标 */
          var g = c.querySelector('.glyph');
          if (g) { g.textContent = em; }
          else {
            var ic = document.createElement('div'); ic.className = 'glyph'; ic.textContent = em;
            c.insertBefore(ic, c.firstChild);
          }
        });
      });
    }
  };
})(window.JN = window.JN || {});
/* ==== main: 组装 ==== */
/* JN.main — 入口：注册表 + 错误边界 + 按页面类型组装（构建期追加到 concat 产物末尾） */
(function (JN) {
  'use strict';

  /* 错误边界：单模块抛错不影响其余（console 标记，不 alert 不阻塞） */
  JN.safe = function (name, fn) {
    try { fn(); } catch (e) {
      if (window.console && console.error) console.error('[JN:' + name + '] init failed', e);
    }
  };

  /* 模块组装顺序（架构文档 §3.3）：
     全站: core/theme/painting/nav/seo/tts/cards
     首页追加: dims/home/story/cmd/trad/font
     内容页追加: toc/pager/related/trad/font/mode/tts(逐条)/cmd
     探索页追加: cmd/explore */
  function assemble(ctx) {
    var ALL = ['core', 'theme', 'painting', 'nav', 'seo', 'tts', 'cards'];
    var HOME = ['dims', 'home', 'story', 'cmd', 'trad', 'font'];
    var CONTENT = ['toc', 'pager', 'related', 'trad', 'font', 'mode', 'cmd'];
    var EXPLORE = ['cmd', 'explore'];
    var order = ALL.slice();
    if (ctx.isHome()) order = order.concat(HOME);
    else if (ctx.isContent()) order = order.concat(CONTENT);
    else if (ctx.isExplore()) order = order.concat(EXPLORE);
    order.forEach(function (name) {
      var mod = JN.registry[name];
      if (!mod) return;
      if (mod.when && !mod.when(ctx)) return;
      JN.safe(name, function () { mod.init(ctx); });
    });
  }

  JN.safe('main', function () {
    var ctx = JN.ctx;
    if (!ctx) { if (window.console && console.error) console.error('[JN:main] ctx missing (core module absent)'); return; }
    ctx.ready(function () { assemble(ctx); });
  });
})(window.JN = window.JN || {});
})(); /* end outer IIFE */
