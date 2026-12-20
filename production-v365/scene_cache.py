"""Opt-in cache for the existing exported-scene CPU renderer. No imported Aivxer code.
Not a physics certificate or native Three.js rendering implementation.
"""
import argparse, hashlib, json, os, sys, subprocess, tempfile, shutil, platform
from pathlib import Path
from importlib.metadata import version
ROOT=Path(__file__).resolve().parent.parent
RENDER=ROOT/'production-v352/render.py'
ART=ROOT/'production-v349/art'

def sha(p):
    with open(p,'rb') as f: return hashlib.file_digest(f,'sha256').hexdigest()

def digest(d): return hashlib.sha256(json.dumps(d,sort_keys=True,allow_nan=False,separators=(',',':')).encode()).hexdigest()

def cmd(args): return subprocess.run([str(a) for a in args],check=True,capture_output=True,text=True)

def styled(meta,style):
    # Only scene background and environment material colors. No vertex/pose/camera edits.
    m=json.loads(json.dumps(meta))
    if style=='original': return m
    if style!='warm-studio': raise ValueError('Unknown style')
    m['background']=0xe8e0d5
    for mesh in m['envMeshes']:
        c=mesh['color']; y=.2126*c[0]+.7152*c[1]+.0722*c[2]
        mesh['color']=[min(1,max(0,y*a+b)) for a,b in [(1.06,.045),(1.00,.025),(.94,.012)]]
    return m

def read_manifest(path):
    try: return json.loads(path.read_text())
    except (FileNotFoundError,ValueError): return {}

def probe(p,width,height,frames):
    info=json.loads(cmd(['ffprobe','-v','error','-select_streams','v:0','-show_entries','stream=width,height,nb_frames','-of','json',p]).stdout)['streams'][0]
    if (info['width'],info['height'],int(info['nb_frames']))!=(width,height,frames): raise ValueError('Invalid render size or frame count')
    return info

def render_batch(shots,cache,font,width=360,height=640):
    cache=Path(cache).resolve();font=Path(font).resolve();cache.mkdir(parents=True,exist_ok=True)
    if width<2 or height<2 or width%2 or height%2: raise ValueError('Dimensions must be positive even integers')
    common={'renderer':sha(RENDER),'wrapper':sha(Path(__file__)),'textures':{n:sha(ART/n) for n in ('cartoon.png','advanced-stickman.png')},'font':sha(font),'python':sys.version,'platform':platform.platform(),'deps':{p:version(p) for p in ('numpy','numba','Pillow')},'ffmpeg':cmd(['ffmpeg','-version']).stdout.splitlines()[0],'size':[width,height]}
    mf=cache/'manifest.json';prev=read_manifest(mf);new={};actions={}
    import re
    for s in shots:
        sid=s['id']; src=Path(s['folder']).resolve();style=s.get('style','original')
        if not re.fullmatch(r'[A-Za-z0-9_-]+',sid) or sid in new: raise ValueError('Invalid/duplicate shot ID')
        if src==cache or cache in src.parents or src in cache.parents: raise ValueError('Source and cache must be separate')
        meta=json.loads((src/'meta.json').read_text());frames=len(meta['frames']);v=src/'vertices.bin'
        if frames<1 or v.stat().st_size!=frames*meta['count']*3*4: raise ValueError('Invalid scene geometry length')
        k=digest({'common':common,'meta':sha(src/'meta.json'),'vertices':sha(v),'style':style})
        dest=cache/(sid+'.mp4');old=prev.get(sid,{})
        if old.get('key')==k and dest.is_file() and old.get('sha256')==sha(dest):
            probe(dest,width,height,frames);actions[sid]='reuse'
        else:
            with tempfile.TemporaryDirectory(dir=cache) as tmp:
                stage=Path(tmp)/'scene';stage.mkdir();shutil.copyfile(v,stage/'vertices.bin');(stage/'meta.json').write_text(json.dumps(styled(meta,style)))
                output=Path(tmp)/'render.mp4';env={**os.environ,'EDU_RENDER_WIDTH':str(width),'EDU_RENDER_HEIGHT':str(height),'OPENBLAS_NUM_THREADS':'1','OMP_NUM_THREADS':'1','NUMBA_NUM_THREADS':'1'}
                subprocess.run([sys.executable,str(RENDER),str(stage),str(output),str(font)],cwd=ROOT,env=env,check=True,capture_output=True)
                probe(output,width,height,frames);os.replace(output,dest)
            actions[sid]='render'
        new[sid]={'key':k,'sha256':sha(dest),'frames':frames,'style':style,'source':str(src)}
    with tempfile.NamedTemporaryFile(mode='w',dir=cache,delete=False,encoding='utf8') as f: json.dump(new,f,indent=2);t=f.name
    os.replace(t,mf);return actions

if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('shots');p.add_argument('cache');p.add_argument('font');p.add_argument('--width',type=int,default=360);p.add_argument('--height',type=int,default=640);a=p.parse_args()
    print(json.dumps(render_batch(json.loads(Path(a.shots).read_text()),a.cache,a.font,a.width,a.height)))
