import assert from 'node:assert/strict';
import {parts,joints,LIMITS,animatedPose,lowest,norm,sub} from './ragdoll-spec-v318.mjs';
import {PROFILES,physicalSpecs,memberPose,centerPose,roundedLowest} from './ragdoll-topology-v3185.mjs';
let checks=0;const check=x=>{assert.ok(x);checks++;};
for(const profile of PROFILES){const specs=physicalSpecs(profile.compound);check(specs.reduce((s,p)=>s+p.mass,0)===65);check(specs.length===(profile.compound?14:15));check(specs.flatMap(s=>s.members).length===15);check(LIMITS.floor===.003&&LIMITS.joint===.003);for(const s of specs){check(s.inertia.every(x=>x>0));for(const d of ['left','right'])for(let k=0;k<=40;k++){const pose=animatedPose(k*.75/40,d),m=s.members[0],center=centerPose(pose.find(p=>p.id===m.id),m,s);for(const part of s.members){const logical=memberPose(center,part,s);check(norm(sub(logical.p,pose.find(p=>p.id===part.id).p))<1e-12);check(roundedLowest(part,logical,profile.round)>=lowest(part,logical)-1e-12);}}}}
console.log(JSON.stringify({pass:true,checks,scope:'Pure JS topology, mass sum, rigid mapping, conservative original envelope; no Rapier runtime'}));
