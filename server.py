"""Local public front-end archive. Python 3.10+; no external packages."""
from pathlib import Path
from urllib.parse import urlsplit,parse_qs,urlencode,unquote
from urllib.request import Request,build_opener,HTTPRedirectHandler
from http.server import BaseHTTPRequestHandler,ThreadingHTTPServer
import argparse, json, re, mimetypes, webbrowser, threading, time, os, sys

ROOT=Path(__file__).resolve().parent
SITE=ROOT/'site'
DB=ROOT/'snapshot'
HOST='127.0.0.1'
UP='https://goatofalltech.fun'
IMAGES=json.loads((DB/'images.json').read_bytes())
MINTS={p.name for p in (SITE/'coin').iterdir() if p.is_dir()}
PAGES={'/'+p.parent.relative_to(SITE).as_posix().strip('.'):p for p in SITE.rglob('index.html')}
FILES={'/'+p.relative_to(SITE).as_posix():p for p in SITE.rglob('*') if p.is_file()}
class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self,*a):return None
reader=build_opener(NoRedirect)
def upstream(path,timeout=6):
    return reader.open(Request(UP+path,headers={'User-Agent':'GOAT local public reader/1.0','Accept':'text/event-stream' if path=='/api/live' else 'application/json'}),timeout=timeout)
def mapped(b):
    for src,dst in IMAGES.items():
        for v in [src,src.replace('&','&amp;'),src.replace('&',r'\u0026')]:
            b=b.replace(v.encode(),dst.encode())
    return b
def mime(p,b):
    if b.startswith(b'\x89PNG'):return 'image/png'
    if b.startswith(b'\xff\xd8'):return 'image/jpeg'
    if b[:4]==b'RIFF' and b[8:12]==b'WEBP':return 'image/webp'
    return {'.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.html':'text/html; charset=utf-8','.woff2':'font/woff2','.json':'application/json; charset=utf-8'}.get(p.suffix,mimetypes.guess_type(p.name)[0] or 'application/octet-stream')
class Archive(ThreadingHTTPServer):
    request_queue_size=128
    daemon_threads=True
    def handle_error(self,request,client_address):
        if not isinstance(sys.exc_info()[1],(ConnectionError,TimeoutError)):super().handle_error(request,client_address)
class Handler(BaseHTTPRequestHandler):
    server_version='GOAT-Archive/1'
    def log_message(self,*args):pass
    def reply(self,b=b'',kind='application/json; charset=utf-8',code=200,source='snapshot'):
        self.send_response(code)
        self.send_header('X-Archive-Source',source)
        self.send_header('Content-Type',kind)
        self.send_header('X-Content-Type-Options','nosniff')
        self.send_header('Referrer-Policy','no-referrer')
        self.send_header('Content-Security-Policy',"default-src 'self'; script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; font-src 'self' data:; worker-src 'self' blob:; connect-src 'self'; form-action 'none'; object-src 'none'; frame-ancestors 'none'; base-uri 'self'")
        self.send_header('Cache-Control','public, max-age=3600' if kind.startswith(('image/','font/','text/css','text/javascript')) else 'no-store')
        self.send_header('Content-Length',str(len(b)))
        self.end_headers()
        if self.command!='HEAD' and b:self.wfile.write(b)
    def js(self,obj,status=200):self.reply(json.dumps(obj,ensure_ascii=False).encode(),code=status)
    def file(self,p):
        b=p.read_bytes()
        self.reply(b,mime(p,b))
    def do_POST(self):
        self.close_connection=True
        if self.command=='POST' and self.path=='/api/register' and self.headers.get('Host','').split(':')[0] in (HOST,'localhost'):
            try:
                n=int(self.headers.get('Content-Length','0'))
                if 0<n<=1024 and self.headers.get_content_type()=='application/json':
                    obj=json.loads(self.rfile.read(n))
                    if isinstance(obj,dict) and obj.get('step')=='inspect' and str(obj.get('mint')) in MINTS:
                        return self.file(DB/'inspect'/(obj['mint']+'.json'))
            except (ValueError,TypeError):pass
        self.js({'error':'Read-only local archive. This action requires the original online service.'},403)
    do_PUT=do_PATCH=do_DELETE=do_POST
    def events(self):
        if not self.server.online or self.command=='HEAD':return self.reply(kind='text/event-stream',code=204)
        try:
            r=upstream('/api/live',30)
        except Exception:return self.reply(b': source unavailable\nretry: 30000\n\n','text/event-stream')
        with r:
            if r.headers.get_content_type()!='text/event-stream':return self.reply(code=204)
            self.send_response(200)
            self.send_header('Content-Type','text/event-stream')
            self.send_header('Cache-Control','no-store')
            self.send_header('X-Archive-Source','online')
            self.end_headers()
            try:
                for line in r:
                    self.wfile.write(mapped(line))
                    self.wfile.flush()
            except (OSError,ValueError):pass
    def do_GET(self):
        if self.headers.get('Host','').split(':')[0] not in (HOST,'localhost'):return self.reply(code=403)
        try:
            url=urlsplit(self.path)
            path=unquote(url.path).rstrip('/') or '/'
            q={k:v[0] for k,v in parse_qs(url.query,max_num_fields=20).items()}
        except ValueError:return self.reply(code=400)
        if path=='/__status':
            return self.js(dict(archive='GOAT',pid=os.getpid(),mode='online' if self.server.online else 'offline',pages=len(PAGES)+2*len(MINTS)))
        if path=='/favicon.ico':path='/icon.png'
        mint=q.get('mint','')
        if path in ('/network','/register') and mint in MINTS:return self.file(DB/path[1:]/(mint+'.html'))
        if path in PAGES:return self.file(PAGES[path])
        if path in FILES:return self.file(FILES[path])
        if path=='/api/live':return self.events()
        if path=='/api/admin':return self.js({'authed':False})
        if path=='/api/public/coins':
            sort=q.get('sort','reached')
            if sort not in ('reached','holders','growth','volume','recent'):sort='reached'
            rows=json.loads((DB/'coins'/(sort+'.json')).read_bytes())
            s=q.get('q','').strip().casefold().lstrip('$')
            return self.js([x for x in rows if (not q.get('status') or x['status']==q['status']) and any(s in str(x[k]).casefold() for k in ['mint','symbol','name'])])
        if path=='/api/public/recipients' and mint in MINTS:
            page=q.get('page','0')
            if re.fullmatch('[0-9]{1,6}',page):
                f=DB/'recipients'/mint/(page+'.json')
                if f.is_file():return self.file(f)
        remote=local=None
        if path in ('/api/workspace','/api/goat'):
            remote=path
            local=DB/(path[5:]+'.json')
        elif path=='/api/climb' and q.get('range','all') in ('15m','1h','24h','all'):
            v=q.get('range','all')
            remote=path+'?range='+v
            local=DB/'climb'/(v+'.json')
        elif path=='/api/public/leaderboard' and q.get('range','24h') in ('24h','7d','all'):
            return self.file(DB/'leaderboard'/(q.get('range','24h')+'.json'))
        elif path in ('/api/public/wallet','/api/goat/find'):
            k='wallet' if path.endswith('/find') else 'address'
            if not re.fullmatch('[1-9A-HJ-NP-Za-km-z]{32,44}',q.get(k,'')):return self.js({'error':'Invalid public address'},400)
            remote=path+'?'+urlencode({k:q[k]})
        if remote and self.server.online:
            try:
                with upstream(remote) as r:
                    b=r.read(4*1024*1024)
                    json.loads(b)
                    return self.reply(mapped(b),source='online')
            except Exception:pass
        if local:return self.file(local)
        if remote:return self.js({'error':'Public lookup unavailable offline.'},503)
        self.js({'error':'Not in the public archive'},404)
    do_HEAD=do_GET
if __name__=='__main__':
    cli=argparse.ArgumentParser()
    cli.add_argument('--port',type=int,default=4789)
    cli.add_argument('--offline',action='store_true')
    cli.add_argument('--open',action='store_true')
    cli.add_argument('--stop',action='store_true')
    args=cli.parse_args()
    stopfile=ROOT/'.stop-local'
    if args.stop:
        stopfile.write_text(str(time.time()),encoding='ascii')
        time.sleep(1.5)
        stopfile.unlink(missing_ok=True)
        sys.exit(0)
    def watch():
        start=time.time()
        while True:
            time.sleep(.45)
            try:
                if float(stopfile.read_text(encoding='ascii'))>start:
                    app.shutdown()
                    return
            except (OSError,ValueError):pass
    port=args.port
    mode='offline' if args.offline else 'online'
    for n in range(30):
        address='http://'+HOST+':'+str(port)+'/'
        try:
            app=Archive((HOST,port),Handler)
            break
        except OSError:
            try:
                with reader.open(address+'__status',timeout=.4) as r:info=json.load(r)
                if info.get('archive')=='GOAT' and info.get('mode')==mode:
                    if args.open:webbrowser.open(address)
                    sys.exit(0)
            except Exception:pass
            port+=1
    else:sys.exit('No available local port.')
    app.online=not args.offline
    print('GOAT public archive | '+mode+' | '+address+' | Ctrl+C to stop',flush=True)
    if args.open:threading.Timer(.4,webbrowser.open,args=[address]).start()
    threading.Thread(target=watch,daemon=True).start()
    try:app.serve_forever()
    except KeyboardInterrupt:pass
    finally:app.server_close()

