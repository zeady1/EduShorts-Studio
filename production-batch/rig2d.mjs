// Additive 2D visual proxy. The native 3D rig remains the motion/physics source.
import * as T from '../.vite-v319/deps/three.js';
const REQUIRED=['Body','Head','UpperArmL','LowerArmL','Palm2L','UpperArmR','LowerArmR','Palm2R','UpperLegL','LowerLegL','FootL','UpperLegR','LowerLegR','FootR'];
const vec=()=>new T.Vector3();
const palettes=[{shirt:0x2881a9,pants:0x324762,skin:0xffd7b0},{shirt:0xe28a3d,pants:0x42415d,skin:0xe9ad83}];
export function bind2DActor(actor,index=0){
 const joints=Object.fromEntries(REQUIRED.map(n=>[n,actor.getObjectByName(n)]));
 if(REQUIRED.some(n=>!joints[n]))throw Error('Missing native joints: '+REQUIRED.filter(n=>!joints[n]).join(','));
 const root=new T.Object3D();root.name='2d-visual-'+index;const palette=palettes[index%palettes.length];
 const geo=new T.CircleGeometry(1,32);const materials=new Map();const original=[];
 const mat=color=>{if(!materials.has(color))materials.set(color,new T.MeshBasicMaterial({color,side:T.DoubleSide}));return materials.get(color);};
 const mesh=(name,color)=>{const m=new T.Mesh(geo,mat(color));m.name=name;root.add(m);return m;};
 const outline=0x202d3b;
 const pieces=[];
 function piece(name,color,layer){const border=mesh(name+'-outline',outline),fill=mesh(name,color);const p={border,fill,layer};pieces.push(p);return p;}
 const arms={},legs={},hands={},shoes={};
 for(const [k,s] of ['L','R'].entries()){
  arms[s]=[piece('upper-arm-'+s,palette.shirt,.005+k*.003),piece('forearm-'+s,palette.skin,.006+k*.003)];
  legs[s]=[piece('thigh-'+s,palette.pants,.001+k*.003),piece('shin-'+s,palette.pants,.002+k*.003)];
  hands[s]=piece('hand-'+s,palette.skin,.012+k*.003);shoes[s]=piece('shoe-'+s,0x24303c,.006+k*.003);
 }
 const torso=piece('torso',palette.shirt,.011),head=piece('head',palette.skin,.020);
 const eyes=[mesh('eye-left',outline),mesh('eye-right',outline)],mouth=mesh('mouth',outline);
 const hair=mesh('hair',0x392f30);
 actor.traverse(o=>{if(o.isMesh){original.push([o,o.visible]);o.visible=false;}});
 let disposed=false;
 function ellipse(p,x,y,rx,ry,angle){for(const [m,b] of [[p.border,.018],[p.fill,0]]){m.position.set(x,y,p.layer+(b?0:.0008));m.scale.set(rx+b,ry+b,1);m.rotation.z=angle;}}
 function segment(p,a,b,r){const dx=b.x-a.x,dy=b.y-a.y;ellipse(p,(a.x+b.x)/2,(a.y+b.y)/2,r,Math.hypot(dx,dy)/2+r*.65,Math.atan2(-dx,dy));}
 function detail(m,x,y,sx,sy,a,z){m.position.set(x,y,z);m.scale.set(sx,sy,1);m.rotation.z=a;}
 function update(camera,expression='neutral'){
  if(disposed)throw Error('2D rig disposed');if(!['neutral','surprised','happy'].includes(expression))throw Error('Unknown expression');
  actor.updateWorldMatrix(true,true);camera.updateWorldMatrix(true,false);camera.matrixWorldInverse.copy(camera.matrixWorld).invert();
  const q=Object.fromEntries(REQUIRED.map(n=>[n,joints[n].getWorldPosition(vec()).applyMatrix4(camera.matrixWorldInverse)]));
  const depth=-q.Body.z;if(depth<=camera.near||Object.values(q).some(p=>-p.z<=camera.near)){root.visible=false;return false;}
  root.visible=actor.visible;root.position.copy(camera.localToWorld(new T.Vector3(0,0,-depth)));camera.getWorldQuaternion(root.quaternion);
  const pts=Object.fromEntries(Object.entries(q).map(([n,p])=>[n,{x:p.x*depth/-p.z,y:p.y*depth/-p.z}]));
  const mid=(a,b)=>({x:(a.x+b.x)/2,y:(a.y+b.y)/2});
  const hip=mid(pts.UpperLegL,pts.UpperLegR),shoulder=mid(pts.UpperArmL,pts.UpperArmR);
  const axis=new T.Vector2(pts.Head.x-hip.x,pts.Head.y-hip.y);if(axis.lengthSq()<1e-6)axis.set(0,1);axis.normalize();const angle=Math.atan2(-axis.x,axis.y);
  for(const s of ['L','R']){
   segment(arms[s][0],pts['UpperArm'+s],pts['LowerArm'+s],.105);segment(arms[s][1],pts['LowerArm'+s],pts['Palm2'+s],.074);
   segment(legs[s][0],pts['UpperLeg'+s],pts['LowerLeg'+s],.115);segment(legs[s][1],pts['LowerLeg'+s],pts['Foot'+s],.092);
   const h=pts['Palm2'+s],f=pts['Foot'+s];ellipse(hands[s],h.x,h.y,.093,.115,angle);ellipse(shoes[s],f.x,f.y-.045,.14,.075,0);
  }
  segment(torso,hip,shoulder,.215);
  const h=pts.Head,center={x:h.x+axis.x*.14,y:h.y+axis.y*.14};ellipse(head,center.x,center.y,.225,.255,angle);
  const face=(x,y)=>[center.x+x*axis.y+y*axis.x,center.y-x*axis.x+y*axis.y];
  for(const [i,e] of eyes.entries()){const [x,y]=face(i? .081:-.081,.028);detail(e,x,y,.025,expression==='surprised'?.040:.029,angle,.024);}
  let [x,y]=face(0,-.105);detail(mouth,x,y,expression==='surprised'?.041:.065,expression==='surprised'?.055:expression==='happy'?.024:.012,angle,.024);
  [x,y]=face(0,.194);detail(hair,x,y,.18,.064,angle,.024);
  root.updateMatrixWorld(true);return true;
 }
 function dispose(){if(disposed)return;disposed=true;root.removeFromParent();for(const [o,v] of original)o.visible=v;geo.dispose();for(const m of materials.values())m.dispose();}
 return {root,actor,update,dispose};
}
export function create2DViewerAdapter(base){let targetRig,pusherRig;return {apply(args){const f=base.apply(args);const {target,pusher,camera,i}=args;
 if(targetRig?.actor!==target){targetRig?.dispose();targetRig=bind2DActor(target,0);target.parent.add(targetRig.root);}
 if(pusherRig?.actor!==pusher.group){pusherRig?.dispose();pusherRig=bind2DActor(pusher.group,1);pusher.group.parent.add(pusherRig.root);}
 targetRig.update(camera,i>=120&&i<270?'surprised':i>=600?'happy':'neutral');pusherRig.update(camera,'neutral');return f;
 },dispose(){targetRig?.dispose();pusherRig?.dispose();}};}
