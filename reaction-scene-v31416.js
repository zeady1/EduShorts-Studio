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
import {loadCaptures} from './reaction-capture-loader-v31415.js';
import {PROFILES as HYBRID_PROFILES,control as captureControl,sample as sampleCapture,effect as captureEffect} from './reaction-hybrid-v31413.mjs';
import {freshPlan,MODE_CONFIGS} from './reaction-modes-v31416.mjs';
import {FOOT_PROFILES,footControl,footEffect} from './reaction-foot-v31415.mjs';
import {BODY_PROFILES,bodyControl,bodyEffect} from './reaction-body-v31414.mjs';
window.addEventListener('error',e=>window.sceneFailure=e.message);window.addEventListener('unhandledrejection',e=>window.sceneFailure=String(e.reason));
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z), Q=()=>new T.Quaternion();const pos=o=>o.getWorldPosition(V()),rot=o=>o.getWorldQuaternion(Q());
const q=new URLSearchParams(location.search),mode=q.get('mode')||'medium',W=+(q.get('w')||540),H=+(q.get('h')||Math.round(W*9/16));
const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});renderer.setSize(W,H);renderer.setPixelRatio(1);renderer.toneMapping=T.ACESFilmicToneMapping;renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;document.body.appendChild(renderer.domElement);
const sizeLabel=document.createElement('div');sizeLabel.textContent=`HYBRID FEET | ${mode.toUpperCase()}`;Object.assign(sizeLabel.style,{position:"fixed",top:"4%",left:"0",right:"0",textAlign:"center",color:"#e8f4ff",font:`600 ${Math.round(W*.027)}px sans-serif`,pointerEvents:"none"});document.body.appendChild(sizeLabel);
const scene=new T.Scene();scene.background=new T.Color(0x1b2638);const pmrem=new T.PMREMGenerator(renderer),room=new RoomEnvironment();scene.environment=pmrem.fromScene(room,.06).texture;room.dispose();pmrem.dispose();
scene.add(new T.HemisphereLight(0xe9f5ff,0x6e6259,2));for(const [x,y,z,intensity] of [[3,5,4,3],[-4,1,-3,2]]){const l=new T.DirectionalLight(0xffffff,intensity);l.position.set(x,y,z);if(x===3){l.castShadow=true;l.shadow.mapSize.set(1024,1024);Object.assign(l.shadow.camera,{left:-4,right:4,top:4,bottom:-4,near:.1,far:15});l.shadow.normalBias=.02;}scene.add(l);}
const gltf=await new GLTFLoader().loadAsync('/assets/RobotExpressive.glb');const template=gltf.scene;template.updateMatrixWorld(true);const bounds=new T.Box3().setFromObject(template),height=bounds.max.y-bounds.min.y;if(!(height>0))throw Error('Invalid model bounds');
const captures=await loadCaptures();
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
const spine=bones.find(b=>desc(hand.upper,b)&&desc(other.upper,b)&&legs.every(l=>!desc(l.upper,b)))||null;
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

function poseBody(shift,drop,pitch,offsets=[0,0],lifts=[0,0],sideShift=0,stableKnee=0,body=null){reset();const delta=Q().setFromAxisAngle(V(1,0,0),pitch);if(body&&body.weight>1e-8){const yaw=body.yaw+(spine?0:.55*body.spineYaw),roll=body.roll+(spine?0:.45*body.spineRoll);delta.premultiply(Q().setFromEuler(new T.Euler(body.pitch,yaw,roll,'YXZ')));}model.quaternion.copy(delta.clone().multiply(homeQ));model.position.copy(hip).sub(hip.clone().sub(home).applyQuaternion(delta)).add(V(sideShift,-drop,shift));model.updateMatrixWorld(true);let ankleError=0,unreachable=false;const targets=legs.map((l,i)=>l.c.clone().add(V(0,lifts[i],offsets[i])));for(let i=0;i<2;i++){const l=legs[i],a=pos(l.upper),target=targets[i],restAxis=l.c.clone().sub(l.a).normalize(),pole=l.b.clone().sub(l.a);pole.addScaledVector(restAxis,-pole.dot(restAxis));const wanted=front.clone().addScaledVector(l.side==='R'?outward:leftOut,.22).normalize();if(pole.length()<.001)pole.copy(wanted);else pole.normalize().lerp(wanted,Math.min(1,(Math.abs(shift)+Math.abs(drop)+Math.abs(pitch)+Math.abs(offsets[i])+lifts[i])*8));pole.normalize();if(stableKnee){const axis=target.clone().sub(a).normalize(),restPole=l.b.clone().sub(l.a);restPole.addScaledVector(restAxis,-restPole.dot(restAxis));if(restPole.length()<.001)restPole.copy(wanted).addScaledVector(restAxis,-wanted.dot(restAxis));restPole.normalize().applyQuaternion(Q().setFromUnitVectors(restAxis,axis));const preferred=wanted.clone().addScaledVector(axis,-wanted.dot(axis));if(preferred.length()>.001){preferred.normalize();const w=stableKnee===2?.30*Math.max(0,restPole.dot(preferred)):0;restPole.lerp(preferred,w).normalize();}pole.copy(restPole);}let e=(a.distanceTo(l.a)<1e-8&&target.distanceTo(l.c)<1e-8)?l.b.toArray():solveElbow(a.toArray(),target.toArray(),l.l1,l.l2,pole.toArray());if(!e){unreachable=true;const safe=boundedReach(a.toArray(),target.toArray(),l.l1,l.l2,pole.toArray(),.001);e=safe.elbow;}const k=V(...e),u=k.clone().sub(a),v=target.clone().sub(k);setWorldQ(l.upper,Q().setFromUnitVectors(l.u,u.normalize()).multiply(l.upperQ.clone()));setWorldQ(l.lower,Q().setFromUnitVectors(l.v,v.normalize()).multiply(l.lowerQ.clone()));const expected=l.lower.localToWorld(l.ankleLocal.clone());ankleError=Math.max(ankleError,expected.distanceTo(target));if(l.independent){l.foot.position.copy(l.foot.parent.worldToLocal(expected));model.updateMatrixWorld(true);}setWorldQ(l.foot,l.footQ.clone());ankleError=Math.max(ankleError,pos(l.foot).distanceTo(target));}
if(spine&&body&&body.weight>1e-8){setWorldQ(spine,Q().setFromEuler(new T.Euler(0,body.spineYaw,body.spineRoll,'YXZ')).multiply(rot(spine)));}return {ankleError,unreachable,targets};}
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
function captureArms(t,isPusher,profile){
 if(!profile)return;
 const source=captures[isPusher?'pusher':'receiver'].frames;
 for(const [side,h,i] of [['R',hand,0],['L',other,2]]){
  const c=captureControl(t,isPusher,side,profile);if(c.weight<=1e-8)continue;
  const frame=sampleCapture(source,c.phase);
  const target=v=>outward.clone().multiplyScalar(v[0]).add(V(0,v[1],v[2])).normalize();
  // Apply only a directional delta. Native segment lengths and bone hierarchy stay intact.
  const blend=(b,child,d)=>{const current=pos(child).sub(pos(b)).normalize();const delta=Q().setFromUnitVectors(current,d);const direction=current.clone().applyQuaternion(Q().slerp(delta,c.weight));aimBone(b,child,direction);};
  blend(h.upper,h.forearm,target(frame[i]));blend(h.forearm,h.palms[1],target(frame[i+1]));
 }
}
function landmarks(prefix){return [hand.upper,hand.forearm,hand.palms[1],other.upper,other.forearm,other.palms[1],...legs.flatMap(l=>[l.upper,l.lower,l.foot]),...bones.filter(b=>b.name==='Head'||b.name==='Neck')].map(b=>({id:prefix+':'+b.name,position:pos(b).toArray(),rotation:rot(b).toArray()})).concat([{id:prefix+':BodyRoot',position:pos(model).toArray(),rotation:rot(model).toArray()}]);}
function footError(offsets,lifts){let d=0;for(let i=0;i<2;i++)for(const {p,i:j,ref} of feet[i])d=Math.max(d,p.points[j].distanceTo(ref.clone().add(V(0,lifts[i],offsets[i]))));return d;}
function balance(offsets,lifts){const h=pos(legs[0].upper).add(pos(legs[1].upper)).multiplyScalar(.5),s=pos(hand.upper).add(pos(other.upper)).multiplyScalar(.5),p=h.multiplyScalar(.65).addScaledVector(s,.35);const box=new T.Box3().makeEmpty();for(let i=0;i<2;i++)if(lifts[i]<.01)for(const f of feet[i])box.expandByPoint(f.ref.clone().add(V(0,0,offsets[i])));return Math.hypot(Math.max(0,box.min.x-p.x,p.x-box.max.x),Math.max(0,box.min.z-p.z,p.z-box.max.z));}
function supportConstraint(offsets,lifts){const h=pos(legs[0].upper).add(pos(legs[1].upper)).multiplyScalar(.5),s=pos(hand.upper).add(pos(other.upper)).multiplyScalar(.5),p=h.multiplyScalar(.65).addScaledVector(s,.35);const box=new T.Box3().makeEmpty();for(let i=0;i<2;i++)if(lifts[i]<.01)for(const f of feet[i])box.expandByPoint(f.ref.clone().add(V(0,0,offsets[i])));if(box.isEmpty())return null;return {point:[p.x,p.z],min:[box.min.x,box.min.z],max:[box.max.x,box.max.z]};}
function correction(offsets,lifts){const h=pos(legs[0].upper).add(pos(legs[1].upper)).multiplyScalar(.5),s=pos(hand.upper).add(pos(other.upper)).multiplyScalar(.5),p=h.multiplyScalar(.65).addScaledVector(s,.35);const boxes=feet.map((fs,i)=>{const b=new T.Box3().setFromPoints(fs.map(f=>f.ref.clone().add(V(0,0,offsets[i]))));return {min:[b.min.x,b.min.z],max:[b.max.x,b.max.z]};});return supportCorrection([p.x,p.z],boxes,lifts);}
function place(z,yaw,x=0){group.position.set(x,0,z);group.rotation.y=yaw;group.updateMatrixWorld(true);captureBody();}
return {group,model,bodyParts,regions,spineName:spine?.name??null,poseBody,aimPress,recover,styleArms,captureArms,landmarks,captureBody,place,footError,balance,correction,supportConstraint,shoulder,park,armL1,armL2,getRawRoll:()=>rawRoll};}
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
function drawPoseBase(t,p,sim,calibration=false){const z=sim?samplePhysics(sim,t):0,final=sim?.final||0,baseState=footControl(delayedRecovery(t,z,final,mode,p.stepDelay??0),captures.receiver.feet,sim?p.footProfile:null,p.stepDelay??0),m=p.style?naturalState(t,baseState,mode,p.style,p.naturalProfile):null,st=m?{...baseState,reach:m.reach}:baseState,recoveryFlex=recoveryDrop(t,mode,p.recoveryDepth??0),bDrop=st.drop+recoveryFlex+(m?.bDrop??0),aDrop=.025*st.effort+(m?.aDrop??0),bPitch=st.pitch+(m?.bPitch??0);const bodyA=bodyControl(captures.pusher.body,t,true,sim?p.bodyProfile:null),bodyB=bodyControl(captures.receiver.body,t,false,sim?p.bodyProfile:null);let b=B.poseBody(-z,bDrop,bPitch,st.stepOffsets,st.lifts,0,p.stableKnee??0,bodyB);let compensation=[0,0];if(z>1e-8){compensation=p.supportTrack?sampleTrack(p.supportTrack,t):B.correction(st.stepOffsets,st.lifts);if(Math.hypot(...compensation)>1e-6){const extraDrop=Math.min(.035,Math.hypot(...compensation)*.18);b=B.poseBody(-z+compensation[1],bDrop+extraDrop,bPitch,st.stepOffsets,st.lifts,compensation[0],p.stableKnee??0,bodyB);}}B.recover(smooth(z/.12)*smooth((6-t)/1.5));if(m)B.styleArms(m,false);B.captureArms(t,false,p.hybridProfile);B.captureBody();const bFoot=B.footError(st.stepOffsets,st.lifts),balanceOffset=B.balance(st.stepOffsets,st.lifts);B.place(p.spacing/2,Math.PI);
const a=A.poseBody(pressFollow(z,st.reach,st.effort,p.followGain??1)+(m?.aShift??0),aDrop+Math.min(.035,Math.max(0,z-.07)*.22)*st.reach,.09*st.effort+(m?.aPitch??0),[0,0],[0,0],0,p.stableKnee??0,bodyA);const x=chestFollow(p.x,compensation,p.chestGain??0),y=A.shoulder.y-p.drop;const c=chest(x,y);let endpointError=0;const failures=[];if(!c&&st.reach>.01&&t<=3.55)failures.push('chest target missing');const target=(c?.clone()||V(x,y,p.spacing/2)).add(V(-p.stagger,0,p.spacing/2-p.offset));if(t>3.55&&p.releaseTarget)target.copy(V(...p.releaseTarget));else if(t>3.55&&sim)target.z-=Math.max(0,z-samplePhysics(sim,3.55));endpointError=A.aimPress(target,st.reach,p.roll,p.elbowOut,t>3.55,{...p,rollRef:p.angleTrack?sampleTrack(p.angleTrack,t)[0]:trackAt(p.rollTrack,t)});if(m)A.styleArms(m,true);A.captureArms(t,true,p.hybridProfile);A.captureBody();const aFoot=A.footError([0,0],[0,0]);A.place(-p.spacing/2,0,p.stagger);const collisionPairs=bodyCross(),intersections=collisionPairs.length,contactGap=st.contact||calibration?gap():0,ankleError=Math.max(a.ankleError,b.ankleError),footError=Math.max(aFoot,bFoot),floorDepth=Math.max(0,...actors.flatMap(a=>a.bodyParts.map(p=>-p.bounds.min.y))),selfHits=actors.map(selfCross);if(intersections)failures.push('inter-character skin intersection');if(selfHits.some(h=>h.length))failures.push('self skin intersection');if(st.contact&&contactGap>.012)failures.push('hand/chest gap > 12 mm');if(endpointError>.008)failures.push('arm target miss');if(a.unreachable||b.unreachable||ankleError>.003)failures.push('leg reach or ankle');if(footError>.006)failures.push('foot target error');if(floorDepth>.003)failures.push('floor penetration');if(balanceOffset>.18)failures.push('balance proxy outside support');const shotBounds=m?actors.reduce((box,a)=>{for(const part of a.bodyParts)box.union(part.bounds);return box;},new T.Box3().makeEmpty()):null;
 return {...st,bodyA,bodyB,rawRoll:A.getRawRoll(),landmarks:m?[...A.landmarks('A'),...B.landmarks('B')]:null,shotBounds:shotBounds?[shotBounds.min.toArray(),shotBounds.max.toArray()]:null,recoveryFlex,legDiagnostics:{pusher:a.ankleError,receiver:b.ankleError,pusherUnreachable:a.unreachable,receiverUnreachable:b.unreachable},compensation,appliedOffset:p.offset,followGain:p.followGain??1,failures,intersections,collisionPairs,contactGap,ankleError,footError,floorDepth,selfHits,balanceOffset,endpointError,floorParts:actors.map(a=>a.bodyParts.filter(p=>p.bounds.min.y<-.003).map(p=>({mesh:p.m.name,depth:-p.bounds.min.y}))),target:c?.toArray()||null,localHandTarget:target.toArray()};}
// Late contact correction follows measured surface distance while preserving all QA gates.
// Deterministic per time sample; no history-dependent render state.
function drawPose(t,p,sim,calibration=false){if(sim&&p.offsetTrack)return drawPoseBase(t,{...p,offset:sampleTrack(p.offsetTrack,t)[0]},sim,calibration);const original=drawPoseBase(t,p,sim,calibration);if(!sim||!original.contact||t<3||!original.failures.length)return original;
 const rank=s=>s.failures.length*1000+s.intersections*2000+s.contactGap*100+s.endpointError*100+s.balanceOffset;
 let best=original,bp=p;
 for(const d of [-.006,.006,-.012,.012,-.018,.018]){const candidate={...p,offset:p.offset+d};const s=drawPoseBase(t,candidate,sim,calibration);if(rank(s)<rank(best)){best=s;bp=candidate;}if(!s.failures.length)break;}
 return drawPoseBase(t,bp,sim,calibration);
}
// Refit independent support/roll/release paths for each non-strong force.
if(!['light','medium','strong'].includes(mode))throw Error('Invalid push mode');
const response=await fetch('/hybrid-reference-v31415.json');if(!response.ok)throw Error('Missing reference plan');
const stored=await response.json(),ts=Array.from({length:601},(_,i)=>i/60);
const reference=mode==='strong'?stored:freshPlan(stored,mode);
const fit=drawPose(2.95,reference,null,true),sim=simulateReaction(mode,!fit.failures.length);
const valid=c=>c.audit.pass&&c.motion.valid&&!c.motion.reviewFlags.length;
function samplePlan(p){const initial=drawPose(2.95,p,null,true),fine=ts.map(t=>drawPose(t,p,sim)),audit=reactionAudit(fine,mode),motion=motionAudit(fine);
 if(initial.failures.length||!motion.valid)audit.pass=false;
 const box=fine.reduce((b,s)=>{if(s.shotBounds)b.union(new T.Box3(V(...s.shotBounds[0]),V(...s.shotBounds[1])));return b;},new T.Box3().makeEmpty());
 const failures=fine.filter(s=>s.failures.length).map(s=>({t:s.t,tag:s.tag,failures:s.failures,collisionPairs:s.collisionPairs,contactGap:s.contactGap,endpointError:s.endpointError,floorDepth:s.floorDepth,floorParts:s.floorParts,balanceOffset:s.balanceOffset,selfHits:s.selfHits}));
 return {p,fine,audit,motion,initialContactFailures:initial.failures,fineFailures:failures,shotBox:[box.min.toArray(),box.max.toArray()]};}
function refit(p,cfg){const controls=ts.map(t=>{const z=samplePhysics(sim,t),st=footControl(delayedRecovery(t,z,sim.final,mode,p.stepDelay??0),captures.receiver.feet,p.footProfile,p.stepDelay??0),m=naturalState(t,st,mode,p.style,p.naturalProfile),drop=st.drop+recoveryDrop(t,mode,p.recoveryDepth??0)+m.bDrop;
 B.poseBody(-z,drop,st.pitch+m.bPitch,st.stepOffsets,st.lifts,0,p.stableKnee??0,bodyControl(captures.receiver.body,t,false,p.bodyProfile));return {raw:z>1e-8?B.correction(st.stepOffsets,st.lifts):[0,0],constraint:z>1e-8?B.supportConstraint(st.stepOffsets,st.lifts):null};});
 const q={...p,config:cfg,supportTrack:fitSupportTrack(controls.map(x=>x.raw),controls.map(x=>x.constraint),cfg),releaseTarget:null,rollTrack:null,angleTrack:null,offsetTrack:null,directRoll:false};
 q.releaseTarget=drawPose(3.55,q,sim).localHandTarget;
 const raw=ts.map(t=>{const s=drawPose(t,q,sim);return {t,angle:s.rawRoll,offset:s.appliedOffset};});q.rollTrack=unwrapTrack(raw);
 if(cfg.rollRadius){let last=raw.find(x=>Number.isFinite(x.angle))?.angle??0;q.angleTrack=smoothTrack(unwrapAngles(raw.map(x=>{if(Number.isFinite(x.angle))last=x.angle;return last;})),60,cfg.rollRadius);q.directRoll=true;}
 if(cfg.offsetRadius)q.offsetTrack=smoothTrack(raw.map(x=>[x.offset]),60,cfg.offsetRadius);return q;}
const calibrationAttempts=[];let base=null;
if(mode==='strong'){base=samplePlan(reference);}else{
 for(const cfg of MODE_CONFIGS){const p=refit({...reference,bodyProfile:cfg.body==='gentle'?BODY_PROFILES.find(x=>x.id==='gentle'):reference.bodyProfile},cfg),c=samplePlan(p);
  calibrationAttempts.push({config:cfg,audit:c.audit,motion:c.motion,fineFailures:c.fineFailures,initialContactFailures:c.initialContactFailures});
  if(!base||c.audit.failedFrames<base.audit.failedFrames||c.audit.failedFrames===base.audit.failedFrames&&motionCost(c.motion)<motionCost(base.motion))base=c;
  if(valid(c)){base=c;break;}
 }
}
const baseline=base.fine,baselineAudit=base.audit,baselineMotion=base.motion,baselinePass=valid(base)&&sim.report.pass&&sim.report.enabled;
// Test each capture layer against an ablated comparison with the same mode-specific tracks.
const bodyComparison=ts.map(t=>drawPose(t,{...base.p,bodyProfile:null},sim)),armComparison=ts.map(t=>drawPose(t,{...base.p,hybridProfile:null},sim));
const bodyCheck=bodyEffect(bodyComparison,baseline),armCheck=captureEffect(armComparison,baseline);
const attempts=[];let chosen=null;
function evaluate(p){const c=samplePlan(p),effect=footEffect(baseline,c.fine);return {...p,audit:c.audit,motion:c.motion,effect,initialContactFailures:c.initialContactFailures,fineFailures:c.fineFailures,shotBox:c.shotBox};}
for(const footProfile of FOOT_PROFILES){if(footProfile.id==='reference')continue;const c=evaluate({...base.p,footProfile}),pass=baselinePass&&bodyCheck.pass&&armCheck.pass&&valid(c)&&c.effect.pass;
 attempts.push({profile:footProfile,pass,audit:c.audit,motion:c.motion,effect:c.effect,initialContactFailures:c.initialContactFailures,fineFailures:c.fineFailures});if(pass){chosen=c;break;}}
const hybridPass=!!chosen;if(!chosen)chosen=evaluate({...base.p,footProfile:FOOT_PROFILES.at(-1)});
const camera=new T.PerspectiveCamera(35,W/H,.02,80),label=document.createElement('div');Object.assign(label.style,{position:'fixed',bottom:'4%',left:0,right:0,textAlign:'center',color:'#e8f4ff',font:`600 ${Math.round(W*.024)}px sans-serif`});document.body.appendChild(label);
window.characterMetadata={version:'3.14.16',mode,duration:DURATION,plan:chosen,physics:sim.report,baseline:{version:'3.14.14',mode,pass:baselinePass,audit:baselineAudit,motion:baselineMotion,calibrationAttempts,bodyCheck,armCheck},hybridMotion:{applied:hybridPass,passed:hybridPass,profile:chosen.footProfile.id,bodyProfile:chosen.bodyProfile.id,armProfile:chosen.hybridProfile.id,effect:chosen.effect,attempts,sources:[captures.pusher.metadata,captures.receiver.metadata],visualApprovalRequired:true},naturalMotion:{applied:chosen.naturalProfile?.id!=='reference',passed:chosen.audit.pass&&!chosen.motion.reviewFlags.length},limitations:'Stage 3: source receiver ankle trajectories in pelvis-relative coordinates modulate only the two existing swing-foot IK targets after contact. Source amplitudes normalized, bounded target offsets; planted targets, contact, physics, camera and upper body controls unchanged. This is not a full lower-body retarget, foot-roll or force-driven balance simulation. Source action and phase windows heuristic. Both receiver feet must show actual >=5mm swing displacement relative to baseline, at least eight active samples, <1mm planted/contact deviation. Reference fallback is not hybrid success. Mode-specific recalibration for light and medium; strong reference retained. Actual native mesh sampled checks, not continuous collision. Visual approval required.'};
const shotBox=new T.Box3(V(...chosen.shotBox[0]),V(...chosen.shotBox[1]));
const focus=shotBox.getCenter(V()),back=V(8,.8,2.4).normalize(),right=V().crossVectors(V(0,1,0),back).normalize(),up=V().crossVectors(back,right).normalize();
const corners=[];for(const x of [shotBox.min.x,shotBox.max.x])for(const y of [shotBox.min.y,shotBox.max.y])for(const z of [shotBox.min.z,shotBox.max.z]){const v=V(x,y,z).sub(focus);corners.push([v.dot(right),v.dot(up),v.dot(back)]);}
let envelope=[-Infinity,-Infinity,-Infinity,-Infinity];
for(const t of ts){drawPose(t,chosen,sim);for(const a of actors)for(const p of a.bodyParts)for(const v of p.points){envelope=envelopePoint(envelope,[v.dot(right),v.dot(up),v.dot(back)],W/H,35);}}
const distance=envelopeDistance(envelope,[focus.dot(right),focus.dot(up),focus.dot(back)],W/H,35)+.08;
camera.position.copy(focus).addScaledVector(back,distance);camera.lookAt(focus);camera.updateMatrixWorld(true);
window.characterMetadata.previewCamera={fixed:true,distance,focus:focus.toArray(),marginX:.90,marginY:.79,method:"sampled vertex envelope",fullSequenceBounds:chosen.shotBox};
window.renderAt=t=>{const s=drawPose(t,chosen,sim);let maxNdcX=0,maxNdcY=0;for(const a of actors)for(const p of a.bodyParts)for(const v of p.points){const n=v.clone().project(camera);maxNdcX=Math.max(maxNdcX,Math.abs(n.x));maxNdcY=Math.max(maxNdcY,Math.abs(n.y));}s.framing={maxNdcX,maxNdcY,pass:maxNdcX<=.95&&maxNdcY<=.95};label.textContent=s.tag.toUpperCase()+(s.failures.length?' | REVIEW':'');renderer.render(scene,camera);return s;};window.renderAt(0);window.sceneReady=true;
