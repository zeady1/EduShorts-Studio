"""Optional expression sprites extracted from the project's original reference sheet."""
from pathlib import Path
import json
from PIL import Image,ImageDraw
import numpy as np
from scipy.ndimage import binary_propagation, label
root=Path(__file__).resolve().parent
src=Image.open(root.parent.parent/'production-v341/art/source-design-sheet.png').convert('RGB')
manifest=json.loads((root/'manifest.json').read_text())
# Full head only: no surrounding lettering, gestures or clothing. Neck pivots align to the existing rig.
regions={
 'cartoon':{
  'happy':((1187,86,1315,249),[(1188,87),(1310,87),(1310,161),(1307,196),(1293,218),(1286,245),(1247,245),(1245,224),(1210,208),(1188,165)],(1267,243),(1260,140)),
  'surprised':((1357,86,1486,249),[(1357,86),(1484,86),(1484,165),(1478,205),(1460,220),(1453,245),(1414,245),(1411,219),(1373,201),(1357,158)],(1434,243),(1432,140)),
 },
 'advanced-stickman':{
  'happy':((1197,583,1309,720),[(1197,583),(1309,583),(1309,690),(1285,716),(1230,716),(1197,690)],(1256,715),(1255,630)),
  'surprised':((1368,583,1483,720),[(1368,583),(1483,583),(1483,690),(1457,717),(1404,717),(1368,690)],(1426,715),(1424,630)),
 }
}
for style,items in regions.items():
 atlas=Image.open(root/(style+'.png')).convert('RGBA');spec=manifest[style]
 for i,(expression,(box,polygon,a,b)) in enumerate(items.items()):
  rgb=np.array(src.crop(box)); hh,ww=rgb.shape[:2];candidate=(rgb[:,:,0]>178)&(rgb[:,:,1]>165)&(rgb[:,:,2]>135)&(rgb[:,:,0].astype(int)-rgb[:,:,1].astype(int)<50)&(rgb[:,:,0].astype(int)-rgb[:,:,2].astype(int)<85)&(rgb[:,:,2].astype(int)-rgb[:,:,0].astype(int)<28)
  seeds=np.zeros(candidate.shape,bool);seeds[0,:]=candidate[0,:];seeds[-1,:]=candidate[-1,:];seeds[:,0]=candidate[:,0];seeds[:,-1]=candidate[:,-1];bg=binary_propagation(seeds,mask=candidate)
  mask=Image.new('L',(ww,hh));ImageDraw.Draw(mask).polygon([(x-box[0],y-box[1]) for x,y in polygon],fill=255);alpha=np.array(mask);alpha[bg]=0;lab,n=label(alpha>0)
  if n:
   cnt=np.bincount(lab.ravel());cnt[0]=0;alpha[lab!=cnt.argmax()]=0
  im=Image.fromarray(np.dstack([rgb,alpha]).astype('uint8'),'RGBA');scale=2;im=im.resize((ww*scale,hh*scale),Image.Resampling.LANCZOS)
  x,y=402+i*286,306;atlas.paste(im,(x,y));spec['parts']['head_'+expression]={'rect':[x,y,im.width,im.height],'sourceRect':[0,0,im.width,im.height],'a':[(a[0]-box[0])*scale,(a[1]-box[1])*scale],'b':[(b[0]-box[0])*scale,(b[1]-box[1])*scale],'expression':expression}
 atlas.save(root/(style+'.png'))
(root/'manifest.json').write_text(json.dumps(manifest,indent=2))
