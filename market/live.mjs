import {base58} from './core.mjs'
const tokenURL=repo=>'https://raw.githubusercontent.com/'+repo+'/market-data/token.json'
export function pointer(value){
 if(value?.version!==1 || !Number.isSafeInteger(value.revision)||value.revision<1||typeof value.mint!=='string'||!Number.isFinite(Date.parse(value.updatedAt)))throw Error('Invalid release')
 if(value.mint!==''&&base58(value.mint,32)!==value.mint)throw Error('Invalid mint')
 return value
}
export function watchContract(cfg){
 const target=document.getElementById('contract'), foot=document.getElementById('contractStatus')
 let seq=0, busy=false, timer, errors=0
 function render({mint,revision}){
  if(seq>=revision)return
  seq=revision
  cfg.mint=mint
  const node=document.createElement(mint?'button':'span')
  node.className=mint?'tool':'tool off'
  node.textContent=mint?'CA '+mint.slice(0,4)+'…'+mint.slice(-4):'CA: TBA'
  foot.replaceChildren()
  if(mint){
   node.type='button'
   node.dataset.ca=mint
   node.title='Copy '+mint
   node.setAttribute('aria-label',node.title)
   const link=document.createElement('a')
   link.className='link contract-full'
   link.href='https://solscan.io/token/'+mint
   link.textContent=mint
   link.rel='noopener noreferrer'
   link.target='_blank'
   foot.append('$'+cfg.ticker+' · ',link,document.createElement('br'))
  }else{
   node.title='$'+cfg.ticker+' has not launched'
   foot.textContent='$'+cfg.ticker+' has not launched. '
  }
  target.replaceChildren(node)
  target.dataset.revision=String(revision)
 }
 async function poll(){
  clearTimeout(timer)
  if(busy||document.hidden)return
  busy=true
  const now=performance.now()
  try{
   const url=tokenURL(cfg.repo)+'?t='+Math.floor(Date.now()/1000)
   const res=await fetch(url,{cache:'no-store',signal:AbortSignal.timeout(4800)})
   if(!res.ok)throw Error('Feed unavailable')
   const update=pointer(await res.json())
   if(update.revision<seq)throw Error('Old version')
   if(errors)seq=0
   render(update)
   errors=0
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
   const delay=errors?Math.min(30000,1400*2**errors):(1250)
   if(!document.hidden)timer=setTimeout(poll,Math.max(200,delay-(performance.now()-now)))
  }
 }
 document.addEventListener('visibilitychange',poll)
 window.addEventListener('online',poll)
 window.addEventListener('pageshow',e=>{if(e.persisted)poll()})
 poll()
}
