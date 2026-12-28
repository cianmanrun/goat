import {getWallets} from '@wallet-standard/app'
import {checkProof,ownership,accountOf} from './proof.mjs'
import {duplicate,prepare,send,verifySigned,rpc,chain} from './payment.mjs'
import {invoice,replay,base58} from '../market/core.mjs'

const $=selector=>document.querySelector(selector)
const registry=getWallets()
const short=v=>v.slice(0,4)+'…'+v.slice(-4)
const dialog=$('#walletDialog')
const button=(label,action,primary=false)=>{
 const b=document.createElement('button')
 b.type='button';b.className='btn'+(primary?' primary':'');b.textContent=label;b.onclick=action
 return b
}
let session,unsubscribe,serial=0,connecting=false,notify
const remember='bidbrick.wallet.v1'
const supports=(w,f)=>w.features?.[f]
const installed=()=>registry.get().filter(w=>w.chains.includes(chain)&&supports(w,'standard:connect'))
function reset(){
 serial++
 unsubscribe?.();unsubscribe=null;session=null
 try{sessionStorage.removeItem(remember)}catch{}
 sync()
}
function sync(){
 document.dispatchEvent(new Event("walletchanged"))
 const addr=session?.account.address
 const header=$('#walletButton')
 if(!header)return
 header.textContent=addr?short(addr):'Connect wallet'
 header.title=addr||'Connect a Solana wallet'
 header.dataset.connected=addr?'yes':'no'
 const field=$('#edit [name=recipient],#edit [name=payer]')
 if(field){
  field.readOnly=true
  field.placeholder='Connect a Solana wallet'
  field.value=addr||''
  field.title=addr||''
  $('#chooseWallet').textContent=addr?'Manage wallet':'Connect wallet'
 }
}
function open(title,subtitle){
 dialog.innerHTML='<small>BidBrick · Solana</small><h2 id="walletTitle"></h2><p id="walletInfo"></p><div id="walletBody"></div><p class="error" role="alert"></p><div class="go" id="walletActions"></div>'
 $('#walletTitle').textContent=title
 $('#walletInfo').textContent=subtitle
 $('#walletActions').append(button('Close',()=>dialog.close()))
 if(!dialog.open)dialog.showModal()
}
const problem=message=>{dialog.querySelector('.error').textContent=message}
async function connect(w,prior){
 if(connecting||session)return
 connecting=true
 const ticket=++serial
 try{
  const {accounts}=prior?{accounts:w.accounts}:await w.features['standard:connect'].connect()
  if(ticket!==serial||(!prior&&!dialog.open))return
  const account=accounts.find(a=>a.chains.includes(chain)&&(!prior||a.address===prior))
  if(!account)throw Error()
  base58(account.address,32)
  session={wallet:w,account}
  try{sessionStorage.setItem(remember,JSON.stringify([w.name,account.address]))}catch{}
  unsubscribe=w.features['standard:events']?.on('change',ev=>{
   if(ev.accounts&&ev.accounts[0]?.address!==account.address){
    reset();dialog.close();$('#review').close()
    notify('Wallet changed. Reconnect and check the selected account.')
   }
  })
  sync()
  if(!prior){dialog.close();notify('Connected · '+short(account.address))}
 }catch{if(!prior)problem('Connection declined or no Solana mainnet account available. Unlock your wallet and try again.')}
 finally{connecting=false}
}
export function choose(){
 if(session){
  const {wallet,account}=session
  open(wallet.name,account.address)
  const msg=document.createElement('p')
  msg.textContent='Connection shares your address only. Publishing and payments require separate approval.'
  $('#walletBody').append(msg)
  $('#walletActions').prepend(button('Disconnect',async()=>{
   reset();dialog.close()
   try{await wallet.features['standard:disconnect']?.disconnect()}catch{}
   notify('Disconnected from BidBrick')
  },true))
  return
 }
 open('Connect wallet','Select a detected Solana wallet. Connecting does not sign a message or move funds.')
 const render=()=>{
  const body=$('#walletBody')
  body.replaceChildren()
  for(const w of installed()){
   const b=button(w.name,()=>connect(w))
   const img=document.createElement('img')
   img.width=24;img.height=24;img.alt=''
   if(/^data:image\//.test(w.icon)){img.src=w.icon;b.prepend(img)}
   b.classList.add('wallet-option')
   body.append(b)
  }
  if(!body.childElementCount)body.textContent='No compatible wallet detected. Open this page inside a Solana wallet browser or install a Wallet Standard extension, then retry.'
 }
 render()
 const off=registry.on('register',render)
 dialog.addEventListener('close',()=>{off();serial++},{once:true})
 $('#walletActions').prepend(button('Refresh list',render))
}
export function mount(say){
 notify=say
 $('#walletButton').onclick=choose
 sync()
 function restore(){
  try{
   const [name,addr]=JSON.parse(sessionStorage.getItem(remember))
   const w=installed().find(w=>w.name===name&&w.accounts[0]?.address===addr)
   if(w&&!session&&!dialog.open)connect(w,addr)
  }catch{}
 }
 restore()
 registry.on('register',restore)
 registry.on('unregister',()=>{if(session&&!installed().includes(session.wallet)){reset();dialog.close();$('#review').close()}})
}
export function initEditor(){
 const field=$('#edit [name=recipient],#edit [name=payer]')
 const control=button('Connect wallet',choose)
 control.id='chooseWallet'
 field.closest('label').after(control)
 sync()
}
function active(s,addr){
 if(!s||s!==session||s.account.address!==addr||!s.wallet.accounts.some(a=>a.address===addr))throw Error('Reconnect the correct wallet and try again.')
}
export function signReview(t,d,done){
 const box=$('#review'),s=session
 box.insertAdjacentHTML('beforeend','<label>Publishing GitHub username<input id="ownerLogin" placeholder="GitHub username" autocomplete="off" maxlength="40"></label><p>Sign one free message to link this wallet, GitHub account and exact proposal. No transfer or token approval. Publish the unchanged record within 30 minutes.</p><p role="alert" class="error"></p><div class="go" id="proofActions"></div>')
 const name=$('#ownerLogin')
 try{name.value=sessionStorage.getItem('bidbrick.login')||''}catch{}
 const sign=button('Sign ownership message',async()=>{
  sign.disabled=true
  const err=box.querySelector('.error')
  try{
   const addr=accountOf(t,d)
   active(s,addr)
   const feature=s.wallet.features['solana:signMessage']
   if(!feature)throw Error('Select a Solana wallet with message signing support.')
   const login=name.value.trim().replace(/^@/,'')
   if(!/^[A-Za-z0-9-]{1,39}$/.test(login))throw Error('Enter your GitHub username.')
   err.textContent='Checking GitHub account…'
   const r=await fetch('https://api.github.com/users/'+login,{signal:AbortSignal.timeout(8000)})
   if(!r.ok)throw Error(r.status===404?'GitHub user not found.':'GitHub unavailable or rate limited. Try again later.')
   const user=await r.json()
   if(user.login.toLowerCase()!==login.toLowerCase()||user.type!=='User'||!Number.isSafeInteger(user.id))throw Error('Use the personal GitHub account you will publish from.')
   const issued=Date.now(),nonce=crypto.randomUUID().replaceAll('-','')
   const meta={issued,nonce,uid:user.id,who:user.login}
   const message=await ownership(t,d,meta)
   active(s,addr)
   if(!box.open||!sign.isConnected)return
   err.textContent='Approve the message in your wallet.'
   const [signed]=await feature.signMessage({account:s.account,message})
   active(s,addr)
   const binding=await checkProof({...meta,at:Date.now(),t,d},{issued,nonce,signature:btoa(String.fromCharCode(...signed.signature))})
   if(!box.open||!sign.isConnected)return
   try{sessionStorage.setItem('bidbrick.login',user.login)}catch{}
   done(binding,user.login)
  }catch(e){
   err.textContent=/GitHub|Reconnect|Select a Solana/.test(e.message)?e.message:'Message declined or signature could not be verified. No funds moved. Try again.'
  }finally{sign.disabled=false}
 },true)
 $('#proofActions').append(button('Back',()=>box.close()),sign)
}
const receiptKey=bill=>'bidbrick.payment.'+bill.memo+'.'+bill.payer
function stored(bill){
 const raw=localStorage.getItem(receiptKey(bill))
 if(raw){
  const record=JSON.parse(raw)
  base58(record.sig,64)
  return record
 }
}
const delay=t=>new Promise(resolve=>setTimeout(resolve,t))
async function receipt(bill,record,node,attach){
 const link=document.createElement('a'),text=document.createElement('p')
 link.href='https://solscan.io/tx/'+record.sig
 link.textContent='Inspect transfer · '+short(record.sig)
 link.className='link';link.target='_blank';link.rel='noopener noreferrer'
 node.replaceChildren(link,text)
 const retry=button('Check payment',()=>receipt(bill,record,node,attach))
 text.textContent='Waiting for finality. Do not send again.'
 for(let i=0;i<21&&text.isConnected;i++){
  try{
   const {value:[status]}=await rpc('getSignatureStatuses',[record.sig],{searchTransactionHistory:true})
   if(status?.confirmationStatus==='finalized'){
    if(status.err){
     text.textContent='The transaction failed on chain. Check Solscan before retrying.'
     if(stored(bill)?.sig===record.sig)localStorage.removeItem(receiptKey(bill))
     return
    }
    text.textContent='Finalized. Attach the signature with your sponsor account for verification.'
    node.append(button('Attach transaction',()=>attach(record.sig),true))
    return
   }
   if(!status&&record.limit&&await rpc('getBlockHeight',{commitment:'finalized'})>record.limit){
    text.textContent='The signing window closed without a reported transfer. Check wallet history and Solscan before trying again.'
    node.append(retry,button('Review missing transfer',async()=>{
     if(!confirm('Only clear the local hold if you checked that this payment never landed. Continue?'))return
     try{
      const {value:[check]}=await rpc('getSignatureStatuses',[record.sig],{searchTransactionHistory:true})
      if(check||await duplicate(bill))throw Error()
      if(stored(bill)?.sig===record.sig)localStorage.removeItem(receiptKey(bill))
      location.reload()
     }catch{text.textContent='Unable to exclude an earlier transfer. Do not pay again.'}
    }))
    return
   }
  }catch{break}
  await delay(3000)
 }
 text.textContent='Finality not confirmed. Check the saved signature. Do not repeat the payment.'
 node.append(retry)
}
async function fresh(p,bill){
 const r=await fetch('https://api.github.com/repos/cianmanrun/goat/contents/market.json?ref=market-data&t='+Date.now(),{headers:{Accept:'application/vnd.github.raw+json'},cache:'no-store',signal:AbortSignal.timeout(8500)})
 if(!r.ok)throw Error('Cannot check the latest approval. Try again later.')
 const a=replay(await r.json())
 const latest=a.projects.get(p.id)
 if(a.rejected.length||!latest||latest.closed||latest.phase!=='Awaiting payment'||invoice(latest).url!==bill.url||latest.chosen.d.payer!==bill.payer)throw Error('This invoice is no longer current. Refresh the project.')
 for(const entry of [latest,latest.chosen])await checkProof(entry,entry.binding)
}
export function initPayment(p,attach){
 const card=$('.bill')
 if(!card)return
 const bill=invoice(p),msg=document.createElement('div'),btn=button('Pay with wallet',review,true)
 const row=document.createElement('div')
 row.className='go'
 row.append(btn)
 msg.setAttribute('role','status')
 $('#pay').before(row,msg)
 function track(record){
  btn.hidden=true;$('#pay').hidden=true
  receipt(bill,record,msg,attach)
 }
 try{
  const prior=stored(bill)
  if(prior){track(prior);return}
 }catch{msg.textContent='Allow local storage to keep your transaction signature.'}
 async function guard(s){
  active(s,bill.payer)
  const prior=stored(bill)
  if(prior){track(prior);throw Error('A payment is already being tracked.')}
  await fresh(p,bill)
  const sig=await duplicate(bill)
  if(sig){
   track({sig})
   throw Error('A previous transfer has the same memo. Check the receipt.')
  }
  active(s,bill.payer)
 }
 async function review(){
  const s=session
  if(!s){choose();return}
  if(s.account.address!==bill.payer){msg.textContent='Switch to the sponsor wallet shown above before paying.';return}
  const feature=s.wallet.features['solana:signTransaction']
  if(!feature){msg.textContent='This wallet cannot sign a standalone transaction. Use the Solana Pay option.';return}
  open('Review payment','Checking the approval, recent transfers, balances and network fees…')
  const body=$('#walletBody')
  const visible=()=>dialog.open&&body.isConnected
  try{
   await guard(s)
   const plan=await prepare(bill)
   if(!visible())return
   $('#walletInfo').textContent=bill.amount+' USDC · Solana mainnet'
   const list=document.createElement('dl')
   for(const [name,value] of [['From',bill.payer],['To',bill.recipient],['Memo',bill.memo],['Network fee',plan.fee/1e9+' SOL'],['Account creation',plan.rent/1e9+' SOL']]){
    const dt=document.createElement('dt'),dd=document.createElement('dd')
    dt.textContent=name;dd.textContent=value;list.append(dt,dd)
   }
   body.append(list,'Simulation passed. Check the amount and both addresses in your wallet. Approval sends this payment directly to the builder.')
   const sign=button('Sign and send',async()=>{
    sign.disabled=true
    const authorize=async()=>{
     try{
      problem('Checking for earlier payments…')
      await guard(s)
      if(await rpc('getBlockHeight',{commitment:'confirmed'})+8>=plan.limit)throw Error('Payment request expired. Close and review again.')
      if(!visible())return
      active(s,bill.payer)
      problem('Waiting for your wallet…')
      const [out]=await feature.signTransaction({account:s.account,chain,transaction:plan.bytes.slice()})
      const signed=new Uint8Array(out.signedTransaction)
      const sig=await verifySigned(plan,bill.payer,signed)
      if(!visible())return
      problem('Verifying the approved transaction…')
      await guard(s)
      if(!visible())return
      const record={sig,limit:plan.limit}
      localStorage.setItem(receiptKey(bill),JSON.stringify(record))
      dialog.close()
      btn.hidden=true;$('#pay').hidden=true
      msg.textContent='Submitting signed transaction…'
      try{await send(signed,sig)}finally{track(record)}
     }catch(e){
      if(visible())problem(/^(A previous|A payment|Cannot|Payment request|Reconnect|This invoice|Solana mainnet|The signed)/.test(e.message)?e.message:'Payment canceled or verification failed. BidBrick did not submit a transfer. Review again.')
     }
    }
    if(navigator.locks)await navigator.locks.request(receiptKey(bill),authorize)
    else await authorize()
   },true)
   $('#walletActions').append(sign)
  }catch(e){if(visible())$('#walletInfo').textContent=e.message||'Cannot prepare this transfer.'}
 }
}

export const connected=()=>session
export const checkConnected=active
export {previewCost,authorize,quote,signLaunch,status,listings,checkProject} from './launch.mjs'
