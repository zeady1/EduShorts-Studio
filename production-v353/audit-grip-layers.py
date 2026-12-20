"""Sample opacity and depth order of the two visible handshake quads.
This detects coplanar depth ambiguity in the CPU presentation, not force closure or physical contact.
"""
import json,sys
from pathlib import Path
import numpy as np
from PIL import Image
P=Path(__file__).parent
ALPHA=json.loads((P/'alpha-samples.json').read_text())

def audit(root):
 m=json.loads((root/'meta.json').read_text());r=json.loads((root/'contact-report.json').read_text());v=np.fromfile(root/'vertices.bin',np.float32).reshape(-1,m['count'],3);s=np.cumsum([0]+[x['count'] for x in m['parts']]);style=m['qa']['style'];tex=np.array(Image.open(P.parent/'production-v349/art'/f'{style}.png').convert('RGBA'))[:,:,3];H,W=tex.shape
 rows=[]
 for n,(f,report) in enumerate(zip(m['frames'],r['results'])):
  if not report['retarget'] or report['retarget']['gap'] is None:continue
  ids=[next(i for i in f['visibleParts'] if m['parts'][i]['actor']==a and m['parts'][i]['name']=='handL_handshake') for a in (0,1)];q0,q1=[v[n,s[i]:s[i+1]].astype(float) for i in ids];C=np.array(f['camera']['position']);du=q1[1]-q1[0];dv=q1[3]-q1[0];N=np.cross(du,dv);basis=np.column_stack([du,dv]);u0=np.array(ALPHA[style]['handL_handshake']['grid']);points=q0[0]+u0[:,0:1]*(q0[1]-q0[0])+u0[:,1:2]*(q0[3]-q0[0]);rays=points-C;den=rays@N;ok=np.abs(den)>1e-10;rays=rays[ok];den=den[ok];p2=C+rays*(np.dot(q1[0]-C,N)/den)[:,None];uv=(p2-q1[0])@np.linalg.pinv(basis).T;inside=((uv>=0)&(uv<=1)).all(axis=1);uv=uv[inside];delta=np.linalg.norm(rays[inside],axis=1)-np.linalg.norm(p2[inside]-C,axis=1)
  uv1=np.array(m['parts'][ids[1]]['uv']).reshape(4,2);texuv=uv1[0]+uv[:,0:1]*(uv1[1]-uv1[0])+uv[:,1:2]*(uv1[3]-uv1[0]);opaque=tex[np.clip(((1-texuv[:,1])*H).astype(int),0,H-1),np.clip((texuv[:,0]*W).astype(int),0,W-1)]>=128;delta=delta[opaque];eps=.0002
  rows.append({'frame':n,'overlapSamples':len(delta),'ambiguousSamples':int((np.abs(delta)<=eps).sum()),'actor0FrontSamples':int((delta<-eps).sum()),'actor1FrontSamples':int((delta>eps).sum())})
 return {'style':style,'contactFrames':len(rows),'overlapSamples':sum(x['overlapSamples'] for x in rows),'ambiguousSamples':sum(x['ambiguousSamples'] for x in rows),'mixedOrderFrames':sum(x['actor0FrontSamples']>0 and x['actor1FrontSamples']>0 for x in rows),'actor0FrontSamples':sum(x['actor0FrontSamples'] for x in rows),'actor1FrontSamples':sum(x['actor1FrontSamples'] for x in rows),'scope':'Opacity sample ray/plane order, ambiguity threshold 0.2 mm, no volume or grip certification.'}
if __name__=='__main__':print(json.dumps(audit(Path(sys.argv[1])),indent=2))
