import test from 'node:test'
import assert from 'node:assert/strict'
import {replay,days,state,fromIssue,amountDue,clean} from '../market/core.mjs'
const now=Date.now()
const project={recipient:'1'.repeat(31)+'3',title:'Test project',category:'Games',summary:'Make a test game.',scope:'Implement and test a browser game',work:'https://example.org/',budget:400,duration:3,window:3,steps:[{goal:'Pass tests',share:100}]}
const offer={payer:'1'.repeat(31)+'4',community:'Sponsor',mint:'1'.repeat(31)+'2',proof:'https://example.org/',amount:399,terms:'Provide all of the artwork',valid:7}
const sig='1'.repeat(63)+'2'
const e=(id,t,uid,d={},at=now)=>({id,t,uid,chain:t==='payment'?{slot:123,blockTime:Math.floor(at/1000)}:undefined,who:'actor'+uid,d:{project:1,step:1,note:'A public explanation.',...d},at})
const first=e(1,'project',1,project),second=e(2,'offer',2,offer),pick=e(3,'select',1,{offer:2})
const pair=[first,second,pick]
const delivery={delivery:'https://example.org/demo'}
const records=[...pair,e(4,'submit',1,delivery),e(5,'revise',2,{submission:4}),e(6,'submit',1,delivery),e(7,'approve',2,{submission:6}),e(8,'payment',2,{sig}),e(9,'confirm',1,{payment:8})]
const run=a=>replay(a).projects.get(1)
test('public issue uses opening event identity, rejects malformed or spoofed records',()=>{
 const body='~~~json\n'+JSON.stringify({reverseICO:1,t:'project',d:{...project,uid:99}})+'\n~~~'
 const i={title:'[RIC/project] Test',user:{type:'User',id:1,login:'actor1'},body:body.replaceAll('~',String.fromCharCode(96)),created_at:new Date(now).toISOString(),number:1}
 assert.equal(fromIssue(i).uid,1)
 const current={...i,title:'[BidBrick/project] Test',body:i.body.replace('reverseICO','bidbrick')}
 assert.deepEqual(fromIssue(current),fromIssue(i))
 assert.throws(()=>fromIssue({...current,title:i.title}))
 assert.equal(fromIssue(i).d.uid,undefined)
 for(const mod of [{body:''},{user:{type:'Bot'}},{title:'test'},{pull_request:{}}])assert.throws(()=>fromIssue({...i,...mod}))
})
test('milestones and external links are validated',()=>{
 for(const mod of [{budget:1.2},{steps:[]},{steps:[{goal:'Demo!',share:95}]},{work:'javascript:alert(1)'},{work:'https://example.net@example.org'},{duration:-1}])assert.throws(()=>clean('project',{...project,...mod}))
 assert.throws(()=>clean('offer',{...offer,project:1,mint:'XYZ'}))
})
test('only the builder can choose and only the sponsor can review',()=>{
 for(const [idx,uid] of [[1,1],[2,2],[3,2],[4,1],[6,3],[7,1],[8,2]]){
 const event={...records[idx],uid}
 assert.equal(replay([...records.slice(0,idx),event]).rejected.length,1)
 }
})
test('sequence, revision, acceptance, payment and receipt',()=>{
 const x=replay(records.slice().reverse())
 assert.deepEqual(x.rejected,[])
 assert.equal(state(x.projects.get(1)),'Completed')
 assert.equal(replay([...records.slice(0,6),e(7,'approve',2,{submission:4})]).rejected.length,1)
 assert.equal(replay([...records.slice(0,8),e(9,'confirm',1,{payment:7})]).rejected.length,1)
 assert.equal(replay([...records,e(10,'exit',1)]).rejected.length,1)
})
test('expired bids, withdrawals and reopening',()=>{
 assert.equal(state(run([first]),now+4*days),'Expired')
 assert.equal(replay([first,{...second,at:now+3*days}]).rejected.length,1)
 assert.equal(replay([first,second,{...pick,at:now+8*days}]).rejected.length,1)
 assert.equal(replay([first,second,e(3,'withdraw',2,{offer:2}),{...pick,id:4}]).rejected.length,1)
 assert.equal(state(run([first,e(2,'extend',1,{window:10},now+4*days)]),now+5*days),'Open')
 assert.equal(state(run([first,e(2,'cancel',1)])),'Closed')
 assert.equal(state(run([...pair,e(4,'exit',2)])),'Stopped')
})
test('several communities compete, lower offer wins, duplicate bidders refused',()=>{
 const x=replay([first,second,e(3,'offer',3,{...offer,amount:500}),e(4,'offer',3,offer),{...pick,id:5}])
 assert.equal(x.projects.get(1).offers.length,2)
 assert.equal(x.rejected.length,1)
 assert.equal(amountDue(x.projects.get(1)),399)
})
test('multi-stage terms and duplicate receipts',()=>{
 const a=[e(1,'project',1,{...project,steps:[{goal:'First demo',share:25},{goal:'Ship it!',share:75}]}),...records.slice(1)]
 assert.equal(run(a).stage,1)
 assert.equal(amountDue(run(a)),299.25)
 const x=replay([...a,e(10,'submit',1,{...delivery,step:2}),e(11,'approve',2,{submission:10,step:2}),e(12,'payment',2,{sig,step:2})])
 assert.equal(x.rejected.length,1)
 assert.equal(state(x.projects.get(1)),'Awaiting payment')
})
test('flagging a payment never generates another invoice',()=>{
 const earlier=records.slice(0,8)
 const flag=e(9,'dispute',1,{payment:8})
 assert.equal(replay([...earlier,{...flag,uid:2}]).rejected.length,1)
 const a=[...earlier,flag,e(10,'payment',2,{sig:'1'.repeat(63)+'3'}),e(11,'confirm',1,{payment:8})]
 assert.equal(state(run(a)),'Completed')
 assert.equal(run(a).history.filter(e=>e.t==='payment').length,1)
})
