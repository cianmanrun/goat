import {saveDraft,loadDraft,clearDraft,saveReceipt,watchList,toggleWatch,filterCoins} from './desk.mjs'
import {previewCost} from './wallet.mjs'
import {authorize,quote,signLaunch,status,listings,checkProject,connected,checkConnected,choose} from './wallet.mjs'
import {asset,coin,lamports,metadata,digest,eligible,root,required} from './coin-data.mjs'
import {settings} from './config.mjs'
import {replay} from './core.mjs'
const $=s=>document.querySelector(s),query=new URLSearchParams(location.search)
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'<':'&lt;','>':'&gt;','&':'&amp;',"'":'&#39;','"':'&quot;'}[c]))
const outside=(url,text)=>'<a class="link" target="_blank" rel="noopener noreferrer nofollow" href="'+esc(url)+'">'+esc(text)+'</a>'
const fmt=(n,d=6)=>Number(n).toLocaleString('en-US',{maximumFractionDigits:d})
const sol=n=>fmt(n/1e9,9)+' SOL'
const short=x=>x.slice(0,6)+'…'+x.slice(-6)
const line=(k,v)=>'<div class="cline"><span>'+k+'</span><strong>'+v+'</strong></div>'
const link=(url,label,alt=false)=>'<a class="btn '+(alt?'':'primary')+'" href="'+esc(url)+'">'+esc(label)+'</a>'
const github='https://github.com/'+settings.repo
const head=(k,h,p,action)=>'<div class="chead"><div><div class="ey">'+k+'</div><h1>'+h+'</h1><p>'+p+'</p></div>'+action+'</div>'
const get=async(url,options={})=>{
 const r=await fetch(url,{signal:AbortSignal.timeout(12000),cache:'no-store',...options})
 if(!r.ok)throw Error('Source unavailable ('+r.status+'). Retry in a moment.')
 return r
}
async function read(file,fresh=false){
 const path=file+'.json'
 if(fresh)try{return await (await get('https://api.github.com/repos/'+settings.repo+'/contents/'+path+'?ref=market-data',{headers:{Accept:'application/vnd.github.raw+json'}})).json()}catch{}
 return (await get(root+path+'?v='+Math.floor(Date.now()/15000))).json()
}
const projects=async()=>replay(await read('market',true)).projects
const check=async d=>{if(d.project)await checkProject(d,(await projects()).get(d.project))}
async function store(id,data){
 const db=await new Promise((resolve,reject)=>{
  const r=indexedDB.open('bidbrick-mints',1)
  r.onupgradeneeded=()=>r.result.createObjectStore('pending')
  r.onerror=()=>reject(Error('Enable browser storage to resume a launch.'))
  r.onsuccess=()=>resolve(r.result)
 })
 try{return await new Promise((resolve,reject)=>{
  const tx=db.transaction('pending',data===undefined?'readonly':'readwrite'),s=tx.objectStore('pending')
  const r=data===undefined?s.get(id):data?s.put(data,id):s.delete(id)
  tx.oncomplete=()=>resolve(r.result)
  tx.onabort=()=>reject(Error('Browser storage failed. Keep this tab open and retry.'))
 })}finally{db.close()}
}
async function artwork(file){
 required(file&&['image/png','image/jpeg','image/webp'].includes(file.type)&&file.size<=5*1024*1024,'Choose a PNG, JPEG or WebP up to 5 MB.')
 const pic=await createImageBitmap(file)
 try{
  const side=Math.min(pic.width,pic.height)
  required(side>=128,'Choose an image at least 128 px on each side.')
  const c=document.createElement('canvas'),ctx=c.getContext('2d')
  for(const size of [512,384,256,192]){
   c.width=c.height=size
   ctx.fillStyle='#141413';ctx.fillRect(0,0,size,size)
   ctx.drawImage(pic,(pic.width-side)/2,(pic.height-side)/2,side,side,0,0,size,size)
   for(const quality of [.92,.8,.65]){
    const s=c.toDataURL('image/jpeg',quality).split(',')[1]
    if(s.length<=51000)return s
   }
  }
  throw Error('Choose a less detailed image.')
 }finally{pic.close()}
}
const field=(k,label,n,ph='',type='text',more='')=>'<label>'+label+'<input type="'+type+'" name="'+k+'" maxlength="'+n+'" placeholder="'+ph+'" '+more+'></label>'
const journey=active=>'<ol class="journey">'+['Details','Publish','Sign','Confirm'].map((text,i)=>'<li class="'+(i<active?'done':i===active?'active':'')+'"><span>'+('0'+(i+1))+'</span> '+text+'</li>').join('')+'</ol>'
const pressArt='<pre class="coinart" aria-hidden="true">     ▄████████▄\n   ▄██▀      ▀██▄\n   ██  ▄████▄  ██░\n   ██   ▄██▀   ██░\n   ██  ▀████▀  ██░\n   ▀██▄      ▄██▀░\n     ▀████████▀░░\n       ░░░░░░░░</pre>'
function launch(){
 const target=Number(query.get('project'))||0
 $('#press').innerHTML=head('Pump.fun / Solana mainnet','Launch a coin','Create a token on Pump and optionally share creator fees with a builder. You keep control of your wallet.',link('coins/','Browse coins',true))+
 '<div id="journey">'+journey(0)+'</div><div class="pressgrid"><form id="forge"><div class="draftbar"><small id="draftstatus">Draft saved on this device as you type</small><button type="button" class="link" id="wipe" hidden>Clear draft</button></div><div class="cstep"><b>01</b> Coin details</div>'+
 '<div class="double">'+field('name','Name',32,'Coin name','text','required')+field('symbol','Ticker',10,'SYMBOL','text','required pattern="[a-zA-Z0-9_]{1,10}"')+'</div>'+
 '<label>Artwork<input type="file" accept="image/png,image/webp,image/jpeg" id="pick" class="clipped"><span class="pick" tabindex="0" role="button">Choose image</span></label><small id="filename">PNG, JPEG or WebP · 5 MB max · cropped square</small>'+
 '<label>Description <span>optional</span><textarea name="description" rows="3" maxlength="500" placeholder="What will this community build?"></textarea></label>'+
 '<details><summary>Website & social links</summary>'+field('website','Website',200,'https://','url')+'<div class="double">'+field('twitter','X',200,'https://x.com/','url')+field('telegram','Telegram',200,'https://t.me/','url')+'</div></details>'+
 '<div class="cstep"><b>02</b> Creator fees</div><label>Support a project<select id="support"><option value="0">Keep all creator fees</option></select></label><small id="choices">Checking verified projects…</small><div id="split" hidden>'+field('share','Project share (%)',6,'20','number','min="0.01" max="100" step="0.01" value="20"')+'<p id="beneficiary"></p><p>Treat this split as permanent. It applies to creator fees, not supply or volume. It does not replace an agreed USDC milestone payment.</p></div>'+
 '<div class="cstep"><b>03</b> First buy</div>'+field('purchase','Amount in SOL',17,'0','text','inputmode="decimal" required value="0"')+'<small>Zero skips the buy. Account rent and network fees still apply. The minimum received is 99% of the simulated token output.</small>'+
 '<div class="costbox"><button type="button" id="preflight" class="btn">Estimate cost</button><small>Read-only · no signature</small><div id="early" role="status"></div></div>'+
 '<p>Use only artwork you have rights to publish. The next step signs a free message. You’ll submit the public metadata in a GitHub issue before approving a transaction here.</p>'+
 '<button class="btn primary wide" id="prepare">Connect wallet</button></form>'+
 '<aside><div id="coinpreview"></div><div id="checkpoint"></div><div class="cnote"><strong>Before you sign</strong><p>Keep this browser profile until launch. The temporary mint key stays on this device. Your wallet remains the creator.</p><p>Supply and pricing follow Pump’s standard SOL curve. BidBrick charges no additional launch fee.</p></div></aside></div><div id="pressmsg" role="status"></div>'
 const form=$('#forge'),f=form.elements,support=$('#support')
 let list=new Map(),image='',entry,plan,locked=false,timer,epoch=0,picSeq=0,loading=true
 const saved=loadDraft(target)
 let intended=saved?.project??target,revision=0,clock
 if(saved){
  for(const [k,value] of Object.entries(saved.data))if(typeof value==='string'&&['name','symbol','description','website','twitter','telegram','share','purchase'].includes(k))f.namedItem(k).value=value
  image=saved.image
  if(image)$('#filename').textContent='Artwork restored from this device'
  if(saved.data.website||saved.data.twitter||saved.data.telegram)form.querySelector('details').open=true
  $('#draftstatus').textContent='Draft restored from this device'
  $('#wipe').hidden=false
 }
 function edited(){
  revision++;$('#early').textContent=''
  try{
   saveDraft(target,f,intended,image)
   $('#draftstatus').textContent='Draft saved on this device'
   $('#wipe').hidden=false
  }catch{$('#draftstatus').textContent='Browser storage unavailable. Draft not saved.'}
  preview()
 }
 $('#wipe').onclick=()=>{
  if(confirm('Clear this unsigned draft and its artwork from this browser?')){clearDraft(target);location.reload()}
 }
 const message=s=>{$('#pressmsg').textContent=s;if(s)$('#pressmsg').scrollIntoView({block:'nearest'})}
 const safe=fn=>async e=>{
  e?.preventDefault()
  if(locked)return
  locked=true;message('');const button=e?.currentTarget
  if(button)button.disabled=true
  try{await fn()}catch(err){message(err.message||'Request cancelled. Please retry.')}
  finally{locked=false;if(button)button.disabled=false}
 }
 function preview(){
  const d=entry?.record,p=list.get(Number(support.value))
  const pct=d?d.bps/100:p?Number(f.share.value):0
  $('#split').hidden=!p;f.share.disabled=!p
  if(p)$('#beneficiary').innerHTML='Project #'+p.id+' · '+esc(p.d.title)+'<br>'+outside('https://solscan.io/account/'+p.d.recipient,p.d.recipient)
  const art=entry?.image||image
  $('#coinpreview').innerHTML='<div class="ey">'+(entry?'Your launch':'Live preview')+'</div><div class="identity">'+(art?'<img alt="Artwork" src="data:image/jpeg;base64,'+art+'">':pressArt)+'<div><h2>'+esc(d?.name||f.namedItem('name').value||'Your coin')+'</h2><strong>$'+esc(d?.symbol||f.symbol.value.toUpperCase()||'TICKER')+'</strong></div></div><p>'+esc(d?.description||f.description.value)+'</p>'+
   line('Pair','SOL')+line('Creator',fmt(100-pct,2)+'%')+line('Project',fmt(pct,2)+'%')+line('First buy',d?sol(Number(d.buy)):esc(f.purchase.value||'0')+' SOL')+
   (connected()?line('Wallet',short(connected().account.address)):'')
  $('#prepare').textContent=connected()?'Sign metadata message':'Connect wallet'
 }
 $('#prepare').onclick=e=>{if(!connected()){e.preventDefault();choose()}}
 form.oninput=e=>{if(e.target===support)intended=Number(support.value);edited()};support.onchange=()=>{intended=Number(support.value);edited()}
 $('.pick').onkeydown=e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();$('#pick').click()}}
 $('#pick').onchange=async()=>{
  const file=$('#pick').files[0],id=++picSeq
  image='';message('');preview()
  try{const value=await artwork(file);if(id===picSeq){image=value;$('#filename').textContent=file.name;edited()}}
  catch(err){message(err.message);$('#filename').textContent='Choose another image'}
 }
 projects().then(items=>{
  list=new Map([...items].filter(([,p])=>eligible(p)))
  for(const [id,p] of list)support.add(new Option('#'+id+' · '+p.d.title,id))
  if(intended&&list.has(intended))support.value=intended
  $('#choices').textContent=list.size?'Only open projects with a verified recipient appear here.':'No open projects with a verified wallet. You can still launch independently.'
  if(intended&&!list.has(intended)){
   support.add(new Option('Unavailable project #'+intended,intended,true,true));support.selectedOptions[0].disabled=true
   $('#choices').textContent='The saved project is unavailable. Choose another project or explicitly keep all creator fees.'
  }
  loading=false;preview()
 }).catch(()=>{$('#choices').textContent='Project directory unavailable. Reload to choose a recipient.'})
 async function details(s){
  required(image,'Select artwork and wait for the preview.')
  const getv=k=>f.namedItem(k).value.trim(),p=list.get(Number(support.value))
  required(!intended||p,loading?'Wait for the project directory.':'Select an open project or start a separate launch from the navigation.')
  const d={name:getv('name'),symbol:getv('symbol').toUpperCase(),description:getv('description'),website:getv('website'),twitter:getv('twitter'),telegram:getv('telegram'),project:p?.id||0,recipient:p?.d.recipient||'',bps:p?Math.round(Number(f.share.value)*100):0,buy:lamports(getv('purchase')),imageHash:await digest(Uint8Array.from(atob(image),c=>c.charCodeAt(0)))}
  required(!await store(s.account.address),'Reconnect to resume your pending launch.')
  await check(d)
  checkConnected(s,s.account.address)
  return d
 }
 $('#preflight').onclick=safe(async()=>{
  const s=connected(),id=revision
  if(!s){choose();return}
  if(!form.reportValidity())return
  const out=$('#early')
  out.textContent='Checking wallet and simulating costs…'
  try{
   const d=await details(s)
   const q=await previewCost(d,s.account.address)
   if(id!==revision||s!==connected())return
   out.innerHTML=line('Available',sol(q.balance))+line('Network fee',sol(q.fee))+line('Account costs',sol(q.total-q.fee-Number(d.buy)))+line('First buy',sol(Number(d.buy)))+line('Estimated debit',sol(q.total))+line('Balance after',sol(q.balance-q.total))+'<small>Estimate only. Checked again before signing.</small>'
  }catch(err){if(id===revision&&s===connected())out.textContent=err.message}
 })
 form.onsubmit=safe(async()=>{
  const s=connected(),id=revision
  if(!s){choose();return}
  const d=await details(s)
  required(id===revision,'Details changed. Review and try again.')
  const next=await authorize(s,checkConnected,d,image)
  next.draftId=target
  next.draftSnapshot=loadDraft(target)
  required(id===revision,'Draft changed. Review the current details and sign again.')
  await save(next)
  show();$('#journey').scrollIntoView({block:'start'})
 })
 async function save(next){
  const id=next.record.creator
  await store(id,next)
  if(connected()?.account.address===id)entry=next
 }
 function later(fn,delay=12000){
  clearTimeout(timer);const id=epoch
  timer=setTimeout(()=>{if(id===epoch&&entry){if(locked||document.hidden)later(fn,3500);else safe(fn)()}},delay)
 }
 const step=html=>{
  $('#checkpoint').innerHTML=html
  $('#journey').innerHTML=journey(!entry?0:entry.sig?(html.includes('Launch finalized')?4:3):$('#simulate')?2:1)
 }
 const bind=(id,fn)=>{$('#'+id).onclick=safe(fn)}
 const resetBtn='<button class="btn wide" id="discard">Discard unsigned launch</button>'
 function discard(){
  bind('discard',async()=>{
   if(!confirm('Delete the local mint key? This launch cannot be resumed. Any published artwork remains public.'))return
   clearTimeout(timer);await store(entry.record.creator,null);location.reload()
  })
 }
 function show(){
  clearTimeout(timer);clearInterval(clock);plan=null;preview()
  form.hidden=!!entry
  $('.pressgrid').classList.toggle('reviewing',!!entry)
  if(!entry){step('');return}
  const d=entry.record
  if(entry.sig){
   step('<div class="cstep">Checking finality</div><p>'+outside('https://solscan.io/tx/'+entry.sig,'Inspect transaction')+'</p><button class="btn" id="checktx">Check again</button>')
   bind('checktx',confirmTx);later(confirmTx,1200);return
  }
  step('<div class="cstep">Publish metadata</div><p>Copy the signed record. On GitHub, paste it into the issue body, leave the title unchanged and click Create. Return to this tab. No SOL has been spent.</p><button id="copyMeta" class="btn primary">Copy record</button> '+outside(github+'/issues/new?title='+encodeURIComponent('[BidBrick/coin] $'+d.symbol),'Open GitHub issue')+
   '<details><summary>View signed record</summary><textarea id="rawrecord" readonly></textarea></details><p id="awaiting">Waiting for GitHub validation. Submit within 30 minutes of signing.</p><details><summary>Issue submitted but still waiting?</summary><p>Allow GitHub Actions to validate the record. Use the issue number in <a class="link" target="_blank" rel="noopener" href="workspace/">Workspace</a> to check for rejection. Keep this tab open.</p></details><button id="checkmeta" class="btn">Check now</button> <button id="renew" class="btn">Renew signature</button>'+resetBtn)
  $('#rawrecord').value=entry.body
  bind('copyMeta',async()=>{try{await navigator.clipboard.writeText(entry.body);$('#copyMeta').textContent='Copied'}catch{$('#rawrecord').parentNode.open=true;$('#rawrecord').select();message('Copy the selected text manually.')}})
  bind('renew',async()=>{await save({...entry,...await authorize(connected(),checkConnected,d,entry.image,entry.pair)});show()})
  bind('checkmeta',inspect);discard();later(inspect,1000)
 }
 async function inspect(){
  const current=entry,d=current.record
  try{
   const row=(await read('launches',true)).find(x=>x.mint===d.mint)
   if(current!==entry)return
   if(!row){
    $('#awaiting').textContent=Date.now()-entry.issued>1800000?'No published record found. Renew your signature before submitting a new issue.':'Waiting for a verified public record. This page checks automatically.'
    return
   }
   required(JSON.stringify(coin(row))===JSON.stringify(d),'Published record mismatch. Stop and review your GitHub issue.')
   const [json,img]=await Promise.all([get(asset(d.mint)),get(asset(d.mint,'jpg'))])
   required(JSON.stringify(await json.json())===JSON.stringify(metadata(d))&&await digest(await img.arrayBuffer())===row.art,'Waiting for matching artwork and metadata.')
   if(current!==entry)return
   clearTimeout(timer)
   step('<div class="cstep">Review launch</div>'+line('Metadata',outside(asset(d.mint),'View JSON'))+line('New mint',d.mint)+line('Creator',d.creator)+(d.project?line('Project #'+d.project,d.recipient):'')+'<div id="estimate"></div><button id="simulate" class="btn wide">Estimate mainnet cost</button>'+resetBtn)
   discard();bind('simulate',estimate)
   await estimate()
  }finally{if(current===entry&&$('#awaiting'))later(inspect,18000)}
 }
 async function estimate(){
  const current=entry,d=current.record
  clearInterval(clock);plan=null;$('#estimate').textContent='Simulating on Solana mainnet…'
  try{
   await check(d)
   const q=await quote(d)
   if(current!==entry)return
   plan=q
   $('#estimate').innerHTML=line('Balance',sol(q.balance))+line('Network fee',sol(q.fee))+line('Account costs',sol(q.total-q.fee-Number(d.buy)))+(q.tokens?line('Expected tokens',fmt(Number(q.tokens)/1e6))+line('Minimum tokens',fmt(Number(q.min)/1e6)):'')+line('Estimated total',sol(q.total))+
    '<p>One mainnet transaction. Network fees may apply even if execution fails. <span id="remaining"></span></p><label class="ack"><input type="checkbox" id="agree"> I checked the mint details, costs and permanent fee allocation.</label><button id="approve" class="btn primary wide" disabled>Sign & launch</button>'
   const countdown=()=>{
    if(!$('#remaining')||plan!==q)return
    const seconds=Math.max(0,Math.ceil((q.created+45000-Date.now())/1000))
    $('#remaining').textContent=seconds?'Estimate expires in '+seconds+'s.':'Estimate expired. Refresh to review the latest cost.'
    $('#agree').disabled=!seconds
    $('#approve').disabled=!seconds||!$('#agree').checked
    if(!seconds)clearInterval(clock)
   }
   $('#agree').onchange=countdown
   clock=setInterval(countdown,1000);countdown()
   bind('approve',async()=>{
    required($('#agree').checked&&plan===q,'Review a fresh quote.')
    await check(d)
    required(current===entry&&plan===q,'Reconnect and review again.')
    try{await signLaunch(connected(),checkConnected,current,q,save)}
    finally{if(entry?.sig)show()}
   })
   $('#simulate').textContent='Refresh estimate'
  }catch(err){if(current===entry)$('#estimate').textContent=err.message}
 }
 async function confirmTx(){
  const current=entry,d=current.record
  let result
  try{result=await status(current)}finally{if(current===entry&&(!result||result==='pending'))later(confirmTx,5000)}
  if(current!==entry||result==='pending')return
  clearTimeout(timer)
  if(result==='done'){
   let stored=false
   try{saveReceipt(current);stored=true;if(current.draftSnapshot&&JSON.stringify(current.draftSnapshot)===JSON.stringify(loadDraft(current.draftId)))clearDraft(current.draftId)}catch{}
   await store(d.creator,null)
   if(current!==entry)return
   step('<div class="cstep">Launch finalized</div><p>'+(stored?'<a class="link" href="workspace/#launches">Receipt saved in Workspace</a>':'Save the transaction link now. Browser storage is unavailable.')+'</p><p>'+d.mint+'</p><div class="go">'+link('coin/?mint='+d.mint,'View coin')+link('launch/','Launch another',true)+'</div><p>'+outside('https://solscan.io/tx/'+current.sig,'View transaction')+' · '+outside('https://pump.fun/coin/'+d.mint,'Trade on Pump.fun')+'</p>')
  }else{
   step('<div class="cstep">Transaction '+result+'</div><p>'+outside('https://solscan.io/tx/'+current.sig,'Check receipt')+'</p><button class="btn" id="retry">Review again</button>')
   bind('retry',async()=>{await save({...current,sig:null});show()})
  }
 }
 async function resume(){
  const id=++epoch,s=connected()
  entry=null;revision++;$('#early').textContent='';show();message('')
  if(!s)return
  try{const stored=await store(s.account.address);if(id===epoch){entry=stored;show()}}catch(err){message(err.message)}
 }
 document.addEventListener('walletchanged',resume)
 resume()
}
const dollars=n=>n>0?'$'+Number(n).toLocaleString('en-US',{maximumSignificantDigits:5}):n===0?'$0':'Unavailable'
const value=d=>d.pool?.priceUsd?dollars(Number(d.pool.priceUsd)):d.spot?fmt(d.spot,13)+' SOL':'Awaiting quote'
const cap=d=>d.pool?.marketCap?dollars(d.pool.marketCap):d.spot?fmt(d.supply*d.spot,3)+' SOL':'Awaiting quote'
const price=d=>d.pool?.priceUsd?Number(d.pool.priceUsd):d.spot
async function markets(rows){
 for(let i=0;i<rows.length;i+=30){
  const chunk=rows.slice(i,i+30)
  try{
   const pairs=await (await get('https://api.dexscreener.com/tokens/v1/solana/'+chunk.map(d=>d.mint).join(','))).json()
   for(const d of chunk)d.pool=pairs.filter(p=>p.baseToken?.address===d.mint&&/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(p.pairAddress)).sort((a,b)=>(b.liquidity?.usd||0)-(a.liquidity?.usd||0))[0]
  }catch{}
 }
}
function chart(samples,unit,source){
 const box=$('#plot')
 if(samples.length<2){box.innerHTML='<p>Waiting for a second price observation. This tab records quotes every 20 seconds.</p>';return}
 const ys=samples.map(x=>x[1]),lo=Math.min(...ys),hi=Math.max(...ys),span=hi-lo||1
 const time=t=>new Date(t).toISOString().slice(5,16).replace('T',' ')
 const coords=samples.map(([t,y])=>[Math.round((t-samples[0][0])/(samples.at(-1)[0]-samples[0][0]||1)*800),hi===lo?124:Math.round(226-(y-lo)*202/span)])
 const path='M'+coords.map(v=>v.join(',')).join(' L')
 box.innerHTML='<div class="cline"><span>'+source+' · '+unit+'</span><strong id="mark"></strong></div><svg role="img" aria-label="Price history" viewBox="0 0 800 250" preserveAspectRatio="none"><path d="M0 24H800 M0 125H800 M0 226H800" stroke="#383833"/><path d="'+path+'V250H0Z" fill="#8fc0ff" opacity=".11"/><path d="'+path+'" fill="none" stroke="#8fc0ff" vector-effect="non-scaling-stroke" stroke-width="2"/><path id="cursor" stroke="#ece9e0" stroke-dasharray="3 4"/></svg><small>'+time(samples[0][0])+' — '+time(samples.at(-1)[0])+' UTC</small>'
 function point(i){$('#mark').textContent=time(samples[i][0])+' UTC · '+Number(samples[i][1].toPrecision(6));$('#cursor').setAttribute('d','M'+coords[i][0]+' 0V250')}
 const svg=$('#plot svg')
 svg.onpointermove=e=>{const x=e.offsetX*800/svg.clientWidth;point(coords.reduce((a,b,i)=>Math.abs(b[0]-x)<Math.abs(coords[a][0]-x)?i:a,0))}
 svg.onpointerleave=()=>point(samples.length-1);point(samples.length-1)
}
function board(detail){
 const mint=query.get('mint'),project=/^[1-9]\d{0,9}$/.test(query.get('project'))?Number(query.get('project')):0
 $('#press').innerHTML=head('Mainnet / Pump.fun',detail?'Coin record':'Coins',detail?'Onchain identity, creator allocation and market activity.':'BidBrick launches with a finalized mint and verified Pump curve.',detail?link('coins/','All coins',true):link('launch/','Launch a coin'))+
 '<div class="coinbar"><small id="stream" role="status">Checking Solana…</small><button class="btn" id="reload">Refresh</button></div>'+
 (detail?'':'<div class="sortbar"><input id="filtermint" type="search" aria-label="Find a coin" placeholder="Name, ticker, wallet or mint"><select id="coinview" aria-label="Coin selection"><option value="">All launches</option><option value="projects">Supports a project</option><option value="solo">Independent</option><option value="mine">My launches</option><option value="saved">Saved coins</option></select><select id="coinorder" aria-label="Sort coins"><option value="">Recently submitted</option><option value="share">Highest project share</option><option value="cap">Market cap · USD</option><option value="volume">24h volume · USD</option></select><small id="matches"></small></div>'+(project?'<p>Linked to <a class="link" href="project/?id='+project+'">Project #'+project+'</a> · <a class="link" href="coins/">Clear project filter</a></p>':''))+'<div id="coinrows"></div>'
 let rows=[],busy=false,page=0,interval=5,seq=0,local=[],currency='',name='',stamp=0,history=[],historyPool=''
 let loaded=false
 const areaReady=()=>$('#copymint')||$('.tile')
 const render=()=>{
  const area=$('#coinrows')
  if(!loaded)return
  if(!detail&&$('#coinview').value==='mine'&&!connected()){
   $('#matches').textContent=''
   area.innerHTML='<div class="quiet"><h2>My launches</h2><p>Connect your creator wallet to filter verified launches. No signature is required.</p><button id="showmine" class="btn primary">Connect wallet</button></div>'
   $('#showmine').onclick=choose
   return
  }
  if(!rows.length&&(detail||(!project&&!$('#coinview').value))){seq++;if(!detail)$('#matches').textContent='';area.innerHTML='<div class="quiet">'+pressArt+'<h2>'+(detail?'No verified coin at this address':'The first launch starts here')+'</h2><p>'+(detail?'Check the mint or wait for Solana finality and refresh.':'Only confirmed launches appear here. Start with a coin or find an open project to support.')+'</p><div class="go">'+link('launch/','Launch a coin')+link('projects/','Browse projects',true)+'</div></div>';return}
  if(!detail){
   const q=$('#filtermint').value.trim().toLowerCase().replace(/^\$/,'')
   const group=$('#coinview').value
   const items=filterCoins(rows,{text:q,group,order:$('#coinorder').value,creator:connected()?.account.address,project,watch:watchList()})
   $('#matches').textContent=items.length+' of '+rows.length+' verified'
   page=Math.min(page,Math.max(0,Math.ceil(items.length/12)-1))
   area.innerHTML='<div class="coingrid">'+items.slice(12*page,12*page+12).map(d=>'<a class="tile" href="coin/?mint='+d.mint+'"><div class="identity"><img src="'+asset(d.mint,'jpg')+'" alt=""><div><h3>'+esc(d.name)+'</h3><strong>$'+esc(d.symbol)+'</strong></div></div>'+line('Price',value(d))+line('Market cap',cap(d))+line('24h volume',dollars(d.pool?.volume?.h24))+line('Project',d.project?'#'+d.project+' · '+d.bps/100+'%':'Independent')+line('Mint',short(d.mint))+'</a>').join('')+'</div>'+(!items.length?'<div class="quiet"><h2>'+(group==='saved'&&!q?'No saved coins in this view':project?'No matching linked coins':'No matching coins')+'</h2><p>'+(group==='saved'?'Open a coin and use Save coin to add it here.':'Try another filter or start a new launch.')+'</p>'+link(project?'launch/?project='+project:'launch/','Launch a coin',true)+'</div>':'')+(items.length>12?'<div class="go"><button class="btn" id="prev">Previous</button> '+(page+1)+' / '+Math.ceil(items.length/12)+' <button class="btn" id="next">Next</button></div>':'')
   if($('#prev')){for(const n of ['prev','next']){const b=$('#'+n),back=n==='prev';b.disabled=back?!page:(page+1)*12>=items.length;b.onclick=()=>{page+=back?-1:1;render()}}}
   return
  }
  const d=rows[0],pool=d.pool
  area.innerHTML='<div class="identity"><img src="'+asset(mint,'jpg')+'" alt=""><div><h2>'+esc(d.name)+'</h2><strong>$'+d.symbol+'</strong></div></div><p>'+esc(d.description)+'</p><div class="go">'+link('https://pump.fun/coin/'+mint,'Trade on Pump.fun')+['website','twitter','telegram'].map((k,i)=>d[k]?outside(d[k],['Website','X','Telegram'][i]):'').join(' ')+'</div><div class="pressgrid"><div><div class="cstep">Price history <select id="tf" aria-label="Candle duration">'+[1,5,15,60].map(n=>'<option value="'+n+'" '+(interval===n?'selected':'')+'>'+n+' min</option>').join('')+'</select></div><div id="plot">Reading market history…</div>'+
  line('Price',value(d))+line('Market cap',cap(d))+line('24h volume',dollars(pool?.volume?.h24))+line('Liquidity',dollars(pool?.liquidity?.usd))+line('Supply',fmt(d.supply))+'<p>'+ (pool?outside('https://dexscreener.com/solana/'+pool.pairAddress,'Dexscreener')+' · ':'')+outside('https://solscan.io/account/'+d.curve,'Pump curve')+'</p><small>Before USD data is available, SOL estimates use the active Pump reserve ratio and current supply. Missing data is never counted as zero.</small></div><div class="cnote"><h3>Launch record</h3>'+line('Mint',outside('https://solscan.io/token/'+mint,mint))+'<button class="btn" id="copymint">Copy mint</button>'+line('Creator',outside('https://solscan.io/account/'+d.creator,d.creator))+line('Creator fees',(10000-d.bps)/100+'%')+line('Project fees',d.bps/100+'%')+(d.bps?line('Fee config',outside('https://solscan.io/account/'+d.config,short(d.config))):'')+(d.project?line('Wallet',outside('https://solscan.io/account/'+d.recipient,d.recipient))+'<p><a class="link" href="project/?id='+d.project+'">Project #'+d.project+' · '+esc(name)+'</a></p>'+link('offer/?id='+d.project+'&mint='+mint,'Propose a USDC grant',true):'')+'<p>'+outside(asset(mint),'Metadata')+' · '+outside(github+'/issues/'+d.issue,'Launch request')+'</p><small>Creator fee allocation is separate from project acceptance or endorsement.</small></div></div>'
  const save=document.createElement('button')
  save.className='btn';save.id='watchcoin'
  const mark=on=>{save.textContent=on?'Saved · Remove':'Save coin';save.setAttribute('aria-pressed',String(on))}
  mark(watchList().has(mint))
  save.onclick=()=>{try{mark(toggleWatch(mint))}catch{save.textContent='Storage unavailable'}}
  $('#copymint').after(save)
  $('#copymint').onclick=async()=>{try{await navigator.clipboard.writeText(mint);$('#copymint').textContent='Copied'}catch{$('#copymint').textContent='Select the address above'}}
  $('#tf').onchange=e=>{interval=Number(e.target.value);plot(d)}
  plot(d)
 }
 async function plot(d){
  const id=++seq,pool=d.pool?.pairAddress,key=pool+'-'+interval
  if(pool){
   if(key!==historyPool||Date.now()-stamp>60000)try{
    const period=interval===60?'hour?aggregate=1':'minute?aggregate='+interval
    const response=await (await get('https://api.geckoterminal.com/api/v2/networks/solana/pools/'+pool+'/ohlcv/'+period+'&limit=120&currency=usd&token='+d.mint)).json()
    if(id!==seq)return
    history=response.data.attributes.ohlcv_list.map(a=>[Number(a[0])*1000,Number(a[4])]).filter(x=>x.every(Number.isFinite)).reverse()
    historyPool=key;stamp=Date.now()
   }catch{}
   if(id!==seq)return
   if(historyPool===key&&history.length>1)return chart(history,'USD','GeckoTerminal · '+interval+'m')
  }
  if(id===seq)chart(local,currency,'Live samples')
 }
 async function refresh(){
  if(busy||document.hidden)return
  busy=true;$('#reload').disabled=true
  try{
   const data=await read('launches')
   const entries=data.filter(d=>!detail||d.mint===mint).map(d=>({...coin(d),issue:Number(d.issue)}))
   rows=await listings(entries);loaded=true
   if(detail&&rows.length&&rows[0].project&&!name)name=await projects().then(ps=>ps.get(rows[0].project)?.d.title||'').catch(()=>'')
   if(rows.length){
    if(!areaReady())render()
    await markets(rows)
    if(detail){
     const d=rows[0],unit=d.pool?.priceUsd?'USD':'SOL'
     if(currency!==unit)local=[]
     currency=unit
     if(price(d)>0)local=[...local.slice(-179),[Date.now(),price(d)]]
    }
   }
   render()
   $('#stream').textContent=rows.length+' verified · '+new Date().toISOString().slice(11,19)+' UTC'
  }catch(err){$('#stream').textContent='Update failed. '+err.message}
  finally{busy=false;$('#reload').disabled=false}
 }
 if(!detail){
  if(['projects','solo','mine','saved'].includes(query.get('view')))$('#coinview').value=query.get('view')
  const reset=()=>{page=0;render()}
  $('#filtermint').oninput=reset
  $('#coinorder').onchange=$('#coinview').onchange=reset
  document.addEventListener('walletchanged',()=>{if($('#coinview').value==='mine')reset()})
  window.addEventListener('storage',()=>{if($('#coinview').value==='saved')reset()})
 }
 $('#reload').onclick=refresh
 document.addEventListener('visibilitychange',refresh)
 refresh();setInterval(refresh,20000)
}
export function init(page){if(page==='launch')launch();else board(page==='coin')}
