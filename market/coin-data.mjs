import {base58,state} from './core.mjs'
import {settings} from './config.mjs'
export const root='https://raw.githubusercontent.com/'+settings.repo+'/market-data/'
export const asset=(mint,suffix='json')=>root+'assets/'+base58(mint,32)+'.'+suffix
const bytes=s=>new TextEncoder().encode(s)
export const digest=async b=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),n=>n.toString(16).padStart(2,'0')).join('')
export const eligible=p=>p?.binding&&state(p)==='Open'
export function required(ok,reason){if(!ok)throw Error(reason)}
export function lamports(sol){
 required(/^(0|[1-9][0-9]{0,6})(\.\d{1,9})?$/.test(sol),'Use a SOL amount with at most nine decimals, or zero.')
 const [whole,fraction='']=sol.split('.')
 const n=BigInt(whole)*1000000000n+BigInt(fraction.padEnd(9,'0'))
 required(n<=BigInt(Number.MAX_SAFE_INTEGER),'Amount exceeds exact balance precision.')
 return String(n)
}
export function coin(x){
 const {mint,creator,name,symbol,description,website,twitter,telegram,project,recipient,bps,buy,imageHash}=x
 for(const v of [name,symbol,description,website,twitter,telegram])required(typeof v==='string'&&v.trim()===v&&!/[\u0000-\u0009\u000b-\u001f\u202a-\u202e\u2066-\u2069]/u.test(v),'Remove invisible control characters and extra whitespace.')
 required(name&&!name.includes('\n')&&bytes(name).length<=32,'Enter a name up to 32 UTF-8 bytes.')
 required(/^[A-Z0-9_]{1,10}$/.test(symbol),'Ticker must have 1–10 letters, digits or underscores.')
 required(description.length<=500,'The description is too long.')
 for(const [v,hosts] of [[website],[twitter,['x.com','www.x.com','twitter.com']],[telegram,['t.me']]]){
  if(!v)continue
  const u=new URL(v)
  required(v.length<=200&&u.protocol==='https:'&&!u.username&&!u.password&&(!hosts||hosts.includes(u.hostname)),'Check the HTTPS links and social domains.')
 }
 for(const a of [mint,creator])required(base58(a,32)===a,'Invalid address.')
 required(mint!==creator&&typeof buy==='string'&&/^(0|[1-9]\d{0,15})$/.test(buy)&&Number.isSafeInteger(Number(buy)),'Invalid launch amount or mint.')
 required(Number.isSafeInteger(project)&&project>=0&&Number.isInteger(bps)&&bps<=10000&&bps>=0,'Invalid fee allocation.')
 if(project)required(bps>0&&base58(recipient,32)===recipient&&recipient!==creator&&recipient!==mint,'Select a different verified recipient and set a positive fee share.')
 else required(!bps&&recipient==='','Choose a project before allocating fees.')
 required(typeof imageHash==='string'&&/^[a-f0-9]{64}$/.test(imageHash),'Missing artwork digest.')
 return {mint,creator,name,symbol,description,website,twitter,telegram,project,recipient,bps,buy,imageHash}
}
export async function uploadMessage(d,issued){
 return bytes(['BidBrick / '+settings.repo+' / public coin metadata','This does not authorize a transaction.',
  'Name: '+d.name+' ($'+d.symbol+')','Creator: '+d.creator,'Mint: '+d.mint,'Project: '+(d.project||'none'),
  'Share: '+d.bps+' bps to '+(d.recipient||'none'),'First buy (lamports): '+d.buy,
  'Record SHA-256: '+await digest(bytes(JSON.stringify(coin(d)))),'Issued: '+new Date(issued).toISOString()].join('\n'))
}
export function metadata(d){
 const m={name:d.name,symbol:d.symbol,description:d.description,image:asset(d.mint,'jpg'),showName:true,createdOn:'https://cianmanrun.github.io/goat/'}
 for(const k of ['website','twitter','telegram'])if(d[k])m[k]=d[k]
 return m
}
