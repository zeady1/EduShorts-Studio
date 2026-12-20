// Optional presentation adapter; native motion and collision state are read-only.
import * as T from '../.vite-v319/deps/three.js';
import {bind2DActor} from '../production-batch/rig2d.mjs';
const V=()=>new T.Vector3();
const pair={
 'upper-arm':['UpperArm','LowerArm'],'forearm':['LowerArm','Palm2'], 'hand':['Palm2','Palm2'],
 thigh:['UpperLeg','LowerLeg'],shin:['LowerLeg','Foot'],shoe:['Foot','Foot']
};
export function bindDepthRig(actor,index=0){
 const rig=bind2DActor(actor,index);
 const headFill=rig.root.getObjectByName('head'),headOutline=rig.root.getObjectByName('head-outline');
 const neckOutline=new T.Mesh(headFill.geometry,headOutline.material),neck=new T.Mesh(headFill.geometry,headFill.material);
 neckOutline.name='neck-outline';neck.name='neck';rig.root.add(neckOutline,neck);
 function update(camera,expression='neutral'){
  if(!rig.update(camera,expression))return false;
  const depth=n=>-actor.getObjectByName(n).getWorldPosition(V()).applyMatrix4(camera.matrixWorldInverse).z;
  const base=depth('Body'),head=depth('Head');
  const h=headFill.position,t=rig.root.getObjectByName('torso').position,dx=h.x-t.x,dy=h.y-t.y;
  // The original proxy has a visible gap between the neck joint and the head artwork.
  // Add a planar connector behind both pieces; use the same skin/outline as the head.
  for(const [m,b] of [[neckOutline,.018],[neck,0]]){m.position.set(t.x+dx*.5,t.y+dy*.5,.009+(b?0:.0008));m.scale.set(.078+b,Math.hypot(dx,dy)*.5+.04+b,1);m.rotation.z=Math.atan2(-dx,dy);}

  for(const m of rig.root.children){
   const name=m.name.replace(/-outline$/,'');let d=base;
   const match=name.match(/^(upper-arm|forearm|hand|thigh|shin|shoe)-(L|R)$/);
   if(match){const [a,b]=pair[match[1]].map(n=>depth(n+match[2]));d=(a+b)/2;}
   else if(/^(head|hair|eye|mouth)/.test(name))d=head;
   else if(name==='neck')d=(head+base)/2+.04;
   else if(name==='torso')d=(base+depth('UpperArmL')/2+depth('UpperArmR')/2)/2;
   // Keep the projected shape unchanged while placing each flat piece at its own depth.
   const offset=m.position.z,nd=Math.max(camera.near+.1,d-offset),od=base-offset,ratio=nd/od;
   m.position.x*=ratio;m.position.y*=ratio;m.scale.x*=ratio;m.scale.y*=ratio;m.position.z=base-nd;
  }
  rig.root.updateMatrixWorld(true);return true;
 }
 return {...rig,update};
}
