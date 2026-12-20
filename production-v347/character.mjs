// V3.47: illustrated cutout rig with pose-specific hands, a read-only presentation adapter. Not a physics retarget.
import * as T from '../.vite-v319/deps/three.js';
import fs from 'node:fs';
const manifest=JSON.parse(fs.readFileSync(new URL('./art/manifest.json',import.meta.url),'utf8'));
export const STYLES=['cartoon','advanced-stickman'];
const N=['Body','Head','UpperArmL','LowerArmL','Palm2L','Middle1L','UpperArmR','LowerArmR','Palm2R','Middle1R','UpperLegL','LowerLegL','FootL','UpperLegR','LowerLegR','FootR'];
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),mid=(a,b)=>a.clone().lerp(b,.5);
const length=(a,b)=>Math.hypot(b[0]-a[0],b[1]-a[1]);
export function bindIllustratedRig(actor,style='cartoon'){
 const spec=manifest[style];if(!spec)throw Error('Unsupported illustrated style');
 const j=Object.fromEntries(N.map(n=>[n,actor.getObjectByName(n)]));if(N.some(n=>!j[n]))throw Error('Missing native bones');
 const root=new T.Group();root.name='illustrated-cutout-v347';const parts={},old=[];
 const material=new T.MeshBasicMaterial({color:0xffffff,side:T.DoubleSide,transparent:true,depthWrite:false});
 for(const [name,p] of Object.entries(spec.parts)){
  const [x,y,w,h]=p.rect,[aw,ah]=spec.atlasSize;
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(new Float32Array(12),3));geo.setAttribute('uv',new T.Float32BufferAttribute([x/aw,1-y/ah,(x+w-1)/aw,1-y/ah,(x+w-1)/aw,1-(y+h-1)/ah,x/aw,1-(y+h-1)/ah],2));geo.setIndex([0,1,2,0,2,3]);
  const m=new T.Mesh(geo,material);m.name=name;m.userData.atlas=style+'.png';m.frustumCulled=false;root.add(m);parts[name]=m;
 }
 actor.traverse(o=>{if(o.isMesh){old.push([o,o.visible]);o.visible=false;}});let disposed=false;
 function update(camera, options={}){
  if(disposed)throw Error('Disposed rig');actor.updateWorldMatrix(true,true);camera.updateWorldMatrix(true,false);camera.matrixWorldInverse.copy(camera.matrixWorld).invert();
  const q=Object.fromEntries(N.map(n=>[n,j[n].getWorldPosition(V()).applyMatrix4(camera.matrixWorldInverse)])),base=-q.Body.z;
  if(base<=camera.near||N.some(n=>-q[n].z<=camera.near)){root.visible=false;return false;}
  root.visible=actor.visible;root.position.copy(camera.localToWorld(V(0,0,-base)));camera.getWorldQuaternion(root.quaternion);
  const pt=Object.fromEntries(N.map(n=>[n,V(q[n].x*base/-q[n].z,q[n].y*base/-q[n].z)]));
  const hip=mid(pt.UpperLegL,pt.UpperLegR),sh=mid(pt.UpperArmL,pt.UpperArmR),up=sh.clone().sub(hip).normalize();if(up.lengthSq()<.1)up.set(0,1,0);const right=V(up.y,-up.x),unit=2.05/(spec.body.bottom-spec.body.top);
  const anchor=spec.body.hip, loc=(a)=>hip.clone().addScaledVector(right,(a[0]-anchor[0])*unit*.95).addScaledVector(up,(anchor[1]-a[1])*unit*.95);
  const targets={},activeHands={};const depth=n=>Math.max(-.3,Math.min(.3,base+q[n].z));
  function direction(a,b){const d=pt[b].clone().sub(pt[a]);if(d.lengthSq()<1e-8)d.copy(up).negate();return d.normalize();}
  function extend(start,na,nb,p){const dir=direction(na,nb);if(style==='advanced-stickman'&&na.startsWith('UpperLeg'))dir.addScaledVector(right,na.endsWith('L')?.10:-.10).normalize();const nativeLen=q[na].distanceTo(q[nb]),projectedLen=pt[na].distanceTo(pt[nb]);const f=Math.max(.55,Math.min(1,projectedLen/Math.max(.001,nativeLen)));return start.clone().addScaledVector(dir,length(p.a,p.b)*unit*f*(na.includes("Leg")?1.06:1));}
  for(let i=0;i<2;i++){
   // Artwork L/R is the viewer's left/right, native skeleton L/R is anatomical.
   const s=i?'R':'L',b=i?'L':'R',p=spec.parts;
   const shoulder=loc(spec.body.shoulders[i]);let elbow=extend(shoulder,'UpperArm'+b,'LowerArm'+b,p['upper'+s]),wrist=extend(elbow,'LowerArm'+b,'Palm2'+b,p['lower'+s]);
   // Authored front-facing greeting: relaxed -> raise -> wave -> settle.
   // Only presentation is retargeted; no native bone or contact IK is modified.
   const wt=Number.isFinite(options.waveTime)?options.waveTime:null;
   const smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);};
   const waveSide=options.waveSide==='L'?'L':'R',waveSign=b==='R'?-1:1;
   const amount=options.clip==='Wave'&&b===waveSide&&wt!==null?smooth((wt-.12)/.55)*(1-smooth((wt-2.02)/.6)):0;
   const swing=Math.sin((wt??0)*Math.PI*2*1.65);
   if(amount>0){
    const upper=elbow.clone().sub(shoulder),lower=wrist.clone().sub(elbow),ulen=upper.length(),llen=lower.length();
    const upperTarget=right.clone().multiplyScalar(waveSign*.86).addScaledVector(up,-.51).normalize();
    const lowerTarget=right.clone().multiplyScalar(waveSign*(.21-.19*swing)).addScaledVector(up,1).normalize();
    const ud=upper.normalize().lerp(upperTarget,amount).normalize(),ld=lower.normalize().lerp(lowerTarget,amount).normalize();
    elbow=shoulder.clone().addScaledVector(ud,ulen);wrist=elbow.clone().addScaledVector(ld,llen);
   }
   // Independent wrist direction from the native palm-to-finger axis. Keep the wrist anchor unchanged.
   const forearm=wrist.clone().sub(elbow).normalize();let axis=pt['Middle1'+b].clone().sub(pt['Palm2'+b]);
   if(axis.lengthSq()<1e-8)axis=forearm.clone();else axis.normalize();
   if(amount>0){const aim=right.clone().multiplyScalar(waveSign*(.11-.33*swing)).addScaledVector(up,1).normalize();axis.lerp(aim,amount).normalize();}
   if(axis.lengthSq()<1e-8)axis=forearm.clone();
   const raised=pt['Palm2'+b].y-pt['UpperArm'+b].y;
   const wave=options.clip==='Wave'&&b===waveSide&&amount>.12;
   // Open only during the raising/waving phase; both hands use the matching relaxed art at rest.
   const pose=wave?'open':options.clip==='ThumbsUp'&&b==='R'?'thumbs-up':(options.handPoses?.[b]||'relaxed');
   const key='hand'+s+(pose==='relaxed'?'':'_'+pose);if(!p[key])throw Error('Unsupported hand pose '+pose);activeHands[s]=key;
   const palm=wrist.clone().addScaledVector(axis,spec.handAxisLength*unit);
   root.userData.hands??={};root.userData.hands[b]={pose,raised,wrist:wrist.toArray(),axis:axis.toArray(),gestureAmount:amount};
   const armZ=(depth('UpperArm'+b)+depth('LowerArm'+b)+depth('Palm2'+b))/3;const az=armZ>=-.02?.09:-.09;
   targets['upper'+s]=[shoulder,elbow,az];targets['lower'+s]=[elbow,wrist,az+.009];targets['hand'+s]=[wrist,palm,az+.018];for(const n of Object.keys(p).filter(n=>n.startsWith('hand'+s+'_')))targets[n]=targets['hand'+s];
   const h=loc(spec.body.hips[i]),k=extend(h,'UpperLeg'+b,'LowerLeg'+b,p['thigh'+s]),a=extend(k,'LowerLeg'+b,'Foot'+b,p['shin'+s]);
   const f=a.clone().addScaledVector(up,-length(p['foot'+s].a,p['foot'+s].b)*unit),lz=-.06+depth('Foot'+b)*.12;
   targets['thigh'+s]=[h,k,lz];targets['shin'+s]=[k,a,lz+.005];targets['foot'+s]=[a,f,lz+.012];
  }
  for(const name of ['torso','head']){const p=spec.parts[name];targets[name]=[loc(p.a),loc(p.b),name==='head'?.07:.03];}
  const activeHead=options.expression&&spec.parts['head_'+options.expression]?'head_'+options.expression:'head';
  for(const name of Object.keys(spec.parts).filter(n=>n.startsWith('head_')))targets[name]=targets.head;
  // Keep the visual ankle level aligned with the native ankles for upright shots.
  // This intentionally changes visual limb length; it does NOT certify contact/grip.
  const visualFoot=Math.min(targets.footL[0].y,targets.footR[0].y),nativeFoot=Math.min(pt.FootL.y,pt.FootR.y),shift=V(0,nativeFoot-visualFoot,0);
  for(const [name,p] of Object.entries(spec.parts)){
   const [start,end,z]=targets[name],A=start.clone().add(shift),B=end.clone().add(shift);const dx=p.b[0]-p.a[0],dy=p.b[1]-p.a[1],sl=Math.hypot(dx,dy),ex=dx/sl,ey=dy/sl;
   const v=B.clone().sub(A),tl=v.length(),axis=v.clone().normalize(),perp=V(-axis.y,axis.x); // source clockwise perpendicular maps to world clockwise after y-flip
   const [x0,y0,x1,y1]=p.sourceRect,xy=[[x0,y0],[x1,y0],[x1,y1],[x0,y1]],pos=parts[name].geometry.attributes.position;
   const d=base-z,ratio=d/base;
   for(let k=0;k<4;k++){const x=xy[k][0]-p.a[0],y=xy[k][1]-p.a[1],along=x*ex+y*ey,across=-x*ey+y*ex;const pt=A.clone().addScaledVector(axis,along*tl/sl).addScaledVector(perp,-across*((p.pose||p.expression)?tl/sl:unit*.95));pos.setXYZ(k,pt.x*ratio,pt.y*ratio,z);}
   pos.needsUpdate=true;parts[name].geometry.computeBoundingSphere();parts[name].visible=(!name.startsWith('hand')||activeHands[name[4]]===name)&&(!name.startsWith('head')||name===activeHead);
  }
  root.updateMatrixWorld(true);
  // For standing editorial shots, prevent the rendered shoe quads from cutting into y=groundY.
  // This is a presentation clearance correction, not a Rapier contact or a change to native bones.
  root.userData.floorLift=0;
  if(Number.isFinite(options.groundY)){
   const feet=['footL','footR'];let low=Infinity;
   for(const name of feet){const a=parts[name].geometry.attributes.position;for(let i=0;i<a.count;i++)low=Math.min(low,V().fromBufferAttribute(a,i).applyMatrix4(parts[name].matrixWorld).y);}
   const upY=V(0,1,0).applyQuaternion(root.quaternion).y;
   if(low<options.groundY+.004&&upY>.5){
    const lift=(options.groundY+.004-low)/(upY*Math.max(.8,1-.3/base));
    for(const m of Object.values(parts)){const a=m.geometry.attributes.position;for(let i=0;i<a.count;i++)a.setY(i,a.getY(i)+lift*(base-a.getZ(i))/base);a.needsUpdate=true;m.geometry.computeBoundingSphere();}
    root.userData.floorLift=lift;
   }
  }
  return true;
 }
 return {root,actor,style,update,dispose(){if(disposed)return;disposed=true;root.removeFromParent();for(const [m,v] of old)m.visible=v;for(const m of Object.values(parts))m.geometry.dispose();material.dispose();}};
}
