import './test-fall-v3165.mjs';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {step,fallAudit} from './fall-motion-v3165.mjs';
const read=f=>JSON.parse(readFileSync(new URL(f,import.meta.url)));
const old=read('interaction-v3163-backward-1080p60-qa.json');
const q=read('interaction-v3165-backward-1080p60-qa.json');
const a=q.frameDiagnostics;
const pos=(f,j,k)=>f.landmarks[j].position[k];
const z0=pos(a[0],11,2);
for(const f of a){
 const {z,lift}=step(f.t);
 assert(Math.abs(pos(f,11,2)-z0-z)<.003);
 assert(Math.abs(f.footGaps[1]-lift)<.003);
 assert(Math.abs(f.footGaps[0])<.003);
 if(f.needsHands)assert(Math.abs(pos(f,11,2)-z0+.28)<.003&&Math.abs(f.footGaps[1])<.003);
}
const descent=frames=>{
 const start=frames[0],end=frames.find(f=>f.needsHands);
 const drop=j=>pos(start,j,1)-pos(end,j,1);
 const wrist=(drop(2)+drop(5))/2,shoulder=(drop(0)+drop(3))/2;
 return {wrist,shoulder,pelvis:drop(6),excess:wrist-shoulder};
};
const before=descent(old.frameDiagnostics),after=descent(a);
assert(after.excess<before.excess&&after.pelvis>.3);
const travel=z0-Math.min(...a.map(f=>pos(f,11,2)));
const peakLift=Math.max(...a.map(f=>f.footGaps[1]));
assert(travel>.275&&peakLift>.12);
for(const [i,j,v] of [[100,0,.015],[112,1,0],[180,1,.02],[251,1,-.009]]){
 const copy=structuredClone(a);copy[i].footGaps[j]=v;assert(!fallAudit(copy).pass);
}
console.log(JSON.stringify({before,after,travel,peakLift}));
