"""Fixed-length, small smooth seated root corrections, with unchanged chair and feet."""
from pathlib import Path
import importlib.util,json,sys,shutil,math
import numpy as np
P=Path(__file__).resolve().parent
spc=importlib.util.spec_from_file_location('fixed',P.parent/'production-v354/fixed-retarget.py');F=importlib.util.module_from_spec(spc);spc.loader.exec_module(F)
def run(src,dst):
 m=json.loads((src/'meta.json').read_text());sty=m['qa']['style'];spec=F.MANIFEST[sty]['parts'];lengths=m['qa']['fixedRetarget']['lengthsM'];l1,l2=lengths['thigh'],lengths['shin'];v=np.fromfile(src/'vertices.bin',np.float32).reshape(-1,m['count'],3);o=v.copy();starts=np.cumsum([0]+[p['count'] for p in m['parts']]);ids={p['name']:i for i,p in enumerate(m['parts'])};uv={n:np.array(x['grid']) for n,x in F.ALPHA[sty].items()};boxes=[(np.min(x['vertices'],0),np.max(x['vertices'],0)) for x in m['envMeshes'][1:]]
 def get(f,i):return v[f,starts[i]:starts[i+1]].astype(float)
 def a(q,i,k):return F.anchor(q,spec[m['parts'][i]['name']],k)
 def assess(qs,f):
  gap=[];hits=0
  for i in m['frames'][f]['visibleParts']:
   n=m['parts'][i]['name'];q=qs[i];pp=F.sample(q,uv[n]);
   for lo,hi in boxes:hits+=int(np.any(np.all((pp>lo+.003)&(pp<hi-.003),1)))
   if n.startswith(('thigh','torso')):
    lo,hi=boxes[0];inside=(pp[:,0]>=lo[0]-.003)&(pp[:,0]<=hi[0]+.003)&(pp[:,2]>=lo[2]-.003)&(pp[:,2]<=hi[2]+.003);gap.extend(pp[inside,1]-hi[1])
  return hits,min(gap,default=10.)
 def candidate(f,dy):
  qs=[get(f,i) for i in range(len(m['parts']))];delta=np.array([0,dy,0]);
  for i,p in enumerate(m['parts']):
   if not p['name'].startswith(('foot','thigh','shin')):qs[i]+=delta
  for s in 'LR':
   i,j=ids['thigh'+s],ids['shin'+s];k=next(i for i in m['frames'][f]['visibleParts'] if m['parts'][i]['name'].startswith('foot'+s));H=a(qs[i],i,'a')+delta;K=a(qs[i],i,'b');A=a(qs[k],k,'a');C,p,u,r=F.joint(H,A,l1,l2,K-H);K2=C+r*p;qs[i]=F.fit(qs[i],spec['thigh'+s],H,K2);qs[j]=F.fit(qs[j],spec['shin'+s],K2,A)
  return qs
 frames=[f for f,fr in enumerate(m['frames']) if fr['heading'] in ('seated','lean-to-rise')];bad=[]
 for f in frames:
  h,g=assess([get(f,i) for i in range(len(m['parts']))],f)
  if not -.003<=g<=.015:bad.append(f)
 # Search a smooth, compact correction with peak 2–10 mm around failed frames.
 best=None
 for amp in np.arange(.002,.0101,.0005):
  for width in [1.5,2.,2.5,3.,4.]:
   corrections=np.array([-amp*max([max(0,1-abs(f-b)/width)**2*(1+2*min(1,abs(f-b)/width)) for b in bad] or [0]) for f in range(len(v))]);changes={};fail=0;hit=0;gaps=[];valid=True
   for f in np.where(abs(corrections)>1e-8)[0]:
    try:qs=candidate(f,corrections[f])
    except ValueError:valid=False;break
    h,g=assess(qs,f);hit+=h
    if f in frames:fail+=not -.003<=g<=.015;gaps.append(g)
    changes[f]=qs
   if not valid:continue
   cost=(hit,fail,amp, np.max(abs(np.diff(corrections))))
   if best is None or cost<best[0]:best=(cost,changes,corrections,gaps)
 if best is None or best[0][0] or best[0][1]>=len(bad):raise ValueError('no safe correction')
 _,changes,corrections,gaps=best
 for f,qs in changes.items():
  for i,q in enumerate(qs):o[f,starts[i]:starts[i+1]]=q
 # Check every frame, including old data.
 err=seam=0.;hitframes=0;failed=[]
 for f in range(len(v)):
  qs=[o[f,starts[i]:starts[i+1]].astype(float) for i in range(len(m['parts']))];h,g=assess(qs,f);hitframes+=bool(h)
  if f in frames and not -.003<=g<=.015:failed.append(f)
  for s in 'LR':
   for n1,n2,end,L1,L2 in [('thigh','shin','foot',l1,l2),('upper','lower','hand',lengths['upper'],lengths['lower'])]:
    i,j=ids[n1+s],ids[n2+s];k=next(i for i in m['frames'][f]['visibleParts'] if m['parts'][i]['name'].startswith(end+s));err=max(err,abs(F.norm(a(qs[i],i,'a')-a(qs[i],i,'b'))-L1),abs(F.norm(a(qs[j],j,'a')-a(qs[j],j,'b'))-L2));seam=max(seam,F.norm(a(qs[i],i,'b')-a(qs[j],j,'a')),F.norm(a(qs[j],j,'b')-a(qs[k],k,'a')))
 assert err<2e-6 and seam<2e-6 and not hitframes and not failed
 for i,p in enumerate(m['parts']):
  if p['name'].startswith('foot'):assert np.array_equal(v[:,starts[i]:starts[i+1]],o[:,starts[i]:starts[i+1]])
 dst.mkdir(parents=True);o.tofile(dst/'vertices.bin');shutil.copyfile(src/'contact-report.json',dst/'contact-report.json');r={'style':sty,'frames':len(v),'failedBefore':bad,'failedAfter':failed,'collisionFramesAfter':hitframes,'adjustedFrames':list(map(int,changes)),'maxRootCorrectionM':float(max(abs(corrections))),'maxFrameDeltaM':float(max(abs(np.diff(corrections)))),'maxLengthErrorM':err,'maxSeamM':seam,'scope':'Sampled illustrated seat support, not native physics; static chair unchanged.'};m['qa']['seatV355']=r;(dst/'meta.json').write_text(json.dumps(m));(dst/'seat-report.json').write_text(json.dumps(r,indent=2));print(json.dumps(r))
if __name__=='__main__':run(Path(sys.argv[1]),Path(sys.argv[2]))
