"""Manually annotated original generated reference art. No model inference or external services."""
import json,sys
from pathlib import Path
from PIL import Image,ImageDraw
import numpy as np
from scipy.ndimage import binary_propagation, label
root=Path(__file__).parent
im=Image.open(sys.argv[1]).convert('RGB')
# Coordinates on 2x extracts, preserved with the manifest for reproducibility.
# Part annotations include padding/overlap at the elbow and knee.
cartoon={
 'head':([(90,15),(244,15),(244,150),(202,187),(199,209),(134,209),(132,180),(92,145)],(166,201),(166,65)),
 'torso':([(135,170),(197,170),(204,191),(246,215),(246,448),(221,468),(106,468),(83,445),(83,215),(130,192)],(166,461),(166,198)),
 'upperL':([(83,207),(109,221),(103,314),(90,378),(33,379),(32,333),(51,251)],(89,232),(63,365)),
 'lowerL':([(32,354),(93,354),(83,418),(68,458),(80,476),(41,483),(36,458)],(63,365),(59,464)),
 'handL':([(40,448),(70,448),(91,478),(90,510),(78,542),(37,544),(33,504)],(59,464),(61,528)),
 'upperR':([(227,214),(249,205),(280,237),(303,338),(300,378),(244,378),(235,311)],(245,232),(270,365)),
 'lowerR':([(244,354),(300,354),(298,429),(292,477),(256,477),(248,412)],(270,365),(278,464)),
 'handR':([(249,445),(301,444),(300,502),(279,542),(246,543),(242,504)],(278,464),(270,528)),
 'thighL':([(90,426),(169,426),(177,487),(158,565),(155,651),(83,651),(86,501)],(128,465),(123,635)),
 'shinL':([(83,621),(158,621),(154,729),(142,818),(79,818),(79,742)],(123,635),(112,812)),
 'footL':([(79,794),(143,794),(144,858),(148,878),(124,895),(43,895),(40,870),(51,846)],(112,812),(112,870)),
 'thighR':([(167,426),(247,426),(248,532),(248,651),(180,651),(175,564),(162,489)],(207,465),(216,635)),
 'shinR':([(180,621),(249,621),(253,741),(254,819),(188,819),(188,734)],(216,635),(224,812)),
 'footR':([(190,795),(254,795),(264,836),(290,857),(298,882),(278,895),(188,895),(189,853)],(224,812),(224,870)),
}
stick={
 'head':([(49,5),(270,5),(270,268),(201,282),(116,282),(47,240)],(158,264),(158,100)),
 'torso':([(123,251),(195,251),(188,310),(183,400),(196,437),(124,437),(138,399),(137,311)],(158,430),(158,267)),
 'upperL':([(118,271),(145,281),(114,354),(84,368),(92,329)],(129,286),(105,352)),
 'lowerL':([(85,337),(122,344),(107,438),(70,441),(72,405)],(105,352),(89,430)),
 'handL':([(64,417),(111,418),(132,470),(122,525),(70,526),(47,493),(49,452)],(89,430),(87,504)),
 'upperR':([(174,275),(196,267),(229,339),(230,368),(196,368),(189,330)],(186,286),(211,352)),
 'lowerR':([(197,340),(230,337),(246,435),(206,441),(202,401)],(211,352),(229,430)),
 'handR':([(206,418),(254,418),(274,465),(273,490),(251,524),(207,527),(193,487)],(229,430),(230,504)),
 'thighL':([(126,406),(158,409),(154,484),(138,595),(109,595),(110,490)],(146,433),(125,580)),
 'shinL':([(106,566),(144,567),(130,738),(93,738)],(125,580),(111,730)),
 'footL':([(81,711),(136,710),(145,763),(149,799),(21,808),(19,779),(37,746)],(111,730),(111,789)),
 'thighR':([(159,408),(191,407),(205,494),(217,597),(183,597),(173,485)],(172,433),(199,580)),
 'shinR':([(181,566),(219,566),(238,739),(197,739)],(199,580),(215,730)),
 'footR':([(189,713),(244,710),(264,741),(303,764),(310,802),(179,808),(177,773)],(215,730),(215,789)),
}
# The cream background is removed only when connected to the exterior; enclosed white/cream art stays.
# Per-part masks are manually drawn; seam overlaps are intentional.
manifest={}
for style,box,parts,body in [('cartoon',(500,45,1120,502),cartoon,{'top':20,'bottom':890,'hip':[166,461],'shoulders':[[89,232],[245,232]],'hips':[[128,465],[207,465]],'neck':[166,201]}),('advanced-stickman',(510,570,1130,982),stick,{'top':10,'bottom':800,'hip':[158,430],'shoulders':[[129,286],[186,286]],'hips':[[146,433],[172,433]],'neck':[158,264]})]:
 src=im.crop(box).resize(((box[2]-box[0])*2,(box[3]-box[1])*2),Image.Resampling.LANCZOS)
 arr=np.array(src); bg=np.array([249,239,222]); # cream varies slightly in the concept art
 # Broad cream mask, but keep all enclosed white parts (eyes, shoes, head).
 candidate=(arr[:,:,0]>172)&(arr[:,:,1]>165)&(arr[:,:,2]>145)&(arr[:,:,0].astype(int)-arr[:,:,1].astype(int)<45)&(arr[:,:,0].astype(int)-arr[:,:,2].astype(int)<88)&(arr[:,:,2].astype(int)-arr[:,:,0].astype(int)<30)
 seeds=np.zeros(candidate.shape,bool);seeds[0,:]=candidate[0,:];seeds[-1,:]=candidate[-1,:];seeds[:,0]=candidate[:,0];seeds[:,-1]=candidate[:,-1]
 background=binary_propagation(seeds,mask=candidate)
 # A sheet of individual masked parts; texture UVs refer to each cell.
 sprites=[]
 for name,(polygon,a,b) in parts.items():
  mask=Image.new('L',src.size,0);ImageDraw.Draw(mask).polygon(polygon,fill=255);alpha=np.array(mask);alpha[background]=0
  # The stickman's line-art limbs must not inherit pixels from adjacent white gloves.
  if style=='advanced-stickman' and (name.startswith(('thigh','shin','upper','lower')) or name=='torso'):
   alpha[np.min(arr,axis=2)>120]=0
   if name.startswith(('thigh','shin')):
    Y,X=np.indices(alpha.shape);cx=a[0]+(b[0]-a[0])*(Y-a[1])/(b[1]-a[1]);radius=np.where((Y>=470)&(Y<=540)&name.startswith("thigh"),13.5,18);alpha[np.abs(X-cx)>radius]=0
  # Remove disconnected slivers of neighbouring drawings and crop-edge artifacts.
  lab,n=label(alpha>0)
  if n:
   counts=np.bincount(lab.ravel());counts[0]=0;alpha[lab!=counts.argmax()]=0
  rgba=Image.fromarray(np.dstack([arr,alpha]).astype('uint8'),'RGBA');bb=mask.getbbox();crop=rgba.crop(bb)
  sprites.append((name,crop,bb,a,b))
 atlas=Image.new('RGBA',(1024,1024),(0,0,0,0));x=y=2;row=0;data={}
 for name,s,bb,a,b in sprites:
  if x+s.width+2>atlas.width:x=2;y+=row+4;row=0
  if y+s.height+2>atlas.height:raise ValueError('atlas too small')
  atlas.paste(s,(x,y));data[name]={'rect':[x,y,s.width,s.height],'sourceRect':list(bb),'a':a,'b':b};x+=s.width+4;row=max(row,s.height)
 atlas.save(root/(style+'.png'));manifest[style]={'texture':style+'.png','atlasSize':[1024,1024],'parts':data,'body':body}
(root/'manifest.json').write_text(json.dumps(manifest,indent=2))
