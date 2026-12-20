import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {mapNativeHand} from './adapter-math.mjs';
import {solveElbow} from './interaction.mjs';
import {flexion} from './floor-pickup.mjs';
import {clone} from 'three/addons/utils/SkeletonUtils.js';
import {boundedReach} from './push-reach.mjs';
import {supportCorrection,pressFollow,retreatGoal} from './reaction-support-v3144.mjs';
import {delayedRecovery,approachArc,chestFollow,compareAudit,PATHS} from './reaction-path-v3145.mjs';
import {recoveryDrop,RECOVERY_DEPTHS} from './reaction-recovery-v3146.mjs';
import {DURATION,reactionState,reactionAudit,smooth} from './reaction-motion-v3142.mjs';
import {simulateReaction,samplePhysics} from './reaction-physics.mjs';
import {STYLES,styleState,requiredDistance} from './reaction-style-v3147.mjs';
import {motionAudit,unwrapTrack,trackAt,motionCost} from './reaction-continuity-v3148.mjs';
import {smoothTrack,sampleTrack,unwrapAngles} from './reaction-smoothing-v3149.mjs';
import {fitSupportTrack,supportDistance} from './reaction-support-track-v31410.mjs';
import {PROFILES,naturalState,envelopeDistance,envelopePoint} from './reaction-natural-v31412.mjs';
window.addEventListener('error',e=>window.sceneFailure=e.message);window.addEventListener('unhandledrejection',e=>window.sceneFailure=String(e.reason));
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z), Q=()=>new T.Quaternion();const pos=o=>o.getWorldPosition(V()),rot=o=>o.getWorldQuaternion(Q());
const q=new URLSearchParams(location.search),mode=q.get('mode')||'medium',W=+(q.get('w')||540),H=+(q.get('h')||Math.round(W*9/16));
const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});renderer.setSize(W,H);renderer.setPixelRatio(1);renderer.toneMapping=T.ACESFilmicToneMapping;renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;document.body.appendChild(renderer.domElement);
const sizeLabel=document.createElement('div');sizeLabel.textContent=`PARTNER PUSH | ${mode.toUpperCase()}`;Object.assign(sizeLabel.style,{position:"fixed",top:"4%",left:"0",right:"0",textAlign:"center",color:"#e8f4ff",font:`600 ${Math.round(W*.027)}px sans-serif`,pointerEvents:"none"});document.body.appendChild(sizeLabel);
const scene=new T.Scene();scene.background=new T.Color(0x1b2638);const pmrem=new T.PMREMGenerator(renderer),room=new RoomEnvironment();scene.environment=pmrem.fromScene(room,.06).texture;room.dispose();pmrem.dispose();
scene.add(new T.HemisphereLight(0xe9f5ff,0x6e6259,2));for(const [x,y,z,intensity] of [[3,5,4,3],[-4,1,-3,2]]){const l=new T.DirectionalLight(0xffffff,intensity);l.position.set(x,y,z);if(x===3){l.castShadow=true;l.shadow.mapSize.set(1024,1024);Object.assign(l.shadow.camera,{left:-4,right:4,top:4,bottom:-4,near:.1,far:15});l.shadow.normalBias=.02;}scene.add(l);}
const gltf=await new GLTFLoader().loadAsync('/assets/RobotExpressive.glb');const template=gltf.scene;template.updateMatrixWorld(true);const bounds=new T.Box3().setFromObject(template),height=bounds.max.y-bounds.min.y;if(!(height>0))throw Error('Invalid model bounds');
function makeActor(index){const group=new T.Group(),model=clone(template);scene.add(group);group.add(model);model.scale.setScalar(2.45/height);model.position.set(-bounds.getCenter(V()).x*model.scale.x,-bounds.min.y*model.scale.y,-bounds.getCenter(V()).z*model.scale.z);model.updateMatrixWorld(true);
const bones=[],skins=[],rest=[];model.traverse(o=>{if(o.isBone){bones.push(o);rest.push([o,o.quaternion.clone()]);}if(o.isSkinnedMesh)skins.push(o);});const hand=mapNativeHand(bones,'R');
// Put the right arm away from the torso for inspection. World direction is derived from both shoulders.
const opposite=bones.find(b=>b.name==='UpperArmL');if(!opposite)throw Error('Missing opposite shoulder');
const outward=pos(hand.upper).sub(pos(opposite));outward.y=0;outward.normalize();if(outward.lengthSq()<.5)throw Error('Degenerate shoulder axis');
function aimBone(b,child,target){model.updateMatrixWorld(true);const current=pos(child).sub(pos(b)).normalize();const delta=Q().setFromUnitVectors(current,target.clone().normalize());const desired=delta.multiply(rot(b));b.quaternion.copy(rot(b.parent).invert().multiply(desired));model.updateMatrixWorld(true);}
const other=mapNativeHand(bones,'L');
function parkArms(){for(const [h,side] of [[hand,outward],[other,outward.clone().negate()]]){
 aimBone(h.upper,h.forearm,side.clone().multiplyScalar(.75).add(V(0,-1,.12)));
 aimBone(h.forearm,h.palms[1],side.clone().multiplyScalar(.45).add(V(0,-.35,.75)));
}}
parkArms();
const bodyParts=[];model.traverse(m=>{if(m.isMesh&&m.geometry?.attributes.position){const tint=old=>{const c=old.clone();if(c.color)c.color.lerp(new T.Color(index?0xffa54b:0x55bde9),.48);return c;};m.material=Array.isArray(m.material)?m.material.map(tint):tint(m.material);m.castShadow=true;m.receiveShadow=true;const g=m.geometry,n=g.attributes.position.count;bodyParts.push({m,points:Array.from({length:n},()=>V()),idx:g.index?.array||Array.from({length:n},(_,i)=>i),bounds:new T.Box3()});}});
function captureBody(){model.updateMatrixWorld(true);for(const m of skins)m.skeleton.update();for(const p of bodyParts){p.bounds.makeEmpty();for(let i=0;i<p.points.length;i++){p.m.getVertexPosition(i,p.points[i]);p.points[i].applyMatrix4(p.m.matrixWorld);p.bounds.expandByPoint(p.points[i]);}}}
captureBody();model.position.y-=Math.min(...bodyParts.map(p=>p.bounds.min.y));model.updateMatrixWorld(true);

const desc=(b,a)=>{for(let n=b;n;n=n.parent)if(n===a)return true;return false;};
const ray=new T.Ray(),hit=V(),dir=V(),t2=new T.Triangle();
function crosses(a,b){t2.set(...b);for(let j=0;j<3;j++){dir.subVectors(a[(j+1)%3],a[j]);const len=dir.length();if(len<1e-8)continue;ray.set(a[j],dir.multiplyScalar(1/len));if(ray.intersectTriangle(t2.a,t2.b,t2.c,false,hit)){const d=hit.distanceTo(a[j]);if(d>1e-5&&d<len-1e-5)return true;}}return false;}
function setWorldQ(b,q){b.quaternion.copy(rot(b.parent).invert().multiply(q));model.updateMatrixWorld(true);}
// Separate experiment. Preserve every existing locomotion and transfer source.
const nodes=[];model.traverse(n=>nodes.push(n));const legs=['L','R'].map(side=>{const upper=nodes.find(n=>n.name==='UpperLeg'+side),lower=nodes.find(n=>n.name==='LowerLeg'+side),foot=nodes.find(n=>n.name==='Foot'+side);if(!upper||!lower||!foot||!desc(lower,upper))throw Error('Incomplete native leg mapping '+side);const a=pos(upper),b=pos(lower),c=pos(foot);return {side,upper,lower,foot,a,b,c,upperQ:rot(upper),lowerQ:rot(lower),footQ:rot(foot),l1:a.distanceTo(b),l2:b.distanceTo(c),u:b.clone().sub(a).normalize(),v:c.clone().sub(b).normalize(),ankleLocal:lower.worldToLocal(c.clone()),independent:!desc(foot,lower)};});
const home=model.position.clone(),homeQ=model.quaternion.clone(),hip=legs[0].a.clone().add(legs[1].a).multiplyScalar(.5),front=V(0,0,1),leftOut=outward.clone().negate();
const baselineNodes=nodes.filter(b=>b.isBone||legs.some(l=>l.foot===b||l.lower===b||l.upper===b)).map(b=>({b,p:b.position.clone(),q:b.quaternion.clone()}));
const legLength=Math.min(...legs.map(l=>l.l1+l.l2));
function reset(){group.position.set(0,0,0);group.rotation.set(0,0,0);group.updateMatrixWorld(true);model.position.copy(home);model.quaternion.copy(homeQ);for(const {b,p,q} of baselineNodes){b.position.copy(p);b.quaternion.copy(q);}model.updateMatrixWorld(true);}
function weight(p,i,predicate){const g=p.m.geometry,si=g.attributes.skinIndex,sw=g.attributes.skinWeight;if(!p.m.isSkinnedMesh||!si||!sw)return predicate(p.m)?1:0;let w=0;for(let j=0;j<4;j++)if(predicate(p.m.skeleton.bones[si.array[i*si.itemSize+j]]))w+=sw.array[i*sw.itemSize+j];return w;}
function region(predicate){const out=[];for(const p of bodyParts){const labels=p.points.map((_,i)=>weight(p,i,predicate)>=.45);for(let i=0;i+2<p.idx.length;i+=3){const ids=[p.idx[i],p.idx[i+1],p.idx[i+2]];if(ids.filter(j=>labels[j]).length>=2)out.push({p,ids});}}return out;}
const legPred=(n,l)=>desc(n,l.upper)||desc(n,l.foot),armPred=(n,h)=>desc(n,h.upper);
const regions={palm:region(n=>hand.palms.some(p=>desc(n,p))||hand.fingers.some(f=>desc(n,f.root))),torso:region(n=>!armPred(n,hand)&&!armPred(n,other)&&!legs.some(l=>legPred(n,l))),rightDistal:region(n=>desc(n,hand.forearm)),leftDistal:region(n=>desc(n,other.forearm)),right:region(n=>armPred(n,hand)),left:region(n=>armPred(n,other)),legL:region(n=>legPred(n,legs[0])),legR:region(n=>legPred(n,legs[1]))};if(Object.values(regions).some(a=>!a.length))throw Error('Missing native skin regions');
function regionGeometry(r){const box=new T.Box3().makeEmpty(),tris=r.map(({p,ids})=>{const pts=ids.map(i=>p.points[i]),b=new T.Box3().setFromPoints(pts);box.union(b);return {pts,b};});return {box,tris};}
function intersects(a,b){if(!a.box.intersectsBox(b.box))return false;for(const x of a.tris){if(!x.b.intersectsBox(b.box))continue;for(const y of b.tris)if(x.b.intersectsBox(y.b)&&(crosses(x.pts,y.pts)||crosses(y.pts,x.pts)))return true;}return false;}
captureBody();const feet=legs.map(l=>{const vs=[];for(const p of bodyParts)for(let i=0;i<p.points.length;i++)if(weight(p,i,n=>desc(n,l.foot))>=.45)vs.push({p,i,ref:p.points[i].clone()});if(vs.length<3)throw Error('Missing native foot vertices');return vs;});
const footBox=new T.Box3().setFromPoints(feet.flat().map(x=>x.ref));const floorBox={name:'floor',min:[-20,-.2,-20],max:[20,0,20]};
function balanceProxy(){const h=pos(legs[0].upper).add(pos(legs[1].upper)).multiplyScalar(.5),s=pos(hand.upper).add(pos(other.upper)).multiplyScalar(.5),p=h.multiplyScalar(.65).addScaledVector(s,.35);return Math.hypot(Math.max(0,footBox.min.x-p.x,p.x-footBox.max.x),Math.max(0,footBox.min.z-p.z,p.z-footBox.max.z));}

const park=hand.palms.map(pos).reduce((a,b)=>a.add(b),V()).multiplyScalar(1/3),shoulder=pos(hand.upper),elbow=pos(hand.forearm),armL1=shoulder.distanceTo(elbow),armL2=elbow.distanceTo(park),armU=elbow.clone().sub(shoulder).normalize(),armV=park.clone().sub(elbow).normalize(),upperQ=rot(hand.upper),lowerQ=rot(hand.forearm);
const fingerDir=pos(hand.fingers[1].tip).sub(pos(hand.fingers[1].root)).normalize(),across=pos(hand.fingers[2].root).sub(pos(hand.fingers[0].root)).normalize(),palmNormal=V().crossVectors(fingerDir,across).normalize().applyQuaternion(lowerQ.clone().invert());
const anchorLocal=hand.forearm.worldToLocal(park.clone());
const parkAxis=park.clone().sub(shoulder).normalize(),parkPole=elbow.clone().sub(shoulder);parkPole.addScaledVector(parkAxis,-parkPole.dot(parkAxis));if(parkPole.lengthSq()<1e-8)parkPole.copy(outward);parkPole.normalize();

function poseBody(shift,drop,pitch,offsets=[0,0],lifts=[0,0],sideShift=0,stableKnee=0){reset();const delta=Q().setFromAxisAngle(V(1,0,0),pitch);model.quaternion.copy(delta.clone().multiply(homeQ));model.position.copy(hip).sub(hip.clone().sub(home).applyQuaternion(delta)).add(V(sideShift,-drop,shift));model.updateMatrixWorld(true);let ankleError=0,unreachable=false;const targets=legs.map((l,i)=>l.c.clone().add(V(0,lifts[i],offsets[i])));for(let i=0;i<2;i++){const l=legs[i],a=pos(l.upper),target=targets[i],restAxis=l.c.clone().sub(l.a).normalize(),pole=l.b.clone().sub(l.a);pole.addScaledVector(restAxis,-pole.dot(restAxis));const wanted=front.clone().addScaledVector(l.side==='R'?outward:leftOut,.22).normalize();if(pole.length()<.001)pole.copy(wanted);else pole.normalize().lerp(wanted,Math.min(1,(Math.abs(shift)+Math.abs(drop)+Math.abs(pitch)+Math.abs(offsets[i])+lifts[i])*8));pole.normalize();if(stableKnee){const axis=target.clone().sub(a).normalize(),restPole=l.b.clone().sub(l.a);restPole.addScaledVector(restAxis,-restPole.dot(restAxis));if(restPole.length()<.001)restPole.copy(wanted).addScaledVector(restAxis,-wanted.dot(restAxis));restPole.normalize().applyQuaternion(Q().setFromUnitVectors(restAxis,axis));const preferred=wanted.clone().addScaledVector(axis,-wanted.dot(axis));if(preferred.length()>.001){preferred.normalize();const w=stableKnee===2?.30*Math.max(0,restPole.dot(preferred)):0;restPole.lerp(preferred,w).normalize();}pole.copy(restPole);}let e=(a.distanceTo(l.a)<1e-8&&target.distanceTo(l.c)<1e-8)?l.b.toArray():solveElbow(a.toArray(),target.toArray(),l.l1,l.l2,pole.toArray());if(!e){unreachable=true;const safe=boundedReach(a.toArray(),target.toArray(),l.l1,l.l2,pole.toArray(),.001);e=safe.elbow;}const k=V(...e),u=k.clone().sub(a),v=target.clone().sub(k);setWorldQ(l.upper,Q().setFromUnitVectors(l.u,u.normalize()).multiply(l.upperQ.clone()));setWorldQ(l.lower,Q().setFromUnitVectors(l.v,v.normalize()).multiply(l.lowerQ.clone()));const expected=l.lower.localToWorld(l.ankleLocal.clone());ankleError=Math.max(ankleError,expected.distanceTo(target));if(l.independent){l.foot.position.copy(l.foot.parent.worldToLocal(expected));model.updateMatrixWorld(true);}setWorldQ(l.foot,l.footQ.clone());ankleError=Math.max(ankleError,pos(l.foot).distanceTo(target));}
return {ankleError,unreachable,targets};}
let rawRoll=null;function aimPress(target,amount,rollSign,elbowOut,withdrawing=false,path={}){rawRoll=null;if(amount<=1e-8)return 0;
 const actualPark=hand.forearm.localToWorld(anchorLocal.clone());
 const arc=approachArc(amount,withdrawing&&!path.continuity?.10:(path.arcHeight??.10),withdrawing&&!path.continuity?.20:(path.arcSide??.20));
 let goal=actualPark.clone().lerp(target,amount).addScaledVector(outward,arc.side).add(V(0,arc.height,0));
 const a=pos(hand.upper),pole=parkPole.clone().lerp(outward.clone().multiplyScalar(elbowOut).add(V(0,-1,.05)).normalize(),smooth(amount));
 if(withdrawing)goal=V(...retreatGoal(a.toArray(),goal.toArray(),armL1,armL2));
 const safe=boundedReach(a.toArray(),goal.toArray(),armL1,armL2,pole.toArray(),.002),k=V(...safe.elbow),end=V(...safe.end);
 setWorldQ(hand.upper,Q().setFromUnitVectors(armU,k.clone().sub(a).normalize()).multiply(upperQ.clone()));
 const v=end.clone().sub(pos(hand.forearm)).normalize(),base=Q().setFromUnitVectors(armV,v).multiply(lowerQ.clone());
 const n=palmNormal.clone().applyQuaternion(base),want=V(0,0,rollSign);n.addScaledVector(v,-n.dot(v));want.addScaledVector(v,-want.dot(v));let roll=0;
 if(n.lengthSq()>1e-8&&want.lengthSq()>1e-8){n.normalize();want.normalize();roll=Math.atan2(v.dot(V().crossVectors(n,want)),n.dot(want));}
 rawRoll=roll;if(Number.isFinite(path.rollRef)){roll+=2*Math.PI*Math.round((path.rollRef-roll)/(2*Math.PI));if(path.directRoll)roll=path.rollRef;}setWorldQ(hand.forearm,Q().setFromAxisAngle(v,roll*smooth(amount)).multiply(base));
 return hand.forearm.localToWorld(anchorLocal.clone()).distanceTo(goal);
}
function recover(u){if(u<=1e-8)return;for(const [h,side] of [[hand,outward],[other,leftOut]]){
 aimBone(h.upper,h.forearm,side.clone().multiplyScalar(.75+u*.45).add(V(0,-1+u*.4,.12-u*.3)));
 aimBone(h.forearm,h.palms[1],side.clone().multiplyScalar(.45+u*.35).add(V(0,-.35+u*.65,.75)));
}}
function styleArms(m,isPusher){
 const list=[[hand,outward],[other,leftOut]];
 for(let i=0;i<list.length;i++){
  const [h,side]=list[i],w=isPusher?(i===0?m.rightPark:m.leftPark):m.receiverPark;
  if(w<=1e-8)continue;
  const u0=h.upper.quaternion.clone(),l0=h.forearm.quaternion.clone();
  const reaction=isPusher?0:m.swing*(i===0?1:.72),counter=isPusher&&i===1?m.counter:0;
  // Aim the relaxed forearm down, not forward across the other actor. During recoil,
  // the two arms counterbalance asymmetrically rather than moving as one rigid pair.
  aimBone(h.upper,h.forearm,side.clone().multiplyScalar(m.side+.38*reaction).add(V(0,-1+.36*reaction,.04-.23*counter+(i===0?.08:-.06)*reaction+.025*m.drift)));
  aimBone(h.forearm,h.palms[1],side.clone().multiplyScalar(.19+.24*reaction).add(V(0,-.91+.59*reaction,.18+.52*reaction-.20*counter+.03*m.drift)));
  h.upper.quaternion.slerp(u0,1-w);h.forearm.quaternion.slerp(l0,1-w);model.updateMatrixWorld(true);
  const n=m.natural;if(n){
   const free=isPusher?(i===0?1-smooth((m.reach-.03)/.60):1):1;
   const weight=free*Math.min(.88,n.relax+(isPusher?.25*n.drive:.40*n.recoil));
   if(weight>1e-8){const u1=h.upper.quaternion.clone(),l1=h.forearm.quaternion.clone();
    const r=isPusher?0:n.recoil*(i===0?1:.66),l=isPusher?0:n.late*(i===0?.50:1),c=isPusher&&i===1?n.drive:0;
    aimBone(h.upper,h.forearm,side.clone().multiplyScalar(.60+.75*r).add(V(0,-1+.55*r,.03-.36*c-.18*l)));
    aimBone(h.forearm,h.palms[1],side.clone().multiplyScalar(.27+.65*r).add(V(0,-.48+.70*r,.56+.48*l-.30*c)));
    h.upper.quaternion.slerp(u1,1-weight);h.forearm.quaternion.slerp(l1,1-weight);model.updateMatrixWorld(true);
   }
  }
 }
}
function landmarks(prefix){return [hand.upper,hand.forearm,hand.palms[1],other.upper,other.forearm,other.palms[1],...legs.flatMap(l=>[l.upper,l.lower,l.foot]),...bones.filter(b=>b.name==='Head'||b.name==='Neck')].map(b=>({id:prefix+':'+b.name,position:pos(b).toArray(),rotation:rot(b).toArray()}));}
function footError(offsets,lifts){let d=0;for(let i=0;i<2;i++)for(const {p,i:j,ref} of feet[i])d=Math.max(d,p.points[j].distanceTo(ref.clone().add(V(0,lifts[i],offsets[i]))));return d;}
function balance(offsets,lifts){const h=pos(legs[0].upper).add(pos(legs[1].upper)).multiplyScalar(.5),s=pos(hand.upper).add(pos(other.upper)).multiplyScalar(.5),p=h.multiplyScalar(.65).addScaledVector(s,.35);const box=new T.Box3().makeEmpty();for(let i=0;i<2;i++)if(lifts[i]<.01)for(const f of feet[i])box.expandByPoint(f.ref.clone().add(V(0,0,offsets[i])));return Math.hypot(Math.max(0,box.min.x-p.x,p.x-box.max.x),Math.max(0,box.min.z-p.z,p.z-box.max.z));}
function supportConstraint(offsets,lifts){const h=pos(legs[0].upper).add(pos(legs[1].upper)).multiplyScalar(.5),s=pos(hand.upper).add(pos(other.upper)).multiplyScalar(.5),p=h.multiplyScalar(.65).addScaledVector(s,.35);const box=new T.Box3().makeEmpty();for(let i=0;i<2;i++)if(lifts[i]<.01)for(const f of feet[i])box.expandByPoint(f.ref.clone().add(V(0,0,offsets[i])));if(box.isEmpty())return null;return {point:[p.x,p.z],min:[box.min.x,box.min.z],max:[box.max.x,box.max.z]};}
function correction(offsets,lifts){const h=pos(legs[0].upper).add(pos(legs[1].upper)).multiplyScalar(.5),s=pos(hand.upper).add(pos(other.upper)).multiplyScalar(.5),p=h.multiplyScalar(.65).addScaledVector(s,.35);const boxes=feet.map((fs,i)=>{const b=new T.Box3().setFromPoints(fs.map(f=>f.ref.clone().add(V(0,0,offsets[i]))));return {min:[b.min.x,b.min.z],max:[b.max.x,b.max.z]};});return supportCorrection([p.x,p.z],boxes,lifts);}
function place(z,yaw,x=0){group.position.set(x,0,z);group.rotation.y=yaw;group.updateMatrixWorld(true);captureBody();}
return {group,model,bodyParts,regions,poseBody,aimPress,recover,styleArms,landmarks,captureBody,place,footError,balance,correction,supportConstraint,shoulder,park,armL1,armL2,getRawRoll:()=>rawRoll};}
const ray=new T.Ray(),hit=V(),dir=V(),t2=new T.Triangle();
function crosses(a,b){t2.set(...b);for(let j=0;j<3;j++){dir.subVectors(a[(j+1)%3],a[j]);const len=dir.length();if(len<1e-8)continue;ray.set(a[j],dir.multiplyScalar(1/len));if(ray.intersectTriangle(t2.a,t2.b,t2.c,false,hit)){const d=hit.distanceTo(a[j]);if(d>1e-5&&d<len-1e-5)return true;}}return false;}
function regionGeometry(r){const box=new T.Box3().makeEmpty(),tris=r.map(({p,ids})=>{const pts=ids.map(i=>p.points[i]),b=new T.Box3().setFromPoints(pts);box.union(b);return {pts,b};});return {box,tris};}
function intersects(a,b){if(!a.box.intersectsBox(b.box))return false;for(const x of a.tris){if(!x.b.intersectsBox(b.box))continue;for(const y of b.tris)if(x.b.intersectsBox(y.b)&&(crosses(x.pts,y.pts)||crosses(y.pts,x.pts)))return true;}return false;}
const A=makeActor(0),B=makeActor(1),actors=[A,B];const ground=new T.Mesh(new T.PlaneGeometry(100,100),new T.MeshStandardMaterial({color:0x3b4f60,roughness:.7}));ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;scene.add(ground);
function allGeo(a){return regionGeometry(a.bodyParts.flatMap(p=>Array.from({length:Math.floor(p.idx.length/3)},(_,i)=>({p,ids:[p.idx[i*3],p.idx[i*3+1],p.idx[i*3+2]]}))));}
// Preserve the full cross-character triangle test. Record the actual first
// intersecting triangle pair per mesh pair (not a global opaque boolean).
function bodyCross(){const hits=[];for(const a of A.bodyParts)for(const b of B.bodyParts){if(!a.bounds.intersectsBox(b.bounds))continue;const overlap=a.bounds.clone().intersect(b.bounds);function collect(p){const tris=[];for(let i=0;i+2<p.idx.length;i+=3){const ids=[p.idx[i],p.idx[i+1],p.idx[i+2]],pts=ids.map(j=>p.points[j]),box=new T.Box3().setFromPoints(pts);if(box.intersectsBox(overlap))tris.push({pts,b:box,ids});}return tris;}const aa=collect(a),bb=collect(b);let found=null;outer:for(const x of aa)for(const y of bb)if(x.b.intersectsBox(y.b)&&(crosses(x.pts,y.pts)||crosses(y.pts,x.pts))){found={a:a.m.name||a.m.uuid,b:b.m.name||b.m.uuid,triangleA:x.ids,triangleB:y.ids,pointA:x.b.getCenter(V()).toArray(),pointB:y.b.getCenter(V()).toArray()};break outer;}if(found)hits.push(found);}return hits;}
function selfCross(a){const g=Object.fromEntries(Object.entries(a.regions).map(([k,r])=>[k,regionGeometry(r)]));return [['rightDistal','torso'],['leftDistal','torso'],['right','legL'],['right','legR'],['left','legL'],['left','legR'],['right','left'],['legL','legR']].filter(([x,y])=>intersects(g[x],g[y])).map(x=>x.join('/'));}
const near=V(),tr=new T.Triangle();function gap(){const a=regionGeometry(A.regions.palm),b=regionGeometry(B.regions.torso);let d=.12;for(const x of a.tris){const bb=x.b.clone().expandByScalar(d);if(!bb.intersectsBox(b.box))continue;for(const y of b.tris){if(!bb.intersectsBox(y.b))continue;tr.set(...y.pts);for(const p of x.pts){tr.closestPointToPoint(p,near);d=Math.min(d,p.distanceTo(near));}tr.set(...x.pts);for(const p of y.pts){tr.closestPointToPoint(p,near);d=Math.min(d,p.distanceTo(near));}}}return d;}
function chest(x,y){let z=Infinity;const r=new T.Ray(V(x,y,-10),V(0,0,1));for(const {p,ids} of B.regions.torso){const a=ids.map(i=>p.points[i]);const pt=r.intersectTriangle(...a,false,V());if(pt)z=Math.min(z,pt.z);}return Number.isFinite(z)?V(x,y,z):null;}
function drawPoseBase(t,p,sim,calibration=false){const z=sim?samplePhysics(sim,t):0,final=sim?.final||0,baseState=delayedRecovery(t,z,final,mode,p.stepDelay??0),m=p.style?naturalState(t,baseState,mode,p.style,p.naturalProfile):null,st=m?{...baseState,reach:m.reach}:baseState,recoveryFlex=recoveryDrop(t,mode,p.recoveryDepth??0),bDrop=st.drop+recoveryFlex+(m?.bDrop??0),aDrop=.025*st.effort+(m?.aDrop??0),bPitch=st.pitch+(m?.bPitch??0);let b=B.poseBody(-z,bDrop,bPitch,st.stepOffsets,st.lifts,0,p.stableKnee??0);let compensation=[0,0];if(z>1e-8){compensation=p.supportTrack?sampleTrack(p.supportTrack,t):B.correction(st.stepOffsets,st.lifts);if(Math.hypot(...compensation)>1e-6){const extraDrop=Math.min(.035,Math.hypot(...compensation)*.18);b=B.poseBody(-z+compensation[1],bDrop+extraDrop,bPitch,st.stepOffsets,st.lifts,compensation[0],p.stableKnee??0);}}B.recover(smooth(z/.12)*smooth((6-t)/1.5));if(m)B.styleArms(m,false);B.captureBody();const bFoot=B.footError(st.stepOffsets,st.lifts),balanceOffset=B.balance(st.stepOffsets,st.lifts);B.place(p.spacing/2,Math.PI);
const a=A.poseBody(pressFollow(z,st.reach,st.effort,p.followGain??1)+(m?.aShift??0),aDrop+Math.min(.035,Math.max(0,z-.07)*.22)*st.reach,.09*st.effort+(m?.aPitch??0),[0,0],[0,0],0,p.stableKnee??0);const x=chestFollow(p.x,compensation,p.chestGain??0),y=A.shoulder.y-p.drop;const c=chest(x,y);let endpointError=0;const failures=[];if(!c&&st.reach>.01&&t<=3.55)failures.push('chest target missing');const target=(c?.clone()||V(x,y,p.spacing/2)).add(V(-p.stagger,0,p.spacing/2-p.offset));if(t>3.55&&p.releaseTarget)target.copy(V(...p.releaseTarget));else if(t>3.55&&sim)target.z-=Math.max(0,z-samplePhysics(sim,3.55));endpointError=A.aimPress(target,st.reach,p.roll,p.elbowOut,t>3.55,{...p,rollRef:p.angleTrack?sampleTrack(p.angleTrack,t)[0]:trackAt(p.rollTrack,t)});if(m)A.styleArms(m,true);A.captureBody();const aFoot=A.footError([0,0],[0,0]);A.place(-p.spacing/2,0,p.stagger);const collisionPairs=bodyCross(),intersections=collisionPairs.length,contactGap=st.contact||calibration?gap():0,ankleError=Math.max(a.ankleError,b.ankleError),footError=Math.max(aFoot,bFoot),floorDepth=Math.max(0,...actors.flatMap(a=>a.bodyParts.map(p=>-p.bounds.min.y))),selfHits=actors.map(selfCross);if(intersections)failures.push('inter-character skin intersection');if(selfHits.some(h=>h.length))failures.push('self skin intersection');if(st.contact&&contactGap>.012)failures.push('hand/chest gap > 12 mm');if(endpointError>.008)failures.push('arm target miss');if(a.unreachable||b.unreachable||ankleError>.003)failures.push('leg reach or ankle');if(footError>.006)failures.push('foot target error');if(floorDepth>.003)failures.push('floor penetration');if(balanceOffset>.18)failures.push('balance proxy outside support');const shotBounds=m?actors.reduce((box,a)=>{for(const part of a.bodyParts)box.union(part.bounds);return box;},new T.Box3().makeEmpty()):null;
 return {...st,rawRoll:A.getRawRoll(),landmarks:m?[...A.landmarks('A'),...B.landmarks('B')]:null,shotBounds:shotBounds?[shotBounds.min.toArray(),shotBounds.max.toArray()]:null,recoveryFlex,legDiagnostics:{pusher:a.ankleError,receiver:b.ankleError,pusherUnreachable:a.unreachable,receiverUnreachable:b.unreachable},compensation,appliedOffset:p.offset,followGain:p.followGain??1,failures,intersections,collisionPairs,contactGap,ankleError,footError,floorDepth,selfHits,balanceOffset,endpointError,floorParts:actors.map(a=>a.bodyParts.filter(p=>p.bounds.min.y<-.003).map(p=>({mesh:p.m.name,depth:-p.bounds.min.y}))),target:c?.toArray()||null,localHandTarget:target.toArray()};}
// Late contact correction follows measured surface distance while preserving all QA gates.
// Deterministic per time sample; no history-dependent render state.
function drawPose(t,p,sim,calibration=false){if(sim&&p.offsetTrack)return drawPoseBase(t,{...p,offset:sampleTrack(p.offsetTrack,t)[0]},sim,calibration);const original=drawPoseBase(t,p,sim,calibration);if(!sim||!original.contact||t<3||!original.failures.length)return original;
 const rank=s=>s.failures.length*1000+s.intersections*2000+s.contactGap*100+s.endpointError*100+s.balanceOffset;
 let best=original,bp=p;
 for(const d of [-.006,.006,-.012,.012,-.018,.018]){const candidate={...p,offset:p.offset+d};const s=drawPoseBase(t,candidate,sim,calibration);if(rank(s)<rank(best)){best=s;bp=candidate;}if(!s.failures.length)break;}
 return drawPoseBase(t,bp,sim,calibration);
}
// Stage 1: reject interpenetrating neutral layouts BEFORE touching the chest.
// This is independent of finger/palm contact. Keep diagnostic mesh pairs.
const layouts=[];for(const spacing of [1.40,1.50,1.60,1.70,1.80,1.90,2.02])for(const stagger of [0,.22,-.22,.42,-.42]){
 const p={spacing,stagger,x:-.12,drop:.10,roll:-1,offset:.135,elbowOut:.85};const n=drawPose(0,p,null);
 // Evaluate approximate arm reach from the actual native shoulder and chest ray.
 const chestPoint=n.target?V(...n.target):null;const shoulder=A.shoulder.clone().add(V(stagger,0,-spacing/2));
 const reachDistance=chestPoint?shoulder.distanceTo(chestPoint.clone().add(V(0,0,-.135))):Infinity;
 layouts.push({spacing,stagger,failures:n.failures,collisionPairs:n.collisionPairs,reachDistance,reachLimit:A.armL1+A.armL2});
}
const clear=layouts.filter(l=>!l.failures.length).sort((a,b)=>Math.max(0,a.reachDistance-a.reachLimit)-Math.max(0,b.reachDistance-b.reachLimit)||a.reachDistance-b.reachDistance);
// Include a spread of distinct spacings/staggers rather than repeating a bad pose.
const selected=clear.slice(0,8), fallback=layouts.slice().sort((a,b)=>a.failures.length-b.failures.length||a.collisionPairs.length-b.collisionPairs.length||a.reachDistance-b.reachDistance).slice(0,2);
const candidates=[];for(const {spacing,stagger} of (selected.length?selected:fallback))for(const x of [-.12,.0,.12])for(const drop of [.04,.10,.22])for(const roll of [-1,1])for(const offset of [.115,.145,.175])candidates.push({spacing,stagger,x,drop,roll,offset,elbowOut:.85});
function fit(p){const s=drawPose(2.95,p,null,true);return {...p,fit:{failures:s.failures,intersections:s.intersections,collisionPairs:s.collisionPairs,contactGap:s.contactGap,endpointError:s.endpointError},rank:s.failures.length*100+s.intersections*1000+s.floorDepth*500+s.contactGap*200+s.endpointError*100};}
const fits=candidates.map(fit).sort((a,b)=>a.rank-b.rank);
// Fine surface offset search: a collision-free 1–12 mm gap is acceptable under
// the existing threshold. Do not waive even a single detected crossing.
const refinements=fits.slice(0,12).flatMap(({fit:_,rank,...p})=>[-.012,-.006,-.003,.003,.006,.012,.020,.030].map(d=>({...p,offset:p.offset+d})));
fits.push(...refinements.map(fit));fits.sort((a,b)=>a.rank-b.rank);
const valid=fits.filter(p=>!p.fit.failures.length&&clear.some(l=>l.spacing===p.spacing&&l.stagger===p.stagger));
const sim=simulateReaction(mode,valid.length>0);
// Preserve the reported medium seed if its initial fit still passes on this rig.
const seed=fit({spacing:1.4,stagger:.42,x:-.12,drop:.10,roll:1,offset:.175,elbowOut:.85});
const bases=[...(seed.fit.failures.length?[]:[seed]),...(valid.length?valid:fits).slice(0,5)];
const unique=[...new Map(bases.map(p=>[[p.spacing,p.stagger,p.x,p.drop,p.roll,p.offset].join(','),p])).values()];
// First screen entire approach at 30Hz, with 60Hz at the reported collision.
// For each base, keep two distinct successful/least-bad approach arcs.
const times=(a,b,h)=>Array.from({length:Math.round((b-a)*h)+1},(_,i)=>a+i/h);
const approachTimes=[...new Set([...times(1,2.7,30),...times(1.55,2.05,60)])];
const lateTimes=[...times(3.30,3.75,60),...times(3.75,5.0,12)];
const score=s=>s.failures.length*1000+s.intersections*2000+(s.contact?s.contactGap*100+s.endpointError*100:0);
const screen=(p,ts)=>ts.reduce((n,t)=>n+score(drawPose(t,p,sim)),0);
const screened=[];
for(const base of unique){
 const arcs=PATHS.map(path=>({...base,...path})).map(p=>({p,score:screen(p,approachTimes)})).sort((a,b)=>a.score-b.score).slice(0,2);
 for(const {p,score:approachScore} of arcs)for(const stepDelay of [0,.13,.22])for(const chestGain of [0,1]){
  const c={...p,stepDelay,chestGain,followGain:1};screened.push({p:c,score:approachScore+screen(c,lateTimes)});
 }
}
screened.sort((a,b)=>a.score-b.score);
// Full 60Hz validation determines the final winner, not a 12Hz proxy.
// Keep a bounded number of finalists, and always include the previous medium plan.
let finalists=[...screened.slice(0,5).map(s=>s.p)];
if(mode==='strong'&&!seed.fit.failures.length){
 const proven={...seed,arcHeight:.20,arcSide:.12,stepDelay:0,chestGain:1,followGain:1};
 const recoveryTimes=times(3.55,5,60);
 const strongCandidates=RECOVERY_DEPTHS.map(recoveryDepth=>({...proven,recoveryDepth}));
 const rated=strongCandidates.map(p=>({p,score:screen(p,recoveryTimes)}));
 rated.sort((a,b)=>a.score-b.score||a.p.recoveryDepth-b.p.recoveryDepth);
 finalists=[...rated.map(s=>s.p),...finalists];
}
if(!seed.fit.failures.length)finalists.push({...seed,...PATHS[0],stepDelay:0,chestGain:0,followGain:1});
let chosen;const fineAttempts=[];
for(const p of finalists){
 const fine=times(0,DURATION,60).map(t=>drawPose(t,p,sim)),audit=reactionAudit(fine,mode);
 const failures=fine.filter(s=>s.failures.length).map(s=>({t:s.t,tag:s.tag,failures:s.failures,collisionPairs:s.collisionPairs,contactGap:s.contactGap,endpointError:s.endpointError,recoveryFlex:s.recoveryFlex,legDiagnostics:s.legDiagnostics}));
 fineAttempts.push({recoveryDepth:p.recoveryDepth??0,arcHeight:p.arcHeight,arcSide:p.arcSide,stepDelay:p.stepDelay,chestGain:p.chestGain,spacing:p.spacing,stagger:p.stagger,audit});
 if(!chosen||compareAudit(audit,chosen.audit)<0)chosen={...p,audit,fineFailures:failures};
 if(audit.pass)break;
}
const baseChosen=chosen,styleAttempts=[];let styled=null;
const ts=times(0,DURATION,60);
function rawSupport(p,t){const z=samplePhysics(sim,t),st=delayedRecovery(t,z,sim.final,mode,p.stepDelay??0),m=naturalState(t,st,mode,p.style,p.naturalProfile),drop=st.drop+recoveryDrop(t,mode,p.recoveryDepth??0)+m.bDrop;B.poseBody(-z,drop,st.pitch+m.bPitch,st.stepOffsets,st.lifts,0,p.stableKnee??0);return {raw:z>1e-8?B.correction(st.stepOffsets,st.lifts):[0,0],constraint:z>1e-8?B.supportConstraint(st.stepOffsets,st.lifts):null};}
// Fit actual control paths, not merely unwrap equivalent angles. Re-audit all 601
// samples on the real rig. Preserve the previously valid geometry plan as fallback.
const baseConfig={radius:.15,rollRadius:.04,offsetRadius:0,margin:.145,spread:.10};
const configs=[...PROFILES.filter(p=>p.id!=='reference').flatMap(naturalProfile=>[
 {...baseConfig,naturalProfile,stepDelay:naturalProfile.step},
 {...baseConfig,naturalProfile,stepDelay:naturalProfile.step,margin:.13,spread:.12,rollRadius:.05}
]),
 {radius:.15,rollRadius:.04,offsetRadius:0,margin:.145,spread:.10},
 {radius:.15,rollRadius:.04,offsetRadius:0,margin:.13,spread:.12},
 {radius:.12,rollRadius:.045,offsetRadius:0,margin:.145,spread:.08},
 {radius:.20,rollRadius:0,offsetRadius:0,margin:.14,spread:.13},
 {radius:.15,rollRadius:.04,offsetRadius:0,margin:.16,spread:.07},
 {radius:.15,rollRadius:.045,offsetRadius:.025,margin:.13,spread:.10},
 {radius:.18,rollRadius:.04,offsetRadius:0,margin:.135,spread:.15},
 {radius:.15,rollRadius:.04,offsetRadius:0,margin:.145,spread:.10,stepDelay:.05},
 {radius:.15,rollRadius:.04,offsetRadius:0,margin:.145,spread:.10,styleId:'arms-first'},
 {radius:.15,rollRadius:.04,offsetRadius:0,plain:true},
 {radius:0,rollRadius:0,offsetRadius:0,baseline:true}];
for(const cfg of configs){
 let p={...baseChosen,stableKnee:cfg.stableKnee??0,style:STYLES.find(s=>s.id===(cfg.styleId??'conservative')),continuity:true,naturalProfile:cfg.naturalProfile??PROFILES.at(-1),stepDelay:cfg.stepDelay??baseChosen.stepDelay};
 if(!cfg.baseline){const controls=ts.map(t=>rawSupport(p,t)),raw=controls.map(s=>s.raw),constraints=controls.map(s=>s.constraint);p.supportTrack=cfg.plain?smoothTrack(raw,60,cfg.radius):fitSupportTrack(raw,constraints,cfg);p.predictedSupportMax=Math.max(...p.supportTrack.map((v,i)=>supportDistance(v,constraints[i])));}
 const release=drawPose(3.55,p,sim);p.releaseTarget=release.localHandTarget;
 const raw=ts.map(t=>{const s=cfg.baseline?drawPoseBase(t,p,sim):drawPose(t,p,sim);return {t,angle:s.rawRoll,offset:s.appliedOffset};});
 p.rollTrack=unwrapTrack(raw);
 if(cfg.rollRadius){const first=raw.find(s=>Number.isFinite(s.angle))?.angle??0;let last=first;const filled=raw.map(s=>{if(Number.isFinite(s.angle))last=s.angle;return last;});p.angleTrack=smoothTrack(unwrapAngles(filled),60,cfg.rollRadius);p.directRoll=true;}
 if(cfg.offsetRadius)p.offsetTrack=smoothTrack(raw.map(s=>[s.offset]),60,cfg.offsetRadius);
 const initial=drawPose(2.95,p,null,true),fine=ts.map(t=>drawPose(t,p,sim)),audit=reactionAudit(fine,mode),motion=motionAudit(fine);
 if(initial.failures.length||!motion.valid)audit.pass=false;
 const box=fine.reduce((b,s)=>{if(s.shotBounds)b.union(new T.Box3(V(...s.shotBounds[0]),V(...s.shotBounds[1])));return b;},new T.Box3().makeEmpty());
 const failures=fine.filter(s=>s.failures.length).map(s=>({t:s.t,tag:s.tag,failures:s.failures,collisionPairs:s.collisionPairs,contactGap:s.contactGap,endpointError:s.endpointError,floorDepth:s.floorDepth,floorParts:s.floorParts,balanceOffset:s.balanceOffset,selfHits:s.selfHits}));
 styleAttempts.push({config:cfg,initialContactFailures:initial.failures,predictedSupportMax:p.predictedSupportMax,audit,motion,fineFailures:failures});
 const c={...p,config:cfg,audit,motion,initialContactFailures:initial.failures,fineFailures:failures,shotBox:[box.min.toArray(),box.max.toArray()]};
 if(!styled||Number(c.audit.pass)>Number(styled.audit.pass)||c.audit.pass===styled.audit.pass&&(c.audit.pass?(motionCost(c.motion)-motionCost(styled.motion)||compareAudit(c.audit,styled.audit))<0:compareAudit(c.audit,styled.audit)<0))styled=c;
 if(audit.pass&&!motion.reviewFlags.length){styled=c;break;}
}
chosen=styled; if(!sim.report.pass||!sim.report.enabled)chosen.audit.pass=false;
const camera=new T.PerspectiveCamera(35,W/H,.02,80),label=document.createElement('div');Object.assign(label.style,{position:'fixed',bottom:'4%',left:0,right:0,textAlign:'center',color:'#e8f4ff',font:`600 ${Math.round(W*.024)}px sans-serif`});document.body.appendChild(label);
window.characterMetadata={version:'3.14.12',mode,duration:DURATION,plan:{...chosen,candidates:fits.length,initialContactFits:valid.length,neutralLayouts:layouts.length,clearNeutralLayouts:clear.length,neutralDiagnostics:layouts,fineSampleRate:60,pathCandidates:screened.length,fineAttempts,styleAttempts},physics:sim.report,naturalMotion:{profile:chosen.naturalProfile?.id??'reference',applied:chosen.naturalProfile?.id!=='reference',passed:chosen.audit.pass&&!chosen.motion.reviewFlags.length,visualApprovalRequired:true},limitations:'V3.14.12 independent authored arm reaction and torso drive, fixed sampled-vertex preview framing, original geometry and motion gates unchanged. Natural profile falls back explicitly to reference if no improved profile passes. Not a human motion-capture or full-body dynamics solver. V3.14.10 anticipatory support-corridor correction from actual grounded foot geometry, offset and forearm control tracks, actual mesh re-audit; no smoothing of QA values. Lookahead is for animation only. Continuity experiment: rest-plane transport for knee IK, unwrapped forearm roll and frozen withdrawal target; all candidates use unchanged geometry thresholds and motion warnings now gate overall QA. Preview-only landscape camera. Visual style experiment: relaxed arms, asymmetric recoil, weight transfer and small idle movement; style screened at 60Hz, actual landmark speed/acceleration reported with heuristic review flags, not a validated realism score. Outside contact the right-arm park is an authored local rotation blend after the base IK calculation; endpoint error refers to base IK, not that blend. Fixed preview-only camera fits whole sequence. Foot orientations and one-dimensional force proxy remain unchanged. Strong-only smooth recovery knee flexion candidates; selected using unchanged full 60Hz QA, no force changes. Recovery foot timing and approach arc are calibrated using full 60Hz audits of finalists; physics force and original quality thresholds unchanged. Grounded-foot support compensation shifts the visual pelvis relative to the one-dimensional physics proxy; reachable withdrawal and late contact surface offset refinements (up to 18 mm). Collision-screened neutral layouts with lateral stagger, measured mesh-pair diagnostics, fine contact offset calibration, bounded approach/withdrawal and displacement-dependent recovery. Single open-hand push. Rapier 240Hz one-dimensional damped mass proxy, force scheduled only after a valid initial contact fit; later contact is audited, not a feedback-coupled force or articulated ragdoll. Recovery foot targets are kinematic and derived from displacement. Sampled noncoplanar triangle crossings and vertex-triangle contact distance, not continuous collision or containment. Strong mode recovers without a fall; no production camera changes.'};
const shotBox=new T.Box3(V(...chosen.shotBox[0]),V(...chosen.shotBox[1]));
const focus=shotBox.getCenter(V()),back=V(8,.8,2.4).normalize(),right=V().crossVectors(V(0,1,0),back).normalize(),up=V().crossVectors(back,right).normalize();
const corners=[];for(const x of [shotBox.min.x,shotBox.max.x])for(const y of [shotBox.min.y,shotBox.max.y])for(const z of [shotBox.min.z,shotBox.max.z]){const v=V(x,y,z).sub(focus);corners.push([v.dot(right),v.dot(up),v.dot(back)]);}
let envelope=[-Infinity,-Infinity,-Infinity,-Infinity];
for(const t of ts){drawPose(t,chosen,sim);for(const a of actors)for(const p of a.bodyParts)for(const v of p.points){envelope=envelopePoint(envelope,[v.dot(right),v.dot(up),v.dot(back)],W/H,35);}}
const distance=envelopeDistance(envelope,[focus.dot(right),focus.dot(up),focus.dot(back)],W/H,35)+.08;
camera.position.copy(focus).addScaledVector(back,distance);camera.lookAt(focus);camera.updateMatrixWorld(true);
window.characterMetadata.previewCamera={fixed:true,distance,focus:focus.toArray(),marginX:.90,marginY:.79,method:"sampled vertex envelope",fullSequenceBounds:chosen.shotBox};
window.renderAt=t=>{const s=drawPose(t,chosen,sim);let maxNdcX=0,maxNdcY=0;for(const a of actors)for(const p of a.bodyParts)for(const v of p.points){const n=v.clone().project(camera);maxNdcX=Math.max(maxNdcX,Math.abs(n.x));maxNdcY=Math.max(maxNdcY,Math.abs(n.y));}s.framing={maxNdcX,maxNdcY,pass:maxNdcX<=.95&&maxNdcY<=.95};label.textContent=s.tag.toUpperCase()+(s.failures.length?' | REVIEW':'');renderer.render(scene,camera);return s;};window.renderAt(0);window.sceneReady=true;
