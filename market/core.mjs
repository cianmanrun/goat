export const categories=['Developer tools','Community','Analytics','Games','Creative','Payments','Education','Other']
export const kinds=['project','offer','withdraw','select','submit','revise','approve','payment','dispute','confirm','cancel','exit','extend']
export const days=86400000
const alphabet='123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz'
function check(ok,why){if(!ok)throw Error(why)}
function field(v,max=200,min=1){
  check(typeof v==='string'&&v.trim().length>=min&&v.length<=max&&!/[\x00-\x08\x0b-\x1f\u202a-\u202e\u2066-\u2069]/.test(v),'Check text length and remove control characters.')
  return v.trim()
}
function number(v,min,max){
  check(Number.isSafeInteger(v)&&v>=min&&v<=max,'Enter a whole number from '+min+' to '+max+'.')
  return v
}
function url(v){
  let a=new URL(field(v,300))
  check(a.protocol==='https:'&&!a.username&&!a.password&&a.hostname.includes('.'),'Use a public HTTPS link without credentials.')
  return a.href
}
function b58(v,size){
  v=field(v,90,32)
  let n=0n
  for(const c of v){
    const d=alphabet.indexOf(c)
    check(d!==-1,'Invalid Solana address or signature.')
    n=n*58n+BigInt(d)
  }
  check(v.match(/^1*/)[0].length+(n===0n?0:Math.ceil(n.toString(16).length/2))===size&&n!==0n,'Check the length of the Solana address or signature.')
  return v
}
export function clean(t,x){
  check(kinds.includes(t)&&x&&typeof x==='object','Unknown record.')
  if(t==='project'){
    check(categories.includes(x.category),'Choose a category.')
    check(Array.isArray(x.steps)&&x.steps.length>0&&x.steps.length<=5,'Define one to five milestones.')
    const steps=x.steps.map(m=>({goal:field(m.goal,120,5),share:number(m.share,1,100)}))
    check(steps.reduce((s,m)=>s+m.share,0)===100,'Milestone shares must add up to 100%.')
    return {recipient:b58(x.recipient,32),title:field(x.title,72,5),category:x.category,summary:field(x.summary,180,12),scope:field(x.scope,1100,24),work:url(x.work),budget:number(x.budget,1,10000000),duration:number(x.duration,1,365),window:number(x.window,1,90),steps}
  }
  const ref={project:number(x.project,1,2147483647)}
  if(t==='offer')return {...ref,payer:b58(x.payer,32),community:field(x.community,52,2),mint:b58(x.mint,32),proof:url(x.proof),amount:number(x.amount,1,10000000),terms:field(x.terms,750,15),valid:number(x.valid,1,90)}
  if(['withdraw','select'].includes(t))return {...ref,offer:number(x.offer,1,2147483647),note:field(x.note,380,3)}
  if(t==='extend')return {...ref,window:number(x.window,1,90)}
  if(['cancel','exit'].includes(t))return {...ref,note:field(x.note,380,5)}
  const step={...ref,step:number(x.step,1,5)}
  if(t==='submit')return {...step,delivery:url(x.delivery),note:field(x.note,640,8)}
  if(['revise','approve'].includes(t))return {...step,submission:number(x.submission,1,2147483647),note:field(x.note,440,3)}
  if(t==='payment')return {...step,sig:b58(x.sig,64)}
  if(t==='dispute')return {...step,note:field(x.note,380,5),payment:number(x.payment,1,2147483647)}
  return {...step,payment:number(x.payment,1,2147483647)}
}
export {b58 as base58}
export const USDC='EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v'
export function invoice(p){
  check(!p.closed&&p.phase==='Awaiting payment'&&p.approval,'Payment needs an approved milestone.')
  const cents=p.chosen.d.amount*p.d.steps[p.stage].share
  const amount=Math.floor(cents/100)+'.'+String(cents%100).padStart(2,'0')
  const memo=['BidBrick',p.id,p.stage+1,p.approval].join('-')
  const {recipient}=p.d
  const url='solana:'+recipient+'?amount='+amount+'&spl-token='+USDC+'&memo='+memo
  return {memo,recipient,payer:p.chosen.d.payer,amount,raw:BigInt(cents)*10000n,url}
}
export function amountDue(p,i=p.stage){
  const cents=p.chosen.d.amount*p.d.steps[i].share
  return cents/100
}
export function active(o,time=Date.now()){return !o.withdrawn&&o.until>time}
export function state(p,time=Date.now()){
  if(p.closed)return p.closed
  return p.chosen?p.phase:p.until<=time?'Expired':'Open'
}
export function replay(events){
  const projects=new Map(), log=[], rejected=[], payments=new Set()
  let last=0
  for(const raw of events.slice().sort((x,y)=>x.id-y.id)){
    try{
      const {id,uid,who,t,at}=raw
      number(id,last+1,2147483647);last=id
      number(uid,1,Number.MAX_SAFE_INTEGER)
      number(at,1,8640000000000000)
      check(/^[a-zA-Z0-9-]{1,39}$/.test(who),'Invalid account.')
      const d=clean(t,raw.d),e={id,uid,who,t,at,d}
      if(raw.binding&&(t==='project'||t==='offer'))e.binding=raw.binding
      if(t==='project'){
        projects.set(id,{...e,until:at+d.window*days,offers:[],stage:0,history:[e]})
      }else{
        const p=projects.get(d.project)
        check(p&&!p.closed&&p.at<=at,'Project missing or closed.')
        const own=p.uid===uid, sponsor=p.chosen?.uid===uid
        const phase=state(p,at)
        if(t==='offer'){
          check(d.payer!==p.d.recipient,'The sponsor and builder must use different wallets.')
          check(!own&&phase==='Open','Only other accounts can bid on an open project.')
          check(!p.offers.some(o=>o.uid===uid&&active(o,at)),'Withdraw your existing offer before replacing it.')
          p.offers.push({...e,until:at+d.valid*days})
        }else if(t==='cancel'){
          check(own&&!p.chosen,'Only the builder can close unmatched projects.')
          p.closed='Closed'
        }else if(t==='extend'){
          check(own&&phase==='Expired','Only the builder can reopen after closing time.')
          p.until=at+d.window*days
        }else if(t==='select'||t==='withdraw'){
          const o=p.offers.find(o=>o.id===d.offer)
          check(!p.chosen&&o&&active(o,at),'Offer unavailable.')
          if(t==='select'){
            check(own,'Only the builder chooses an offer.')
            p.chosen=o;p.phase='Building';p.start=at
          }else{
            check(uid===o.uid,'Only the bidder can withdraw.')
            o.withdrawn=true
          }
        }else if(t==='exit'){
          check(p.chosen&&(own||sponsor),'Only the matched parties can report an end.')
          p.closed='Stopped'
        }else{
          check(p.chosen&&p.stage+1===d.step,'Milestone out of sequence.')
          if(t==='submit'){
            check(own&&['Building','Changes requested'].includes(phase),'Only the builder may deliver.')
            p.submission=id;p.phase='Review'
          }else if(t==='approve'||t==='revise'){
            check(sponsor&&phase==='Review'&&d.submission===p.submission,'Only the selected sponsor may review the current submission.')
            if(t==='approve'){p.approval=id;p.approvedAt=at}
            p.phase=t==='approve'?'Awaiting payment':'Changes requested'
          }else if(t==='payment'){
            check(sponsor&&phase==='Awaiting payment'&&!payments.has(d.sig),'Only the sponsor can attach an unused transaction after approval.')
            const proof=raw.chain
            check(proof&&Number.isSafeInteger(proof.slot)&&proof.slot>0&&Number.isSafeInteger(proof.blockTime)&&proof.blockTime>=Math.floor(p.approvedAt/1000)&&proof.blockTime<=Math.floor(at/1000)+30,'Missing or stale mainnet confirmation.')
            e.chain={slot:proof.slot,blockTime:proof.blockTime}
            payments.add(d.sig);p.payment=id;p.phase='Confirm receipt'
          }else if(t==='dispute'){
            check(own&&phase==='Confirm receipt'&&d.payment===p.payment,'Only the builder can flag the latest receipt.')
            p.phase='Receipt flagged'
          }else{
            check(t==='confirm'&&own&&['Confirm receipt','Receipt flagged'].includes(phase)&&d.payment===p.payment,'Only the builder can confirm the current receipt.')
            p.stage++
            if(p.stage===p.d.steps.length)p.closed='Completed'
            else p.phase='Building'
          }
        }
        p.history.push(e)
      }
      log.push(e)
    }catch(error){rejected.push({id:raw?.id,error:error.message})}
  }
  return {projects,log,rejected}
}
export function fromIssue(i){
  check(i.user.type==='User'&&!i.pull_request,'GitHub user required.')
  check(typeof i.body==='string'&&i.body.length<=6000,'Unexpected issue size.')
  const match=i.body?.trim().match(/^```json\s*([\s\S]+?)\s*```$/)
  check(match&&match[1].length<=5900,'Malformed record.')
  const {bidbrick,reverseICO,t,d}=JSON.parse(match[1])
  check((bidbrick===1&&i.title.startsWith('[BidBrick/'+t+'] '))||
    (reverseICO===1&&i.title.startsWith('[RIC/'+t+'] ')),'Unexpected format.')
  return {id:i.number,uid:i.user.id,who:i.user.login,at:Date.parse(i.created_at),t,d:clean(t,d)}
}
