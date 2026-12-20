import assert from 'node:assert/strict';
import {parts,joints,cornerPoints,LIMITS,norm} from './ragdoll-spec-v318.mjs';
import {normalImpulse,motorSettings,PROFILES} from './ragdoll-contact-v3183.mjs';
let n=0;function check(x){assert(x);n++}
for(const p of PROFILES)for(const b of parts)for(const local of cornerPoints(b.half))for(const vy of [-6,-1,0,1,6]){const dt=1/(240*p.substeps),pose={p:[0,b.half[1],0],q:[0,0,0,1],v:[0,vy,0],w:[0,0,0]};const a=normalImpulse(b,pose,local,dt);check(Number.isFinite(a.j)&&a.j>=0&&a.j<=b.mass*6);check(normalImpulse(b,{...pose,p:[0,10,0]},local,dt).j===0);if(vy>=1)check(a.j===0);}
for(const p of PROFILES)for(const j of joints){const m=motorSettings(j,p.motor);check(m===null||m.maxForce>0&&m.factor>0);if(j.kind!=='hinge')check(m===null);}
check(LIMITS.floor===.003&&LIMITS.joint===.003);console.log(`PASS ${n} synthetic checks; Rapier runtime not tested.`);
