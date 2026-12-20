"""Retain V3.55 handshake (the new native trial regressed). Reproduce and re-audit both styles."""
from pathlib import Path
import subprocess,sys,json
P=Path(__file__).resolve().parent;R=P.parent;out=Path(sys.argv[1]).resolve();out.mkdir(parents=True,exist_ok=False)
def run(*a):subprocess.run([str(x) for x in a],cwd=R,check=True)
run('node',R/'production-v353/export-interactions.mjs','handshake','handshake',out/'raw')
for style in ['cartoon','advanced-stickman']:
 d=out/style;d.mkdir();run(sys.executable,R/'production-v353/neutral-stance.py',out/'raw'/style,d/'stance');run(sys.executable,R/'production-v354/fixed-retarget.py',d/'stance',d/'fixed');run(sys.executable,R/'production-v355/balance.py',d/'fixed',d/'final');run(sys.executable,R/'production-v352/audit-support.py',d/'final')
 sys.path.insert(0,str(R/'production-v355'));from audit import audit
 r=audit(d/'final');r['support']=json.loads((d/'final/support-report.json').read_text())['summary'];(d/'qa.json').write_text(json.dumps(r,indent=2));run(sys.executable,R/'production-v352/render.py',d/'final',d/'preview.mp4')
