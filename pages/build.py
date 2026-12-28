"""Build the read-only GOAT Pages site."""
import json,re
from pathlib import Path
from urllib.parse import urlsplit,parse_qs
out=Path('_site')
base='/goat'
mints=sorted(p.name for p in Path('site/coin').iterdir() if p.is_dir())
routes=json.loads(Path('routes.json').read_bytes())
pictures=json.loads(Path('snapshot/images.json').read_bytes())
csp="default-src 'self'; script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; font-src 'self' data:; worker-src 'self' blob:; connect-src 'self'; form-action 'none'; object-src 'none'; base-uri 'none'"
def put(name,data):
    dest=out/name
    dest.parent.mkdir(exist_ok=True,parents=True)
    dest.write_bytes(data if isinstance(data,bytes) else data.encode('utf8'))
def assets(s):
    for source,target in pictures.items():
        for a in [source,source.replace('&','&amp;'),source.replace('&',r'\u0026')]:
            s=s.replace(a,target)
    return re.sub(r'''(?<=["'\x60])/(?:_next/|media/|api/img/|(?:mark|icon|apple-icon|og)\.png|archive\.js)''',lambda m:base+m.group(),s)
def page(name,file):
    html=assets(file.read_text(encoding='utf8'))
    html=html.replace('<head>',f'<head><meta http-equiv="Content-Security-Policy" content="{csp}"><meta name="referrer" content="no-referrer"><meta name="robots" content="noindex">',1)
    assert f'src="{base}/archive.js"' in html
    if name.startswith('network/'):
        # Use the UTC dates recorded in the same snapshot as the transaction links.
        data=html.replace(chr(92)+'"','"')
        times={sig:at[:16].replace('T',' ')+' UTC' for at,sig in re.findall(r'"at":"([^"]+)","signature":"([^"]+)"',data)}
        html=re.sub(r'(solscan\.io/tx/([^"?]+)[^>]*>)\d+[smhd] ago(?=<!--)',lambda m:m[1]+times[m[2]],html)
    put(name,html)
for f in Path('site').rglob('*'):
    if not f.is_file():continue
    name=f.relative_to('site').as_posix()
    if name=='archive.js':continue
    if f.suffix=='.html':page(name,f)
    elif f.suffix=='.js':
        js=assets(f.read_text(encoding='utf8')).replace('prefetch:T=null','prefetch:T=false')
        js=re.sub(r'd\.push\(e\.target\.value\?.{1}/network\?mint=.{1}\{e\.target\.value\}.:"/network"\)', 'location.assign("'+base+'/network/"+(e.target.value?"?mint="+e.target.value:""))',js)
        if 'onChange:e=>location.assign("'+base+'/network/' in js:
            js,count=re.subn(r'let t=Math\.max\(0,\(Date\.now\(\)-new Date\(e\)\.getTime\(\)\)/1e3\);return t<60\?.{1,230}?d ago.', 'return new Date(e).toISOString().slice(0,16).replace("T"," ")+" UTC"',js)
            assert count==1
        if 'WalletProvider missing' in js:
            signature='function o(){let e=window;return e.phantom?.solana?'
            assert signature in js
            js=js.replace(signature, 'function o(){return null;let e=window;return e.phantom?.solana?')
        put(name,js)
    else:put(name,f.read_bytes())
for f in Path('snapshot').rglob('*.json'):
    put('data/'+f.relative_to('snapshot').as_posix(),assets(f.read_text(encoding='utf8')))
paths=set()
for route in routes:
    u=urlsplit(route)
    path=u.path
    paths.add(path)
    if u.query:
        mint=parse_qs(u.query)['mint'][0]
        assert mint in mints and path in ('/register','/network')
        path+='/'+mint
        page(path[1:]+'/index.html',Path('snapshot')/u.path[1:]/(mint+'.html'))
    assert (out/path[1:]/'index.html').is_file(),route
adapter=Path('pages/adapter.js').read_text(encoding='utf8')
put('archive.js',adapter.replace('__MINTS__',json.dumps(mints)).replace('__ROUTES__',json.dumps(sorted(paths))))
put('.nojekyll','')
put('favicon.ico',Path('site/icon.png').read_bytes())
print('Built',len(routes),'routes including',len(mints),'tokens')
