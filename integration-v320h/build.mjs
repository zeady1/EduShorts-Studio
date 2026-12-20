import fs from 'node:fs';
import R from '../.vite-v319/deps/@dimforge_rapier3d-compat.js';
import {Quaternion} from '../.vite-v319/deps/three.js';
import {createMocapReference,referencePose,source} from '../integration-v320m/mocap.mjs';
import {parts,joints,lowest,anchorGap,cornerPoints,rotate,LIMITS,angleBetween} from '../ragdoll-spec-v318.mjs';
await R.init();
const path=new URL('./',import.meta.url),read=n=>JSON.parse(fs.readFileSync(new URL('../'+n,import.meta.url))),write=(n,o)=>fs.writeFileSync(new URL(n,path),JSON.stringify(o));
const V=a=>({x:a[0],y:a[1],z:a[2]}),Q=a=>({...V(a),w:a[3]}),sub=(a,b)=>a.map((v,i)=>v-b[i]),dist=(a,b)=>Math.hypot(...sub(a,b));
const shapes=parts.map(p=>new R.Cuboid(...p.half)),corners=parts.map(p=>cornerPoints(p.half));
const connected=new Set(joints.flatMap(j=>[j.a+'/'+j.b,j.b+'/'+j.a]));const support=p=>/^(hand|foot)[LR]$/.test(p.id);
const cornersAt=(poses)=>poses.map((p,i)=>corners[i].map(c=>rotate(p.q,c).map((x,k)=>x+p.p[k])));
const smooth=x=>(x=Math.max(0,Math.min(1,x)),x*x*x*(x*(x*6-15)+10));
const raw=read('qa.json'),results=[];
for(const side of ['left','right'])for(const mu of [.6,.8,1.05]){
 const id=side+mu,fall=read(id+'.json'),base=fall.findIndex(f=>f.stage==='settled-hold'),initial=fall[base],ref=createMocapReference(initial,side),dt=1/120,N=660,rows=[{t:0,stage:'settled-hold',poses:initial.poses.map(({id,p,q})=>({id,p,q}))}];
 let prev=rows[0].poses,points=cornersAt(prev),offset=[initial.poses[0].p[0],0,initial.poses[0].p[2]],maxDepth=0,maxGap=0,maxSpeed=0,maxAngular=0,maxAcc=0,maxSlip=0,overlapFrames=0,overlapPairs={},contactFrames=0,rapierQueries=0,priorV=null,groundContacts={},peakOffset=0;
 for(let i=1;i<=N+60;i++){
  // Recovery target is time-warped with zero endpoint velocities. Final 0.5 s is a standing hold.
  const u=Math.min(1,i/N), t=ref.duration*smooth(u),poses=referencePose(ref.sample(t));
  // Begin at the actual settled transform, smoothly absorb the sub-mm grounded FK difference.
  const fade=1-smooth(i/24),start=referencePose(ref.sample(0));
  const rootDelta=initial.poses[0].p[1]-start[0].p[1];
  for(const p of poses){p.p[0]+=offset[0];p.p[1]+=rootDelta*fade;p.p[2]+=offset[2];}
  let now=cornersAt(poses),d=[0,0],n=0;
  // Least-squares root support adjustment from the same contact corners. Not force balance or independent limb IK.
  for(let k=0;k<parts.length;k++)if(support(parts[k]))for(let c=0;c<8;c++)if(Math.max(points[k][c][1],now[k][c][1])<=.003){d[0]+=points[k][c][0]-now[k][c][0];d[1]+=points[k][c][2]-now[k][c][2];n++;}
  if(n){const len=Math.hypot(...d)/n,scale=Math.min(1,.009/Math.max(len,1e-12))/n;const dx=d[0]*scale,dz=d[1]*scale;offset[0]+=dx;offset[2]+=dz;peakOffset=Math.max(peakOffset,Math.hypot(dx,dz));for(const p of poses){p.p[0]+=dx;p.p[2]+=dz;}contactFrames++;}
  now=cornersAt(poses);let collision=false;
  for(let k=0;k<parts.length;k++){
   const p=poses[k];maxDepth=Math.max(maxDepth,-lowest(parts[k],p));
   const pl=prev[k];maxSpeed=Math.max(maxSpeed,dist(p.p,pl.p)/dt);maxAngular=Math.max(maxAngular,angleBetween(p.q,pl.q)/dt);
   if(support(parts[k]))for(let c=0;c<8;c++)if(Math.max(points[k][c][1],now[k][c][1])<=.003){maxSlip=Math.max(maxSlip,Math.hypot(points[k][c][0]-now[k][c][0],points[k][c][2]-now[k][c][2]));groundContacts[p.id]=(groundContacts[p.id]??0)+1;}
   for(let j=k+1;j<parts.length;j++)if(!connected.has(p.id+'/'+poses[j].id)){
    const a=poses[j];rapierQueries++;const contact=shapes[k].contactShape(V(p.p),Q(p.q),shapes[j],V(a.p),Q(a.q),0);
    if(contact&&contact.distance<-.003){collision=true;const key=p.id+'/'+a.id;const item=overlapPairs[key]??={frames:0,maxDepth:0};item.frames++;item.maxDepth=Math.max(item.maxDepth,-contact.distance);}
   }
  }
  if(collision)overlapFrames++;
  const vel=poses.map((p,k)=>sub(p.p,prev[k].p).map(v=>v/dt));if(priorV)maxAcc=Math.max(maxAcc,...vel.map((v,k)=>dist(v,priorV[k])/dt));priorV=vel;
  maxGap=Math.max(maxGap,...joints.map(j=>anchorGap(j,poses)));rows.push({t:i*dt,stage:'recovery',poses});prev=poses;points=now;
 }
 const final=rows.at(-1).poses,standingFeet=parts.filter(p=>p.id.startsWith('foot')).map(p=>Math.abs(lowest(p,final.find(f=>f.id===p.id))));const handoff=dist(rows[0].poses[0].p,initial.poses[0].p),finalDrift=Math.max(...final.map((p,k)=>dist(p.p,rows.at(-2).poses[k].p)));
 const rawPass=raw.results.find(r=>r.direction===side&&r.friction===mu)?.pass===true;
 const gates={savedFall:rawPass,floor:maxDepth<=LIMITS.floor,joints:maxGap<=LIMITS.joint,speed:maxSpeed<=6,angular:maxAngular<=20,supportSlip:maxSlip<=.0015,proxyIntersections:overlapFrames===0,stand:final[0].p[1]>.99&&standingFeet.every(x=>x<=.003)&&finalDrift<=.0001,handoff:handoff<=.003};
 // 1.5 mm per 120 Hz sample is the equivalent of the previous 3 mm/60 Hz slip review threshold.
 const report={id,base,frames:rows.length,rawPass,maxDepth,maxGap,maxSpeed,maxAngular,maxAcc,maxSlip,overlapFrames,overlapPairs,contactFrames,groundContacts,peakOffset,rapierQueries,standingFeet,finalHeight:final[0].p[1],finalDrift,handoff,gates,pass:Object.values(gates).every(Boolean)};results.push(report);console.log(id,JSON.stringify({maxDepth,maxGap,maxSpeed,maxAngular,maxAcc,maxSlip,overlapFrames,contactFrames,standingFeet,gates}));
 // Output track begins with the saved physical fall; animation recovery is explicitly separate. 60 Hz playback.
 const combined=[...fall.slice(0,base+1),...rows.filter((_,i)=>i>0&&i%2===0).map(r=>({...r,t:initial.t+r.t}))];write(id+'-hybrid.json',combined);
}
write('qa.json',{version:'3.20-hybrid-candidate',source,engine:R.version(),scope:'Saved raw physical fall + time-warped FK CMU recovery. Rapier nonadjacent box contact queries, geometry floor and joints, temporal support root least squares. No force-driven recovery or independent IK yet; no full mesh or front/back proof. Raw fall results reused, not rerun.',results,pass:results.every(r=>r.pass),visualApproval:false});
