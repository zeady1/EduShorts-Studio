// Search actual leg-axis rotation and stance pole with the original native constraints.
import {fixSource as refine} from '../production-v356/refine-fixes.mjs';
export function fixSource(src,kind){
 if(kind!=='stairs')throw Error('stairs only');src=refine(src,kind);
 const rep=(a,b)=>{if(!src.includes(a))throw Error('anchor '+a);src=src.replace(a,b)};
 rep('const wanted=front.clone().addScaledVector(side,p.kneeSpread).normalize();','const wanted=front.clone().multiplyScalar(p.kneeForward??1).addScaledVector(side,p.kneeSpread).add(V(0,p.kneeVertical??0,0)).normalize();');
 rep('setWorldQ(l.lower,Q().setFromUnitVectors(l.v,v.clone().normalize()).multiply(l.lowerQ.clone()));','setWorldQ(l.lower,Q().setFromAxisAngle(v.clone().normalize(),(j===0?1:-1)*(p.shinRoll??0)*st.envelope).multiply(Q().setFromUnitVectors(l.v,v.clone().normalize())).multiply(l.lowerQ.clone()));');
 // Lower the pelvis in sync with reaching the next tread; retain the original exact foot trajectory.
 rep('st.rootY+=(p.lift??0)*w;}return st;','st.rootY+=(p.lift??0)*w;const early=phase===0?ease((u-.30)/.40):1-ease(u/.55);st.rootY-=(p.earlyDrop??0)*early;}return st;');
 const a=src.indexOf('const prev=JSON.parse'),b=src.indexOf('const mat=color=>',a);if(a<0||b<0)throw Error('search anchors');
 return src.slice(0,a)+`const seed=JSON.parse(fs.readFileSync(new URL('../production-v356/results/stairs-down-refine.json',import.meta.url),'utf8')).plan;const candidates=[];
function assess(p,rate,one=false){const lo=one?1:0,hi=one?4.5:DURATION,times=Array.from({length:Math.round((hi-lo)*rate)+1},(_,i)=>lo+i/rate);if(!one)for(let n=0;n<6;n++)for(const u of [0,.06,.28,.5,.59,.78,1])times.push(START+(n+u)*STEP);times.sort((a,b)=>a-b);return {...p,audit:stairAudit([...new Set(times)].map(t=>poseStair(t,p)))};}
function rank(a,b){return a.audit.unreachableFrames-b.audit.unreachableFrames||a.audit.handClearanceFrames-b.audit.handClearanceFrames||a.audit.physical-b.audit.physical||a.audit.stairHitFrames-b.audit.stairHitFrames||a.audit.maxRootCorrection-b.audit.maxRootCorrection||a.audit.maxJointSpeed-b.audit.maxJointSpeed;}
for(const earlyDrop of [0,.08,.16])for(const kneeVertical of [-1,0,1,3])for(const kneeForward of [.4,1.4])for(const shinRoll of [-.45,0,.45])candidates.push({...seed,earlyDrop,kneeVertical,kneeForward,shinRoll});
let coarse=candidates.map(p=>assess(p,8,true)).sort(rank);const extra=[];for(const p of coarse.slice(0,5))for(const drop of [.04,.11,.18])for(const forward of [.08,.16,.24])for(const kneeSpread of [.15,.55])extra.push({...p,drop,forward,kneeSpread});coarse=[...coarse,...extra.map(p=>assess(p,8,true))].sort(rank);let chosen,checked=0;for(const p of coarse.slice(0,6)){const f=assess(p,60);checked++;if(!chosen||compareStair(f,chosen)<0)chosen=f;if(f.audit.pass)break;}
`+src.slice(b);
}
