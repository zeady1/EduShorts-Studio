from PIL import Image,ImageDraw,ImageOps
from scipy.ndimage import binary_propagation,label
from pathlib import Path
import numpy as np,json
root=Path(__file__).parent; src=Image.open(root/'../../production-v341/art/source-design-sheet.png').convert('RGB'); m=json.loads((root/'../../production-v347/art/manifest.json').read_text())
# Hand-annotated cutouts from original approved reference, coordinates in original sheet.
# The alternate head and shirt silhouettes are distinct artwork, not a horizontally squashed front face.
views={
 'cartoon':{
  'quarter':{'head':([(715,53),(792,53),(798,98),(790,129),(774,143),(774,155),(745,155),(741,135),(716,119)],(755,150),(755,84)), 'torso': ([(743,135),(774,135),(790,146),(804,165),(798,224),(801,261),(795,274),(722,274),(715,255),(718,163)],(759,271),(755,140))},
  'side':{'head': ([(866,52),(951,52),(951,91),(944,112),(943,132),(923,139),(923,149),(901,149),(899,133),(876,120)],(914,144),(914,78)), 'torso': ([(900,135),(925,135),(940,149),(943,177),(942,231),(942,271),(927,280),(880,272),(876,255),(880,165)],(913,273),(913,142))},
  'back':{'head': ([(1026,53),(1106,53),(1111,93),(1102,122),(1086,140),(1086,153),(1050,153),(1050,137),(1031,125)],(1068,149),(1068,83)), 'torso': ([(1045,136),(1090,136),(1120,155),(1110,223),(1108,263),(1098,276),(1037,276),(1026,267),(1025,162)],(1068,272),(1068,141))}
 },
 'advanced-stickman':{
  'quarter':{'head': ([(708,573),(820,573),(820,682),(796,701),(767,718),(741,705),(708,682)],(763,706),(763,624)), 'torso': ([(745,696),(781,696),(777,740),(778,772),(784,789),(749,789),(753,770),(752,740)],(766,785),(766,704))},
  'side':{'head': ([(863,574),(967,574),(967,682),(943,704),(916,718),(891,705),(863,680)],(916,706),(916,624)), 'torso': ([(899,697),(935,697),(930,739),(928,772),(932,790),(901,790),(906,773),(906,739)],(917,785),(917,704))},
  'back':{'head': ([(1017,574),(1127,574),(1127,680),(1102,704),(1071,718),(1044,706),(1017,680)],(1071,706),(1071,624)), 'torso': ([(1052,696),(1090,696),(1085,741),(1084,775),(1092,791),(1051,791),(1058,774),(1058,740)],(1071,785),(1071,704))}
 }}
shoe={
'cartoon':{'side':([(875,448),(921,448),(928,459),(941,467),(952,479),(949,491),(874,491),(870,478)],(893,452),(893,480)), 'backL': ([(1068,446),(1099,446),(1102,468),(1110,480),(1109,490),(1063,490),(1063,477)],(1085,452),(1085,480)), 'backR': ([(1017,446),(1056,446),(1058,466),(1056,489),(1006,489),(1006,478)],(1038,452),(1038,480))},
'advanced-stickman':{'side': ([(886,926),(927,926),(934,938),(947,945),(959,955),(955,970),(882,970),(875,960),(876,942)],(906,930),(906,958)), 'backL': ([(1080,926),(1111,926),(1118,945),(1119,969),(1067,969),(1067,947)],(1094,931),(1094,959)), 'backR': ([(1030,926),(1063,926),(1065,945),(1061,970),(1009,970),(1011,945)],(1045,931),(1045,959))}}
for style,shoes in shoe.items():
 for side in ['L','R']:
  views[style]['side']['foot'+side]=shoes['side']
  views[style]['back']['foot'+side]=shoes['back'+side]
for style,spec in m.items():
 old=Image.open(root/'../../production-v347/art'/(style+'.png')).convert('RGBA'); atlas=Image.new('RGBA',(1024,2048));atlas.paste(old,(0,0)); x,y,row=2,1156,0
 for view,partset in views[style].items():
  for name,(poly,a,b) in partset.items():
   mask=Image.new('L',src.size);ImageDraw.Draw(mask).polygon(poly,fill=255);bb=mask.getbbox();im=src.crop(bb);arr=np.array(im);alpha=np.array(mask.crop(bb));
   cand=(arr[:,:,0]>172)&(arr[:,:,1]>165)&(arr[:,:,2]>145)&(arr[:,:,0].astype(int)-arr[:,:,1].astype(int)<45)&(arr[:,:,0].astype(int)-arr[:,:,2].astype(int)<88)&(arr[:,:,2].astype(int)-arr[:,:,0].astype(int)<30)
   seeds=np.zeros(cand.shape,bool);seeds[0,:]=cand[0,:];seeds[-1,:]=cand[-1,:];seeds[:,0]=cand[:,0];seeds[:,-1]=cand[:,-1];alpha[binary_propagation(seeds,mask=cand)]=0
   lab,n=label(alpha>0);counts=np.bincount(lab.ravel());counts[0]=0;alpha[lab!=counts.argmax()]=0
   if style=='advanced-stickman' and name=='torso':alpha[np.min(arr,axis=2)>120]=0
   sprite=Image.fromarray(np.dstack([arr,alpha]).astype('uint8'),'RGBA').resize((im.width*2,im.height*2),Image.Resampling.LANCZOS)
   for flip in ([False,True] if view!='back' else [False]):
    s=ImageOps.mirror(sprite) if flip else sprite;w,h=s.size; ax=(a[0]-bb[0])*2;bx=(b[0]-bb[0])*2
    if flip:ax=w-1-ax;bx=w-1-bx
    if x+w+2>1024:x=2;y+=row+4;row=0
    assert y+h<2048
    atlas.paste(s,(x,y));key=name+'_'+view+('_mirror' if flip else '');spec['parts'][key]={'rect':[x,y,w,h],'sourceRect':[0,0,w,h],'a':[ax,(a[1]-bb[1])*2],'b':[bx,(b[1]-bb[1])*2],'view':view};x+=w+4;row=max(row,h)
 spec['atlasSize']=[1024,2048];atlas.save(root/(style+'.png'))
(root/'manifest.json').write_text(json.dumps(m,indent=2))
