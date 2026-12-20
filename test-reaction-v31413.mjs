import assert from 'node:assert/strict';
import {PROFILES,bodyBasis,components,sample,windowFor,control,effect} from './reaction-hybrid-v31413.mjs';
import {validateBVH} from './fetch-mocap-v31413.mjs';
import {readFileSync} from 'node:fs';
let n=0;const check=(v)=>{assert.ok(v);n++;};
for(let i=0;i<360;i++){const a=i*Math.PI/180,r=[-Math.cos(a),0,Math.sin(a)],l=r.map(x=>-x),b=bodyBasis(r,l);check(Math.abs(components(r,b)[0]-1)<1e-10);check(Math.abs(components(b[2],b)[2]-1)<1e-10);check(Math.abs(components([0,1,0],b)[1]-1)<1e-10);}
const f=Array.from({length:240},(_,i)=>Array.from({length:4},(_,j)=>[Math.sin((i+j)/80),-Math.cos((i+j)/80),0]));
for(let i=0;i<=600;i++){for(const v of sample(f,i/600))check(Math.abs(Math.hypot(...v)-1)<1e-10);for(const p of PROFILES)for(const role of [true,false])for(const side of ['R','L']){const t=i/60,c=control(t,role,side,p);check(c.weight>=0&&c.weight<=1&&c.phase>=0&&c.phase<=1);if(role&&side==='R'&&t<=4.35)check(c.weight===0);}}
const w=windowFor(f,60,'receiver');check(w.end>w.start&&w.score>0);
const base=[{landmarks:[{id:'A:Palm2L',position:[0,0,0]},{id:'B:Palm2R',position:[0,0,0]}]}];check(!effect(base,base).pass);check(effect(base,[{landmarks:[{id:'A:Palm2L',position:[.04,0,0]},{id:'B:Palm2R',position:[.05,0,0]}]}]).pass);
const h='HIERARCHY\nROOT Hips\n{\nOFFSET 0 0 0\nCHANNELS 3 Xposition Yposition Zposition\nEnd Site\n{\nOFFSET 0 1 0\n}\n}\nMOTION\nFrames: 3\nFrame Time: 0.01666667\n';check(validateBVH(Buffer.from(h+'0 0 0\n1 0 0\n2 0 0\n')).frames===3);assert.throws(()=>validateBVH(Buffer.from(h+'0 0 0\n')));n++;assert.throws(()=>validateBVH(Buffer.from(h+'0 0 0\n1 0 0\n2 x 0\n')));n++;
const p=JSON.parse(readFileSync(new URL('./hybrid-reference-v31413.json',import.meta.url)));check(p.supportTrack.length===601&&p.angleTrack.length===601&&p.naturalProfile.id==='counterbalanced-drive');
console.log(`PASS: ${n} synthetic direction, timing, validation and reference checks. Actual BVH/RobotExpressive runtime not tested here.`);
