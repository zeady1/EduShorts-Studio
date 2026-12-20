"""Independent evaluation: local reference analysis and per-shot preview cache.
No Blender code reused. No camera, rig, or physics changes.
"""
from pathlib import Path
import hashlib, json, math, re, subprocess, os, tempfile

def digest(p):
    h=hashlib.sha256()
    with open(p,'rb') as f:
        for b in iter(lambda:f.read(1048576),b''): h.update(b)
    return h.hexdigest()

def key(data):
    return hashlib.sha256(json.dumps(data,sort_keys=True,separators=(',',':'),allow_nan=False).encode()).hexdigest()

def run(args):
    return subprocess.run(args,check=True,capture_output=True,text=True)

def probe(path):
    x=json.loads(run(['ffprobe','-v','error','-select_streams','v:0','-show_entries','stream=width,height,avg_frame_rate:format=duration','-of','json',str(path)]).stdout)
    v=x['streams'][0]; return dict(duration=float(x['format']['duration']),width=v['width'],height=v['height'],fps=v['avg_frame_rate'])

def cuts(path,threshold=.28):
    if not 0 < threshold < 1: raise ValueError('invalid threshold')
    p=probe(path)
    r=run(['ffmpeg','-hide_banner','-nostdin','-threads','1','-i',str(path),'-an','-vf',f"scale=320:-2,select='gt(scene,{threshold})',showinfo",'-f','null','-'])
    ts=[float(t) for t in re.findall(r'pts_time:([0-9.]+)',r.stderr)]
    points=[0.0]
    for t in ts:
        if .15 <= t-points[-1] and t < p['duration']-.15: points.append(t)
    points.append(p['duration'])
    return {'probe':p,'threshold':threshold,'cuts':points[1:-1],'shots':[{'id':f's{i+1:02d}','start':a,'end':b} for i,(a,b) in enumerate(zip(points,points[1:]))],'status':'candidate cuts only; editorial validation needed'}

def preview(source, shots, cache, shared, width=320, fps=12):
    """Cache test using reference clip extraction, not the actual scene renderer."""
    cache=Path(cache);cache.mkdir(parents=True,exist_ok=True)
    manifest=cache/'manifest.json'
    old=json.loads(manifest.read_text()) if manifest.exists() else {}
    new={}; actions={}; source_hash=digest(source); tool=run(['ffmpeg','-version']).stdout.splitlines()[0]
    for s in shots:
        sid=s['id']; a,b=s['start'],s['end']
        if not re.fullmatch(r'[a-zA-Z0-9_-]+',sid) or sid in new or not (math.isfinite(a) and math.isfinite(b) and 0<=a<b): raise ValueError('invalid shot')
        k=key({'source':source_hash,'shot':s,'shared':shared,'width':width,'fps':fps,'tool':tool})
        p=cache/(sid+'.mp4'); prev=old.get(sid,{})
        if prev.get('key')==k and p.is_file() and prev.get('sha256')==digest(p): actions[sid]='reuse'
        else:
            with tempfile.TemporaryDirectory(dir=cache) as tmp:
                dest=Path(tmp)/'preview.mp4'
                run(['ffmpeg','-v','error','-nostdin','-threads','1','-ss',str(a),'-i',str(source),'-t',str(b-a),'-an','-vf',f'scale={width}:-2,fps={fps}','-c:v','libx264','-threads','1','-preset','ultrafast','-pix_fmt','yuv420p','-y',str(dest)])
                probe(dest);os.replace(dest,p)
            actions[sid]='render'
        new[sid]={'key':k,'sha256':digest(p)}
    tmp=manifest.with_suffix('.tmp');tmp.write_text(json.dumps(new,indent=2));os.replace(tmp,manifest)
    return actions
