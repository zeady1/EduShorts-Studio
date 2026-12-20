import {wristTargetForGrip3D} from '../production-v3701/posecraft-grip.mjs';
// Isolated artwork retarget: never edits legacy skeletons or camera.
import {solveInPlane} from '../production-reuse-candidate/reuse.mjs';
import * as T from '../.vite-v319/deps/three.js';
import {artworkPoint,visualGripMarker} from '../production-v349/contact-tools.mjs';
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),len=p=>Math.hypot(p.b[0]-p.a[0],p.b[1]-p.a[1]);
const unit=s=>2.45/(s.body.bottom-s.body.top),clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const mesh=(r,n)=>r.root.getObjectByName(n),point=(r,s,n,k)=>artworkPoint(mesh(r,n),s.parts[n],...s.parts[n][k]);
export function twoBone(shoulder,wrist,l1,l2,pole){
 const reused=solveInPlane(shoulder,wrist,l1,l2,pole); if(reused)return reused;
 // Preserve legacy reach at near-singular endpoints; never silently clamp.
 return legacyTwoBone(shoulder,wrist,l1,l2,pole);
}
function legacyTwoBone(shoulder,wrist,l1,l2,pole){
 const d=wrist.clone().sub(shoulder),dist=d.length(),lo=Math.abs(l1-l2)+1e-5,hi=l1+l2-1e-5;
 if(!Number.isFinite(dist)||dist<lo||dist>hi)return null;
 const axis=d.divideScalar(dist),perp=pole.clone().addScaledVector(axis,-pole.dot(axis));if(perp.lengthSq()<1e-10)return null;perp.normalize();
 const a=(l1*l1-l2*l2+dist*dist)/(2*dist),h=Math.sqrt(Math.max(0,l1*l1-a*a));return shoulder.clone().addScaledVector(axis,a).addScaledVector(perp,h);
}
function setSegment(r,s,n,a,b,cam,width=unit(s)){
 const m=mesh(r,n),p=s.parts[n],sl=len(p),dx=(p.b[0]-p.a[0])/sl,dy=(p.b[1]-p.a[1])/sl,axis=b.clone().sub(a),d=axis.length();axis.normalize();
 const normal=cam.getWorldDirection(V()).negate(),cross=V().crossVectors(normal,axis);if(cross.lengthSq()<1e-10)cross.crossVectors(V(0,1,0),axis);cross.normalize();
 const [x0,y0,x1,y1]=p.sourceRect,xy=[[x0,y0],[x1,y0],[x1,y1],[x0,y1]],inv=m.matrixWorld.clone().invert(),attr=m.geometry.attributes.position;
 for(let k=0;k<4;k++){const x=xy[k][0]-p.a[0],y=xy[k][1]-p.a[1],along=x*dx+y*dy,across=-x*dy+y*dx;const v=a.clone().addScaledVector(axis,along*d/sl).addScaledVector(cross,-across*width).applyMatrix4(inv);attr.setXYZ(k,v.x,v.y,v.z);}attr.needsUpdate=true;m.geometry.computeBoundingSphere();
}
export function layout(rigs,s){
 const sh=rigs.map(r=>point(r,s,'upperL','a')),d=sh[1].clone().sub(sh[0]);d.y=0;const gap=d.length(),axis=d.normalize(),reach=(len(s.parts.upperL)+len(s.parts.lowerL)+.48*s.handAxisLength)*unit(s);
 // Fixed for entire shot. Keep hips separated; do not move during approach.
 const desired=Math.min(gap,reach*1.53),move=clamp((gap-desired)/2,0,.46);return {offsets:[axis.clone().multiplyScalar(move),axis.clone().multiplyScalar(-move)],originalGap:gap,move,reach};
}
export function translate(rig,v){rig.root.position.add(v);rig.root.updateMatrixWorld(true);}
export function handshake(rigs,s,cam,sample){
 const shoulders=rigs.map(r=>point(r,s,'upperL','a')),d=shoulders[1].clone().sub(shoulders[0]);d.y=0;const axis=d.normalize(),center=shoulders[0].clone().lerp(shoulders[1],.5);center.y-=.15;center.y+=sample.shake||0;
 const l1=len(s.parts.upperL)*unit(s),l2=len(s.parts.lowerL)*unit(s),lh=s.handAxisLength*unit(s),amount=clamp(sample.reach?.[0]||0,0,1),results=[];
 for(let i=0;i<2;i++){
  const r=rigs[i],a=shoulders[i],dir=axis.clone().multiplyScalar(i===0?1:-1),hand=r.root.children.find(m=>m.visible&&m.name.startsWith('handL'));
  const restE=point(r,s,'upperL','b'),restW=point(r,s,'lowerL','b'),restH=point(r,s,hand.name,'b'),restAxis=restH.clone().sub(point(r,s,hand.name,'a')).normalize();
  // Keep a small separation in non-contact phases; no false handshake certification.
  // Separate the two illustration planes by 4 mm in camera depth at contact.
  // This is a visual layer order, not physical skin contact. Keep two-bone lengths fixed.
  const toward=cam.getWorldDirection(V()).negate();
  const target=center.clone().addScaledVector(dir,-.07*(1-sample.close)).addScaledVector(toward,sample.close*(i===0?.002:-.002)),rotation=new T.Quaternion().setFromUnitVectors(V(1,0,0),dir),grip=wristTargetForGrip3D({position:[.48*lh,0,0],rotation:[0,0,0,1]},{position:target.toArray(),rotation:rotation.toArray()}),w=V(...grip.position),e=twoBone(a,w,l1,l2,V(0,-1,0));
  if(!e||(!sample.contact&&amount===0)){results.push({reachable:!!e,applied:false});continue;}
  const blend=sample.contact?1:amount;
  const u=restE.clone().sub(a).normalize().lerp(e.clone().sub(a).normalize(),blend).normalize(),v=restW.clone().sub(restE).normalize().lerp(w.clone().sub(e).normalize(),blend).normalize(),h=restAxis.lerp(dir,blend).normalize(),E=a.clone().addScaledVector(u,l1),W=E.clone().addScaledVector(v,l2),H=W.clone().addScaledVector(h,lh);
  setSegment(r,s,'upperL',a,E,cam);setSegment(r,s,'lowerL',E,W,cam);setSegment(r,s,hand.name,W,H,cam);
  const actual=[point(r,s,'upperL','a').distanceTo(point(r,s,'upperL','b')),point(r,s,'lowerL','a').distanceTo(point(r,s,'lowerL','b'))];
  const seam=Math.max(point(r,s,'upperL','b').distanceTo(point(r,s,'lowerL','a')),point(r,s,'lowerL','b').distanceTo(point(r,s,hand.name,'a')));
  results.push({reachable:true,applied:true,lengthRatio:Math.max(actual[0]/l1,actual[1]/l2),seam,marker:sample.contact?visualGripMarker(r,s,'R').toArray():null});
 }
 return {results,gap:results.every(x=>x.marker)?V(...results[0].marker).distanceTo(V(...results[1].marker)):null,shoulderGap:shoulders[0].distanceTo(shoulders[1]),target:center.toArray()};
}

export function bindPalm(r,s,cam,goal){
 const S=point(r,s,'upperL','a'), G=V(...goal),axis=G.clone().sub(S).normalize()
 const l1=len(s.parts.upperL)*unit(s),l2=len(s.parts.lowerL)*unit(s),lh=s.handAxisLength*unit(s)
 const rotation=new T.Quaternion().setFromUnitVectors(V(1,0,0),axis)
 const grip=wristTargetForGrip3D({position:[.48*lh,0,0],rotation:[0,0,0,1]},{position:G.toArray(),rotation:rotation.toArray()})
 const W=V(...grip.position),E=twoBone(S,W,l1,l2,V(0,-1,0))
 if(!E)throw Error('Unreachable forearm '+S.distanceTo(G))
 const hand='handL_handshake'
 setSegment(r,s,'upperL',S,E,cam);setSegment(r,s,'lowerL',E,W,cam)
 setSegment(r,s,hand,W,W.clone().addScaledVector(axis,lh),cam)
 const marker=visualGripMarker(r,s,'R'),ratio=marker.distanceTo(point(r,s,hand,'a'))/(.48*lh)
 const gap=marker.distanceTo(G),seam=Math.max(point(r,s,'lowerL','b').distanceTo(point(r,s,hand,'a')),point(r,s,'upperL','b').distanceTo(point(r,s,'lowerL','a')))
 const lengthError=Math.max(...['upperL','lowerL'].map((k,i)=>Math.abs(point(r,s,k,'a').distanceTo(point(r,s,k,'b'))-[l1,l2][i])))
 const valid=ratio>=.55&&ratio<=1.5&&-G.clone().applyMatrix4(cam.matrixWorldInverse).z>cam.near&&gap<=.003&&seam<1e-6&&lengthError<1e-6
 r.root.userData.hands.R.gripBinding={valid,ratio,gap,seam,lengthError}
 return r.root.userData.hands.R.gripBinding
}