"""Read the exported opaque artwork against the actual chair/stair footprint.
Planar diagnostic only: no volume, force, CCD, or native motion certification.
"""
from pathlib import Path
import json,sys,numpy as np
p=Path(__file__).parent; root=Path(sys.argv[1]);m=json.loads((root/'meta.json').read_text());report=json.loads((root/'contact-report.json').read_text());v=np.memmap(root/'vertices.bin',dtype=np.float32,mode='r').reshape(-1,m['count'],3)
style=m['qa']['style'];a=json.loads((p/'alpha-samples.json').read_text())[style];starts=np.cumsum([0]+[x['count'] for x in m['parts']]);boxes=[(np.min(x['vertices'],axis=0),np.max(x['vertices'],axis=0)) for x in m['envMeshes'][1:]]
def points(n,i,edge=False):
 q=v[n,starts[i]:starts[i+1]].astype(float);uv=np.array(a[m['parts'][i]['name']]['edge' if edge else 'grid']);return q[0]+uv[:,0:1]*(q[1]-q[0])+uv[:,1:2]*(q[3]-q[0])
def footprint(p,b,tol=.003):
 lo,hi=b;return ((p[:,0]>=lo[0]-tol)&(p[:,0]<=hi[0]+tol)&(p[:,2]>=lo[2]-tol)&(p[:,2]<=hi[2]+tol))
rows=[];seated=[]
for n,(fr,r) in enumerate(zip(m['frames'],report['results'])):
 for i in fr['visibleParts']:
  spec=m['parts'][i];name=spec['name'];actor=spec['actor'];
  if not name.startswith('foot'):continue
  side='L' if name[4]=='R' else 'R';support=r['poses'][actor]['stance'][side]
  if not support['stance']:continue
  y=support['supportY'];pp=points(n,i,True);low=pp[:,1].min();sole=pp[pp[:,1]<=low+.015];inside=np.zeros(len(sole),dtype=bool)
  if abs(y)<.003:
   inside[:]=True
   for b in boxes:
    if b[1][1]>.003: inside &= ~footprint(sole,b)
  else:
   for b in boxes:
    if abs(b[1][1]-y)<.004:inside |= footprint(sole,b)
  rows.append({'frame':n,'actor':actor,'side':side,'surfaceY':y,'soleHeightErrorM':float(low-y),'soleFootprintFraction':float(inside.mean())})
 if m['qa']['kind']=='sit' and r['tag'] in ('seated','lean-to-rise'):
  # First static box is the actual seat in the legacy chair scene.
  seat=boxes[0];ys=[]
  for i in fr['visibleParts']:
   if not m['parts'][i]['name'].startswith(('thigh','torso')):continue
   pp=points(n,i);ys.extend(pp[footprint(pp,seat),1])
  if ys:gap=float(min(ys)-seat[1][1]);seated.append({'frame':n,'gapM':gap,'pass':-.003<=gap<=.015})
  else:seated.append({'frame':n,'gapM':None,'pass':False})
failed=[x for x in rows if abs(x['soleHeightErrorM'])>.004 or x['soleFootprintFraction']<.25]
summary={'supportSamples':len(rows),'maxSoleHeightErrorM':max([abs(x['soleHeightErrorM']) for x in rows] or [0]),'minSoleFootprintFraction':min([x['soleFootprintFraction'] for x in rows] or [0]),'failedSupportSamples':len(failed),'seatedSamples':len(seated),'failedSeatSamples':sum(not x['pass'] for x in seated),'supportPass':bool(rows) and not failed,'seatPass':(not any(not x['pass'] for x in seated)) if seated else None,'scope':'Sampled alpha>=128 planar sole points within 15mm of lowest shoe point; footprint >=25% and height <=4mm. Seat: sampled thigh/torso within seat footprint, -3 to +15mm gap. Conservative diagnostic; not force support or volume collisions.'}
(root/'support-report.json').write_text(json.dumps({'summary':summary,'support':rows,'seated':seated},indent=2));print(json.dumps(summary))
