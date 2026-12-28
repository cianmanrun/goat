import {base58} from './core.mjs'
const tokenURL=repo=>'https://raw.githubusercontent.com/'+repo+'/market-data/token.json'
export function pointer(value){
 if(value?.version!==1 || !Number.isSafeInteger(value.revision)||value.revision<1||typeof value.mint!=='string'||!Number.isFinite(Date.parse(value.updatedAt)))throw Error('Invalid release')
 if(value.mint!==''&&base58(value.mint,32)!==value.mint)throw Error('Invalid mint')
 if(value.testMint!==undefined&&(value.mint!==''||typeof value.testMint!=='string'||base58(value.testMint,32)!==value.testMint))throw Error('Invalid test address')
 return value
}
export function watchContract(cfg){
 const target=document.getElementById('contract'), foot=document.getElementById('contractStatus')
 let seq=0, busy=false, timer, errors=0, events, pending=false, nextSignal=0
 const authority='https://api.github.com/repos/'+cfg.repo+'/contents/token.json?ref=market-data'
 const relay='https://ntfy.sh/bidbrick-release-b451edf2d33e44b2a20060dce72e3e2e/sse'
 function render({mint:official,revision,testMint}){
  const mint=official||testMint
  if(seq>=revision)return
  seq=revision
  cfg.mint=official
  const node=document.createElement(mint?'button':'span')
  node.className=mint?'tool':'tool off'
  node.textContent=mint?(testMint?'TEST ':'CA ')+mint.slice(0,4)+'…'+mint.slice(-4):'CA: TBA'
  foot.replaceChildren()
  if(mint){
   node.type='button'
   node.dataset.ca=mint
   if(testMint)node.style.color='#f6bf58'
   node.title=(testMint?'Copy test CA (not $'+cfg.ticker+') · ':'Copy ')+mint
   node.setAttribute('aria-label',node.title)
   const link=document.createElement('a')
   link.className='link contract-full'
   link.href='https://solscan.io/token/'+mint
   link.textContent=mint
   link.rel='noopener noreferrer'
   link.target='_blank'
   foot.append(testMint?'Test CA only · $'+cfg.ticker+' is still TBA · ':'$'+cfg.ticker+' · ',link,document.createElement('br'))
  }else{
   node.title='$'+cfg.ticker+' has not launched'
   foot.textContent='$'+cfg.ticker+' has not launched. '
  }
  target.replaceChildren(node)
  target.dataset.revision=String(revision)
 }
 async function read(url,api){
  const res=await fetch(url,{cache:'no-store',headers:api?{Accept:'application/vnd.github.raw+json'}:{},signal:AbortSignal.timeout(4500)})
  if(!res.ok)throw Error('Feed unavailable')
  const update=pointer(await res.json())
  if(update.revision<seq){if(!api)return;throw Error('Old version')}
  if(errors)seq=0
  render(update)
  errors=0
 }
 async function poll(fast=true){
  clearTimeout(timer)
  if(document.hidden)return
  if(busy){pending=pending||fast;return}
  busy=true
  try{
   if(fast||!seq){
    nextCheck=Date.now()+120000
    try{await read(authority+'&t='+Date.now(),true);return}catch{}
   }
   await read(tokenURL(cfg.repo)+'?t='+Math.floor(Date.now()/10000),false)
  }catch{
   if(++errors>=3){
    const label=document.createElement('span')
    label.className='tool off';label.title='Cannot verify the latest contract. Retrying.'
    label.textContent='CA offline'
    target.replaceChildren(label)
    foot.textContent='Official address temporarily unavailable. '
   }
  }finally{
   busy=false
   if(pending){pending=false;poll()}
   else if(!document.hidden)timer=setTimeout(()=>poll(Date.now()>=nextCheck),errors?10000:15000)
  }
 }
 let nextCheck=0
 function check(){
  nextCheck=Date.now()+120000
  poll()
 }
 function connect(){
  if(document.hidden){events?.close();events=null;clearTimeout(timer);return}
  if(!events&&window.EventSource){
   events=new EventSource(relay)
   events.onmessage=e=>{
    // Untrusted public relay. Never accept an address, URL or other data from it.
    try{
     if(JSON.parse(e.data).message!=='invalidate-v1'||Date.now()<nextSignal)return
     nextSignal=Date.now()+2500
     check()
    }catch{}
   }
  }
  check()
 }
 document.addEventListener('visibilitychange',connect)
 window.addEventListener('online',connect)
 window.addEventListener('pagehide',()=>{events?.close();events=null;clearTimeout(timer)})
 window.addEventListener('pageshow',e=>{if(e.persisted)connect()})
 connect()
}
