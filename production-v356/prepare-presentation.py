"""Apply inherited fixed-length, chair fit and independent QA to selected native outputs."""
from pathlib import Path
import subprocess,sys,json,os
P=Path(__file__).resolve().parent;ROOT=P.parent
kind,mode,style,base,target=sys.argv[1:6];base=Path(base).resolve();target=Path(target).resolve();target.mkdir(parents=True,exist_ok=False)
def run(*args):subprocess.run([str(x) for x in args],cwd=ROOT,check=True)
src=base/style
# preserve inherited per-style corrections only where necessary; run full tests after each
if kind=='stairs' and mode=='down' and style=='advanced-stickman':
 run(sys.executable,ROOT/'production-v352/fit-stair-shoe.py',src,target/'shoe');src=target/'shoe'
if kind=='handshake':
 run(sys.executable,ROOT/'production-v353/neutral-stance.py',src,target/'stance');src=target/'stance'
run(sys.executable,ROOT/'production-v354/fixed-retarget.py',src,target/'fixed');src=target/'fixed'
if kind=='sit':
 run(sys.executable,ROOT/'production-v352/fit-chair.py',src,target/'chair');src=target/'chair'
 run(sys.executable,ROOT/'production-v354/refine-chair.py',src,target/'refined');src=target/'refined'
run(sys.executable,ROOT/'production-v352/audit-support.py',src)
sys.path.insert(0,str(ROOT/'production-v355'));from audit import audit
r=audit(src);r['support']=json.loads((src/'support-report.json').read_text())['summary'];(target/'qa.json').write_text(json.dumps(r,indent=2));print(json.dumps(r));(target/'final.txt').write_text(str(src))
if '--render' in sys.argv:run(sys.executable,ROOT/'production-v352/render.py',src,target/'preview.mp4')
