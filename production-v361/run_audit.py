from pathlib import Path
import os,sys,subprocess,json
P=Path(__file__).resolve().parent;R=P.parent;out=Path(sys.argv[1]).resolve();out.mkdir(parents=True,exist_ok=False)
base=os.environ.copy();base.update(OPENBLAS_NUM_THREADS='1',OMP_NUM_THREADS='1',NUMBA_NUM_THREADS='1')
def run(*a,env=None):subprocess.run([str(x) for x in a],cwd=R,env=env or base,check=True)
sys.path.insert(0,str(R/'production-v355'));from audit import audit
styles=['cartoon','advanced-stickman'];reports=[]
for k,m,selection in [('handshake','handshake',None),('sit','standard','final-search'),('sit','low','refine'),('stairs','up','variant'),('stairs','down','axis')]:
 if len(sys.argv)>2 and sys.argv[2]!=f'{k}-{m}':continue
 raw=out/f'{k}-{m}-raw'
 if selection:run('node',P/'export-interactions.mjs',k,m,raw,env={**base,'EDU_SEARCH':'full','EDU_SELECTION':selection})
 else:run('node',R/'production-reuse-candidate/export-interactions.mjs',k,m,raw)
 for sty in styles:
  pre=out/f'{k}-{m}-{sty}-pre';dst=out/f'{k}-{m}-{sty}'
  run(sys.executable,P/'prepare.py',k,m,sty,raw,pre)
  src=Path((pre/'final.txt').read_text().strip())
  if k=='handshake':run(sys.executable,R/'production-v355/balance.py',src,dst)
  else:run(sys.executable,R/'production-v357/quarter-shoes.py',src,dst)
  run(sys.executable,R/'production-v352/audit-support.py',dst)
  report=audit(dst);report['support']=json.loads((dst/'support-report.json').read_text())['summary'];report['reuseIK']=json.loads((pre/'fixed/reuse-ik.json').read_text());reports.append(report)
  (out/'qa.json').write_text(json.dumps({'productionApproved':False,'scenarios':reports,'limitations':['Kinematic and sampled presentation checks; no physical finger grip, no visual approval, no Windows test.']},indent=2))
  print('V361 SCENE',k,m,sty,report['presentationPass'],report['nativeFailureFrames'],flush=True)
print('V361 AUDIT COMPLETE; do not render unapproved motion.')
