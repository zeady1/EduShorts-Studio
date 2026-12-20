"""Audit the actual opaque shoe artwork in exported frames, not just its bone.
The sample is a planar sprite surface, not a volume collider or physical support proof.
Usage: python production-v349/audit-clearance.py <frames dir> [groundY]
"""
from pathlib import Path
import json,sys,numpy as np
from PIL import Image
folder=Path(sys.argv[1]); ground=float(sys.argv[2]) if len(sys.argv)>2 else 0.
meta=json.loads((folder/'meta.json').read_text()); verts=np.memmap(folder/'vertices.bin',dtype=np.float32,mode='r').reshape(-1,meta['count'],3)
art=Path(__file__).parent/'art'; spec=json.loads((art/'manifest.json').read_text()); style=meta['qa']['style']; atlas=np.array(Image.open(art/(style+'.png')).convert('RGBA')); offsets=[];offset=0; feet={}
for i,p in enumerate(meta['parts']):
 offsets.append(offset);offset+=p['count']
 if p['tag']!='recipient' or not p['name'].startswith('foot'):continue
 a=spec[style]['parts'][p['name']];x,y,w,h=a['rect'];mask=atlas[y:y+h,x:x+w,3]>=128;yy,xx=np.nonzero(mask);u=xx.astype(float)/max(1,w-1);v=yy.astype(float)/max(1,h-1);feet[i]=(u,v)
max_depth=0.;max_fraction=0.;failed=0;min_y=float('inf');samples=0
for n,frame in enumerate(meta['frames']):
 ids=set(frame['visibleParts']);blend=frame.get('transition')
 if blend and blend['mix']>0:ids.update(blend['visibleParts'])
 bad=False
 for i,(u,v) in feet.items():
  if i not in ids:continue
  q=verts[n,offsets[i]:offsets[i]+4,1]; ys=q[0]+u*(q[1]-q[0])+v*(q[3]-q[0]);low=float(ys.min());min_y=min(min_y,low);max_depth=max(max_depth,ground-low);fraction=float(np.mean(ys<ground-.003));max_fraction=max(max_fraction,fraction);bad|=fraction>0;samples+=1
 failed+=int(bad)
print(json.dumps({'frames':len(meta['frames']),'shoeSamples':samples,'groundY':ground,'framesWithOpaqueShoeBelowFloorBy3mm':failed,'maxOpaqueShoeDepthM':max_depth,'maxOpaqueShoeFractionBelowFloor':max_fraction,'minOpaqueY':min_y,'clearancePass':failed==0,'scope':'Opaque 2D shoe vertices in exported 3D scene against horizontal ground plane only; not a volume or furniture collision test.'},indent=2))
