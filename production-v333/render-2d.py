import sys,json,math,subprocess,numpy as np
from numba import njit
from PIL import Image,ImageDraw,ImageFont
from pathlib import Path
folder=Path(sys.argv[1]);out=sys.argv[2]
m=json.load(open(folder/'meta.json'));verts=np.memmap(folder/'vertices.bin',dtype=np.float32,mode='r').reshape(-1,m['count'],3)
W,H=540,960;F=(H/2)/math.tan(math.radians(m['fov'])/2)
tri=[];rgb=[];flat=[];tags=[];off=0
def add(p,tag,isflat):
 global off
 idx=np.array(p['idx']).reshape(-1,3)+off;off+=p['count'];tri.extend(idx.tolist());rgb.extend([p['color']]*len(idx));flat.extend([isflat]*len(idx));tags.extend([tag]*len(idx))
for p in m['parts']:add(p,p.get('tag','recipient' if p['actor']==0 else 'pusher'),p.get('flat',True))
assert off==m['count']
env=[]
for p in m['envMeshes']:env.append(np.array(p['vertices']));add(p,p['name'],False)
env=np.concatenate(env);tri=np.array(tri,np.int32);rgb=np.array(rgb,np.float32);flat=np.array(flat,np.bool_);tags=np.array(tags)
light=np.array([-.4,.8,.5]);light/=np.linalg.norm(light);fill=np.array([.65,.35,-.6]);fill/=np.linalg.norm(fill)
@njit(cache=True)
def raster(img,zbuf,p,depth,world,tri,rgb,flat,light,fill):
 for k in range(tri.shape[0]):
  a,b,c=tri[k];x0,y0=p[a];x1,y1=p[b];x2,y2=p[c];z0,z1,z2=depth[a],depth[b],depth[c]
  if min(z0,z1,z2)<.05:continue
  den=(y1-y2)*(x0-x2)+(x2-x1)*(y0-y2)
  if abs(den)<1e-8:continue
  loX=max(0,int(math.floor(min(x0,x1,x2))));hiX=min(img.shape[1]-1,int(math.ceil(max(x0,x1,x2))));loY=max(0,int(math.floor(min(y0,y1,y2))));hiY=min(img.shape[0]-1,int(math.ceil(max(y0,y1,y2))))
  e=world[b]-world[a];f=world[c]-world[a];n=np.cross(e,f);nl=np.sqrt((n*n).sum())
  if nl<1e-10:continue
  n/=nl;lit=1. if flat[k] else .43+.64*max(0.,np.dot(n,light))+.23*max(0.,np.dot(n,fill));color=np.minimum(255.,255.*np.power(np.maximum(0.,rgb[k]*lit),1/2.2))
  for y in range(loY,hiY+1):
   for x in range(loX,hiX+1):
    u=((y1-y2)*(x+.5-x2)+(x2-x1)*(y+.5-y2))/den;v=((y2-y0)*(x+.5-x2)+(x0-x2)*(y+.5-y2))/den;w=1-u-v
    if u<0 or v<0 or w<0:continue
    z=1/(u/z0+v/z1+w/z2)
    if z<zbuf[y,x]:
     zbuf[y,x]=z
     for h in range(3):img[y,x,h]=color[h]

font=ImageFont.truetype(sys.argv[3] if len(sys.argv)>3 else 'DejaVuSans.ttf',46)
proc=subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','rawvideo','-pixel_format','rgb24','-video_size',f'{W}x{H}','-framerate',str(m['fps']),'-i','-','-an','-c:v','libx264','-preset','fast','-crf','19','-pix_fmt','yuv420p','-movflags','+faststart',out],stdin=subprocess.PIPE)
assert len(verts)==len(m['frames'])
for i,frame in enumerate(m['frames']):
 C=np.array(frame['camera']['position']);look=np.array(frame['camera']['target']);forward=look-C;forward/=np.linalg.norm(forward);right=np.cross(forward,[0,1,0]);right/=np.linalg.norm(right);up=np.cross(right,forward);R=np.stack([right,up,forward],axis=1)
 v=np.ascontiguousarray(np.concatenate([verts[i],env]).astype(np.float64));q=(v-C)@R;depth=np.ascontiguousarray(q[:,2]);p=np.ascontiguousarray(np.stack([W/2+F*q[:,0]/np.maximum(.05,depth),H/2-F*q[:,1]/np.maximum(.05,depth)],axis=1))
 bg=m['background'];img=np.zeros((H,W,3),np.uint8);img[:]=[(bg>>16)&255,(bg>>8)&255,bg&255];visible=np.isin(tags,frame['visible']);raster(img,np.full((H,W),np.inf,np.float32),p,depth,v,tri[visible],rgb[visible],flat[visible],light,fill)
 pil=Image.fromarray(img);draw=ImageDraw.Draw(pil)
 if frame['caption']:draw.text((W/2,H*.86),frame['caption'],font=font,fill='white',stroke_width=3,stroke_fill='#20252a',anchor='mm',direction='rtl')
 if i in [0,50,65,95,150,200,250,310,375,419]:pil.save(folder/f'frame-{i:03}.jpg',quality=92)
 proc.stdin.write(np.asarray(pil).tobytes())
 if i%60==0:print(i,flush=True)
proc.stdin.close();assert proc.wait()==0
