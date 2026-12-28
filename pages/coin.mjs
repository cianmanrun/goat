import {readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs'
import sharp from 'sharp'
import {checkProof,verifyBytes} from '../client/proof.mjs'
import {replay} from '../market/core.mjs'
import {coin,required,eligible,digest,uploadMessage,metadata} from '../market/coin-data.mjs'

export async function stageCoin(issue,log,folder='records'){
 let d,jpeg
 try{
  const {issued,record,image,signature,proof}=JSON.parse(issue.body.trim().replace(/^```json\s*|\s*```$/g,''))
  d=coin(record)
  const at=Date.parse(issue.created_at)
  required(Number.isSafeInteger(issued)&&at>=issued-60000&&at<=issued+1800000,'Upload authorization expired.')
  required(issue.title==='[BidBrick/coin] $'+d.symbol,'Wrong issue title.')
  const msg=await uploadMessage(d,issued)
  for(const [key,sig] of [[d.creator,signature],[d.mint,proof]])required(await verifyBytes(key,Buffer.from(sig,'base64'),msg),'Invalid proof.')
  if(d.project){
   const p=replay(log).projects.get(d.project)
   required(eligible(p)&&p.d.recipient===d.recipient,'Project unavailable.')
   await checkProof(p,p.binding)
  }
  const buf=Buffer.from(image,'base64')
  required(buf.length<=38500&&buf[0]===255&&buf[1]===216&&await digest(buf)===d.imageHash,'Invalid image.')
  const img=sharp(buf,{limitInputPixels:512*512,failOn:'warning'})
  const info=await img.metadata()
  required(info.format==='jpeg'&&info.width===info.height&&info.width>=128&&info.width<=512,'Use a square JPEG.')
  jpeg=await img.jpeg({quality:92}).toBuffer()
 }catch{return {reason:'Invalid coin data, image, recipient or expired wallet signature. Review and resubmit from Launch.'}}
 const file=folder+'/launches.json',index=existsSync(file)?JSON.parse(readFileSync(file)):[]
 const found=index.find(c=>c.mint===d.mint)
 if(found)return found.issue===issue.number?{log,mint:d.mint,project:d.project}:{reason:'Mint already registered.'}
 mkdirSync(folder+'/assets',{recursive:true})
 const path=folder+'/assets/'+d.mint
 writeFileSync(path+'.jpg',jpeg)
 writeFileSync(path+'.json',JSON.stringify(metadata(d))+'\n')
 index.unshift({...d,issue:issue.number,at:Date.parse(issue.created_at),art:await digest(jpeg)})
 writeFileSync(file,JSON.stringify(index)+'\n')
 return {log,mint:d.mint,project:d.project}
}
