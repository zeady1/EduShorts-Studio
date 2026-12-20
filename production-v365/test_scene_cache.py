import json,sys,copy,hashlib,shutil,time
from pathlib import Path
from scene_cache import render_batch,styled,sha,probe
from PIL import Image,ImageDraw
import subprocess
out=Path(sys.argv[1]);out.mkdir(parents=True,exist_ok=False); font=sys.argv[2];sources=[Path(s) for s in sys.argv[3:]]; assert len(sources)==2
shots=[];checks=[]
def check(name,p):
    checks.append({'name':name,'pass':bool(p)}); assert p,name
# Sample actual exported frames, preserving geometry; no motion is regenerated.
for i,src in enumerate(sources):
    d=json.loads((src/'meta.json').read_text());target=out/f'scene-{i}';target.mkdir();n=12;start=min(36,len(d['frames'])-n);stride=d['count']*3*4;d['frames']=d['frames'][start:start+n]
    with (src/'vertices.bin').open('rb') as f:f.seek(start*stride);(target/'vertices.bin').write_bytes(f.read(n*stride))
    (target/'meta.json').write_text(json.dumps(d));shots.append({'id':f's{i+1}','folder':str(target),'style':'original'})
    v=styled(d,'warm-studio');v['background']=d['background'];
    for a,b in zip(v['envMeshes'],d['envMeshes']):a['color']=b['color']
    check(f'scene {i+1}: only background and environment colors change',v==d)
cache=out/'cache';width,height=240,426
run=lambda:render_batch(shots,cache,font,width,height)
check('both actual exported scenes render',run()=={'s1':'render','s2':'render'})
p1,p2=[cache/f's{i}.mp4' for i in (1,2)];baseline=sha(p1);stable=(sha(p2),p2.stat().st_mtime_ns);shutil.copyfile(p1,out/'baseline.mp4')
check('unchanged scenes reused',run()=={'s1':'reuse','s2':'reuse'})
shots[0]['style']='warm-studio';check('only changed scene rerenders',run()=={'s1':'render','s2':'reuse'})
check('unchanged video byte and timestamp identical',stable==(sha(p2),p2.stat().st_mtime_ns));check('styled video differs',baseline!=sha(p1))
shutil.copyfile(p1,out/'styled.mp4');p1.write_bytes(b'bad');check('corrupt shot regenerated',run()=={'s1':'render','s2':'reuse'})
check('all outputs decode with expected frame counts',all(probe(p,width,height,12) for p in (p1,p2)))
for stem in ['baseline','styled']:
    subprocess.run(['ffmpeg','-v','error','-i',str(out/(stem+'.mp4')),'-frames:v','1','-y',str(out/(stem+'.png'))],check=True)
a,b=[Image.open(out/(s+'.png')).convert('RGB') for s in ['baseline','styled']];sheet=Image.new('RGB',(480,452),'white');sheet.paste(a,(0,26));sheet.paste(b,(240,26));draw=ImageDraw.Draw(sheet);draw.text((5,5),'Original',fill='black');draw.text((245,5),'Warm studio (candidate)',fill='black');sheet.save(out/'review.jpg',quality=95)
report={'productionApproved':False,'scope':'Existing exported-scene CPU renderer, two 12-frame excerpts; no physics retest, no Windows performance test, no full visual approval','checks':checks,'passed':sum(c['pass'] for c in checks),'total':len(checks),'sources':[str(x) for x in sources]};(out/'QA.json').write_text(json.dumps(report,indent=2));print(json.dumps(report,indent=2))
