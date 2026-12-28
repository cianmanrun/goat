import {readFileSync,writeFileSync} from 'node:fs'
import {fromIssue,replay} from '../market/core.mjs'
const issue=JSON.parse(readFileSync(process.env.GITHUB_EVENT_PATH)).issue
const file='records/market.json'
const data=JSON.parse(readFileSync(file))
const event=fromIssue(issue)
if(data.some(x=>x.id===event.id))process.exit(0)
const after=replay([...data,event])
if(after.rejected.length)throw Error('Record not accepted. Check author, timing and lifecycle rules.')
writeFileSync(file,JSON.stringify(after.log)+'\n')
