import assert from 'node:assert/strict';
import {STYLES,styleState,motionAudit,requiredDistance} from './reaction-style-v3147.mjs';
import {reactionState,pushForce} from './reaction-motion-v3142.mjs';
let count=0;const check=x=>{assert.ok(x);count++};
for(const mode of ['light','medium','strong'])for(const style of STYLES){
 let previous;
 for(let i=0;i<=2400;i++){
  const t=i/240,st=reactionState(t,0,0,mode),m=styleState(t,st,mode,style);
  check(Object.values(m).every(Number.isFinite));check(m.reach>=0&&m.reach<=1);check(m.rightPark>=0&&m.rightPark<=1);check(m.aDrop>=0&&m.bDrop>=0);check(Math.abs(m.aPitch)<=.06&&Math.abs(m.bPitch)<=.06);check(m.aShift>=-.025&&m.aShift<=.025);
  if(st.contact){check(m.reach===st.reach);check(m.rightPark===0);}
  if(t<=3.55)check(m.recoil===0);
  if(t<2.87||t>=3.54)check(m.drive===0);
  if(pushForce(t,mode)>0)check(m.anticip===0);
  if(previous){check(Math.abs(m.reach-previous.reach)<.02);check(Math.abs(m.aPitch-previous.aPitch)<.01);check(Math.abs(m.bPitch-previous.bPitch)<.01);check(Math.abs(m.rightPark-previous.rightPark)<.035);}
  previous=m;
 }
}
for(const aspect of [.5625,1,16/9])for(const fov of [25,35,50]){
 const corners=[];for(const x of [-1.9,1.7])for(const y of [-1.25,1.4])for(const z of [-1,.8])corners.push([x,y,z]);
 const d=requiredDistance(corners,aspect,fov,.82),tan=Math.tan(fov*Math.PI/360);
 for(const [x,y,z] of corners){check(d>z);check(Math.abs(x)/(d-z)/tan/aspect<=.82+1e-10);check(Math.abs(y)/(d-z)/tan<=.82+1e-10);}
}
const samples=Array.from({length:61},(_,i)=>({t:i/60,landmarks:[{id:'a',position:[i/60,0,0],rotation:[0,0,0,1]}]}));let m=motionAudit(samples);check(m.valid);check(Math.abs(m.peakSpeed-1)<1e-9);check(m.peakAcceleration<1e-8);check(m.peakAngularSpeed===0);check(m.reviewFlags.length===0);samples[30].landmarks[0].position[0]+=1;check(motionAudit(samples).reviewFlags.length>0);
console.log(`PASS: ${count} synthetic style, motion diagnostic and framing checks`);
