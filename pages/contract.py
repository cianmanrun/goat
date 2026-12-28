"""Publish only the BidBrick contract pointer. Requires gh push access, never a wallet."""
import argparse, base64, datetime, json, os, subprocess, sys, time, urllib.request

repo='cianmanrun/goat'
branch='market-data'
api='repos/'+repo+'/contents/token.json'
mainnet='5eykt4UsFv8P8NJdTREpY1vzqKqZKvdpKuc147dw2N9d'
programs={'TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA','TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb'}
def github(path,body=None):
    args=['gh','api',path]
    if body: args+=['--method','PUT','--input','-']
    proc=subprocess.run(args,input=json.dumps(body).encode() if body else None,stdout=subprocess.PIPE)
    if proc.returncode: raise SystemExit('GitHub rejected the request. Verify access and reload before retrying.')
    return json.loads(proc.stdout)
def verify(mint):
    for host in ['https://api.mainnet-beta.solana.com','https://solana-rpc.publicnode.com']:
        def rpc(method,params):
            req=urllib.request.Request(host,data=json.dumps(dict(jsonrpc='2.0',id=1,method=method,params=params)).encode(),headers={'Content-Type':'application/json'})
            with urllib.request.urlopen(req,timeout=4) as resp: return json.load(resp)['result']
        try:
            if rpc('getGenesisHash',[])!=mainnet: continue
            acct=rpc('getAccountInfo',[mint,dict(encoding='jsonParsed',commitment='finalized')])['value']
            if not acct or acct['owner'] not in programs: continue
            parsed=acct['data']['parsed']
            if parsed['type']=='mint' and parsed['info']['isInitialized']: return
        except (KeyError,ValueError,OSError,TypeError): continue
    raise SystemExit('No initialized mainnet token mint confirmed. Nothing published.')
def notify():
    req=urllib.request.Request('https://ntfy.sh/bidbrick-release-b451edf2d33e44b2a20060dce72e3e2e',data=b'invalidate-v1',headers={'Cache':'no','Firebase':'no','Content-Type':'text/plain'})
    try:
        with urllib.request.urlopen(req,timeout=5) as resp:
            print('Invalidation accepted:',resp.status,flush=True)
    except OSError:
        print('Relay unavailable. Clients will refresh on their next check.',flush=True)
def run():
    parser=argparse.ArgumentParser()
    parser.add_argument('mint',help='Exact mainnet mint, TBA to clear, or STATUS to read')
    parser.add_argument('--initialize',action='store_true')
    parser.add_argument('--test',action='store_true',help='Show a public TEST address without setting the official mint')
    a=parser.parse_args()
    if a.initialize and a.mint!='TBA':parser.error('Only an empty initial record is permitted')
    old=None if a.initialize else github(api+'?ref='+branch)
    last=json.loads(base64.b64decode(old['content'])) if old else dict(revision=0,mint='')
    if a.mint=='STATUS': print(last);return
    mint='' if a.mint=='TBA' else a.mint
    if a.test and (not mint or last.get('mint')):parser.error('Test mode requires an address and no live official mint')
    if mint:
        import re
        if not re.fullmatch('[1-9A-HJ-NP-Za-km-z]{32,44}',mint):parser.error('Invalid Solana address')
        verify(mint)
    stamp=dict(version=1,revision=last['revision']+1,mint=mint,updatedAt=datetime.datetime.now(datetime.timezone.utc).isoformat())
    if a.test:
        stamp['testMint']=mint
        stamp['mint']=''
    body=dict(branch=branch,message='Publish BidBrick contract revision '+str(stamp['revision']),content=base64.b64encode((json.dumps(stamp)+'\n').encode()).decode())
    if old: body['sha']=old['sha']
    t=time.monotonic()
    result=github(api,body)
    print('Committed',result['commit']['sha'],stamp,'in',round(time.monotonic()-t,3),'s',flush=True)
    start=time.monotonic()
    notify()
    while time.monotonic()-start<25:
        try:
            url=urllib.request.Request(f'https://api.github.com/{api}?ref={branch}&t={time.time_ns()}',headers={'Accept':'application/vnd.github.raw+json'})
            with urllib.request.urlopen(url,timeout=4) as resp:
                if json.load(resp)==stamp:
                    print('Public read confirmed after commit:',round(time.monotonic()-start,3),'s');return
        except (OSError,ValueError): pass
        time.sleep(.5)
    sys.exit('Committed but could not verify public visibility. Check STATUS before retrying.')
if __name__=='__main__': run()
