import {isAddress,isOffCurveAddress} from '@solana/addresses'
import {USDC,invoice} from '../market/core.mjs'
const MAIN='5eykt4UsFv8P8NJdTREpY1vzqKqZKvdpKuc147dw2N9d'
export const SPL='TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA'
export const MEMO='MemoSq4gqABAXKb96qnH8TysNcWxMyWCqXgDLGmfcHr'
const SYSTEM='11111111111111111111111111111111'
const options={encoding:'jsonParsed',commitment:'finalized'}
export class Invalid extends Error {}
function requireThat(ok,message){if(!ok)throw new Invalid(message)}
export async function mainnet(read){
 for(const host of [process.env.SOLANA_RPC_URL,'https://api.mainnet-beta.solana.com','https://solana-rpc.publicnode.com'].filter(Boolean)){
  if(!host.startsWith('https://'))continue
  try{
   async function call(method,...params){
    const res=await fetch(host,{method:'POST',redirect:'error',headers:{'Content-Type':'application/json'},body:JSON.stringify({jsonrpc:'2.0',id:1,method,params}),signal:AbortSignal.timeout(7500)})
    if(!res.ok)throw Error()
    const r=await res.json()
    if(r.error||r.id!==1||r.result==null)throw Error()
    return r.result
   }
   if(await call('getGenesisHash')!==MAIN)continue
   return await read(call)
  }catch(e){if(e instanceof Invalid)throw e}
 }
 throw new Invalid('Finalized mainnet data unavailable. Wait for finality and retry this record. Never pay twice.')
}
export function verifyTransfer(tx,p,e){
 const {payer,recipient,raw,memo}=invoice(p)
 const {meta,slot,blockTime,transaction}=tx
 requireThat(meta?.err===null&&transaction?.signatures?.[0]===e.d.sig,'Transaction failed or signature mismatch.')
 requireThat(Number.isSafeInteger(slot)&&slot>0&&Number.isSafeInteger(blockTime)&&blockTime>=Math.floor(p.approvedAt/1000)&&blockTime<=Math.floor(e.at/1000)+30,'Transaction time does not match the approved milestone.')
 const {accountKeys:keys,instructions:ix}=transaction.message
 requireThat(keys.some(k=>k.pubkey===payer&&k.signer),'Missing sponsor wallet signature.')
 const matches=ix.filter((a,i)=>i>0&&ix[i-1].programId===MEMO&&ix[i-1].parsed===memo&&a.programId===SPL&&['transfer','transferChecked'].includes(a.parsed?.type))
 requireThat(matches.length===1,'Expected one direct USDC transfer immediately after the exact milestone memo.')
 const {type,info}=matches[0].parsed
 const checked=type==='transferChecked'
 requireThat(info.authority===payer&&(!checked||info.mint===USDC&&info.tokenAmount?.decimals===6)&&(checked?info.tokenAmount.amount:info.amount)===String(raw),'Incorrect transfer authority, mint or USDC amount.')
 const balances=[meta.preTokenBalances,meta.postTokenBalances]
 const funds=(rows,owner,address)=>{
  const entries=rows.filter(x=>x.owner===owner&&x.mint===USDC&&(!address||keys[x.accountIndex]?.pubkey===address))
  return entries.reduce((n,x)=>{
   requireThat(x.uiTokenAmount.decimals===6&&x.programId===SPL,'Unexpected token balance metadata.')
   return n+BigInt(x.uiTokenAmount.amount)
  },0n)
 }
 function delta(owner,address){return funds(balances[1],owner,address)-funds(balances[0],owner,address)}
 requireThat(delta(payer,info.source)===-raw&&delta(recipient,info.destination)===raw&&delta(payer)===-raw&&delta(recipient)===raw,'The two wallets must show the exact USDC debit and credit.')
 return {slot,blockTime}
}
export async function validate(e,p,rpc=mainnet){
 if(e.t==='payment'){
  e.chain=await rpc(async call=>verifyTransfer(await call('getTransaction',e.d.sig,{...options,maxSupportedTransactionVersion:0}),p,e))
 }else if(e.t==='offer'||e.t==='project'){
  const wallet=e.t==='project'?e.d.recipient:e.d.payer
  requireThat(isAddress(wallet)&&!isOffCurveAddress(wallet)&&wallet!==SYSTEM,'Use a standard Solana owner wallet.')
  await rpc(async call=>{
   const result=await call('getMultipleAccounts',e.d.mint?[wallet,e.d.mint]:[wallet],options)
   const [owner,mint]=result.value
   requireThat(owner===null||owner?.owner===SYSTEM&&!owner.executable&&owner.space===0,'Use a standard Solana wallet, not a program or a token account.')
   if(e.d.mint){
    const token=mint?.data?.parsed
    requireThat([SPL,'TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb'].includes(mint?.owner)&&token?.type==='mint'&&token.info.isInitialized,'Community mint is not initialized on Solana mainnet.')
   }
  })
 }
}
