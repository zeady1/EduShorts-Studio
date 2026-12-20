import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {bodyFeatures,relativeBodyTrack,bodyControl,BODY_PROFILES,bodyEffect} from './reaction-body-v31414.mjs';
let n=0;const check=x=>{assert.ok(x);n++;};
const angles=Array.from({length:121},(_,i)=>i/120*Math.PI*.8);
const raw=angles.map(a=>{const r=[-Math.cos(a),0,Math.sin(a)],l=r.map(x=>-x),f=[Math.sin(a),0,Math.cos(a)];return bodyFeatures([r,l],[r.map((x,i)=>x+f[i]*.3+(i===1?2:0)),l.map((x,i)=>x+f[i]*.3+(i===1?2:0))]);});
for(let i=0;i<raw.length;i++){check(Math.abs(raw[i][0]-angles[i])<1e-10);check(Math.abs(raw[i][1]-Math.atan2(.3,2))<1e-10);check(Math.abs(raw[i][3])<1e-10);}
const wrap=relativeBodyTrack(Array.from({length:20},(_,i)=>[Math.atan2(Math.sin(3+i*.04),Math.cos(3+i*.04)),0,0,0,0,0]));check(wrap.at(-1)[0]>.4&&wrap.at(-1)[0]<.8);
const track=relativeBodyTrack(raw);check(track[0].every(x=>x===0));check(track.at(-1)[0]>2);const varying=Array.from({length:120},(_,i)=>[i*.007,i*.006,i*.005,i*.01,i*.002,i*.003]);
for(const p of BODY_PROFILES)for(const a of [true,false]){let prev=null;for(let i=0;i<=1200;i++){const t=i/120,b=bodyControl(varying,t,a,p);check(Object.values(b).every(Number.isFinite));check(b.weight>=0&&b.weight<=1);check(Math.abs(b.pitch)<=.18&&Math.abs(b.yaw)<=.24&&Math.abs(b.roll)<=.12);if(p.contact===0&&t>=2.62&&t<=3.62)check(b.weight===0);if(p.id==='reference'||i===0||i===1200)check(Object.values(b).every(v=>v===0));if(prev)check(Math.abs(b.weight-prev.weight)<.04);prev=b;}}
const base=[{landmarks:['A','B'].flatMap(a=>['UpperArmR','Head','BodyRoot'].map(b=>({id:a+':'+b,position:[0,0,0],rotation:[0,0,0,1]})))}];check(!bodyEffect(base,base).pass);const moved=structuredClone(base);for(const b of moved[0].landmarks){b.position[0]=.02;b.rotation=[0,Math.sin(.02),0,Math.cos(.02)];}check(bodyEffect(base,moved).pass);
const plan=JSON.parse(readFileSync(new URL('./hybrid-reference-v31414.json',import.meta.url)));check(plan.hybridProfile.id==='small'&&plan.supportTrack.length===601&&plan.angleTrack.length===601);
console.log(`PASS: ${n} synthetic body-basis, timing, bounded control, effect and reference checks. Real BVH/GLB browser execution not tested here.`);
