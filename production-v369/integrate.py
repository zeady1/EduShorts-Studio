"""Opt-in real-scene review pipeline. Never grants production approval."""
import argparse,json,sys,subprocess
from pathlib import Path
P=Path(__file__).resolve().parent

def main():
 a=argparse.ArgumentParser(); a.add_argument('--project',type=Path,required=True); a.add_argument('--work',type=Path,required=True); a.add_argument('--font',type=Path,required=True); a.add_argument('--export',action='store_true'); a.add_argument('--render',action='store_true'); x=a.parse_args()
 root=P.parent; work=x.work.resolve(); project=x.project.resolve(); font=x.font.resolve()
 if not font.is_file(): raise ValueError('Font missing')
 if not (project/'package.json').is_file(): raise ValueError('Remotion project missing')
 if work==root or root in work.parents or work==project or project in work.parents: raise ValueError('Use independent work folder')
 work.mkdir(parents=True,exist_ok=True); scenes=work/'scenes'
 if x.export:
  subprocess.run([sys.executable,str(root/'production-v361/run_audit.py'),str(scenes),'sit-standard'],cwd=root,check=True)
 shots=[{'id':s,'folder':str(scenes/('sit-standard-'+s)),'style':'original'} for s in ('cartoon','advanced-stickman')]
 for s in shots:
  for n in ('meta.json','vertices.bin'):
   if not (Path(s['folder'])/n).is_file(): raise ValueError('Missing exported geometry: '+s['folder'])
 sys.path.insert(0,str(root/'production-v365')); from scene_cache import render_batch
 actions=render_batch(shots,work/'cache',font,360,640)
 sys.path.insert(0,str(P/'bridge')); from prepare_review import install,probe
 result=install(work/'cache',project,[s['id'] for s in shots]); report={'productionApproved':False,'scope':'Real exported sit scenes; diagnostic review only','cacheActions':actions,'bridge':result,'renderPass':False}
 (work/'QA.json').write_text(json.dumps(report,indent=2))
 if x.render:
  out=work/'review.mp4'
  if out.exists(): raise ValueError('Review already exists; refusing overwrite')
  cli=project/'node_modules/@remotion/cli/remotion-cli.js'
  if not cli.is_file():
   pkg=json.loads((project/'node_modules/@remotion/cli/package.json').read_text()); b=pkg['bin']; cli=project/'node_modules/@remotion/cli'/(b['remotion'] if isinstance(b,dict) else b)
  subprocess.run(['node',str(cli), 'render',result['entry'],result['composition'],str(out),'--concurrency=1','--is-production=false','--license-key=free-license'],cwd=project,check=True)
  w,h,f,n=probe(out); assert (w,h,f,n)==(360,640,result['fps'],result['durationInFrames']); report['renderPass']=True; (work/'QA.json').write_text(json.dumps(report,indent=2))
 print(json.dumps(report,indent=2))
if __name__=='__main__': main()
