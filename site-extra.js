/* 荆南杞梓 site-extra.js — 由 build_assets.js 从 src/js/modules 拼接生成，勿手改 */
(function(){
/* ==== module: prefs ==== */
/* JN.prefs — 一页偏好中心（v3.0 跨子域一致）：
   同步 5 项偏好：明暗 theme / 字号 font / 行距 lh / 画境 skin / 繁简 trad。
   - 线上 *.jingnan.net：读写 cookie `jn_prefs`（Domain=.jingnan.net; Path=/; SameSite=Lax; Max-Age=1 年）
     cookie 是跨子域的权威来源；同时镜像写 localStorage，兼容 12k 内容页的旧内联脚本（只读 jnnz-theme）。
   - 本地预览（localhost/127.0.0.1/file）或 cookie 不可用：自动退化为 localStorage，行为与 v2.1 一致。
   - 读取不写任何存储；只在用户操作时调用 set()/clear() 落盘。
   - 「最近搜过」jn-recent 不在本模块，保持本域。 */
(function (JN) {
  'use strict';
  var COOKIE = 'jn_prefs';
  var CK = { theme: 't', font: 'f', lh: 'lh', skin: 's', trad: 'tr' };
  /* localStorage 兼容镜像：theme 双写 jn.theme + jnnz-theme；其余沿用旧键 */
  var LS = { theme: ['jn.theme', 'jnnz-theme'], font: ['jnnz-font'], lh: ['jn-lh'], skin: ['jn-skin'], trad: ['jnnz-trad'] };
  var FONT_MIN = 1, FONT_MAX = 3;

  function online() {
    var h = '';
    try { h = String(location.hostname || '').toLowerCase(); } catch (e) { }
    return /(^|\.)jingnan\.net$/.test(h);
  }
  function readCookieRaw() {
    var out = {};
    try {
      if (typeof document === 'undefined' || typeof document.cookie !== 'string') return out;
      var m = document.cookie.match(new RegExp('(?:^|; )' + COOKIE + '=([^;]*)'));
      if (!m) return out;
      var v = JSON.parse(decodeURIComponent(m[1]));
      if (v && typeof v === 'object') out = v;
    } catch (e) { }
    return out;
  }
  function writeCookie(obj) {
    if (!online()) return false;
    try {
      if (typeof document === 'undefined') return false;
      var val = encodeURIComponent(JSON.stringify(obj));
      var secure = (typeof location !== 'undefined' && location.protocol === 'https:') ? '; Secure' : '';
      document.cookie = COOKIE + '=' + val + '; Domain=.jingnan.net; Path=/; Max-Age=31536000; SameSite=Lax' + secure;
      return true;
    } catch (e) { return false; }
  }
  function lsGet(key) {
    var arr = LS[key] || [];
    for (var i = 0; i < arr.length; i++) {
      try {
        var v = localStorage.getItem(arr[i]);
        if (v !== null && v !== '') return v;
      } catch (e) { }
    }
    return null;
  }
  function lsSet(key, val) {
    var arr = LS[key] || [];
    for (var i = 0; i < arr.length; i++) {
      try { localStorage.setItem(arr[i], String(val)); } catch (e) { }
    }
  }
  function normTheme(v) { return v === 'dark' ? 'dark' : (v === 'light' ? 'light' : undefined); }
  function normFont(v) { var n = parseInt(v, 10); return (n >= FONT_MIN && n <= FONT_MAX) ? n : undefined; }
  function normLh(v) { return (v === '1.75' || v === '1.9' || v === '2.1') ? v : undefined; }
  function normSkin(v) { return (typeof v === 'string' && v) ? v : undefined; }
  function normTrad(v) { return (v === true || v === 1 || v === '1' || v === 'true') ? true : (v === false || v === 0 || v === '0' || v === 'false') ? false : undefined; }
  function norm(key, v) {
    if (v === undefined || v === null || v === '') return undefined;
    switch (key) {
      case 'theme': return normTheme(v);
      case 'font': return normFont(v);
      case 'lh': return normLh(v);
      case 'skin': return normSkin(v);
      case 'trad': return normTrad(v);
    }
    return undefined;
  }
  function fromCookie(key) {
    var c = readCookieRaw();
    if (c[CK[key]] === undefined || c[CK[key]] === null) return undefined;
    return norm(key, c[CK[key]]);
  }
  function fromLs(key) {
    var raw = lsGet(key);
    if (raw === null) return undefined;
    if (key === 'trad') return normTrad(raw);
    return norm(key, raw);
  }
  var DEFAULTS = { theme: 'light', font: 1, lh: '1.75', skin: '', trad: false };

  JN.prefs = {
    COOKIE: COOKIE,
    online: online,
    get: function (key) {
      var v = fromCookie(key);
      if (v !== undefined) return v;
      v = fromLs(key);
      if (v !== undefined) return v;
      return DEFAULTS.hasOwnProperty(key) ? DEFAULTS[key] : undefined;
    },
    set: function (key, val) {
      var n = norm(key, val);
      if (n === undefined) return undefined;
      var c = readCookieRaw();
      c[CK[key]] = (key === 'trad') ? (n ? 1 : 0) : n;
      writeCookie(c);
      lsSet(key, key === 'trad' ? (n ? '1' : '0') : n);
      return n;
    },
    /* 一次取回 5 项（调试/测试用） */
    all: function () {
      var o = {};
      for (var k in CK) o[k] = this.get(k);
      return o;
    },
    clear: function () {
      if (online()) {
        try {
          var secure = (typeof location !== 'undefined' && location.protocol === 'https:') ? '; Secure' : '';
          document.cookie = COOKIE + '=; Domain=.jingnan.net; Path=/; Max-Age=0; SameSite=Lax' + secure;
        } catch (e) { }
      }
      for (var k in LS) {
        (LS[k] || []).forEach(function (name) { try { localStorage.removeItem(name); } catch (e) { } });
      }
    }
  };
})(window.JN = window.JN || {});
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
    curTheme: function () { return document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light'; },
    /* 主题键：v3.0 起经 JN.prefs 跨子域同步（cookie jn_prefs + localStorage 镜像 jn.theme/jnnz-theme）；无 prefs 时退回本地 */
    getTheme: function () {
      if (JN.prefs) { var pv = JN.prefs.get('theme'); return pv === 'dark' ? 'dark' : 'light'; }
      var v = null;
      try { v = localStorage.getItem('jn.theme') || localStorage.getItem('jnnz-theme'); } catch (e) { }
      return v === 'dark' ? 'dark' : 'light';
    },
    setTheme: function (t) {
      t = t === 'dark' ? 'dark' : 'light';
      document.documentElement.setAttribute('data-theme', t);
      if (JN.prefs) { JN.prefs.set('theme', t); return; }
      try { localStorage.setItem('jn.theme', t); localStorage.setItem('jnnz-theme', t); } catch (e) { }
    },
    /* 主站共享资源地址（画境/梅花精灵 13 站共用一份）：
       本地预览（localhost/127.0.0.1/file）走主站目录相对路径；线上走 https://jingnan.net/ 绝对 URL */
    shared: function (rel) {
      rel = String(rel || '').replace(/^\//, '');
      var h = location.hostname || '';
      var local = /^(localhost|127\.0\.0\.1|\[::1\]|)$/.test(h) || /\/(site|site-[a-z]+)\//.test(location.pathname);
      if (local) {
        var base = ROOT.replace(/\/$/, '');
        if (ctx.host !== 'site') base = base.replace(/\/[^\/]+$/, '/site');
        return base + '/' + rel;
      }
      /* 线上 https 用 https://jingnan.net/；本地用宿主映射（http://*.jingnan.net:8765）预览时沿用当前协议与端口，不跳 https */
      if (location.protocol === 'http:') return 'http://jingnan.net' + (location.port ? ':' + location.port : '') + '/' + rel;
      return 'https://jingnan.net/' + rel;
    }
  };

  JN.ctx = ctx;
  JN.registry.core = { init: function (c) { JN.ctx = c; } };
})(window.JN = window.JN || {});
/* ==== module: theme ==== */
/* JN.theme — 明暗切换：图标化 + 换画境 + 重绘事件（jn.theme 双键持久化） */
(function (JN) {
  'use strict';
  JN.registry.theme = {
    when: function (ctx) { return true; },
    init: function (ctx) {
      ctx.ready(function () {
        /* v3.0：首帧若按旧 localStorage 画错（换跨站 cookie 后直链进内容页），这里按 JN.prefs 纠正并回写镜像 */
        if (JN.prefs) {
          var pt = JN.prefs.get('theme');
          if (pt && pt !== document.documentElement.getAttribute('data-theme')) {
            document.documentElement.setAttribute('data-theme', pt);
            try { localStorage.setItem('jn.theme', pt); localStorage.setItem('jnnz-theme', pt); } catch (e) { }
          }
        }
        function syncMeta() {
          var m = document.querySelector('meta[name="theme-color"]');
          if (!m) { m = document.createElement('meta'); m.setAttribute('name', 'theme-color'); document.head.appendChild(m); }
          m.setAttribute('content', document.documentElement.getAttribute('data-theme') === 'dark' ? '#100e0c' : '#fbf7ee');
        }
        syncMeta();
        /* 整包接管明暗切换：不再调用旧内联 toggleTheme（它会把新图标按钮的 SVG 覆成 ☀/☾ 文本，
           且只写 jnnz-theme 不写 jn.theme，导致首页模板读到的主题键不同步） */
        window.toggleTheme = function () {
          var next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
          JN.ctx.setTheme(next);
          syncMeta();
          ctx.emit('themechange');
        };
        ctx.on('themechange', function () {
          setTimeout(function () {
            syncMeta();
            if (JN.painter && JN.painter.applySkin) JN.painter.applySkin(JN.ctx);
            document.querySelectorAll('#jn-appearance-sheet .skin').forEach(function (b) {
              var img = b.querySelector('img');
              if (img) img.src = JN.painter.ASSET_ROOT + b.dataset.skin + '-' + (document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light') + '.svg';
            });
            if (window.__jnSyncSeg) window.__jnSyncSeg();
          }, 60);
        });
      });
    }
  };
})(window.JN = window.JN || {});

/* ==== module: painting ==== */
/* JN.painter — 画境层：每日一画（站点映射 8 画意 × 明暗 16 张 SVG）+ 可手选
   素材：assets/paintings/{id}-{theme}.svg（12-15 童笺 v2 原创）；manifest 内嵌，无额外请求 */
(function (JN) {
  'use strict';
  var SKIN_LABEL = {
    'magpie-plum': '喜鹊登梅', 'oriole-magnolia': '黄鹂玉兰', 'kingfisher-lotus': '翠鸟荷塘',
    'swallow-willow': '燕子柳丝', 'butterfly-peony': '蝶舞牡丹', 'maple-goose': '枫染秋雁',
    'snow-plum': '雪夜寒梅', 'bamboo-stone': '竹石清风'
  };
  var SITE_SKIN = { site: 'magpie-plum', shi: 'oriole-magnolia', ci: 'kingfisher-lotus', qu: 'swallow-willow', xiaoshuo: 'butterfly-peony', shishu: 'maple-goose', jingshu: 'snow-plum', guwen: 'swallow-willow', zibu: 'bamboo-stone', guwenzi: 'bamboo-stone', gelv: 'snow-plum', shangxi: 'butterfly-peony', chengyu: 'butterfly-peony' };
  /* 画境素材目录：本地预览走主站目录相对路径，线上走 https://jingnan.net/assets/paintings/ */
  var ASSET_ROOT = JN.ctx.shared('assets/paintings/');
  function dayIndex() {
    var d = new Date();
    return Math.floor((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(d.getFullYear(), 0, 0)) / 86400000);
  }
  function pickSkin(host) {
    var ids = Object.keys(SKIN_LABEL);
    return ids[dayIndex() % ids.length];
  }
  function resolveSkin(ctx) {
    var stored = null;
    if (JN.prefs) stored = JN.prefs.get('skin');
    else { try { stored = localStorage.getItem('jn-skin'); } catch (e) { } }
    if (stored && SKIN_LABEL[stored]) return stored;
    return SITE_SKIN[ctx.host] || pickSkin(ctx.host);
  }
  function applySkin(ctx) {
    var skin = resolveSkin(ctx);
    var theme = ctx.curTheme();
    var url = ASSET_ROOT + skin + '-' + theme + '.svg';
    document.querySelectorAll('.jn-page-bg').forEach(function (el) {
      el.style.backgroundImage = 'url("' + url + '")';
      el.setAttribute('data-skin', skin);
    });
    document.documentElement.setAttribute('data-skin', skin);
    /* 画笺卡（首页右栏）同步换图 */
    var img = document.querySelector('.art-frame img');
    if (img) img.src = url;
    ctx.emit('skinchange', { skin: skin, theme: theme });
  }
  JN.painter = {
    SKIN_LABEL: SKIN_LABEL,
    SITE_SKIN: SITE_SKIN,
    ASSET_ROOT: ASSET_ROOT,
    applySkin: applySkin,
    resolveSkin: resolveSkin
  };
  JN.registry.painting = {
    when: function (ctx) { return true; },
    init: function (ctx) {
      ctx.ready(function () {
        var bg = document.querySelector('.jn-page-bg');
        if (!bg) {
          bg = document.createElement('div'); bg.className = 'jn-page-bg'; bg.setAttribute('aria-hidden', 'true');
          document.body.insertBefore(bg, document.body.firstChild);
        }
        applySkin(ctx);
        ctx.on('themechange', function () { setTimeout(function () { applySkin(ctx); }, 60); });
      });
    }
  };
})(window.JN = window.JN || {});

/* ==== module: nav ==== */
/* JN.nav — 三端导航壳层：桌面单行 / 平板精简+抽屉 / 手机 4-Tab + 站点/外观面板
   旧类名保留：.topbar/.brand/.topnav/.topact/.bottom-nav（兼容旧内容页）；
   新增：.tabbar/.backdrop/.sheet/.searchpage（童笺 v2 壳层）。
   站点数据与分组见 NAV_ITEMS（一份配置，三端共用）。 */
(function (JN) {
  'use strict';
  var NAV_ITEMS = [
    { id: 'site', label: '主站', glyph: '荆', g: 'g-red', href: 'https://jingnan.net', group: 'site', freq: 0 },
    { id: 'shi', label: '诗', glyph: '诗', g: 'g-red', href: 'https://shi.jingnan.net', group: '诗词曲', freq: 1 },
    { id: 'ci', label: '词', glyph: '词', g: 'g-teal', href: 'https://ci.jingnan.net', group: '诗词曲', freq: 2 },
    { id: 'qu', label: '曲', glyph: '曲', g: 'g-green', href: 'https://qu.jingnan.net', group: '诗词曲', freq: 3 },
    { id: 'gelv', label: '格律', glyph: '律', g: 'g-gold', href: 'https://gelv.jingnan.net', group: '诗词曲', freq: 4 },
    { id: 'xiaoshuo', label: '小说', glyph: '说', g: 'g-rouge', href: 'https://xiaoshuo.jingnan.net', group: '讲故事', freq: 5 },
    { id: 'shishu', label: '史书', glyph: '史', g: 'g-blue', href: 'https://shishu.jingnan.net', group: '讲故事', freq: 6 },
    { id: 'chengyu', label: '成语', glyph: '成', g: 'g-green', href: 'https://chengyu.jingnan.net', group: '讲故事', freq: 7 },
    { id: 'jingshu', label: '经书', glyph: '经', g: 'g-gold', href: 'https://jingshu.jingnan.net', group: '读经典', freq: 8 },
    { id: 'guwen', label: '古文', glyph: '文', g: 'g-teal', href: 'https://guwen.jingnan.net', group: '读经典', freq: 9 },
    { id: 'zibu', label: '诸子', glyph: '子', g: 'g-blue', href: 'https://zibu.jingnan.net', group: '读经典', freq: 10 },
    { id: 'guwenzi', label: '古文字', glyph: '字', g: 'g-red', href: 'https://guwenzi.jingnan.net', group: '看字看画', freq: 11 },
    { id: 'shangxi', label: '赏析', glyph: '赏', g: 'g-rouge', href: 'https://shangxi.jingnan.net', group: '看字看画', freq: 12 }
  ];
  var GROUPS = ['诗词曲', '讲故事', '读经典', '看字看画'];
  var GROUP_LABEL = { '诗词曲': '诗与词曲', '讲故事': '讲故事', '读经典': '读经典', '看字看画': '看字看画' };
  var ME = (function () {
    /* 先看路径（本地预览 /site-shi/… 也能识别分站），再看域名 */
    var m = location.pathname.match(/\/site(-([a-z]+))?\//);
    if (m) return m[2] ? m[2] : 'site';
    var h = location.hostname;
    if (h === 'jingnan.net' || h === '127.0.0.1' || h === 'localhost') return 'site';
    var p = h.split('.');
    return p[0] === 'www' ? p[1] : p[0];
  })();
  var SVG = {
    home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 11.2 12 4l8 7.2"/><path d="M6.4 9.6V20h11.2V9.6"/><path d="M10 20v-5.2h4V20"/></svg>',
    shelf: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="4" width="6.4" height="6.4" rx="1.4"/><rect x="13.6" y="4" width="6.4" height="6.4" rx="1.4"/><rect x="4" y="13.6" width="6.4" height="6.4" rx="1.4"/><rect x="13.6" y="13.6" width="6.4" height="6.4" rx="1.4"/></svg>',
    search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><circle cx="11" cy="11" r="6.4"/><path d="M15.8 15.8 20 20"/></svg>',
    moon: '<svg class="moon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M20.2 14.6A8.4 8.4 0 0 1 9.4 3.8a8.5 8.5 0 1 0 10.8 10.8Z"/></svg>',
    sun: '<svg class="sun" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="12" r="3.8"/><path d="M12 2.8v2.2M12 19v2.2M2.8 12H5M19 12h2.2M5.5 5.5l1.6 1.6M16.9 16.9l1.6 1.6M18.5 5.5l-1.6 1.6M7.1 16.9l-1.6 1.6"/></svg>',
    x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>',
    caret: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg>',
    star: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3.4c.5 4.7 2.5 7 7.2 7.6-4.7.6-6.7 2.9-7.2 7.6-.5-4.7-2.5-7-7.2-7.6 4.7-.6 6.7-2.9 7.2-7.6Z"/><path d="M18.6 15.6c.2 1.8 1 2.7 2.8 3-1.8.2-2.6 1.1-2.8 3-.2-1.9-1-2.8-2.8-3 1.8-.3 2.6-1.2 2.8-3Z"/></svg>',
    back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>',
    toc: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="M5 6h14M5 12h14M5 18h9"/></svg>',
    aa: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19 9 5l5 14M6.2 14h5.6"/><path d="M15.5 19c.7-3.4 2.2-5.4 4.5-6"/></svg>'
  };

  function isTablet() { return matchMedia('(min-width:768px) and (max-width:1199px)').matches; }
  function isMobile() { return matchMedia('(max-width:767px)').matches; }

  /* ---------- 顶栏改造 ---------- */
  function upgradeTopbar(ctx) {
    var bar = document.querySelector('.topbar');
    if (!bar || bar.dataset.jnNav) return;
    bar.dataset.jnNav = '1';
    bar.innerHTML = '';
    var brand = document.createElement('a');
    brand.className = 'brand'; brand.href = 'https://jingnan.net'; brand.setAttribute('aria-label', '荆南杞梓 主站首页');
    var avatarSrc = ctx.shared('assets/mascot/plum-e00-smile.webp');
    brand.innerHTML = '<span class="brand-avatar"><img class="jn-mascot-img" alt="" src="' + avatarSrc + '"></span><span class="brand-name">荆南杞梓</span>';
    var badge = document.createElement('span');
    badge.className = 'site-badge';
    var me = null;
    for (var i = 0; i < NAV_ITEMS.length; i++) { if (NAV_ITEMS[i].id === ME) me = NAV_ITEMS[i]; }
    badge.textContent = me ? (ME === 'site' ? '主站' : me.label) : '主站';
    brand.appendChild(badge);
    /* 内容页顶栏：返回 + 单行标题（手机显示）+ 目录 + Aa；桌面仍保留品牌与 12 站 */
    if (ctx.isContent()) {
      document.body.classList.add('jn-content');
      var back = document.createElement('button');
      back.className = 'iconbtn jn-back'; back.type = 'button'; back.setAttribute('aria-label', '返回');
      back.innerHTML = SVG.back;
      back.addEventListener('click', function () { if (history.length > 1) history.back(); else location.href = ctx.ROOT + 'index.html'; });
      bar.appendChild(back);
      var h1 = document.querySelector('main h1');
      var topTitle = document.createElement('span');
      topTitle.className = 'jn-top-title';
      topTitle.textContent = (h1 && h1.textContent.trim()) || document.title.split(' - ')[0] || '荆南杞梓';
      bar.appendChild(topTitle);
    }
    bar.appendChild(brand);

    var nav = document.createElement('nav');
    nav.className = 'topnav'; nav.setAttribute('aria-label', '十二分站');
    var groups = {};
    NAV_ITEMS.forEach(function (n) { if (n.id === 'site') return; (groups[n.group] = groups[n.group] || []).push(n); });
    GROUPS.forEach(function (gname, gi) {
      if (gi > 0) { var sep = document.createElement('span'); sep.className = 'nav-sep'; sep.setAttribute('aria-hidden', 'true'); nav.appendChild(sep); }
      var box = document.createElement('span'); box.className = 'nav-group';
      groups[gname].forEach(function (n) {
        var a = document.createElement('a'); a.href = n.href; a.textContent = n.label;
        if (n.id === ME) a.classList.add('active');
        box.appendChild(a);
      });
      nav.appendChild(box);
    });
    /* 平板：4 高频站 + 全部站点 */
    NAV_ITEMS.filter(function (n) { return n.freq > 0 && n.freq <= 4; }).forEach(function (n) {
      var a = document.createElement('a'); a.className = 'tablet-only'; a.href = n.href; a.textContent = n.label;
      if (n.id === ME) a.classList.add('active');
      nav.appendChild(a);
    });
    var more = document.createElement('button');
    more.className = 'nav-more tablet-only'; more.type = 'button';
    more.innerHTML = '全部站点' + SVG.caret;
    more.addEventListener('click', function () { openSheet('sites'); });
    nav.appendChild(more);
    bar.appendChild(nav);

    var act = document.createElement('div'); act.className = 'topact';
    var trig = document.createElement('button');
    trig.className = 'search-trigger'; trig.type = 'button'; trig.setAttribute('aria-label', '搜索（Ctrl 或 Command 加 K）');
    trig.innerHTML = SVG.search + '<span class="st-label">找一找</span><kbd>⌘ K</kbd>';
    trig.addEventListener('click', function () { openSearch(); });
    act.appendChild(trig);
    var themeBtn = document.createElement('button');
    themeBtn.className = 'iconbtn theme-btn'; themeBtn.id = 'themeBtn'; themeBtn.type = 'button';
    themeBtn.setAttribute('aria-label', '切换明暗'); themeBtn.title = '换张纸';
    themeBtn.innerHTML = SVG.sun + SVG.moon;
    themeBtn.addEventListener('click', function () { window.toggleTheme(); });
    act.appendChild(themeBtn);
    /* 内容页：目录 + Aa */
    if (ctx.isContent()) {
      var tocBtn = document.createElement('button');
      tocBtn.className = 'iconbtn jn-toc-2'; tocBtn.type = 'button'; tocBtn.setAttribute('aria-label', '页内目录');
      tocBtn.innerHTML = SVG.toc;
      tocBtn.addEventListener('click', function () {
        var t = document.querySelector('.jn-toc');
        if (t) t.classList.toggle('open');
      });
      act.appendChild(tocBtn);
      var aaBtn = document.createElement('button');
      aaBtn.className = 'iconbtn jn-aa'; aaBtn.type = 'button'; aaBtn.setAttribute('aria-label', '阅读设置');
      aaBtn.setAttribute('aria-controls', 'jn-aa-sheet'); aaBtn.setAttribute('aria-expanded', 'false');
      aaBtn.innerHTML = SVG.aa;
      aaBtn.addEventListener('click', function () { openAa(); });
      act.appendChild(aaBtn);
    }
    bar.appendChild(act);

    var menuBtn = bar.querySelector('.menu-btn');
    if (menuBtn) menuBtn.remove();
    var menuPanel = document.getElementById('menu');
    if (menuPanel) menuPanel.remove();

    /* 滚动阴影 */
    function onScroll() { bar.classList.toggle('scrolled', window.scrollY > 80); }
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  /* ---------- 底栏：桌面/平板移除旧 13 项；手机注入 4-Tab ---------- */
  function upgradeBottomNav(ctx) {
    var old = document.querySelector('.bottom-nav');
    if (old) old.remove();
    if (document.querySelector('.tabbar')) return;
    var tabbar = document.createElement('nav');
    tabbar.className = 'tabbar'; tabbar.setAttribute('aria-label', '站点与搜索');
    var inn = document.createElement('div'); inn.className = 'tabbar-in';
    var tabs = [
      { id: 'home', label: '首页', ico: SVG.home, act: function () { goHome(); } },
      { id: 'sites', label: '站点', ico: SVG.shelf, act: function () { openSheet('sites'); } },
      { id: 'search', label: '搜索', ico: SVG.search, act: function () { openSearch(); } },
      { id: 'appearance', label: '外观', ico: SVG.star, act: function () { openSheet('appearance'); } }
    ];
    tabs.forEach(function (t, i) {
      var b = document.createElement('button');
      var active = i === 0 && ctx.isHome();
      b.className = 'tab' + (active ? ' is-active' : '');
      b.type = 'button'; b.dataset.tab = t.id;
      b.innerHTML = t.ico + '<span>' + t.label + '</span>';
      b.setAttribute('aria-label', t.label);
      if (t.id === 'appearance') {
        b.setAttribute('aria-controls', 'jn-appearance-sheet');
        b.setAttribute('aria-expanded', 'false');
      } else if (t.id === 'sites') {
        b.setAttribute('aria-controls', 'jn-sites-sheet');
        b.setAttribute('aria-expanded', 'false');
      }
      b.addEventListener('click', t.act);
      inn.appendChild(b);
    });
    tabbar.appendChild(inn);
    document.body.appendChild(tabbar);
    ctx.tabbar = tabbar;
  }

  function goHome() {
    closeSheet(); closeSearch();
    var ctx = JN.ctx;
    if (!ctx || ctx.isHome()) { window.scrollTo({ top: 0, behavior: 'smooth' }); setTab('home'); return; }
    location.href = ctx.ROOT + 'index.html';
  }
  function setTab(id) {
    var bar = document.querySelector('.tabbar'); if (!bar) return;
    bar.querySelectorAll('.tab').forEach(function (t) {
      var on = t.dataset.tab === id;
      t.classList.toggle('is-active', on);
      t.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  }

  /* ---------- 浮层栈：站点 sheet / 外观 sheet / Aa sheet / 全屏搜索 ---------- */
  var lastFocus = null;
  function syncTriggerStates() {
    function setExp(sel, id) {
      var b = document.querySelector(sel); if (!b) return;
      var el = document.getElementById(id);
      b.setAttribute('aria-expanded', el && el.classList.contains('open') ? 'true' : 'false');
    }
    setExp('.jn-aa', 'jn-aa-sheet');
    setExp('.tab[data-tab="appearance"]', 'jn-appearance-sheet');
    setExp('.tab[data-tab="sites"]', 'jn-sites-sheet');
  }
  function lockScroll(on) {
    if (on) {
      var sw = window.innerWidth - document.documentElement.clientWidth;
      document.body.style.overflow = 'hidden';
      if (sw > 0) document.body.style.paddingRight = sw + 'px';
    } else {
      document.body.style.overflow = '';
      document.body.style.paddingRight = '';
    }
  }
  function openSheet(id) {
    closeSearch();
    var el = document.getElementById(id === 'sites' ? 'jn-sites-sheet' : 'jn-appearance-sheet');
    if (!el) return;
    lastFocus = document.activeElement;
    ['jn-sites-sheet', 'jn-appearance-sheet', 'jn-aa-sheet'].forEach(function (sid) {
      var s = document.getElementById(sid);
      if (s && s !== el) s.classList.remove('open');
    });
    el.classList.add('open');
    document.getElementById('jn-backdrop').classList.add('open');
    lockScroll(true);
    setTab(id === 'sites' ? 'sites' : 'appearance');
    syncTriggerStates();
    var f = el.querySelector('.sheet-close');
    if (f) setTimeout(function () { f.focus(); }, 80);
    if (JN.ctx && JN.ctx.emit) JN.ctx.emit('sheetopen-' + id);
  }
  function closeSheet() {
    var open = document.querySelector('.sheet.open');
    if (!open) return;
    open.classList.remove('open');
    document.getElementById('jn-backdrop').classList.remove('open');
    lockScroll(false);
    setTab(JN.ctx && JN.ctx.isHome() ? 'home' : null);
    syncTriggerStates();
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }
  var searchPrevFocus = null;
  function openSearch(q) {
    closeSheet();
    var sp = document.getElementById('jn-searchpage');
    if (!sp) return;
    if (!sp.classList.contains('open')) searchPrevFocus = document.activeElement;
    sp.classList.add('open');
    lockScroll(true);
    setTab('search');
    if (sp._warm) sp._warm();
    var i = document.getElementById('jn-sp-q');
    if (q && sp._prefill) {
      sp._prefill(q);
      if (JN.ctx && JN.ctx.emit) JN.ctx.emit('mascot:refresh');
    } else if (i) {
      setTimeout(function () { i.focus(); }, 80);
    }
    if (JN.ctx && JN.ctx.emit) JN.ctx.emit('mascot:refresh');
  }
  function closeSearch() {
    var sp = document.getElementById('jn-searchpage');
    if (!sp || !sp.classList.contains('open')) return;
    sp.classList.remove('open');
    lockScroll(false);
    var spBody = document.getElementById('jn-sp-body'); if (spBody) spBody.innerHTML = '';
    setTab(JN.ctx && JN.ctx.isHome() ? 'home' : null);
    try {
      var qm = location.search.match(/[?&]tab=([012])/);
      history.replaceState(null, '', location.pathname + (qm ? '?tab=' + qm[1] : '') + location.hash);
    } catch (e) { }
    if (JN.ctx && JN.ctx.emit) JN.ctx.emit('mascot:refresh');
    /* 关闭后焦点回触发按钮（键盘可达性） */
    if (searchPrevFocus && searchPrevFocus.focus && document.contains(searchPrevFocus)) {
      try { searchPrevFocus.focus(); } catch (e) { }
    }
    searchPrevFocus = null;
  }

  /* ---------- 内容页 Aa 面板（字号/行高/繁简/朗读/阅读模式） ---------- */
  function openAa() {
    var el = document.getElementById('jn-aa-sheet');
    if (!el) return;
    lastFocus = document.activeElement;
    ['jn-sites-sheet', 'jn-appearance-sheet'].forEach(function (sid) {
      var s = document.getElementById(sid);
      if (s) s.classList.remove('open');
    });
    /* 桌面：锚定 Aa 按钮右下的紧凑 popover；手机/平板：底部 sheet */
    var pop = window.innerWidth >= 900;
    el.classList.toggle('as-pop', pop);
    if (pop) {
      el.removeAttribute('style');
      var btn = document.querySelector('.jn-aa');
      if (btn) {
        var r = btn.getBoundingClientRect();
        el.style.top = Math.round(r.bottom + 10) + 'px';
        el.style.right = Math.max(12, Math.round(window.innerWidth - r.right)) + 'px';
      }
    } else {
      el.removeAttribute('style');
    }
    el.classList.add('open');
    syncTriggerStates();
    document.getElementById('jn-backdrop').classList.add('open');
    lockScroll(true);
    var f = el.querySelector('.sheet-close');
    if (f) setTimeout(function () { f.focus(); }, 80);
  }

  function buildSitesSheet() {
    if (document.getElementById('jn-sites-sheet')) return;
    var bd = document.createElement('div'); bd.className = 'backdrop'; bd.id = 'jn-backdrop';
    bd.addEventListener('click', closeSheet);
    document.body.appendChild(bd);

    var sheet = document.createElement('section');
    sheet.className = 'sheet'; sheet.id = 'jn-sites-sheet';
    sheet.setAttribute('role', 'dialog'); sheet.setAttribute('aria-modal', 'true'); sheet.setAttribute('aria-labelledby', 'jn-sites-title');
    sheet.innerHTML = '<div class="sheet-grab" aria-hidden="true"></div>' +
      '<div class="sheet-head"><div><h2 id="jn-sites-title">想去哪儿读</h2><p>十三个站点，分四组放好了</p></div>' +
      '<button class="sheet-close" type="button" aria-label="关闭">' + SVG.x + '</button></div>';
    var body = document.createElement('div'); body.className = 'sheet-body';
    var main = document.createElement('a');
    main.className = 'site-item main' + (ME === 'site' ? ' is-current' : '');
    main.href = 'https://jingnan.net';
    main.innerHTML = '<span class="seal-sq g-red">荆</span><span><span class="si-name">荆南杞梓</span><br><span class="si-sub">主站 · 回到书案</span></span>';
    body.appendChild(main);
    GROUPS.forEach(function (gname) {
      var g = document.createElement('div'); g.className = 'sheet-group';
      var h = document.createElement('h3'); h.textContent = GROUP_LABEL[gname]; g.appendChild(h);
      var grid = document.createElement('div'); grid.className = 'site-grid';
      NAV_ITEMS.filter(function (n) { return n.group === gname; }).forEach(function (n) {
        var a = document.createElement('a');
        a.className = 'site-item' + (n.id === ME ? ' is-current' : '');
        a.href = n.href;
        a.innerHTML = '<span class="seal-sq ' + n.g + '">' + n.glyph + '</span><span><span class="si-name">' + n.label + '</span></span>';
        grid.appendChild(a);
      });
      g.appendChild(grid);
      body.appendChild(g);
    });
    sheet.appendChild(body);
    sheet.querySelector('.sheet-close').addEventListener('click', closeSheet);
    document.body.appendChild(sheet);
  }

  function buildAppearanceSheet() {
    if (document.getElementById('jn-appearance-sheet')) return;
    var sheet = document.createElement('section');
    sheet.className = 'sheet appearance-sheet'; sheet.id = 'jn-appearance-sheet';
    sheet.setAttribute('role', 'dialog'); sheet.setAttribute('aria-modal', 'true'); sheet.setAttribute('aria-labelledby', 'jn-appearance-title');
    sheet.innerHTML = '<div class="sheet-grab" aria-hidden="true"></div>' +
      '<div class="sheet-head"><div><h2 id="jn-appearance-title">换个样子读</h2><p>换张纸，位置没动</p></div>' +
      '<button class="sheet-close" type="button" aria-label="关闭">' + SVG.x + '</button></div>';
    var body = document.createElement('div'); body.className = 'sheet-body';
    /* 明暗 */
    var g1 = document.createElement('div'); g1.className = 'sheet-group';
    var h1 = document.createElement('h3'); h1.textContent = '明暗'; g1.appendChild(h1);
    var seg = document.createElement('div'); seg.className = 'seg'; seg.setAttribute('role', 'group'); seg.setAttribute('aria-label', '明暗主题');
    var bLight = document.createElement('button'); bLight.type = 'button'; bLight.innerHTML = SVG.sun + ' 浅色 · 纸本';
    var bDark = document.createElement('button'); bDark.type = 'button'; bDark.innerHTML = SVG.moon + ' 深色 · 墨本';
    function syncSeg() {
      var dark = document.documentElement.getAttribute('data-theme') === 'dark';
      bLight.classList.toggle('on', !dark); bDark.classList.toggle('on', dark);
    }
    bLight.addEventListener('click', function () { if (document.documentElement.getAttribute('data-theme') !== 'light') window.toggleTheme(); syncSeg(); });
    bDark.addEventListener('click', function () { if (document.documentElement.getAttribute('data-theme') !== 'dark') window.toggleTheme(); syncSeg(); });
    seg.appendChild(bLight); seg.appendChild(bDark); g1.appendChild(seg); body.appendChild(g1);
    /* 画境 */
    var g2 = document.createElement('div'); g2.className = 'sheet-group';
    var h2 = document.createElement('h3'); h2.innerHTML = '今日画境 <span style="float:right;font-weight:400;opacity:.8">每日一换 · 可手选</span>'; g2.appendChild(h2);
    var grid = document.createElement('div'); grid.className = 'skin-grid'; grid.setAttribute('role', 'group'); grid.setAttribute('aria-label', '画境');
    Object.keys(JN.painter.SKIN_LABEL).forEach(function (id) {
      var b = document.createElement('button'); b.className = 'skin'; b.type = 'button'; b.dataset.skin = id;
      b.title = JN.painter.SKIN_LABEL[id];
      b.innerHTML = '<div class="sw"><img alt="" loading="lazy"></div><span>' + JN.painter.SKIN_LABEL[id] + '</span>';
      b.addEventListener('click', function () {
        if (JN.prefs) JN.prefs.set('skin', id);
        else { try { localStorage.setItem('jn-skin', id); } catch (e) { } }
        JN.painter.applySkin(JN.ctx);
        grid.querySelectorAll('.skin').forEach(function (s) { s.classList.toggle('on', s.dataset.skin === id); });
      });
      grid.appendChild(b);
    });
    (function () {
      var curSkin = (JN.prefs && JN.prefs.get('skin')) || document.documentElement.getAttribute('data-skin') || '';
      grid.querySelectorAll('.skin').forEach(function (s) { s.classList.toggle('on', s.dataset.skin === curSkin); });
    })();
    g2.appendChild(grid);
    var note = document.createElement('p'); note.className = 'sheet-note'; note.textContent = '每次打开保持一致，想看别的可以在这里点选';
    g2.appendChild(note);
    body.appendChild(g2);
    /* 字号 */
    var g3 = document.createElement('div'); g3.className = 'sheet-group';
    var h3 = document.createElement('h3'); h3.textContent = '字号'; g3.appendChild(h3);
    var fs = document.createElement('div'); fs.className = 'fs-row'; fs.setAttribute('role', 'group'); fs.setAttribute('aria-label', '字号');
    [1, 2, 3].forEach(function (step) {
      var b = document.createElement('button'); b.type = 'button'; b.dataset.step = step;
      b.style.fontSize = (14 + (step - 1) * 3) + 'px';
      b.textContent = step === 1 ? '小' : step === 2 ? '中' : '大';
      b.addEventListener('click', function () {
        window.__jnFontStep = step;
        if (JN.prefs) JN.prefs.set('font', step);
        if (window.__jnApplyFont) window.__jnApplyFont();
        fs.querySelectorAll('button').forEach(function (x) { x.classList.toggle('on', x === b); });
      });
      fs.appendChild(b);
    });
    g3.appendChild(fs); body.appendChild(g3);
    /* 繁简 */
    var g4 = document.createElement('div'); g4.className = 'sheet-group';
    var h4 = document.createElement('h3'); h4.textContent = '繁简'; g4.appendChild(h4);
    var bt = document.createElement('div'); bt.className = 'seg';
    var bT = document.createElement('button'); bT.type = 'button'; bT.setAttribute('data-trad', '1'); bT.textContent = '繁体';
    bT.addEventListener('click', function () { window.__jnTradSet(!window.__jnTradOn()); });
    bt.appendChild(bT); g4.appendChild(bt); body.appendChild(g4);
    var resetP2 = document.createElement('button'); resetP2.type = 'button'; resetP2.className = 'prefs-reset'; resetP2.textContent = '恢复默认偏好';
    resetP2.setAttribute('aria-live', 'polite');
    resetP2.addEventListener('click', function () {
      if (JN.prefs) JN.prefs.clear();
      resetP2.disabled = true;
      resetP2.textContent = '已恢复默认，正在刷新…';
      setTimeout(function () { location.reload(); }, 450);
    });
    body.appendChild(resetP2);
    sheet.appendChild(body);
    sheet.querySelector('.sheet-close').addEventListener('click', closeSheet);
    document.body.appendChild(sheet);
    window.__jnSyncSeg = syncSeg;
    syncSeg();
  }

  function buildAaSheet() {
    if (document.getElementById('jn-aa-sheet') || !document.querySelector('.jn-aa')) return;
    var sheet = document.createElement('section');
    sheet.className = 'sheet appearance-sheet'; sheet.id = 'jn-aa-sheet';
    sheet.setAttribute('role', 'dialog'); sheet.setAttribute('aria-modal', 'true'); sheet.setAttribute('aria-labelledby', 'jn-aa-title');
    sheet.innerHTML = '<div class="sheet-grab" aria-hidden="true"></div>' +
      '<div class="sheet-head"><div><h2 id="jn-aa-title">怎么读舒服</h2><p>字号、行高、繁简，都在这里</p></div>' +
      '<button class="sheet-close" type="button" aria-label="关闭">' + SVG.x + '</button></div>';
    var body = document.createElement('div'); body.className = 'sheet-body';
    /* 字号 */
    var g1 = document.createElement('div'); g1.className = 'sheet-group';
    var h1 = document.createElement('h3'); h1.textContent = '字号'; g1.appendChild(h1);
    var fs = document.createElement('div'); fs.className = 'fs-row';
    [1, 2, 3].forEach(function (step) {
      var b = document.createElement('button'); b.type = 'button'; b.dataset.step = step;
      b.style.fontSize = (14 + (step - 1) * 3) + 'px';
      b.textContent = step === 1 ? '小' : step === 2 ? '中' : '大';
      b.addEventListener('click', function () {
        window.__jnFontStep = step;
        if (JN.prefs) JN.prefs.set('font', step);
        if (window.__jnApplyFont) window.__jnApplyFont();
        fs.querySelectorAll('button').forEach(function (x) { x.classList.toggle('on', x === b); });
      });
      fs.appendChild(b);
    });
    g1.appendChild(fs); body.appendChild(g1);
    /* 行高 */
    var g2 = document.createElement('div'); g2.className = 'sheet-group';
    var h2 = document.createElement('h3'); h2.textContent = '行距'; g2.appendChild(h2);
    var seg = document.createElement('div'); seg.className = 'seg'; seg.style.gridTemplateColumns = 'repeat(3,1fr)';
    var LH_VALS = [['1.75', '标准'], ['1.9', '宽松'], ['2.1', '更宽']];
    var curLh = JN.prefs ? JN.prefs.get('lh') : (function () { try { return localStorage.getItem('jn-lh'); } catch (e) { return null; } })();
    if (curLh === '1.75' || curLh === '1.9' || curLh === '2.1') {
      document.documentElement.style.setProperty('--lh', curLh);
      document.documentElement.style.setProperty('--lh-lo', curLh);
    }
    LH_VALS.forEach(function (p) {
      var b = document.createElement('button'); b.type = 'button'; b.textContent = p[1];
      b.classList.toggle('on', p[0] === curLh);
      b.addEventListener('click', function () {
        document.documentElement.style.setProperty('--lh', p[0]);
        document.documentElement.style.setProperty('--lh-lo', p[0]);
        if (JN.prefs) JN.prefs.set('lh', p[0]);
        else { try { localStorage.setItem('jn-lh', p[0]); } catch (e) { } }
        seg.querySelectorAll('button').forEach(function (x) { x.classList.toggle('on', x === b); });
      });
      seg.appendChild(b);
    });
    g2.appendChild(seg); body.appendChild(g2);
    /* 繁简 + 朗读 + 阅读模式 */
    var g3 = document.createElement('div'); g3.className = 'sheet-group';
    var h3 = document.createElement('h3'); h3.textContent = '其他'; g3.appendChild(h3);
    var seg3 = document.createElement('div'); seg3.className = 'seg'; seg3.style.gridTemplateColumns = 'repeat(3,1fr)';
    var bTrad = document.createElement('button'); bTrad.type = 'button'; bTrad.setAttribute('data-trad', '1'); bTrad.textContent = '繁体';
    bTrad.addEventListener('click', function () { window.__jnTradSet(!window.__jnTradOn()); });
    var bRead = document.createElement('button'); bRead.type = 'button'; bRead.textContent = '朗读';
    bRead.addEventListener('click', function () { if (window.JN && JN.tts && JN.tts.readPage) JN.tts.readPage(JN.ctx); });
    var bMode = document.createElement('button'); bMode.type = 'button'; bMode.textContent = '阅读模式';
    bMode.addEventListener('click', function () { closeSheet(); if (window.__jnSetMode) window.__jnSetMode(true); });
    seg3.appendChild(bTrad); seg3.appendChild(bRead); seg3.appendChild(bMode);
    g3.appendChild(seg3); body.appendChild(g3);
    var resetP = document.createElement('button'); resetP.type = 'button'; resetP.className = 'prefs-reset'; resetP.textContent = '恢复默认偏好';
    resetP.setAttribute('aria-live', 'polite');
    resetP.addEventListener('click', function () {
      if (JN.prefs) JN.prefs.clear();
      resetP.disabled = true;
      resetP.textContent = '已恢复默认，正在刷新…';
      setTimeout(function () { location.reload(); }, 450);
    });
    body.appendChild(resetP);
    sheet.appendChild(body);
    sheet.querySelector('.sheet-close').addEventListener('click', closeSheet);
    document.body.appendChild(sheet);
  }

  function buildSearchPage() {
    if (document.getElementById('jn-searchpage')) return;
    var sp = document.createElement('section');
    sp.className = 'searchpage'; sp.id = 'jn-searchpage';
    sp.setAttribute('role', 'dialog'); sp.setAttribute('aria-modal', 'true'); sp.setAttribute('aria-label', '全站搜索');
    sp.innerHTML = '<div class="sp-top">' +
      '<div class="sp-input">' + SVG.search + '<input id="jn-sp-q" type="search" placeholder="搜作者、专题、作品、名句或首字（如 静夜思 / 床前明月光 / 清明）" aria-label="搜索" autocomplete="off"></div>' +
      '<button class="sp-cancel" type="button">取消</button></div>' +
      '<div class="sp-status sr-only" role="status" aria-live="polite" aria-atomic="true"></div>' +
      '<div class="sp-mascot jn-mascot" aria-hidden="true"><img class="jn-mascot-img" alt="" loading="lazy"></div>' +
      '<div class="sp-body" id="jn-sp-body" role="region" aria-label="搜索结果"><div class="sp-loading">正在加载索引…</div></div>';
    sp.querySelector('.sp-cancel').addEventListener('click', closeSearch);
    var input = sp.querySelector('#jn-sp-q');
    var body = sp.querySelector('.sp-body');
    var statusEl = sp.querySelector('.sp-status');
    var resultEls = [], activeIdx = -1, renderSeq = 0, curType = '', curSite = '', showAll = false, lastPaint = null;
    function announce(msg) {
      if (!statusEl) return;
      statusEl.textContent = '';
      setTimeout(function () { statusEl.textContent = msg || ''; }, 30);
    }
    sp._prefill = function (q) {
      input.value = q;
      render(q);
      setTimeout(function () { try { input.focus(); } catch (e) { } }, 60);
    };
    var recent = [];
    try { recent = JSON.parse(localStorage.getItem('jn-recent') || '[]').slice(0, 3); } catch (e) { }
    /* 热词覆盖基础索引 + 名篇 + 名句 + 岁时，全部保证有结果 */
    var HOT = ['静夜思', '床前明月光', '李白', '杜甫', '清明', '月夜'];
    var hotList = HOT.slice();
    function splitSuffix(k) {
      var m = String(k).match(/^(.*)@([a-z]+)$/);
      return m ? [m[1], m[2]] : [String(k), ''];
    }
    function cleanKey(k) { return splitSuffix(k)[0]; }
    function normSearch(s) {
      try { return String(s == null ? '' : s).replace(/[^\p{L}\p{N}]/gu, '').toLowerCase(); }
      catch (e) { return String(s == null ? '' : s).replace(/[\s，。、；：？！“”‘’（）《》,.;:?!()"'·—…\-]/g, '').toLowerCase(); }
    }
    function bucketFor(qn) {
      if (!qn) return 0;
      return ((qn.codePointAt ? qn.codePointAt(0) : qn.charCodeAt(0)) % 64);
    }
    var scriptState = {};
    function loadScriptOnce(url, cb) {
      var st = scriptState[url];
      if (st === 'ok') { cb(true); return; }
      if (st && st.cbs) { st.cbs.push(cb); return; }
      var rec = { cbs: [cb], active: true };
      scriptState[url] = rec;
      var s = document.createElement('script');
      var timer = 0;
      function done(ok) {
        if (!rec.active) return;
        rec.active = false;
        if (timer) clearTimeout(timer);
        if (ok) { scriptState[url] = 'ok'; }
        else {
          try { delete scriptState[url]; } catch (e) { scriptState[url] = null; }
          if (s.parentNode) s.parentNode.removeChild(s);
        }
        var c = rec.cbs ? rec.cbs.slice() : []; rec.cbs = null;
        c.forEach(function (f) { try { f(ok); } catch (e) { } });
      }
      s.src = url; s.async = true;
      s.onload = function () { done(true); };
      s.onerror = function () { done(false); };
      // 网络抖动保护：8 秒未加载完成则按失败处理，清掉失败态，下次搜索可重试；避免搜索一直停在「正在翻检…」
      timer = setTimeout(function () { done(false); }, 8000);
      document.head.appendChild(s);
    }
    function loadWorks(cb) {
      if (window.JN_SEARCH_WORKS) { cb(window.JN_SEARCH_WORKS); return; }
      loadScriptOnce(JN.ctx.shared('search-works.js'), function (ok) {
        cb(ok && window.JN_SEARCH_WORKS ? window.JN_SEARCH_WORKS : {});
      });
    }
    function loadToday(cb) {
      if (window.JN_SEARCH_TODAY) { cb(window.JN_SEARCH_TODAY); return; }
      loadScriptOnce(JN.ctx.shared('search-today.js'), function (ok) {
        cb(ok && window.JN_SEARCH_TODAY ? window.JN_SEARCH_TODAY : {});
      });
    }
    function loadQuoteShard(bucket, cb) {
      if (window.JN_SEARCH_QUOTES && window.JN_SEARCH_QUOTES[bucket]) { cb(window.JN_SEARCH_QUOTES[bucket]); return; }
      var nn = (bucket < 10 ? '0' : '') + bucket;
      loadScriptOnce(JN.ctx.shared('search-quotes/q' + nn + '.js'), function (ok) {
        cb(ok && window.JN_SEARCH_QUOTES && window.JN_SEARCH_QUOTES[bucket] ? window.JN_SEARCH_QUOTES[bucket] : {});
      });
    }
    var composing = false;
    input.addEventListener('compositionstart', function () { composing = true; });
    input.addEventListener('compositionend', function () { composing = false; render(input.value.trim()); });
    input.addEventListener('input', function () { if (!composing) render(input.value.trim()); });
    function setActive(i) {
      activeIdx = i;
      resultEls.forEach(function (el, j) {
        el.classList.toggle('active', j === i);
        if (j === i) el.setAttribute('aria-current', 'true'); else el.removeAttribute('aria-current');
      });
    }
    function moveActive(delta) {
      if (!resultEls.length) return;
      setActive((activeIdx + delta + resultEls.length) % resultEls.length);
      var cur = resultEls[activeIdx];
      if (cur && cur.scrollIntoView) cur.scrollIntoView({ block: 'nearest' });
    }
    input.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        if (resultEls.length) { e.preventDefault(); moveActive(e.key === 'ArrowDown' ? 1 : -1); }
        return;
      }
      if (e.key === 'Enter') {
        var q = input.value.trim(); if (!q) return;
        if (activeIdx >= 0 && resultEls[activeIdx]) { e.preventDefault(); resultEls[activeIdx].click(); return; }
        JN.ctx.loadIdx(function (d) {
          if (d && d[q]) { saveQuery(q); location.href = d[q]; }
          else if (resultEls[0]) { e.preventDefault(); resultEls[0].click(); }
          else { render(q); }
        });
      }
    });
    /* 焦点锁定在搜索弹层内（Tab / Shift+Tab 循环） */
    sp.addEventListener('keydown', function (e) {
      if (e.key !== 'Tab') return;
      var sel = 'input,button,a[href],[tabindex]:not([tabindex="-1"])';
      var fs = Array.prototype.slice.call(sp.querySelectorAll(sel)).filter(function (el) {
        return !el.hidden && el.offsetParent !== null && !el.disabled;
      });
      if (!fs.length) return;
      var first = fs[0], last = fs[fs.length - 1], cur = document.activeElement;
      if (e.shiftKey) {
        if (cur === first || !sp.contains(cur)) { e.preventDefault(); last.focus(); }
      } else if (cur === last) { e.preventDefault(); first.focus(); }
    });
    function saveRecent() { try { localStorage.setItem('jn-recent', JSON.stringify(recent.slice(0, 3))); } catch (e) { } }
    function saveQuery(q) { if (q && recent[0] !== q) { recent.unshift(q); saveRecent(); } }
    var SITE_LABELS_SP = { site: '主站', shi: '诗', ci: '词', qu: '曲', xiaoshuo: '小说', shishu: '史书', jingshu: '经书', guwen: '古文', zibu: '诸子', guwenzi: '古文字', gelv: '格律', shangxi: '赏析', chengyu: '成语' };
    function siteKeyOfUrl(url) {
      var u = String(url || '');
      var m = u.match(/^(?:https?:)?\/\/([a-z]+)\.jingnan\.net/i);
      var host = m ? m[1].toLowerCase() : (JN.ctx && JN.ctx.host) || 'site';
      if (host === 'jingnan' || host === 'www') host = 'site';
      return SITE_LABELS_SP[host] ? host : '';
    }
    function siteOfUrl(url) { return SITE_LABELS_SP[siteKeyOfUrl(url)] || ''; }
    /* 把索引键整理成给人看的标题：名句·_史记_ → 《史记》· 名句；名句·李白 → 李白 · 名句；杜甫@ci → 杜甫 */
    function prettyKey(k) {
      var m = String(cleanKey(k)).match(/^(名句|名篇|作者)·(.+)$/);
      if (m) return m[2].replace(/^_(.+)_$/, '《$1》').replace(/_/g, '') + ' · ' + m[1];
      return String(cleanKey(k)).replace(/^_(.+)_$/, '《$1》');
    }
    /* 匹配用：去掉 @site 后缀、名句·/名篇·/作者· 前缀与下划线，让「史记」「李白」也能搜到名句条目 */
    function hay(k) {
      return String(cleanKey(k)).replace(/^(名句|名篇|作者)·/, '').replace(/_/g, '');
    }
    function typeOf(k, url) {
      var ck = String(cleanKey(k)), u = String(url || '');
      if (/^(名句|名篇)/.test(ck)) return ck.indexOf('名篇') === 0 ? '名篇' : '名句';
      if (/^作者·/.test(ck)) return '作者';
      if (/\/authors\//.test(u)) return '作者';
      if (/\/topics\//.test(u)) return '专题';
      return '条目';
    }
    function subOf(k, url) {
      var ck = String(cleanKey(k)), t = typeOf(k, url), site = siteOfUrl(url);
      if (ck.indexOf('名句') === 0 || ck.indexOf('名篇') === 0) return (site ? site + ' · ' : '') + '摘录 · 查看出处';
      var suf = splitSuffix(k)[1];
      return (site ? site + '站 · ' : '') + t + (suf ? ' · 同名键' : '');
    }
    function appendHighlight(parent, text, q) {
      var s = String(text || '');
      var qq = String(q || '');
      if (!qq) { parent.appendChild(document.createTextNode(s)); return; }
      var low = s.toLowerCase(), ql = qq.toLowerCase(), idx = low.indexOf(ql);
      if (idx >= 0) {
        var from = 0;
        while (idx >= 0) {
          if (idx > from) parent.appendChild(document.createTextNode(s.slice(from, idx)));
          var mk = document.createElement('mark'); mk.className = 'sp-hl'; mk.textContent = s.slice(idx, idx + qq.length);
          parent.appendChild(mk);
          from = idx + qq.length;
          idx = low.indexOf(ql, from);
        }
        if (from < s.length) parent.appendChild(document.createTextNode(s.slice(from)));
        return;
      }
      /* 查询经规范化后与原文前缀匹配（比如搜索带/不带标点）：按前缀长度高亮 */
      var qn = normSearch(qq);
      if (qn) {
        var acc = '';
        for (var i = 0; i < s.length; i++) {
          acc += normSearch(s.charAt(i));
          if (acc === qn) {
            var m2 = document.createElement('mark'); m2.className = 'sp-hl'; m2.textContent = s.slice(0, i + 1);
            parent.appendChild(m2);
            if (i + 1 < s.length) parent.appendChild(document.createTextNode(s.slice(i + 1)));
            return;
          }
          if (acc.length >= qn.length || qn.indexOf(acc) !== 0) break;
        }
      }
      parent.appendChild(document.createTextNode(s));
    }
    function noResult(q) {
      var tip = document.createElement('div'); tip.className = 'sp-tip';
      tip.innerHTML = '<b>翻遍了没找到「' + q.replace(/[<>&]/g, '') + '」</b>。索引收录作者、专题、分站专题、名篇、名句与岁时专题；名句需从句子开头输入（如“床前明月光”），暂时不含诗文全文。可以试试更短的关键词，或换个说法：';
      var acts = document.createElement('div'); acts.className = 'sp-actions';
      var sugg = [];
      function addSug(w) { if (w && w.length >= 1 && w !== q && sugg.indexOf(w) < 0) sugg.push(w); }
      if (q && q.length > 1) { addSug(q.slice(0, Math.min(2, q.length - 1))); addSug(q.charAt(0)); }
      ['月', '山', '春', '李白', '杜甫', '清明'].forEach(addSug);
      sugg.slice(0, 7).forEach(function (w) {
        var b = document.createElement('button'); b.type = 'button'; b.textContent = w;
        b.addEventListener('click', function () { input.value = w; render(w); });
        acts.appendChild(b);
      });
      var a1 = document.createElement('a'); a1.href = 'https://jingnan.net/explore.html'; a1.textContent = '打开探索地图 →';
      var a2 = document.createElement('a'); a2.href = 'https://jingnan.net/today.html'; a2.textContent = '今日·岁时记 →';
      var a3 = document.createElement('a'); a3.href = 'https://jingnan.net/index.html'; a3.textContent = '回主站首页 →';
      acts.appendChild(a1); acts.appendChild(a2); acts.appendChild(a3);
      tip.appendChild(acts);
      body.appendChild(tip);
      announce('没有找到结果');
      if (JN.flashMascot) JN.flashMascot('e10-confused', 2200);
    }
    function syncSearchUrl(q) {
      try {
        var u = location.pathname;
        var params = [];
        var qm = location.search.match(/[?&]tab=([012])/);
        if (qm) params.push('tab=' + qm[1]);
        if (q) params.push('q=' + encodeURIComponent(q));
        if (location.hash) u += location.hash;
        history.replaceState(null, '', u + (params.length ? '?' + params.join('&') : ''));
      } catch (e) { }
    }
    function paintResults(q, qn, idx, works, today, quotes) {
      body.innerHTML = '';
      resultEls = []; activeIdx = -1;
      var ql = q.toLowerCase();
      var results = [];
      /* 1) 基础索引（作者 / 专题 / 成语首字 / 名句摘录专题等） */
      Object.keys(idx).forEach(function (k) {
        var ck = cleanKey(k), h = hay(k);
        var lk = ck.toLowerCase(), lh = h.toLowerCase();
        if (lk.indexOf(ql) < 0 && lh.indexOf(ql) < 0) return;
        var bs = lk === ql ? 0 : (lk.indexOf(ql) === 0 ? 1 : 2);
        var prio = bs === 0 ? 0 : (bs === 1 ? 5 : 6);
        results.push({
          prio: prio, len: ck.length + (k.length > ck.length ? 0.2 : 0),
          title: prettyKey(k), href: idx[k], type: typeOf(k, idx[k]), sub: subOf(k, idx[k]), site: siteKeyOfUrl(idx[k])
        });
      });
      /* 2) 名篇（规范化前缀） */
      if (qn) {
        Object.keys(works || {}).forEach(function (k) {
          if (k.indexOf(qn) !== 0) return;
          var v = works[k];
          var p = k === qn ? 1 : 2;
          if (v[1] === '佚名' || v[1] === '') p += 0.1;
          results.push({
            prio: p, len: k.length,
            title: v[0], href: 'https://shangxi.jingnan.net/topics/' + encodeURIComponent(v[2]) + '.html#q=' + encodeURIComponent(k),
            type: '名篇', sub: '名篇 · ' + (v[1] || '佚名') + ' · 赏析', site: 'shangxi'
          });
        });
        /* 3) 岁时专题 */
        Object.keys(today || {}).forEach(function (k) {
          var v = today[k];
          if (!v) return;
          var dn = normSearch(v[0]);
          if (dn.indexOf(qn) < 0 && cleanKey(k).indexOf(q) < 0) return;
          results.push({
            prio: 2.5, len: v[0].length,
            title: v[0], href: v[2], type: '岁时', sub: '岁时 · ' + v[1], site: siteKeyOfUrl(v[2]) || 'site'
          });
        });
        /* 4) 名句（从句子开头匹配，来自按首字分片的补充索引） */
        Object.keys(quotes || {}).forEach(function (k) {
          if (k.indexOf(qn) !== 0) return;
          var v = quotes[k];
          var p = k === qn ? 3 : 4;
          if (v[1] === '佚名' || v[1] === '') p += 0.1;
          var disp = v[0];
          var shown = disp.length > 30 ? disp.slice(0, 28) + '…' : disp;
          results.push({
            prio: p, len: k.length,
            title: shown, full: disp,
            href: 'https://shangxi.jingnan.net/topics/' + encodeURIComponent(v[2]) + '.html#q=' + encodeURIComponent(k),
            type: '名句', sub: '名句 · ' + (v[1] || '佚名') + ' · 赏析', site: 'shangxi'
          });
        });
      }
      results.sort(function (a, b) { return a.prio - b.prio || a.len - b.len || (a.title < b.title ? -1 : (a.title > b.title ? 1 : 0)); });
      /* 去重（按 href） */
      var seen = {}, uniq = [];
      results.forEach(function (r) { if (!seen[r.href]) { seen[r.href] = 1; uniq.push(r); } });
      results = uniq;
      if (!results.length) { lastPaint = null; noResult(q); return; }
      lastPaint = [q, qn, idx, works, today, quotes];
      var allTotal = results.length;
      /* 分站筛选：结果来自多个分站时出现（主站搜索） */
      var siteCounts = {};
      results.forEach(function (r) { if (r.site) siteCounts[r.site] = (siteCounts[r.site] || 0) + 1; });
      var siteKeys = Object.keys(siteCounts).sort(function (a, b) {
        return siteCounts[b] - siteCounts[a] || String(SITE_LABELS_SP[a] || a).localeCompare(String(SITE_LABELS_SP[b] || b), 'zh');
      });
      if (curSite && !siteCounts[curSite]) curSite = '';
      if (curSite) results = results.filter(function (r) { return r.site === curSite; });
      var typeCounts = {};
      results.forEach(function (r) { typeCounts[r.type] = (typeCounts[r.type] || 0) + 1; });
      var types = Object.keys(typeCounts).sort(function (a, b) { return typeCounts[b] - typeCounts[a]; });
      if (curType && !typeCounts[curType]) curType = '';
      if (curType) results = results.filter(function (r) { return r.type === curType; });
      var total = results.length;
      if (!total) {
        var nof = document.createElement('div'); nof.className = 'sp-tip';
        var nb = document.createElement('b'); nb.textContent = '当前筛选下没有结果';
        nof.appendChild(nb);
        nof.appendChild(document.createTextNode('。可以清空分站／类型筛选，看看全部 ' + allTotal + ' 条结果。'));
        var reset = document.createElement('button'); reset.type = 'button'; reset.className = 'sp-chip on'; reset.textContent = '清空筛选';
        reset.addEventListener('click', function () { curSite = ''; curType = ''; showAll = false; if (lastPaint) paintResults.apply(null, lastPaint); });
        nof.appendChild(reset);
        body.appendChild(nof);
        announce('当前筛选下没有结果');
        return;
      }
      var block = document.createElement('div'); block.className = 'sp-block sp-results';
      var mkFilterBar = function(cls, allLabel, items, cur, pick) {
        var fb = document.createElement('div'); fb.className = 'sp-filters ' + cls; fb.setAttribute('role', 'group');
        items.forEach(function (it) {
          var b = document.createElement('button'); b.type = 'button';
          b.className = 'sp-chip' + ((cur || '') === it.val ? ' on' : '');
          b.textContent = it.label;
          b.setAttribute('aria-pressed', (cur || '') === it.val ? 'true' : 'false');
          b.addEventListener('click', function () { pick(it.val); showAll = false; if (lastPaint) paintResults.apply(null, lastPaint); });
          fb.appendChild(b);
        });
        body.appendChild(fb);
      };
      if (siteKeys.length > 1 && (allTotal > 8 || curSite)) {
        var siteItems = [{ val: '', label: '全部分站 ' + allTotal }];
        siteKeys.forEach(function (sk) { siteItems.push({ val: sk, label: (SITE_LABELS_SP[sk] || sk) + ' ' + siteCounts[sk] }); });
        mkFilterBar('sp-filters-site', '全部分站', siteItems, curSite, function (v) { curSite = v; });
      }
      /* 类型筛选条：结果 > 8 且不止一类时出现 */
      if (types.length > 1 && (allTotal > 8 || curType)) {
        var typeItems = [{ val: '', label: '全部类型 ' + results.length }];
        types.forEach(function (t) { typeItems.push({ val: t, label: t + ' ' + typeCounts[t] }); });
        mkFilterBar('sp-filters-type', '全部类型', typeItems, curType, function (v) { curType = v; });
      }
      var limit = showAll ? 500 : 16;
      var shown = Math.min(total, limit);
      results.slice(0, shown).forEach(function (r, i) {
        var a = document.createElement('a'); a.className = 'sp-result'; a.href = r.href; a.dataset.idx = i;
        if (r.full) a.title = r.full;
        var ico = document.createElement('span'); ico.className = 'r-ico'; ico.textContent = r.title.charAt(0) || '·';
        var mid = document.createElement('span'); mid.className = 'r-mid';
        var rt = document.createElement('span'); rt.className = 'r-t'; appendHighlight(rt, r.title, q);
        var rs = document.createElement('span'); rs.className = 'r-s'; rs.textContent = r.sub;
        mid.appendChild(rt); mid.appendChild(document.createElement('br')); mid.appendChild(rs);
        var ty = document.createElement('span'); ty.className = 'r-type r-type-' + r.type; ty.textContent = r.type;
        a.appendChild(ico); a.appendChild(mid); a.appendChild(ty);
        a.addEventListener('mouseenter', function () { setActive(i); });
        a.addEventListener('click', function () { saveQuery(q); });
        block.appendChild(a);
        resultEls.push(a);
      });
      if (total > shown) {
        var more = document.createElement('button'); more.type = 'button'; more.className = 'sp-more';
        more.textContent = '显示全部 ' + total + ' 条（还有 ' + (total - shown) + ' 条）';
        more.addEventListener('click', function () { showAll = true; paintResults.apply(null, lastPaint); });
        block.appendChild(more);
      } else if (showAll && total > 16) {
        var less = document.createElement('button'); less.type = 'button'; less.className = 'sp-more';
        less.textContent = '收起，只看前 16 条'; less.addEventListener('click', function () { showAll = false; paintResults.apply(null, lastPaint); });
        block.appendChild(less);
      }
      body.appendChild(block);
      var flt = [curSite ? (SITE_LABELS_SP[curSite] || curSite) : '', curType || ''].filter(Boolean).join('·');
      announce('找到 ' + allTotal + ' 条结果' + (flt ? '（' + flt + ' ' + total + ' 条）' : '') + '，显示 ' + shown + ' 条');
    }
    function render(q) {
      resultEls = []; activeIdx = -1; curType = ''; curSite = ''; showAll = false; lastPaint = null;
      syncSearchUrl(q);
      if (!q) { renderSeq++; announce(''); body.innerHTML = ''; renderHome(); return; }
      var seq = ++renderSeq;
      body.innerHTML = '<div class="sp-loading">正在翻检…</div>';
      var qn = normSearch(q);
      var idxData = {}, worksData = {}, todayData = {}, quoteData = {};
      var need = 3 + (qn ? 1 : 0), got = 0, fired = false, guard = 0;
      function finish() {
        if (fired) return; fired = true;
        if (guard) clearTimeout(guard);
        if (seq !== renderSeq) return;
        paintResults(q, qn, idxData, worksData, todayData, quoteData);
      }
      function step() { got++; if (got >= need) finish(); }
      // 兜底：即使某个索引脚本迟迟未回调，9 秒后也用已到达的数据先出结果，不把界面卡在加载态
      guard = setTimeout(function () { finish(); }, 9000);
      JN.ctx.loadIdx(function (d) { if (seq !== renderSeq) return; idxData = d || {}; step(); });
      loadWorks(function (w) { if (seq !== renderSeq) return; worksData = w || {}; step(); });
      loadToday(function (t) { if (seq !== renderSeq) return; todayData = t || {}; step(); });
      if (qn) {
        loadQuoteShard(bucketFor(qn), function (qs) { if (seq !== renderSeq) return; quoteData = qs || {}; step(); });
      }
    }
    function renderHome() {
      resultEls = []; activeIdx = -1;
      var frag = document.createDocumentFragment();
      if (recent.length) {
        var b1 = document.createElement('div'); b1.className = 'sp-block';
        b1.innerHTML = '<h3><span>最近搜过</span><button type="button">清空</button></h3>';
        var c1 = document.createElement('div'); c1.className = 'sp-chips';
        recent.forEach(function (r) { var a = document.createElement('a'); a.textContent = r; a.href = '#'; a.addEventListener('click', function (e) { e.preventDefault(); input.value = r; render(r); }); c1.appendChild(a); });
        b1.appendChild(c1);
        b1.querySelector('button').addEventListener('click', function () { recent = []; saveRecent(); renderHome(); });
        frag.appendChild(b1);
      }
      var b2 = document.createElement('div'); b2.className = 'sp-block';
      b2.innerHTML = '<h3><span>大家在找</span></h3>';
      var c2 = document.createElement('div'); c2.className = 'sp-chips';
      hotList.forEach(function (h) { var a = document.createElement('a'); a.textContent = h; a.href = '#'; a.addEventListener('click', function (e) { e.preventDefault(); input.value = h; render(h); }); c2.appendChild(a); });
      b2.appendChild(c2);
      frag.appendChild(b2);
      var tip = document.createElement('div'); tip.className = 'sp-tip';
      tip.innerHTML = '<b>搜索范围说明：</b> 现在可以搜作者、专题、成语首字、名篇、名句（从句子开头输入）与岁时专题，不含诗文全文。输入一个字也行，比如“月”“山”“春”；用 ↑ ↓ 选择，回车直达。';
      frag.appendChild(tip);
      body.innerHTML = '';
      body.appendChild(frag);
    }
    renderHome();
    sp._warm = function () {
      JN.ctx.loadIdx(function () { if (sp.classList.contains('open') && !input.value.trim()) renderHome(); });
      loadWorks(function () { });
      loadToday(function () { });
    };
    document.body.appendChild(sp);
  }

  JN.registry.nav = {
    when: function (ctx) { return !!(document.querySelector('.topbar') || document.querySelector('.bottom-nav')); },
    init: function (ctx) {
      ctx.ready(function () {
        upgradeTopbar(ctx);
        upgradeBottomNav(ctx);
        buildSitesSheet();
        buildAppearanceSheet();
        buildAaSheet();
        buildSearchPage();
        /* URL ?q= 分享/刷新：自动打开搜索结果 */
        try {
          var iqm = location.search.match(/[?&]q=([^&]*)/);
          if (iqm) {
            var iq = decodeURIComponent(iqm[1].replace(/\+/g, ' ')).trim();
            if (iq) setTimeout(function () { openSearch(iq); }, 60);
          }
        } catch (e) { }
        /* 画境缩略图 */
        document.querySelectorAll('#jn-appearance-sheet .skin').forEach(function (b) {
          var img = b.querySelector('img');
          if (img) img.src = JN.painter.ASSET_ROOT + b.dataset.skin + '-' + (document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light') + '.svg';
        });
        /* 断点切换：关闭浮层 */
        window.addEventListener('resize', function () {
          if (!isMobile()) { closeSheet(); closeSearch(); }
        });
        /* Esc 关闭 */
        document.addEventListener('keydown', function (e) {
          if (e.key === 'Escape') { closeSheet(); closeSearch(); }
        });
        /* ⌘K / Ctrl+K：全站唯一搜索入口 → 全屏搜索（原 cmd 裸命令面板已停用，避免双轨冲突） */
        document.addEventListener('keydown', function (e) {
          if ((e.metaKey || e.ctrlKey) && !e.shiftKey && !e.altKey && (e.key === 'k' || e.key === 'K')) {
            var sp = document.getElementById('jn-searchpage');
            if (!sp) return;
            e.preventDefault();
            if (sp.classList.contains('open')) {
              var si = document.getElementById('jn-sp-q');
              if (si) si.focus();
            } else { openSearch(); }
          }
        });
        /* 旧 #q 搜索框：回车优先直达，未命中进全屏搜索 */
        var q = document.getElementById('q');
        if (q) {
          window.doSearch = function () {
            var v = q.value.trim();
            if (!v) return;
            JN.ctx.loadIdx(function (d) {
              if (d[v]) location.href = d[v];
              else { openSearch(); var i = document.getElementById('jn-sp-q'); if (i) { i.value = v; i.dispatchEvent(new Event('input')); } }
            });
          };
        }
        /* 大家在找：快捷词 → 打开全屏搜索并预填 */
        document.querySelectorAll('.hot [data-q]').forEach(function (a) {
          a.addEventListener('click', function (e) { if (a.tagName === 'A') e.preventDefault(); openSearch(a.getAttribute('data-q') || a.textContent.trim()); });
        });
        /* 主题兜底：模板无 toggleTheme 时由本模块提供；__jnTheme 供旧内容页内联脚本调用 */
        if (typeof window.toggleTheme !== 'function') {
          window.toggleTheme = function () { JN.ctx.setTheme(document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark'); ctx.emit('themechange'); };
        }
        window.__jnTheme = function () { ctx.emit('themechange'); };
        /* 暴露给其他模块 */
        window.__jnNav = { openSearch: openSearch, closeSearch: closeSearch, openSheet: openSheet, closeSheet: closeSheet, goHome: goHome, setTab: setTab, openAa: openAa, NAV_ITEMS: NAV_ITEMS };
        window.__jnTradOn = function () { return window.__jnTradState === true; };
        window.__jnTradSet = function (on) { if (JN.trad) JN.trad.setTrad(on, JN.ctx); window.__jnTradState = on; };
        ctx.emit('navready');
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
/* JN.trad — 繁简切换（s2t-data.json 词组优先 + 单字映射；外观/Aa 面板共用） */
(function (JN) {
  'use strict';
  var tradOn = false, s2tMap = null, s2tPhr = [];
  var UI_SEL = '.topbar a,.brand,.menu-panel a,.bottom-nav a,.tab,.hero h1,.hero .sub,.hero .verse,.section h2,.section .lead,.theme-card h3,.theme-card .tag,.footer,.sec-head h2,.sheet-head h2';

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
  function applyTrad() {
    document.querySelectorAll(UI_SEL).forEach(function (el) {
      if (el.dataset.uiOrig === undefined) el.dataset.uiOrig = el.tagName === 'INPUT' ? (el.getAttribute('placeholder') || '') : el.textContent;
      if (el.tagName === 'INPUT') el.setAttribute('placeholder', cv(el.dataset.uiOrig));
      else el.textContent = cv(el.dataset.uiOrig);
    });
  }
  function undoTrad() {
    document.querySelectorAll(UI_SEL).forEach(function (el) {
      if (el.dataset.uiOrig !== undefined) {
        if (el.tagName === 'INPUT') el.setAttribute('placeholder', el.dataset.uiOrig);
        else el.textContent = el.dataset.uiOrig;
      }
    });
  }
  function setTrad(on, ctx, persist) {
    if (on) { loadS2T(ctx).then(function () { tradOn = true; applyTrad(); }); }
    else { tradOn = false; undoTrad(); }
    if (persist !== false) {
      if (JN.prefs) JN.prefs.set('trad', on ? '1' : '0');
      else { try { localStorage.setItem('jnnz-trad', on ? '1' : '0'); } catch (e) { } }
    }
    window.__jnTradState = on;
    document.querySelectorAll('[data-trad]').forEach(function (b) { b.textContent = on ? '简体' : '繁体'; });
  }

  JN.trad = { cv: cv, setTrad: function (on, ctx) { setTrad(on, ctx, true); } };
  JN.registry.trad = {
    when: function (ctx) { return true; },
    init: function (ctx) {
      ctx.ready(function () {
        var on = false;
        if (JN.prefs) on = JN.prefs.get('trad') === true;
        else { try { on = localStorage.getItem('jnnz-trad') === '1'; } catch (e) { } }
        if (on) setTrad(true, ctx, false);
      });
    }
  };
})(window.JN = window.JN || {});

/* ==== module: font ==== */
/* JN.font — 字号调节（外观/Aa 面板三档；v3.0 起经 JN.prefs 跨子域同步，localStorage 镜像 jnnz-font）
   注意：初始化只读不写；只有按钮点击（nav.js 调 JN.prefs.set('font', step)）才落盘。 */
(function (JN) {
  'use strict';
  var fontStep = 1;
  if (JN.prefs) {
    fontStep = JN.prefs.get('font') || 1;
  } else {
    try { fontStep = parseInt(localStorage.getItem('jnnz-font') || '1', 10) || 1; } catch (e) { }
  }

  function applyFont() {
    document.documentElement.style.setProperty('--jn-font-scale', String(1 + (fontStep - 1) * 0.12));
    document.querySelectorAll('.fs-row button').forEach(function (x) { x.classList.toggle('on', parseInt(x.dataset.step, 10) === fontStep); });
  }
  window.__jnApplyFont = function () { fontStep = window.__jnFontStep || fontStep; applyFont(); };
  window.__jnFontStep = fontStep;

  JN.registry.font = {
    when: function (ctx) { return true; },
    init: function (ctx) {
      ctx.ready(function () {
        applyFont();
        document.querySelectorAll('.fs-row button').forEach(function (b) {
          b.addEventListener('click', function () {
            fontStep = parseInt(b.dataset.step, 10) || 1;
            window.__jnFontStep = fontStep;
            if (JN.prefs) JN.prefs.set('font', fontStep);
            else { try { localStorage.setItem('jnnz-font', String(fontStep)); } catch (e) { } }
            applyFont();
          });
        });
      });
    }
  };
})(window.JN = window.JN || {});
/* ==== module: mode ==== */
/* JN.mode — 沉浸阅读模式（隐藏一切导航；下滑 80px 或点顶部 8px 恢复；Escape 退出） */
(function (JN) {
  'use strict';
  var modeOn = false;
  var totalDown = 0;
  var lastY = 0;

  function setMode(on) {
    if (modeOn === on) return;
    /* 进出阅读模式保持阅读位置（按滚动比例还原），不再一进就跳回页首 */
    var doc = document.documentElement;
    var max0 = Math.max(1, doc.scrollHeight - window.innerHeight);
    var ratio = window.scrollY / max0;
    modeOn = on;
    document.body.classList.toggle('jn-reading', on);
    var max1 = Math.max(1, doc.scrollHeight - window.innerHeight);
    totalDown = 0;
    /* html 有 scroll-behavior:smooth，这里必须瞬时定位，否则平滑滚动会被当成"下滑"立刻退出 */
    var prevSB = doc.style.scrollBehavior;
    doc.style.scrollBehavior = 'auto';
    window.scrollTo(0, Math.round(ratio * max1));
    doc.style.scrollBehavior = prevSB;
    lastY = window.scrollY;
  }

  JN.registry.mode = {
    when: function (ctx) { return ctx.isContent(); },
    init: function (ctx) {
      ctx.ready(function () {
        /* 顶栏按钮已由 nav 壳层处理；本模块只保留键盘与滚动恢复 */
        document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && modeOn) setMode(false); });
        window.addEventListener('scroll', function () {
          if (!modeOn) return;
          var y = window.scrollY;
          if (y > lastY) totalDown += y - lastY;
          lastY = y;
          if (totalDown > 80) setMode(false);
        }, { passive: true });
        /* 顶部 8px 区域恢复 */
        document.addEventListener('mousemove', function (e) {
          if (modeOn && e.clientY <= 8) setMode(false);
        });
        window.__jnSetMode = setMode;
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
/* JN.toc — 内容页页内目录（≥1280 左侧吸顶；窄屏由顶栏「目录」按钮唤起面板；滚动联动高亮）
   大专题页最多 500 条：目录只列前 60 条并提示总数，避免面板过长 */
(function (JN) {
  'use strict';
  JN.registry.toc = {
    when: function (ctx) { return ctx.isContent(); },
    init: function (ctx) {
      ctx.ready(function () {
        var items = document.querySelectorAll('.item'); if (!items.length) return;
        var toc = document.createElement('nav'); toc.className = 'jn-toc';
        toc.setAttribute('aria-label', '页内目录');
        toc.innerHTML = '<div class="jn-toc-hd">目录<span class="jn-toc-x">收起</span></div><div class="jn-toc-list"></div>';
        var list = toc.querySelector('.jn-toc-list');
        var links = [], MAX = 60;
        items.forEach(function (it, i) {
          if (links.length >= MAX) return;
          var h = it.querySelector('h2'); if (!h) return;
          var a = document.createElement('a'); a.href = '#jn-i' + i;
          var title = h.textContent.trim();
          a.textContent = title.slice(0, 18); a.title = title;
          list.appendChild(a);
          links.push({ a: a, idx: i });
        });
        if (!links.length) return;
        if (items.length > MAX) {
          var more = document.createElement('div'); more.className = 'jn-toc-more';
          more.textContent = '…… 本页共 ' + items.length + ' 条，目录只列前 ' + MAX + ' 条';
          list.appendChild(more);
        }
        document.body.appendChild(toc);
        document.documentElement.classList.add('jn-has-toc');
        toc.querySelector('.jn-toc-x').addEventListener('click', function (e) { e.stopPropagation(); toc.classList.remove('open'); });
        toc.querySelector('.jn-toc-hd').addEventListener('click', function () {
          if (!matchMedia('(min-width:1280px)').matches) toc.classList.remove('open');
        });
        function mark(pos) {
          links.forEach(function (l, j) { l.a.classList.toggle('on', j === pos); });
        }
        function go(i) {
          if (i < 0 || i >= items.length) return;
          items[i].scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
        var obs = new IntersectionObserver(function (es) {
          es.forEach(function (en) {
            if (!en.isIntersecting) return;
            var i = Array.prototype.indexOf.call(items, en.target);
            for (var j = 0; j < links.length; j++) { if (links[j].idx === i) { mark(j); break; } }
          });
        }, { rootMargin: '-30% 0px -60% 0px' });
        links.forEach(function (l) { obs.observe(items[l.idx]); });
        links.forEach(function (l, j) {
          l.a.addEventListener('click', function (e) {
            e.preventDefault(); go(l.idx);
            if (!matchMedia('(min-width:1280px)').matches) toc.classList.remove('open');
          });
        });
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

/* ==== module: home ==== */
/* JN.home — 首页增强（童笺 v2）：今日一条 bento（大卡诗笺 + 今日成语 + 随便翻翻）+ 随便看看
   索引懒加载：首屏 0 索引请求，滚动到「随便看看」附近或点击随机类按钮才加载 search-index.js */
(function (JN) {
  'use strict';

  var SITE_LABEL = { site: '主站', shi: '诗', ci: '词', qu: '曲', xiaoshuo: '小说', shishu: '史书', jingshu: '经书', guwen: '古文', zibu: '诸子', guwenzi: '古文字', gelv: '格律', shangxi: '赏析', chengyu: '成语' };

  function absUrl(u) {
    if (!u) return '#';
    if (/^https?:/i.test(u)) return u;
    return JN.ctx.ROOT + String(u).replace(/^\//, '');
  }
  function hostLabel(u) {
    var m = String(u || '').match(/https?:\/\/([a-z]+)\.jingnan\.net/);
    if (m) return SITE_LABEL[m[1]] || m[1];
    if (JN.ctx.host !== 'site') return SITE_LABEL[JN.ctx.host] || '';
    return '';
  }
  function dayOfYear() {
    var now = new Date();
    return Math.floor((Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) - Date.UTC(now.getFullYear(), 0, 0)) / 86400000);
  }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]; }); }

  var daily = [], dailyIdx = 0;

  function renderFeature(it) {
    var el = document.getElementById('jn-feature');
    if (!el || !it) return;
    var url = absUrl(it.url);
    var label = hostLabel(url) || hostLabel(it.url);
    var raw = String(it.title || '');
    var title = raw.length > 28 ? raw.slice(0, 28) + '…' : raw;
    var long = title.length > 16 ? ' long' : '';
    el.innerHTML = '<div class="f-top"><span class="pill-tag">今日一条</span>' + (label ? '<span class="f-src">' + esc(label) + '</span>' : '') + '</div>' +
      '<div class="poem' + long + '"><a href="' + esc(url) + '" title="' + esc(raw) + '">' + esc(title) + '</a><small>点开读全文</small></div>' +
      '<div class="f-foot"><span class="who">每天一条，随手翻翻也有收获</span>' +
      '<a class="btn primary" href="' + esc(url) + '">读全篇 <span class="arrow">→</span></a></div>';
  }

  /* 今日一条（daily.json，UTC 固定算法，同日同条目） */
  function todayCard() {
    var el = document.getElementById('jn-feature');
    if (!el) return;
    fetch('daily.json').then(function (r) { return r.json(); }).then(function (d) {
      if (!d || !d.length) { el.innerHTML = '<div class="f-top"><span class="pill-tag">今日一条</span></div><div class="poem">今天先歇一歇<small>去十二站里翻翻看</small></div><div class="f-foot"><span class="who">每天一条</span></div>'; return; }
      daily = d; dailyIdx = dayOfYear() % d.length;
      renderFeature(d[dailyIdx]);
    }).catch(function () {
      el.innerHTML = '<div class="f-top"><span class="pill-tag">今日一条</span></div><div class="poem">这回没连上<small>再试一次，或者先去十二站逛逛</small></div><div class="f-foot"><span class="who">每天一条</span></div>';
    });
  }

  /* 换一条：首页内就地换当日诗笺（不跳走）；没带首页大卡时退回随机直达 */
  function luckBtns() {
    document.querySelectorAll('.jn-luck').forEach(function (b) {
      if (b.dataset.jnLuck) return;
      b.dataset.jnLuck = '1';
      b.addEventListener('click', function () {
        if (JN.flashMascot) JN.flashMascot('e09-surprise', 1500);
        if (daily.length > 1 && document.getElementById('jn-feature')) {
          var next = dailyIdx;
          while (next === dailyIdx) next = Math.floor(Math.random() * daily.length);
          dailyIdx = next;
          renderFeature(daily[dailyIdx]);
          return;
        }
        JN.ctx.loadIdx(function (d) {
          var keys = Object.keys(d);
          if (keys.length) location.href = d[keys[Math.floor(Math.random() * keys.length)]];
        });
      });
    });
  }

  /* 今日成语（跨站取成语站 daily.json；本地走同源相对路径） */
  function sideIdiom() {
    var card = document.getElementById('jn-side-idiom');
    if (!card) return;
    var h = location.hostname || '';
    var local = /^(localhost|127\.0\.0\.1|\[::1\]|)$/.test(h) || /\/(site|site-[a-z]+)\//.test(location.pathname);
    var mapped = location.protocol === 'http:' && /(^|\.)jingnan\.net$/.test(h);
    var base = local ? JN.ctx.ROOT.replace(/\/$/, '').replace(/\/[^\/]+$/, '/site-chengyu/')
      : (mapped ? 'http://chengyu.jingnan.net' + (location.port ? ':' + location.port : '') + '/' : 'https://chengyu.jingnan.net/');
    fetch(base + 'daily.json').then(function (r) { return r.json(); }).then(function (d) {
      if (!d || !d.length) return;
      var it = d[dayOfYear() % d.length];
      var url = /^https?:/i.test(it.url) ? it.url : base + String(it.url).replace(/^\//, '');
      card.querySelector('h3').textContent = String(it.title || '').slice(0, 12);
      card.querySelector('.sc-desc').textContent = '成语典故 · 一天识一个';
      card.href = url;
    }).catch(function () {
      card.querySelector('h3').textContent = '成语典故';
      card.querySelector('.sc-desc').textContent = '去成语分站翻翻';
      card.href = base;
    });
  }

  /* 随便翻翻：不开索引也能点——点击时懒加载索引后随机直达 */
  function sideLuck() {
    var card = document.getElementById('jn-side-luck');
    if (!card) return;
    card.addEventListener('click', function (e) {
      e.preventDefault();
      if (JN.flashMascot) JN.flashMascot('e09-surprise', 1500);
      JN.ctx.loadIdx(function (d) {
        var keys = Object.keys(d);
        if (!keys.length) { location.href = 'explore.html'; return; }
        location.href = d[keys[Math.floor(Math.random() * keys.length)]];
      });
    });
  }

  /* 随便看看：随机 3 条（索引含名句键时优先名句；滚动到附近才加载索引） */
  var picked = [];
  function randomQuotes() {
    var grid = document.getElementById('jn-random-grid');
    if (!grid) return;
    function pickPool(keys, d) {
      var g = function (re) { return keys.filter(function (k) { return re.test(k); }); };
      var p = g(/^名句·/); if (p.length >= 3) return p;
      p = g(/^名篇·/); if (p.length >= 3) return p;
      p = g(/^名句·|^名篇·/); if (p.length >= 3) return p;
      p = keys.filter(function (k) { return /^topics\//.test(d[k]); }); if (p.length >= 3) return p;
      return keys;
    }
    function niceKey(k) {
      var m = k.match(/^(名句|名篇)·(.+)$/);
      if (m) return m[2].replace(/^_(.+)_$/, '《$1》').replace(/_/g, '') + ' · ' + m[1];
      return String(k).replace(/^_(.+)_$/, '《$1》');
    }
    JN.ctx.loadIdx(function (d) {
      var keys = Object.keys(d);
      if (!keys.length) {
        grid.innerHTML = '<p class="ex-empty">索引走神了，先看看上面的十二站。</p>';
        return;
      }
      var pool = pickPool(keys, d);
      var picks = [], tries = 0;
      while (picks.length < Math.min(3, pool.length) && tries < 60) {
        tries++;
        var k = pool[Math.floor(Math.random() * pool.length)];
        if (picks.indexOf(k) < 0 && picked.indexOf(k) < 0) picks.push(k);
      }
      if (picks.length < 3) picks = picks.concat(picked.slice(0, 3 - picks.length));
      picked = picks;
      grid.innerHTML = '';
      picks.forEach(function (k) {
        var c = document.createElement('article'); c.className = 'card quote-card';
        var txt = niceKey(k);
        c.innerHTML = '<div class="q-txt">' + esc(txt) + '</div><div class="q-src"><span>点开看出处</span><a href="' + esc(d[k]) + '">看原文 <span class="arrow">→</span></a></div>';
        grid.appendChild(c);
      });
    });
  }

  function lazyRandom() {
    var sec = document.getElementById('random');
    var again = document.querySelector('#random .sec-more');
    if (again) again.addEventListener('click', function (e) {
      e.preventDefault();
      if (JN.flashMascot) JN.flashMascot('e09-surprise', 1500);
      var g = document.getElementById('jn-random-grid'); if (g) g.innerHTML = '';
      randomQuotes();
    });
    if (!sec || !('IntersectionObserver' in window)) { randomQuotes(); return; }
    var obs = new IntersectionObserver(function (es) {
      es.forEach(function (en) { if (en.isIntersecting) { obs.disconnect(); randomQuotes(); } });
    }, { rootMargin: '240px' });
    obs.observe(sec);
  }

  JN.registry.home = {
    when: function (ctx) { return ctx.isHome(); },
    init: function (ctx) {
      ctx.ready(function () {
        todayCard();
        luckBtns();
        sideIdiom();
        sideLuck();
        lazyRandom();
      });
    }
  };
})(window.JN = window.JN || {});
/* ==== module: season ==== */
/* JN.season — v3.0「今日·岁时记」前端水合：
   - 首页 #season：按客户端日期显示 当前/今日节气、今日/下一个传统节日、历史上的今天
   - today.html：#jn-today-live 今日历书卡 + #jn-year-cal 当年岁时历
   - 数据：v5.0 起按需读取 today/meta.json + today/cal/YYYY.json（只取当年/次年，约 30KB）；失败则保留静态骨架并给出提示 */
(function (JN) {
  'use strict';

  var CERT = { doc: '确载', tradition: '传统', approx: '约略' };
  var MONTH_DAYS = null;

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c];
    });
  }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function keyOf(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function mmdd(d) { return pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function shortDate(d) { return d.getFullYear() + ' 年 ' + (d.getMonth() + 1) + ' 月 ' + d.getDate() + ' 日'; }
  function dayDiff(a, b) {
    var t = function (d) { return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()); };
    return Math.round((t(b) - t(a)) / 86400000);
  }
  function parseC(v) {
    if (Array.isArray(v)) return v;
    return String(v == null ? '' : v).split('|');
  }
  function specialOf(data, name) {
    if (!data || !data.specials || !name) return null;
    var ts = data.specials.terms || [], fs = data.specials.festivals || [];
    var i;
    for (i = 0; i < ts.length; i++) if (ts[i].id === name) return ts[i];
    for (i = 0; i < fs.length; i++) if (fs[i].id === name) return fs[i];
    return null;
  }
  function dayLink(rel) {
    if (JN.ctx && JN.ctx.shared) return JN.ctx.shared(rel);
    return 'https://jingnan.net/' + String(rel).replace(/^\//, '');
  }
  /* 在 calendar 中从 idx 起向前/向后找第一个有 term/festival 的日期 */
  function findAround(keys, cal, idx, field, dir) {
    var i = idx + dir;
    while (i >= 0 && i < keys.length) {
      var p = parseC(cal[keys[i]]);
      if (p[field === 'term' ? 0 : 1]) return { key: keys[i], name: p[field === 'term' ? 0 : 1] };
      i += dir;
    }
    return null;
  }
  function nearestTerm(keys, cal, idx) {
    var p = parseC(cal[keys[idx]]);
    if (p[0]) return { name: p[0], exact: true, daysToNext: 0, nextName: '' };
    var prev = findAround(keys, cal, idx, 'term', -1);
    var next = findAround(keys, cal, idx, 'term', 1);
    var dnext = next ? dayDiff(new Date(keys[idx] + 'T00:00:00'), new Date(next.key + 'T00:00:00')) : null;
    return { name: prev ? prev.name : (next ? next.name : ''), exact: false, daysToNext: dnext, nextName: next ? next.name : '' };
  }
  function nearestFestival(keys, cal, idx) {
    var p = parseC(cal[keys[idx]]);
    if (p[1]) return { name: p[1], exact: true, days: 0 };
    var next = findAround(keys, cal, idx, 'festival', 1);
    if (!next) return { name: '', exact: false, days: null };
    var d = dayDiff(new Date(keys[idx] + 'T00:00:00'), new Date(next.key + 'T00:00:00'));
    return { name: next.name, exact: false, days: d, key: next.key };
  }
  function hydHome(data) {
    var termCard = document.getElementById('jn-season-term');
    var festCard = document.getElementById('jn-season-fest');
    var histCard = document.getElementById('jn-season-history');
    if (!termCard || !festCard || !histCard) return;
    var now = new Date();
    var k = keyOf(now), md = mmdd(now);
    var cal = (data && data.calendar) || {};
    var keys = Object.keys(cal).sort();
    var idx = keys.indexOf(k);
    var p = idx >= 0 ? parseC(cal[k]) : ['', '', '', ''];
    /* 节气卡 */
    if (idx >= 0) {
      var t = nearestTerm(keys, cal, idx);
      var tspec = specialOf(data, t.name);
      var h3 = termCard.querySelector('h3'), sub = termCard.querySelector('.season-sub');
      var desc = termCard.querySelector('.season-desc'), line = termCard.querySelector('.season-line');
      var foot = termCard.querySelector('.season-foot span');
      h3.textContent = t.name || '今日无节气';
      sub.textContent = t.exact ? '今日交节气' : ('当令节气' + (t.daysToNext !== null ? ' · 距' + t.nextName + ' ' + t.daysToNext + ' 天' : ''));
      desc.textContent = tspec ? tspec.summary : '四时有序，顺着节气读书。';
      line.textContent = tspec && tspec.poem && tspec.poem.paragraphs ? tspec.poem.paragraphs[0] : '';
      foot.textContent = tspec ? '读' + t.name + '节气' : '查看岁时记';
      if (t.name) termCard.href = dayLink('today/' + encodeURIComponent(t.name) + '.html');
    }
    /* 节日卡 */
    if (idx >= 0) {
      var f = nearestFestival(keys, cal, idx);
      var fspec = specialOf(data, f.name);
      var fh3 = festCard.querySelector('h3'), fsub = festCard.querySelector('.season-sub');
      var fdesc = festCard.querySelector('.season-desc'), fline = festCard.querySelector('.season-line');
      var ffoot = festCard.querySelector('.season-foot span');
      if (f.name) {
        fh3.textContent = f.name;
        fsub.textContent = f.exact ? '今日过节' : ('下一个节日 · 还有 ' + f.days + ' 天');
        fdesc.textContent = fspec ? fspec.summary : '岁时节令，代代相传。';
        fline.textContent = fspec && fspec.poem && fspec.poem.paragraphs ? fspec.poem.paragraphs[0] : '';
        ffoot.textContent = fspec ? '读' + f.name + '节日' : '查看岁时记';
        festCard.href = dayLink('today/' + encodeURIComponent(f.name) + '.html');
      } else {
        fh3.textContent = '岁时节令';
        fsub.textContent = '查看传统节日';
      }
    }
    /* 历史上的今天 */
    var hist = (data && data.history) || {};
    var arr = hist[md] || [];
    var hdesc = histCard.querySelector('.season-desc');
    if (arr.length) {
      var e = arr[0];
      hdesc.innerHTML = '<b>' + esc(e.year) + ' 年 · ' + esc(e.title) + '</b>' + esc(e.text);
      var more = histCard.querySelector('.season-foot a');
      if (more) {
        var r0 = (e.related && e.related.length) ? e.related[0] : null;
        more.textContent = r0 ? ('顺着读：' + r0.label + ' →') : '去站内搜相关条目 →';
        more.href = e.link || e.search || (dayLink('index.html') + '?q=' + encodeURIComponent(e.title || ''));
        if (r0 && r0.href) more.href = r0.href;
      }
    } else {
      hdesc.textContent = '今天暂时没有收录到条目，去岁时记总览翻翻别的日子。';
    }
  }
  function hydToday(data) {
    var live = document.getElementById('jn-today-live');
    if (!live) return;
    var now = new Date();
    var k = keyOf(now);
    var cal = (data && data.calendar) || {};
    var p = cal[k] ? parseC(cal[k]) : ['', '', '', ''];
    var phtml = '<div class="today-live-in"><div class="today-live-kicker">TODAY · 今日</div>' +
      '<div class="today-live-date">' + esc(shortDate(now)) + '</div>' +
      '<div class="today-live-meta">' + (p[2] ? esc(p[2]) + ' · ' + esc(p[3]) : '今日历书') + '</div>';
    if (k < '2025-01-01' || k > '2050-12-31') {
      phtml += '<p class="today-live-note">历书数据覆盖 2025–2050 年，当前日期超出范围时可先浏览下方节气与节日专题。</p></div>';
      live.innerHTML = phtml;
      return;
    }
    var keys = Object.keys(cal).sort();
    var idx = keys.indexOf(k);
    if (idx < 0) { live.innerHTML = phtml + '</div>'; return; }
    var t = nearestTerm(keys, cal, idx);
    var f = nearestFestival(keys, cal, idx);
    var md = mmdd(now), arr = ((data && data.history) || {})[md] || [];
    phtml += '<div class="today-live-now">';
    if (t.name) {
      var tdesc = t.exact ? '今日交节气' : ('当令 · 距' + t.nextName + ' ' + t.daysToNext + ' 天');
      phtml += '<a class="tl-item" href="today/' + esc(encodeURIComponent(t.name)) + '.html"><span class="tl-k">' +
        (t.exact ? '今日节气' : '当令节气') + '</span><span class="tl-v">' + esc(t.name) + '</span><span class="tl-d">' + esc(tdesc) + '</span></a>';
    }
    if (f.name) {
      var fdesc2 = f.exact ? '今日过节' : ('还有 ' + f.days + ' 天');
      phtml += '<a class="tl-item" href="today/' + esc(encodeURIComponent(f.name)) + '.html"><span class="tl-k">' +
        (f.exact ? '今日节日' : '下一个节日') + '</span><span class="tl-v">' + esc(f.name) + '</span><span class="tl-d">' + esc(fdesc2) + '</span></a>';
    }
    phtml += '<a class="tl-item" href="#h-' + md + '"><span class="tl-k">历史上的今天</span><span class="tl-v">' +
      (arr.length ? esc(arr[0].year + ' · ' + arr[0].title) : '翻翻旧事') + '</span><span class="tl-d">' +
      (arr.length ? esc(arr[0].certainty && CERT[arr[0].certainty] || '') + ' · 点击看今日条目' : '今天暂无条目，去历史列表看看') + '</span></a>';
    phtml += '</div></div>';
    live.innerHTML = phtml;
    var jump = document.getElementById('jn-hist-today');
    if (jump) jump.setAttribute('href', '#h-' + md);
  }
  function hydYearCal(data) {
    var cal = (data && data.calendar) || {};
    var box = document.getElementById('jn-year-cal');
    var label = document.getElementById('jn-year-label');
    if (!box) return;
    var y = new Date().getFullYear();
    var items = [], keys = Object.keys(cal).sort();
    for (var i = 0; i < keys.length; i++) {
      if (keys[i].indexOf(y + '-') !== 0) continue;
      var p = parseC(cal[keys[i]]);
      if (!p[0] && !p[1]) continue;
      items.push({ k: keys[i], t: p[0], f: p[1] });
    }
    if (!items.length) return;
    box.innerHTML = items.map(function (it) {
      var name = it.t || it.f, kind = it.t ? '节气' : '节日';
      return '<a class="today-cal-item" href="today/' + esc(encodeURIComponent(name)) + '.html"><span class="today-cal-date">' +
        esc(it.k.slice(5).replace('-', '/')) + '</span><span class="today-cal-name">' + esc(name) +
        '</span><span class="today-cal-kind">' + kind + '</span></a>';
    }).join('');
    if (label) label.textContent = y + ' 年 · 节气与节日';
  }
  function load(cb) {
    try {
      var now = new Date();
      var y = now.getFullYear();
      var mm = pad(now.getMonth() + 1);
      var dataUrl = function (rel) { return typeof dayLink === 'function' ? dayLink(rel) : rel; };
      var spUrl = dataUrl('today/specials.json');
      var hmUrl = dataUrl('today/history/' + mm + '.json');
      var calUrl = function (yy) { return dataUrl('today/cal/' + yy + '.json'); };
      var metaUrl = dataUrl('today/meta.json');
      var getJson = function (u) { return fetch(u).then(function (r) { if (!r.ok) throw new Error('http ' + r.status); return r.json(); }); };
      /* v6.0：specials 精简包 + 当月历史 + 当年/次年历书；全部失败再退回旧 meta/today.json */
      Promise.all([getJson(spUrl), getJson(hmUrl), getJson(calUrl(y)).catch(function () { return {}; }),
                   getJson(calUrl(y + 1)).catch(function () { return {}; })]).then(function (res) {
        var sp = res[0] || {}, hm = res[1] || {}, cal = {};
        [res[2] || {}, res[3] || {}].forEach(function (part) { Object.keys(part).forEach(function (k) { cal[k] = part[k]; }); });
        cb({ generated: sp.generated, years: sp.years, specials: sp.specials, history: hm, calendar: cal });
      }).catch(function () {
        getJson(metaUrl).then(function (meta) {
          var cal = {};
          return Promise.all([getJson(calUrl(y)).catch(function () { return {}; }),
                              getJson(calUrl(y + 1)).catch(function () { return {}; })]).then(function (parts) {
            parts.forEach(function (part) { Object.keys(part || {}).forEach(function (k) { cal[k] = part[k]; }); });
            return { generated: meta.generated, years: meta.years, specials: meta.specials, history: meta.history, calendar: cal };
          });
        }).catch(function () {
          var fallback = dataUrl('today/today.json');
          fetch(fallback).then(function (r) { if (!r.ok) throw new Error('http'); return r.json(); }).then(cb).catch(function () { cb(null); });
        });
      });
    } catch (e) { cb(null); }
  }
  function init() {
    if (!document.getElementById('jn-season-grid') && !document.getElementById('jn-today-live')) return;
    load(function (data) {
      try {
        if (data) {
          hydHome(data);
          hydToday(data);
          hydYearCal(data);
          return;
        }
      } catch (e) {
        if (window.console && console.error) console.error('[JN:season]', e);
      }
      var tip = document.querySelector('#jn-season-term .season-desc');
      if (tip && !data) {
        var el = document.querySelector('#jn-season-term h3');
        if (el) el.textContent = '历书没翻到';
      }
      var note = document.querySelector('.today-live-note');
      if (note && !data) note.textContent = '历书数据暂未载入，下方节气与节日专题仍可照常阅读。';
    });
  }
  JN.registry.season = {
    when: function (ctx) { return !!(document.getElementById('jn-season-grid') || document.getElementById('jn-today-live')); },
    init: function (ctx) { ctx.ready(function () { init(); }); }
  };
})(window.JN = window.JN || {});
/* ==== module: explore ==== */
/* JN.explore — 探索地图 v6：数据分片按需加载（explore-data-0/1/2.js）+ 分站筛选 chips + 每页 50 行
   - 首屏 HTML 仅含前 50 行静态兜底，列表数据与 DOM 渲染解耦（主站首屏不再输出 12,000 行）
   - URL 参数：?tab=0/1/2&q=关键词&site=分站键
   - 首字索引条最多渲染 160 个按钮（超过时提示用筛选框） */
(function (JN) {
  'use strict';
  var SITE_LABELS = {
    site: '主站', shi: '诗', ci: '词', qu: '曲', xiaoshuo: '小说', shishu: '史书', jingshu: '经书',
    guwen: '古文', zibu: '子部', guwenzi: '古文字', gelv: '格律', shangxi: '赏析', chengyu: '成语'
  };

  function fmt(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }

  function initExplore(ctx) {
    var tabs = Array.prototype.slice.call(document.querySelectorAll('.ex-tab'));
    var panels = Array.prototype.slice.call(document.querySelectorAll('.ex-panel'));
    if (!tabs.length || !panels.length) return;
    var bar = document.getElementById('ex-indexbar');
    var qInput = document.getElementById('ex-q');
    var qClear = document.getElementById('ex-q-clear');
    var exCount = document.getElementById('ex-count');
    var sitesBar = document.getElementById('ex-sites');
    var PAGE = 50;
    var MAXB = 160;
    var state = panels.map(function () {
      return { rows: null, labels: null, filter: '', query: '', site: '', shown: PAGE, loading: false, cbs: [] };
    });
    var cur = 0;

    function setRows(i, arr) {
      var st = state[i];
      st.rows = (arr || []).filter(function (r) { return r && r[0] && r[1]; });
      st.labels = st.rows.map(function (r) { return String(r[1] || '').trim(); });
      var nEl = tabs[i] ? tabs[i].querySelector('.ex-n') : null;
      if (nEl) nEl.textContent = fmt(st.rows.length);
    }

    function loadData(i, cb) {
      var st = state[i];
      if (st.rows) { cb(); return; }
      if (window.JN_EXPLORE_DATA && window.JN_EXPLORE_DATA[i]) {
        setRows(i, window.JN_EXPLORE_DATA[i]);
        cb();
        return;
      }
      st.cbs.push(cb);
      if (st.loading) return;
      st.loading = true;
      var s = document.createElement('script');
      s.src = 'explore-data-' + i + '.js';
      s.async = true;
      s.onload = function () {
        st.loading = false;
        if (window.JN_EXPLORE_DATA && window.JN_EXPLORE_DATA[i]) setRows(i, window.JN_EXPLORE_DATA[i]);
        else st.failed = true;
        var cbs = st.cbs; st.cbs = [];
        cbs.forEach(function (f) { try { f(); } catch (e) { } });
      };
      s.onerror = function () {
        st.loading = false;
        st.failed = true;
        var cbs = st.cbs; st.cbs = [];
        cbs.forEach(function (f) { try { f(); } catch (e) { } });
      };
      document.head.appendChild(s);
    }

    function firstCharOf(label) {
      var t = (label || '').trim();
      return t ? t.charAt(0).toUpperCase() : '#';
    }
    function rowSite(r) { return r && r[2] ? r[2] : 'site'; }

    function applyFilters(st) {
      var out = [];
      var qq = (st.query || '').toLowerCase();
      var c = st.filter;
      var sf = st.site;
      for (var i = 0; i < st.rows.length; i++) {
        var r = st.rows[i];
        if (sf && rowSite(r) !== sf) continue;
        var lab = st.labels[i];
        if (c && firstCharOf(lab) !== c) continue;
        if (qq && lab.toLowerCase().indexOf(qq) < 0) continue;
        out.push(r);
      }
      return out;
    }

    function buildSites() {
      if (!sitesBar) return;
      var st = state[cur];
      sitesBar.innerHTML = '';
      if (!st.rows) { sitesBar.hidden = true; return; }
      var counts = {}, list = [];
      st.rows.forEach(function (r) {
        var sk = rowSite(r);
        if (!counts[sk]) { counts[sk] = 0; list.push(sk); }
        counts[sk]++;
      });
      if (list.length <= 1) { sitesBar.hidden = true; return; }
      sitesBar.hidden = false;
      function chip(key, text) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'ex-site' + (st.site === key ? ' on' : '');
        b.textContent = text;
        b.setAttribute('aria-pressed', st.site === key ? 'true' : 'false');
        b.addEventListener('click', function () { setSite(key); });
        sitesBar.appendChild(b);
      }
      chip('', '全部 ' + fmt(st.rows.length));
      list.forEach(function (sk) { chip(sk, (SITE_LABELS[sk] || sk) + ' ' + fmt(counts[sk])); });
    }

    function buildIndex() {
      if (!bar) return;
      var st = state[cur];
      bar.innerHTML = '';
      if (!st.rows) return;
      var qq = (st.query || '').toLowerCase();
      var seen = {}, chars = [];
      st.rows.forEach(function (r, idx) {
        if (st.site && rowSite(r) !== st.site) return;
        var lab = st.labels[idx];
        if (qq && lab.toLowerCase().indexOf(qq) < 0) return;
        var c = firstCharOf(lab);
        if (!seen[c]) { seen[c] = 1; chars.push(c); }
      });
      var all = document.createElement('button');
      all.type = 'button'; all.className = 'ex-idx' + (st.filter === '' ? ' on' : ''); all.textContent = '全部';
      all.setAttribute('aria-pressed', st.filter === '' ? 'true' : 'false');
      all.addEventListener('click', function () { setFilter(''); });
      bar.appendChild(all);
      chars.slice(0, MAXB).forEach(function (c) {
        var b = document.createElement('button');
        b.type = 'button'; b.className = 'ex-idx' + (st.filter === c ? ' on' : ''); b.textContent = c;
        b.setAttribute('aria-pressed', st.filter === c ? 'true' : 'false');
        b.addEventListener('click', function () { setFilter(st.filter === c ? '' : c); });
        bar.appendChild(b);
      });
      if (chars.length > MAXB) {
        var more = document.createElement('span');
        more.className = 'ex-idx-note';
        more.textContent = '…共 ' + chars.length + ' 个首字，可用上方筛选';
        bar.appendChild(more);
      }
    }

    function paint() {
      var st = state[cur], panel = panels[cur];
      var more = panel ? panel.querySelector('.ex-more') : null;
      var empty = panel ? panel.querySelector('.ex-empty') : null;
      if (!panel) return;
      if (!st.rows) {
        /* 数据分片未就绪：保留模板中的前 50 行静态兜底，只更新状态文案 */
        if (exCount) exCount.textContent = st.loading ? '正在加载完整列表…' : '完整列表暂未加载，当前显示前 50 条。';
        if (more) more.hidden = true;
        if (qClear) qClear.hidden = !st.query;
        return;
      }
      var matched = applyFilters(st);
      var list = panel.querySelector('.ex-list');
      if (list) {
        var frag = document.createDocumentFragment();
        var n = Math.min(st.shown, matched.length);
        for (var i = 0; i < n; i++) {
          var r = matched[i];
          var a = document.createElement('a');
          a.className = 'ex-row';
          a.href = r[0];
          var nm = document.createElement('span');
          nm.className = 'ex-n';
          nm.textContent = st.labels[st.rows.indexOf(r)] || r[1];
          var ar = document.createElement('span');
          ar.className = 'ex-arrow';
          ar.textContent = '→';
          a.appendChild(nm);
          a.appendChild(ar);
          frag.appendChild(a);
        }
        list.innerHTML = '';
        list.appendChild(frag);
      }
      var shown = Math.min(st.shown, matched.length);
      if (more) {
        var rest = matched.length - shown;
        if (rest > 0) {
          more.hidden = false;
          var step = Math.min(PAGE, rest);
          more.textContent = '再看 ' + step + ' 个（还有 ' + rest + ' 条）';
          more.setAttribute('aria-label', '再看 ' + step + ' 个，还有 ' + rest + ' 条');
        } else {
          more.hidden = true;
          more.textContent = '';
          more.removeAttribute('aria-label');
        }
      }
      if (!st.rows.length) {
        if (!empty) { empty = document.createElement('div'); empty.className = 'ex-empty'; panel.appendChild(empty); }
        empty.setAttribute('role', 'status');
        empty.textContent = '这一类暂时还是空的，换上面别的标签看看。';
      } else if (!matched.length) {
        if (!empty) { empty = document.createElement('div'); empty.className = 'ex-empty'; panel.appendChild(empty); }
        empty.setAttribute('role', 'status');
        empty.textContent = st.query
          ? '没找到包含「' + st.query + '」的条目，换个短一点的关键词试试，或点上面的「全部」清掉首字筛选。'
          : (st.site ? '这个分站下没有符合条件的条目，换一个分站或清掉筛选试试。' : '「' + st.filter + '」开头的一条也没找到，换一个字试试。');
      } else if (empty) { empty.remove(); }
      if (exCount) {
        var filteredNow = !!(st.query || st.filter || st.site);
        exCount.textContent = filteredNow
          ? ('筛选到 ' + fmt(matched.length) + ' 条，当前显示 ' + fmt(shown) + ' 条')
          : ('共 ' + fmt(st.rows.length) + ' 条，当前显示 ' + fmt(shown) + ' 条');
      }
      if (qClear) qClear.hidden = !st.query;
    }

    function syncUrl() {
      try {
        var st = state[cur];
        var q = st.query || '';
        var url = location.pathname + '?tab=' + cur + (q ? '&q=' + encodeURIComponent(q) : '')
          + (st.site ? '&site=' + encodeURIComponent(st.site) : '') + location.hash;
        history.replaceState(null, '', url);
      } catch (e) { }
    }
    function setFilter(c) {
      state[cur].filter = c;
      state[cur].shown = PAGE;
      buildIndex();
      paint();
    }
    function setSite(key) {
      state[cur].site = key;
      state[cur].shown = PAGE;
      state[cur].filter = '';
      buildSites();
      buildIndex();
      paint();
      syncUrl();
    }
    function switchTab(i, fromUrl) {
      cur = i;
      tabs.forEach(function (t, k) { t.classList.toggle('on', k === i); t.setAttribute('aria-selected', k === i ? 'true' : 'false'); });
      panels.forEach(function (p, k) {
        p.classList.toggle('on', k === i);
        p.setAttribute('aria-hidden', k === i ? 'false' : 'true');
      });
      if (qInput) qInput.value = state[cur].query;
      buildSites();
      buildIndex();
      paint();
      loadData(i, function () {
        if (cur === i) {
          /* 若当前分站筛选在新 tab 不存在，则回到全部分站 */
          var st = state[cur];
          if (st.site && st.rows) {
            var has = false;
            for (var j = 0; j < st.rows.length; j++) { if (rowSite(st.rows[j]) === st.site) { has = true; break; } }
            if (!has) st.site = '';
          }
          buildSites();
          buildIndex();
          paint();
        } else {
          var nEl = tabs[i] ? tabs[i].querySelector('.ex-n') : null;
          if (nEl && state[i].rows) nEl.textContent = fmt(state[i].rows.length);
        }
      });
      if (!fromUrl) syncUrl();
    }

    if (qInput) {
      var timer = null;
      qInput.addEventListener('input', function () {
        clearTimeout(timer);
        timer = setTimeout(function () {
          state[cur].query = qInput.value.trim();
          state[cur].shown = PAGE;
          buildIndex();
          paint();
          syncUrl();
        }, 60);
      });
      qInput.addEventListener('keydown', function (e) {
        if (e.key === 'Escape') {
          qInput.value = ''; state[cur].query = ''; state[cur].shown = PAGE;
          buildIndex(); paint(); syncUrl();
        }
      });
    }
    if (qClear) {
      qClear.addEventListener('click', function () {
        if (qInput) qInput.value = '';
        state[cur].query = '';
        state[cur].shown = PAGE;
        buildIndex();
        paint();
        syncUrl();
        if (qInput) qInput.focus();
      });
    }
    tabs.forEach(function (t, i) {
      t.addEventListener('click', function () { switchTab(i); });
    });
    panels.forEach(function (p, i) {
      var more = p.querySelector('.ex-more');
      if (more) more.addEventListener('click', function () {
        var st = state[i];
        if (!st.rows) return;
        st.shown += PAGE;
        var keep = cur; cur = i; paint(); cur = keep;
      });
    });

    /* 默认：URL ?tab=N&q=&site= 指定；否则第一个有内容的分类 */
    var start = 0;
    try {
      var m = location.search.match(/[?&]tab=([012])/);
      if (m) start = +m[1];
      var qm = location.search.match(/[?&]q=([^&]*)/);
      if (qm) {
        var q0 = decodeURIComponent(qm[1].replace(/\+/g, ' '));
        if (q0) { state[start].query = q0; if (qInput) qInput.value = q0; }
      }
      var sm = location.search.match(/[?&]site=([a-z0-9]+)/i);
      if (sm) state[start].site = sm[1].toLowerCase();
    } catch (e) { }
    switchTab(start, true);
  }

  JN.registry.explore = {
    when: function (ctx) { return ctx.isExplore(); },
    init: function (ctx) {
      ctx.ready(function () { initExplore(ctx); });
    }
  };
})(window.JN = window.JN || {});
/* ==== module: related ==== */
/* JN.related — 内容页底部：同群名家 / 跨站实体 / 相关专题 / 你可能想看 / 跨站入口（v6 确定性推荐）
   数据：assets/relations.js（13 站共享，实体关系图谱）；本页 search-index.js 仍仅在触发时懒加载 */
(function (JN) {
  'use strict';
  var SITE_NAMES = ['shi', 'ci', 'qu', 'xiaoshuo', 'shishu', 'jingshu', 'guwen', 'zibu', 'guwenzi', 'gelv', 'shangxi', 'chengyu'];
  var SITE_LABELS = { shi: '诗', ci: '词', qu: '曲', xiaoshuo: '小说', shishu: '史书', jingshu: '经书', guwen: '古文', zibu: '诸子', guwenzi: '古文字', gelv: '格律', shangxi: '赏析', chengyu: '成语' };
  var SITE_HOSTS = { shi: 'shi.jingnan.net', ci: 'ci.jingnan.net', qu: 'qu.jingnan.net', xiaoshuo: 'xiaoshuo.jingnan.net', shishu: 'shishu.jingnan.net', jingshu: 'jingshu.jingnan.net', guwen: 'guwen.jingnan.net', zibu: 'zibu.jingnan.net', guwenzi: 'guwenzi.jingnan.net', gelv: 'gelv.jingnan.net', shangxi: 'shangxi.jingnan.net', chengyu: 'chengyu.jingnan.net' };

  var AUTO_RE = /^(小作者-|名句·|名篇·|作者·)|-\d+$/;
  var UNKNOWN_AUTHOR = /^(不详|不詳|佚名|佚名|无名氏|無名氏|未知)$/;
  /* 自动分组名 → 人话：小作者-歌行-曹魏末晉初 → 歌行 · 曹魏末晉初；名句·李白 → 李白 · 名句 */
  function prettyTopic(k) {
    var s = String(k).replace(/\.html$/, '');
    var m = s.match(/^(名句|名篇|作者)·(.+)$/);
    if (m) return m[2].replace(/^_(.+)_$/, '《$1》').replace(/_/g, '') + ' · ' + m[1];
    if (/^小作者-/.test(s)) s = s.replace(/^小作者-/, '');
    s = s.replace(/-\d+$/, '').replace(/-/g, ' · ');
    return s.replace(/^_(.+)_$/, '《$1》').replace(/_/g, '');
  }
  function mingjuSource(mk) {
    var s = String(mk).replace(/^名句·?/, '');
    return s.replace(/^_(.+)_$/, '《$1》').replace(/_/g, '');
  }
  function rawPageName() {
    try {
      var seg = decodeURIComponent(location.pathname.split('/').pop() || '');
      return seg.replace(/\.html$/, '');
    } catch (e) { return ''; }
  }
  function baseName(raw) {
    var s = String(raw || '');
    s = s.replace(/^(名句|名篇|诗话)·/, '');
    s = s.replace(/^小作者-/, '').replace(/-\d+$/, '');
    var m = s.match(/^_(.+)_$/);
    if (m) s = m[1];
    return s;
  }
  function seedOf(s) {
    var h = 7;
    for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 9973;
    return h;
  }
  function takeCyclic(pool, n, start) {
    var out = [];
    if (!pool.length) return out;
    var st = start % pool.length;
    for (var i = 0; i < Math.min(n, pool.length); i++) out.push(pool[(st + i) % pool.length]);
    return out;
  }
  function prettyAuthor(k) { return String(k).replace(/^authors\//, '').replace(/\.html$/, ''); }
  function prettyTopicKey(k) {
    var s = String(k).replace(/^topics\//, '').replace(/\.html$/, '');
    return prettyTopic(s);
  }

  function enhanceRelated(ctx) {
    var idxData = null, relData = null, loaded = false;
    function loadScript(url, cb) {
      var s = document.createElement('script');
      s.src = url;
      s.onload = function () { cb(true); };
      s.onerror = function () { cb(false); };
      document.head.appendChild(s);
    }
    function ensureIdx(cb) {
      if (loaded) { if (idxData) cb(); return; }
      loaded = true;
      var pending = 2;
      function done() { if (--pending === 0) cb(); }
      ctx.loadIdx(function (d) { idxData = d || {}; done(); });
      if (window.JN_RELATIONS) { relData = window.JN_RELATIONS; done(); }
      else {
        var relUrl = typeof ctx.shared === 'function' ? ctx.shared('assets/relations.js') : 'assets/relations.js';
        loadScript(relUrl, function (ok) { if (ok && window.JN_RELATIONS) relData = window.JN_RELATIONS; done(); });
      }
    }

    function matchCross(raw, base) {
      if (!relData || !relData.cross) return [];
      for (var i = 0; i < relData.cross.length; i++) {
        var ns = relData.cross[i].names || [];
        if (ns.indexOf(raw) >= 0 || ns.indexOf(base) >= 0) return relData.cross[i].links || [];
      }
      return [];
    }
    function matchGroup(raw, base) {
      if (!relData || !relData.groups) return null;
      for (var i = 0; i < relData.groups.length; i++) {
        var g = relData.groups[i], ms = g.members || [];
        for (var j = 0; j < ms.length; j++) {
          var ns = ms[j].names || [];
          if (ns.indexOf(raw) >= 0 || ns.indexOf(base) >= 0 || ms[j].name === base) {
            return { group: g, member: ms[j] };
          }
        }
      }
      return null;
    }
    function pickMemberLink(member, me) {
      var ls = member.links || [];
      if (!ls.length) return null;
      for (var i = 0; i < ls.length; i++) { if (ls[i][0] !== me) return ls[i]; }
      return ls[0];
    }
    function makeLinkRow(items) {
      var row = document.createElement('div'); row.className = 'jn-related-row';
      items.forEach(function (it) {
        var a = document.createElement('a'); a.href = it.href; a.textContent = it.label;
        if (it.sub) { var em = document.createElement('em'); em.className = 'jn-rel-site'; em.textContent = it.sub; a.appendChild(em); }
        row.appendChild(a);
      });
      return row;
    }

    function renderRelated(idx) {
      var keys = Object.keys(idx || {});
      if (!keys.length) return;
      var topics = keys.filter(function (k) { return idx[k].indexOf('topics/') === 0; });
      if (!topics.length) return;
      var main = document.querySelector('main') || document.body;
      var raw = rawPageName(), base = baseName(raw);
      var seed = seedOf(location.pathname);
      var me = ctx.host;

      /* 名句摘录卡：确定性选一条，诚实标注出处（不再随机） */
      var mjKeys = keys.filter(function (k) { return k.indexOf('名句·') === 0; }).sort();
      if (mjKeys.length) {
        var mjTop = document.createElement('div'); mjTop.className = 'jn-mjcard';
        var mk = mjKeys[seed % mjKeys.length];
        var t = document.createElement('span'); t.className = 'jn-mjcard-t';
        t.textContent = '名句摘录 · ' + mingjuSource(mk);
        var s = document.createElement('a'); s.className = 'jn-mjcard-s'; s.href = idx[mk]; s.textContent = '查看出处 →';
        mjTop.appendChild(t); mjTop.appendChild(s);
        var firstItem = main.querySelector('.item');
        if (firstItem) main.insertBefore(mjTop, firstItem); else main.appendChild(mjTop);
      }

      var sec = document.createElement('div'); sec.className = 'jn-related';
      var firstBlock = true;

      /* 1) 同群名家（关系图谱） */
      var gm = matchGroup(raw, base);
      if (gm) {
        var grp = document.createElement('div'); grp.className = 'jn-rel-group';
        var gh = document.createElement('h3'); gh.textContent = '同群名家 · ' + gm.group.name; grp.appendChild(gh);
        if (gm.group.desc) {
          var gp = document.createElement('p'); gp.className = 'jn-rel-desc'; gp.textContent = gm.group.desc; grp.appendChild(gp);
        }
        var gitems = [];
        (gm.group.members || []).forEach(function (m) {
          if (m.name === gm.member.name) return;
          var l = pickMemberLink(m, me);
          if (l) gitems.push({ href: l[2], label: m.name, sub: SITE_LABELS[l[0]] || l[0] });
        });
        if (gitems.length) {
          grp.appendChild(makeLinkRow(gitems.slice(0, 8)));
          sec.appendChild(grp); firstBlock = false;
        }
      }
      /* 2) 同一实体跨站（关系图谱） */
      var crossLs = matchCross(raw, base);
      if (crossLs.length) {
        var citems = [];
        var seenHref = {};
        crossLs.forEach(function (l) {
          if (l[0] === me) return;
          if (seenHref[l[2]]) return;
          seenHref[l[2]] = 1;
          citems.push({ href: l[2], label: l[1] || base, sub: SITE_LABELS[l[0]] || l[0] });
        });
        if (citems.length) {
          var cr = document.createElement('div'); cr.className = 'jn-rel-cross';
          var ch2 = document.createElement('h3'); ch2.textContent = '同一实体 · 换一站读'; cr.appendChild(ch2);
          cr.appendChild(makeLinkRow(citems.slice(0, 6)));
          sec.appendChild(cr); firstBlock = false;
        }
      }

      /* 3) 相关专题：优先真实题材，确定性轮转（非随机） */
      var realTopics = topics.filter(function (k) { return !AUTO_RE.test(k.replace(/^topics\//, '').replace(/\.html$/, '')); }).sort();
      var pool = (realTopics.length >= 6 ? realTopics : topics.slice().sort());
      var pickTopics = takeCyclic(pool, 8, seed);
      var topicBox = document.createElement('div'); topicBox.className = 'jn-rel-topics';
      var th = document.createElement('h3'); th.textContent = '顺便逛逛这些专题'; topicBox.appendChild(th);
      topicBox.appendChild(makeLinkRow(pickTopics.map(function (k) {
        return { href: idx[k], label: prettyTopicKey(k) };
      })));
      sec.appendChild(topicBox);

      /* 4) 你可能想看：确定性同类推荐（作者页取排序相邻，专题页取同前缀/真实题材） */
      var curPath = decodeURIComponent(location.pathname);
      var similar = [], simTitle = '你可能还想看';
      var isAuthor = /\/authors\//.test(curPath);
      var isTopic = /\/topics\//.test(curPath);
      if (isAuthor) {
        simTitle = '你可能也想认识';
        var auKeys = keys.filter(function (k) { return idx[k].indexOf('authors/') === 0; }).sort();
        var goodA = auKeys.filter(function (k) { return !UNKNOWN_AUTHOR.test(prettyAuthor(k)); });
        var arr = goodA.length >= 7 ? goodA : auKeys;
        var pos = arr.indexOf('authors/' + base + '.html');
        if (pos < 0) pos = arr.indexOf('authors/' + raw + '.html');
        var neighbors = [];
        if (pos >= 0) {
          for (var d = 1; d <= 8 && neighbors.length < 6; d++) {
            var n1 = arr[(pos + d) % arr.length], n2 = arr[(pos - d + arr.length) % arr.length];
            if (n1 && n1 !== arr[pos] && neighbors.indexOf(n1) < 0) neighbors.push(n1);
            if (neighbors.length < 6 && n2 && n2 !== arr[pos] && neighbors.indexOf(n2) < 0) neighbors.push(n2);
          }
        } else {
          neighbors = takeCyclic(arr, 6, seed);
        }
        similar = neighbors.map(function (k) { return { key: k, label: prettyAuthor(k) }; });
      } else if (isTopic) {
        var curTopic = raw;
        var poolT;
        if (AUTO_RE.test(curTopic)) {
          var prefix = curTopic.split('-').slice(0, 2).join('-');
          var samePre = topics.filter(function (k) { return k.indexOf(prefix) === 0 && k !== 'topics/' + curTopic + '.html'; }).sort();
          poolT = samePre.length >= 3 ? samePre : (realTopics.length >= 3 ? realTopics : topics.slice().sort());
        } else {
          poolT = realTopics.filter(function (k) { return k !== 'topics/' + curTopic + '.html'; });
          if (poolT.length < 3) poolT = topics.filter(function (k) { return k !== 'topics/' + curTopic + '.html'; }).sort();
        }
        similar = takeCyclic(poolT, 6, seed).map(function (k) { return { key: k, label: prettyTopicKey(k) }; });
      }
      if (similar.length) {
        var you = document.createElement('div'); you.className = 'jn-youlike';
        var yh = document.createElement('h3'); yh.textContent = simTitle; you.appendChild(yh);
        you.appendChild(makeLinkRow(similar.map(function (it) { return { href: idx[it.key], label: it.label }; })));
        sec.appendChild(you);
      }

      var cross = document.createElement('div'); cross.className = 'jn-cross';
      var ch = document.createElement('span'); ch.textContent = '也去逛逛：'; cross.appendChild(ch);
      SITE_NAMES.forEach(function (s) {
        if (s === me) return;
        var a = document.createElement('a'); a.href = 'https://' + SITE_HOSTS[s]; a.textContent = SITE_LABELS[s]; cross.appendChild(a);
      });
      sec.appendChild(cross);
      main.appendChild(sec);
      sec.setAttribute('data-jn-related', 'v6');
    }

    ctx.ready(function () {
      var footer = document.querySelector('.footer');
      if (footer && 'IntersectionObserver' in window) {
        var obs = new IntersectionObserver(function (entries) {
          entries.forEach(function (en) {
            if (en.isIntersecting && !loaded) {
              obs.disconnect();
              ensureIdx(function () { renderRelated(idxData || {}); });
            }
          });
        }, { rootMargin: '200px' });
        obs.observe(footer);
      }
      var onUser = function () {
        if (!loaded) {
          document.removeEventListener('click', onUser);
          document.removeEventListener('keydown', onUser);
          ensureIdx(function () { renderRelated(idxData || {}); });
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
/* ==== module: cards ==== */
/* JN.cards — 十二站单字方印（替换旧 emoji 注入；.theme-card 旧结构兼容） */
(function (JN) {
  'use strict';
  var GLYPH = { site: '荆', shi: '诗', ci: '词', qu: '曲', xiaoshuo: '说', shishu: '史', jingshu: '经', guwen: '文', zibu: '子', guwenzi: '字', gelv: '律', shangxi: '赏', chengyu: '成' };
  var GCLASS = { site: 'g-red', shi: 'g-red', ci: 'g-teal', qu: 'g-green', xiaoshuo: 'g-rouge', shishu: 'g-blue', jingshu: 'g-gold', guwen: 'g-teal', zibu: 'g-blue', guwenzi: 'g-red', gelv: 'g-gold', shangxi: 'g-rouge', chengyu: 'g-green' };

  function siteHostOf(c) {
    var txt = c.textContent.trim();
    var a = c.closest ? c.closest('a') : null;
    if (a && a.href) { var m = a.href.match(/https?:\/\/([a-z]+)\.jingnan\.net/); if (m) return m[1]; if (/https?:\/\/jingnan\.net/.test(a.href)) return 'site'; }
    return null;
  }

  JN.registry.cards = {
    when: function (ctx) { return !!document.querySelector('.theme-card'); },
    init: function (ctx) {
      ctx.ready(function () {
        document.querySelectorAll('.theme-card').forEach(function (c) {
          var host = siteHostOf(c); if (!host) return;
          var g = c.querySelector('.glyph');
          if (!g) { g = document.createElement('div'); g.className = 'glyph'; c.insertBefore(g, c.firstChild); }
          g.textContent = GLYPH[host] || '荆';
          g.classList.add(GCLASS[host] || 'g-red');
        });
      });
    }
  };
})(window.JN = window.JN || {});

/* ==== module: mascot ==== */
/* JN.mascot — 梅花精灵：站点头像（顶栏）+ 首页 Hero 小友 + 情境表情切换（E00–E12，明暗自适应）
   素材与映射：design-proposals/mascots/接入指南-给UI升级窗口的AI.md
   13 站共用主站 assets/mascot/：本地预览走相对路径，线上走 https://jingnan.net/assets/mascot/ */
(function (JN) {
  'use strict';
  var SITE_EXPR = {
    site: 'e01-greet',
    shi: 'e02-chant', ci: 'e02-chant', qu: 'e02-chant',
    xiaoshuo: 'e03-story', shishu: 'e03-story',
    jingshu: 'e04-read', guwen: 'e04-read',
    zibu: 'e05-think', shangxi: 'e05-think',
    guwenzi: 'e06-ancient', gelv: 'e06-ancient',
    chengyu: 'e07-idiom'
  };
  var DIR = JN.ctx.shared('assets/mascot/');
  function src(id) { return DIR + 'plum-' + id + '.webp'; }
  function is404() { return /404\.html$/.test(location.pathname); }
  function defaultExpr(ctx) { return SITE_EXPR[ctx.host] || 'e00-smile'; }
  function searchOpen() {
    var sp = document.getElementById('jn-searchpage');
    return !!(sp && sp.classList.contains('open'));
  }
  function sceneExpr(ctx) {
    var p = location.pathname;
    if (is404()) return 'e11-lost';
    if (document.body && document.body.classList.contains('jn-reading')) return 'e12-immerse';
    if (/\/explore\.html$/.test(p)) return 'e08-seek';
    if (/\/tools\//.test(p)) return 'e06-ancient';
    if (searchOpen()) return 'e08-seek';
    if (ctx.isContent()) return 'e00-smile';
    return defaultExpr(ctx);
  }
  function imgs() { return Array.prototype.slice.call(document.querySelectorAll('.jn-mascot-img')); }
  function render(ctx) {
    var expr = sceneExpr(ctx);
    var next = src(expr);
    imgs().forEach(function (img) {
      if (img.getAttribute('src') !== next) img.setAttribute('src', next);
      img.setAttribute('data-expr', expr); if (!img.getAttribute('width')) { img.width = 56; img.height = 56; }
    });
    document.documentElement.setAttribute('data-mascot', expr);
  }
  var flashTimer = null;
  function flash(id, ms) {
    if (!JN.ctx) return;
    var next = src(id);
    imgs().forEach(function (img) { img.setAttribute('src', next); img.setAttribute('data-expr', id); });
    document.documentElement.setAttribute('data-mascot', id);
    clearTimeout(flashTimer);
    flashTimer = setTimeout(function () { render(JN.ctx); }, ms || 1500);
  }
  JN.flashMascot = flash;
  function watch(img) {
    img.addEventListener('error', function () { img.style.visibility = 'hidden'; });
  }
  function makeImg() {
    var im = document.createElement('img');
    im.className = 'jn-mascot-img'; im.alt = ''; im.decoding = 'async'; im.width = 56; im.height = 56; im.setAttribute('aria-hidden', 'true');
    return im;
  }

  JN.registry.mascot = {
    when: function (ctx) { return !!document.querySelector('.topbar') || !!document.body; },
    init: function (ctx) {
      ctx.ready(function () {
        imgs().forEach(watch);
        /* 首页 Hero 小友：模板已放 .jn-mascot--hero（.hero-art 内）；旧页没有则补挂 */
        if (!document.querySelector('.jn-mascot--hero') && document.querySelector('.hero') && ctx.isHome()) {
          var box = document.createElement('div'); box.className = 'jn-mascot jn-mascot--hero'; box.setAttribute('aria-hidden', 'true');
          box.appendChild(makeImg());
          document.querySelector('.hero').appendChild(box);
          watch(box.firstChild);
        }
        /* 404 迷路页：居中 E11 */
        if (is404() && !document.querySelector('.jn-mascot--404')) {
          var host = document.querySelector('.nf-wrap') || document.querySelector('main') || document.body;
          var b2 = document.createElement('div'); b2.className = 'jn-mascot jn-mascot--404'; b2.setAttribute('aria-hidden', 'true');
          b2.appendChild(makeImg());
          if (host.firstChild) host.insertBefore(b2, host.firstChild); else host.appendChild(b2);
          watch(b2.firstChild);
        }
        /* 内容页阅读模式：右下角 E12（仅 body.jn-reading 时显示） */
        if (ctx.isContent() && !document.querySelector('.jn-mascot-reading')) {
          var rd = document.createElement('div'); rd.className = 'jn-mascot jn-mascot-reading'; rd.setAttribute('aria-hidden', 'true');
          rd.appendChild(makeImg());
          document.body.appendChild(rd);
          watch(rd.firstChild);
        }
        render(ctx);
        ctx.on('mascot:refresh', function () { clearTimeout(flashTimer); render(ctx); });
        /* 阅读模式（body.jn-reading）等状态变化 → 自动换表情 */
        if (window.MutationObserver) {
          new MutationObserver(function () { render(ctx); }).observe(document.body, { attributes: true, attributeFilter: ['class'] });
        }
      });
    }
  };
})(window.JN = window.JN || {});
/* ==== module: contentplus ==== */
/* JN.contentplus — v5.0 内容页增强（不改 12k 内容页正文；能运行时就补全）
   1) #q= 搜索落地定位 + #iN 稳定条目锚点；条目 h2 可点复制锚点
   2) 内容页阅读工具栏：本页 N 条 / 随机一条 / 跳到末尾 / 回到顶部 / 复制本条
   3) 按需全文阅读：read/map.json + read/sNNN.bin（gzip 分片，点击才加载）
   4) 面包屑、条目复制（标题/作者/正文/链接）、页级索引说明
   5) 运行时 SEO 补全：description / canonical / og:* / twitter:* / JSON-LD
   注意：只在内容页（.item 存在）运行；任何异常都不得影响原页面阅读。 */
(function (JN) {
  'use strict';

  function norm(s) {
    try { return String(s == null ? '' : s).replace(/[^\p{L}\p{N}]/gu, '').toLowerCase(); }
    catch (e) { return String(s == null ? '' : s).replace(/[\s，。、；：？！“”‘’（）《》,.;:?!()"'·—…\-]/g, '').toLowerCase(); }
  }
  function reduced() {
    try { return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) { return false; }
  }
  function scrollToEl(el, block) {
    if (!el || !el.scrollIntoView) return;
    try { el.scrollIntoView({ block: block || 'center', behavior: reduced() ? 'auto' : 'smooth' }); }
    catch (e) { el.scrollIntoView(); }
  }
  function titleOf(item) {
    var h = item.querySelector('h2');
    return (h ? h.textContent : '').replace(/\s+/g, ' ').trim();
  }
  function metaOf(item) {
    var m = item.querySelector('.meta');
    return (m ? m.textContent : '').replace(/\s+/g, ' ').trim();
  }
  function contentOf(item) {
    var c = item.querySelector('.content');
    return c ? (c.textContent || '').replace(/\s+/g, ' ').trim() : '';
  }
  function ensureToast() {
    var t = document.getElementById('jn-cp-toast');
    if (!t) {
      t = document.createElement('div'); t.id = 'jn-cp-toast'; t.className = 'jn-cp-toast';
      t.setAttribute('role', 'status'); t.setAttribute('aria-live', 'polite'); document.body.appendChild(t);
    }
    return t;
  }
  var toastTimer = null;
  function toast(msg) {
    var t = ensureToast(); t.textContent = msg; t.classList.add('show');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove('show'); }, 3400);
  }
  function copyText(text, okMsg) {
    function done() { toast(okMsg || '已复制'); }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done, function () { legacyCopy(text, done); });
    } else legacyCopy(text, done);
  }
  function legacyCopy(text, cb) {
    try {
      var ta = document.createElement('textarea'); ta.value = text;
      ta.style.position = 'fixed'; ta.style.left = '-9999px'; ta.setAttribute('readonly', '');
      document.body.appendChild(ta); ta.select(); document.execCommand('copy'); document.body.removeChild(ta); cb();
    } catch (e) { toast('复制失败，请手动选择文字复制'); }
  }
  var hitTimer = null;
  function flashHit(item) {
    if (!item) return;
    var prev = document.querySelectorAll('.jn-hit');
    for (var i = 0; i < prev.length; i++) prev[i].classList.remove('jn-hit');
    item.classList.add('jn-hit');
    if (hitTimer) clearTimeout(hitTimer);
    hitTimer = setTimeout(function () { item.classList.remove('jn-hit'); }, 6000);
  }

  /* ---------- 条目定位：#q= 或 #iN ---------- */
  function locateTarget(items) {
    var raw = (location.hash || '').replace(/^#/, '');
    if (!raw) return false;
    var im = raw.match(/^i(\d+)$/);
    if (im) {
      var it = items[+im[1]];
      if (it) { setCurrent(it, false); flashHit(it); setTimeout(function () { scrollToEl(it, 'center'); }, 50); return true; }
    }
    var q = '';
    try {
      var m = raw.match(/(?:^|&)q=([^&]*)/);
      if (!m) return false;
      q = decodeURIComponent(m[1].replace(/\+/g, ' '));
    } catch (e) { return false; }
    var qn = norm(q);
    if (!qn) return false;
    var best = null, bestScore = 99;
    for (var j = 0; j < items.length; j++) {
      var t = titleOf(items[j]); var tn = norm(t);
      if (!tn) continue;
      var score = -1;
      if (tn === qn) score = 0;
      else if (tn.indexOf(qn) === 0) score = 1;
      else if (tn.indexOf(qn) > 0) score = 2;
      if (score >= 0 && score < bestScore) { best = items[j]; bestScore = score; if (score === 0) break; }
    }
    if (!best) {
      /* 名句类：按正文/前缀再找一次 */
      for (var k = 0; k < items.length && !best; k++) {
        var cn = norm(contentOf(items[k]));
        if (cn && cn.indexOf(qn) >= 0) best = items[k];
      }
    }
    if (!best) { toast('本页未找到对应条目，可用本页工具栏随机翻一条'); return true; }
    setCurrent(best, false);
    flashHit(best);
    setTimeout(function () { scrollToEl(best, 'center'); }, 60);
    toast('已定位：' + (titleOf(best).slice(0, 28) || '当前条目'));
    return true;
  }

  /* ---------- 阅读工具栏 ---------- */
  var pageBar = null, currentItem = null;
  function setCurrent(item, updateHash) {
    if (!item) return;
    if (currentItem && currentItem !== item) currentItem.classList.remove('jn-cur');
    currentItem = item; item.classList.add('jn-cur');
    if (updateHash && item.id) {
      try { history.replaceState(null, '', '#' + item.id); } catch (e) { }
    }
  }
  function buildBar(items) {
    if (pageBar || items.length < 2) return;
    var first = items[0];
    if (!first || !first.parentNode) return;
    var bar = document.createElement('div');
    bar.className = 'jn-pagebar'; bar.setAttribute('role', 'region'); bar.setAttribute('aria-label', '本页阅读工具');
    bar.innerHTML = '<span class="jn-pagebar-count">本页 <b>' + items.length + '</b> 条</span>' +
      '<div class="jn-pagebar-acts">' +
      '<button type="button" class="jn-pagebar-btn" data-act="copy">复制本条</button>' +
      '<button type="button" class="jn-pagebar-btn" data-act="random">随机一条</button>' +
      '<button type="button" class="jn-pagebar-btn" data-act="end">跳到末尾</button>' +
      '<button type="button" class="jn-pagebar-btn" data-act="top">回到顶部</button>' +
      '</div>';
    first.parentNode.insertBefore(bar, first);
    pageBar = bar;
    var current = -1;
    bar.querySelector('[data-act="copy"]').addEventListener('click', function () {
      var el = currentItem || items[0];
      var txt = titleOf(el) + (metaOf(el) ? ' — ' + metaOf(el) : '') + '\n' + contentOf(el) + '\n' + location.origin + location.pathname + (el.id ? '#' + el.id : '');
      copyText(txt, '已复制本条（含链接）');
    });
    bar.querySelector('[data-act="random"]').addEventListener('click', function () {
      if (items.length < 2) return;
      if (current < 0) current = items.indexOf(document.querySelector('.jn-hit'));
      var n = items.length; var next = Math.floor(Math.random() * (n - 1));
      if (next >= current && current >= 0) next += 1;
      if (next >= n) next = 0;
      current = next; var el = items[next];
      setCurrent(el, true); flashHit(el); scrollToEl(el, 'center');
      toast('随机翻到：' + (titleOf(el).slice(0, 26) || ('第 ' + (next + 1) + ' 条')));
    });
    bar.querySelector('[data-act="end"]').addEventListener('click', function () {
      var last = items[items.length - 1]; if (last) { setCurrent(last, true); scrollToEl(last, 'center'); }
    });
    bar.querySelector('[data-act="top"]').addEventListener('click', function () {
      try { window.scrollTo({ top: 0, behavior: reduced() ? 'auto' : 'smooth' }); } catch (e) { window.scrollTo(0, 0); }
    });
    items.forEach(function (it, idx) {
      var h = it.querySelector('h2');
      if (h) {
        h.classList.add('jn-item-title-link');
        h.title = '点击选中本条（可复制链接）';
        h.addEventListener('click', function () { setCurrent(it, true); toast('已选中第 ' + (idx + 1) + ' 条，可点「复制本条」'); });
      }
    });
  }

  /* ---------- 面包屑 ---------- */
  function buildBreadcrumb(items) {
    if (document.querySelector('.jn-crumb')) return;
    var host = (JN.ctx && JN.ctx.host) || 'site';
    var LABEL = { site: '主站', shi: '诗', ci: '词', qu: '曲', xiaoshuo: '小说', shishu: '史书', jingshu: '经书', guwen: '古文', zibu: '诸子', guwenzi: '古文字', gelv: '格律', shangxi: '赏析', chengyu: '成语' };
    var path = decodeURIComponent(location.pathname);
    var isAuthors = /\/authors\//.test(path);
    var h1 = document.querySelector('h1');
    var cur = (h1 ? h1.textContent : document.title).replace(/\s+/g, ' ').trim().replace(/\s*[-–—]\s*荆南杞梓.*$/, '');
    var cr = document.createElement('nav'); cr.className = 'jn-crumb'; cr.setAttribute('aria-label', '位置');
    var html = '<a href="https://jingnan.net/">荆南杞梓</a><span class="sep">›</span>' +
      '<a href="../index.html">' + (LABEL[host] || '分站') + '</a>' +
      (host !== 'site' ? '<span class="sep">›</span><a href="../explore.html?tab=' + (isAuthors ? '0' : '1') + '">' + (isAuthors ? '作者' : '专题与分类') + '</a>' : '') +
      '<span class="sep">›</span><span>' + cur.replace(/[<>&]/g, '') + '</span>';
    cr.innerHTML = html;
    var first = items[0];
    if (first && first.parentNode) first.parentNode.insertBefore(cr, first);
  }

  /* ---------- 按需全文阅读 ---------- */
  var scriptEl = document.querySelector('script[src*="site-extra.js"]');
  var siteRoot = scriptEl ? scriptEl.src.replace(/site-extra\.js.*$/, '') : new URL('../', location.href).href;
  var pageKey = (function () {
    var p = decodeURIComponent(location.pathname);
    var m = p.match(/\/(?:site-[a-z]+\/)?((?:topics|authors)\/.*)$/);
    return m ? m[1] : '';
  })();
  var shardCache = {};
  function pad3(n) { return (n < 10 ? '00' : n < 100 ? '0' : n < 1000 ? '' : '') + n; }
  function loadShard(id) {
    if (shardCache[id]) return shardCache[id];
    shardCache[id] = fetch(siteRoot + 'read/s' + pad3(id) + '.bin').then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.arrayBuffer();
    }).then(function (buf) {
      if (typeof DecompressionStream === 'undefined') throw new Error('当前浏览器不支持按需解压，请升级浏览器');
      var stream = new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'));
      return new Response(stream).text();
    }).then(function (text) { return JSON.parse(text); })
      .catch(function (err) { delete shardCache[id]; throw err; });
    return shardCache[id];
  }
  function attachReader(items) {
    if (!pageKey) return;
    fetch(siteRoot + 'read/map.json').then(function (r) { if (!r.ok) throw new Error('no map'); return r.json(); })
      .then(function (map) {
        var ranges = map && map.pages && map.pages[pageKey];
        if (!ranges || !ranges.length) return;
        var hadAny = 0;
        ranges.forEach(function (rg) {
          var from = rg[0], to = rg[1], sid = rg[2];
          for (var i = from; i <= to && i < items.length; i++) {
            (function (idx, shardId) {
              var item = items[idx];
              if (!item || item.querySelector('.jn-item-btn')) return;
              var c = item.querySelector('.content');
              if (!c) {
                c = document.createElement('div'); c.className = 'content jn-empty';
                var meta = item.querySelector('.meta');
                if (meta && meta.parentNode) meta.parentNode.insertBefore(c, meta.nextSibling);
                else item.appendChild(c);
              }
              var btn = document.createElement('button');
              btn.type = 'button'; btn.className = 'jn-item-btn'; btn.textContent = '展开全文';
              btn.addEventListener('click', function (e) {
                e.stopPropagation();
                if (item.classList.contains('jn-expanded')) {
                  item.classList.remove('jn-expanded');
                  if (item.dataset.jnOrig !== undefined) c.textContent = item.dataset.jnOrig;
                  btn.textContent = '展开全文';
                  return;
                }
                btn.disabled = true; btn.textContent = '正在取全文…';
                loadShard(shardId).then(function (obj) {
                  var key = pageKey + '|' + idx;
                  var full = obj[key];
                  if (!full) throw new Error('本页全文分片暂无此条');
                  if (item.dataset.jnOrig === undefined) item.dataset.jnOrig = c.textContent || '';
                  c.textContent = full; c.classList.add('jn-full'); c.classList.remove('jn-empty');
                  item.classList.add('jn-expanded'); btn.disabled = false; btn.textContent = '收起全文';
                }).catch(function (err) {
                  btn.disabled = false; btn.textContent = '展开全文';
                  toast('全文加载失败：' + (err && err.message ? err.message : '请稍后再试'));
                });
              });
              item.appendChild(btn);
              hadAny++;
            })(i, sid);
          }
        });
        if (hadAny) {
          var note = document.createElement('div'); note.className = 'jn-index-note';
          note.textContent = '本页部分条目只展示摘要：点条目下的「展开全文」可按需取回完整原文（首次加载约 0.1–0.2MB，之后同一分片已缓存）。';
          var first = items[0];
          if (first && first.parentNode) first.parentNode.insertBefore(note, first);
        }
      }).catch(function () { /* 此站暂无全文分片，保持原摘要 */ });
  }

  /* ---------- 浮动回到顶部 ---------- */
  function buildBackTop() {
    if (document.getElementById('jn-backtop')) return;
    var b = document.createElement('button');
    b.id = 'jn-backtop'; b.type = 'button'; b.className = 'jn-backtop'; b.setAttribute('aria-label', '回到顶部');
    b.innerHTML = '<span aria-hidden="true">↑</span><span>顶部</span>'; b.hidden = true;
    b.addEventListener('click', function () {
      try { window.scrollTo({ top: 0, behavior: reduced() ? 'auto' : 'smooth' }); } catch (e) { window.scrollTo(0, 0); }
    });
    document.body.appendChild(b);
    var ticking = false;
    function update() {
      ticking = false;
      var y = window.pageYOffset || document.documentElement.scrollTop || 0;
      var h = window.innerHeight || document.documentElement.clientHeight || 700;
      var show = y > Math.max(600, h * 1.4) && document.documentElement.scrollHeight > h + 240;
      if (show) b.removeAttribute('hidden'); else b.setAttribute('hidden', '');
    }
    window.addEventListener('scroll', function () {
      if (ticking) return; ticking = true;
      (window.requestAnimationFrame || window.setTimeout)(update, 16);
    }, { passive: true });
    window.addEventListener('resize', update); update();
  }

  /* ---------- 运行时 SEO 补全（缺失时注入） ---------- */
  function injectMeta(items) {
    var head = document.head; if (!head) return;
    var h1 = document.querySelector('h1');
    var title = (h1 && h1.textContent ? h1.textContent : document.title).replace(/\s+/g, ' ').trim();
    if (!title) return;
    var first = items[0]; var bodyText = '';
    if (first) bodyText = contentOf(first) || (first.textContent || '').replace(/\s+/g, ' ').trim();
    var desc = (title + (bodyText ? '：' + bodyText : '')).slice(0, 120);
    function addMeta(attr, key, val) {
      if (!val || head.querySelector('meta[' + attr + '="' + key + '"]')) return;
      var m = document.createElement('meta'); m.setAttribute(attr, key); m.setAttribute('content', val); head.appendChild(m);
    }
    var canon = location.origin + location.pathname;
    addMeta('name', 'description', desc);
    addMeta('property', 'og:title', title);
    addMeta('property', 'og:description', desc);
    addMeta('property', 'og:type', 'article');
    addMeta('property', 'og:site_name', '荆南杞梓');
    addMeta('property', 'og:url', canon);
    addMeta('property', 'og:image', location.origin + '/assets/og.png');
    addMeta('name', 'twitter:card', 'summary_large_image');
    var l = head.querySelector('link[rel="canonical"]');
    if (!l) { l = document.createElement('link'); l.setAttribute('rel', 'canonical'); l.setAttribute('href', canon); head.appendChild(l); }
    if (!head.querySelector('script[type="application/ld+json"]')) {
      var ld = document.createElement('script'); ld.type = 'application/ld+json';
      try {
        ld.textContent = JSON.stringify({
          '@context': 'https://schema.org', '@type': 'CollectionPage', name: title, url: canon,
          description: desc, inLanguage: 'zh-CN', isPartOf: { '@type': 'WebSite', name: '荆南杞梓', url: 'https://jingnan.net/' }
        });
        head.appendChild(ld);
      } catch (e) { }
    }
  }

  function init(ctx) {
    var items = Array.prototype.slice.call(document.querySelectorAll('.item'));
    if (!items.length) return;
    items.forEach(function (it, i) { if (!it.id) it.id = 'i' + i; });
    /* 键盘可达的跳转链接 */
    if (!document.querySelector('.skip-link')) {
      var sk = document.createElement('a'); sk.className = 'skip-link'; sk.href = '#i0'; sk.textContent = '跳到内容列表';
      document.body.insertBefore(sk, document.body.firstChild);
    }
    try { buildBar(items); } catch (e) { if (window.console) console.error('[JN:contentplus bar]', e); }
    try { buildBreadcrumb(items); } catch (e) { if (window.console) console.error('[JN:contentplus crumb]', e); }
    try { buildBackTop(); } catch (e) { if (window.console) console.error('[JN:contentplus backtop]', e); }
    try { injectMeta(items); } catch (e) { if (window.console) console.error('[JN:contentplus meta]', e); }
    try { attachReader(items); } catch (e) { if (window.console) console.error('[JN:contentplus reader]', e); }
    try {
      /* 默认选中第一条，方便工具栏复制 */
      if (items[0]) setCurrent(items[0], false);
      if (!locateTarget(items)) { /* 无 hash 不打扰 */ }
      window.addEventListener('hashchange', function () { locateTarget(items); });
    } catch (e) { if (window.console) console.error('[JN:contentplus locate]', e); }
  }

  JN.contentplus = { norm: norm, locate: locateTarget };
  JN.registry.contentplus = {
    when: function (ctx) { return ctx.isContent(); },
    init: function (ctx) { ctx.ready(function () { JN.safe('contentplus', function () { init(ctx); }); }); }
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

  /* 模块组装顺序（童笺 v2.1）：
     全站: core/theme/painting/nav/seo/tts/cards/mascot
     首页追加: home/trad/font（dims/story 旧注入模块已停用；cmd 命令面板已停用，搜索统一走 nav 全屏搜索）
     内容页追加: toc/pager/related/trad/font/mode
     探索页追加: explore */
  function assemble(ctx) {
    var ALL = ['core', 'theme', 'painting', 'nav', 'seo', 'tts', 'cards', 'mascot', 'season'];
    var HOME = ['home', 'trad', 'font'];
    var CONTENT = ['toc', 'pager', 'related', 'trad', 'font', 'mode', 'contentplus'];
    var EXPLORE = ['explore'];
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
