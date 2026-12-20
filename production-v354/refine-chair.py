"""Small static chair height refinement after V3.52 fit. Does not touch native collision geometry."""
import json,sys,shutil,numpy as np
from pathlib import Path
P=Path(__file__).parent;src=Path(sys.argv[1]);dst=Path(sys.argv[2]);assert not dst.exists();m=json.loads((src/'meta.json').read_text());assert m['qa']['kind']=='sit';sty=m['qa']['style'];alpha=json.loads((P/'alpha-samples.json').read_text())[sty];uv={n:np.array(x['grid']) for n,x in alpha.items()};v=np.fromfile(src/'vertices.bin',np.float32).reshape(-1,m['count'],3);starts=np.cumsum([0]+[p['count'] for p in m['parts']]);boxes=np.array([(np.min(x['vertices'],0),np.max(x['vertices'],0)) for x in m['envMeshes'][1:]]);h=boxes[0,1,1];points=[];seats=[]
for f,fr in enumerate(m['frames']):
 pts=[];seat=[]
 for i in fr['visibleParts']:
  p=m['parts'][i];q=v[f,starts[i]:starts[i+1]].astype(float);u=uv[p['name']];pp=q[0]+u[:,0:1]*(q[1]-q[0])+u[:,1:2]*(q[3]-q[0]);pts.append(pp)
  if p['name'].startswith(('thigh','torso')):seat.append(pp)
 points.append(np.concatenate(pts));
 if fr['heading'] in ('seated','lean-to-rise'):seats.append(np.concatenate(seat))
def assess(delta):
 b=boxes.copy();b[:,:,1]*=(h+delta)/h;lo,hi=b[0];gaps=[];hits=0;depth=0.
 for pp in seats:
  inside=(pp[:,0]>=lo[0]-.003)&(pp[:,0]<=hi[0]+.003)&(pp[:,2]>=lo[2]-.003)&(pp[:,2]<=hi[2]+.003);gaps.append(float(pp[inside,1].min()-hi[1]) if inside.any() else 10.)
 for pp in points:
  hit=False
  for lo,hi in b:
   inside=np.all((pp>lo+.003)&(pp<hi-.003),axis=1)
   if inside.any():hit=True;depth=max(depth,float(np.min(np.minimum(pp[inside]-lo,hi-pp[inside]),axis=1).max()))
  hits+=hit
 gaps=np.array(gaps);miss=int(((gaps<-.003)|(gaps>.015)).sum());return (hits,miss,abs(delta)),depth,gaps
candidates=[(assess(d),d) for d in [0,.001,.002,.003,.004,-.001,-.002]];best,d=min(candidates,key=lambda x:x[0][0]);old=assess(0);assert best[0][:2]<=old[0][:2];dst.mkdir(parents=True);shutil.copyfile(src/'vertices.bin',dst/'vertices.bin');shutil.copyfile(src/'contact-report.json',dst/'contact-report.json');shutil.copyfile(src/'chair-fit-report.json',dst/'chair-fit-report.json')
for mesh in m['envMeshes'][1:]:
 q=np.array(mesh['vertices']);q[:,1]*=(h+d)/h;mesh['vertices']=q.tolist()
r={'style':sty,'heightDeltaM':d,'collisionFramesBefore':old[0][0],'collisionFramesAfter':best[0][0],'failedSeatSamplesBefore':old[0][1],'failedSeatSamplesAfter':best[0][1],'maxCollisionDepthM':best[1],'minSeatGapM':float(best[2].min()),'maxSeatGapM':float(best[2].max()),'scope':'Static illustrated chair only, no change to native physics.'};m['qa']['chairRefinement']=r;(dst/'meta.json').write_text(json.dumps(m));(dst/'chair-refinement-report.json').write_text(json.dumps(r,indent=2));print(json.dumps(r))
