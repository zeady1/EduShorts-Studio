"""Independent all-frame planar verification of exported V3.55 candidates."""
import json,sys,importlib.util,math
from pathlib import Path
import numpy as np
P=Path(__file__).parent;s=importlib.util.spec_from_file_location('fixed',P.parent/'production-v354/fixed-retarget.py');F=importlib.util.module_from_spec(s);s.loader.exec_module(F)
def audit(root):
 m=json.loads((root/'meta.json').read_text());qa=m['qa'];sty=qa['style'];sp=F.MANIFEST[sty]['parts'];l=qa['fixedRetarget']['lengthsM'];v=np.fromfile(root/'vertices.bin',np.float32).reshape(-1,m['count'],3);starts=np.cumsum([0]+[p['count'] for p in m['parts']]);ids={(p['actor'],p['name']):i for i,p in enumerate(m['parts'])};actors=sorted({a for a,n in ids});uv={n:np.array(x['grid']) for n,x in F.ALPHA[sty].items()};boxes=[(np.min(x['vertices'],0),np.max(x['vertices'],0)) for x in m['envMeshes'][1:]];err=seam=0.;checks=0;hitframes=[];floorframes=[];outframes=[];gaps=[]
 def q(f,i):return v[f,starts[i]:starts[i+1]].astype(float)
 def a(f,i,k):return F.anchor(q(f,i),sp[m['parts'][i]['name']],k)
 for f,fr in enumerate(m['frames']):
  visible=fr['visibleParts'];C=np.array(fr['camera']['position']);forward=F.unit(np.array(fr['camera']['target'])-C);R=F.unit(np.cross(forward,[0,1,0]));U=np.cross(R,forward);factor=math.tan(math.radians(m['fov'])/2);hit=floor=out=False
  for i in visible:
   p=q(f,i);pts=F.sample(p,uv[m['parts'][i]['name']]);hit|=any(np.any(np.all((pts>lo+.003)&(pts<hi-.003),1)) for lo,hi in boxes);floor|=pts[:,1].min()<-.004;cam=(p-C)@np.stack([R,U,forward],1);out|=np.any(cam[:,2]<=0) or np.max(abs(cam[:,1]/(cam[:,2]*factor)))>1 or np.max(abs(cam[:,0]/(cam[:,2]*factor*360/640)))>1
  if hit:hitframes.append(f)
  if floor:floorframes.append(f)
  if out:outframes.append(f)
  for actor in actors:
   for side in 'LR':
    for x,y,end in [('upper','lower','hand'),('thigh','shin','foot')]:
     i,j=ids[actor,x+side],ids[actor,y+side];k=next(i for i in visible if m['parts'][i]['actor']==actor and m['parts'][i]['name'].startswith(end+side));err=max(err,abs(F.norm(a(f,i,'b')-a(f,i,'a'))-l[x]),abs(F.norm(a(f,j,'b')-a(f,j,'a'))-l[y]));seam=max(seam,F.norm(a(f,i,'b')-a(f,j,'a')),F.norm(a(f,j,'b')-a(f,k,'a')));checks+=2
  if qa['kind']=='handshake' and fr['heading']=='shake':
   marks=[]
   for actor in actors:
    i=next(i for i in visible if m['parts'][i]['actor']==actor and m['parts'][i]['name'].startswith('handL_handshake'));marks.append(a(f,i,'a')+.48*(a(f,i,'b')-a(f,i,'a')))
   gaps.append(F.norm(marks[0]-marks[1]))
 assert np.isfinite(v).all()
 r={'kind':qa['kind'],'mode':qa['mode'],'style':sty,'frames':len(v),'lengthChecks':checks,'maxLengthErrorM':err,'maxSeamM':seam,'collisionFrames':hitframes,'floorFrames':floorframes,'framingFrames':outframes,'maxIllustratedGripMarkerGapM':max(gaps,default=None),'nativeFailureFrames':qa['nativeFailureFrames'],'nativePlanPass':qa['nativePlanPass'],'presentationPass':err<2e-6 and seam<2e-6 and not(hitframes or floorframes or outframes),'balance':qa.get('balanceV355'),'seatCorrection':qa.get('seatV355')};return r
if __name__=='__main__':print(json.dumps(audit(Path(sys.argv[1]))))
