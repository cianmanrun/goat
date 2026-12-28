import {getAddressFromPublicKey,generateKeyPair,getBase58Decoder,getTransactionEncoder,partiallySignTransaction} from '@solana/kit'
import {asset,required,uploadMessage,coin,eligible} from '../market/coin-data.mjs'
import {tables,global,readTable,buildLaunch,instructions,curveAddress,sharingAddress,splitData,PUMP,FEES} from './pump.mjs'
import {chain,rpc,send,verifySigned} from './payment.mjs'
import {verifyBytes,checkProof} from './proof.mjs'
const encode=a=>btoa(String.fromCharCode(...a))
const decode=s=>Uint8Array.from(atob(s),v=>v.charCodeAt(0))
const raw=a=>decode(a.data[0])
const addr=a=>getBase58Decoder().decode(a)
const opts={encoding:'base64',commitment:'confirmed'}
const u64=(b,pos)=>new DataView(b.buffer,b.byteOffset,b.length).getBigUint64(pos,true)
export async function checkProject(d,p){
 required(eligible(p)&&p.id===d.project&&p.d.recipient===d.recipient,'This project is no longer open or its recipient changed. Start over.')
 await checkProof(p,p.binding)
}
export async function authorize(s,active,d,image,existing){
 const {wallet,account}=s
 const feature=wallet.features['solana:signMessage']
 required(feature&&wallet.features['solana:signTransaction'],'Use a wallet that supports message and transaction signing.')
 const pair=existing||await generateKeyPair()
 const record=coin({...d,mint:await getAddressFromPublicKey(pair.publicKey),creator:account.address})
 const issued=Date.now(),message=await uploadMessage(record,issued)
 const proof=encode(new Uint8Array(await crypto.subtle.sign('Ed25519',pair.privateKey,message)))
 active(s,record.creator)
 const [out]=await feature.signMessage({account,message:message.slice()})
 active(s,record.creator)
 required(await verifyBytes(record.creator,out.signature,message),'The wallet message was not signed correctly.')
 const body=JSON.stringify({issued,record,image,signature:encode(out.signature),proof})
 required(body.length<64000,'Reduce the artwork size.')
 return {record,pair,image,body,issued}
}
export async function quote(d,call=rpc){
 const {value:accounts}=await call('getMultipleAccounts',[global,d.creator,d.mint,...tables],opts)
 required(accounts[0]?.owner===PUMP,'Pump configuration unavailable.')
 required(!accounts[2],'This mint already exists. Check Coins before continuing.')
 const balance=accounts[1]?.lamports||0
 required(Number.isSafeInteger(balance)&&balance>Number(d.buy),'The connected wallet needs SOL for the first buy, account rent and fees.')
 const config=raw(accounts[0])
 const args={...d,feeRecipient:addr(config.slice(41,73))}
 const lookup=Object.fromEntries(tables.map((a,i)=>[a,readTable(accounts[i+3])]).filter(([,list])=>list.length))
 const block=(await call('getLatestBlockhash',{commitment:'confirmed'})).value
 const buy=BigInt(d.buy)>0n,uri=asset(d.mint)
 const addresses=[d.creator]
 if(buy)addresses.push((await instructions(args,uri)).at(-1).accounts[5].address)
 const simulate=async min=>{
  const plan=await buildLaunch(args,uri,block,lookup,min)
  const {value:v}=await call('simulateTransaction',encode(plan.bytes),{...opts,sigVerify:false,accounts:{encoding:'base64',addresses}})
  if(v.err){
   const funds=/insufficient|rent/i.test(JSON.stringify(v.err)+v.logs?.join(' '))
   throw Error(funds?'Insufficient SOL for this launch and account rent. Reduce the first buy or fund the wallet.':'Pump simulation failed. No transaction sent. '+JSON.stringify(v.err).slice(0,130))
  }
  required(v.accounts?.[0]&&(!buy||v.accounts[1]),'Could not verify the simulation result.')
  const tokens=buy?u64(raw(v.accounts[1]),64):0n
  const total=balance-v.accounts[0].lamports
  required((!buy||tokens>=min)&&Number.isSafeInteger(total)&&total>=Number(d.buy),'Wallet balance changed. Refresh the estimate.')
  return {plan,total,tokens}
 }
 const first=await simulate(1n)
 const min=buy?(first.tokens*99n+99n)/100n:0n
 const result=buy?await simulate(min):first
 const fee=(await call('getFeeForMessage',encode(result.plan.message),{commitment:'confirmed'})).value
 required(Number.isSafeInteger(fee)&&result.total>=fee+Number(d.buy),'Unable to verify network fees. Refresh the estimate.')
 return {...result,fee,balance,min,block,created:Date.now()}
}
export async function signLaunch(s,active,entry,q,save){
 const d=entry.record
 const valid=async()=>{
  active(s,d.creator)
  required(Date.now()-q.created<45000&&(await rpc('getBlockHeight',{commitment:'confirmed'}))+8<q.block.lastValidBlockHeight,'The quote expired. Refresh and approve the new estimate.')
  active(s,d.creator)
 }
 await valid()
 const partial=await partiallySignTransaction([entry.pair],q.plan.tx)
 const feature=s.wallet.features['solana:signTransaction']
 required(feature,'Choose a wallet that can sign Solana v0 transactions.')
 const [out]=await feature.signTransaction({account:s.account,chain,transaction:new Uint8Array(getTransactionEncoder().encode(partial))})
 const signed=out.signedTransaction
 const sig=await verifySigned(q.plan,d.creator,signed)
 await verifySigned(q.plan,d.mint,signed)
 await valid()
 await save({...entry,sig,height:q.block.lastValidBlockHeight})
 active(s,d.creator)
 await send(signed,sig)
}
export async function status(entry){
 const value=(await rpc('getSignatureStatuses',[entry.sig],{searchTransactionHistory:true})).value[0]
 if(value?.err&&value.confirmationStatus==='finalized')return 'failed'
 if(value?.confirmationStatus==='finalized'&&!value.err)return 'done'
 if(!value&&await rpc('getBlockHeight',{commitment:'finalized'})>entry.height+24){
  const a=await rpc('getAccountInfo',entry.record.mint,{encoding:'base64',commitment:'finalized'})
  if(!a.value)return 'expired'
 }
 return 'pending'
}
export async function listings(records,call=rpc){
 const results=[]
 for(let i=0;i<records.length;i+=32){
  const batch=records.slice(i,i+32)
  const keys=await Promise.all(batch.map(async d=>[d.mint,await curveAddress(d.mint),await sharingAddress(d.mint)]))
  const {value}=await call('getMultipleAccounts',keys.flat(),{encoding:'jsonParsed',commitment:'finalized'})
  for(const [j,d] of batch.entries()){
   const [mint,bond,config]=value.slice(3*j,3*j+3)
   if(mint?.owner!=='TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb'||bond?.owner!==PUMP)continue
   const info=mint.data.parsed?.info
   const meta=info?.extensions?.find(x=>x.extension==='tokenMetadata')?.state
   if(!meta||meta.name!==d.name||meta.symbol!==d.symbol||meta.uri!==asset(d.mint)||meta.mint!==d.mint||info.decimals!==6)continue
   const b=raw(bond)
   if(b.length<81||encode(b.slice(0,8))!=='F7f4N2DYrGA='||addr(b.slice(49,81))!==(d.bps?keys[j][2]:d.creator))continue
   if(d.bps){
    if(config?.owner!==FEES)continue
    const data=raw(config)
    if(data[75]!==1||!splitData(d).slice(8).every((n,i)=>data[76+i]===n))continue
   }
   results.push({...d,supply:Number(info.supply)/1e6,curve:keys[j][1],config:keys[j][2],complete:Boolean(b[48]),spot:b[48]||!u64(b,8)?null:Number(u64(b,16))/Number(u64(b,8))/1000})
  }
 }
 return results
}

// The disposable mint only supplies an uninitialized account for unsigned simulation.
export async function previewCost(input,creator){
 const mint=await getAddressFromPublicKey((await generateKeyPair()).publicKey)
 const {balance,total,fee}=await quote(coin({...input,mint,creator}))
 return {balance,total,fee}
}
