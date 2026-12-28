// Manual operations check. No signing, public issues or ledger entries.
import {readFileSync,writeFileSync} from 'node:fs'
import {mainnet,SPL} from './solana.mjs'
import {pointer} from '../market/live.mjs'
import {USDC,replay} from '../market/core.mjs'
import assert from 'node:assert/strict'
const ledger=replay(JSON.parse(readFileSync('records/market.json')))
assert.equal(ledger.rejected.length,0)
const ca=pointer(JSON.parse(readFileSync('records/token.json')))
const slot=await mainnet(async call=>{
 const {context,value}=await call('getMultipleAccounts',[USDC],{encoding:'jsonParsed',commitment:'finalized'})
 assert.equal(value[0].owner,SPL)
 assert.equal(value[0].data.parsed.type,'mint')
 assert.equal(value[0].data.parsed.info.decimals,6)
 return context.slot
})
const check={at:new Date().toISOString(),slot,revision:ca.revision,records:ledger.log.length,run:process.env.GITHUB_RUN_ID}
console.log(check)
writeFileSync('records/health.json',JSON.stringify(check)+'\n')
