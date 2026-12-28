import test from 'node:test'
import assert from 'node:assert/strict'
import {drafts,draftFor,matchDrafts,seed} from '../market/briefs.mjs'
import {clean,replay} from '../market/core.mjs'

test('each draft seeds a valid proposal without inventing a builder, sponsor or funding',()=>{
 assert.equal(new Set(drafts.map(d=>d.slug)).size,drafts.length)
 for(const d of drafts){
  assert.equal(draftFor(d.slug),d)
  const form=seed(d)
  assert.equal(form.recipient,undefined)
  assert.equal(form.work,undefined)
  assert.throws(()=>clean('project',form))
  const checked=clean('project',{...form,recipient:'1'.repeat(31)+'3',work:'https://example.org'})
  assert.equal(checked.steps.length,3)
  assert.equal(checked.steps.reduce((s,m)=>s+m.share,0),100)
  form.steps[0].goal='Local edit'
  assert.notEqual(seed(d).steps[0].goal,form.steps[0].goal)
 }
 assert.equal(replay([]).log.length,0)
})
test('drafts never appear under funded or live proposal filters',()=>{
 for(const stage of ['Open','Completed','Review','Building'])assert.equal(matchDrafts('','',stage,0).length,0)
 assert.equal(matchDrafts('treasury','Analytics','Draft',0)[0].slug,'treasury-tape')
 assert.equal(matchDrafts('','Creative','',0).length,1)
 const sorted=matchDrafts('','','Draft',2)
 assert.ok(sorted.every((d,i)=>i===0||d.budget<=sorted[i-1].budget))
})
