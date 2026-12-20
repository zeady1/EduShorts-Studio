import assert from 'node:assert/strict';
import {naturalState,PROFILES,envelopeDistance,envelopePoint,ease} from './reaction-natural-v31412.mjs';
import {reactionState} from './reaction-motion-v3142.mjs';
import {styleState,STYLES} from './reaction-style-v3147.mjs';
let n=0;const check=(x)=>{assert.ok(x);n++};const style=STYLES.find(p=>p.id==='conservative');
for(const mode of ['light','medium','strong'])for(const profile of PROFILES){
 let prev=null;
 for(let i=0;i<=1200;i++){
  const t=i/120,z=.4155*ease((t-3)/2),st=reactionState(t,z,.4155,mode),m=naturalState(t,st,mode,style,profile);
  check(Object.entries(m).filter(([k])=>k!=='natural').every(([,v])=>typeof v==='number'&&Number.isFinite(v)));
  check(m.reach>=0&&m.reach<=1+1e-9);
  if(profile.id==='reference')check(JSON.stringify(m)===JSON.stringify(styleState(t,st,mode,style)));
  else {check(m.natural.recoil>=0&&m.natural.recoil<=1);check(m.natural.drive>=0&&m.natural.drive<=1);if(t>=2.7&&t<=3.55)check(m.reach===st.reach);if(t<3)check(m.natural.recoil===0);if(prev)for(const key of ['aShift','aDrop','aPitch','bDrop','bPitch','reach'])check(Math.abs(m[key]-prev[key])*120<5);}
  prev=m;
 }
}
for(const aspect of [9/16,1,16/9,2])for(let i=0;i<50;i++){
 const focus=[Math.sin(i),Math.cos(i),i*.03],points=Array.from({length:20},(_,j)=>[focus[0]+Math.sin(j*i+.4)*2,focus[1]+Math.cos(j+.2)*1.5,focus[2]+Math.sin(j+.1)]);
 let env=[-Infinity,-Infinity,-Infinity,-Infinity];for(const p of points)env=envelopePoint(env,p,aspect,35);
 const d=envelopeDistance(env,focus,aspect,35),tan=Math.tan(35*Math.PI/360);
 for(const [x,y,z] of points){const depth=d+focus[2]-z;check(depth>0);check(Math.abs(x-focus[0])/(depth*tan*aspect)<=.90000000001);check(Math.abs(y-focus[1])/(depth*tan)<=.79000000001);}
}
console.log(`PASS ${n} synthetic natural-motion and camera-envelope checks`);

// Regression: contact-time changes are independent of the visual arm layer;
// for zero-contact-drive profiles the underlying root inputs are identical.
for(const mode of ['light','medium','strong'])for(const p of PROFILES.filter(p=>p.id!=='reference')){
 for(let i=0;i<=1200;i++){const t=i/120,st=reactionState(t,.4155*ease((t-3)/2),.4155,mode),b=styleState(t,st,mode,style),m=naturalState(t,st,mode,style,p);
  if(t>=2.7&&t<=3.55){check(Math.abs(m.aDrop-b.aDrop)<1e-12);check(m.bDrop===b.bDrop);check(m.bPitch===b.bPitch);check(m.reach===b.reach);check(Math.abs((m.aPitch-b.aPitch)+.85*(m.aShift-b.aShift))<1e-12);if(!p.contactDrive){check(m.aShift===b.aShift);check(m.aPitch===b.aPitch);}}
  if(p.postBody===0){check(m.bDrop===b.bDrop);check(m.bPitch===b.bPitch);}
 }
}
console.log(`PASS ${n} total synthetic checks including contact-phase isolation`);
