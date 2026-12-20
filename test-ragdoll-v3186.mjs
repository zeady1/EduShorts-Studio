import assert from 'node:assert/strict';
import {parts,joints,LIMITS,animatedPose,norm,sub,anchorGap,lowest,RELEASE} from './ragdoll-spec-v318.mjs';
import {physicalSpecs} from './ragdoll-topology-v3185.mjs';
import {PROFILES,releaseTargets,energy} from './ragdoll-release-v3186.mjs';
let checks=0;const check=x=>{assert.ok(x);checks++;};
for(const profile of PROFILES){check(profile.hard!==!!profile.soft);check(profile.round===0&&profile.skin===0&&profile.dampingScale===0);check(parts.length===15&&joints.length===14&&parts.reduce((s,p)=>s+p.mass,0)===65);check(LIMITS.floor===.003&&LIMITS.joint===.003);for(const d of ['left','right']){const dt=1/(240*profile.substeps),target=releaseTargets(d,dt),ref=animatedPose(RELEASE,d);for(let i=0;i<parts.length;i++){check(norm(sub(target[i].p,ref[i].p))===0);check(norm(sub(target[i].q,ref[i].q))===0);check([...target[i].v,...target[i].w].every(Number.isFinite));check(lowest(parts[i],target[i])>=-1e-12);}for(const j of joints)check(anchorGap(j,target)<1e-12);const e=energy(target,physicalSpecs(false).map(p=>p.inertia));check(e.kinetic>0&&e.potential>0&&Number.isFinite(e.total));}}
console.log(JSON.stringify({pass:true,checks,scope:'Pure JS profiles, handoff targets, energy and unchanged limits. No Rapier runtime.'}));
