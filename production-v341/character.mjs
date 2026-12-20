// V3.41: illustrated cutout rig, a read-only presentation adapter. Not a physics retarget.
import * as T from '../.vite-v319/deps/three.js';
import fs from 'node:fs';
const manifest=JSON.parse(fs.readFileSync(new URL('./art/manifest.json',import.meta.url),'utf8'));
export const STYLES=['cartoon','advanced-stickman'];
const N=['Body','Head','UpperArmL','LowerArmL','Palm2L','UpperArmR','LowerArmR','Palm2R','UpperLegL','LowerLegL','FootL','UpperLegR','LowerLegR','FootR'];
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),mid=(a,b)=>a.clone().lerp(b,.5);
const length=(a,b)=>Math.hypot(b[0]-a[0],b[1]-a[1]);
export function bindIllustratedRig(actor,style='cartoon'){
 const spec=manifest[style];if(!spec)throw Error('Unsupported illustrated style');
 const j=Object.fromEntries(N.map(n=>[n,actor.getObjectByName(n)]));if(N.some(n=>!j[n]))throw Error('Missing native bones');
 const root=new T.Group();root.name='illustrated-cutout-v341';const parts={},old=[];
 const material=new T.MeshBasicMaterial({color:0xffffff,side:T.DoubleSide,transparent:true,depthWrite:false});
 for(const [name,p] of Object.entries(spec.parts)){
  const [x,y,w,h]=p.rect,[aw,ah]=spec.atlasSize;
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(new Float32Array(12),3));geo.setAttribute('uv',new T.Float32BufferAttribute([x/aw,1-y/ah,(x+w-1)/aw,1-y/ah,(x+w-1)/aw,1-(y+h-1)/ah,x/aw,1-(y+h-1)/ah],2));geo.setIndex([0,1,2,0,2,3]);
  const m=new T.Mesh(geo,material);m.name=name;m.userData.atlas=style+'.png';m.frustumCulled=false;root.add(m);parts[name]=m;
 }
 actor.traverse(o=>{if(o.isMesh){old.push([o,o.visible]);o.visible=false;}});let disposed=false;
 function update(camera){
  if(disposed)throw Error('Disposed rig');actor.updateWorldMatrix(true,true);camera.updateWorldMatrix(true,false);camera.matrixWorldInverse.copy(camera.matrixWorld).invert();
  const q=Object.fromEntries(N.map(n=>[n,j[n].getWorldPosition(V()).applyMatrix4(camera.matrixWorldInverse)])),base=-q.Body.z;
  if(base<=camera.near||N.some(n=>-q[n].z<=camera.near)){root.visible=false;return false;}
  root.visible=actor.visible;root.position.copy(camera.localToWorld(V(0,0,-base)));camera.getWorldQuaternion(root.quaternion);
  const pt=Object.fromEntries(N.map(n=>[n,V(q[n].x*base/-q[n].z,q[n].y*base/-q[n].z)]));
  const hip=mid(pt.UpperLegL,pt.UpperLegR),sh=mid(pt.UpperArmL,pt.UpperArmR),up=sh.clone().sub(hip).normalize();if(up.lengthSq()<.1)up.set(0,1,0);const right=V(up.y,-up.x),unit=2.05/(spec.body.bottom-spec.body.top);
  const anchor=spec.body.hip, loc=(a)=>hip.clone().addScaledVector(right,(a[0]-anchor[0])*unit).addScaledVector(up,(anchor[1]-a[1])*unit);
  const targets={};const depth=n=>Math.max(-.3,Math.min(.3,base+q[n].z));
  function direction(a,b){const d=pt[b].clone().sub(pt[a]);if(d.lengthSq()<1e-8)d.copy(up).negate();return d.normalize();}
  function extend(start,na,nb,p){const dir=direction(na,nb);if(style==='advanced-stickman'&&na.startsWith('UpperLeg'))dir.addScaledVector(right,na.endsWith('L')?.10:-.10).normalize();const nativeLen=q[na].distanceTo(q[nb]),projectedLen=pt[na].distanceTo(pt[nb]);const f=Math.max(.55,Math.min(1,projectedLen/Math.max(.001,nativeLen)));return start.clone().addScaledVector(dir,length(p.a,p.b)*unit*f);}
  for(let i=0;i<2;i++){
   // Artwork L/R is the viewer's left/right, native skeleton L/R is anatomical.
   const s=i?'R':'L',b=i?'L':'R',p=spec.parts;
   const shoulder=loc(spec.body.shoulders[i]),elbow=extend(shoulder,'UpperArm'+b,'LowerArm'+b,p['upper'+s]),wrist=extend(elbow,'LowerArm'+b,'Palm2'+b,p['lower'+s]);
   const palm=wrist.clone().addScaledVector(wrist.clone().sub(elbow).normalize(),length(p['hand'+s].a,p['hand'+s].b)*unit);
   const armZ=(depth('UpperArm'+b)+depth('LowerArm'+b)+depth('Palm2'+b))/3;const az=armZ>=-.02?.09:-.09;
   targets['upper'+s]=[shoulder,elbow,az];targets['lower'+s]=[elbow,wrist,az+.009];targets['hand'+s]=[wrist,palm,az+.018];
   const h=loc(spec.body.hips[i]),k=extend(h,'UpperLeg'+b,'LowerLeg'+b,p['thigh'+s]),a=extend(k,'LowerLeg'+b,'Foot'+b,p['shin'+s]);
   const f=a.clone().addScaledVector(up,-length(p['foot'+s].a,p['foot'+s].b)*unit),lz=-.06+depth('Foot'+b)*.12;
   targets['thigh'+s]=[h,k,lz];targets['shin'+s]=[k,a,lz+.005];targets['foot'+s]=[a,f,lz+.012];
  }
  for(const name of ['torso','head']){const p=spec.parts[name];targets[name]=[loc(p.a),loc(p.b),name==='head'?.07:.03];}
  // Keep the visual ankle level aligned with the native ankles for upright shots.
  // This intentionally changes visual limb length; it does NOT certify contact/grip.
  const visualFoot=Math.min(targets.footL[0].y,targets.footR[0].y),nativeFoot=Math.min(pt.FootL.y,pt.FootR.y),shift=V(0,nativeFoot-visualFoot,0);
  for(const [name,p] of Object.entries(spec.parts)){
   const [start,end,z]=targets[name],A=start.clone().add(shift),B=end.clone().add(shift);const dx=p.b[0]-p.a[0],dy=p.b[1]-p.a[1],sl=Math.hypot(dx,dy),ex=dx/sl,ey=dy/sl;
   const v=B.clone().sub(A),tl=v.length(),axis=v.clone().normalize(),perp=V(-axis.y,axis.x); // source clockwise perpendicular maps to world clockwise after y-flip
   const [x0,y0,x1,y1]=p.sourceRect,xy=[[x0,y0],[x1,y0],[x1,y1],[x0,y1]],pos=parts[name].geometry.attributes.position;
   const d=base-z,ratio=d/base;
   for(let k=0;k<4;k++){const x=xy[k][0]-p.a[0],y=xy[k][1]-p.a[1],along=x*ex+y*ey,across=-x*ey+y*ex;const pt=A.clone().addScaledVector(axis,along*tl/sl).addScaledVector(perp,-across*unit);pos.setXYZ(k,pt.x*ratio,pt.y*ratio,z);}
   pos.needsUpdate=true;parts[name].geometry.computeBoundingSphere();parts[name].visible=true;
  }
  root.updateMatrixWorld(true);return true;
 }
 return {root,actor,style,update,dispose(){if(disposed)return;disposed=true;root.removeFromParent();for(const [m,v] of old)m.visible=v;for(const m of Object.values(parts))m.geometry.dispose();material.dispose();}};
}
