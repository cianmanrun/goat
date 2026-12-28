import {getProgramDerivedAddress,getBase58Encoder,getBase58Decoder,compileTransaction,createTransactionMessage,setTransactionMessageFeePayer,setTransactionMessageLifetimeUsingBlockhash,appendTransactionMessageInstructions,getTransactionEncoder,compressTransactionMessageUsingAddressLookupTables} from '@solana/kit'
import {findAssociatedTokenPda} from '@solana-program/token'

// SOL route from Pump public IDLs, matched against pump-sdk 4.3.2.
export const PUMP='6EF8rrecthR5Dkzon8Nwu78hRvfCKubJ14M5uBEwF6P', FEES='pfeeUxB6jkeY1Hxd7CsFCAjcbHA9rWtchMGdZ6VojVZ'
const system='11111111111111111111111111111111',token='TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb',ata='ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL'
const mayhem='MAyhSmzXzV1pTf7LsNkrNwkWKTo4ougAJ1PPg47MD4e',solVault='BwWK17cbHxwWBKZkUYvzxLcNQ1YVyaFezduWbtm2de6s',amm='pAMMBay6oceH9fJKBRHGP5D4bD4sWpmSwMn52FMfXEA'
const wsol='So11111111111111111111111111111111111111112',legacy='TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA'
export const tables=['Hyif6eWb8x88RVrvjPfabsgRYnwkVnyByEXTVTXbUcyP','DqBh5NxpfLZ8E3rdJCAaQKhe7Cpz68dChi82wqpaTcLp','7mFD2mUtRS65XstiSAvCJuYmdesZoQwCwRJhq1p3eRMe']
const key=x=>getBase58Encoder().encode(x), text=x=>new TextEncoder().encode(x)
const number=(n,size)=>Array.from({length:size},(_,i)=>Number((BigInt(n)>>BigInt(8*i))&255n))
const str=v=>[...number(text(v).length,4),...text(v)]
const pda=async(programAddress,label,...seeds)=>(await getProgramDerivedAddress({programAddress,seeds:[text(label),...seeds.map(key)]}))[0]
const associated=async(owner,mint,tokenProgram=token)=>(await findAssociatedTokenPda({owner,mint,tokenProgram}))[0]
export const curveAddress=mint=>pda(PUMP,'bonding-curve',mint)
export const sharingAddress=mint=>pda(FEES,'sharing-config',mint)
export const global='4wTV1YmiEkRvAtNtsSGPtUrqRYQMe5SKy2uB4Jjaxnjf',events='Ce6TQqeHC9p8KetsN6JsjHK7UTZk7nasjjnr7XxXp9F1'
const feeEvents='D6QxXDt6hhcCpto4HiZKkN2YQ2iZRF5R7S3caCHpUsML',ammEvents='GS4CU59F31iL7aR2Q8zVS8DRrcRnXX1yjQ66TqNVQnaR'
export function readTable(a){
 if(a?.owner!=='AddressLookupTab1e1111111111111111111111111')return []
 const bytes=Uint8Array.from(atob(a.data[0]),c=>c.charCodeAt(0))
 if(bytes[0]!==1||!bytes.slice(4,12).every(x=>x===255)||(bytes.length-56)%32)return []
 return Array.from({length:(bytes.length-56)/32},(_,i)=>getBase58Decoder().decode(bytes.slice(56+32*i,88+32*i)))
}
export function createData(d,uri){
 return Uint8Array.from([214,144,76,236,95,139,49,180,...str(d.name),...str(d.symbol),...str(uri),...key(d.creator),...number(0,11)])
}
export function splitData(d){
 const shares=d.bps===10000?[]:[[d.creator,10000-d.bps]]
 shares.push([d.recipient,d.bps])
 return Uint8Array.from([189,13,136,99,187,164,237,35,...number(shares.length,4),...shares.flatMap(([a,n])=>[...key(a),...number(n,2)])])
}
export async function instructions(d,uri,min=1n){
 const {mint,creator:user}=d,curve=await curveAddress(mint),vault=await associated(curve,mint)
 const ix=(programAddress,keys,write,data)=>({programAddress,accounts:keys.map((address,i)=>({address,role:(write.includes(i)?1:0)+(address===mint||address===user?2:0)})),data:Uint8Array.from(data)})
 const out=[ix('ComputeBudget111111111111111111111111111111',[],[],[2,...number(900000,4)]),
  ix(PUMP,[mint,'TSLvdd1pWpHVjahSpsvCXUbgwsL3JAcvokwaKt1eokM',curve,vault,global,user,system,token,ata,mayhem,'13ec7XdrjF3h3YcqBTFDSReRcUFwbCnJaAQspM4j6DDJ',solVault,await pda(mayhem,'mayhem-state',mint),await associated(solVault,mint),events,PUMP],[0,2,3,5,9,11,12,13],createData(d,uri))]
 let feeOwner=user
 if(d.bps){
  feeOwner=await sharingAddress(mint)
  const authority=await pda(amm,'creator_vault',feeOwner)
  out.push(ix(FEES,[feeEvents,FEES,user,global,mint,feeOwner,system,curve,PUMP,events,FEES,amm,ammEvents],[2,5,7],[195,78,86,76,111,52,251,213]))
  out.push(ix(FEES,[feeEvents,FEES,user,global,mint,feeOwner,curve,await pda(PUMP,'creator-vault',feeOwner),system,PUMP,events,amm,ammEvents,wsol,legacy,ata,authority,await associated(authority,wsol,legacy),user],[5,7,16,17,18],splitData(d)))
 }
 if(BigInt(d.buy)>0n){
  const account=await associated(user,mint)
  out.push(ix(ata,[user,account,user,mint,system,token],[0,1],[1]))
  out.push(ix(PUMP,[global,d.feeRecipient||'2aSWZ3QXsNLVVBr1UB1HxSw7sqMRR2pv2qa5ohsTi5Gp',mint,curve,vault,account,user,system,token,await pda(PUMP,'creator-vault',feeOwner),events,PUMP,'Hq2wp8uJ9jCPsYgNHex8RtqdvMPfVGoYwjvF1ATiwn2Y',await pda(PUMP,'user_volume_accumulator',user),'8Wf5TiAheLUqBrKXeYg2JtAFFMWtKdG2BSFgqUcPVwTt',FEES,await pda(PUMP,'bonding-curve-v2',mint),'5YxQFdt3Tr9zJLvkFccqXVUwhdTWJQc1fFg2YPbxvxeD'],[1,3,4,5,6,9,13,17],[56,252,116,8,158,223,205,95,...number(d.buy,8),...number(min,8),1,0]))
 }
 return out
}
export async function buildLaunch(d,uri,block,lookups,min){
 let m=createTransactionMessage({version:0})
 m=setTransactionMessageFeePayer(d.creator,m)
 m=setTransactionMessageLifetimeUsingBlockhash({...block,lastValidBlockHeight:BigInt(block.lastValidBlockHeight)},m)
 m=appendTransactionMessageInstructions(await instructions(d,uri,min),m)
 const candidates=[{},...Object.entries(lookups).map(([k,v])=>({[k]:v}))]
 let best
 for(const t of candidates){
  const tx=compileTransaction(compressTransactionMessageUsingAddressLookupTables(m,t))
  const bytes=new Uint8Array(getTransactionEncoder().encode(tx))
  if(!best||bytes.length<best.bytes.length)best={bytes,message:new Uint8Array(tx.messageBytes),tx}
 }
 if(best.bytes.length>1232)throw Error('No active address table fits this launch. Retry when the network is available.')
 return best
}
