"""Fit a fixed fore/aft shoe offset for stair footage, with shin endpoint following.
Original native skeleton stays unchanged. Reject offsets worsening sampled support/collisions.
"""
from pathlib import Path
import json,sys,numpy as np,shutil
p=Path(__file__).parent;src=Path(sys.argv[1]);dst=Path(sys.argv[2]);assert not dst.exists();m=json.loads((src/'meta.json').read_text());assert m['qa']['kind']=='stairs';r=json.loads((src/'contact-report.json').read_text());sty=m['qa']['style'];a=json.loads((p/'alpha-samples.json').read_text())[sty];spec=json.loads((p.parent/'production-v349/art/manifest.json').read_text())[sty];v=np.memmap(src/'vertices.bin',dtype=np.float32,mode='r').reshape(-1,m['count'],3);starts=np.cumsum([0]+[x['count'] for x in m['parts']]);boxes=np.array([(np.min(x['vertices'],axis=0),np.max(x['vertices'],axis=0)) for x in m['envMeshes'][1:]]);uv={k:{t:np.array(z) for t,z in x.items()} for k,x in a.items()}; side='L';part=spec['parts']['shin'+side];d=np.array(part['b'])-part['a'];x0,y0,x1,y1=part['sourceRect'];weights=(np.array([[x0,y0],[x1,y0],[x1,y1],[x0,y1]])-part['a'])@d/(d@d)
cache=[]
for n,fr in enumerate(m['frames']):
 row=[]
 for i in fr['visibleParts']:
  name=m['parts'][i]['name'];q=v[n,starts[i]:starts[i+1]].astype(float);u=uv[name]['grid'];pts=q[0]+u[:,0:1]*(q[1]-q[0])+u[:,1:2]*(q[3]-q[0]);k=np.ones(len(pts)) if name.startswith('foot'+side) else weights[0]+u[:,0]*(weights[1]-weights[0])+u[:,1]*(weights[3]-weights[0]) if name=='shin'+side else np.zeros(len(pts));sole=None
  if name.startswith('foot'+side):
   e=uv[name]['edge'];sole=q[0]+e[:,0:1]*(q[1]-q[0])+e[:,1:2]*(q[3]-q[0]);sole=sole[sole[:,1]<=sole[:,1].min()+.015];support=r['results'][n]['poses'][0]['stance']['R'];
   if not support['stance']:sole=None
  row.append((pts,k,sole,support['supportY'] if sole is not None else None))
 cache.append(row)
def audit(offset):
 hits=0;dep=0.;fails=0;minfrac=1.
 for row in cache:
  hit=False
  for pp,k,sole,y in row:
   pp=pp.copy();pp[:,2]+=offset*k
   for lo,hi in boxes:
    inside=np.all((pp>lo+.003)&(pp<hi-.003),axis=1)
    if inside.any():hit=True;dep=max(dep,float(np.min(np.minimum(pp[inside]-lo,hi-pp[inside]),axis=1).max()))
   if sole is not None:
    s=sole.copy();s[:,2]+=offset;inside=np.ones(len(s),bool) if abs(y)<.003 else np.zeros(len(s),bool)
    for lo,hi in boxes:
     f=(s[:,0]>=lo[0]-.003)&(s[:,0]<=hi[0]+.003)&(s[:,2]>=lo[2]-.003)&(s[:,2]<=hi[2]+.003)
     if abs(y)<.003:inside &= ~f
     elif abs(y-hi[1])<.004:inside |= f
    fraction=float(inside.mean());minfrac=min(minfrac,fraction);fails+=int(fraction<.25)
  hits+=int(hit)
 return (fails,hits,dep,abs(offset)),minfrac
old=audit(0);candidates=[(audit(float(z)),float(z)) for z in np.linspace(-.16,.16,17)];eligible=[x for x in candidates if x[0][0][0]<=old[0][0] and x[0][0][1]<=old[0][1]];best,offset=min(eligible,key=lambda x:x[0][0]);dst.mkdir(parents=True);out=np.array(v)
for i,b in enumerate(m['parts']):
 name=b['name'];q=out[:,starts[i]:starts[i+1]]
 if name.startswith('foot'+side):q[:,:,2]+=offset
 elif name=='shin'+side:q[:,:,2]+=offset*weights
out.tofile(dst/'vertices.bin');shutil.copyfile(src/'contact-report.json',dst/'contact-report.json');report={'style':sty,'mode':m['qa']['mode'],'offsetM':offset,'collisionFramesBefore':old[0][1],'collisionFramesAfter':best[0][1],'maxCollisionDepthBeforeM':old[0][2],'maxCollisionDepthAfterM':best[0][2],'failedSoleFootprintBefore':old[0][0],'failedSoleFootprintAfter':best[0][0],'minSoleFootprintAfter':best[1],'scope':'Fixed rendered shoe offset and continuous shin-end adaptation; native solver and collision results unchanged; no force or continuous collision proof.'};m['qa']['shoeFit']=report;(dst/'meta.json').write_text(json.dumps(m));(dst/'shoe-fit-report.json').write_text(json.dumps(report,indent=2));print(json.dumps(report))
