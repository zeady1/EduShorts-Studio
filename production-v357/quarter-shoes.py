"""Correct the missing quarter-view footwear on the existing seated and stair clips; preserve ankle and sole heights."""
from pathlib import Path
import sys,json,shutil,numpy as np
P=Path(__file__).resolve().parent;sys.path.insert(0,str(P.parent/'production-v355'));from audit import F

def run(src,dst):
 assert not dst.exists();m=json.loads((src/'meta.json').read_text());r=json.loads((src/'contact-report.json').read_text());style=m['qa']['style'];sp=F.MANIFEST[style]['parts'];alpha=json.loads((P.parent/'production-v352/alpha-samples.json').read_text())[style];v=np.fromfile(src/'vertices.bin',np.float32).reshape(-1,m['count'],3);o=v.copy();st=np.cumsum([0]+[p['count'] for p in m['parts']]);ids={(p['actor'],p['name']):i for i,p in enumerate(m['parts'])};boxes=[(np.min(x['vertices'],0),np.max(x['vertices'],0)) for x in m['envMeshes'][1:]];records=[];up=np.array([0.,1.,0.]);uv={k:{t:np.array(z) for t,z in a.items()} for k,a in alpha.items()}
 def q(f,i):return v[f,st[i]:st[i+1]].astype(float)
 def pts(q,name,mode):return F.sample(q,uv[name][mode])
 def supportfrac(sole,y):
  inside=np.ones(len(sole),bool) if abs(y)<.003 else np.zeros(len(sole),bool)
  for lo,hi in boxes:
   fp=(sole[:,0]>=lo[0]-.003)&(sole[:,0]<=hi[0]+.003)&(sole[:,2]>=lo[2]-.003)&(sole[:,2]<=hi[2]+.003)
   if abs(y)<.003 and hi[1]>.003:inside &= ~fp
   elif abs(y-hi[1])<.004:inside |= fp
  return float(inside.mean())
 for f,fr in enumerate(m['frames']):
  for i in fr['visibleParts']:
   p=m['parts'][i];name=p['name'];actor=p['actor']
   if name not in ('footL','footR') or m['qa']['kind'] not in ('sit','stairs'):continue
   right=F.unit(np.cross(np.array(fr['camera']['target'])-fr['camera']['position'],up));assert right[2]>.2,'quarter camera heading changed';newname=name+'_side';j=ids[actor,newname];old=q(f,i);A=F.anchor(old,sp[name],'a');low=float(pts(old,name,'edge')[:,1].min());new=sp[newname];x0,y0,x1,y1=new['sourceRect'];xy=np.array([[x0,y0],[x1,y0],[x1,y1],[x0,y1]])-new['a'];unit=F.norm(old[1]-old[0])/(sp[name]['sourceRect'][2]-sp[name]['sourceRect'][0]);vert=pts(np.c_[xy,np.zeros(4)],newname,'edge')[:,1].max();assert vert>0 and A[1]>low;sy=(A[1]-low)/vert;side='R' if name=='footL' else 'L';support=r['results'][f]['poses'][actor]['stance'][side];records.append((f,i,j,A,low,right,xy,unit,sy,support,side,newname))
 def trial(scale):
  hits=fails=0;minfrac=1.;maxheight=0.;output=[]
  for f,i,j,A,low,right,xy,unit,sy,support,side,newname in records:
   newq=A+xy[:,0,None]*unit*scale*right-xy[:,1,None]*sy*up;pp=pts(newq,newname,'grid');edge=pts(newq,newname,'edge');loy=float(edge[:,1].min());sole=edge[edge[:,1]<=loy+.015];hits+=int(any(np.any(np.all((pp>lo+.003)&(pp<hi-.003),1)) for lo,hi in boxes));maxheight=max(maxheight,abs(loy-low))
   if support['stance']:
    frac=supportfrac(sole,support['supportY']);minfrac=min(minfrac,frac);fails+=int(frac<.25 or abs(loy-support['supportY'])>.004)
   output.append((f,i,j,newq))
  return hits,fails,minfrac,maxheight,output
 tests=[(s,trial(s)) for s in [.55,.60,.65,.70,.75,.80,.85,.90,1.0]];eligible=[x for x in tests if x[1][0]==0 and x[1][1]==0];selected=min(eligible,key=lambda x:(abs(x[0]-.75),-x[1][2])) if eligible else None
 if records and not selected:raise RuntimeError('No safe quarter-shoe fit '+str([(s,t[:4]) for s,t in tests]))
 if selected:
  s,t=selected
  for f,i,j,newq in t[4]:o[f,st[j]:st[j+1]]=newq;m['frames'][f]['visibleParts']=[j if x==i else x for x in m['frames'][f]['visibleParts']]
 else:s=None
 dst.mkdir(parents=True);o.tofile(dst/'vertices.bin');shutil.copyfile(src/'contact-report.json',dst/'contact-report.json');report={'kind':m['qa']['kind'],'mode':m['qa']['mode'],'style':style,'replacedFootSamples':len(records),'anatomicalLeftSamples':sum(x[-2]=='L' for x in records),'anatomicalRightSamples':sum(x[-2]=='R' for x in records),'widthScale':s,'tests':[{'widthScale':s,'shoeCollisionSamples':t[0],'failedSupportSamples':t[1],'minSupportFraction':t[2],'soleHeightDeltaM':t[3]} for s,t in tests], 'scope':'Quarter-view art correction for fixed +Z facing seated/stair clips; both toes face projected heading; level sole and original ankle preserved. Not native repair.'};m['qa']['quarterShoes']=report;(dst/'meta.json').write_text(json.dumps(m));(dst/'shoe-review.json').write_text(json.dumps(report,indent=2));return report
if __name__=='__main__':print(json.dumps(run(Path(sys.argv[1]),Path(sys.argv[2]))))
