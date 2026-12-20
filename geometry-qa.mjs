import fs from 'node:fs';
import {LIMITS} from './ragdoll-spec-v318.mjs';
const read=id=>JSON.parse(fs.readFileSync(id+'.json'));
const cases=[];
for(const dir of ['left','right'])for(const mu of [.6,.8,1.05]){
 const id=dir+mu,rows=read(id+'-projected'),pairs={},support={},reach={};
 const distance=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
 if(rows.length!==480)throw Error(id);
 for(const [i,{i:index,coords:p,meshAudit:m}] of rows.entries()){
  if(index!==i||Object.keys(m.support).length!==4)throw Error(id);
  for(const {bones,trianglePairs} of m.intersections)(pairs[bones.join('/')]??=[]).push([i,trianglePairs]);
  for(const [bone,v] of Object.entries(m.support)){
   const s=support[bone]??={frames:0,maxSlip:0,frame:null,minClearance:Infinity};
   s.frames+=Number(v.contacts>0);
   s.minClearance=Math.min(s.minClearance,v.clearance);
   if(v.slip>s.maxSlip)Object.assign(s,{maxSlip:v.slip,frame:i});
  }
  // Native mapping order per side: thigh, shin, foot, upper arm, forearm, three palms.
  for(const k of [3,11])for(const end of [k+2,k+5,k+6,k+7]){
   const a=end===k+2?k:k+3,b=a+1;
   const length=distance(p[a],p[b])+distance(p[b],p[end]);
   const r=reach[end]??={rest:length,maxStretch:0,overtravel:0};
   r.maxStretch=Math.max(r.maxStretch,length-r.rest);
   r.overtravel=Math.max(r.overtravel,distance(p[a],p[end])-r.rest);
  }
 }
 const collisionFrames=rows.filter(r=>r.meshAudit.intersections.length).length;
 const stretch=Math.max(...Object.values(reach).map(v=>v.maxStretch));
 console.log(id,collisionFrames,Object.keys(pairs),stretch,Object.values(support).map(s=>[s.frames,s.maxSlip]));
 cases.push({id,pairs,collisionFrames,support,reach,geometryPass:!collisionFrames&&stretch<=LIMITS.joint});
}
const geometryPass=cases.every(c=>c.geometryPass);
fs.writeFileSync('geometry-qa.json',JSON.stringify({geometryPass,scope:'Rendered surface intersections, reach and peak horizontal travel in metres per consecutive contact frame. Slip diagnostic only. Frame indices start at zero.',cases},null,2));
if(!geometryPass)process.exitCode=1;
