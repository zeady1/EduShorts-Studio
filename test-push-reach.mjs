import assert from 'node:assert/strict';import {boundedReach,effortPose,approachTarget} from './push-reach.mjs';
let n=0;const check=(c,m)=>{assert.ok(c,m);n++};const d=(a,b)=>Math.hypot(...a.map((x,i)=>x-b[i]));
const shoulder=[0,1,0],l1=.35,l2=.45,pole=[.6,-1,0];let prev;
for(let i=0;i<=1000;i++){const target=[0,.9,i*.0012],r=boundedReach(shoulder,target,l1,l2,pole);check(Math.abs(d(r.elbow,shoulder)-l1)<1e-8,'upper length');check(Math.abs(d(r.end,r.elbow)-l2)<1e-8,'lower length');check(Math.abs(r.miss-d(r.end,target))<1e-8,'miss reported');if(prev)check(d(prev,r.elbow)<.02,'continuous elbow at reach limit');prev=r.elbow;}
check(boundedReach(shoulder,[0,.9,1.3],l1,l2,pole).miss>.4,'unreachable target remains flagged');check(boundedReach(shoulder,shoulder,l1,l2,[0,-1,0]).miss>0,'fold singularity handled');
for(const heavy of [false,true]){let p;for(let i=0;i<=2640;i++){const t=i/240,q=effortPose(t,1,.1,heavy);check(Object.values(q).every(Number.isFinite),'finite effort');if(p)check(Math.abs(q.pitch-p.pitch)<.01,'continuous effort');p=q;}check(effortPose(4,1,.1,heavy).pitch>0,'push lean');check(effortPose(7,1,.1,heavy).pitch<0,'pull lean');}
const park=[0,.5,0],knob=[0,.9,.5],side=[1,0,0];check(d(approachTarget(park,knob,0,side),park)<1e-10,'park');check(d(approachTarget(park,knob,1,side),knob)<1e-10,'grasp target');check(approachTarget(park,knob,.5,side)[0]>.1,'clearance arc');
console.log(`PASS: ${n} synthetic reach / posture assertions (not real rig or Rapier)`);
