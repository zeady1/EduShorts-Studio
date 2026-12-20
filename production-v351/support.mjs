// Rendered planar artwork diagnostics; no native state is changed.
import * as T from '../.vite-v319/deps/three.js';
import fs from 'node:fs';
const alpha=JSON.parse(fs.readFileSync(new URL('./alpha-samples.json',import.meta.url)));
const V=()=>new T.Vector3();
export function samples(mesh,style,edge=true){
 const p=mesh.geometry.attributes.position,a=V().fromBufferAttribute(p,0).applyMatrix4(mesh.matrixWorld),b=V().fromBufferAttribute(p,1).applyMatrix4(mesh.matrixWorld).sub(a),d=V().fromBufferAttribute(p,3).applyMatrix4(mesh.matrixWorld).sub(a);
 const uv=alpha[style][mesh.name][edge?'edge':'grid'];return uv.map(([u,v])=>a.clone().addScaledVector(b,u).addScaledVector(d,v));
}
function moveWorld(mesh,dy,weight){
 const p=mesh.geometry.attributes.position,inv=mesh.matrixWorld.clone().invert(),origin=V().setFromMatrixPosition(mesh.matrixWorld),offset=origin.clone().add(new T.Vector3(0,dy,0)).applyMatrix4(inv); // local delta
 for(let i=0;i<p.count;i++){const q=V().fromBufferAttribute(p,i).addScaledVector(offset,weight(i));p.setXYZ(i,q.x,q.y,q.z);}p.needsUpdate=true;mesh.geometry.computeBoundingSphere();
}
export function fitStance(rig,spec,supports,{maxCorrection=.30}={}){
 const result={};
 for(const side of ['L','R']){
  const s=side==='L'?'R':'L',support=supports?.[side];if(!support)continue;
  const foot=rig.root.children.find(m=>m.visible&&m.name.startsWith('foot'+s)),shin=rig.root.getObjectByName('shin'+s);if(!foot||!shin)throw Error('Missing foot geometry');
  const points=samples(foot,rig.style),min=Math.min(...points.map(p=>p.y));const error=min-support.y;const wanted=-error;
  const valid=Math.abs(wanted)<=maxCorrection;
  if(valid){
   for(const m of rig.root.children.filter(m=>m.name.startsWith('foot'+s)))moveWorld(m,wanted,()=>1);
   // Retarget the illustrated ankle relative to the native sole reference; same correction for swing and stance. Keep knee fixed while the visible shin end follows the foot.
   const part=spec.parts[shin.name],dx=part.b[0]-part.a[0],dy=part.b[1]-part.a[1],den=dx*dx+dy*dy,[x0,y0,x1,y1]=part.sourceRect,xy=[[x0,y0],[x1,y0],[x1,y1],[x0,y1]];
   moveWorld(shin,wanted,i=>((xy[i][0]-part.a[0])*dx+(xy[i][1]-part.a[1])*dy)/den);
  }
  const low=Math.min(...samples(foot,rig.style).map(p=>p.y));result[side]={stance:support.stance,supportY:support.y,before:error,after:low-support.y,correction:valid?wanted:0,valid};
 }
 return result;
}
export function furnitureAudit(rig,boxes){
 const hit=new Set();let depth=0,points=0;
 for(const m of rig.root.children.filter(m=>m.visible)){
  const bb=new T.Box3().setFromPoints(samples(m,rig.style));const candidates=boxes.filter(b=>bb.intersectsBox(b.box));if(!candidates.length)continue;
  for(const p of samples(m,rig.style,false)){points++;for(const b of candidates){if(!b.box.containsPoint(p))continue;const d=Math.min(p.x-b.box.min.x,b.box.max.x-p.x,p.y-b.box.min.y,b.box.max.y-p.y,p.z-b.box.min.z,b.box.max.z-p.z);if(d>.003){hit.add(m.name+'/'+b.name);depth=Math.max(depth,d);}}}
 }
 return {hits:[...hit],depth,points};
}
