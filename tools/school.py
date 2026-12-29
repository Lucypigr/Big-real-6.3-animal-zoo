"""Build the complete salmonid batch outside public, validate before promotion."""
import json,os,subprocess,sys,tempfile
from pathlib import Path
os.chdir(Path(__file__).resolve().parents[1])
profiles=json.load(open('src/salmonids.json'))
assets=[p['asset'] for p in profiles.values()]
assert len(set(assets))==len(assets) and all(s.isascii() and s.isalpha() and s not in ('koi','river','sail') for s in assets)
subprocess.run([sys.executable,'tools/salmon_skin.py'],check=True)
with tempfile.TemporaryDirectory(dir='.') as out:
    failures=[]
    for species in profiles:
        for lod in ['near','mid','far']:
            env=dict(os.environ,FISH=species,RIVER_LOD=lod,ASSET_OUT=os.path.abspath(out))
            result=subprocess.run(['blender','-b','-t','2','--python-exit-code','1','-P','tools/koi.py'],env=env)
            if result.returncode: failures.append((species,lod))
    if failures: sys.exit(str(failures))
    report=subprocess.check_output(['node','tools/lint.mjs'],env=dict(os.environ,ASSET_STAGE=out))
    for f in Path(out).glob('*.glb'): os.replace(f,Path('public')/f.name)
    Path('docs/assets.json').write_bytes(report)
