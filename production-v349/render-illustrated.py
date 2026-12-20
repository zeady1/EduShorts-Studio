import sys,json,math,subprocess,numpy as np,os
from numba import njit
from PIL import Image,ImageDraw,ImageFont,ImageFilter
from pathlib import Path
folder=Path(sys.argv[1]);out=sys.argv[2]
m=json.load(open(folder/'meta.json'));verts=np.memmap(folder/'vertices.bin',dtype=np.float32,mode='r').reshape(-1,m['count'],3)
W,H=int(os.environ.get('EDU_RENDER_WIDTH','360')),int(os.environ.get('EDU_RENDER_HEIGHT','640'));F=(H/2)/math.tan(math.radians(m['fov'])/2)
tri=[];rgb=[];flat=[];tags=[];part_ids=[];texids=[];uvs=[];off=0
art=Path(__file__).parent/"art"
texnames=["cartoon.png","advanced-stickman.png"]
textures=np.stack([np.array(Image.open(art/n).convert("RGBA")) for n in texnames])

def add(p,tag,isflat,part_id=-1):
 global off
 idx=np.array(p['idx']).reshape(-1,3)+off;off+=p['count'];tri.extend(idx.tolist());rgb.extend([p['color']]*len(idx));flat.extend([isflat]*len(idx));tags.extend([tag]*len(idx));part_ids.extend([part_id]*len(idx));texids.extend([texnames.index(p['texture']) if p.get('texture') else -1]*len(idx));uvs.extend(np.array(p.get('uv',[0]*(p['count']*2))).reshape(-1,2).tolist())
for pi,p in enumerate(m['parts']):add(p,p.get('tag','recipient' if p['actor']==0 else 'pusher'),p.get('flat',True),pi)
env=[]
for p in m['envMeshes']:env.append(np.array(p['vertices']));add(p,p['name'],False,-1)
env=np.concatenate(env) if env else np.zeros((0,3),dtype=np.float64);tri=np.array(tri,np.int32);rgb=np.array(rgb,np.float32);flat=np.array(flat,np.bool_);tags=np.array(tags);part_ids=np.array(part_ids,np.int32);texids=np.array(texids,np.int32);uvs=np.array(uvs,np.float32)
light=np.array([-.4,.8,.5]);light/=np.linalg.norm(light);fill=np.array([.65,.35,-.6]);fill/=np.linalg.norm(fill)
@njit(cache=True)
def raster(img,zbuf,p,depth,world,tri,rgb,flat,light,fill,texids,uvs,textures):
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
     tid=texids[k]
     if tid>=0:
      tx=(u*uvs[a,0]/z0+v*uvs[b,0]/z1+w*uvs[c,0]/z2)*z
      ty=(u*uvs[a,1]/z0+v*uvs[b,1]/z1+w*uvs[c,1]/z2)*z
      xx=min(textures.shape[2]-1,max(0,int(tx*textures.shape[2])))
      yy=min(textures.shape[1]-1,max(0,int((1-ty)*textures.shape[1])))
      if textures[tid,yy,xx,3]<128:continue
      zbuf[y,x]=z
      for h in range(3):img[y,x,h]=textures[tid,yy,xx,h]
     else:
      zbuf[y,x]=z
      for h in range(3):img[y,x,h]=color[h]

font_path=sys.argv[3] if len(sys.argv)>3 else 'DejaVuSans.ttf'
font=ImageFont.truetype(font_path,max(18,int(H*.048)))
# Precompute screen-space vignette and reusable blurred contact shadow.
yy,xx=np.mgrid[0:H,0:W];rad=((xx-W/2)/(W*.78))**2+((yy-H/2)/(H*.82))**2;vig=np.clip(1-.12*np.maximum(0,rad-.15),.82,1).astype(np.float32)
shadow_sprite=Image.new('RGBA',(256,52),(0,0,0,0));sd=ImageDraw.Draw(shadow_sprite);sd.ellipse((10,12,246,40),fill=(18,24,29,82));shadow_sprite=shadow_sprite.filter(ImageFilter.GaussianBlur(9))
actor_ids={tag:np.unique(tri[tags==tag].reshape(-1)) for tag in ('recipient','pusher')}
proc=subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','rawvideo','-pixel_format','rgb24','-video_size',f'{W}x{H}','-framerate',str(m['fps']),'-i','-','-an','-c:v','libx264','-preset','fast','-crf','19','-pix_fmt','yuv420p','-movflags','+faststart',out],stdin=subprocess.PIPE)
assert len(verts)==len(m['frames'])
for i,frame in enumerate(m['frames']):
 C=np.array(frame['camera']['position']);look=np.array(frame['camera']['target']);forward=look-C;forward/=np.linalg.norm(forward);right=np.cross(forward,[0,1,0]);right/=np.linalg.norm(right);up=np.cross(right,forward);R=np.stack([right,up,forward],axis=1)
 v=np.ascontiguousarray(np.concatenate([verts[i],env]).astype(np.float64));q=(v-C)@R;depth=np.ascontiguousarray(q[:,2]);p=np.ascontiguousarray(np.stack([W/2+F*q[:,0]/np.maximum(.05,depth),H/2-F*q[:,1]/np.maximum(.05,depth)],axis=1))
 bg=m['background'];base=np.array([(bg>>16)&255,(bg>>8)&255,bg&255],np.float32);img=np.zeros((H,W,3),np.uint8)
 for y in range(H):img[y,:,:]=np.clip(base*(1.09-.19*y/max(1,H-1)),0,255).astype(np.uint8)
 zbuf=np.full((H,W),np.inf,np.float32);visible=np.isin(tags,frame['visible'])
 if 'visibleParts' in frame:visible &= (part_ids<0)|np.isin(part_ids,frame['visibleParts'])
 raster(img,zbuf,p,depth,v,tri[visible],rgb[visible],flat[visible],light,fill,texids[visible],uvs,textures)
 # Render alternate view with independent depth buffer. Blending finished RGB images avoids
 # double-depth occlusion from two overlapping semi-transparent cutouts.
 transition=frame.get('transition')
 if transition and transition['mix']>0:
  alt=np.zeros((H,W,3),np.uint8)
  for y in range(H):alt[y,:,:]=np.clip(base*(1.09-.19*y/max(1,H-1)),0,255).astype(np.uint8)
  az=np.full((H,W),np.inf,np.float32)
  av=np.isin(tags,frame['visible'])&((part_ids<0)|np.isin(part_ids,transition['visibleParts']))
  raster(alt,az,p,depth,v,tri[av],rgb[av],flat[av],light,fill,texids[av],uvs,textures)
  w=transition['mix'];img=np.rint(img.astype(np.float32)*(1-w)+alt.astype(np.float32)*w).astype(np.uint8)
 pil=Image.fromarray(img).convert('RGBA')
 # Soft shadows are placed just below each actor's projected silhouette, avoiding face/body overpaint.
 for tag in ('recipient','pusher'):
  if tag not in frame['visible']:continue
  active_ids=visible.copy()
  if transition and transition['mix']>0:active_ids|=av
  ids=np.unique(tri[active_ids&(tags==tag)].reshape(-1));xy=p[ids];zz=depth[ids];ok=(zz>.05)&np.isfinite(xy).all(axis=1)
  if not np.any(ok):continue
  xy=xy[ok];x0,y0=xy.min(axis=0);x1,y1=xy.max(axis=0);cx=(x0+x1)*.5;cy=min(H-28,y1+5);sw=max(48,min(210,int((x1-x0)*.95)));sh=max(18,int(sw*52/256));sprite=shadow_sprite.resize((sw,sh),Image.Resampling.BILINEAR);pil.alpha_composite(sprite,(int(cx-sw/2),int(cy-sh/2)))
 img=np.asarray(pil.convert('RGB')).astype(np.float32);img=np.clip(img*vig[...,None],0,255).astype(np.uint8)
 pil=Image.fromarray(img);draw=ImageDraw.Draw(pil,'RGBA')
 if frame['caption']:
  box=(W*.20,H*.825,W*.80,H*.905);draw.rounded_rectangle(box,radius=22,fill=(22,34,46,202),outline=(242,190,96,230),width=2)
  draw.text((W/2,H*.865),frame['caption'],font=font,fill=(255,255,255,255),stroke_width=1,stroke_fill=(20,27,35,255),anchor='mm',direction='rtl',language='ar')
 proc.stdin.write(np.asarray(pil).tobytes())
 if i in [0,12,24,36,48,50,60,65,72,84,95,96,108,120,132,150,200,250,310,375,419]:pil.save(folder/f'frame-{i:03}.jpg',quality=92)
 if i%60==0:print(i,flush=True)
proc.stdin.close();assert proc.wait()==0
