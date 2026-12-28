import {getBase58Encoder} from '@solana/kit'
const bytes=s=>new TextEncoder().encode(s)
export const accountOf=(t,d)=>t==='project'?d.recipient:d.payer
export async function verifyBytes(address,signature,message){
 const key=await crypto.subtle.importKey('raw',getBase58Encoder().encode(address),'Ed25519',false,['verify'])
 return crypto.subtle.verify('Ed25519',key,signature,message)
}
export async function ownership(t,d,{uid,who,issued,nonce}){
 const digest=await crypto.subtle.digest('SHA-256',bytes(JSON.stringify(d)))
 const hash=Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,'0')).join('')
 return bytes([
  'BidBrick wallet ownership | https://cianmanrun.github.io/goat/',
  'This message cannot authorize a transfer.',
  'GitHub: @'+who.toLowerCase()+' ('+uid+')',
  'Wallet: '+accountOf(t,d),
  t==='project'?'Publish project | '+d.budget+' USDC requested':'Offer '+d.amount+' USDC on project #'+d.project,
  'Record SHA-256: '+hash,
  'Issued: '+new Date(issued).toISOString(),
  'Expires: '+new Date(issued+1800000).toISOString(),
  'Nonce: '+nonce,
 ].join('\n'))
}
export async function checkProof(event,proof){
 const {t,d,uid,who,at}=event
 if(!proof||!Number.isSafeInteger(proof.issued)||at<proof.issued-60000||at>proof.issued+1800000||
   typeof proof.nonce!=='string'||!/^[a-f0-9]{32}$/.test(proof.nonce)||typeof proof.signature!=='string'||!/^[a-zA-Z0-9+/]{86}==$/.test(proof.signature))throw Error('Missing or expired proof')
 const {issued,nonce,signature}=proof
 const message=await ownership(t,d,{issued,nonce,who,uid})
 const sig=Uint8Array.from(atob(signature),c=>c.charCodeAt(0))
 if(btoa(String.fromCharCode(...sig))!==signature||!(await verifyBytes(accountOf(t,d),sig,message)))throw Error('Invalid ownership proof')
 return {issued,nonce,signature}
}
