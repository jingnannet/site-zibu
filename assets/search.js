const IDX=window.SEARCH_INDEX||{};const DOCS=window.DOCS||{};
function q2g(q){const a=[];for(let i=0;i<q.length-1;i++)a.push(q.slice(i,i+2));if(q.length===1)a.push(q);return a;}
function search(q){q=q.trim();if(!q)return[];const gs=q2g(q);const scores={};for(const g of gs){const ids=IDX[g]||[];for(const id of ids)scores[id]=(scores[id]||0)+1;}return Object.entries(scores).filter(([id,s])=>s>=Math.max(1,gs.length-1)).sort((a,b)=>b[1]-a[1]).map(([id])=>id).slice(0,100);}
function esc(s){return s.replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]));}
function render(q){const box=document.getElementById('results');const ids=search(q);if(!ids.length){box.innerHTML='<p style="color:var(--muted)">没有找到相关条目，换个词试试。</p>';return;}
box.innerHTML='<p style="color:var(--muted);margin-bottom:12px">找到 '+ids.length+' 条结果</p>'+ids.map(id=>{const d=DOCS[id];if(!d)return'';let s=d.c;const i=s.indexOf(q);if(i>=0)s=s.slice(Math.max(0,i-20),i+80).replace(new RegExp(q.replace(/[.*+?^${}()|[\]\]/g,'\\$&'),'g'),'<mark>'+q+'</mark>');else s=s.slice(0,100);
return '<div class="result"><h3><a href="'+d.u+'">'+esc(d.t)+'</a></h3><div class="snippet">'+esc(s)+'…</div></div>';}).join('');}
document.getElementById('q')&&document.getElementById('q').addEventListener('keydown',e=>{if(e.key==='Enter')render(e.target.value)});
document.getElementById('btn')&&document.getElementById('btn').addEventListener('click',()=>render(document.getElementById('q').value));
if(window.location.search.includes('q=')){const q=decodeURIComponent(window.location.search.split('q=')[1].split('&')[0]);document.getElementById('q').value=q;render(q);}