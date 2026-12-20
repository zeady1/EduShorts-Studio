// Independent transfer-only path helpers. No changes to approved locomotion.
const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
const add=(a,b,s=1)=>a.map((v,i)=>v+b[i]*s);
const norm=a=>{const d=Math.hypot(...a);return d>1e-9?a.map(v=>v/d):[0,0,1];};
const clamp=x=>Math.max(0,Math.min(1,x));
export function approachDirection(palm,side,weight=.7){return norm(mix(norm(side),norm(palm||side),weight));}
// u=0: true idle location; u=.76: open hand clear of ball; u=1: contact.
// Inverse path for release. Smooth arch vanishes at both endpoints.
export function stagedAnchor(park,centre,dir,u,clearance=.22,arch=.09){
 u=clamp(u);const pre=add(centre,dir,clearance);
 if(u<=.76){const a=u/.76;return add(mix(park,pre,a),[0,0,1],arch*4*a*(1-a));}
 const a=(u-.76)/.24;return mix(pre,centre,a);
}
export function carryAnchor(start,end,u,arc=.12){u=clamp(u);return add(mix(start,end,u),[0,0,1],arc*4*u*(1-u));}
// Geometry gate is separate from the existing stricter enclosure test.
// Do not hide pre-existing enclosure failures or classify them as collisions.
export function pathIssues(m){const physical=m.failures.filter(f=>!f.includes('contact insufficient')&&!f.includes('enclosure QA'));
 const contact=m.failures.filter(f=>f.includes('contact insufficient'));const strict=m.failures.filter(f=>f.includes('enclosure QA'));
 return {physical:physical.length,contact:contact.length,strict:strict.length};}
export function pathScore(samples,requireBoth=false){let physical=0,contact=0,strict=0,depth=0,crossings=0,unreachable=0,dual=0,dualOK=0;const phases=new Set();
 for(const s of samples){const a=pathIssues(s);physical+=Number(a.physical>0);contact+=Number(a.contact>0);strict+=Number(a.strict>0);depth=Math.max(depth,s.bodyDepth||0,s.right?.depth||0,s.left?.depth||0);crossings+=Number(!!s.interArmCrossing);unreachable+=Number(s.rError===null||s.lError===null||(s.rError??0)>.002||(s.lError??0)>.002);if(s.owner==='both'){phases.add(s.tag);dual++;dualOK+=Number(s.rContact&&s.lContact&&!a.physical);}}
 return {physical,contact,strict,depth,crossings,unreachable,dual,dualOK,coverage:!requireBoth||(phases.has('dual-RL')&&phases.has('dual-LR')),pass:physical===0&&contact===0&&crossings===0&&unreachable===0&&depth<=.003&&dual>0&&dual===dualOK&&(!requireBoth||(phases.has('dual-RL')&&phases.has('dual-LR')))};}
// Prioritize viable geometry throughout the path, then contact and enclosure.
export function comparePaths(a,b){return Number(b.audit.pass)-Number(a.audit.pass)||a.audit.physical-b.audit.physical||a.audit.contact-b.audit.contact||a.audit.crossings-b.audit.crossings||a.audit.unreachable-b.audit.unreachable||a.audit.depth-b.audit.depth||a.audit.strict-b.audit.strict||(a.tie||0)-(b.tie||0);}
