"""Static illustrated chair fitting; no native rig or collision geometry changes.
Creates a separate export and retains source report. Sampled planar diagnostic only.
"""
from pathlib import Path
import json,sys,numpy as np,shutil
p=Path(__file__).parent; src=Path(sys.argv[1]); dst=Path(sys.argv[2]); assert not dst.exists(); m=json.loads((src/'meta.json').read_text()); assert m['qa']['kind']=='sit'; v=np.memmap(src/'vertices.bin',dtype=np.float32,mode='r').reshape(-1,m['count'],3); a=json.loads((p/'alpha-samples.json').read_text())[m['qa']['style']]; starts=np.cumsum([0]+[x['count'] for x in m['parts']]); boxes=np.array([(np.min(x['vertices'],axis=0),np.max(x['vertices'],axis=0)) for x in m['envMeshes'][1:]]);cx=boxes[0,:,0].mean();baseH=boxes[0,1,1]
uvs={n:np.array(d['grid']) for n,d in a.items()}; allpts=[]; support=[]; seatframes=[]
for n,fr in enumerate(m['frames']):
 pts=[];sp=[]
 for i in fr['visibleParts']:
  name=m['parts'][i]['name'];q=v[n,starts[i]:starts[i+1]].astype(float);uv=uvs[name]; pp=q[0]+uv[:,0:1]*(q[1]-q[0])+uv[:,1:2]*(q[3]-q[0]);pts.append(pp)
  if name.startswith(('thigh','torso')):sp.append(pp)
 allpts.append(np.concatenate(pts));support.append(np.concatenate(sp));
 if fr['heading'] in ('seated','lean-to-rise'):seatframes.append(n)
def transform(w,z,h):
 b=boxes.copy(); b[:,:,0]=cx+(b[:,:,0]-cx)*w; b[:,:,2]+=z; b[:,:,1]*=h/baseH;return b

def gaps(b):
 lo,hi=b[0];out=[]
 for n in seatframes:
  s=support[n];mask=(s[:,0]>=lo[0]-.003)&(s[:,0]<=hi[0]+.003)&(s[:,2]>=lo[2]-.003)&(s[:,2]<=hi[2]+.003);out.append(float(s[mask,1].min()-hi[1]) if mask.any() else 10.)
 return np.array(out)
def collision(b,frames,step=1):
 hits=0;depth=0.
 for n in frames:
  pp=allpts[n][::step];hit=False
  for lo,hi in b:
   inside=np.all((pp>lo+.003)&(pp<hi-.003),axis=1)
   if inside.any():hit=True;depth=max(depth,float(np.min(np.minimum(pp[inside]-lo,hi-pp[inside]),axis=1).max()))
  hits+=int(hit)
 return hits,depth

def evaluate(w,z,h,frames,step):
 b=transform(w,z,h);g=gaps(b);hits,dep=collision(b,frames,step);miss=int(((g<-.003)|(g>.015)).sum());err=float(np.mean(np.maximum(0,np.maximum(-g-.003,g-.015))));return (hits,miss,err,dep,abs(w-1)*.1+abs(z)+abs(h-baseH)),(w,z,h)
# Search static chair position, width and height only, not frame-by-frame animation.
coarse=[];frames=range(0,len(allpts),6)
for w in [1,1.15,1.30,1.45]:
 for z in [0,-.04,-.08,-.12,-.16,-.20]:
  g=gaps(transform(w,z,baseH)); h0=baseH+float(np.min(g))-.002
  if not .28<=h0<=.62:continue
  for h in [h0,max(.28,h0-.015),min(.62,h0+.012)]:coarse.append(evaluate(w,z,h,frames,4))
# Include unchanged chair; final choice measured on all frames and full sample grid.
coarse.append(evaluate(1,0,baseH,frames,4)); candidates=[p for _,p in sorted(coarse)[:8]]+[(1,0,baseH)]; best=min(evaluate(*c,range(len(allpts)),1) for c in candidates);w,z,h=best[1];b=transform(w,z,h);old=evaluate(1,0,baseH,range(len(allpts)),1);g=gaps(b)
dst.mkdir(parents=True);shutil.copyfile(src/'vertices.bin',dst/'vertices.bin');shutil.copyfile(src/'contact-report.json',dst/'contact-report.json')
for mesh in m['envMeshes'][1:]:
 q=np.array(mesh['vertices']);q[:,0]=cx+(q[:,0]-cx)*w;q[:,2]+=z;q[:,1]*=h/baseH;mesh['vertices']=q.tolist()
report={'style':m['qa']['style'],'candidateCount':len(coarse),'widthScale':w,'backOffsetM':z,'seatHeightBeforeM':baseH,'seatHeightAfterM':h,'collisionFramesBefore':old[0][0],'collisionFramesAfter':best[0][0],'seatFailuresBefore':old[0][1],'seatFailuresAfter':best[0][1],'seatSamples':len(seatframes),'maxCollisionDepthAfterM':best[0][3],'minSeatGapM':float(g.min()),'maxSeatGapM':float(g.max()),'scope':'Static rendered chair sizing; original native geometry/QA unchanged. No force or continuous collision validation. Sampled opaque planar geometry only.'}
m['qa']['staticChairFit']=report;(dst/'meta.json').write_text(json.dumps(m));(dst/'chair-fit-report.json').write_text(json.dumps(report,indent=2));print(json.dumps(report))
