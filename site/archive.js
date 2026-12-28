// Full-page navigation for the static Next.js archive
document.addEventListener('click', function(e){
 if(e.defaultPrevented||e.button!==0||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey)return;
 const a=e.target.closest&&e.target.closest('a[href]');
 if(!a||a.target||a.hasAttribute('download')||a.origin!==location.origin||a.getAttribute('href').startsWith('#'))return;
 e.preventDefault(); e.stopImmediatePropagation(); location.assign(a.href)
},true);
if(location.pathname.replace(/\/$/,'')==='/admin'){
 const lock=()=>document.querySelectorAll('input[type=password],form input,form button').forEach(n=>{n.disabled=true;n.title='Local archive. Administration is disabled.'});
 new MutationObserver(lock).observe(document.documentElement,{childList:true,subtree:true})
}
