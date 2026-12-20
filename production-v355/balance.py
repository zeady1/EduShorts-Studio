"""V3.55 isolated rigid pelvis leveling and fixed-length limb IK, static handshake.
Keeps foot and hand artwork fixed in world space, no native or camera changes.
"""
from pathlib import Path
import importlib.util,json,sys,shutil,math
import numpy as np
P=Path(__file__).resolve().parent
spc=importlib.util.spec_from_file_location('fixed',P.parent/'production-v354/fixed-retarget.py');F=importlib.util.module_from_spec(spc);spc.loader.exec_module(F)
class Rotation:
 @staticmethod
 def from_rotvec(rot):
  theta=F.norm(rot);axis=rot/theta if theta else np.array([1.,0.,0.]);K=np.array([[0,-axis[2],axis[1]],[axis[2],0,-axis[0]],[-axis[1],axis[0],0]]);M=np.eye(3)+math.sin(theta)*K+(1-math.cos(theta))*(K@K)
  return type('Rot',(),{'apply':lambda self,q:np.asarray(q)@M.T})()

def run(src,dst):
 m=json.loads((src/'meta.json').read_text());sty=m['qa']['style'];spec=F.MANIFEST[sty]['parts'];lengths=m['qa']['fixedRetarget']['lengthsM'];l1,l2=lengths['thigh'],lengths['shin'];u1,u2=lengths['upper'],lengths['lower'];v=np.fromfile(src/'vertices.bin',np.float32).reshape(-1,m['count'],3);o=v.copy();starts=np.cumsum([0]+[p['count'] for p in m['parts']]);ids={(p['actor'],p['name']):i for i,p in enumerate(m['parts'])};actors=sorted({x[0] for x in ids});
 def get(arr,f,i):return arr[f,starts[i]:starts[i+1]].astype(float)
 def put(f,i,q):o[f,starts[i]:starts[i+1]]=q
 def a(arr,f,i,k):return F.anchor(get(arr,f,i),spec[m['parts'][i]['name']],k)
 def visible(f,actor,prefix):return next(i for i in m['frames'][f]['visibleParts'] if m['parts'][i]['actor']==actor and m['parts'][i]['name'].startswith(prefix))
 def bend(H,K,A):return math.degrees(math.acos(np.clip(np.dot(F.unit(K-H),F.unit(A-K)),-1,1)))
 reports=[];err=seam=0.;checks=0;max_move=0.
 for actor in actors:
  hips=np.array([a(v,0,ids[actor,'thigh'+s],'a') for s in 'LR']);feet=np.array([a(v,0,visible(0,actor,'foot'+s),'a') for s in 'LR']);c=hips.mean(0);d=F.unit(hips[1]-hips[0]);flat=F.unit(d*np.array([1,0,1]));axis=F.unit(np.cross(d,flat));theta=math.acos(np.clip(np.dot(d,flat),-1,1));base=[]
  for s in 'LR':
   ti=ids[actor,'thigh'+s];base.append(bend(a(v,0,ti,'a'),a(v,0,ti,'b'),a(v,0,visible(0,actor,'foot'+s),'a')))
  # Search rigid pelvis tilt and vertical shift, respecting fixed foot and hand targets on EVERY frame.
  best=None
  # Cache shoulder/wrist samples over whole sequence.
  S=np.array([[a(v,f,ids[actor,'upper'+s],'a') for s in 'LR'] for f in range(len(v))]);W=np.array([[a(v,f,visible(f,actor,'hand'+s),'a') for s in 'LR'] for f in range(len(v))]);
  for frac in np.linspace(0,1,21):
   R=Rotation.from_rotvec(axis*theta*frac);h=R.apply(hips-c)+c;sh=R.apply((S-c).reshape(-1,3)).reshape(S.shape)+c
   for lift in np.linspace(-.02,.09,111):
    H=h+[0,lift,0];D=np.linalg.norm(H-feet,axis=1);dist=np.linalg.norm(sh+[0,lift,0]-W,axis=2)
    if (D>=l1+l2-.0005).any() or (D<=abs(l1-l2)+.001).any() or (dist>=u1+u2-.0001).any() or (dist<=abs(u1-u2)+.0001).any():continue
    angles=np.degrees(np.arccos(np.clip((D*D-l1*l1-l2*l2)/(2*l1*l2),-1,1)))
    cost=float(np.mean((angles-12)**2)+.75*(angles[0]-angles[1])**2+25*(1-frac)**2+80*lift**2)
    if best is None or cost<best[0]:best=(cost,R,lift,angles,frac)
  if best is None:raise ValueError('no feasible stance')
  cost,R,lift,angles,frac=best
  if max(angles)>max(base)+1e-6 or np.mean((angles-12)**2)>=np.mean((np.array(base)-12)**2):
   reports.append({'actor':actor,'beforeKneeBendDeg':base,'afterKneeBendDeg':base,'pelvisLevelFraction':0,'liftM':0,'rejected':'would worsen knee bend'});continue
  delta=np.array([0,lift,0]);reports.append({'actor':actor,'beforeKneeBendDeg':base,'afterKneeBendDeg':angles.tolist(),'pelvisLevelFraction':float(frac),'liftM':float(lift)})
  for f in range(len(v)):
   # Rigid transform upper body except hands, feet and limbs; original hand poses remain exact.
   for i,p in enumerate(m['parts']):
    if p['actor']==actor and not p['name'].startswith(('foot','hand','thigh','shin','upper','lower')):
     q=get(v,f,i);put(f,i,R.apply(q-c)+c+delta)
   for s in 'LR':
    for first,second,end,L1,L2 in [('thigh','shin','foot',l1,l2),('upper','lower','hand',u1,u2)]:
     i,j=ids[actor,first+s],ids[actor,second+s];k=visible(f,actor,end+s);A0=a(v,f,i,'a');K0=a(v,f,i,'b');A=R.apply(A0-c)+c+delta;B=a(v,f,k,'a');pole=R.apply(K0-A0);C,p,_,r=F.joint(A,B,L1,L2,pole);K=C+p*r
     for ix,X,Y,L in [(i,A,K,L1),(j,K,B,L2)]:
      q=get(v,f,ix);put(f,ix,F.fit(q,spec[m['parts'][ix]['name']],X,Y));err=max(err,abs(F.norm(a(o,f,ix,'a')-a(o,f,ix,'b'))-L));checks+=1
     seam=max(seam,F.norm(a(o,f,i,'b')-a(o,f,j,'a')),F.norm(a(o,f,j,'b')-a(o,f,k,'a')))
  max_move=max(max_move,float(abs(lift)))
 for i,p in enumerate(m['parts']):
  if p['name'].startswith(('foot','hand')):assert np.array_equal(v[:,starts[i]:starts[i+1]],o[:,starts[i]:starts[i+1]])
 assert err<2e-6 and seam<2e-6 and np.isfinite(o).all()
 dst.mkdir(parents=True);o.tofile(dst/'vertices.bin');shutil.copyfile(src/'contact-report.json',dst/'contact-report.json');r={'style':sty,'frames':len(v),'checks':checks,'maxLengthErrorM':err,'maxSeamM':seam,'handsAndFeetUnchanged':True,'actors':reports,'scope':'Static presentation-only stance; native physics unchanged; no force or grip proof.'};m['qa']['balanceV355']=r;(dst/'meta.json').write_text(json.dumps(m));(dst/'balance-report.json').write_text(json.dumps(r,indent=2));print(json.dumps(r))
if __name__=='__main__':run(Path(sys.argv[1]),Path(sys.argv[2]))
