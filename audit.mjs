import fs from 'node:fs';
import {parts,joints,anchorGap,lowest,norm,sub,LIMITS} from './ragdoll-spec-v318.mjs';
import {MOTION_LIMITS,commonPass} from './ragdoll-calibration-v3181.mjs';
import {ANGLE_TOL,ENERGY_GAIN} from './ragdoll-anatomy-v3187.mjs';
const read=n=>JSON.parse(fs.readFileSync(n+'.json','utf8'));
const raw=read('qa'),results=[];
for(const dir of ['left','right'])for(const mu of [.8,.6,1.05]){
const id=dir+mu;
if(!fs.existsSync(id+'-projected.json'))continue;
const rows=read(id+'-projected'),trace=read(id),r=raw.results.find(x=>x.direction===dir&&x.friction===mu);
let depth=0,gap=0,v=0,w=0,accel=0,previous,maxStep=0;
const dist=(a,b)=>norm(sub(a,b));
for(const [i,f] of rows.entries()){
 if(f.i!==i||f.rotations.length!==19||f.coords.length!==19||![f.floor,f.gap,...f.coords.flat(),...f.rotations.flat()].every(Number.isFinite))throw Error('Invalid pose '+id+' '+i);
 depth=Math.max(depth,-f.floor);gap=Math.max(gap,f.gap);
 if(!i)continue;
 const p=rows[i-1],vel=f.coords.map((x,k)=>sub(x,p.coords[k]).map(u=>u*60));
 for(const [k,x] of vel.entries()){
 v=Math.max(v,norm(x));
 if(previous)accel=Math.max(accel,60*dist(x,previous[k]));
 const dot=f.rotations[k].reduce((a,y,j)=>a+y*p.rotations[k][j],0);
 w=Math.max(w,120*Math.acos(Math.min(1,Math.abs(dot))));
 }
 previous=vel;
}
const foot=(f,s)=>Math.min(...f.boxes.filter(b=>b[0].startsWith('Foot'+s)).map(b=>b[2]));
const stance=Math.max(...[rows[0],rows.at(-1)].flatMap(f=>['L','R'].map(s=>Math.abs(foot(f,s)))));
const finalDrift=Math.max(...rows.at(-1).coords.map((p,k)=>dist(p,rows.at(-2).coords[k])));
const rawPass=r.pass&&r.bodyCount===15&&r.jointCount===14&&r.steps===15361&&r.maxFloorDepth<=LIMITS.floor&&r.maxJointGap<=LIMITS.joint&&r.maxSpeed<=MOTION_LIMITS.speed&&r.maxAngular<=MOTION_LIMITS.angular&&r.energyGain<=ENERGY_GAIN&&r.maxAngleError<=ANGLE_TOL&&r.transitionPass&&r.hold&&trace.length===481&&trace.every(f=>f.poses.length===15&&joints.every(j=>anchorGap(j,f.poses)<=LIMITS.joint)&&parts.every((m,k)=>lowest(m,f.poses[k])>=-LIMITS.floor));
const extent=Math.max(...rows.map(f=>f.extent));const pass=extent<1&&!!rawPass&&rows.length===480&&depth<=LIMITS.floor&&gap<=LIMITS.joint&&stance<=LIMITS.floor&&v<=MOTION_LIMITS.speed&&w<=MOTION_LIMITS.angular&&finalDrift<.0001&&['animation','dynamic','settled-hold','recovery'].every(s=>rows.some(x=>x.stage===s));
const result={direction:dir,friction:mu,pass,extent,rawPass,frames:rows.length,depth,gap,v,w,accel,stance,finalDrift};
console.log(id,extent,pass,depth,gap,v,w,accel,stance,finalDrift);
results.push(result);
}
const pass=raw.pass&&commonPass(results);
fs.writeFileSync('native-qa.json',JSON.stringify({pass,scope:'19 native bone transforms at 60 Hz, mesh floor via every vertex, independent ankle closure and both feet at rest. Acceleration is observed, no inherited acceleration threshold. Recovery uses Rapier with external torso torque until 4.1 s after settling, then a stable handoff. No exhaustive self-intersection certification.',results},null,2));
if(!pass)process.exitCode=1;

