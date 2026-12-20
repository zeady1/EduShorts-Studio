"""V3.53: static, floor-supported illustrated handshake stance.
Read-only native data; fixed per-leg illustrated lengths for this shot, not general physics.
Reuses all foot artwork, camera and the V3.53 arm solver. Writes a separate export.
"""
import json,sys,shutil,math
from pathlib import Path
import numpy as np
ROOT=Path(__file__).parent
manifest=json.loads((ROOT.parent/'production-v349/art/manifest.json').read_text())
alpha=json.loads((ROOT/'alpha-samples.json').read_text())

def coords(spec,key):
    x0,y0,x1,y1=spec['sourceRect'];return (np.asarray(spec[key],float)-[x0,y0])/[x1-x0,y1-y0]
def anchor(q,s,key):
    u,v=coords(s,key);return q[0]+u*(q[1]-q[0])+v*(q[3]-q[0])
def unit(x):
    l=np.linalg.norm(x)
    if l<1e-10:raise ValueError('degenerate direction')
    return x/l

def fit_quad(q,s,A,B):
    # Remap only longitudinal coordinates. Preserve original artwork width and orientation.
    a=np.asarray(s['a']);d=np.asarray(s['b'])-a;L=np.linalg.norm(d);e=d/L;perp=np.array([-e[1],e[0]])
    x0,y0,x1,y1=s['sourceRect'];xy=np.array([[x0,y0],[x1,y0],[x1,y1],[x0,y1]])-a
    oldaxis=unit(anchor(q,s,'b')-anchor(q,s,'a'));newaxis=unit(B-A)
    # Extract source-pixel perpendicular vector from original affine quad.
    across=(q[1]-q[0])/(x1-x0)*perp[0]+(q[3]-q[0])/(y1-y0)*perp[1]
    across-=oldaxis*np.dot(across,oldaxis);width=np.linalg.norm(across)
    across-=newaxis*np.dot(across,newaxis)
    if np.linalg.norm(across)<1e-9:raise ValueError('perpendicular degenerate')
    across=unit(across)*width
    return A+(xy@e)[:,None]*(B-A)/L+(xy@perp)[:,None]*across

def knee_at(H,A,l1,l2,pole):
    D=A-H;d=np.linalg.norm(D)
    if not abs(l1-l2)<d<l1+l2:raise ValueError('unreachable')
    axis=D/d;p=pole-axis*np.dot(pole,axis);p=unit(p)
    k=(l1*l1-l2*l2+d*d)/(2*d)
    return H+axis*k+p*math.sqrt(max(0,l1*l1-k*k))

def samples(q,name,sty,edge=False):
    uv=np.asarray(alpha[sty][name]['edge' if edge else 'grid']);return q[0]+uv[:,0:1]*(q[1]-q[0])+uv[:,1:2]*(q[3]-q[0])

def run(src,dst):
    assert not dst.exists(), 'Choose new output folder';m=json.loads((src/'meta.json').read_text());assert m['qa']['kind']=='handshake';sty=m['qa']['style'];spec=manifest[sty]['parts'];v=np.fromfile(src/'vertices.bin',np.float32).reshape(-1,m['count'],3);out=v.copy();starts=np.cumsum([0]+[x['count'] for x in m['parts']]);ids={(x['actor'],x['name']):i for i,x in enumerate(m['parts'])}
    def get(arr,n,i):return arr[n,starts[i]:starts[i+1]].astype(float)
    def put(arr,n,i,q):arr[n,starts[i]:starts[i+1]]=q
    rows=[];static=[];maxlen=0.;maxseam=0.;oldseam=0.;maxsole=0.;maxdrift=0.;checks=0
    for actor in (0,1):
      for side in ('L','R'):
        tn,sn='thigh'+side,'shin'+side;ti,si=ids[actor,tn],ids[actor,sn];footnames=[x['name'] for x in m['parts'] if x['actor']==actor and x['name'].startswith('foot'+side)];fn=next(x for x in footnames if ids[actor,x] in m['frames'][0]['visibleParts']);fi=ids[actor,fn]
        H=anchor(get(v,0,ti),spec[tn],'a');K0=anchor(get(v,0,ti),spec[tn],'b');A0=anchor(get(v,0,fi),spec[fn],'a');delta=(H-A0)*.50;delta[1]=0.;A=A0+delta;D=A-H;dist=np.linalg.norm(D)
        ratio=np.linalg.norm(np.subtract(spec[tn]['b'],spec[tn]['a']))/np.linalg.norm(np.subtract(spec[sn]['b'],spec[sn]['a']));bend=math.radians(12)
        l2=dist/math.sqrt(ratio**2+1+2*ratio*math.cos(bend));l1=ratio*l2
        pole=K0-H;K=knee_at(H,A,l1,l2,pole)
        static.append({'actor':actor,'artSide':side,'hip':H.tolist(),'ankle':A.tolist(),'knee':K.tolist(),'thighLengthM':l1,'shinLengthM':l2,'shoeShiftM':float(np.linalg.norm(delta))})
        for n,fr in enumerate(m['frames']):
          assert fi in fr['visibleParts'],'unexpected view transition in static handshake';h=anchor(get(v,n,ti),spec[tn],'a');f=anchor(get(v,n,fi),spec[fn],'a')
          if np.linalg.norm(h-H)>1e-6 or np.linalg.norm(f-A0)>1e-6:raise ValueError('moving stance; do not use static adapter')
          q1,q2=get(v,n,ti),get(v,n,si);oldseam=max(oldseam,float(np.linalg.norm(anchor(q2,spec[sn],'b')-f)),float(np.linalg.norm(anchor(q1,spec[tn],'b')-anchor(q2,spec[sn],'a'))))
          put(out,n,ti,fit_quad(q1,spec[tn],H,K));put(out,n,si,fit_quad(q2,spec[sn],K,A))
          for foot in footnames:
            i=ids[actor,foot];put(out,n,i,get(v,n,i)+delta)
          q1,q2,qf=get(out,n,ti),get(out,n,si),get(out,n,fi);h2,k1=anchor(q1,spec[tn],'a'),anchor(q1,spec[tn],'b');k2,a2=anchor(q2,spec[sn],'a'),anchor(q2,spec[sn],'b');af=anchor(qf,spec[fn],'a')
          err=max(abs(np.linalg.norm(k1-h2)-l1),abs(np.linalg.norm(a2-k2)-l2));seam=max(np.linalg.norm(k1-k2),np.linalg.norm(a2-af));sole=abs(samples(qf,fn,sty,True)[:,1].min());drift=np.linalg.norm(af-A)
          maxlen=max(maxlen,float(err));maxseam=max(maxseam,float(seam));maxsole=max(maxsole,float(sole));maxdrift=max(maxdrift,float(drift));checks+=1
    # Strictly preserve all non-leg vertex bytes, including the layered arm retarget.
    for i,x in enumerate(m['parts']):
      if not x['name'].startswith(('thigh','shin','foot')):assert np.array_equal(out[:,starts[i]:starts[i+1]],v[:,starts[i]:starts[i+1]])
    assert np.isfinite(out).all() and maxlen<1e-6 and maxseam<1e-6 and maxsole<.004 and maxdrift<1e-6
    result={'pass':True,'style':sty,'frames':len(v),'legFrameChecks':checks,'maxJointSeamBeforeM':oldseam,'maxJointSeamAfterM':maxseam,'maxLengthErrorM':maxlen,'maxSoleHeightErrorM':maxsole,'maxPlantedAnkleDriftM':maxdrift,'staticLegs':static,'scope':'Only stationary handshake illustration. Per-leg length calibrated to the static pose, not general equal anatomical leg lengths; no native force or collision proof. Non-leg meshes unchanged.'}
    dst.mkdir(parents=True);out.tofile(dst/'vertices.bin');shutil.copyfile(src/'contact-report.json',dst/'contact-report.json');m['qa']['neutralStance']=result;m['qa']['productionApproved']=False;(dst/'meta.json').write_text(json.dumps(m));(dst/'stance-report.json').write_text(json.dumps(result,indent=2));print(json.dumps(result))
if __name__=='__main__':run(Path(sys.argv[1]),Path(sys.argv[2]))
