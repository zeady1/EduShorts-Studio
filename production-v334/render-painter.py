import sys,json,math,numpy as np,os
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont,ImageFilter
folder=Path(sys.argv[1]);out=sys.argv[2];font_path=sys.argv[3] if len(sys.argv)>3 else 'DejaVuSans.ttf'
m=json.load(open(folder/'meta.json'));verts=np.memmap(folder/'vertices.bin',dtype=np.float32,mode='r').reshape(-1,m['count'],3)
W,H=int(os.environ.get('EDU_RENDER_WIDTH','192')),int(os.environ.get('EDU_RENDER_HEIGHT','340'));F=(H/2)/math.tan(math.radians(m['fov'])/2);light=np.array([-.4,.8,.5]);light/=np.linalg.norm(light);fillLight=np.array([.65,.35,-.6]);fillLight/=np.linalg.norm(fillLight)
font=ImageFont.truetype(font_path,max(18,int(H*.048)))

def hull(points):
 pts=sorted(set((float(x),float(y)) for x,y in points))
 if len(pts)<=2:return pts
 def cross(o,a,b):return (a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0])
 lo=[]
 for p in pts:
  while len(lo)>=2 and cross(lo[-2],lo[-1],p)<=0:lo.pop()
  lo.append(p)
 hi=[]
 for p in reversed(pts):
  while len(hi)>=2 and cross(hi[-2],hi[-1],p)<=0:hi.pop()
  hi.append(p)
 return lo[:-1]+hi[:-1]

def rgb8(c,shade=1):
 a=np.clip(np.asarray(c,dtype=np.float32)*shade,0,1);return tuple(np.clip(255*np.power(a,1/2.2),0,255).astype(np.uint8).tolist())

def project(world,C,R):
 q=(world-C)@R;z=q[:,2];xy=np.stack([W/2+F*q[:,0]/np.maximum(.05,z),H/2-F*q[:,1]/np.maximum(.05,z)],axis=1);return xy,z,q

# Cache mesh offsets and actor tags.
part_rows=[];off=0
for p in m['parts']:
 part_rows.append((p,off,off+p['count']));off+=p['count']
assert off==m['count']
font_size=46
proc=None
import subprocess
proc=subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','rawvideo','-pixel_format','rgb24','-video_size',f'{W}x{H}','-framerate',str(m['fps']),'-i','-','-an','-c:v','libx264','-preset','fast','-crf','18','-pix_fmt','yuv420p','-movflags','+faststart',out],stdin=subprocess.PIPE)
for fi,frame in enumerate(m['frames']):
 C=np.array(frame['camera']['position'],dtype=np.float64);look=np.array(frame['camera']['target'],dtype=np.float64);forward=look-C;forward/=np.linalg.norm(forward);right=np.cross(forward,[0,1,0]);right/=np.linalg.norm(right);up=np.cross(right,forward);R=np.stack([right,up,forward],axis=1)
 world=np.ascontiguousarray(np.concatenate([verts[fi],*[np.asarray(e['vertices'],dtype=np.float32) for e in m['envMeshes']]],axis=0).astype(np.float64));xy,z,q=project(world,C,R)
 bg=m['background'];base=np.array([(bg>>16)&255,(bg>>8)&255,bg&255],np.float32);arr=np.empty((H,W,3),np.uint8)
 for y in range(H):arr[y,:,:]=np.clip(base*(1.09-.19*y/max(1,H-1)),0,255).astype(np.uint8)
 image=Image.fromarray(arr);draw=ImageDraw.Draw(image,'RGBA');commands=[];env_off=m['count']
 # 3D world triangles with per-face lighting and camera-depth ordering.
 for e in m['envMeshes']:
  ev=np.asarray(e['vertices'],dtype=np.float64);n=len(ev);exy,ez,eq=project(ev,C,R);idx=np.asarray(e['idx'],dtype=np.int32).reshape(-1,3);color=np.asarray(e['color'],dtype=np.float32)
  for tri in idx:
   zz=ez[tri]
   if np.min(zz)<=.05:continue
   pts=exy[tri];normal=np.cross(ev[tri[1]]-ev[tri[0]],ev[tri[2]]-ev[tri[0]]);nl=np.linalg.norm(normal)
   if nl<1e-9:continue
   normal/=nl;shade=.90+.08*abs(float(np.dot(normal,light)))
   poly=[tuple(p) for p in pts]
   commands.append((float(np.mean(zz)),0,poly,rgb8(color,shade)))
 # 2D illustrated parts; each planar mesh is rendered as one convex silhouette, with its own depth.
 visible=set(frame['visible'])
 actor_bounds={}
 for part_index,(p,a,b) in enumerate(part_rows):
  tag=p.get('tag','recipient' if p.get('actor',0)==0 else 'pusher')
  if tag not in visible:continue
  if 'visibleParts' in frame and part_index not in set(frame['visibleParts']):continue
  pts3=world[a:b];p2,zz,_=project(pts3,C,R);valid=zz>.05
  if np.count_nonzero(valid)<3:continue
  poly=hull(p2[valid]);
  if len(poly)<3:continue
  color=rgb8(p['color'],1.0);commands.append((float(np.mean(zz[valid])),1,poly,color))
  bb=(p2[valid,0].min(),p2[valid,1].min(),p2[valid,0].max(),p2[valid,1].max())
  if tag not in actor_bounds:actor_bounds[tag]=[bb[0],bb[1],bb[2],bb[3],float(np.mean(zz[valid]))]
  else:
   v=actor_bounds[tag];v[0]=min(v[0],bb[0]);v[1]=min(v[1],bb[1]);v[2]=max(v[2],bb[2]);v[3]=max(v[3],bb[3]);v[4]=(v[4]+float(np.mean(zz[valid])))*.5
 # Soft ground shadows are placed at the projected feet line, before the 2D parts at comparable depth.
 for tag,b in actor_bounds.items():
  cx=(b[0]+b[2])*.5;cy=min(H-20,b[3]+5);rx=max(16,(b[2]-b[0])*.31);ry=max(4,(b[3]-b[1])*.022)
  commands.append((b[4]+.015,0,('shadow',(cx,cy,rx,ry)),(18,24,29,72)))
 commands.sort(key=lambda x:x[0],reverse=True)
 for depth,kind,poly,color in commands:
  if isinstance(poly,tuple) and poly and poly[0]=='shadow':
   _,(cx,cy,rx,ry)=poly;draw.ellipse((cx-rx,cy-ry,cx+rx,cy+ry),fill=color)
  else:draw.polygon(poly,fill=color)
 # Subtle vignette and single-word Arabic safe-area caption.
 a=np.asarray(image).astype(np.float32);yy,xx=np.mgrid[0:H,0:W];rad=((xx-W/2)/(W*.78))**2+((yy-H/2)/(H*.82))**2;vig=np.clip(1-.10*np.maximum(0,rad-.15),.84,1);image=Image.fromarray(np.clip(a*vig[...,None],0,255).astype(np.uint8));draw=ImageDraw.Draw(image,'RGBA')
 if frame['caption']:
  box=(W*.20,H*.825,W*.80,H*.905);draw.rounded_rectangle(box,radius=22,fill=(22,34,46,202),outline=(242,190,96,230),width=2);draw.text((W/2,H*.865),frame['caption'],font=font,fill=(255,255,255,255),stroke_width=1,stroke_fill=(20,27,35,255),anchor='mm',direction='rtl',language='ar')
 proc.stdin.write(np.asarray(image.convert('RGB')).tobytes())
 if fi%60==0:print(fi,flush=True)
proc.stdin.close();assert proc.wait()==0
