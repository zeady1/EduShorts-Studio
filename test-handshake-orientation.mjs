import assert from 'node:assert/strict';
import {projectedRoll,handshakeReach,orientationBlend,orientationOK} from './handshake-orientation.mjs';
import {partnerState} from './partner-motion.mjs';
let checks=0;const ok=v=>{assert.ok(v);checks++;};
const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const unit=a=>a.map(x=>x/Math.hypot(...a));
function rotate(a,v,r){const c=Math.cos(r),s=Math.sin(r),w=cross(v,a);return a.map((x,i)=>x*c+w[i]*s+v[i]*dot(v,a)*(1-c));}
for(const sign of [-1,1])for(let i=-80;i<=80;i++)for(let j=0;j<360;j+=5){const v=unit([.15,i/100,sign]);const from=rotate([1,.1,.2],v,j*Math.PI/180);const r=projectedRoll(v,from,[0,1,0]);ok(Number.isFinite(r));const u=rotate(from,v,r),side=unit(u.map((x,k)=>x-dot(u,v)*v[k])),up=unit([0,1,0].map((x,k)=>x-v[1]*v[k]));ok(dot(side,up)>1-1e-10);ok(Math.abs(dot(u,v)-dot(from,v))<1e-10);}
ok(projectedRoll([0,1,0],[1,0,0],[0,1,0])===null);ok(orientationOK([0,1,0],[0,1,0],[1,0,0],[-1,0,0]));ok(!orientationOK([0,-1,0],[0,1,0],[1,0,0],[-1,0,0]));ok(!orientationOK([0,1,0],[0,1,0],[1,0,0],[1,0,0]));
let prev=0;for(let i=0;i<=2400;i++){const t=i/240,r=handshakeReach(t),s=partnerState(t,'handshake');ok(r>=0&&r<=1);ok(Math.abs(r-prev)<.005);if(t<=1||t>=9)ok(r===0);if(t>=3&&t<=7.4)ok(r===1);if(t>7.4)ok(s.grip.every(x=>x===0));if(s.contact)ok(orientationBlend(r)===1);prev=r;}
ok(orientationBlend(0)===0);ok(orientationBlend(1)===1);console.log(`PASS: ${checks} synthetic roll/release/orientation assertions`);
