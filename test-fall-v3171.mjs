import './test-fall-v3167.mjs';
import assert from 'node:assert/strict';
import {sideState,profiles,fallAudit,DURATION,LIMITS} from './fall-side-v3171.mjs';
const sim={fallFrames:[{t:0,y:.55},{t:.15,y:.44},{t:.3,y:.1}]};let checks=0;
const check=(v)=>{assert(v);checks++;};
for(const p of profiles()){
 let prev=0;for(let i=0;i<=DURATION*120;i++){const s=sideState(i/120,p,sim);check(s.amount>=0&&s.amount<=1);check(s.roll>=0&&s.roll<=Math.PI/2);check(s.flex>=0&&s.flex<=1);if(s.t<=2.65)check(s.roll+1e-9>=prev);if(s.t>=3.85)check(s.roll<=prev+1e-9);if(s.landed)check(s.roll>=1.45&&s.flex===0);prev=s.roll;}
 check(sideState(0,p,sim).roll===0&&sideState(DURATION,p,sim).roll===0);
}
const p=profiles()[0];const rows=Array.from({length:961},(_,i)=>{const s=sideState(i/120,p,sim);return {...s,floorDepth:0,mountMin:.1,headClearance:.1,sideGap:s.landed?.002:.4,ankleError:0,balanceOffset:0,supportCount:3,correction:0,footGaps:[0,.1],footTravel:[s.amount,s.amount],legAngles:[0,0],legSpan:[.99,.99],handGaps:[.2,.4],handContacts:[0,0],selfHits:[],failures:[],landmarks:[{id:'foot',position:[s.amount,0,0],rotation:[0,0,0,1]}]};});
check(fallAudit(rows).pass);for(const mutate of [r=>r.sideGap=.02,r=>r.headClearance=.01,r=>r.ankleError=.004,r=>r.footTravel[0]=0,r=>r.legSpan[0]=.7,r=>r.floorDepth=.004,r=>r.selfHits=['leg/arm'],r=>r.mountMin=-.004,r=>r.balanceOffset=.25]){const c=structuredClone(rows);mutate(c[360]);check(!fallAudit(c).pass);}
check(!fallAudit(rows.slice(0,900)).pass);check(LIMITS.floor===.003&&LIMITS.ankle===.003&&LIMITS.head===.05&&LIMITS.handGap===.012);
console.log(`PASS: ${checks} synthetic assertions, ${profiles().length} side profiles; actual browser geometry not tested by this script.`);
