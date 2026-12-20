import './test-fall-v3152.mjs';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {step,fallAudit,DURATION} from './fall-motion-v3167.mjs';
import {motionAudit} from './reaction-continuity-v3148.mjs';
const read=f=>JSON.parse(readFileSync(new URL(f,import.meta.url)));
const q=read('interaction-v3167-backward-1080p60-qa.json');
const frames=q.frameDiagnostics,start=frames[0],end=frames.at(-1);
const m=motionAudit(frames),dense=q.metadata.plan;
assert(q.pass&&q.physics.pass&&q.framing.pass&&q.finePreflight.pass&&q.finePreflight.samples===961);
assert(dense.motion.valid&&!dense.motion.reviewFlags.length&&!dense.motion.warningEvents);
assert(m.valid&&!m.reviewFlags.length&&!m.warningEvents);
assert.equal(frames.length,DURATION*60);
const dist=(x,y)=>Math.hypot(...x.map((v,i)=>v-y[i]));
const xyz=(f,j)=>f.landmarks[j].position;
const lengths=[6,9].map(j=>dist(xyz(start,j),xyz(start,j+1))+dist(xyz(start,j+1),xyz(start,j+2)));
const fullyDown=f=>f.t>=2.69&&f.t<=3.65;
function verify(F){
 assert(fallAudit(F).pass);
 for(const [i,f] of F.entries()){
  assert.equal(f.t,i/60);assert(f.framing.pass);
  assert(f.footGaps.some(y=>Math.abs(y)<.003)||f.backGap<.012);
  assert(f.footGaps.every((y,k)=>Math.abs(y-step(f.t,k).lift)<.003));
  if(f.needsHands)assert(f.backGap>=-.003&&f.backGap<=.012&&f.handContacts.every(n=>n>=3));
  if(fullyDown(f)){
   assert(f.footGaps.every(y=>Math.abs(y)<.003));
   for(const [k,j] of [6,9].entries()){
    assert(dist(xyz(f,j),xyz(f,j+2))/lengths[k]>.985);
    assert(xyz(f,j+1)[1]<.28&&xyz(f,j+2)[2]-xyz(f,j)[2]>.72);
    assert(xyz(f,j+1)[1]<xyz(start,j+1)[1]-.19);
    assert(xyz(f,j+2)[2]>xyz(start,j+2)[2]+.10);
   }
   assert(xyz(f,13)[2]<xyz(start,13)[2]-1);
  }
 }
}
verify(frames);
for(const l of end.landmarks){
 const a=start.landmarks.find(x=>x.id===l.id);
 assert(dist(a.position,l.position)<.0001);
 assert(Math.abs(l.rotation.reduce((n,x,k)=>n+x*a.rotation[k],0))>.99999);
}
for(const mutate of [f=>f.backGap=.04,f=>f.landmarks[7].position[1]=.42,f=>f.footGaps[1]=.04,f=>f.handContacts[1]=0,f=>f.landmarks[11].position[2]-=.15]){
 const copy=frames.slice();copy[180]=structuredClone(copy[180]);mutate(copy[180]);assert.throws(()=>verify(copy));
}
const down=frames.filter(fullyDown);assert(down.length>=57);
const stats={fullExtensionFrames:down.length,backGap:Math.max(...down.map(f=>f.backGap)),legs:[6,9].map((j,i)=>({leg:start.landmarks[j].id,extension:dist(xyz(down[0],j),xyz(down[0],j+2))/lengths[i],kneeDescent:xyz(start,j+1)[1]-xyz(down[0],j+1)[1],ankleTravel:xyz(down[0],j+2)[2]-xyz(start,j+2)[2],peakFootLift:Math.max(...frames.map(f=>f.footGaps[i]))}))};
console.log(JSON.stringify(stats));
