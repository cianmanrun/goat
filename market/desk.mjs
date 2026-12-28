import {base58} from './core.mjs'
export const draftFields=['name','symbol','description','website','twitter','telegram','share','purchase']
const receiptsKey='bidbrick.receipts.1', watchKey='bidbrick.starred.1'
function read(key,fallback){
 try{return JSON.parse(localStorage.getItem(key))??fallback}catch{return fallback}
}
export const draftKey=id=>'bidbrick.launch.1.'+id
export function saveDraft(id,fields,project,image){
 const data=Object.fromEntries(draftFields.map(k=>[k,fields.namedItem(k).value]))
 localStorage.setItem(draftKey(id),JSON.stringify({data,project,image}))
}
export function loadDraft(id){
 const draft=read(draftKey(id),null)
 if(!draft||!Number.isSafeInteger(draft.project)||typeof draft.image!=='string'||!/^[A-Za-z0-9+/=]{0,51000}$/.test(draft.image)||!draftFields.every(k=>typeof draft.data?.[k]==='string'))return null
 return draft
}
export const clearDraft=id=>localStorage.removeItem(draftKey(id))
export function validReceipt(r){
 try{
  return base58(r.mint,32)===r.mint&&base58(r.creator,32)===r.creator&&base58(r.sig,64)===r.sig&&
   /^[A-Z0-9_]{1,10}$/.test(r.symbol)&&Number.isInteger(r.bps)&&r.bps>=0&&r.bps<=10000&&
   Number.isSafeInteger(r.project)&&r.project>=0&&typeof r.buy==='string'&&/^\d{1,16}$/.test(r.buy)
 }catch{return false}
}
export function receipts(){
 const rows=read(receiptsKey,[])
 return Array.isArray(rows)?rows.filter(validReceipt):[]
}
export function saveReceipt(entry){
 const {mint,creator,symbol,project,bps,buy}=entry.record
 const r={mint,creator,symbol,project,bps,buy,sig:entry.sig}
 if(!validReceipt(r))throw Error('Invalid launch receipt.')
 localStorage.setItem(receiptsKey,JSON.stringify([r,...receipts().filter(x=>x.mint!==mint)].slice(0,100)))
 return r
}
export function watchList(){
 const rows=read(watchKey,[])
 return new Set(Array.isArray(rows)?rows.filter(x=>typeof x==='string'):[])
}
export function toggleWatch(mint){
 base58(mint,32)
 const list=watchList()
 if(list.has(mint))list.delete(mint)
 else list.add(mint)
 localStorage.setItem(watchKey,JSON.stringify([...list]))
 return list.has(mint)
}
export function filterCoins(rows,{text='',group='',order='',creator,project,watch=new Set()}={}){
 const term=text.trim().replace(/^\$/,'').toLowerCase()
 const matches=rows.filter(d=>
  (!project||d.project===project)&&
  (group==='mine'?!!creator&&d.creator===creator:group==='saved'?watch.has(d.mint):group==='projects'?d.project>0:group==='solo'?!d.project:true)&&
  [d.mint,d.creator,d.symbol,d.name,d.project?'#'+d.project:''].some(x=>x.toLowerCase().includes(term)))
 const measure=d=>order==='share'?d.bps:order==='volume'?d.pool?.volume?.h24:d.pool?.marketCap
 if(['share','cap','volume'].includes(order))matches.sort((a,b)=>(measure(b)??-1)-(measure(a)??-1))
 return matches
}
export function receiptPanel(el){
 const rows=receipts()
 el.innerHTML='<div class="between"><h2>Launch receipts</h2><a class="link" href="launch/">Resume a launch</a></div>'+
 '<p>Finalized launches recorded in this browser. Open the transaction to verify it independently. Reconnect the original wallet to resume a pending launch.</p>'+
 (rows.length?rows.map((d,i)=>'<div class="receiptrow"><a href="coin/?mint='+d.mint+'" class="link">$'+d.symbol+'</a><code>'+d.mint+'</code><span>'+(d.project?'#'+d.project+' · '+d.bps/100+'%':'Independent')+'</span><a class="link" target="_blank" rel="noopener" href="https://solscan.io/tx/'+d.sig+'">Transaction</a><button class="btn" data-export="'+i+'">JSON</button></div>').join(''):'<a class="btn" href="coins/?view=saved">View saved coins</a>')
 for(const button of el.querySelectorAll('[data-export]'))button.onclick=()=>{
  const r=rows[Number(button.dataset.export)]
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob([JSON.stringify(r,null,2)],{type:'application/json'}))
  a.download='bidbrick-'+r.mint+'.json'
  a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)
 }
}
