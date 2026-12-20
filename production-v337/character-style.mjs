// Optional 2D presentation styles. Native skeleton is read-only; no physics or camera engine edits.
import * as T from '../.vite-v319/deps/three.js';
import {bindStyledDepthRig} from '../production-v334/rig-depth.mjs';
export const STYLES=['classic-stickman','advanced-stickman','cartoon'];
const N=['Body','Head','UpperArmL','UpperArmR','LowerArmL','LowerArmR','Palm2L','Palm2R','UpperLegL','UpperLegR','LowerLegL','LowerLegR','FootL','FootR'];
export function bindCharacterStyle(actor,style='cartoon',profile=0){
 if(!STYLES.includes(style))throw Error('Unsupported character style');
 if(style==='cartoon')return bindStyledDepthRig(actor,profile);
 const advanced=style==='advanced-stickman',bones=Object.fromEntries(N.map(n=>[n,actor.getObjectByName(n)]));if(N.some(n=>!bones[n]))throw Error('Missing native bones');
 const root=new T.Group(),old=[];actor.traverse(o=>{if(o.isMesh){old.push([o,o.visible]);o.visible=false;}});
 const circle=new T.CircleGeometry(1,32),bar=new T.PlaneGeometry(2,2),ink=new T.MeshBasicMaterial({color:0x1b2935,side:T.DoubleSide}),skin=new T.MeshBasicMaterial({color:0xffe6ae,side:T.DoubleSide}),accent=new T.MeshBasicMaterial({color:0x2ba2a0,side:T.DoubleSide});
 function part(name,g,mat){const m=new T.Mesh(g,mat);m.name=name;root.add(m);return m;}
 const lines=['spine','shoulders','hips','neck','upperL','upperR','lowerL','lowerR','thighL','thighR','shinL','shinR'].map(n=>[n,part(n,bar,ink)]);
 const joints=N.filter(n=>n!=='Body'&&n!=='Head').map(n=>[n,part('joint-'+n,circle,ink)]);const headOutline=part('head-outline',circle,ink),head=part('head',circle,skin);
 const eyes=[part('eye-L',circle,ink),part('eye-R',circle,ink)],mouth=part('mouth',circle,ink),feet=[part('foot-L',circle,ink),part('foot-R',circle,ink)],scarf=part('scarf',bar,accent);
 const V=()=>new T.Vector3(),mid=(a,b)=>a.clone().add(b).multiplyScalar(.5);
 function update(camera,expression='neutral'){
  actor.updateWorldMatrix(true,true);camera.updateWorldMatrix(true,false);camera.matrixWorldInverse.copy(camera.matrixWorld).invert();
  const p=Object.fromEntries(N.map(n=>[n,bones[n].getWorldPosition(V()).applyMatrix4(camera.matrixWorldInverse)]));const d=-p.Body.z;if(d<=camera.near||N.some(n=>-p[n].z<=camera.near)){root.visible=false;return false;}
  root.visible=actor.visible;root.position.copy(camera.localToWorld(new T.Vector3(0,0,-d)));camera.getWorldQuaternion(root.quaternion);
  const q=Object.fromEntries(N.map(n=>[n,new T.Vector3(p[n].x*d/-p[n].z,p[n].y*d/-p[n].z,0)]));
  const sh=mid(q.UpperArmL,q.UpperArmR),hip=mid(q.UpperLegL,q.UpperLegR),a=q.Head.clone().sub(hip).normalize();if(a.lengthSq()<.1)a.set(0,1,0);const center=q.Head.clone().addScaledVector(a,.15),r=advanced?.182:.155,w=advanced?.032:.022;
  function dot(m,v,rx,ry,z){m.position.set(v.x,v.y,z);m.scale.set(rx,ry,1);m.rotation.z=Math.atan2(-a.x,a.y);m.visible=true;}
  function seg(m,b,c,width,z){const v=mid(b,c);m.position.set(v.x,v.y,z);m.scale.set(width,Math.max(.001,b.distanceTo(c)/2+width*.55),1);m.rotation.z=Math.atan2(-(c.x-b.x),c.y-b.y);m.visible=true;}
  const pairs={spine:[sh,hip],shoulders:[q.UpperArmL,q.UpperArmR],hips:[q.UpperLegL,q.UpperLegR],neck:[sh,center.clone().addScaledVector(a,-r)]};
  for(const s of ['L','R']){pairs['upper'+s]=[q['UpperArm'+s],q['LowerArm'+s]];pairs['lower'+s]=[q['LowerArm'+s],q['Palm2'+s]];pairs['thigh'+s]=[q['UpperLeg'+s],q['LowerLeg'+s]];pairs['shin'+s]=[q['LowerLeg'+s],q['Foot'+s]];}
  for(const [n,m] of lines)seg(m,...pairs[n],w,.005);
  for(const [n,m] of joints)dot(m,q[n],w*1.04,w*1.04,.01);
  dot(headOutline,center,r+.012,r+.012,.024);dot(head,center,r,r,.026);
  const right=new T.Vector3(a.y,-a.x,0);for(let i=0;i<2;i++){dot(eyes[i],center.clone().addScaledVector(right,i?.057:-.057).addScaledVector(a,.026),.017,expression==='happy'?.012:.027,.03);eyes[i].visible=advanced;}
  dot(mouth,center.clone().addScaledVector(a,-.075),expression==='surprised'?.023:.038,expression==='surprised'?.035:.011,.03);mouth.visible=advanced;
  for(let i=0;i<2;i++){dot(feet[i],q['Foot'+['L','R'][i]].clone().addScaledVector(right,.035),.064,.024,.015);feet[i].visible=advanced;}
  seg(scarf,sh.clone().addScaledVector(right,-.085),sh.clone().addScaledVector(right,.085),.025,.017);scarf.visible=advanced;
  root.updateMatrixWorld(true);return true;
 }
 return {root,actor,update,dispose(){root.removeFromParent();for(const [o,v] of old)o.visible=v;circle.dispose();bar.dispose();ink.dispose();skin.dispose();accent.dispose();}};
}
