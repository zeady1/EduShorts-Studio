import './test-fall-v3152.mjs';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {fallAudit,DURATION} from './fall-motion-v3162.mjs';
import {motionAudit} from './reaction-continuity-v3148.mjs';
const read=f=>JSON.parse(readFileSync(new URL(f,import.meta.url)));
const check=process.argv.includes('--check');
const q=read('interaction-v3162-backward-'+(check?'preflight':'1080p60')+'-qa.json');
const frames=q.frameDiagnostics, start=frames[0],end=frames.at(-1);
assert(q.pass&&q.physics.pass&&q.framing.pass&&q.finePreflight.pass);
assert(Math.abs(q.metadata.plan.targets[0][1]-q.metadata.plan.targets[1][1])<.04);
assert.equal(frames.length,DURATION*(check?30:60));
assert(fallAudit(frames).pass);
const m=motionAudit(frames);
assert(m.valid&&!m.reviewFlags.length&&!m.warningEvents);
let dz=Infinity;
for(const [i,f] of frames.entries()){
 assert.equal(f.t,i/q.sampleRate);
 assert(f.framing.pass);
 if(f.needsHands){
  const back=start.landmarks.find(l=>l.id==='Head').position[2]-f.landmarks.find(l=>l.id==='Head').position[2];
  dz=Math.min(dz,back);assert(back>.5);
  for(const j of [2,5])assert(f.landmarks[j].position[2]<-.35);
 }
}
for(const [i,l] of end.landmarks.entries()){
 const a=start.landmarks[i];assert.equal(a.id,l.id);
 assert(Math.hypot(...l.position.map((x,k)=>x-a.position[k]))<.0001);
 assert(Math.abs(l.rotation.reduce((n,x,k)=>n+x*a.rotation[k],0))>.99999);
}
if(!check){
 const d=read('contact-qa-v3162.json');assert(d.pass&&d.audit.samples===841);
 assert.deepEqual(q.metadata.plan.targets,d.targets);
 assert.equal(q.media.streams[0].nb_frames,'420');
}
console.log('PASS rear displacement, both hands behind, return to start, minimum head travel (m)',dz);

