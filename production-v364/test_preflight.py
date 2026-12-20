from shot_preflight import *
import sys
from PIL import Image, ImageDraw, ImageStat, ImageChops
source=Path(sys.argv[1]);out=Path(sys.argv[2]);out.mkdir(parents=True,exist_ok=True)
ref=cuts(source,.03); p=ref['probe']; checks=[]
def check(name,x):
    checks.append({'name':name,'pass':bool(x)});assert x,name
check('duration and dimensions',p['duration']>0 and p['width']>0 and p['height']>0)
check('timeline covers reference',ref['shots'][0]['start']==0 and ref['shots'][-1]['end']==p['duration'])
check('ordered positive candidate shots',all(s['end']>s['start'] for s in ref['shots']))
shots=[dict(id=f't{i}',start=float(i*2),end=float(i*2+1)) for i in range(3)]
cache=out/'cache'; shared={'renderer':'reference-preview-only','global_rev':1}; before=preview(source,shots,cache,shared)
check('initial render all',set(before.values())=={'render'})
first={s['id']:digest(cache/(s['id']+'.mp4')) for s in shots}; mt={s['id']:(cache/(s['id']+'.mp4')).stat().st_mtime_ns for s in shots}
check('unchanged reuse all',set(preview(source,shots,cache,shared).values())=={'reuse'})
shots[1]['end']+=.25
edit=preview(source,shots,cache,shared);check('only edited shot rendered',edit=={'t0':'reuse','t1':'render','t2':'reuse'})
check('unchanged outputs byte and mtime identical',all(first[i]==digest(cache/(i+'.mp4')) and mt[i]==(cache/(i+'.mp4')).stat().st_mtime_ns for i in ['t0','t2']))
check('edited output changed',first['t1']!=digest(cache/'t1.mp4'))
(cache/'t2.mp4').write_bytes(b'invalid')
check('corrupt cached shot regenerated',preview(source,shots,cache,shared)=={'t0':'reuse','t1':'reuse','t2':'render'})
shared['global_rev']=2;check('global change invalidates all',set(preview(source,shots,cache,shared).values())=={'render'})
# small, visual candidate sheet from actual reference; heuristic only
thumbs=[]; flags=[]
for i,s in enumerate(ref['shots'][:30]):
    f=out/f'candidate-{i:02d}.jpg';t=(s['start']+s['end'])/2
    run(['ffmpeg','-v','error','-nostdin','-ss',str(t),'-i',str(source),'-frames:v','1','-vf','scale=320:-2','-y',str(f)])
    im=Image.open(f).convert('RGB'); gray=im.convert('L'); stats=ImageStat.Stat(gray); flags.append({'shot':s['id'],'time':t,'mean_luma':stats.mean[0],'std_luma':stats.stddev[0],'dark_or_flat_candidate':stats.mean[0]<12 or stats.stddev[0]<3});im.thumbnail((320,220));thumbs.append((s,im.copy()))
check('candidate frames decoded',len(thumbs)==min(30,len(ref['shots'])))
if thumbs:
    sheet=Image.new('RGB',(960,250*math.ceil(len(thumbs)/3)),(245,245,245));d=ImageDraw.Draw(sheet)
    for i,(s,im) in enumerate(thumbs):
        x=i%3*320;y=i//3*250;sheet.paste(im,(x+(320-im.width)//2,y+24));d.text((x+6,y+4),f"{s['id']} {s['start']:.2f}-{s['end']:.2f}s",fill=(0,0,0))
    sheet.save(out/'contact-sheet.jpg')
report={'checks':checks,'passed':sum(x['pass'] for x in checks),'reference':ref,'visualHeuristics':flags,'scope':'FFmpeg clip preview cache only; not real EduShorts renderer, no geometry or physics certification; no automatic correction.'}
(out/'QA.json').write_text(json.dumps(report,indent=2));print(json.dumps({'passed':report['passed'],'shots':len(ref['shots']),'cuts':ref['cuts'],'flags':sum(f['dark_or_flat_candidate'] for f in flags)},indent=2))
