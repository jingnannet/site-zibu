(function(){
var ROOT=(document.currentScript&&document.currentScript.src||'').replace(/site-extra\.js.*$/,'');
function ready(fn){document.readyState!=='loading'?fn():document.addEventListener('DOMContentLoaded',fn)}
ready(function(){
  if(!document.querySelector('meta[name="description"]')){var m=document.createElement('meta');m.name='description';var lead=document.querySelector('.lead');m.content=((lead?lead.innerText:'')||document.title||'荆南杞梓').replace(/\s+/g,' ').trim().slice(0,150);document.head.appendChild(m)}
  if(!document.querySelector('link[rel="canonical"]')){var c=document.createElement('link');c.rel='canonical';c.href=location.origin+location.pathname;document.head.appendChild(c)}
  if(!document.querySelector('script[type="application/ld+json"]')){var l=document.createElement('script');l.type='application/ld+json';l.textContent=JSON.stringify({'@context':'https://schema.org','@type':'WebPage','name':document.title,'url':location.origin+location.pathname});document.head.appendChild(l)}
  var IC={'主站':'主','诗':'诗','词':'词','曲':'曲','小说':'说','史书':'史','经书':'经','古文':'文','诸子':'子','古文字':'字','格律':'律','赏析':'赏','成语':'成'};
  document.querySelectorAll('.brand').forEach(function(b){b.setAttribute('href','https://jingnan.net')});
  document.querySelectorAll('.topnav,.menu-panel').forEach(function(el){if(!el.querySelector('a[href="https://jingnan.net"]'))el.insertAdjacentHTML('afterbegin','<a href="https://jingnan.net">主站</a>')});
  document.querySelectorAll('.bottom-nav').forEach(function(el){if(!el.querySelector('a[href="https://jingnan.net"]'))el.insertAdjacentHTML('afterbegin','<a href="https://jingnan.net"><span class="ico">主</span>主站</a>')});
  var hk=location.hostname==='jingnan.net'?'site':location.hostname.split('.')[0]; var me=hk==='site'?'主站':({shi:'诗',ci:'词',qu:'曲',xiaoshuo:'小说',shishu:'史书',jingshu:'经书',guwen:'古文',zibu:'诸子',guwenzi:'古文字',gelv:'格律',shangxi:'赏析',chengyu:'成语'}[hk]||'');
  document.querySelectorAll('.bottom-nav a').forEach(function(a){var txt=a.textContent.trim();var ico=a.querySelector('.ico');if(ico)ico.textContent=IC[txt]||txt.charAt(0);if(txt===me)a.classList.add('active')});
  document.querySelectorAll('.topnav a').forEach(function(a){if(a.textContent.trim()===me)a.classList.add('active')});
  var bar=document.createElement('div');bar.className='jn-toolbar';
  bar.innerHTML='<button data-a="read">朗读</button><button data-a="copy">复制</button><button data-a="prev">上一条</button><button data-a="next">下一条</button><button data-a="char">查字</button><button data-a="theme">主题</button><button data-a="trad">繁</button><button data-a="cmd">⌘K</button>';
  document.body.appendChild(bar);
  var main=document.querySelector('main')||document.body;
  var tradOn=false,s2tMap=null,s2tPhr=[];
  var UI_SEL='.topbar a,.brand,.menu-panel a,.bottom-nav a,.hero h1,.hero .sub,.hero .verse,.section h2,.section .lead,.theme-card h3,.theme-card .tag,.footer,.jn-toolbar button,.jn-cmd input';
  function loadS2T(){if(s2tMap)return Promise.resolve();return fetch(ROOT+'s2t-data.json').then(function(r){return r.json()}).then(function(d){s2tMap=new Map(d.pairs||[]);s2tPhr=d.phrases||[]}).catch(function(){s2tMap=new Map()})}
  function cv(s){if(!s2tMap)return s;var out='',i=0;while(i<s.length){var hit=null;for(var j=0;j<s2tPhr.length;j++){var p=s2tPhr[j];if(p&&p[0]&&s.slice(i,i+p[0].length)===p[0]){hit=p;break}}if(hit){out+=hit[1];i+=hit[0].length}else{out+=s2tMap.get(s.charAt(i))||s.charAt(i);i++}}return out}
  function applyTrad(){document.querySelectorAll(UI_SEL).forEach(function(el){if(el.dataset.uiOrig===undefined)el.dataset.uiOrig=el.tagName==='INPUT'?(el.getAttribute('placeholder')||''):el.textContent;if(el.tagName==='INPUT')el.setAttribute('placeholder',cv(el.dataset.uiOrig));else el.textContent=cv(el.dataset.uiOrig)});var b=bar.querySelector('[data-a="trad"]');if(b)b.textContent='简'}
  function undoTrad(){document.querySelectorAll(UI_SEL).forEach(function(el){if(el.dataset.uiOrig!==undefined){if(el.tagName==='INPUT')el.setAttribute('placeholder',el.dataset.uiOrig);else el.textContent=el.dataset.uiOrig}});var b=bar.querySelector('[data-a="trad"]');if(b)b.textContent='繁'}
  function setTrad(on){if(on){loadS2T().then(function(){tradOn=true;applyTrad()})}else{tradOn=false;undoTrad()}try{localStorage.setItem('jnnz-trad',on?'1':'0')}catch(e){}}
  try{if(localStorage.getItem('jnnz-trad')==='1')setTrad(true)}catch(e){}
  bar.addEventListener('click',function(ev){
    var a=ev.target.getAttribute('data-a');if(!a)return;
    if(a==='read'){if(!window.speechSynthesis)return;window.speechSynthesis.cancel();var u=new SpeechSynthesisUtterance((main.innerText||'').slice(0,1200));u.lang='zh-CN';window.speechSynthesis.speak(u)}
    if(a==='copy'){var t=main.innerText||'';if(navigator.clipboard)navigator.clipboard.writeText(t);else{var ta=document.createElement('textarea');ta.value=t;document.body.appendChild(ta);ta.select();document.execCommand('copy');ta.remove()}}
    if(a==='prev')history.back();
    if(a==='next')history.forward();
    if(a==='char'){var s=(window.getSelection()||'').toString().trim();var ch=s.charAt(0)||'东';location.href='https://gelv.jingnan.net/tools/yun.html?char='+encodeURIComponent(ch)}
    if(a==='theme'&&window.toggleTheme)window.toggleTheme();
    if(a==='trad')setTrad(!tradOn);
    if(a==='cmd')openCmd();
  });
  var panel=document.createElement('div');panel.className='jn-cmd';
  panel.innerHTML='<div class="jn-cmd-box"><input id="jn-cmd-q" placeholder="搜索本站或全站，回车跳转…"><div id="jn-cmd-list"></div></div>';
  document.body.appendChild(panel);
  var idx=window.IDX||null;
  function loadIdx(cb){if(idx){cb(idx);return}var s=document.createElement('script');s.src=ROOT+'search-index.js';s.onload=function(){idx=window.IDX||{};cb(idx)};s.onerror=function(){cb({})};document.body.appendChild(s)}
  function openCmd(){panel.classList.add('open');var q=document.getElementById('jn-cmd-q');q.value='';q.focus();render('')}
  function render(q){loadIdx(function(d){var keys=Object.keys(d);var hits=q?keys.filter(function(k){return k.indexOf(q)>=0}).slice(0,20):keys.slice(0,20);document.getElementById('jn-cmd-list').innerHTML=hits.map(function(k){return '<a href="'+d[k]+'">'+k+'</a>'}).join('')})}
  document.getElementById('jn-cmd-q').addEventListener('input',function(e){render(e.target.value.trim())});
  document.getElementById('jn-cmd-q').addEventListener('keydown',function(e){if(e.key==='Enter'){var a=document.querySelector('#jn-cmd-list a');if(a)location.href=a.getAttribute('href')}if(e.key==='Escape')panel.classList.remove('open')});
  panel.addEventListener('click',function(e){if(e.target===panel)panel.classList.remove('open')});
  document.addEventListener('keydown',function(e){if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k'){e.preventDefault();openCmd()}});
  var today=document.getElementById('today-card');if(today){fetch('daily.json').then(function(r){return r.json()}).then(function(d){if(!d||!d.length)return;var i=new Date().getDayOfYear?new Date().getDayOfYear():Math.floor((new Date()-new Date(new Date().getFullYear(),0,0))/86400000);var it=d[i%d.length];today.innerHTML='<h3>今日一条</h3><p><a href="'+it.url+'">'+it.title+'</a></p>'}).catch(function(){})}
});
})();
