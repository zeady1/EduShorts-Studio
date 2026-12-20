"""Run unchanged V3.54 presentation pipeline with the reused Stick Motion IK.
Keep inherited collision search, anchors and length gates. Fallback only at original
near-singular boundary, explicitly counted; no change to source files.
"""
import importlib.util,sys,json
from pathlib import Path
from stick_joint import plane_joint
P=Path(__file__).resolve().parent
spec=importlib.util.spec_from_file_location('legacy',P.parent/'production-v354/fixed-retarget.py');F=importlib.util.module_from_spec(spec);spec.loader.exec_module(F)
old=F.joint
stats={'reused':0,'fallback':0,'maxJointDifferenceM':0.}
def joint(A,B,l1,l2,pole):
    baseline=old(A,B,l1,l2,pole)
    candidate=plane_joint(A,B,l1,l2,pole)
    if candidate is None:
        stats['fallback']+=1;return baseline
    a,b,_,r=candidate;c,p,_,q=baseline
    error=F.norm(a+b*r-c-p*q)
    if error>1e-8:raise ValueError(f'IK regression {error}')
    stats['reused']+=1;stats['maxJointDifferenceM']=max(stats['maxJointDifferenceM'],error)
    return candidate
F.joint=joint
if __name__=='__main__':
    src,dst=map(Path,sys.argv[1:3]);F.run(src,dst);(dst/'reuse-ik.json').write_text(json.dumps(stats,indent=2));print(json.dumps(stats))
