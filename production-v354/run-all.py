"""Reproduce V3.54 locally with existing bundled dependencies; new output only."""
from pathlib import Path
import subprocess,sys,os
P=Path(__file__).resolve().parent;ROOT=P.parent
out=Path(sys.argv[1]).resolve();assert not out.exists(),'Choose a fresh output directory';out.mkdir(parents=True)
def run(*args):subprocess.run([str(a) for a in args],cwd=ROOT,check=True)
for k,m in [('handshake','handshake'),('sit','standard'),('sit','low'),('stairs','up'),('stairs','down')]:
 raw=out/f'raw-{k}-{m}';run('node',P.parent/'production-v353/export-interactions.mjs',k,m,raw)
 for style in ['cartoon','advanced-stickman']:
  src=raw/style
  if k=='handshake':
   target=out/f'base-{k}-{m}'/style;run(sys.executable,ROOT/'production-v353/neutral-stance.py',src,target);src=target
  if k=='stairs' and m=='down' and style=='advanced-stickman':
   target=out/f'base-{k}-{m}'/style;run(sys.executable,ROOT/'production-v352/fit-stair-shoe.py',src,target);src=target
  target=out/f'fixed-{k}-{m}'/style;run(sys.executable,P/'fixed-retarget.py',src,target);src=target
  if k=='sit':
   target=out/f'chair-{k}-{m}'/style;run(sys.executable,ROOT/'production-v352/fit-chair.py',src,target);src=target
   target=out/f'final-{k}-{m}'/style;run(sys.executable,P/'refine-chair.py',src,target);src=target
  run(sys.executable,ROOT/'production-v352/audit-support.py',src)
  if '--render' in sys.argv:run(sys.executable,ROOT/'production-v352/render.py',src,out/f'{k}-{m}-{style}.mp4')
