import {checkProof} from '../client/proof.mjs'
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {fromIssue,replay} from '../market/core.mjs'
import {validate,Invalid} from './solana.mjs'

export async function processIssue(issue,data,rpc){
 let e
 try{e=fromIssue(issue)}catch{return {reason:'Invalid submission. Use the original BidBrick form, title and JSON.'}}
 const existing=data.find(r=>r.id===e.id)
 if(existing)return {log:data,project:existing.d.project||existing.id}
 if(e.t==='project'||e.t==='offer'){
  try{
   const payload=JSON.parse(issue.body.trim().slice(7,-3))
   e.binding=await checkProof(e,payload.binding)
   if(data.some(v=>v.binding?.nonce===e.binding.nonce))return {reason:'This wallet proof was already used. Review the original submission.'}
  }catch{return {reason:'Wallet proof missing, expired or mismatched. Sign the unchanged record again with the correct wallet and GitHub account.'}}
 }
 const before=replay(data)
 if(before.rejected.length)throw Error('Ledger validation failed')
 const p=before.projects.get(e.d.project)
 if(e.t==='payment'&&(!p||p.closed||p.phase!=='Awaiting payment'||p.chosen.uid!==e.uid||p.stage+1!==e.d.step||p.history.at(-1).id>=e.id))return {reason:'Only the chosen sponsor may submit a receipt for the currently approved milestone.'}
 try{await validate(e,p,rpc)}catch(err){
  if(err instanceof Invalid)return {reason:err.message}
  throw err
 }
 const after=replay([...data,e])
 if(after.rejected.length)return {reason:after.rejected.find(r=>r.id===e.id)?.error||'Conflicting event. Check the latest project state.'}
 return {log:after.log,project:e.d.project||e.id}
}
if(import.meta.main){
 const issue=JSON.parse(readFileSync(process.env.GITHUB_EVENT_PATH)).issue
 if(!Number.isSafeInteger(issue.number)||issue.number<1)throw Error('Invalid issue number')
 const file='records/market.json'
 const data=JSON.parse(readFileSync(file))
 const result=issue.title.startsWith('[BidBrick/coin] ')?await (await import('./coin.mjs')).stageCoin(issue,data):await processIssue(issue,data)
 if(result.log)writeFileSync(file,JSON.stringify(result.log)+'\n')
 mkdirSync('records/status',{recursive:true})
 const status={issue:issue.number,run:process.env.GITHUB_RUN_ID,status:result.log?'accepted':'rejected',project:result.project,mint:result.mint,reason:result.reason}
 writeFileSync('records/status/'+issue.number+'.json',JSON.stringify(status)+'\n')
 console.log('Submission',issue.number,status.status)
}
