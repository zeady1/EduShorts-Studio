import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {mapNativeHand} from './adapter-math.mjs';
import {solveElbow} from './interaction.mjs';
import {clone} from 'three/addons/utils/SkeletonUtils.js';
import {boundedReach} from './push-reach.mjs';
import {motionAudit} from './reaction-continuity-v3148.mjs';
import {DURATION,sideState,fallAudit,LIMITS,profiles,compareSide} from './fall-side-v3171.mjs';
import {bodyCandidates,bodyRank,selectBodies,armCandidates,fitScore} from './fall-clearance-v3151.mjs';
import {simulateFall} from './fall-physics-v315.mjs';
window.addEventListener('error',e=>window.sceneFailure=e.message);window.addEventListener('unhandledrejection',e=>window.sceneFailure=String(e.reason));
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z), Q=()=>new T.Quaternion();const pos=o=>o.getWorldPosition(V()),rot=o=>o.getWorldQuaternion(Q());
const q=new URLSearchParams(location.search),mode='left',W=+(q.get('w')||540),H=+(q.get('h')||Math.round(W*9/16));
const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});renderer.setSize(W,H);renderer.setPixelRatio(1);renderer.toneMapping=T.ACESFilmicToneMapping;renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;document.body.appendChild(renderer.domElement);
const sizeLabel=document.createElement('div');sizeLabel.textContent=`LEFT SIDE FALL   /   V3.18 ALPHA`;Object.assign(sizeLabel.style,{position:"fixed",top:"5%",left:"4%",textAlign:"left",padding:"0.5em 0.85em",background:"#122337",borderLeft:"0.25em solid #5ce1d7",letterSpacing:"0.09em",color:"#e8f4ff",font:`600 ${Math.round(W*.014)}px sans-serif`,pointerEvents:"none"});document.body.appendChild(sizeLabel);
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
const spine=bones.find(b=>desc(hand.upper,b)&&desc(other.upper,b)&&legs.every(l=>!desc(l.upper,b)))||null;
const baselineNodes=nodes.filter(b=>b.isBone||legs.some(l=>l.foot===b||l.lower===b||l.upper===b)).map(b=>({b,p:b.position.clone(),q:b.quaternion.clone()}));
const legLength=Math.min(...legs.map(l=>l.l1+l.l2));
function reset(){group.position.set(0,0,0);group.rotation.set(0,0,0);group.updateMatrixWorld(true);model.position.copy(home);model.quaternion.copy(homeQ);for(const {b,p,q} of baselineNodes){b.position.copy(p);b.quaternion.copy(q);}model.updateMatrixWorld(true);}
function weight(p,i,predicate){const g=p.m.geometry,si=g.attributes.skinIndex,sw=g.attributes.skinWeight;if(!p.m.isSkinnedMesh||!si||!sw)return predicate(p.m)?1:0;let w=0;for(let j=0;j<4;j++)if(predicate(p.m.skeleton.bones[si.array[i*si.itemSize+j]]))w+=sw.array[i*sw.itemSize+j];return w;}
function region(predicate){const out=[];for(const p of bodyParts){const labels=p.points.map((_,i)=>weight(p,i,predicate)>=.45);for(let i=0;i+2<p.idx.length;i+=3){const ids=[p.idx[i],p.idx[i+1],p.idx[i+2]];if(ids.filter(j=>labels[j]).length>=2)out.push({p,ids});}}return out;}
const legPred=(n,l)=>desc(n,l.upper)||desc(n,l.foot),armPred=(n,h)=>desc(n,h.upper);
const regions={skull:region(n=>desc(n,bones.find(b=>b.name==='Head'))),chest:region(n=>/^Torso/.test(n.name)||n.name==='Abdomen'||n.name==='Hips'||n.name==='Body'),palm:region(n=>hand.palms.some(p=>desc(n,p))||hand.fingers.some(f=>desc(n,f.root))),torso:region(n=>!armPred(n,hand)&&!armPred(n,other)&&!legs.some(l=>legPred(n,l))),rightDistal:region(n=>desc(n,hand.forearm)),leftDistal:region(n=>desc(n,other.forearm)),right:region(n=>armPred(n,hand)),left:region(n=>armPred(n,other)),legL:region(n=>legPred(n,legs[0])),legR:region(n=>legPred(n,legs[1]))};if(Object.values(regions).some(a=>!a.length))throw Error('Missing native skin regions');
function regionGeometry(r){const box=new T.Box3().makeEmpty(),tris=r.map(({p,ids})=>{const pts=ids.map(i=>p.points[i]),b=new T.Box3().setFromPoints(pts);box.union(b);return {pts,b};});return {box,tris};}
function intersects(a,b){if(!a.box.intersectsBox(b.box))return false;for(const x of a.tris){if(!x.b.intersectsBox(b.box))continue;for(const y of b.tris)if(x.b.intersectsBox(y.b)&&(crosses(x.pts,y.pts)||crosses(y.pts,x.pts)))return true;}return false;}
captureBody();const feet=legs.map(l=>{const vs=[];for(const p of bodyParts)for(let i=0;i<p.points.length;i++)if(weight(p,i,n=>desc(n,l.foot))>=.45)vs.push({p,i,ref:p.points[i].clone()});if(vs.length<3)throw Error('Missing native foot vertices');return vs;});
const footBox=new T.Box3().setFromPoints(feet.flat().map(x=>x.ref));const floorBox={name:'floor',min:[-20,-.2,-20],max:[20,0,20]};
function balanceProxy(){const h=pos(legs[0].upper).add(pos(legs[1].upper)).multiplyScalar(.5),s=pos(hand.upper).add(pos(other.upper)).multiplyScalar(.5),p=h.multiplyScalar(.65).addScaledVector(s,.35);return Math.hypot(Math.max(0,footBox.min.x-p.x,p.x-footBox.max.x),Math.max(0,footBox.min.z-p.z,p.z-footBox.max.z));}

const park=hand.palms.map(pos).reduce((a,b)=>a.add(b),V()).multiplyScalar(1/3),shoulder=pos(hand.upper),elbow=pos(hand.forearm),armL1=shoulder.distanceTo(elbow),armL2=elbow.distanceTo(park),armU=elbow.clone().sub(shoulder).normalize(),armV=park.clone().sub(elbow).normalize(),upperQ=rot(hand.upper),lowerQ=rot(hand.forearm);
const fingerDir=pos(hand.fingers[1].tip).sub(pos(hand.fingers[1].root)).normalize(),across=pos(hand.fingers[2].root).sub(pos(hand.fingers[0].root)).normalize(),palmNormal=V().crossVectors(fingerDir,across).normalize().applyQuaternion(lowerQ.clone().invert());
const anchorLocal=hand.forearm.worldToLocal(park.clone());
const parkAxis=park.clone().sub(shoulder).normalize(),parkPole=elbow.clone().sub(shoulder);parkPole.addScaledVector(parkAxis,-parkPole.dot(parkAxis));if(parkPole.lengthSq()<1e-8)parkPole.copy(outward);parkPole.normalize();

// The rearmost sole vertex stays pinned in world coordinates during toe lift.
const heels=feet.map(vs=>{const low=Math.min(...vs.map(v=>v.ref.y));return vs.filter(v=>v.ref.y<=low+.0001).sort((a,b)=>a.ref.z-b.ref.z)[0]});
const toes=feet.map(vs=>[...vs].sort((a,b)=>b.ref.z-a.ref.z)[0]);
const rollPoint=(v,i,r)=>v.clone().sub(heels[i].ref).applyQuaternion(r).add(heels[i].ref);
function poseBody(shift,drop,pitch,offsets=[0,0],lifts=[0,0],sideShift=0,stableKnee=0,body=null){reset();const delta=Q().setFromAxisAngle(V(1,0,0),-pitch);if(body&&body.weight>1e-8){const yaw=body.yaw+(spine?0:.55*body.spineYaw),roll=body.roll+(spine?0:.45*body.spineRoll);delta.premultiply(Q().setFromEuler(new T.Euler(body.pitch,yaw,roll,'YXZ')));}model.quaternion.copy(delta.clone().multiply(homeQ));model.position.copy(hip).sub(hip.clone().sub(home).applyQuaternion(delta)).add(V(sideShift,-drop,shift));model.updateMatrixWorld(true);let ankleError=0,unreachable=false;const rocks=legs.map((_,i)=>Q().setFromAxisAngle(V(1,0,0),-(body?.toeAngles?.[i]||0)));const targets=legs.map((l,i)=>rollPoint(l.c,i,rocks[i]).add(V(0,lifts[i],offsets[i])));for(let i=0;i<2;i++){const l=legs[i],a=pos(l.upper),target=targets[i],restAxis=l.c.clone().sub(l.a).normalize(),pole=l.b.clone().sub(l.a);pole.addScaledVector(restAxis,-pole.dot(restAxis));const wanted=front.clone().add(V(0,(body?.flex||0)*2,0)).addScaledVector(l.side==='R'?outward:leftOut,.22).normalize();if(pole.length()<.001)pole.copy(wanted);else pole.normalize().lerp(wanted,Math.min(1,(Math.abs(shift)+Math.abs(drop)+Math.abs(pitch)+Math.abs(offsets[i])+lifts[i])*8));pole.normalize();if(stableKnee){const axis=target.clone().sub(a).normalize(),restPole=l.b.clone().sub(l.a);restPole.addScaledVector(restAxis,-restPole.dot(restAxis));if(restPole.length()<.001)restPole.copy(wanted).addScaledVector(restAxis,-wanted.dot(restAxis));restPole.normalize().applyQuaternion(Q().setFromUnitVectors(restAxis,axis));const preferred=wanted.clone().addScaledVector(axis,-wanted.dot(axis));if(preferred.length()>.001){preferred.normalize();const w=stableKnee===2?.30*Math.max(0,restPole.dot(preferred)):0;restPole.lerp(preferred,w).normalize();}pole.copy(restPole);}let e=(a.distanceTo(l.a)<1e-8&&target.distanceTo(l.c)<1e-8)?l.b.toArray():solveElbow(a.toArray(),target.toArray(),l.l1,l.l2,pole.toArray());if(!e){unreachable=true;const safe=boundedReach(a.toArray(),target.toArray(),l.l1,l.l2,pole.toArray(),.001);e=safe.elbow;}const k=V(...e),u=k.clone().sub(a),v=target.clone().sub(k);setWorldQ(l.upper,Q().setFromUnitVectors(l.u,u.normalize()).multiply(l.upperQ.clone()));setWorldQ(l.lower,Q().setFromUnitVectors(l.v,v.normalize()).multiply(l.lowerQ.clone()));const expected=l.lower.localToWorld(l.ankleLocal.clone());ankleError=Math.max(ankleError,expected.distanceTo(target));if(l.independent){l.foot.position.copy(l.foot.parent.worldToLocal(expected));model.updateMatrixWorld(true);}setWorldQ(l.foot,rocks[i].clone().multiply(l.footQ));ankleError=Math.max(ankleError,pos(l.foot).distanceTo(target));}
if(spine&&body&&body.weight>1e-8){setWorldQ(spine,Q().setFromEuler(new T.Euler(0,body.spineYaw,body.spineRoll,'YXZ')).multiply(rot(spine)));}return {ankleError,unreachable,targets,rocks};}
// Capture true native hand skin, excluding the forearm. Fixed planted targets
// are calibrated using sampled skin vertices, not artificial hand spheres.
const specs=[[hand,outward],[other,leftOut]].map(([h,side])=>{const anchor=h.palms.map(pos).reduce((a,b)=>a.add(b),V()).multiplyScalar(1/3),a=pos(h.upper),e=pos(h.forearm),finger=pos(h.fingers[1].tip).sub(pos(h.fingers[1].root)).normalize(),across=pos(h.fingers[2].root).sub(pos(h.fingers[0].root)).normalize();const vs=[];for(const p of bodyParts)for(let i=0;i<p.points.length;i++)if(weight(p,i,n=>h.palms.some(b=>desc(n,b))||h.fingers.some(f=>desc(n,f.root)))>=.45)vs.push({p,i});if(vs.length<3)throw Error('Missing native hand surface');return {h,side,anchorLocal:h.forearm.worldToLocal(anchor.clone()),l1:a.distanceTo(e),l2:e.distanceTo(anchor),normal:V().crossVectors(finger,across).normalize().applyQuaternion(rot(h.forearm).invert()),upperRest:h.upper.quaternion.clone(),lowerRest:h.forearm.quaternion.clone(),vs};});
const bodySupportVertices=[];for(const p of bodyParts)for(let i=0;i<p.points.length;i++)if(weight(p,i,n=>armPred(n,hand)||armPred(n,other))<.45)bodySupportVertices.push({p,i});
if(!bodySupportVertices.length)throw Error('No body support vertices');
function screenBody(p){let depth=0,ankleError=0,unreachable=false;for(let i=0;i<=16;i++){const u=i/16,b=poseBody(p.shift*u,p.drop*u,p.pitch*u,[0,0],[0,0],0,p.stableKnee);captureBody();for(const v of bodySupportVertices)depth=Math.max(depth,-v.p.points[v.i].y);ankleError=Math.max(ankleError,b.ankleError);unreachable||=b.unreachable;}return {...p,depth,ankleError,unreachable};}
function floorDiagnostic(){const out=[];for(const p of bodyParts){if(p.bounds.min.y>=-.001)continue;let i=0;for(let j=1;j<p.points.length;j++)if(p.points[j].y<p.points[i].y)i=j;const g=p.m.geometry,si=g.attributes.skinIndex,sw=g.attributes.skinWeight;let bone=null;if(p.m.isSkinnedMesh&&si&&sw){let k=0;for(let j=1;j<4;j++)if(sw.array[i*sw.itemSize+j]>sw.array[i*sw.itemSize+k])k=j;bone=p.m.skeleton.bones[si.array[i*si.itemSize+k]]?.name||null;}out.push({mesh:p.m.name,bone,vertex:i,depth:-p.points[i].y,position:p.points[i].toArray()});}return out.sort((a,b)=>b.depth-a.depth);}
const headBone=bones.find(b=>b.name==='Head');if(!headBone)throw Error('Missing head joint');const headVertices=[];for(const p of bodyParts)for(let i=0;i<p.points.length;i++)if(weight(p,i,n=>desc(n,headBone))>=.45)headVertices.push({p,i});if(headVertices.length<3)throw Error('Missing native head surface');
const handAnchor=s=>s.h.forearm.localToWorld(s.anchorLocal.clone());
function armSolve(s,target,reach,plan,rollRef=null){const {h,side}=s;h.upper.quaternion.copy(s.upperRest);h.forearm.quaternion.copy(s.lowerRest);model.updateMatrixWorld(true);const a=pos(h.upper),el=pos(h.forearm),park=handAnchor(s),u=el.clone().sub(a).normalize(),v=park.clone().sub(el).normalize(),q1=rot(h.upper),q2=rot(h.forearm);if(reach<1e-8)return {error:0,roll:0};const goal=park.clone().lerp(target,reach).add(V(0,plan.arcY*Math.sin(Math.PI*reach),0)).addScaledVector(side,(plan.sideArc||0)*Math.sin(Math.PI*reach));const axis=park.clone().sub(a).normalize(),pole=el.clone().sub(a);pole.addScaledVector(axis,-pole.dot(axis));if(pole.lengthSq()<1e-7)pole.copy(side);pole.normalize();const desired=side.clone().multiplyScalar(plan.elbowOut).add(V(0,-.35,.80)).normalize();pole.lerp(desired,reach).normalize();const safe=boundedReach(a.toArray(),goal.toArray(),s.l1,s.l2,pole.toArray(),.002);setWorldQ(h.upper,Q().setFromUnitVectors(u,V(...safe.elbow).sub(a).normalize()).multiply(q1));const endDir=V(...safe.end).sub(pos(h.forearm)).normalize(),base=Q().setFromUnitVectors(v,endDir).multiply(q2);let roll=rollRef;if(!Number.isFinite(roll)){const n=s.normal.clone().applyQuaternion(base),want=V(0,s.side.x>0?1:-1,0);n.addScaledVector(endDir,-n.dot(endDir));want.addScaledVector(endDir,-want.dot(endDir));roll=0;if(n.lengthSq()>1e-7&&want.lengthSq()>1e-7){n.normalize();want.normalize();roll=Math.atan2(endDir.dot(V().crossVectors(n,want)),n.dot(want));}roll+=plan.rollBias;if(roll>Math.PI)roll-=2*Math.PI;if(roll< -Math.PI)roll+=2*Math.PI;}
setWorldQ(h.forearm,Q().setFromAxisAngle(endDir,roll*reach).multiply(base));return {error:handAnchor(s).distanceTo(goal),roll};}
function handStats(s){const pts=s.vs.map(({p,i})=>p.points[i]),gap=Math.min(...pts.map(v=>v.y)),unique=new Set(pts.filter(v=>v.y>=-LIMITS.floor&&v.y<=LIMITS.handGap).map(v=>v.toArray().map(x=>Math.round(x*1000)).join(',')));return {gap,count:unique.size,points:pts};}
function calibrate(p){poseBody(p.shift,p.drop,p.pitch,[0,0],[0,0],0,p.stableKnee);const targets=[],rolls=[],fits=[];for(const s of specs){const a=pos(s.h.upper),x=a.x+s.side.x*p.spread,z=a.z-p.lead;let best=null;function evaluate(y){const target=V(x,y,z),r=armSolve(s,target,1,p);captureBody();const h=handStats(s),score=fitScore(h.gap,h.count,r.error);const a={y,target:target.toArray(),roll:r.roll,gap:h.gap,count:h.count,error:r.error,score};if(!best||a.score<best.score)best=a;return a;}
let prev=evaluate(.015);for(let i=1;i<=12;i++){const next=evaluate(.015+i*.047);if((prev.gap-.002)*(next.gap-.002)<=0){let lo=prev,hi=next;for(let j=0;j<11;j++){const m=evaluate((lo.y+hi.y)/2);if((lo.gap-.002)*(m.gap-.002)<=0)hi=m;else lo=m;}}prev=next;}targets.push(best.target);rolls.push(best.roll);fits.push(best);armSolve(s,V(...best.target),1,p,best.roll);}return {...p,targets,rolls,fits};}
const mount=new T.Mesh(new T.CylinderGeometry(.079,.089,1,24),new T.MeshStandardMaterial({color:0x5b8fa4,metalness:.35,roughness:.46}));
mount.castShadow=true;scene.add(mount);

// Right-side roll is a new kinematic experiment. Rotate the complete rig (including detached native foot nodes), not just its torso.
const fallSign=Math.sign(outward.x); if(!fallSign)throw Error('Cannot resolve character right side');
const pivot=feet[0].filter(v=>v.ref.y<.012).sort((a,b)=>fallSign*(a.ref.x-b.ref.x))[0]?.ref.clone();if(!pivot)throw Error('Missing left sole pivot');
const neck=bones.find(b=>b.name==='Neck');
const torsoParts=bodyParts.filter(p=>p.m.name.startsWith('Torso'));if(!torsoParts.length)throw Error('Missing torso mesh');
const initialFeet=legs.map(l=>l.c.clone());
function pose(t,p,sim){
 const st=sideState(t,p,sim);reset();const R=Q().setFromAxisAngle(V(0,0,1),fallSign*st.roll);
 // Local leg rotation precedes whole-character rotation, so both feet travel with the body; preserve ankle linkage.
 let ankleError=0;const expectedFeet=[];
 for(let i=0;i<2;i++){
  const l=legs[i],a=pos(l.upper);const lift=(i===0?p.legIn:p.legIn*.55)*st.amount;
  const kneeFlex=(i===0?p.knee:p.knee*.75)*st.flex;
  const upperDelta=Q().setFromEuler(new T.Euler(-.40*kneeFlex,0,fallSign*lift,'ZXY'));
  const lowerDelta=upperDelta.clone().multiply(Q().setFromAxisAngle(V(1,0,0),kneeFlex));
  setWorldQ(l.upper,upperDelta.clone().multiply(l.upperQ));
  setWorldQ(l.lower,lowerDelta.clone().multiply(l.lowerQ));
  const expected=l.lower.localToWorld(l.ankleLocal.clone());
  if(l.independent){l.foot.position.copy(l.foot.parent.worldToLocal(expected.clone()));model.updateMatrixWorld(true);}
  setWorldQ(l.foot,lowerDelta.clone().multiply(l.footQ));expectedFeet.push(expected.clone());
 }
 // Arms sweep forward, with the falling-side arm lifted out of the body's support surface.
 for(let i=0;i<2;i++){
  const spec=specs[i],h=spec.h,side=spec.side;
  const r=i===1? p.rightArm:p.leftArm;
  const blend=st.reach;
  const d1=pos(h.forearm).sub(pos(h.upper)).normalize().lerp(V(fallSign*r[0],r[1],r[2]).normalize(),blend).normalize();
  aimBone(h.upper,h.forearm,d1);
  const d2=pos(h.palms[1]).sub(pos(h.forearm)).normalize().lerp(V(fallSign*r[3],r[4],r[5]).normalize(),blend).normalize();
  aimBone(h.forearm,h.palms[1],d2);
 }
 const seat=pos(neck);
 // Helmet is wider than the torso. Retain an articulated neck mount, with finite local lift and counter-roll.
 neck.position.copy(neck.parent.worldToLocal(seat.clone().add(V(fallSign*p.neckLift*st.amount,.088,0))));model.updateMatrixWorld(true);
 setWorldQ(neck,Q().setFromAxisAngle(V(0,0,1),-fallSign*p.neckTuck*st.amount).multiply(rot(neck)));
 const headLocal=pos(headBone);
 // Rotate around the falling-side sole contact. Global support height is derived from actual mesh vertices.
 group.quaternion.copy(R);group.position.copy(pivot.clone().sub(pivot.clone().applyQuaternion(R)));group.updateMatrixWorld(true);captureBody();
 const minY=Math.min(...bodyParts.map(part=>part.bounds.min.y));const correction=-minY;group.position.y+=correction;group.updateMatrixWorld(true);captureBody();
 const seatWorld=seat.clone().applyMatrix4(group.matrixWorld),headWorld=headLocal.clone().applyMatrix4(group.matrixWorld),axisMount=headWorld.clone().sub(seatWorld);
 mount.position.copy(seatWorld).addScaledVector(axisMount,.5);mount.quaternion.setFromUnitVectors(V(0,1,0),axisMount.clone().normalize());mount.scale.y=axisMount.length()+.035;mount.updateMatrixWorld(true);
 // Audit real skin and native ankle linkage, including the independently parented feet.
 for(let i=0;i<2;i++)ankleError=Math.max(ankleError,pos(legs[i].foot).distanceTo(expectedFeet[i].clone().applyMatrix4(group.matrixWorld)));
 const hs=specs.map(handStats),floorDepth=Math.max(0,...bodyParts.map(part=>-part.bounds.min.y));
 const headClearance=Math.min(...headVertices.map(({p,i})=>p.points[i].y));const sideGap=Math.min(...torsoParts.map(part=>part.bounds.min.y));
 const geo=Object.fromEntries(Object.entries(regions).map(([k,r])=>[k,regionGeometry(r)]));const selfHits=[['skull','chest'],['rightDistal','torso'],['leftDistal','torso'],['right','legL'],['right','legR'],['left','legL'],['left','legR'],['right','left'],['legL','legR']].filter(([a,b])=>intersects(geo[a],geo[b])).map(x=>x.join('/'));
 const footGaps=feet.map(f=>Math.min(...f.map(({p,i})=>p.points[i].y)));
 const footTravel=legs.map((l,i)=>pos(l.foot).distanceTo(initialFeet[i]));
 const legAngles=legs.map((l,i)=>{const u=pos(l.lower).sub(pos(l.upper)).normalize();const ref=l.u.clone().applyQuaternion(R);return Math.acos(T.MathUtils.clamp(u.dot(ref),-1,1));});
 const legSpan=legs.map(l=>pos(l.upper).distanceTo(pos(l.foot))/(l.l1+l.l2));
 const support=bodyParts.flatMap(part=>part.points.filter(v=>v.y<=LIMITS.handGap));const box=new T.Box3().setFromPoints(support);
 const c=pos(legs[0].upper).add(pos(legs[1].upper)).multiplyScalar(.325).addScaledVector(pos(hand.upper).add(pos(other.upper)),.175);const balanceOffset=Math.hypot(Math.max(0,box.min.x-c.x,c.x-box.max.x),Math.max(0,box.min.z-c.z,c.z-box.max.z));
 const mountMin=Math.min(...Array.from({length:mount.geometry.attributes.position.count},(_,i)=>V().fromBufferAttribute(mount.geometry.attributes.position,i).applyMatrix4(mount.matrixWorld).y));
 const failures=[];if(floorDepth>LIMITS.floor||mountMin< -LIMITS.floor)failures.push('floor penetration');if(headClearance<LIMITS.head)failures.push('head clearance');if(ankleError>LIMITS.ankle)failures.push('native ankle linkage');if(selfHits.length)failures.push('skin crossing '+selfHits.join(','));if(!support.length)failures.push('no ground support');if(st.landed&&(sideGap>LIMITS.handGap||sideGap< -LIMITS.floor))failures.push('left torso not on ground');if(st.landed&&footTravel.some(v=>v<.20))failures.push('leg did not travel with body');if(st.landed&&legSpan.some(v=>v<.91))failures.push('legs not extended in side landing');if(st.stable&&balanceOffset>LIMITS.balance)failures.push('stable support balance');
 const landmarks=[hand.upper,hand.forearm,hand.palms[1],other.upper,other.forearm,other.palms[1],...legs.flatMap(l=>[l.upper,l.lower,l.foot]),neck,headBone].map(b=>({id:b.name,position:pos(b).toArray(),rotation:rot(b).toArray()}));
 const shotBounds=bodyParts.reduce((b,p)=>b.union(p.bounds),new T.Box3().makeEmpty());
 return {...st,failures,floorDepth,headClearance,sideGap,footGaps,footTravel,legAngles,legSpan,ankleError,balanceOffset,handGaps:hs.map(h=>h.gap),handContacts:hs.map(h=>h.count),supportCount:support.length,mountMin,selfHits,landmarks,correction,shotBounds:[shotBounds.min.toArray(),shotBounds.max.toArray()]};
}
return {pose,bodyParts};}
const ground=new T.Mesh(new T.PlaneGeometry(100,100),new T.MeshStandardMaterial({color:0x192634,roughness:.7}));ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;scene.add(ground);
const actor=makeActor(0),sim=simulateFall();if(!sim.report.pass)throw Error('Rapier gravity proxy failed '+JSON.stringify(sim.report));
function assess(p,rate){const samples=Array.from({length:Math.round(DURATION*rate)+1},(_,i)=>actor.pose(i/rate,p,sim));const audit=fallAudit(samples),motion=motionAudit(samples);return {...p,audit,motion,firstFailures:samples.filter(s=>s.failures.length).slice(0,12).map(s=>({t:s.t,tag:s.tag,failures:s.failures,floorDepth:s.floorDepth,floorParts:s.floorParts,sideGap:s.sideGap,headClearance:s.headClearance,footTravel:s.footTravel,selfHits:s.selfHits}))};}

const plans=profiles(),screen=[];
for(const p of plans){const samples=[0,.9,1.4,1.8,2.2,2.5,3.0,3.7,4.4,5.3,6.1,7.3,8].map(t=>actor.pose(t,p,sim));screen.push({...p,audit:fallAudit(samples,false),motion:motionAudit(samples)});}
screen.sort(compareSide);const attempts=[];let selected=null;
for(const p of screen.slice(0,12)){const a=assess(p,120);attempts.push(a);if(a.audit.pass&&a.motion.valid&&!a.motion.reviewFlags.length&&!a.motion.warningEvents){selected=a;break;}}
selected ||= attempts.sort(compareSide)[0];
console.log('Fall calibration',JSON.stringify({candidateCount:plans.length,audit:selected.audit,motion:selected.motion,firstFailures:selected.firstFailures}));
const camera=new T.PerspectiveCamera(35,W/H,.02,80),envelope=new T.Box3().makeEmpty();for(let i=0;i<=DURATION*12;i++){const s=actor.pose(i/12,selected,sim);envelope.union(new T.Box3(V(...s.shotBounds[0]),V(...s.shotBounds[1])));}const focus=envelope.getCenter(V()),view=V(.45,.65,1.8).normalize(),corners=[];for(const x of [envelope.min.x,envelope.max.x])for(const y of [envelope.min.y,envelope.max.y])for(const z of [envelope.min.z,envelope.max.z])corners.push(V(x,y,z));let distance=2;for(let i=0;i<80;i++){camera.position.copy(focus).addScaledVector(view,distance);camera.lookAt(focus);camera.updateMatrixWorld(true);if(corners.every(v=>{const q=v.clone().project(camera);return Math.abs(q.x)<.87&&Math.abs(q.y)<.84&&Math.abs(q.z)<1;}))break;distance+=.15;}
// Fit actual skin projections at 24 Hz without touching Camera Engine V2.
const projected=[];
for(let j=0;j<=DURATION*24;j++){actor.pose(j/24,selected,sim);for(const part of actor.bodyParts)for(let k=0;k<part.points.length;k+=4)projected.push(part.points[k].clone());}
for(let n=0;n<42;n++){
 const next=distance-.055;camera.position.copy(focus).addScaledVector(view,next);camera.updateMatrixWorld(true);
 if(!projected.every(p=>{const q=p.clone().project(camera);return Math.abs(q.x)<.81&&Math.abs(q.y)<.78&&Math.abs(q.z)<1;}))break;
 distance=next;
}
camera.position.copy(focus).addScaledVector(view,distance);camera.updateMatrixWorld(true);projected.length=0;
const label=document.createElement('div');Object.assign(label.style,{position:'fixed',bottom:'5%',left:'4%',padding:'0.45em 0.85em',background:'#122337',letterSpacing:'0.1em',color:'#e8f4ff',font:`600 ${Math.round(W*.016)}px sans-serif`});document.body.appendChild(label);

window.characterMetadata={version:'3.18-alpha',mode:'left',duration:DURATION,physics:sim.report,plan:selected,candidateCount:plans.length,fineAttempts:attempts.map(({id,audit,motion,firstFailures})=>({id,audit,motion,firstFailures})),previewCamera:{distance,focus:focus.toArray()},limitations:'Independent mirrored left-side kinematic candidate from V3.17.1. Ragdoll is a separate proxy benchmark; not yet mapped to this skin. Whole rig rotates about sole and actual skin support height; native leg linkage and collision checks. Prescribed kinematic roll and assisted reverse recovery, not articulated dynamics, not a validated human fall or force-driven hand brace. Camera Engine V2 unchanged; diagnostic camera only.'};
window.renderAt=t=>{const s=actor.pose(t,selected,sim);let maxX=0,maxY=0,valid=true;for(const part of actor.bodyParts)for(const v of part.points){const p=v.clone().project(camera);maxX=Math.max(maxX,Math.abs(p.x));maxY=Math.max(maxY,Math.abs(p.y));if(![p.x,p.y,p.z].every(Number.isFinite)||Math.abs(p.z)>1)valid=false;}s.framing={pass:valid&&maxX<=.9&&maxY<=.86,maxNdcX:maxX,maxNdcY:maxY};label.textContent=s.tag.toUpperCase()+(selected.audit.pass?'':' | REVIEW');renderer.render(scene,camera);return s;};window.renderAt(0);window.sceneReady=true;
