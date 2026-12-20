// Depth-aware presentation adapter for the V3.35 bespoke illustrated 2D body rig.
// Native motion/physics remain read-only.
import * as T from '../.vite-v319/deps/three.js';
import {bindIllustrated2DActor} from './rig2d-styled.mjs';
const V=()=>new T.Vector3();
const pair={
 'upper-arm':['UpperArm','LowerArm'],'sleeve-cuff':['UpperArm','LowerArm'],'forearm':['LowerArm','Palm2'],'wrist-cuff':['LowerArm','Palm2'],'forearm-highlight':['LowerArm','Palm2'],'hand':['Palm2','Palm2'],'finger':['Palm2','Palm2'],'thumb':['Palm2','Palm2'],
 thigh:['UpperLeg','LowerLeg'],shin:['LowerLeg','Foot'],shoe:['Foot','Foot'],sole:['Foot','Foot'],sock:['LowerLeg','Foot'],knee:['LowerLeg','LowerLeg'],elbow:['LowerArm','LowerArm'],'pants-stripe':['UpperLeg','LowerLeg']
};
export function bindStyledDepthRig(actor,index=0){
 const rig=bindIllustrated2DActor(actor,index);const root=rig.root;
 const headFill=root.getObjectByName('head'),headOutline=root.getObjectByName('head-outline');
 const neckShape=new T.Shape();neckShape.moveTo(-.62,1);neckShape.bezierCurveTo(-.86,.65,-.86,-.65,-.62,-1);neckShape.quadraticCurveTo(0,-1.12,.62,-1);neckShape.bezierCurveTo(.86,-.65,.86,.65,.62,1);neckShape.quadraticCurveTo(0,1.12,-.62,1);
 const neckGeometry=new T.ShapeGeometry(neckShape,16);const neckOutline=new T.Mesh(neckGeometry,headOutline.material),neck=new T.Mesh(neckGeometry,headFill.material);neckOutline.name='neck-outline';neck.name='neck';root.add(neckOutline,neck);
 function update(camera,expression='neutral'){
  if(!rig.update(camera,expression))return false;
  const depth=n=>-actor.getObjectByName(n).getWorldPosition(V()).applyMatrix4(camera.matrixWorldInverse).z;
  const base=depth('Body'),head=depth('Head'),torso=root.getObjectByName('torso').position,headPos=root.getObjectByName('head').position,dx=headPos.x-torso.x,dy=headPos.y-torso.y;
  for(const [m,b] of [[neckOutline,.018],[neck,0]]){m.position.set(torso.x+dx*.5,torso.y+dy*.5,.009+(b?0:.0008));m.scale.set(.055+b,Math.hypot(dx,dy)*.50+.025+b,1);m.rotation.z=Math.atan2(-dx,dy);}
  for(const m of root.children){
   const name=m.name.replace(/-outline$/,'');let d=base;
   const match=name.match(/^(upper-arm|sleeve-cuff|forearm|wrist-cuff|forearm-highlight|hand|finger|thumb|thigh|shin|shoe|sole|sock|elbow|knee|pants-stripe)-(L|R)$/);
   if(match){const [a,b]=pair[match[1]].map(n=>depth(n+match[2]));d=(a+b)/2;}
   else if(/^(head|hair|eye|mouth|brow|nose|ear|sideburn|cheek)/.test(name))d=head;
   else if(name==='neck')d=(head+base)/2+.04;
   else if(/^(torso|pelvis|shirt|collar|belt|pocket|shirt-seam)/.test(name))d=(base+depth('UpperArmL')/2+depth('UpperArmR')/2)/2;
   const offset=m.position.z,nd=Math.max(camera.near+.1,d-offset),od=base-offset,ratio=nd/od;
   m.position.x*=ratio;m.position.y*=ratio;m.scale.x*=ratio;m.scale.y*=ratio;m.position.z=base-nd;
  }
  root.updateMatrixWorld(true);return true;
 }
 return {...rig,update,dispose(){neckOutline.removeFromParent();neck.removeFromParent();neckGeometry.dispose();rig.dispose();}};
}
