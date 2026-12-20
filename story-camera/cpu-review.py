# Optional CPU technical review: previously exported V3.27 actor vertices.
# No replacement of the original WebGL renderer or new runtime dependency.
import sys,json,math,subprocess,numpy as np
from numba import njit
from PIL import Image,ImageDraw,ImageFont
meta_path,vertices_path,geometry_path,out,font_path=sys.argv[1:6]
m=json.load(open(meta_path)); g=json.load(open(geometry_path)); verts=np.memmap(vertices_path,dtype=np.float32,mode='r').reshape(-1,m['count'],3)
W,H=360,640; F=(H/2)/math.tan(math.radians(38)/2)
tri=[]; rgb=[]; off=0
for p in m['parts']:
 idx=np.array(p['idx']).reshape(-1,3)+off;off+=p['count'];colors=np.array(p['colors']);ci=np.zeros(len(idx),int)
 for group in p['groups']:ci[group['start']//3:(group['start']+group['count'])//3]=group['materialIndex']
 tri.extend(idx.tolist());rgb.extend(colors[ci].tolist())
assert off==m['count']
env=[]
for mesh in g['meshes']:
 v=np.array(mesh['vertices']); idx=np.array(mesh['indices']).reshape(-1,3)+off;off+=len(v);env.append(v);tri.extend(idx.tolist());rgb.extend([mesh['color']]*len(idx))
env=np.concatenate(env);tri=np.array(tri,np.int32);rgb=np.array(rgb,np.float32)
light=np.array([-.4,.8,.5]);light/=np.linalg.norm(light);fill=np.array([.65,.35,-.6]);fill/=np.linalg.norm(fill)
@njit(cache=True)
def raster(img,zbuf,p,depth,world,tri,rgb,light,fill):
 for k in range(tri.shape[0]):
  a,b,c=tri[k];x0,y0=p[a];x1,y1=p[b];x2,y2=p[c];z0,z1,z2=depth[a],depth[b],depth[c]
  if min(z0,z1,z2)<.05:continue
  den=(y1-y2)*(x0-x2)+(x2-x1)*(y0-y2)
  if abs(den)<1e-8:continue
  loX=max(0,int(math.floor(min(x0,x1,x2))));hiX=min(img.shape[1]-1,int(math.ceil(max(x0,x1,x2))));loY=max(0,int(math.floor(min(y0,y1,y2))));hiY=min(img.shape[0]-1,int(math.ceil(max(y0,y1,y2))))
  e=world[b]-world[a];f=world[c]-world[a];n=np.cross(e,f);nl=np.sqrt((n*n).sum())
  if nl<1e-10:continue
  n/=nl;lit=.43+.64*max(0.,np.dot(n,light))+.23*max(0.,np.dot(n,fill));color=np.minimum(255.,255.*np.power(np.maximum(0.,rgb[k]*lit),1/2.2))
  for y in range(loY,hiY+1):
   for x in range(loX,hiX+1):
    u=((y1-y2)*(x+.5-x2)+(x2-x1)*(y+.5-y2))/den;v=((y2-y0)*(x+.5-x2)+(x0-x2)*(y+.5-y2))/den;w=1-u-v
    if u<0 or v<0 or w<0:continue
    z=1/(u/z0+v/z1+w/z2)
    if z<zbuf[y,x]:
     zbuf[y,x]=z
     for h in range(3):img[y,x,h]=color[h]

font=ImageFont.truetype(font_path,29);small=ImageFont.truetype("DejaVuSans.ttf",12)
proc=subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','rawvideo','-pixel_format','rgb24','-video_size',f'{W}x{H}','-framerate',str(g['fps']),'-i','-','-c:v','libx264','-preset','fast','-crf','20','-pix_fmt','yuv420p','-movflags','+faststart',out],stdin=subprocess.PIPE)
assert len(verts)==2*len(g['frames'])
for i,frame in enumerate(g['frames']):
 C=np.array(frame['camera']['position']); look=np.array(frame['camera']['target']); forward=look-C;forward/=np.linalg.norm(forward);right=np.cross(forward,[0,1,0]);right/=np.linalg.norm(right);up=np.cross(right,forward);R=np.stack([right,up,forward],axis=1)
 v=np.ascontiguousarray(np.concatenate([verts[i*2],env]).astype(np.float64));q=(v-C)@R;depth=np.ascontiguousarray(q[:,2]);p=np.ascontiguousarray(np.stack([W/2+F*q[:,0]/np.maximum(.05,depth),H/2-F*q[:,1]/np.maximum(.05,depth)],axis=1))
 bg=g['background'];img=np.zeros((H,W,3),np.uint8);img[:]=[(bg>>16)&255,(bg>>8)&255,bg&255];raster(img,np.full((H,W),np.inf,np.float32),p,depth,v,tri,rgb,light,fill)
 pil=Image.fromarray(img);draw=ImageDraw.Draw(pil);draw.rounded_rectangle((8,9,W-8,36),6,fill=(28,39,49));draw.text((W/2,23),'V3.31 | TIMING DRAFT | 3D',anchor='mm',font=small,fill='white')
 if frame['caption']:
  draw.text((W/2,H*.86),frame['caption'],font=font,fill='white',stroke_width=3,stroke_fill='#20252a',anchor='mm',direction='rtl')
 proc.stdin.write(np.asarray(pil).tobytes())
 if i%60==0:print(i,flush=True)
proc.stdin.close();assert proc.wait()==0
