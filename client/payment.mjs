import {address,createNoopSigner,compileTransaction,createTransactionMessage,setTransactionMessageFeePayer,setTransactionMessageLifetimeUsingBlockhash,appendTransactionMessageInstructions,getTransactionEncoder,getTransactionDecoder,getBase58Decoder} from '@solana/kit'
import {getCreateAssociatedTokenIdempotentInstruction,getTransferCheckedInstruction,findAssociatedTokenPda,TOKEN_PROGRAM_ADDRESS} from '@solana-program/token'
import {getAddMemoInstruction,LEGACY_MEMO_PROGRAM_ADDRESS_V3} from '@solana-program/memo'
import {verifyBytes} from './proof.mjs'
import {USDC} from '../market/core.mjs'
export const chain='solana:mainnet'
const genesis='5eykt4UsFv8P8NJdTREpY1vzqKqZKvdpKuc147dw2N9d'
const endpoints=['https://solana-rpc.publicnode.com','https://api.mainnet-beta.solana.com']
const encode=x=>btoa(String.fromCharCode(...x))
const opts={commitment:'confirmed'}
export async function rpc(method,...params){
 for(const url of endpoints){
  try{
   async function call(name,args){
    const r=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({jsonrpc:'2.0',id:1,method:name,params:args}),redirect:'error',signal:AbortSignal.timeout(7500)})
    if(!r.ok)throw Error()
    const v=await r.json()
    if(v.error||v.id!==1||v.result==null)throw Error()
    return v.result
   }
   if(!known.has(url)){
    if(await call('getGenesisHash',[])!==genesis)continue
    known.add(url)
   }
   return await call(method,params)
  }catch{
   if(method==='sendTransaction')throw Error('Broadcast uncertain. Check the saved signature before taking further action.')
  }
 }
 throw Error('Solana mainnet is unavailable. Please retry later.')
}
const known=new Set()
export const ata=async owner=>(await findAssociatedTokenPda({owner:address(owner),mint:address(USDC),tokenProgram:TOKEN_PROGRAM_ADDRESS}))[0]
export async function buildTransfer(bill,block,create){
 const user=createNoopSigner(address(bill.payer))
 const source=await ata(bill.payer),destination=await ata(bill.recipient)
 const mint=address(USDC),owner=address(bill.recipient)
 const instructions=[]
 if(create)instructions.push(getCreateAssociatedTokenIdempotentInstruction({payer:user,ata:destination,owner,mint}))
 instructions.push(getAddMemoInstruction({memo:bill.memo},{programAddress:LEGACY_MEMO_PROGRAM_ADDRESS_V3}),getTransferCheckedInstruction({source,mint,destination,authority:user,amount:bill.raw,decimals:6}))
 let m=createTransactionMessage({version:'legacy'})
 m=setTransactionMessageFeePayer(user.address,m)
 m=setTransactionMessageLifetimeUsingBlockhash({...block,lastValidBlockHeight:BigInt(block.lastValidBlockHeight)},m)
 const tx=compileTransaction(appendTransactionMessageInstructions(instructions,m))
 return {bytes:new Uint8Array(getTransactionEncoder().encode(tx)),message:new Uint8Array(tx.messageBytes)}
}
export async function verifySigned(plan,payer,bytes){
 const tx=getTransactionDecoder().decode(bytes)
 const sig=tx.signatures[payer]
 if(!sig||tx.messageBytes.length!==plan.message.length||!tx.messageBytes.every((x,i)=>x===plan.message[i])||!await verifyBytes(payer,sig,tx.messageBytes))throw Error('The signed transaction changed or has the wrong signer. Nothing broadcast by BidBrick.')
 return getBase58Decoder().decode(sig)
}
export async function duplicate(bill){
 const history=await rpc('getSignaturesForAddress',bill.payer,{limit:100,commitment:'confirmed'})
 return history.find(x=>!x.err&&x.memo?.includes(bill.memo))?.signature
}
export async function prepare(bill){
 const source=await ata(bill.payer),destination=await ata(bill.recipient)
 const {value:[payer,src,dest]}=await rpc('getMultipleAccounts',[bill.payer,source,destination],{...opts,encoding:'jsonParsed'})
 function matches(a,owner){
  const i=a?.data?.parsed?.info
  return a?.owner===TOKEN_PROGRAM_ADDRESS&&i?.mint===USDC&&i.owner===owner&&i.state==='initialized'&&i.tokenAmount.decimals===6
 }
 if(!matches(src,bill.payer)||BigInt(src.data.parsed.info.tokenAmount.amount)<bill.raw)throw Error('Insufficient spendable USDC in the sponsor’s main Solana token account.')
 if(dest&&!matches(dest,bill.recipient))throw Error('Recipient USDC account is unavailable. Stop and check with the builder.')
 const rent=dest?0:await rpc('getMinimumBalanceForRentExemption',165,opts)
 const {value:block}=await rpc('getLatestBlockhash',opts)
 const plan=await buildTransfer(bill,block,!dest)
 const {value:fee}=await rpc('getFeeForMessage',encode(plan.message),opts)
 if(!Number.isSafeInteger(fee)||!Number.isSafeInteger(rent)||!payer||payer.lamports<rent+fee)throw Error('Cannot cover or verify network fees and account creation costs in SOL.')
 const {value:sim}=await rpc('simulateTransaction',encode(plan.bytes),{...opts,encoding:'base64',sigVerify:false})
 if(sim.err)throw Error('Payment simulation failed. No payment requested.')
 return {...plan,fee,rent,limit:block.lastValidBlockHeight}
}
export async function send(bytes,expected){
 const sig=await rpc('sendTransaction',encode(bytes),{encoding:'base64',preflightCommitment:'confirmed',skipPreflight:false,maxRetries:2})
 if(sig!==expected)throw Error('Unexpected network response. Check the saved signature before continuing.')
}
