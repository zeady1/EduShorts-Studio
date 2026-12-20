"""Reproduce the selected V3.56 candidate in one local run. No external services."""
from pathlib import Path
import os,sys,subprocess,json
P=Path(__file__).resolve().parent;R=P.parent;out=Path(sys.argv[1]).resolve();assert not out.exists(),'Use a fresh directory';out.mkdir(parents=True)
base=os.environ.copy();base.update(OPENBLAS_NUM_THREADS='1',OMP_NUM_THREADS='1',NUMBA_NUM_THREADS='1')
def run(*a,env=None):subprocess.run([str(x) for x in a],cwd=R,env=env or base,check=True)
run(sys.executable,P/'retain-handshake.py',out/'handshake-retained')
entries=[('sit','standard','final-search'),('sit','low','refine'),('stairs','up','variant'),('stairs','down','refine')]
for k,m,v in entries:
 raw=out/f'{k}-{m}-raw';run('node',P/'export-interactions.mjs',k,m,raw,env={**base,'EDU_SEARCH':'full','EDU_SELECTION':v})
 for style in ('cartoon','advanced-stickman'):
  run(sys.executable,P/'prepare-presentation.py',k,m,style,raw,out/f'{k}-{m}-{style}','--render')
clips=[];qa=[]
for k,m in [('handshake','handshake')]+[(a,b) for a,b,_ in entries]:
 ds=[out/'handshake-retained'/s if k=='handshake' else out/f'{k}-{m}-{s}' for s in ('cartoon','advanced-stickman')]
 q=out/f'{k}-{m}-pair.mp4';run('ffmpeg','-v','error','-y','-i',ds[0]/'preview.mp4','-i',ds[1]/'preview.mp4','-filter_complex','hstack=inputs=2','-an','-c:v','libx264','-pix_fmt','yuv420p',q);clips.append(q)
 qa.extend(json.loads((d/'qa.json').read_text()) for d in ds)
listfile=out/'concat.txt';listfile.write_text(''.join("file '"+str(p).replace('\\','/').replace("'","'\\''")+"'\n" for p in clips),encoding='utf-8')
run('ffmpeg','-v','error','-y','-f','concat','-safe','0','-i',listfile,'-c','copy',out/'all-interactions.mp4')
(out/'qa.json').write_text(json.dumps({'productionApproved':False,'scenarios':qa},indent=2));print('Diagnostic candidate only; see results and review gates.')
