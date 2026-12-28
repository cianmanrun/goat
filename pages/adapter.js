// Static Pages adapter for the public GOAT backup. Only archived reads are supported.
(() => {
  const root = new URL('./', document.currentScript.src);
  const base = root.pathname.slice(0, -1);
  const path = location.pathname.slice(base.length).replace(/\/$/,'') || '/';
  const mint = new URLSearchParams(location.search).get('mint');
  const mints = new Set(__MINTS__);
  if (['/network','/register'].includes(path) && mints.has(mint)) {
    location.replace(base + path + '/' + mint + '/' + location.search + location.hash);
    return;
  }
  const native = window.fetch.bind(window);
  const read = (url) => native(new URL('data/' + url + '.json', root));
  const json = (body, status=200) => Response.json(body, {status});
  const readonly = () => json({error:'Read-only archive. This action is unavailable.'},403);
  const choose = (v, allowed, fallback) => allowed.includes(v) ? v : fallback;
  const routes = new Set(__ROUTES__);
  function normalize(u) {
    if(u.origin !== location.origin) return u;
    const route = (u.pathname.startsWith(base+'/') ? u.pathname.slice(base.length) : u.pathname).replace(/\/$/,'') || '/';
    if(routes.has(route)) u.pathname = base + route + (route === '/' ? '' : '/');
    return u;
  }
  window.fetch = async (input,init={}) => {
    const u = new URL(input.url || input,location.href);
    if (u.origin !== location.origin) return readonly();
    const p = u.pathname.startsWith(base+'/') ? u.pathname.slice(base.length) : u.pathname;
    const q = u.searchParams;
    const method = (init.method || input.method || 'GET').toUpperCase();
    if (p==='/api/register' && method==='POST' && typeof init.body==='string') {
      const info=JSON.parse(init.body);
      if(info.step==='inspect' && mints.has(info.mint)) return read('inspect/'+info.mint);
    }
    if(!['GET','HEAD'].includes(method)) return readonly();
    if(p==='/api/admin')return json({authed:false});
    if(p==='/api/goat'||p==='/api/workspace')return read(p.slice(5));
    if(p==='/api/climb')return read('climb/'+choose(q.get('range'),['15m','1h','24h','all'],'all'));
    if(p==='/api/public/leaderboard')return read('leaderboard/'+choose(q.get('range'),['24h','7d','all'],'24h'));
    if(p==='/api/public/coins'){
      const sort=choose(q.get('sort'),['reached','holders','growth','volume','recent'],'reached');
      const rows=await (await read('coins/'+sort)).json();
      const term=(q.get('q')||'').trim().replace(/^\$+/,'').toLowerCase();
      return json(rows.filter(r=>(!q.get('status')||r.status===q.get('status')) &&
        [r.mint,r.symbol,r.name].some(s=>String(s).toLowerCase().includes(term))));
    }
    if(p==='/api/public/recipients'){
      const id=q.get('mint'),page=q.get('page')||'0';
      if(mints.has(id)&&/^\d{1,6}$/.test(page))return read('recipients/'+id+'/'+page);
    }
    if(p.startsWith('/api/'))return json({error:'No archived data for this request.'},404);
    return native(input,init);
  };
  // This snapshot has no real-time events.
  window.EventSource = class extends EventTarget {close(){}};
  function adjust(node) {
    if(!node.matches)return;
    if(node.matches('a[href]')&&!node.getAttribute('href').startsWith('#')){
      const target=normalize(new URL(node.href));
      if(node.href!==target.href)node.href=target.href;
    }
    if(node.matches('a[href*="/account/Withheld"]')){
      node.removeAttribute('href');node.textContent='Withheld';
    }
    if(path==='/admin'&&node.matches('input,button'))node.disabled=true;
    if(node.matches('button')&&/connect wallet|use my wallet|connect phantom|sign in with/i.test(node.textContent)){
      node.disabled=true;node.title='Read-only archive';
    }
  }
  const controls='a[href],input,button';
  new MutationObserver(changes=>{
    for(const change of changes){
      if(change.type==='attributes')adjust(change.target);
      for(const node of change.addedNodes){
        if(node.nodeType!==1)continue;
        adjust(node);node.querySelectorAll(controls).forEach(adjust);
      }
    }
  }).observe(document.documentElement,{childList:true,subtree:true,attributes:true,attributeFilter:['href']});
  document.addEventListener('click',e=>{
    const a=e.target.closest?.('a[href]');
    if(!a||a.origin!==location.origin||a.getAttribute('href').startsWith('#'))return;
    adjust(a);
    if(e.defaultPrevented||e.button!==0||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey||a.target||a.download)return;
    e.preventDefault();e.stopImmediatePropagation();location.assign(a.href);
  },true);
  document.addEventListener('DOMContentLoaded',()=>{
    document.querySelectorAll(controls).forEach(adjust);
    const info=document.createElement('div');
    info.textContent='Read-only archive · Dec 26, 2026';
    info.style.cssText='position:fixed;bottom:4px;right:6px;z-index:9999;pointer-events:none;font:11px/18px monospace;color:#fff;background:#171717e8;padding:1px 6px;border:1px solid #555;border-radius:4px';
    document.body.append(info);
  });
})();
