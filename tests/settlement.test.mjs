import {ownership,checkProof} from '../client/proof.mjs'
import {generateKeyPairSync,sign} from 'node:crypto'
import {getBase58Decoder,getBase58Encoder} from '@solana/kit'
import {buildTransfer,verifySigned} from '../client/payment.mjs'
const keys=[null,...[1,2].map(()=>generateKeyPairSync('ed25519'))]
const owner=i=>getBase58Decoder().decode(keys[i].publicKey.export({format:'der',type:'spki'}).subarray(-32))
async function stamp(t,d,uid){
 const x={issued:time*1000,nonce:crypto.randomUUID().replaceAll('-','')}
 const bytes=await ownership(t,d,{...x,uid,who:'actor'+uid})
 return {...x,signature:sign(null,bytes,keys[uid].privateKey).toString('base64')}
}
import test from 'node:test'
import assert from 'node:assert/strict'
import {USDC,invoice,replay,clean} from '../market/core.mjs'
import {pointer} from '../market/live.mjs'
import {SPL,MEMO,verifyTransfer} from '../pages/solana.mjs'
import {processIssue} from '../pages/record.mjs'

const recipient=owner(1),payer=owner(2),sig='1'.repeat(63)+'7'
const time=1770000000
const p={id:1,d:{steps:[{share:33},{share:67}],recipient},stage:0,chosen:{d:{amount:17,payer}},phase:'Awaiting payment',approval:5,approvedAt:time*1000}
const e={at:time*1000+2000,d:{sig}}
const bill=invoice(p)
function transfer(){
 const balance=(accountIndex,owner,amount)=>({accountIndex,owner,mint:USDC,programId:SPL,uiTokenAmount:{amount,decimals:6}})
 return {
  slot:123,blockTime:time+1,
  transaction:{signatures:[sig],message:{accountKeys:[{pubkey:payer,signer:true},{pubkey:'src'},{pubkey:'dest'}],instructions:[
   {programId:MEMO,parsed:bill.memo},
   {programId:SPL,parsed:{type:'transferChecked',info:{authority:payer,mint:USDC,source:'src',destination:'dest',tokenAmount:{amount:'5610000',decimals:6}}}}
  ]}},
  meta:{err:null,preTokenBalances:[balance(1,payer,'6000000')],postTokenBalances:[balance(1,payer,'390000'),balance(2,recipient,'5610000')]}
 }
}
test('pointer requires a valid revision and a full base58 key or TBA',()=>{
 const base={version:1,revision:1,updatedAt:new Date().toISOString(),mint:''}
 assert.equal(pointer(base).mint,'')
 assert.equal(pointer({...base,mint:USDC}).mint,USDC)
 for(const bad of [{revision:-1},{mint:'fake'},{mint:undefined},{version:2}])assert.throws(()=>pointer({...base,...bad}))
})
test('invoice uses exact integer units, full memo and direct SPL transfers',()=>{
 assert.equal(bill.raw,5610000n)
 assert.equal(bill.url,'solana:'+recipient+'?amount=5.61&spl-token='+USDC+'&memo=BidBrick-1-1-5')
 assert.deepEqual(verifyTransfer(transfer(),p,e),{slot:123,blockTime:time+1})
 const tx=transfer(),t=tx.transaction.message.instructions[1].parsed
 t.type='transfer';t.info.amount=t.info.tokenAmount.amount
 delete t.info.tokenAmount;delete t.info.mint
 assert.equal(verifyTransfer(tx,p,e).slot,123)
})
test('reject failed, stale, misdirected, underpaid and offset transfers',()=>{
 for(const mutate of [
  a=>a.meta.err={},a=>a.transaction.signatures[0]='wrong',a=>a.blockTime=time-1,a=>a.slot=0,
  (a,b)=>b.accountKeys[0].signer=false,(a,b)=>b.instructions[0].parsed+='x',
  (a,b)=>b.instructions[0].programId=SPL,(a,b)=>b.instructions.reverse(),
  (a,b,c)=>c.mint=payer,(a,b,c)=>c.tokenAmount.amount='5600000',
  (a,b,c)=>c.authority=recipient,(a,b,c)=>c.destination='other',
  a=>a.meta.postTokenBalances[1].owner=payer,a=>a.meta.postTokenBalances[0].uiTokenAmount.amount='1',
  a=>a.meta.postTokenBalances.push({...a.meta.postTokenBalances[1],accountIndex:9})]){
   const tx=transfer(),m=tx.transaction.message
   mutate(tx,m,m.instructions[1].parsed.info)
   assert.throws(()=>verifyTransfer(tx,p,e))
 }
})
test('public intake through two accounts and a verified payment, user-supplied chain data ignored',async()=>{
 const info={value:[null,{owner:SPL,data:{parsed:{type:'mint',info:{isInitialized:true}}}}]}
 const rpc=fn=>fn(method=>method==='getMultipleAccounts'?info:transfer())
 const a={recipient,title:'Build this',category:'Games',summary:'A game for the web',scope:'A reproducible project for the test',work:'https://example.org',budget:17,duration:7,window:10,steps:p.d.steps.map(t=>({...t,goal:'A playable game'}))}
 const b={payer,community:'Games',mint:USDC,proof:'https://example.org',terms:'Only after a demo',amount:17,valid:7}
 const rows=[['project',1,a],['offer',2,b],['select',1,{offer:2}],['submit',1,{delivery:a.work}],['approve',2,{submission:4}],['payment',2,{sig}],['confirm',1,{payment:6}]]
 let records=[]
 for(const [t,uid,details] of rows){
  const d={step:1,project:1,note:'Submitted a test.',...details}
  const fence=String.fromCharCode(96).repeat(3)
  const binding=['project','offer'].includes(t)?await stamp(t,clean(t,d),uid):undefined
  const issue={number:records.length+1,user:{type:'User',id:uid,login:'actor'+uid},title:'[BidBrick/'+t+'] test',created_at:new Date(time*1000+(t==='payment'||t==='confirm'?2000:0)).toISOString(),body:fence+'json\n'+JSON.stringify({bidbrick:1,t,d,binding,chain:{slot:77}})+'\n'+fence}
  if(binding){
    assert.match((await processIssue({...issue,user:{...issue.user,id:555}},records,rpc)).reason,/proof/)
    assert.match((await processIssue({...issue,body:issue.body.replace(binding.nonce,'000')},records,rpc)).reason,/proof/)
  }
  if(t==='payment')assert.match((await processIssue(issue,records,fn=>fn(()=>({...transfer(),slot:0})))).reason,/time/)
  const result=await processIssue(issue,records,rpc)
  assert.ok(result.log,result.reason)
  records=result.log
  assert.equal((await processIssue(issue,records,rpc)).log.length,records.length)
 }
 assert.equal(records[5].chain.slot,123)
 assert.equal(replay(records).projects.get(1).stage,1)
})

test('ownership binds the amount, wallet, issue time and GitHub identity',async()=>{
 const event={uid:2,who:'actor2',at:time*1000,t:'offer',d:{amount:8,payer}}
 const proof=await stamp(event.t,event.d,2)
 assert.deepEqual(await checkProof(event,proof),proof)
 for(const patch of [{at:event.at+1800001},{who:'different'},{d:{payer:recipient,amount:8}},{d:{payer,amount:80}}]){
  await assert.rejects(checkProof({...event,...patch},proof))
 }
})
test('payment accepts the exact signed bytes only, including optional ATA creation',async()=>{
 const block={blockhash:'1'.repeat(32),lastValidBlockHeight:12}
 const plan=await buildTransfer(bill,block,true)
 assert.ok(Buffer.from(plan.message).includes(Buffer.from(getBase58Encoder().encode(MEMO))))
 assert.ok(Buffer.from(plan.message).includes(Buffer.from(bill.memo)))
 const sig=sign(null,plan.message,keys[2].privateKey)
 const bytes=plan.bytes.slice()
 bytes.set(sig,1)
 assert.equal(await verifySigned(plan,payer,bytes),getBase58Decoder().decode(sig))
 await assert.rejects(verifySigned(await buildTransfer(bill,block,false),payer,bytes))
 bytes[2]^=1
 await assert.rejects(verifySigned(plan,payer,bytes))
})
