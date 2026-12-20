"""Isolated fixed-length presentation IK; input V3.53 exported vertices, no native mutation.
Retains foot anchors/sole heights and contact hand markers if reachable. Shared symmetric
lengths per style across scenes; bounded body translation to preserve reachable legs.
Reports unreachable/clamped wrists, body offsets, collision samples and seams separately.
"""
from pathlib import Path
import json,sys,shutil,math
import numpy as np
P=Path(__file__).parent
MANIFEST=json.loads((P.parent/'production-v349/art/manifest.json').read_text())
ALPHA=json.loads((P/'alpha-samples.json').read_text())
# Selected conservative lengths in meters, common for L/R and all clips. Not native bone lengths.
LEGS={'cartoon':(.323,.337),'advanced-stickman':(.334,.339)}

def norm(a): return float(np.linalg.norm(a))
def unit(a):
 d=norm(a)
 if d<1e-10: raise ValueError('degenerate axis')
 return a/d

def anchor(q,s,k):
 x0,y0,x1,y1=s['sourceRect'];u,v=(np.array(s[k])-[x0,y0])/[x1-x0,y1-y0];return q[0]+u*(q[1]-q[0])+v*(q[3]-q[0])
def sample(q,uv):return q[0]+uv[:,0:1]*(q[1]-q[0])+uv[:,1:2]*(q[3]-q[0])
def fit(q,s,A,B):
 a=np.array(s['a']);e=unit(np.array(s['b'])-a);perp=np.array([-e[1],e[0]]);L=norm(np.array(s['b'])-a)
 x0,y0,x1,y1=s['sourceRect'];xy=np.array([[x0,y0],[x1,y0],[x1,y1],[x0,y1]])-a
 old=unit(anchor(q,s,'b')-anchor(q,s,'a'));new=unit(B-A)
 widthvec=(q[1]-q[0])/(x1-x0)*perp[0]+(q[3]-q[0])/(y1-y0)*perp[1]
 widthvec-=old*np.dot(widthvec,old);w=norm(widthvec);across=widthvec-new*np.dot(widthvec,new)
 if norm(across)<1e-8:across=np.cross(new,[0,0,1] if abs(new[2])<.9 else [1,0,0])
 return A+(xy@e)[:,None]*(B-A)/L+(xy@perp)[:,None]*unit(across)*w

def joint(A,B,l1,l2,pole):
 d=norm(B-A)
 if d<abs(l1-l2)+1e-7 or d>l1+l2-1e-7:raise ValueError('unreachable fixed lengths')
 u=(B-A)/d;p=pole-u*np.dot(pole,u)
 if norm(p)<1e-8:
  ref=np.eye(3)[np.argmin(abs(u))];p=ref-u*np.dot(ref,u)
 x=(l1*l1-l2*l2+d*d)/(2*d);r=math.sqrt(max(0,l1*l1-x*x));return A+u*x,unit(p),u,r

def bounded_body(hips,feet,r):
 shift=np.zeros(3)
 for _ in range(64):
  for h,a in zip(hips,feet):
   d=h+shift-a;length=norm(d)
   if length>r:shift-=d*(1-r/length)
  if all(norm(h+shift-a)<=r+1e-8 for h,a in zip(hips,feet)):break
 return shift

def run(src,dst):
 assert not dst.exists();m=json.loads((src/'meta.json').read_text());sty=m['qa']['style'];kind=m['qa']['kind'];sp=MANIFEST[sty]['parts'];unitM=2.45/(MANIFEST[sty]['body']['bottom']-MANIFEST[sty]['body']['top']);l1,l2=LEGS[sty]
 arm=[sum(norm(np.subtract(sp[k+s]['b'],sp[k+s]['a'])) for s in 'LR')*.5*unitM for k in ('upper','lower')]
 v=np.fromfile(src/'vertices.bin',np.float32).reshape(-1,m['count'],3);o=v.copy();starts=np.cumsum([0]+[x['count'] for x in m['parts']]);ids={(x['actor'],x['name']):i for i,x in enumerate(m['parts'])};actors=sorted({a for a,n in ids});uv={n:np.array(x['grid']) for n,x in ALPHA[sty].items()};boxes=[(np.min(x['vertices'],0),np.max(x['vertices'],0)) for x in m['envMeshes'][1:]]
 def name(i):return m['parts'][i]['name']
 def get(a,f,i):return a[f,starts[i]:starts[i+1]].astype(float)
 def put(f,i,q):o[f,starts[i]:starts[i+1]]=q
 def a(f,i,k,arr=o):return anchor(get(arr,f,i),sp[name(i)],k)
 def hit(q,i):
  pp=sample(q,uv[name(i)]);count=0;depth=0.
  for lo,hi in boxes:
   inside=np.all((pp>lo+.003)&(pp<hi-.003),1);count+=int(inside.sum())
   if inside.any():depth=max(depth,float(np.min(np.minimum(pp[inside]-lo,hi-pp[inside]),axis=1).max()))
  return count,depth
 def choose(f,i,j,A,B,L1,L2,old,previous,collision=True):
  C,p,u,r=joint(A,B,L1,L2,old-A);q=np.cross(u,p);q1,q2=get(o,f,i),get(o,f,j);best=None
  # Prefer original knee bend plane; allow moderate rotation away from obstacles, not flipping backward.
  for angle in ([0,15,-15,30,-30,45,-45,60,-60,90,-90] if collision and boxes else [0]):
   t=math.radians(angle);K=C+r*(math.cos(t)*p+math.sin(t)*q);x,y=fit(q1,sp[name(i)],A,K),fit(q2,sp[name(j)],K,B)
   h1,d1=hit(x,i) if collision else (0,0);h2,d2=hit(y,j) if collision else (0,0)
   # Avoid collision, then prefer original bend. Preserve continuity of the correction vector.
   delta=K-old;cost=(h1+h2>0,h1+h2,max(d1,d2),norm(delta)**2+.25*norm(delta-previous)**2+.00001*angle*angle)
   if best is None or cost<best[0]:best=(cost,K,x,y,delta)
  _,K,x,y,delta=best;put(f,i,x);put(f,j,y);return delta
 max_shift=max_wrist=max_seam=max_err=max_foot=0.;clamp_frames=set();reach_failure=[];length_checks=0;marker_gaps=[];max_angular_step=0.;previous={};body_shifts=[];wrist_deltas=[]
 # Static handshake hips lifted together by same delta, preserving original hand marker separation.
 handshift=np.zeros(3)
 if kind=='handshake':
  needs=[]
  for actor in actors:
   for side in 'LR':
    ti=ids[actor,'thigh'+side];fi=next(i for i in m['frames'][0]['visibleParts'] if m['parts'][i]['actor']==actor and name(i).startswith('foot'+side));d=a(0,ti,'a')-a(0,fi,'a');needs.append(math.sqrt(max(0,(l1+l2-.009)**2-d[0]**2-d[2]**2))-d[1])
  handshift[1]=max(0,min(needs))
 for f,fr in enumerate(m['frames']):
  frame_shifts=[]
  for actor in actors:
   legs=[];arms=[]
   for side in 'LR':
    ti,si=ids[actor,'thigh'+side],ids[actor,'shin'+side];fi=next(i for i in fr['visibleParts'] if m['parts'][i]['actor']==actor and name(i).startswith('foot'+side));legs.append((side,ti,si,fi,a(f,ti,'a'),a(f,fi,'a'),a(f,ti,'b')))
   shift=handshift.copy() if kind=='handshake' else bounded_body([x[4] for x in legs],[x[5] for x in legs],l1+l2-.009)
   if norm(shift)>.18:raise ValueError(f'body translation exceeds bound: {f} {norm(shift)}')
   frame_shifts.append(shift.tolist());max_shift=max(max_shift,norm(shift))
   for i,p in enumerate(m['parts']):
    if p['actor']==actor and not name(i).startswith(('foot','thigh','shin')):put(f,i,get(o,f,i)+shift)
   for side,ti,si,fi,H,A,K in legs:
    H=H+shift;key=(actor,'leg',side);previous[key]=choose(f,ti,si,H,A,l1,l2,K+shift,previous.get(key,np.zeros(3)))
    max_foot=max(max_foot,norm(a(f,fi,'a')-a(f,fi,'a',v)))
    for i,L in ((ti,l1),(si,l2)):max_err=max(max_err,abs(norm(a(f,i,'a')-a(f,i,'b'))-L));length_checks+=1
    max_seam=max(max_seam,norm(a(f,ti,'b')-a(f,si,'a')),norm(a(f,si,'b')-a(f,fi,'a')))
   for side in 'LR':
    ui,li=ids[actor,'upper'+side],ids[actor,'lower'+side];hi=next(i for i in fr['visibleParts'] if m['parts'][i]['actor']==actor and name(i).startswith('hand'+side));S,W,E=a(f,ui,'a'),a(f,hi,'a'),a(f,ui,'b');d=W-S;length=norm(d);dist=np.clip(length,abs(arm[0]-arm[1])+.001,sum(arm)-.0005);W2=S+unit(d)*dist;delta=W2-W;max_wrist=max(max_wrist,norm(delta))
    if norm(delta)>1e-5:clamp_frames.add(f)
    for i,p in enumerate(m['parts']):
     if p['actor']==actor and name(i).startswith('hand'+side):put(f,i,get(o,f,i)+delta)
    key=(actor,'arm',side);previous[key]=choose(f,ui,li,S,W2,*arm,E,previous.get(key,np.zeros(3)))
    for i,L in ((ui,arm[0]),(li,arm[1])):max_err=max(max_err,abs(norm(a(f,i,'a')-a(f,i,'b'))-L));length_checks+=1
    max_seam=max(max_seam,norm(a(f,ui,'b')-a(f,li,'a')),norm(a(f,li,'b')-a(f,hi,'a')))
  body_shifts.append(frame_shifts)
  if kind=='handshake' and fr['heading']=='shake':
   marks=[]
   for actor in actors:
    hi=next(i for i in fr['visibleParts'] if m['parts'][i]['actor']==actor and name(i).startswith('handL_handshake'));marks.append(a(f,hi,'a')+.48*(a(f,hi,'b')-a(f,hi,'a')))
   marker_gaps.append(norm(marks[0]-marks[1]))
 # Final sampling independent of solver candidate scoring.
 collision_frames=[];depth=0.;floor_frames=[];frame_fail=[]
 for f,fr in enumerate(m['frames']):
  hit_frame=False;floor=False;C=np.array(fr['camera']['position']);F=unit(np.array(fr['camera']['target'])-C);R=unit(np.cross(F,[0,1,0]));U=np.cross(R,F);factor=math.tan(math.radians(m['fov'])/2)
  for i in fr['visibleParts']:
   q=get(o,f,i);count,dep=hit(q,i);hit_frame|=count>0;depth=max(depth,dep);pts=sample(q,uv[name(i)]);floor|=float(pts[:,1].min())<-.004;cam=(q-C)@np.stack([R,U,F],axis=1)
   if np.any(cam[:,2]<=0) or np.max(np.abs(cam[:,1]/(cam[:,2]*factor)))>1 or np.max(np.abs(cam[:,0]/(cam[:,2]*factor*360/640)))>1:frame_fail.append(f)
  if hit_frame:collision_frames.append(f)
  if floor:floor_frames.append(f)
 assert np.isfinite(o).all() and max_err<2e-6 and max_seam<2e-6 and max_foot<1e-8
 result={'style':sty,'kind':kind,'mode':m['qa']['mode'],'frames':len(v),'fixedLengthChecks':length_checks,'lengthsM':{'upper':arm[0],'lower':arm[1],'thigh':l1,'shin':l2},'maxLengthErrorM':max_err,'maxJointSeamM':max_seam,'maxFootAnchorChangeM':max_foot,'maxBodyTranslationM':max_shift,'maxWristClampM':max_wrist,'wristClampedFrames':len(clamp_frames),'sampledContactMarkerMaxGapM':max(marker_gaps,default=None),'sampledContactFrames':len(marker_gaps),'renderedFurnitureCollisionFrames':len(collision_frames),'collisionIndices':collision_frames,'maxRenderedCollisionDepthM':depth,'floorPenetrationFrames':len(floor_frames),'framingFailures':len(set(frame_fail)),'nativeFailureFrames':m['qa']['nativeFailureFrames'],'nativePlanPass':m['qa']['nativePlanPass'],'productionApproved':False,'scope':'Fixed symmetric illustrated upper/lower arm and thigh/shin lengths across clips; existing floor-supported feet retained; body shift bounded at 18cm; wrist reach clamp counted. Opaque planar sample collision only. Native bones, physical contacts, camera, hand/foot shape unchanged; not physical approval.'}
 dst.mkdir(parents=True);o.tofile(dst/'vertices.bin');shutil.copyfile(src/'contact-report.json',dst/'contact-report.json');m['qa']['fixedRetarget']=result;m['qa']['productionApproved']=False;(dst/'meta.json').write_text(json.dumps(m));(dst/'fixed-report.json').write_text(json.dumps(result,indent=2));print(json.dumps(result))
if __name__=='__main__':run(Path(sys.argv[1]),Path(sys.argv[2]))
