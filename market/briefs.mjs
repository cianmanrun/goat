// Editorial starting points. Never insert these into the public event log.
export const drafts=[
 {
  slug:'treasury-tape',title:'Treasury Tape',category:'Analytics',budget:1800,duration:21,window:10,
  summary:'Turn a community wallet into a weekly statement that every holder can check.',
  scope:'Build a read-only report for one public Solana treasury. Separate SOL transfers, USDC transfers and network fees. Show opening and closing balances, and label any unexplained change instead of guessing a recipient. Each line links to the original transaction.\n\nThe community chooses the treasury address and reporting week. Deliver a public page, a CSV export and instructions for running the next report. No wallet connection or signing.',
  steps:[[25,'Reconcile a full UTC week against the opening and closing balances of a public wallet.'],[45,'Ship a mobile statement with transaction links, fee totals and explicit gaps in the data.'],[30,'Reproduce the same week from a clean install and match the CSV totals to the page.']],
  art:['           ▄▄    ','     ┌──┐  ██ ▄▄ ','  ▄▄ │  │  ██ ██ ','  ██ │  │  ██ ██ ',' ─┴┴─┴──┴──┴┴─┴┴─','    └── WEEK ─┘  ']
 },
 {
  slug:'arcade-relay',title:'Arcade Relay',category:'Games',budget:2400,duration:28,window:14,
  summary:'Give a meme community its own daily arcade challenge, with a replay for every top score.',
  scope:'Build a one-button browser game in which players pass a falling brick between moving platforms. Everyone plays the same course each UTC day. Store inputs and the course seed so anyone can replay a score. Let the sponsoring community supply a mascot and palette that it has permission to use.\n\nPlay must work without a wallet. Publish the game source, a moderation guide and an accessible keyboard mode. No wagers or financial rewards.',
  steps:[[30,'Complete one daily course with touch, mouse and keyboard using the same input rules.'],[40,'Replay ten saved runs on desktop and mobile with identical scores and reject altered results.'],[30,'Launch a community theme and demonstrate score removal, daily rollover and source handoff.']],
  art:['    ▄████████▄   ','   ██▀      ▀██  ','  ██  ▄   ▄  ██  ','  ██ ▀█▀   ▀  ██ ','  ▀██▀▀▀▀▀▀▀██▀  ','   ▀▀        ▀▀  ']
 },
 {
  slug:'split-check',title:'Split Check',category:'Payments',budget:1500,duration:14,window:7,
  summary:'Find which contributors got paid when a batch of Solana transfers only partly went through.',
  scope:'Build a payment reconciliation tool for community grant rounds. The organizer imports a list of recipients, expected USDC amounts and known signatures. Match finalized transfers to the intended recipients. Distinguish paid, failed, duplicate and unknown results. Do not treat missing evidence as a failed transfer.\n\nKeep the CSV in the browser and export a report with transaction links. The tool must never resend a payment or ask for signing permission.',
  source:'solana-mobile/mobile-wallet-adapter/issues/1922',
  steps:[[35,'Import a ten-row CSV, validate wallet formats and reject fractional units beyond six decimals.'],[40,'Separate partial, missing and duplicate results using transaction-level evidence.'],[25,'Export a redacted reconciliation report and prove a reload cannot submit payments.']],
  art:['   ┌─ USDC ─┐    ','   └────┬───┘    ','   ┌────┼────┐   ','   ↓    ↓    ↓   ','  [✓]  [·]  [✓]  ','   A    B    C   ']
 },
 {
  slug:'drop-budget',title:'Drop Budget',category:'Creative',budget:950,duration:10,window:7,
  summary:'Estimate the cost of an art drop before the community uploads a single file.',
  scope:'Build a local folder inspector for a community art collection. Pair images with metadata, find byte-identical files and calculate the storage required with and without duplicates. Show separate cost estimates for uploads and deployment, with the price source and timestamp beside each figure.\n\nThe organizer can edit unit prices. Never upload artwork or initiate a mint. Deliver a downloadable budget and a guide to the assumptions behind it.',
  source:'metaplex-foundation/sugar/issues/244',
  steps:[[40,'Inspect a folder offline and identify missing metadata, duplicates and unique bytes.'],[35,'Recalculate the estimate when storage or deployment rates change and show the difference.'],[25,'Export a reproducible budget and confirm that no artwork left the browser.']],
  art:['    ┌────────┐   ','  ┌─┴──────┐ │   ','  │ ○    /\\│ │   ','  │  /\\/  │─┘   ','  │ /  ▀   │     ','  └────────┘     ']
 },
 {
  slug:'program-pocket',title:'Program Pocket',category:'Developer tools',budget:1250,duration:14,window:10,
  summary:'Look up a Solana program ID and see the exact source behind its label.',
  scope:'Create an open directory of the Solana programs a community uses most. Start with the system, token, associated token and memo programs. Support lookup by exact address and by name. Distinguish official source links from community notes. Unknown addresses must remain unlabelled.\n\nMaintain the registry in version control. Include an embeddable lookup, a static JSON export and an update guide. A matching name must never be presented as a safety guarantee.',
  source:'solana-playground/solana-playground/issues/101',
  steps:[[25,'Publish four source-linked program records and tests for exact address matching.'],[45,'Support name and address search, including an explicit unknown result and copy controls.'],[30,'Embed the lookup in a second page and document how maintainers can review new entries.']],
  art:['   ┌─────────┐   ','   │  >_     │   ','   │  ─────  │   ','   │  ───    │   ','   └────┬────┘   ','      ──┴──      ']
 },
 {
  slug:'holder-pass',title:'Holder Pass',category:'Community',budget:1600,duration:18,window:10,
  summary:'Let holders check event eligibility without connecting a wallet or exposing their full balance.',
  scope:'Build a public eligibility checker for one community event. The organizer publishes a token mint, minimum holding and snapshot slot. A visitor enters a public address and sees whether it qualified at that slot. Aggregate all token accounts for each owner, including zero balances. If the snapshot is incomplete, say so.\n\nOnly show the result and rule on the visitor page. Publish the snapshot method, export format and operator guide. Keep event admission and personal details outside the checker.',
  steps:[[30,'Produce a reproducible snapshot for one mint with a recorded slot and explicit rule.'],[40,'Test the boundary amount, split balances, unknown addresses and incomplete snapshots.'],[30,'Deploy a mobile checker and show an organizer how to update the event without editing code.']],
  art:['      ▄████▄     ','      ██  ██     ','  ┌───▀────▀───┐ ','  │ ▄█▄  ───── │ ','  │ ███  ───   │ ','  └────────────┘ ']
 }
].map(d=>({...d,steps:d.steps.map(([share,goal])=>({share,goal}))}))

export const draftFor=slug=>drafts.find(d=>d.slug===slug)
export function seed(d){
 const {title,category,budget,duration,window,scope,summary,steps}=d
 return {title,category,budget,duration,window,summary,scope:scope+(d.source?'\n\nSee the related discussion at https://github.com/'+d.source:''),steps:steps.map(m=>({...m}))}
}
export function matchDrafts(search,category,stage,sort){
 if(stage&&stage!=='Draft')return []
 const s=search.toLowerCase().trim()
 const found=drafts.filter(d=>(!category||d.category===category)&&[d.title,d.category,d.summary,d.scope].join(' ').toLowerCase().includes(s))
 if(sort===2)found.sort((a,b)=>b.budget-a.budget)
 return found
}
