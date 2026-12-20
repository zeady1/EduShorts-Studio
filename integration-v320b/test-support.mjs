import assert from 'node:assert/strict';import {distribute,chains,rootTarget} from './support.mjs';
let checks=0;const check=(v)=>{assert.ok(v);checks++};
for(let i=0;i<1000;i++){
 const loads=Object.fromEntries(chains.map((c,k)=>[c.end,Math.max(0,Math.sin(i*.19+k)*800)]));const torque=[Math.sin(i)*900,Math.cos(i)*500,i/2];const cap=350+i%301;const x=distribute(torque,loads,cap);const net=[0,0,0];for(const a of x){check(loads[a.end]>0);for(let k=0;k<3;k++)net[k]+=a.rootTorque[k];check(Math.hypot(...a.rootTorque)<=cap+1e-9)}check(Math.hypot(...net)<=cap+1e-9);if(x.length)check(Math.abs(x.reduce((s,a)=>s+a.weight,0)-1)<1e-10);
}
check(distribute([1,2,3],{},650).length===0);check(Math.hypot(...rootTarget({q:[0,0,0,1],w:[0,0,0]},[0,0,0,1],3500,320))===0);console.log(`${checks} allocator checks passed`);
