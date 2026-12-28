from pathlib import Path
import hashlib,json,sys
root=Path(__file__).resolve().parent
manifest=json.loads((root/'checksums.json').read_bytes())
bad=[]
for name,digest in manifest.items():
    p=root/name
    if not p.is_file() or hashlib.sha256(p.read_bytes()).hexdigest()!=digest:
        bad.append(name)
if bad:sys.exit('Missing or changed files: '+', '.join(bad))
print('GOAT verified: %d files, %d public URLs.'%(len(manifest),len(json.loads((root/'routes.json').read_bytes()))))
