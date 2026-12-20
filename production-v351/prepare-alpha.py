# Alpha samples in texture coordinates, with dense convex hull for exact planar minima.
import json
from pathlib import Path
from PIL import Image
import numpy as np
p=Path(__file__).parent; art=p.parent/'production-v349'/'art';manifest=json.loads((art/'manifest.json').read_text());out={}
for style,s in manifest.items():
 a=np.array(Image.open(art/(style+'.png')).convert('RGBA'))[:,:,3];o=out[style]={}
 for name,m in s['parts'].items():
  x,y,w,h=m['rect'];mask=a[y:y+h,x:x+w]>=128;yy,xx=np.nonzero(mask)
  # For every nonempty row, both extreme pixels preserve all linear extrema.
  boundary=[]
  for row in np.unique(yy):
   col=np.nonzero(mask[row])[0];boundary.extend([[float(col[0]/max(1,w-1)),float(row/max(1,h-1))],[float(col[-1]/max(1,w-1)),float(row/max(1,h-1))]])
  grid=np.stack([xx[::9]/max(1,w-1),yy[::9]/max(1,h-1)],axis=1).tolist()
  o[name]={'edge':boundary,'grid':grid}
(p/'alpha-samples.json').write_text(json.dumps(out,separators=(',',':')))
