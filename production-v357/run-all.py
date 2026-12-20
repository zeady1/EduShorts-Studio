"""Reproduce V3.57 selected motion and fixed quarter-view shoe art. All local, no API."""
from pathlib import Path
import os,sys,subprocess,json
P=Path(__file__).resolve().parent;R=P.parent;out=Path(sys.argv[1]).resolve();assert not out.exists(),'Use a fresh output directory';out.mkdir(parents=True)
base=os.environ.copy();base.update(OPENBLAS_NUM_THREADS='1',OMP_NUM_THREADS='1',NUMBA_NUM_THREADS='1')
def run(*a,env=None):subprocess.run([str(x) for x in a],cwd=R,env=env or base,check=True)
run(sys.executable,R/'production-v356/retain-handshake.py',out/'handshake-retained')
entries=[('sit','standard','final-search'),('sit','low','refine'),('stairs','up','variant'),('stairs','down','axis')];styles=['cartoon','advanced-stickman'];qa=[];clips=[]
for sty in styles:qa.append(json.loads((out/'handshake-retained'/sty/'qa.json').read_text()))
for k,m,selection in entries:
 raw=out/f'{k}-{m}-raw';run('node',P/'export-interactions.mjs',k,m,raw,env={**base,'EDU_SEARCH':'full','EDU_SELECTION':selection})
 for sty in styles:
  pre=out/f'{k}-{m}-{sty}-pre';dst=out/f'{k}-{m}-{sty}';run(sys.executable,R/'production-v356/prepare-presentation.py',k,m,sty,raw,pre)
  run(sys.executable,P/'quarter-shoes.py',Path((pre/'final.txt').read_text().strip()),dst);run(sys.executable,R/'production-v352/audit-support.py',dst)
  sys.path.insert(0,str(R/'production-v355'));from audit import audit
  report=audit(dst);report['support']=json.loads((dst/'support-report.json').read_text())['summary'];report['shoeCorrection']=json.loads((dst/'shoe-review.json').read_text());(dst/'qa.json').write_text(json.dumps(report,indent=2));qa.append(report)
  run(sys.executable,R/'production-v352/render.py',dst,dst/'preview.mp4')
for k,m in [('handshake','handshake')]+[(a,b) for a,b,_ in entries]:
 ds=[out/'handshake-retained'/s if k=='handshake' else out/f'{k}-{m}-{s}' for s in styles];q=out/f'{k}-{m}-pair.mp4';run('ffmpeg','-v','error','-y','-i',ds[0]/'preview.mp4','-i',ds[1]/'preview.mp4','-filter_complex','hstack=inputs=2','-an','-c:v','libx264','-pix_fmt','yuv420p',q);clips.append(q)
listfile=out/'concat.txt';listfile.write_text(''.join("file '"+str(p).replace('\\','/').replace("'","'\\''")+"'\n" for p in clips),encoding='utf-8');run('ffmpeg','-v','error','-y','-f','concat','-safe','0','-i',listfile,'-c','copy',out/'all-interactions.mp4');(out/'qa.json').write_text(json.dumps({'productionApproved':False,'scenarios':qa},indent=2));print('Candidate only: handshake contact still unresolved; no production approval.')
