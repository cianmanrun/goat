"""Publish the market with the original archive's typesetting and components."""
from pathlib import Path
import shutil, json, subprocess
out=Path('_site')
src=Path('market')
routes={'launch':'Launch a coin','coins':'Coins','coin':'Coin','':'Home','brief':'Project draft','projects':'Projects','project':'Project','post':'Post a project','communities':'Communities','deliveries':'Deliveries','workspace':'Workspace','guide':'How it works','offer':'Make an offer'}
def build():
    # A clean staging directory prevents the old archive from leaking into production.
    if out.exists() and any(out.iterdir()):
        raise SystemExit('Use a fresh checkout or an empty _site directory.')
    (out/'theme/chunks').mkdir(parents=True,exist_ok=True)
    static=Path('site/_next/static')
    shutil.copytree(static/'media',out/'theme/media')
    shutil.copyfile(next((static/'chunks').glob('*.css')),out/'theme/chunks/goat.css')
    for f in src.iterdir():
        if f.is_file() and f.suffix in ('.svg','.mjs','.css'):shutil.copyfile(f,out/f.name)
    shutil.copyfile('node_modules/qrcode-generator/dist/qrcode.mjs',out/'qr.mjs')
    subprocess.run(['node','pages/bundle.mjs',str(out/'wallet.mjs')],check=True)
    template=(src/'index.html').read_text(encoding='utf8')
    for path,title in routes.items():
        folder=out/path
        folder.mkdir(exist_ok=True)
        html=template.replace('__BASE__','../' if path else './').replace('__PAGE__',path or 'home').replace('__TITLE__',title+' · BidBrick' if path else 'BidBrick')
        (folder/'index.html').write_text(html,encoding='utf8')
    aliases={'explore':'projects','register':'post','network':'communities','copies':'deliveries','leaderboard':'deliveries','how-it-works':'guide','mind':'guide','opt-out':'guide','admin':'workspace'}
    for old,new in aliases.items():
        (out/old).mkdir(exist_ok=True)
        (out/old/'index.html').write_text(f'<!doctype html><title>BidBrick</title><meta http-equiv="refresh" content="0;url=../{new}/"><a href="../{new}/">BidBrick</a>',encoding='utf8')
    (out/'.nojekyll').touch()
    (out/'404.html').write_text('<!doctype html><title>BidBrick</title><body style="background:#141413;color:white;font:20px monospace;padding:8vw">This page is no longer available. <a style="color:#8fc0ff" href="/goat/">Open BidBrick</a>',encoding='utf8')
if __name__=='__main__':build()
