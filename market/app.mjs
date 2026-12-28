import {receiptPanel} from './desk.mjs'
import {drafts,draftFor,seed,matchDrafts} from './briefs.mjs'
import {choose,mount,initEditor,signReview,initPayment} from './wallet.mjs'
import {watchContract} from './live.mjs?v=2'
import {bill,drawBill,tracker,track} from './panels.mjs'
import {active,state,replay,clean,amountDue,days,categories} from './core.mjs'
import {workshop} from './yard.mjs'
import {settings as cfg} from './config.mjs'
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)]
const page=document.body.dataset.page, repo='https://github.com/'+cfg.repo, main=$('#main')
const q=new URLSearchParams(location.search), id=Number(q.get('id'))
const esc=s=>String(s??'').replace(/[&<>"']/g,v=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[v]))
const money=n=>n.toLocaleString('en-US',{maximumFractionDigits:2})+' USDC'
const utc=t=>new Date(t).toISOString().slice(0,16).replace('T',' ')+' UTC'
const ext=(href,label)=>'<a class="link" target="_blank" rel="noopener noreferrer nofollow" href="'+esc(href)+'">'+esc(label)+'</a>'
const pic='<img src="builder.svg" width="30" height="30" alt="">'
const btn=(h,t,alt=false)=>'<a class="btn '+(alt?'':'primary')+'" href="'+esc(h)+'">'+esc(t)+'</a>'
const source=n=>ext(repo+'/issues/'+n,'#'+n)
const profile=w=>ext('https://github.com/'+w,'@'+w)
const sol=m=>ext('https://solscan.io/token/'+m,m.slice(0,6)+'…'+m.slice(-6))
const openLink=n=>'project/?id='+n
const icon='<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M18.9 2H22l-7.2 8.2L23.3 22h-6.7l-5.3-7.1L5.1 22H2l7.8-8.9L1.6 2h6.9l4.8 6.4L18.9 2zm-1.2 18h1.8L7.5 3.9h-2L17.7 20z"/></svg>'
const nav=[['','Home'],['projects','Projects'],['post','Post a project'],['launch','Launch'],['coins','Coins'],['communities','Communities'],['deliveries','Deliveries'],['workspace','Workspace'],['guide','How it works']]
const menu=nav.map(([path,label])=>'<a href="'+(path?path+'/':'./')+'" '+((path||'home')===page||path==='coins'&&page==='coin'||path==='projects'&&['offer','project','brief'].includes(page)?'aria-current="page"':'')+'>'+label+'</a>').join('')
const actions={project:'Post a project',offer:'Make an offer',withdraw:'Withdraw offer',select:'Select offer',submit:'Submit work',revise:'Request changes',approve:'Approve work',payment:'Add transaction',dispute:'Flag incorrect payment',confirm:'Confirm receipt',cancel:'Close proposal',exit:'Report partnership ended',extend:'Reopen bidding'}
const phases=['Open','Expired','Building','Review','Changes requested','Awaiting payment','Confirm receipt','Receipt flagged','Completed','Stopped','Closed']
const order=['Post a proposal','Compare offers','Choose a partner','Deliver','Confirm payment']
const flow=[
 ['Start with the product','A developer sets a budget, timeline and acceptance tests. No token needs to be created.','post/','Post a project'],
 ['Let communities compete','A community representative names an existing Solana mint, links a public mandate and proposes a USDC grant.','projects/','Browse projects'],
 ['The builder chooses','Compare what each sponsor offers, its terms and its community. The highest amount never wins automatically.','guide/#select','Selection rules'],
 ['Ship in public','Publish a demo or commit for each milestone. The selected sponsor can request changes or approve the result.','deliveries/','See deliveries'],
 ['Leave a receipt','The sponsor pays the builder directly and links the Solana transaction. The builder checks the funds before acknowledging receipt.','guide/#payment','Payment rules']
]
const presets=[
 ['Holder toolkit','Developer tools','Build a self-service portal where token holders can check their eligibility for community perks.','A holder can enter a public wallet and see eligible perks without connecting. Include the snapshot slot, rules and a shareable result.','Publish the eligibility rules and test cases','Ship the public lookup and document updates'],
 ['Treasury watch','Analytics','Give holders a readable explanation of every movement in a community treasury.','Track a public treasury and identify inflows, payments and transfers. Show the original transaction for every label and mark unknown counterparties.','Index a sample week and reconcile balances','Publish the dashboard and weekly export'],
 ['Arcade night','Games','Turn community artwork into a browser game everyone can play without a wallet.','Deliver a mobile-friendly game with a daily challenge, reproducible scores and a moderation flow for the public leaderboard. Obtain permission to use all art.','Publish a playable prototype with touch controls','Run a public challenge and deliver the source'],
 ['Contributor credits','Community','Show who helped a project grow through code, translations and support.','Let members nominate a contribution with a public link. Let maintainers review it and award a non-transferable credit. Include an appeal process.','Deliver a nomination form and moderation queue','Publish a searchable credits page with export'],
 ['Creator archive','Creative','Give a community a permanent, searchable home for its art and stories.','Collect opt-in submissions with creator credit and usage permissions. Include tags, moderation and an export which can be restored elsewhere.','Demonstrate the submission and rights workflow','Launch the gallery and test an archive restore'],
 ['Onboarding lab','Education','Help new holders learn how to inspect a transaction before signing anything.','Build an interactive lesson using archived transactions. Explain fees, permissions and token changes. Never prompt for a real signature.','Deliver a guided lesson with original examples','Publish a mobile version with a comprehension test']
]
const key='ric-v1:'
function get(k,v){try{return JSON.parse(localStorage.getItem(key+k))??v}catch{return v}}
function put(k,v){try{if(v===null)localStorage.removeItem(key+k);else localStorage.setItem(key+k,JSON.stringify(v));return true}catch{return false}}
let saved=get('watch',[]),log=[],list=[],data=replay([]),ready=false,problem='',busy=false,timer
function say(t){$('#notice').textContent=t;clearTimeout(timer);timer=setTimeout(()=>$('#notice').textContent='',4500)}
const drawings={
 "projects": [
  "     ____       ________",
  "    / __ \\____ /__ /__ /|",
  "   / /_/ /---/|__ /__ / |",
  "  /_____/---/ |______/_/|",
  "  |     |  |  |  ==  | /|",
  "  | [=] |  | /|______|/ |",
  "  |_____|__|/ |  ==  | /",
  "              |______|/"
 ],
 "post": [
  "    .-----------------.",
  "    | .----.  ======  |",
  "    | | :: |  -----   |    __",
  "    | '----'  ----    |   /_/",
  "    |                 |  / /",
  "    | -------------   | / /",
  "    | ---------       |/_/",
  "    |             ... /_/",
  "    '-----------------'"
 ],
 "communities": [
  "            .-------.",
  "            | @   @ |",
  "            '---+---'",
  "                |",
  "       +--------+--------+",
  "       |        |        |",
  "    .--+--.  .--+--.  .--+--.",
  "    |  #  |  |  #  |  |  #  |",
  "    '-----'  '-----'  '-----'"
 ],
 "deliveries": [
  "         _______________",
  "        /     / /      /|",
  "       /     / /      / |",
  "      /_____/ /______/  |",
  "      |     | |      |  |",
  "      |     |_|      |  |",
  "      |  [=]    ^ ^  |  /",
  "      |  ---    | |  | /",
  "      |______________|/"
 ],
 "workspace": [
  "    .-------------------.",
  "    | +----------------+ |",
  "    | | $ ./build      | |",
  "    | | [#####---]     | |",
  "    | | > _            | |",
  "    | +----------------+ |",
  "    '--------.  .--------'",
  "        ____/____\\____",
  "       /_=_=_=_=_=_=_/"
 ],
 "guide": [
  "     _________     _________",
  "    /  ===    \\___/    ===  \\",
  "   |  ------   | |  ------   |",
  "   |  ----     | |  -----    |",
  "   |    ___    | |  ------   |",
  "   |  ------   | |  -------  |",
  "   |___________| |___________|",
  "   '-----------\\_/-----------'"
 ],
 "offer": [
  "           _________",
  "          (_________)",
  "          (_________)",
  "      ____|_________|",
  "     (________)=====)",
  "     (________)=====)",
  "     (________)=====)",
  "     (________)=====)"
 ],
 "arcade": [
  "         \\   /",
  "       ___\\_/___",
  "      /         \\",
  "     /___________\\",
  "     |  .-----.  |",
  "     |  | >_< |  |",
  "     |  '-----'  |",
  "    /  +   o o   /|",
  "   /____________/ |",
  "   |  [insert]  |/"
 ],
 "gallery": [
  "          ___________",
  "         /  ______  /|",
  "    .--------------. |",
  "    | o     /\\     | |",
  "    |     _/  \\    | |",
  "    |  /\\/     \\   | |",
  "    |_/  \\______\\__| /",
  "    |______________|/"
 ]
}
function diagram(key){return drawings[key]?'<pre class="drawing" aria-hidden="true">'+esc(drawings[key].join('\n'))+'</pre>':''}
function heading(k,h,p){return '<div class="lead">'+diagram(page)+'<div class="ey">'+k+'</div><h1>'+h+'</h1><p>'+p+'</p></div>'}
function empty(h,p,links=''){return '<div class="empty">'+pic+'<div><h3>'+h+'</h3><p>'+p+'</p>'+links+'</div></div>'}
const scope=(k,h,p,body)=>'<div class="wrap">'+heading(k,h,p)+body+'</div>'
const meter=()=>'<div class="read"><span id="sync" role="status"></span><button class="link" data-refresh>Refresh</button></div>'
const tag=t=>'<span class="state">'+esc(t)+'</span>'
const metrics=items=>'<div class="metrics">'+items.map(([k,v])=>'<div><small>'+esc(k)+'</small><b>'+esc(v)+'</b></div>').join('')+'</div>'
const detail=(h,t)=>'<details><summary>'+h+'</summary><p>'+t+'</p></details>'
const signs=[
 [
  " .------.",
  " | ===  |",
  " | ---  |",
  " | ---- |",
  " | ___  |",
  " '------'"
 ],
 [
  "     ___",
  "    (___)",
  " ___(___)",
  "(___)===)",
  "(___)===)",
  "(___)===)"
 ],
 [
  "  .----.",
  " (  []  )",
  "  '----'",
  "   /||\\",
  "  / || \\",
  " <__||__>"
 ],
 [
  "  ______",
  " /__|__/|",
  " |  |  ||",
  " |  '  ||",
  " |  +  |/",
  " '-----'"
 ],
 [
  " .------.",
  " |     /|",
  " |    / |",
  " | \\ /  |",
  " |  V   |",
  " '------'"
 ]
]
const tabrow=()=>'<div class="steps">'+order.map((s,i)=>'<button data-step="'+i+'"><pre aria-hidden="true">'+esc(signs[i].join('\n'))+'</pre><div><span>0'+(i+1)+'</span>'+s+'</div></button>').join('')+'</div><div id="steptext"></div>'
function setStep(i){
 const [h,p,url,label]=flow[i]
 $$('[data-step]').forEach((b,n)=>b.setAttribute('aria-pressed',String(i===n)))
 $('#steptext').innerHTML='<div><h3>'+h+'</h3><p>'+p+'</p></div>'+btn(url,label,true)
}
function ideas(count=6){return '<div class="ideas">'+presets.slice(0,count).map(([n,c,s],i)=>'<a href="post/?idea='+i+'">'+diagram(['workspace','offer','arcade','communities','gallery','guide'][i])+'<small>'+c+'</small><h3>'+n+'</h3><p>'+s+'</p><span class="link">Use this brief</span></a>').join('')+'</div>'}
const questions=[
 ['Is this a token sale?','No. Developers publish product ideas. Representatives of existing meme communities propose grants in USDC. There is no sale of tokens, ownership or investment returns.'],
 ['Who can publish?','You need a GitHub account to post a record. The same account must complete later actions. You can read, compare, save and draft without signing in.'],
 ['When do I need a wallet?','Use GitHub to publish, bid and review work. Connect a Solana wallet to post a project or bid. Sign a free message to prove wallet ownership. Launching a coin requires a separate paid Solana transaction. For grants, the sponsor signs a payment, in their own wallet, after milestone approval. The builder checks the deposit and acknowledges it with GitHub. BidBrick never needs a private key.'],
 ['Does a bid prove the funds exist?','No. An offer is a public commitment by a GitHub account. Check the sponsor’s mandate, treasury and authority independently. Ask both parties to agree on scope, rights and payment terms in writing.'],
 ['What does it cost?','This interface charges no listing or platform fee. Any payment is made outside this website and may incur network fees.'],
 ['What if nobody makes an offer?','A project stays visible after the bidding window ends. The builder can still choose a valid offer, reopen bidding, or close the proposal.'],
 ['Can a community change an offer?','Withdraw a valid offer before selection and submit a replacement. Selection fixes the terms displayed on this board. Comments on GitHub do not update a record.'],
 ['What if delivery falls short?','The selected sponsor can request changes with written feedback. Only an approved milestone advances to payment. Either party can end an active partnership with a public explanation. This board cannot reverse transfers or arbitrate.'],
 ['Can I edit or remove a post?','The first submitted version is recorded in a public Git history. Editing or closing a GitHub issue does not update it. Close an unmatched proposal and post a correction. Never include secrets, private contact details or personal data.']
]
const faq=(n=questions.length)=>questions.slice(0,n).map(x=>detail(...x)).join('')

// The planner and review lists are private worksheets. Neither can create ledger events.
const checks={
 builder:['Describe a specific user and what they should be able to do.','Link to prior work or a public prototype.','Define how each milestone will be tested and who owns the result.','Set a build duration and an offer closing date.'],
 sponsor:['Check the developer’s prior releases and ownership of the linked account.','Verify the mint and publish the community’s funding decision.','Name the treasury signer and agree on the budget and payment dates.','Confirm a reviewer can test each deliverable before the offer expires.'],
 handoff:['Open the exact release or commit that was submitted.','Reproduce the acceptance test in a clean environment.','Check the license, documentation, maintenance and access handover.','Approve or request changes with a reproducible example.'],
 receipt:['Verify the transaction succeeded with finalized status.','Compare the full recipient address and USDC mint with the agreed details.','Check the actual balance increase against the milestone amount.','Confirm receipt only after settlement. Flag incorrect details for correction.']
}
function checklist(k,name,ref='guide'){
 const key='check-'+ref+'-'+k,done=get(key,[])
 return '<details class="checklist" data-list="'+key+'"><summary>'+name+' <small>'+done.length+' / '+checks[k].length+'</small></summary><p>Personal checklist · saved on this browser only.</p>'+checks[k].map((v,i)=>'<label><input type="checkbox" value="'+i+'" '+(done.includes(i)?'checked':'')+'><span>'+v+'</span></label>').join('')+'</details>'
}
function handbook(){
 return '<section id="review-lists"><div class="subcap">Practical checklists</div><h2>What to check at each stage</h2>'+checklist('builder','Before publishing a proposal')+checklist('sponsor','Before making an offer')+checklist('handoff','Before approving the work')+checklist('receipt','Before confirming payment')+'</section>'
}
function paths(){
 return '<section class="paths"><div><div class="subcap">For developers</div><h2>Bring a product idea</h2><p>Start with a problem a group of holders shares. Set a price, show previous work and choose a community that can help you deliver.</p>'+btn('post/','Post a project',true)+'</div><div><div class="subcap">For communities</div><h2>Find a builder</h2><p>Bring your existing token, a public funding decision and a reviewer. Compete on grant terms, distribution and support for the product.</p>'+btn('projects/','Browse proposals',true)+'</div></section>'
}
function planner(){
 return '<section id="planner"><div class="subcap">Grant planner</div><h2>What would each milestone cost?</h2><p>Try a sample budget for a two-stage project. Adjust the split to see how much each approved release would earn.</p><div class="plan"><div><label>Grant in USDC<input id="plan-amount" type="number" min="1" max="10000000" step="1" value="2500"></label><label>First milestone <output id="ratio"></output><input id="plan-split" type="range" min="1" max="99" value="40"></label><small>Local estimate only. No payment or offer is submitted.</small></div><div><div id="plan-result" aria-live="polite"></div><a id="plan-start" class="btn" href="post/">Use split in a new proposal</a></div></div></section>'
}
function budget(){
 const a=$('#plan-amount').valueAsNumber,share=$('#plan-split').valueAsNumber
 const valid=Number.isSafeInteger(a)&&a>=1&&a<=10000000
 $('#ratio').textContent=share+'%'
 $('#plan-result').innerHTML=valid?['Prototype','Release'].map((v,i)=>'<div class="between"><small>0'+(i+1)+' / '+v+' · '+(i?100-share:share)+'%</small><strong>'+money(a*(i?100-share:share)/100)+'</strong></div>').join(''):'<p class="error">Use a whole grant between 1 and 10,000,000 USDC.</p>'
 $('#plan-start').hidden=!valid
 if(valid)$('#plan-start').href='post/?budget='+a+'&share='+share
}
function planSeed(){
 const a=Number(q.get('budget')),share=Number(q.get('share'))
 if(!Number.isSafeInteger(a)||a<1||a>10000000||!Number.isSafeInteger(share)||share<1||share>99)return null
 return {budget:a,steps:[{share,goal:'Publish a testable prototype'},{share:100-share,goal:'Deliver the release and handover guide'}]}
}
document.addEventListener('input',e=>{
 if(e.target.matches('#plan-amount,#plan-split'))budget()
 const panel=e.target.closest('[data-list]')
 if(panel){
  const checked=[...panel.querySelectorAll('input:checked')].map(i=>Number(i.value))
  if(!put(panel.dataset.list,checked))say('Unable to save this checklist.')
  panel.querySelector('summary small').textContent=checked.length+' / '+panel.querySelectorAll('input').length
 }
})
function table(p){
 const offers=p.offers.filter(o=>active(o))
 if(offers.length<2||p.closed||p.chosen)return ''
 const cell=o=>'<td><a href="'+openLink(p.id)+'#bid-'+o.id+'" class="link">'+esc(o.d.community)+'</a></td>'
 const row=(name,fn)=>'<tr><th scope="row">'+name+'</th>'+offers.map(o=>'<td>'+fn(o)+'</td>').join('')+'</tr>'
 return '<div class="compare" role="region" aria-label="Available offers compared" tabindex="0"><table><thead><tr><th>Available bids</th>'+offers.map(cell).join('')+'</tr></thead><tbody>'+row('Offer',o=>money(o.d.amount))+row('Versus request',o=>(o.d.amount>p.d.budget?'+':'')+money(o.d.amount-p.d.budget))+p.d.steps.map((m,i)=>row('Milestone '+(i+1)+' · '+m.share+'%',o=>money(o.d.amount*m.share/100))).join('')+row('Valid until',o=>utc(o.until))+row('Representative',o=>profile(o.who))+row('Mandate',o=>ext(o.d.proof,'Review source'))+'</tbody></table></div>'
}
function activity(){
 const current=log.filter(e=>['select','approve','submit','confirm'].includes(e.t)).slice(-4).reverse()
 return current.length?'<div class="recent">'+current.map(e=>'<div class="between entry"><div><a class="link" href="'+openLink(e.d.project)+'">'+esc(prop(e.d.project).d.title)+'</a><p>'+({select:'Partner chosen',approve:'Work approved',submit:'Work submitted',confirm:'Receipt acknowledged'}[e.t])+' · '+esc(e.who)+'</p></div><small>'+utc(e.at)+' · '+source(e.id)+'</small></div>').join('')+'</div>':''
}

const currentDraft=draftFor(q.get('brief'))
const draftKeyFor=d=>'brief:'+d.slug
const draftPath=d=>'post/?brief='+d.slug
const detailPath=d=>'brief/?brief='+d.slug
const draftArt=d=>'<pre class="draftArt" aria-hidden="true">'+esc(d.art.join('\n'))+'</pre>'
function draftGrid(rows=drafts){
 if(!rows.length)return ''
 const savedDrafts=get('drafts',{})
 return '<div class="draftHead"><h3>BidBrick drafts</h3><small>Suggested budgets · No funding committed</small></div><div class="draftGrid">'+rows.map(d=>{
  const path=detailPath(d)
  return '<article class="draftCard"><a href="'+path+'"><div class="draftTop"><div><small>'+esc(d.category)+'</small><h3>'+esc(d.title)+'</h3></div>'+draftArt(d)+'</div><p>'+esc(d.summary)+'</p><div class="draftStats"><b>'+money(d.budget)+'</b><small>'+d.duration+' days · '+d.steps.length+' milestones</small></div></a><div class="between"><a class="link" href="'+path+'">View brief</a><a class="link" href="'+draftPath(d)+'">'+(savedDrafts[draftKeyFor(d)]?'Resume draft':'Use draft')+'</a></div></article>'
 }).join('')+'</div>'
}
function brief(){
 const d=currentDraft
 if(!d)return scope('Project drafts','Draft unavailable','Select a brief from the project board.',btn('projects/','Browse projects'))
 const isSaved=get('drafts',{})[draftKeyFor(d)]
 return '<div class="wrap draftPage"><a href="projects/" class="link">All projects</a><div class="lead">'+draftArt(d)+'<div class="ey">BidBrick draft · '+esc(d.category)+'</div><h1>'+esc(d.title)+'</h1><p>'+esc(d.summary)+'</p><div class="go">'+btn(draftPath(d),isSaved?'Resume my draft':'Use this draft')+'<button type="button" class="btn" data-copy>Copy link</button></div></div>'+
 metrics([['Suggested ask',money(d.budget)],['Build time',d.duration+' days'],['Offer window',d.window+' days'],['Milestones',d.steps.length]])+
 '<div class="two"><div><h2>Project scope</h2><p class="pre">'+esc(d.scope)+'</p>'+
 (d.source?'<p>'+ext('https://github.com/'+d.source,'Related GitHub discussion')+'</p><p>Independent proposal. The linked project has not pledged funding.</p>':'')+
 '</div><div><h2>Acceptance tests</h2>'+d.steps.map((m,i)=>'<div class="entry"><small>0'+(i+1)+' · '+m.share+'% · '+money(d.budget*m.share/100)+'</small><p>'+esc(m.goal)+'</p></div>').join('')+'</div></div>'+
 '<section><h2>Make this your proposal</h2><p>Change the scope, budget and dates. Add your portfolio, then verify your wallet and publish through GitHub. This draft cannot receive offers until you publish your own proposal.</p><div class="go">'+btn(draftPath(d),isSaved?'Resume my draft':'Use this draft')+btn('workspace/','Workspace',true)+'</div></section></div>'
}
function draftRow(k,x){
 const d=draftFor(k.startsWith('brief:')?k.slice(6):'')
 const isProject=!!d||k==='project'
 const href=d?draftPath(d):isProject?'post/':'offer/?id='+Number(k.split(':')[1])
 return '<div class="between entry"><a class="link" href="'+esc(href)+'">'+esc(x.title||x.community||'Untitled draft')+' · '+(isProject?'Proposal':'Offer')+'</a><button class="link" data-del="'+esc(k)+'">Delete draft</button></div>'
}

function home(){
 return '<div class="workshop"><canvas id="yard" tabindex="0" aria-label="ASCII tower crane above the BidBrick sign and pixel builder. Use the left and right arrows and press Space to drop the Solana coin onto the blue pad."></canvas><div class="intro"><div class="kicker">Reverse ICO marketplace</div><h1>First the meme.<br>Then the product.</h1><p>Developers pitch what they want to build. Meme communities compete to fund it. The developer chooses a partner.</p><div class="go">'+btn('post/','Post a project')+btn('projects/','Explore projects',true)+btn('launch/','Launch a coin',true)+'</div><div class="origin">'+ext('https://x.com/toly/status/1810289097849651667','Inspired by @toly’s Reverse ICO idea')+'</div></div><div class="controls" role="group" aria-label="Crane game controls"><span id="playstatus" aria-live="polite">Drop the coin on the blue pad.</span><div><button data-crane="-10" aria-label="Left">←</button><button data-crane="10" aria-label="Right">→</button><button data-crane="drop">Drop</button><button id="pause">Pause</button></div></div></div><div class="how">'+tabrow()+'</div><div class="wrap home"><section id="board"><div class="subcap">Marketplace</div><div class="between"><h2>Project board</h2>'+btn('projects/','All projects',true)+'</div>'+meter()+'<div id="latest"></div><div id="draftShowcase">'+draftGrid()+'</div></section>'+paths()+'<section><div class="subcap">Starter briefs</div><h2>What could you build?</h2><p>Starting points for your own proposal. These briefs have no sponsor attached.</p>'+ideas(3)+'</section>'+planner()+'<section><div class="subcap">Public records</div><h2>From offer to release</h2><div id="progress"></div></section><section><h2>Before you start</h2>'+faq(4)+'<div class="go">'+btn('guide/','Read the full guide',true)+'</div></section></div>'
}
function guide(){
 return scope('Field guide','How BidBrick works','A developer brings the idea. Existing communities compete to help make it real. No new coin is required.',
 '<section>'+tabrow()+'</section><section class="prose"><h2>Launching a coin</h2><p>'+btn('launch/','Launch a coin')+' '+btn('coins/','View coins',true)+'</p><p>Connect a Solana wallet, add artwork and choose an optional open project. Sign a free message and submit the public metadata through GitHub. Return here in the same browser. The wallet approves a single mainnet transaction for creation, any selected fee split and any first buy.</p><p>The project wallet receives a share of Pump creator fees, not trading volume or a guaranteed amount. Treat the split as permanent, even after a project closes. A USDC grant still requires its own offer, agreement and milestone approvals.</p></section><section class="prose"><h2>Where it started</h2><p>On July 8, 2024, '+ext('https://x.com/toly/status/1810289097849651667','@toly proposed')+' turning the ICO sequence around. Instead of a team selling tokens to finance an idea, existing meme communities would compete to fund a team. This independent project explores that idea.</p><h2>01 / A strong brief</h2><p>Name the user and the problem. State what is out of scope, who owns the work, what can be tested and how long the build should take. A link to prior work helps sponsors assess the builder.</p><h2>02 / A credible offer</h2><p>Provide the mint, a link to an official community vote or authorization, the total budget and any resources or conditions. Sponsors and developers use separate GitHub accounts. Different accounts do not prove independent control. The same mint may have several representatives.</p><h2 id="select">03 / Picking a partner</h2><p>Compare the amount, the mandate and the long-term fit. Verify links with a known channel. Check who can actually move treasury funds. The builder chooses one valid offer, even if it is smaller. New bids stop after selection. Open windows and offer validity run independently in 24-hour days.</p><h2>04 / Review and revision</h2><p>Milestone shares add up to 100% of the chosen grant. Submit a public release, demo or commit and describe how to reproduce it. The sponsor can approve or request another version. Each review names the exact submission.</p><h2 id="payment">05 / Direct payment</h2><p>For a 1,000 USDC grant with 30% and 70% milestones, the agreed amounts are 300 and 700 USDC. This is an example. After approval the sponsor pays directly and records the Solana transaction signature. The builder checks the recipient, amount, finality and correct USDC mint before confirming receipt. If the details do not match, flag the transaction with a reason. Flagging pauses the receipt for discussion. It never creates a second invoice. Once resolved, confirm the original payment or stop the project.</p><h2>06 / Payment verification</h2><p>Select Pay with wallet on the approved project, review the simulation, then sign in the sponsor wallet. After finality, attach the signature through GitHub. Solana Pay is also available. Both parties should use wallets already set up for USDC on Solana. If the builder has no USDC account, the in-site payment can create it at the sponsor’s expense. The review lists the cost. Some external Solana Pay apps require both accounts to exist first. Only standard owner wallets and direct mainnet USDC transfers with the exact milestone memo are supported. The sponsor must sign from the address in the offer. The verifier checks finality, time, mint, source and destination balances, signer, memo and exact amount. Transfers routed through an exchange, program or multisig may not qualify. Approval does not guarantee payment. Never pay again to fix an indexing error. BidBrick holds no funds.</p><h2>What goes on the record?</h2><p>Review your form here, then confirm the prefilled issue on GitHub. Use the original title and JSON exactly as provided. The board checks the account ID, deadline and event order. Your entry appears after the public workflow accepts it. '+ext(repo+'/actions/workflows/records.yml','Check submissions')+' or '+ext(repo+'/tree/market-data','download the ledger')+'. If a record is rejected, review the rules and submit again.</p></section>'+handbook()+'<section><h2>Frequently asked questions</h2>'+faq()+'</section>'+planner()+'<section><h2>Start with a brief</h2>'+ideas()+'</section>')
}

const prop=id=>data.projects.get(Number(id))
const pitch=()=>btn('post/','Post a project')
function card(p){
 const n=p.closed?0:p.offers.filter(o=>active(o)).length
 return '<article class="listing"><div><small>'+esc(p.d.category)+' · '+esc('@'+p.who)+'</small><h3><a href="'+openLink(p.id)+'">'+esc(p.d.title)+'</a></h3><p>'+esc(p.d.summary)+'</p></div><div class="ask">'+tag(state(p))+'<strong>'+money(p.chosen?.d.amount??p.d.budget)+'</strong><small>'+(p.chosen?esc(p.chosen.d.community):n+' active offer'+(n===1?'':'s'))+'</small></div></article>'
}
function options(v){return v.map(x=>'<option>'+esc(x)+'</option>').join('')}
function projects(){
 return scope('Marketplace','Projects','Compare developer proposals and find a product your community would actually use.',
 '<div class="between">'+pitch()+meter()+'</div><div class="filters"><input id="search" type="search" aria-label="Search projects" placeholder="Search projects or drafts"><select id="category" aria-label="Category"><option value="">All categories</option>'+options(categories)+'</select><select id="status" aria-label="Project status"><option value="">All stages</option>'+options([...phases,"Draft"])+'</select><select id="sorting" aria-label="Sort by"><option>Newest first</option><option>Closing soon</option><option>Highest ask</option><option>Most offers</option></select></div><div id="results"></div><div id="projectDrafts">'+draftGrid()+'</div><section><h2>Need an idea?</h2><p>Draft templates, separate from the project board.</p>'+ideas(3)+'</section>')
}
let current=1
function paged(rows,zero){
 const max=Math.ceil(rows.length/12)
 current=Math.min(Math.max(1,current),max||1)
 return rows.length?rows.slice((current-1)*12,current*12).join('')+(max>1?'<div class="between pager"><button data-index="'+(current-1)+'" class="btn" '+(current===1?'disabled':'')+'>Previous</button>Page '+current+' of '+max+'<button class="btn" data-index="'+(current+1)+'" '+(current===max?'disabled':'')+'>Next</button></div>':''):zero
}
function showRows(){
 const s=$('#search')?.value.trim().toLowerCase()||''
 let rows=[]
 if(page==='projects'){
  const sort=$('#sorting').selectedIndex
  let matches=list.filter(p=> (!$('#category').value||p.d.category===$('#category').value)&&(!$('#status').value||state(p)===$('#status').value)&&[p.d.title,p.d.summary,p.who].join(' ').toLowerCase().includes(s))
  if(sort)matches.sort((a,b)=>sort===1?(state(a)==='Open'?a.until:Infinity)-(state(b)==='Open'?b.until:Infinity):sort===2?b.d.budget-a.d.budget:b.offers.length-a.offers.length)
  const found=matchDrafts(s,$('#category').value,$('#status').value,sort)
  $('#results').innerHTML=paged(matches.map(card),found.length?'':empty('No matches','Change your search, category or stage.','<button class="link" data-reset>Clear filters</button>'))
  $('#projectDrafts').innerHTML=current===1?draftGrid(found):''
 }else if(page==='communities'){
  const groups=new Map()
  for(const p of list)for(const o of p.offers){
    const a=groups.get(o.d.mint)||[]
    a.push({o,p});groups.set(o.d.mint,a)
  }
  for(const [mint,group] of groups){
    if(!group.some(({o})=>[o.d.community,o.who,mint].join(' ').toLowerCase().includes(s)))continue
    const a=group.sort((a,b)=>b.o.at-a.o.at),d=a[0].o.d
    rows.push('<details><summary>'+esc(d.community)+' · '+a.length+' offers · '+a.filter(({p,o})=>p.chosen===o).length+' selected</summary><p>Reported mint '+sol(mint)+'</p>'+a.map(({o,p})=>'<div class="entry">'+profile(o.who)+' · '+money(o.d.amount)+' · <a class="link" href="'+openLink(p.id)+'">'+esc(p.d.title)+'</a> · '+ext(o.d.proof,'Mandate')+' · '+source(o.id)+'</div>').join('')+'</details>')
  }
  $('#results').innerHTML=paged(rows,empty(groups.size?'No matching communities':'No community offers yet','Make an offer on an open proposal to appear here.',btn('projects/','Browse projects')))
 }else if(page==='deliveries'){
  const logs=log.slice().reverse().filter(e=>!['project','offer','withdraw','cancel','extend'].includes(e.t))
  for(const e of logs){
    const p=prop(e.d.project)
    if(![p.d.title,p.who,e.who,p.chosen.d.community,p.chosen.d.mint].join(' ').toLowerCase().includes(s))continue
    rows.push('<article class="record"><a class="link" href="'+openLink(p.id)+'">'+esc(p.d.title)+'</a> · '+esc(p.chosen.d.community)+entry(e)+'</article>')
  }
  $('#results').innerHTML=metrics([['Partnerships',list.filter(p=>p.chosen).length],['Submissions',logs.filter(e=>e.t==='submit').length],['Approved milestones',logs.filter(e=>e.t==='approve').length],['Builder-confirmed',money(logs.filter(e=>e.t==='confirm').reduce((n,e)=>n+amountDue(prop(e.d.project),e.d.step-1),0))]])+paged(rows,empty(logs.length?'No matching deliveries':'No partnerships yet','Selection, work submissions, reviews and payment records will appear here.',btn('projects/','Browse projects')))
 }
}
function entry(e){
 const d=e.d
 const title={project:'Proposal posted',offer:'Offer submitted',withdraw:'Offer withdrawn',select:'Partner chosen',submit:'Work delivered',revise:'Changes requested',approve:'Work approved',payment:'Payment reported',dispute:'Payment flagged',confirm:'Receipt confirmed',exit:'Partnership stopped',extend:'Bidding reopened',cancel:'Project closed'}[e.t]
 return '<div class="entry"><small>'+utc(e.at)+' · '+source(e.id)+'</small><div><b>'+title+'</b> by '+profile(e.who)+(d.step?' · Milestone '+d.step:'')+(d.offer?' · '+source(d.offer):'')+(d.amount?' · '+money(d.amount):'')+'</div>'+(d.note?'<p class="pre">'+esc(d.note)+'</p>':'')+(d.delivery?ext(d.delivery,'View work'):'')+(d.sig?ext('https://solscan.io/tx/'+d.sig,'Verified USDC · Slot '+e.chain.slot+' · Inspect transfer'):'')+'</div>'
}
const act=(t,n=0)=>'<button type="button" data-act="'+t+'" data-ref="'+n+'" class="btn">'+actions[t]+'</button>'
function project(p){
 const d=p.d,o=p.chosen,b=state(p),can=!p.closed&&!o
 const next={Building:'submit','Changes requested':'submit',Review:'approve','Awaiting payment':'payment','Confirm receipt':'confirm','Receipt flagged':'confirm'}[b]
 let row=o?'<h2>Selected offer</h2>'+bid(o,p):''
 if(o&&!p.closed){
  row+='<div class="panelmid"><small>Milestone '+(p.stage+1)+' / '+d.steps.length+' · '+money(amountDue(p))+'</small><h3>'+esc(d.steps[p.stage].goal)+'</h3><p>Next action by '+profile(['submit','confirm'].includes(next)?p.who:o.who)+'</p><div class="go">'+act(next)+(b==='Review'?act('revise'):b==='Confirm receipt'?act('dispute'):'')+'</div></div>'
 }
 if(b==='Awaiting payment')row+=bill(p)
 if(b==='Receipt flagged')row+='<p>Receipt flagged. Resolve the issue with the builder before confirming. Do not pay again.</p>'
 const compare=p.offers.filter(a=>a!==o)
 return '<div class="wrap"><a class="link" href="projects/">All projects</a>'+heading(esc(d.category)+' · '+b,esc(d.title),esc(d.summary))+'<div class="between"><div>By '+profile(p.who)+' · '+source(p.id)+' · '+ext(d.work,'Past work')+'</div><div class="go"><button class="btn" data-save="'+p.id+'">'+(saved.includes(p.id)?'Saved':'Save')+'</button><button class="btn" data-copy>Copy link</button>'+btn('coins/?project='+p.id,'Linked coins',true)+(b==='Open'?btn('offer/?id='+p.id,'Make an offer')+(p.binding?btn('launch/?project='+p.id,'Launch & support',true):''):'')+'</div></div>'+meter()+metrics([['Requested',money(d.budget)],['Timeline',d.duration+' days'],['Milestones',d.steps.length],o?['Target delivery',utc(p.start+d.duration*days)]:['Offer window ends',utc(p.until)]])+'<p class="wallet">Builder wallet · '+(p.binding?'Ownership verified · ':'')+esc(d.recipient)+'</p><div class="two"><div><h2>Project scope</h2><p class="pre">'+esc(d.scope)+'</p></div><div><h2>Milestones</h2>'+d.steps.map((m,i)=>'<div class="entry"><small>'+String(i+1).padStart(2,'0')+' · '+m.share+'% · '+money((o?.d.amount??d.budget)*m.share/100)+(i<p.stage?' · Receipt confirmed':i===p.stage&&o?' · '+b:'')+'</small><div>'+esc(m.goal)+'</div></div>').join('')+'</div></div><section>'+row+'</section><section><h2>'+(o?'Other offers':'Compare offers')+'</h2><p>Offers are public statements, not deposits. Verify each representative and funding source independently.</p>'+table(p)+(compare.length?'<div class="bids">'+compare.map(a=>bid(a,p)).join('')+'</div>':empty('No '+(o?'other ':'')+'offers','Each valid proposal from a community is listed here.'))+'</section><section><h2>Personal checklist</h2>'+(o?checklist('handoff','Delivery review',p.id+'-'+p.stage)+checklist('receipt','Payment review',p.id+'-'+p.stage):checklist('sponsor','Offer readiness',p.id))+'</section><section><h2>Project log</h2>'+p.history.slice().reverse().map(entry).join('')+'</section>'+(!p.closed?'<section><h3>Manage this project</h3><p>GitHub account ownership is checked when the record is processed. Only authorized actions appear on the board.</p><div class="go">'+(can?act('cancel')+(b==='Expired'?act('extend'):''):act('exit'))+'</div></section>':'')+'</div>'
}
function bid(o,p){
 const d=o.d,s=p.chosen===o?'Selected':o.withdrawn?'Withdrawn':p.chosen||p.closed?'Not selected':active(o)?'Available':'Expired'
 return '<article class="bid" id="bid-'+o.id+'">'+tag(s)+'<h3>'+esc(d.community)+'</h3><p>'+profile(o.who)+' · '+source(o.id)+'</p><strong>'+money(d.amount)+'</strong><p class="pre">'+esc(d.terms)+'</p><p>'+sol(d.mint)+' · '+ext(d.proof,'Authority link')+'</p><p class="wallet">Sponsor wallet · '+(o.binding?'Ownership verified · ':'')+esc(d.payer)+'</p><small>Offer expiry · '+utc(o.until)+'</small>'+(s==='Available'?'<div class="go">'+act('select',o.id)+act('withdraw',o.id)+'</div>':'')+'</article>'
}
function workspace(){
 return scope('Private to this browser','Workspace','Your drafts and bookmarks stay on this device. Public activity is looked up by GitHub handle.',
 tracker+'<section id="launches"></section><section><h2>Drafts</h2><div id="drafts"></div></section><section><h2>Saved projects</h2><div id="saved"></div></section><section><h2>Account history</h2><p>Check what you posted or see a prospective partner’s track record.</p><div class="filters"><input type="search" aria-label="GitHub username" id="handle" placeholder="GitHub username" value="'+esc(q.get('user'))+'"></div>'+meter()+'<div id="account"></div></section>')
}
function workspaceRows(){
 let drafts=get('drafts',{})
 $('#drafts').innerHTML=Object.entries(drafts).map(([k,x])=>draftRow(k,x)).join('')||empty('No saved drafts','Start a proposal or make an offer and your changes will be saved here.',pitch())
 $('#saved').innerHTML=saved.map(prop).filter(Boolean).map(card).join('')||'<p>Save a project from its detail page to follow the work here.</p>'
 const term=$('#handle').value.trim().replace(/^@/,'').toLowerCase()
 $('#account').innerHTML=term?list.filter(p=>p.history.some(e=>e.who.toLowerCase()===term)).map(card).join('')||'<p>No matching public records.</p>':''
}


const dialog=$('#review')
const fromBrief=page==='post'&&currentDraft
const draftKey=page==='post'?(fromBrief?draftKeyFor(currentDraft):'project'):'offer:'+id
let replaceDraft=page==='post'&&!fromBrief&&(planSeed()||q.has('idea'))&&get('drafts',{}).project
function field(n,title,value='',type='text',max=100,min=1,hint=''){
 const v=esc(value),a=' required name="'+n+'" '+(type==='number'?'min="'+min+'" max="'+max+'" step="1"':'maxlength="'+max+'" minlength="'+min+'"')
 return '<label>'+title+(hint?'<small>'+hint+'</small>':'')+(type==='area'?'<textarea '+a+' rows="'+(max>500?6:3)+'">'+v+'</textarea>':'<input type="'+type+'" '+a+' value="'+v+'">')+'</label>'
}
function milestone(m={}){
 return '<div class="milestone">'+field('goal','Acceptance test',m.goal,'text',120,5)+field('share','Share %',m.share,'number',100)+'<button class="link" type="button" data-remove>Remove</button></div>'
}
function editor(p){
 const offer=!!p
 let d=get('drafts',{})[draftKey]||{}
 if(offer&&!d.mint&&/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(q.get('mint')))d={...d,mint:q.get('mint')}
 const a=q.has('idea')?presets[Number(q.get('idea'))]:null
 const template=!!a&&!offer&&Array.isArray(a)
 if(template)d={title:a[0],category:a[1],summary:a[2],scope:a[3],steps:[{goal:a[4],share:40},{goal:a[5],share:60}]}
 if(!offer&&!template&&planSeed()&&!fromBrief)d=planSeed()
 if(fromBrief)d=get('drafts',{})[draftKey]||seed(currentDraft)
 const body=offer?
 '<h2>Community details</h2>'+field('community','Community name',d.community,'text',52,2)+field('mint','Solana token mint',d.mint,'text',44,32,'Check the full address on Solscan before submitting.')+field('payer','Sponsor wallet on Solana',d.payer,'text',44,32,'Connect the wallet that will pay USDC. Standard single-signer wallets only.')+field('proof','Public mandate or governance vote',d.proof,'url',300,1,'Link to an HTTPS page showing who can speak for the community.')+'<h2>Grant terms</h2><div class="pair">'+field('amount','Grant in USDC',d.amount,'number',10000000)+field('valid','Valid for (days)',d.valid??14,'number',90)+'</div>'+field('terms','Conditions and support',d.terms,'area',750,15,'Describe treasury approval, rights, support and any conditions on payment.') :
 '<h2>01 / The proposal</h2>'+field('title','Project name',d.title,'text',72,5)+'<label>Category<select name="category">'+options(categories)+'</select></label>'+field('summary','One-sentence pitch',d.summary,'area',180,12,'Who will use this and what will they be able to do?')+field('scope','Scope and deliverables',d.scope,'area',1100,24,'Include your implementation plan, limitations, ownership and maintenance.')+field('work','Prior work or portfolio',d.work,'url',300,1,'Public HTTPS link to a demo, repository or previous release.')+field('recipient','Receiving wallet on Solana',d.recipient,'text',44,32,'Connect the wallet that will receive USDC. The address is public and locked after posting.')+'<h2>02 / Funding and dates</h2>'+field('budget','Requested grant in USDC',d.budget,'number',10000000,1,'Whole USDC. Communities may offer a different amount.')+'<div class="pair">'+field('duration','Build time (days)',d.duration??30,'number',365)+field('window','Bidding window (days)',d.window??14,'number',90)+'</div><h2>03 / Milestones</h2><p>Define one to five testable outcomes. Split the final grant across them.</p><div id="milestones">'+(d.steps||[{share:100}]).map(milestone).join('')+'</div><div class="between"><button type="button" class="link" data-add>Add milestone</button><b id="total"></b></div>'
 const foot=offer?'You must use a different GitHub account from the builder. One live offer per account. Confirm treasury approval first.':'Your GitHub account will own this proposal. Use it to select a partner, submit work and confirm each payment.'
 return scope(offer?'Community / '+esc(p.d.title):'For developers',offer?'Make an offer':'Post a project',offer?'Propose a USDC grant and explain why your community is a good fit.':'Describe a real product you want to build. Let existing meme communities compete to fund it.',
 '<div class="editor"><form id="edit">'+body+'<div class="formend"><p class="error" role="alert"></p><button class="btn primary">Review '+(offer?'offer':'proposal')+'</button></div></form><aside><small>'+(offer?'Requested by @'+esc(p.who):'Project preview')+'</small><h3 id="preview"></h3><div id="breakdown"></div>'+(offer?'<p>'+esc(p.d.summary)+'</p><p>'+money(p.d.budget)+' requested · '+p.d.duration+' days</p>'+btn(openLink(p.id),'View scope',true):'')+'<p id="saveinfo">'+(template||(!offer&&planSeed())?'New brief. Editing replaces the current proposal draft.':get('drafts',{})[draftKey]?'Draft restored.':'Drafts save on this device.')+'</p><h3>Public record</h3><p>'+foot+'</p><p>Publishing requires a final confirmation on GitHub. Accepted records remain public. Do not include private information.</p><a class="link" href="guide/" target="_blank" rel="noopener">Read the rules</a></aside></div>')
}
function capture(){
 let f=new FormData($('#edit')),d=Object.fromEntries(f)
 for(const k of ['budget','window','duration','amount','valid'])if(k in d)d[k]=Number(d[k])||''
 if(page==='post'){
  d.steps=f.getAll('goal').map((goal,i)=>({goal,share:Number(f.getAll('share')[i])||''}))
  delete d.share;delete d.goal
 }else d.project=id
 return d
}
function preview(save){
 const d=capture(),p=page==='post'?null:prop(id)
 const steps=p?p.d.steps:d.steps
 $('#preview').textContent=p?p.d.title:d.title||'Untitled project'
 $('#breakdown').innerHTML=steps.map(m=>'<div class="entry"><small>'+esc(m.share||0)+'% · '+money((d.budget||d.amount||0)*m.share/100)+'</small><div>'+esc(m.goal||'Milestone')+'</div></div>').join('')
 if(!p){
  $('#total').textContent=steps.reduce((n,m)=>n+Number(m.share),0)+' / 100%'
  $$('[data-remove]').forEach(b=>b.disabled=steps.length===1)
  $('[data-add]').disabled=steps.length>=5
 }
 if(save){
  if(replaceDraft){
   if(!confirm('Replace your existing proposal draft with this one? Cancel to keep the old draft.')){
    location.replace(new URL('post/',document.baseURI));return
   }
   replaceDraft=false
  }
  const ok=put('drafts',{...get('drafts',{}),[draftKey]:d})
  $('#saveinfo').textContent=ok?'Draft saved on this device.':'Draft could not be saved.'
  if(ok&&!fromBrief&&(q.has('idea')||planSeed()))history.replaceState(null,'',location.pathname)
 }
}
function initForm(){
 initEditor()
 const f=$('#edit')
 if(fromBrief)f.elements.category.value=get('drafts',{})[draftKey]?.category||currentDraft.category
 else if(page==='post'&&!planSeed())f.elements.category.value=(q.has('idea')?presets[Number(q.get('idea'))]?.[1]:get('drafts',{}).project?.category)||categories[0]
 if(fromBrief){
  const save=document.createElement('button')
  save.type='button';save.className='btn';save.textContent='Save draft'
  save.onclick=()=>preview(true)
  f.querySelector('.formend').append(save)
  $('#saveinfo').textContent=get('drafts',{})[draftKey]?'Draft restored.':'Editable BidBrick draft. Saved separately when you make changes.'
 }
 f.oninput=()=>preview(true)
 f.onsubmit=e=>{e.preventDefault();preview(true);if(replaceDraft)return;if(!f.elements[page==='post'?'recipient':'payer'].value){choose();return}review(page==='post'?'project':'offer',capture(),f)}
 preview(false)
}
function review(t,x,f,binding,login){
 const error=f.querySelector('.error')
 error.textContent=''
 try{
  const d=clean(t,x)
  if(t==='offer'&&prop(id).d.recipient===d.payer)throw Error('Sponsor and recipient must be different wallets.')
  const label=(d.title||prop(id).d.title).replace(/[^a-zA-Z0-9 .-]/g,' ').trim()
  const title='[BidBrick/'+t+'] '+(d.project?'#'+d.project+' ':'')+(label||actions[t])
  const fence=String.fromCharCode(96).repeat(3)
  const body=fence+'json\n'+JSON.stringify({bidbrick:1,t,d,binding})+'\n'+fence
  const href=repo+'/issues/new?title='+encodeURIComponent(title)+'&body='+encodeURIComponent(body)
  const manual=href.length>2000
  const names={budget:'Request (USDC)',amount:'Offer (USDC)',window:'Bidding days',duration:'Build days',work:'Portfolio',proof:'Authority link',sig:'Transaction',valid:'Offer validity in days'}
  const bodyRows=Object.entries(d).map(([k,v])=>'<dt>'+esc(names[k]||k)+'</dt><dd>'+esc(k==='steps'?v.map((m,i)=>(i+1)+'. '+m.goal+' · '+m.share+'%').join('\n'):v)+'</dd>').join('')
  if(!binding&&(t==='project'||t==='offer')){
   dialog.innerHTML='<small>Review before signing</small><h2>'+actions[t]+'</h2><dl>'+bodyRows+'</dl>'
   signReview(t,d,(proof,owner)=>review(t,d,f,proof,owner))
   if(!dialog.open)dialog.showModal()
   dialog.scrollTop=0
   return
  }
  dialog.innerHTML='<small>Review before publishing</small><h2>'+actions[t]+'</h2><dl>'+bodyRows+'</dl><p>'+(binding?'Wallet verified for @'+esc(login)+'. ':'')+(manual?'Copy the title and body below into a new issue.':'A prefilled issue will open on GitHub.')+' Keep both fields unchanged. Click Create on GitHub to publish under your account. This record will be public. No funds move here.</p><details '+(manual?'open':'')+'><summary>Copy issue manually</summary><label>Title<input readonly value="'+esc(title)+'"></label><label>Body<textarea readonly rows="6">'+esc(body)+'</textarea></label></details><div class="go"><button type="button" class="btn" data-close>Back</button><a class="btn primary" target="_blank" rel="noopener noreferrer" href="'+esc(manual?repo+'/issues/new':href)+'">Continue to GitHub</a></div><p>After publishing, <a class="link" href="workspace/">track the issue in Workspace</a>. '+(t==='project'?'<a class="link" href="projects/">View projects</a>':'<a class="link" href="'+openLink(id)+'">Return to project</a>')+'</p>'
  if(!dialog.open)dialog.showModal()
  dialog.scrollTop=0
 }catch(e){error.textContent=e.message}
}
function manage(t,n){
 const p=prop(id),d={project:id}
 if(n)d.offer=n
 const b=['submit','confirm','dispute','cancel','select','extend'].includes(t)
 const actor=t==='withdraw'?p.offers.find(o=>o.id===n).who:b?p.who:p.chosen.who
 let fields=''
 if(['submit','approve','revise','payment','confirm','dispute'].includes(t))d.step=p.stage+1
 if(['approve','revise'].includes(t))d.submission=p.submission
 if(t==='confirm'||t==='dispute')d.payment=p.payment
 if(t==='extend')fields=field('window','New bidding window (days)',14,'number',90)
 else if(t==='payment')fields=field('sig','Solana transaction signature','','text',90,64,'Use the finalized transfer with the exact memo and amount from the invoice. Retry with the same signature if indexing is delayed. Never pay twice.')
 else if(t==='confirm')fields='<p>Confirm only after checking the USDC mint, recipient, amount and finality of '+ext('https://solscan.io/tx/'+p.history.find(e=>e.id===p.payment).d.sig,'this transaction')+'.</p><label><input required type="checkbox"> I received '+money(amountDue(p))+'.</label>'
 else fields=(t==='submit'?field('delivery','Release, commit or demo URL','','url',300):'')+field('note',t==='submit'?'Testing instructions':'Public explanation','','area',t==='submit'?640:d.submission?440:380,t==='submit'?8:5)
 dialog.innerHTML='<small>'+esc(p.d.title)+'</small><h2>'+actions[t]+'</h2><p>Requires '+(t==='exit'?'either matched account':profile(actor))+(n?' · Offer #'+n:'')+(d.step?' · Milestone '+d.step+' · '+money(amountDue(p)):'')+'</p><form>'+fields+'<p role="alert" class="error"></p><div class="go"><button class="btn" type="button" data-close>Cancel</button><button class="btn primary">Review</button></div></form>'
 const f=dialog.querySelector('form')
 f.onsubmit=e=>{e.preventDefault();const x={...d,...Object.fromEntries(new FormData(f))};if(x.window)x.window=Number(x.window);review(t,x,f)}
 dialog.showModal()
}


function paint(){
 if(page==='home'){
  let open=list.filter(p=>state(p)==='Open')
  $('#latest').innerHTML=open.length?'<h3 class="openTitle">Open proposals</h3>'+open.slice(0,4).map(card).join(''):list.slice(0,3).map(card).join('')
  $('#draftShowcase').innerHTML=draftGrid(open.length>=3?drafts.slice(0,3):drafts)
  $('#progress').innerHTML=metrics([['Projects',list.length],['Offers',log.filter(e=>e.t==='offer').length],['Matched',list.filter(p=>p.chosen).length],['Completed',list.filter(p=>p.closed==='Completed').length]])+activity()+btn('deliveries/','Track deliveries',true)
 }else if(page==='workspace')workspaceRows()
 else if(['project','offer'].includes(page)){
  const p=prop(id)
  if(!p)main.innerHTML=scope('Marketplace','Project unavailable','Check the project number. New submissions may still be processing.',meter()+btn('projects/','Browse projects'))
  else if(page==='project'){
    main.innerHTML=project(p)
    drawBill(p)
    initPayment(p,sig=>{manage('payment',0);dialog.querySelector('[name=sig]').value=sig})
    if(/^#bid-[0-9]+$/.test(location.hash))document.getElementById(location.hash.slice(1))?.scrollIntoView()
  }
  else if(state(p)!=='Open')main.innerHTML=scope('Bidding closed',esc(p.d.title),'This project is no longer taking offers.',btn(openLink(id),'View project'))
  else {main.innerHTML=editor(p);initForm()}
 }else showRows()
}
function syncLabel(s){if($('#sync'))$('#sync').textContent=s}
let lastPhase='',freshStates=new Map()
async function refresh(force=false){
 if(coinsPage||busy||page==='brief'||page==='guide'||page==='post'||dialog.open)return
 busy=true
 syncLabel('Reading public records…')
 let result
 const endpoints=['https://raw.githubusercontent.com/'+cfg.repo+'/market-data/market.json','https://api.github.com/repos/'+cfg.repo+'/contents/market.json?ref=market-data']
 if(force||(!ready&&['project','offer'].includes(page)))endpoints.reverse()
 for(const url of endpoints){
  try{
   const r=await fetch(url+(url.includes('?')?'&':'?')+'at='+Math.floor(Date.now()/5000),{headers:{Accept:'application/vnd.github.raw+json'},cache:'no-store',signal:AbortSignal.timeout(6500)})
   if(!r.ok)continue
   const a=await r.json()
   if(!Array.isArray(a)||a.length<log.length)continue
   const next=replay(a)
   if(next.rejected.length)continue
   result=next;break
  }catch{}
 }
 busy=false
 if(!result){
  syncLabel(ready?'Unable to refresh · last loaded records':'Could not load public records')
  if(!ready&&$('#latest'))$('#latest').innerHTML=empty('Record feed unavailable','Retry or check the public ledger directly.',ext(repo+'/tree/market-data','Open ledger'))
  if(!ready&&$('#results'))$('#results').innerHTML=empty('Could not reach GitHub','Check your connection and refresh.')
  if(!ready&&['project','offer'].includes(page))main.innerHTML=scope('Marketplace','Connection unavailable','We could not retrieve this project.',meter()+btn('projects/','All projects'))
  return
 }
 if(dialog.open)return
 if(ready&&JSON.stringify(log)===JSON.stringify(result.log)&&list.every(p=>freshStates.get(p.id)===state(p))&&page!=='offer'&&page!=='project'){
  syncLabel('Read '+utc(Date.now()).slice(11))
  return
 }
 const sameProject=ready&&page==='project'&&prop(id)&&JSON.stringify(result.projects.get(id)?.history)===JSON.stringify(prop(id).history)&&lastPhase===state(prop(id))
 ready=true;data=result;log=data.log;list=[...data.projects.values()].reverse()
 freshStates=new Map(list.map(p=>[p.id,state(p)]))
 if(!sameProject)paint()
 lastPhase=page==='project'&&prop(id)?state(prop(id)):''
 syncLabel('Read '+utc(Date.now()).slice(11))
}
$('#appbar').innerHTML='<header class="appbar"><a class="brand" href="./">'+pic+esc(cfg.name)+'</a><nav class="menubar" id="nav">'+menu+'</nav><div class="right">'+'<button class="tool" id="walletButton" type="button">Connect wallet</button><span id="contract"><span class="tool off">CA: TBA</span></span>'+(cfg.x?'<a class="tool" href="'+esc(cfg.x)+'" aria-label="BidBrick on X" title="@UseBidBrick" rel="noopener noreferrer" target="_blank">'+icon+'</a>':'<button class="tool" disabled title="X account pending" aria-label="X account pending">'+icon+'</button>')+'<button class="tool menu" aria-controls="nav" aria-expanded="false">Menu</button></div></header>'
$('#foot').innerHTML='<div class="wrap"><div><a class="brand" href="./">'+pic+esc(cfg.name)+'</a><p>Every bid lays a brick.</p><p>'+'<span id="contractStatus">$BIDBRICK has not launched. </span>Grants are arranged directly between participants.</p></div><div class="links"><a href="guide/">How it works</a><a href="guide/#planner">Grant planner</a><a href="guide/#review-lists">Checklists</a>'+ext(repo,'GitHub')+ext(repo+'/tree/market-data','Public records')+'</div></div>'
mount(say)
watchContract(cfg)
$('.skip').href=location.pathname+location.search+'#main'
const coinsPage=['launch','coins','coin'].includes(page)
if(coinsPage){
 main.innerHTML='<div class="wrap" id="press"></div>'
 import('./press.mjs').then(x=>x.init(page,say)).catch(err=>{console.error(err);main.textContent='Unable to load the launch desk. Refresh to retry.'})
}else main.innerHTML=({home,projects,guide,workspace,brief,post:()=>editor(null),communities:()=>scope('Sponsors','Communities','See who has made an offer. Entries are grouped by self-reported Solana mint. Verify authority before accepting any offer.',meter()+'<div class="filters"><input id="search" type="search" aria-label="Find communities" placeholder="Community, mint or GitHub username"></div><div id="results"></div>'+planner()+'<section><h2>Representing a community</h2>'+checklist('sponsor','Prepare a funding decision')+'</section>'),deliveries:()=>scope('Public record','Deliveries','Follow selections, releases, reviews and reported payments. Totals include only receipts acknowledged by builders.',meter()+'<div class="filters"><input type="search" id="search" aria-label="Search deliveries" placeholder="Project, sponsor or builder"></div><div id="results"></div><section><h2>Review a milestone</h2>'+checklist('handoff','Acceptance checks')+checklist('receipt','Payment checks')+'</section>')})[page]?.()??'<div class="wrap">'+meter()+'</div>'
if($('#planner'))budget()
if($('#steptext'))setStep(0)
if(page==='post')initForm()
if(page==='workspace'){workspaceRows();track(cfg.repo);receiptPanel($('#launches'))}
if(page==='home')workshop()
if(location.hash&&['guide','communities','home'].includes(page))document.getElementById(location.hash.slice(1))?.scrollIntoView()
document.addEventListener('input',e=>{
 if(e.target.closest('.filters')&&(ready||page==='projects')&&page!=='workspace'){current=1;showRows()}
 if(e.target.id==='handle')workspaceRows()
})
function toggle(on){$('.menubar').classList.toggle('open',on);$('.menu').setAttribute('aria-expanded',String(on))}
document.addEventListener('keydown',e=>{if(e.key==='Escape')toggle(false)})
document.addEventListener('click',async e=>{
 const b=e.target.closest('button')
 if(!b?.classList.contains('menu'))toggle(false)
 if(!b)return
 let a=b.dataset
 if(b.matches('.menu'))toggle(!$('.menubar').classList.contains('open'))
 if('refresh'in a)refresh(true)
 if('step'in a)setStep(+a.step)
 if('close'in a)dialog.close()
 if('act'in a)manage(a.act,+a.ref)
 if('add'in a){$('#milestones').insertAdjacentHTML('beforeend',milestone());preview(true)}
 if('remove'in a){b.closest('.milestone').remove();preview(true)}
 if('index'in a){current=+a.index;showRows();$('.filters').scrollIntoView()}
 if('reset'in a){$('#search').value='';$$('.filters select').forEach(el=>el.selectedIndex=0);current=1;showRows()}
 if('save'in a){
  saved=saved.includes(id)?saved.filter(v=>v!==id):[id,...saved]
  if(!put('watch',saved))say('Storage unavailable. Saved for this visit only.')
  b.textContent=saved.includes(id)?'Saved':'Save'
 }
 if('del'in a){
  if(!confirm('Delete this local draft?'))return
  const d=get('drafts',{});delete d[a.del];put('drafts',d);workspaceRows()
 }
 if('copy'in a||'ca'in a){
  const t='ca'in a?a.ca:location.href
  try{await navigator.clipboard.writeText(t);say('Copied')}catch{prompt('Copy this value',t)}
 }
})
refresh()
function update(){
 if(!document.hidden&&page!=='offer'&&page!=='post'&&page!=='guide')refresh()
}
window.addEventListener('online',update)
document.addEventListener('visibilitychange',update)
setInterval(update,20000)
