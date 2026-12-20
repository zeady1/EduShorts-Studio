"""Apply V3.55 to existing V3.54 export folders (or first reproduce V3.54). No new deps."""
from pathlib import Path
import sys,json,subprocess,shutil
from audit import audit
P=Path(__file__).resolve().parent;root=P.parent;src=Path(sys.argv[1]).resolve();out=Path(sys.argv[2]).resolve();assert not out.exists();out.mkdir(parents=True);results=[]
def run(*args):subprocess.run([str(a) for a in args],cwd=root,check=True)
for kind,mode in [('handshake','handshake'),('sit','standard'),('sit','low'),('stairs','up'),('stairs','down')]:
 for style in ['cartoon','advanced-stickman']:
  base=src/f'{"final" if kind=="sit" else "fixed"}-{kind}-{mode}'/style;target=out/f'{kind}-{mode}'/style
  if kind=='handshake':run(sys.executable,P/'balance.py',base,target)
  elif kind=='sit' and mode=='low' and style=='cartoon':run(sys.executable,P/'seat.py',base,target)
  else:shutil.copytree(base,target)
  run(sys.executable,root/'production-v352/audit-support.py',target);r=audit(target);r['support']=json.loads((target/'support-report.json').read_text())['summary'];results.append(r)
  if '--render' in sys.argv:run(sys.executable,root/'production-v352/render.py',target,out/f'{kind}-{mode}-{style}.mp4')
q={'version':'V3.55 balance and seat candidate','productionApproved':False,'scenarios':results,'totals':{'frames':sum(r['frames'] for r in results),'lengthChecks':sum(r['lengthChecks'] for r in results),'maxLengthErrorM':max(r['maxLengthErrorM'] for r in results),'maxSeamM':max(r['maxSeamM'] for r in results),'collisionFrames':sum(len(r['collisionFrames']) for r in results),'floorFrames':sum(len(r['floorFrames']) for r in results),'framingFrames':sum(len(r['framingFrames']) for r in results),'supportSamples':sum(r['support']['supportSamples'] for r in results),'failedSupportSamples':sum(r['support']['failedSupportSamples'] for r in results),'seatSamples':sum(r['support']['seatedSamples'] for r in results),'failedSeatSamples':sum(r['support']['failedSeatSamples'] for r in results),'inheritedNativeFailedFrames':sum(r['nativeFailureFrames'] for r in results)},'limits':['Native legacy solver untouched; native failure counts inherited, not new full search.','Planar sampled opaque artwork, not force balance or continuous collisions. Grip artwork unchanged. One actor per style retained prior stance to avoid worsening.','Windows performance and visual production approval outstanding.']};(out/'qa.json').write_text(json.dumps(q,indent=2));print(json.dumps(q['totals']))
