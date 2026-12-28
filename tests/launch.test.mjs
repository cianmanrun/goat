import {test} from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,readFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import sharp from 'sharp'
import {generateKeyPair,getAddressFromPublicKey} from '@solana/kit'
import {asset,metadata,coin,digest,lamports} from '../market/coin-data.mjs'
import {authorize,listings} from '../client/launch.mjs'
import {instructions,buildLaunch,FEES,PUMP} from '../client/pump.mjs'
import {ownership} from '../client/proof.mjs'
import {clean} from '../market/core.mjs'
import {stageCoin} from '../pages/coin.mjs'

const owner=async key=>getAddressFromPublicKey(key.publicKey)
const key=await generateKeyPair(),creator=await owner(key)
const recipient=await owner(await generateKeyPair()),mint=await owner(await generateKeyPair())
const art=await sharp({create:{width:128,height:128,channels:3,background:'#111111'}}).jpeg().toBuffer()
const record={name:'Coin',symbol:'TEST',creator,mint,buy:'0',description:'',website:'',twitter:'',telegram:'',project:0,recipient:'',bps:0,imageHash:await digest(art)}
const sign=async(b,pair)=>Buffer.from(await crypto.subtle.sign('Ed25519',pair.privateKey,b))
const session={account:{address:creator},wallet:{features:{'solana:signTransaction':{},'solana:signMessage':{signMessage:async({message})=>[{signature:await sign(message,key)}]}}}}
test('exact buy units and recipient, URL, control and metadata constraints',()=>{
 assert.equal(lamports('0.000000001'),'1')
 assert.equal(lamports('0.1'),'100000000')
 for(const s of ['0.0000000001','0x2','1e-2','-1'])assert.throws(()=>lamports(s))
 for(const d of [{recipient},{project:1,bps:10100,recipient},{twitter:'https://x.com.evil.net'},{symbol:'<bad>'},{website:'javascript:alert(0)'},{name:'🙂'.repeat(9)}])assert.throws(()=>coin({...record,...d}))
})
test('0 buy sends no swap and optional support and first buy form one message',async()=>{
 const uri=asset(mint)
 assert.equal((await instructions(record,uri)).length,2)
 const d={...record,project:1,recipient,bps:2250,buy:'1000000'}
 const ix=await instructions(d,uri,75n)
 assert.deepEqual(ix.slice(1,4).map(v=>v.programAddress),[PUMP,FEES,FEES])
 assert.equal(Buffer.from(ix[3].data).readUInt16LE(44),7750)
 assert.equal(Buffer.from(ix[3].data).readUInt16LE(78),2250)
 assert.equal(Buffer.from(ix.at(-1).data).readBigUInt64LE(8),1000000n)
 assert.equal(Buffer.from(ix.at(-1).data).readBigUInt64LE(16),75n)
 const block={blockhash:creator,lastValidBlockHeight:354}
 const plan=await buildLaunch(record,uri,block,{})
 assert.equal(Object.keys(plan.tx.signatures).length,2)
 assert.ok(plan.bytes.length<=1232)
 assert.deepEqual(await listings([record],async()=>({value:[null,null,null]})),[])
})
test('signed publish request verifies both keys, artwork and project proof. Staged coins are not launches',async t=>{
 const dir=mkdtempSync(join(tmpdir(),'bidbrick-test-'))
 t.after(()=>rmSync(dir,{recursive:true,force:true}))
 const kp=await generateKeyPair()
 const d=clean('project',{recipient:await owner(kp),title:'Build this',category:'Games',summary:'A game for the web',scope:'A reproducible project for the test',work:'https://example.org',budget:17,duration:7,window:10,steps:[{share:100,goal:'A playable game'}]})
 const issued=Date.now(),v={uid:71,who:'actor71',nonce:crypto.randomUUID().replaceAll('-',''),issued}
 const log=[{id:4,t:'project',uid:v.uid,who:v.who,at:issued,d,binding:{issued,nonce:v.nonce,signature:(await sign(await ownership('project',d,v),kp)).toString('base64')}}]
 const launch=await authorize(session,()=>{},{...record,project:4,recipient:d.recipient,bps:10000},art.toString('base64'))
 const issue={number:6,body:launch.body,title:'[BidBrick/coin] $TEST',created_at:new Date().toISOString()}
 const stage=(change={},events=log)=>stageCoin({...issue,...change},events,dir)
 assert.ok((await stage({},[])).reason)
 assert.ok((await stage({body:issue.body.replace('10000','20000')})).reason)
 assert.ok((await stage({created_at:new Date(issued+2000000).toISOString()})).reason)
 assert.ok((await stage()).log)
 assert.ok((await stage({number:7})).reason)
 assert.deepEqual(JSON.parse(readFileSync(join(dir,'assets',launch.record.mint+'.json'))),metadata(launch.record))
 assert.equal(JSON.parse(readFileSync(join(dir,'launches.json'))).length,1)
})

test('test address stays separate from the official mint and rejects ambiguous records',async()=>{
 const {pointer}=await import('../market/live.mjs')
 const preview={version:1,revision:1,mint:'',testMint:mint,updatedAt:new Date().toISOString()}
 assert.equal(pointer(preview).mint,'')
 assert.throws(()=>pointer({...preview,mint:creator}))
 assert.throws(()=>pointer({...preview,testMint:'invalid'}))
})
