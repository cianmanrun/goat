import qrcode from './qr.mjs'
import {invoice,USDC} from './core.mjs'

export function bill(p){
 const {payer,recipient,amount,url,memo}=invoice(p)
 return '<section class="bill"><small>Solana mainnet · Approved milestone '+(p.stage+1)+'</small><h2>'+amount+' USDC</h2>'+
 '<p>Only the selected sponsor should pay. Check both wallets and previous transfers before continuing. This is a direct transfer with no escrow or automatic refund.</p>'+
 '<dl><dt>From · sponsor</dt><dd>'+payer+'</dd><dt>To · builder</dt><dd>'+recipient+'</dd><dt>USDC mint</dt><dd>'+USDC+'</dd><dt>Required memo</dt><dd>'+memo+'</dd></dl>'+
 '<details id="pay"><summary>Review Solana Pay request</summary><p>Use a wallet that supports SPL payments with a memo. Check the exact amount, recipient, mint and memo before signing. Cancel if any field differs. Your wallet may charge network fees.</p>'+
 '<canvas id="code" aria-label="Solana Pay QR for the transfer above"></canvas><div class="go"><a class="btn primary" href="'+url.replaceAll('&','&amp;')+'">Open wallet</a></div>'+
 '<p>Recipient or token account not found? Ask the builder to check that the listed wallet and its Solana USDC account are active. Do not send to a replacement address.</p>'+
 '<p>A transfer with the wrong memo can still move funds. Check both wallet histories before retrying. Never pay twice.</p>'+
 '<p>Already sent? Wait until the payment is finalized. Submit its signature using the milestone action above.</p></details></section>'
}
export function drawBill(p){
 const canvas=document.querySelector('#code')
 if(!canvas)return
 const qr=qrcode(0,'M')
 qr.addData(invoice(p).url)
 qr.make()
 const n=qr.getModuleCount()
 canvas.width=canvas.height=(n+8)*5
 const ctx=canvas.getContext('2d')
 ctx.fillStyle='#fff'
 ctx.fillRect(0,0,canvas.width,canvas.height)
 ctx.fillStyle='#000'
 for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(qr.isDark(y,x))ctx.fillRect((x+4)*5,(y+4)*5,5,5)
}
export const tracker='<section><h2>Track a submission</h2><p>Paste the GitHub issue number or link after you publish. A check can take a few minutes.</p><form id="track" class="go"><input required aria-label="Issue number or link" id="issue" placeholder="Issue number or URL"><button class="btn" type="submit">Check status</button></form><p id="outcome" role="status"></p></section>'
export function track(repo){
 const form=document.querySelector('#track'),output=document.querySelector('#outcome')
 const base='https://github.com/'+repo
 function link(href,label){
  const a=document.createElement('a')
  a.className='link';a.href=href;a.textContent=label
  output.append(' ',a)
 }
 form.onsubmit=async e=>{
  e.preventDefault()
  const input=form.querySelector('input').value.trim()
  const path=base+'/issues/'
  const id=input.startsWith(path)?input.slice(path.length):input.replace(/^#/,'')
  if(!/^[1-9]\d{0,9}$/.test(id)){output.textContent='Enter the issue number from this repository.';return}
  output.textContent='Reading submission #'+id+'…'
  const button=form.querySelector('button')
  button.disabled=true
  try{
   const res=await fetch('https://raw.githubusercontent.com/'+repo+'/market-data/status/'+id+'.json?t='+Date.now(),{cache:'no-store',signal:AbortSignal.timeout(6000)})
   if(res.status===404){
    output.textContent='No decision available. Check the issue number and the workflow before submitting again.'
    link(base+'/actions/workflows/records.yml','View runs')
   }else{
    if(!res.ok)throw Error()
    const data=await res.json()
    if(data.issue!==Number(id))throw Error()
    if(data.status==='accepted'&&/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(data.mint)){
     output.textContent='Coin metadata accepted. Reconnect the creator wallet in the original browser to check launch status.'
     link('launch/','Resume launch')
     link('coin/?mint='+data.mint,'Check mint')
    }else if(data.status==='accepted'&&data.project===0){
     output.textContent='Metadata accepted. Check the transaction separately.'
     link('launch/','Resume launch')
    }else if(data.status==='accepted'&&Number.isSafeInteger(data.project)){
     output.textContent='Accepted · Issue #'+id+'.'
     link('project/?id='+data.project,'View project')
    }else if(data.status==='rejected')output.textContent='Rejected · '+data.reason
    else throw Error()
    if(/^\d+$/.test(data.run))link(base+'/actions/runs/'+data.run,'Workflow')
   }
  }catch{output.textContent='Could not load the decision. Check the public issue and try again.'}
  finally{button.disabled=false;link(path+id,'Issue #'+id)}
 }
}
