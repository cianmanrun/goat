import {test} from 'node:test'
import assert from 'node:assert/strict'
import {saveDraft,loadDraft,clearDraft,saveReceipt,receipts,validReceipt,watchList,toggleWatch,filterCoins} from '../market/desk.mjs'

const store=new Map()
Object.defineProperty(globalThis,'localStorage',{value:{
 setItem:(k,v)=>store.set(k,v),getItem:k=>store.get(k),removeItem:k=>store.delete(k)
},configurable:true})
const mint='So11111111111111111111111111111111111111112',creator='11111111111111111111111111111112'
const first={mint,creator,symbol:'BUILD',project:3,bps:3000,name:'Build',buy:'0'}
const second={...first,mint:creator,creator:mint,project:0,bps:0,pool:{marketCap:23,volume:{h24:6}}}
test('public receipt exports only identifiers and amounts, never the locally held signer',()=>{
 const sig='1'.repeat(63)+'7'
 const r=saveReceipt({record:{...first,private:'secret'},pair:{privateKey:'secret'},image:'secret',sig})
 assert.deepEqual(Object.keys(r).sort(),['bps','buy','creator','mint','project','sig','symbol'])
 assert.ok(validReceipt(r))
 assert.ok(!validReceipt({...r,sig:'bad'}))
 saveReceipt({record:first,sig})
 assert.deepEqual(receipts(),[r])
})
test('unsigned drafts stay separate across launch entry points',()=>{
 const fields={namedItem:k=>({value:k})}
 saveDraft(0,fields,3,'YWJj')
 assert.equal(loadDraft(0).data.description,'description')
 assert.equal(loadDraft(0).project,3)
 assert.equal(loadDraft(3),null)
 clearDraft(0)
 assert.equal(loadDraft(0),null)
})
test('exact wallet and project filters, saved mints, and comparable USD sorting',()=>{
 const rows=[first,second]
 assert.deepEqual(filterCoins(rows,{group:'mine'}),[])
 assert.deepEqual(filterCoins(rows,{group:'mine',creator}),[first])
 assert.deepEqual(filterCoins(rows,{project:3}),[first])
 assert.deepEqual(filterCoins(rows,{text:'#3',group:'solo'}),[])
 assert.equal(toggleWatch(mint),true)
 assert.deepEqual(filterCoins(rows,{group:'saved',watch:watchList()}),[first])
 assert.equal(toggleWatch(mint),false)
 for(const order of ['cap','volume'])assert.deepEqual(filterCoins(rows,{order}),[second,first])
 assert.deepEqual(filterCoins(rows,{order:'share'}),[first,second])
 assert.deepEqual(rows,[first,second])
})
