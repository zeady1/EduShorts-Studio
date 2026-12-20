import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {mapNativeHand,curlAngle,clamp,testState,duration} from './adapter-math.mjs';
import {wrappedGrasp as accepted,wrapLoss,refineWrap,enclosure} from './wrap-fit.mjs';
import {flightClearance,rootStep,supportResidual} from './run-support.mjs';
import {simulateBall,DT} from './rapier-contact.mjs';
import {solveElbow, timeline} from './interaction.mjs';
import {largeGrip} from './calibration.mjs';
import {stanceStep,GAIT_HZ} from './gait.mjs';
import {carryTimeline,gaitBlend,runMix,phaseTable,phaseAt,pathAt,armSwing,meanPathSpeed,movingTag,WALK_START,WALK_END,RUN_START,RUN_END,DURATION} from './locomotion.mjs';
import {yawAt,turnTag,turnMode,steeringStep,schedules} from './turning.mjs';
import {bindNativeGait,belongsToLowerLeg} from './gait-binding.mjs';
window.addEventListener('error',e=>window.sceneFailure=e.message);window.addEventListener('unhandledrejection',e=>window.sceneFailure=String(e.reason));
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z), Q=()=>new T.Quaternion();const pos=o=>o.getWorldPosition(V()),rot=o=>o.getWorldQuaternion(Q());
const q=new URLSearchParams(location.search),sizeName='large',diameter=.16,W=+(q.get('w')||540),H=W*16/9;
const steeringMode=turnMode(q.get('turn')||'combined');
const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});renderer.setSize(W,H);renderer.setPixelRatio(1);renderer.toneMapping=T.ACESFilmicToneMapping;renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;document.body.appendChild(renderer.domElement);
const sizeLabel=document.createElement('div');sizeLabel.textContent=`NATIVE HAND | Ø 16 cm`;Object.assign(sizeLabel.style,{position:"fixed",top:"4%",left:"0",right:"0",textAlign:"center",color:"#e8f4ff",font:`600 ${Math.round(W*.045)}px sans-serif`,pointerEvents:"none"});document.body.appendChild(sizeLabel);
const scene=new T.Scene();scene.background=new T.Color(0x1b2638);const pmrem=new T.PMREMGenerator(renderer),room=new RoomEnvironment();scene.environment=pmrem.fromScene(room,.06).texture;room.dispose();pmrem.dispose();
scene.add(new T.HemisphereLight(0xe9f5ff,0x6e6259,2));for(const [x,y,z,intensity] of [[3,5,4,3],[-4,1,-3,2]]){const l=new T.DirectionalLight(0xffffff,intensity);l.position.set(x,y,z);if(x===3){l.castShadow=true;l.shadow.mapSize.set(1024,1024);Object.assign(l.shadow.camera,{left:-4,right:4,top:4,bottom:-4,near:.1,far:15});l.shadow.normalBias=.02;}scene.add(l);}
const gltf=await new GLTFLoader().loadAsync('/assets/RobotExpressive.glb');const model=gltf.scene;scene.add(model);model.updateMatrixWorld(true);const bounds=new T.Box3().setFromObject(model),height=bounds.max.y-bounds.min.y;if(!(height>0))throw Error('Invalid model bounds');model.scale.setScalar(2.45/height);model.position.set(-bounds.getCenter(V()).x*model.scale.x,-bounds.min.y*model.scale.y,-bounds.getCenter(V()).z*model.scale.z);model.updateMatrixWorld(true);
const bones=[],skins=[],rest=[];model.traverse(o=>{if(o.isBone){bones.push(o);rest.push([o,o.quaternion.clone()]);}if(o.isSkinnedMesh)skins.push(o);});const hand=mapNativeHand(bones,'R');
// Put the right arm away from the torso for inspection. World direction is derived from both shoulders.
const opposite=bones.find(b=>b.name==='UpperArmL');if(!opposite)throw Error('Missing opposite shoulder');
const outward=pos(hand.upper).sub(pos(opposite));outward.y=0;outward.normalize();if(outward.lengthSq()<.5)throw Error('Degenerate shoulder axis');
function aimBone(b,child,target){model.updateMatrixWorld(true);const current=pos(child).sub(pos(b)).normalize();const delta=Q().setFromUnitVectors(current,target.clone().normalize());const desired=delta.multiply(rot(b));b.quaternion.copy(rot(b.parent).invert().multiply(desired));model.updateMatrixWorld(true);}
aimBone(hand.upper,hand.forearm,outward.clone().add(V(0,-.12,0)));
aimBone(hand.forearm,hand.palms[1],outward.clone().add(V(0,.16,0)));
// Keep the native body and lower the inactive arm out of the way.
const other=mapNativeHand(bones,'L');aimBone(other.upper,other.forearm,outward.clone().multiplyScalar(-.40).add(V(0,-1,0)));aimBone(other.forearm,other.palms[1],outward.clone().multiplyScalar(-.12).add(V(0,-.10,.85)));
const bodyParts=[];model.traverse(m=>{if(m.isMesh&&m.geometry?.attributes.position){m.castShadow=true;m.receiveShadow=true;const g=m.geometry,n=g.attributes.position.count;bodyParts.push({m,points:Array.from({length:n},()=>V()),idx:g.index?.array||Array.from({length:n},(_,i)=>i),bounds:new T.Box3()});}});
function captureBody(){model.updateMatrixWorld(true);for(const m of skins)m.skeleton.update();for(const p of bodyParts){p.bounds.makeEmpty();for(let i=0;i<p.points.length;i++){p.m.getVertexPosition(i,p.points[i]);p.points[i].applyMatrix4(p.m.matrixWorld);p.bounds.expandByPoint(p.points[i]);}}}
captureBody();model.position.y-=Math.min(...bodyParts.map(p=>p.bounds.min.y));model.updateMatrixWorld(true);

const desc=(b,a)=>{for(let n=b;n;n=n.parent)if(n===a)return true;return false;};
const digitFor=b=>hand.fingers.findIndex(f=>desc(b,f.root));const handBone=b=>hand.palms.some(p=>desc(b,p))||digitFor(b)>=0;
const parts=[];for(const m of skins){const g=m.geometry,si=g.attributes.skinIndex,sw=g.attributes.skinWeight;if(!si||!sw)continue;const labels=[];for(let i=0;i<si.count;i++){let sums=[0,0,0,0,0];for(let j=0;j<4;j++){const b=m.skeleton.bones[si.array[i*si.itemSize+j]],w=sw.array[i*sw.itemSize+j];if(handBone(b)){const d=digitFor(b);sums[d<0?4:d]+=w;}}const max=Math.max(...sums);labels.push(max>.25?sums.indexOf(max):-1);}const idx=g.index?.array||Array.from({length:si.count},(_,i)=>i);const tris=[];const ids=new Set();for(let i=0;i+2<idx.length;i+=3){const a=[idx[i],idx[i+1],idx[i+2]],ls=a.map(j=>labels[j]).filter(j=>j>=0);if(ls.length>=2){const counts=Array(5).fill(0);for(const l of ls)counts[l]++;const label=counts.indexOf(Math.max(...counts));tris.push({a,label});a.forEach(j=>ids.add(j));}}if(tris.length)parts.push({m,tris,ids:[...ids],points:new Map([...ids].map(i=>[i,V()]))});}
if(!parts.length)throw Error('No native hand skin triangles found');
const palm0=hand.palms.map(pos).reduce((a,b)=>a.add(b),V()).multiplyScalar(1/3);const finger0=hand.fingers.slice(0,3).map(f=>pos(f.root)).reduce((a,b)=>a.add(b),V()).multiplyScalar(1/3);
const along=finger0.clone().sub(palm0).normalize();let across=pos(hand.fingers[2].root).sub(pos(hand.fingers[0].root));across.addScaledVector(along,-across.dot(along)).normalize();if(across.lengthSq()<.5||along.lengthSq()<.5)throw Error('Degenerate hand basis');const normal=V().crossVectors(along,across).normalize();const baseForearmQ=rot(hand.forearm),axisLocal=pos(hand.palms[1]).sub(pos(hand.forearm)).normalize().applyQuaternion(baseForearmQ.clone().invert());
const restDirs=hand.fingers.map(f=>{const d=pos(f.tip).sub(pos(f.root)).normalize();const flex=V().crossVectors(d,normal).normalize();return {axis:flex.clone().applyQuaternion(rot(f.root).invert()),tipAxis:flex.clone().applyQuaternion(rot(f.tip).invert()),spread:normal.clone().applyQuaternion(rot(f.root).invert())};});
const restForearm=hand.forearm.quaternion.clone();const fingerRest=hand.fingers.map(f=>[f.root.quaternion.clone(),f.tip.quaternion.clone()]);
// Three independently calibrated degrees of freedom per digit: root flex, tip flex, root spread.
function pose(joints,twist=0){hand.forearm.quaternion.copy(restForearm).multiply(Q().setFromAxisAngle(axisLocal,twist));for(let i=0;i<4;i++){const f=hand.fingers[i],d=restDirs[i];f.root.quaternion.copy(fingerRest[i][0]).multiply(Q().setFromAxisAngle(d.spread,joints[i*3+2])).multiply(Q().setFromAxisAngle(d.axis,joints[i*3]));f.tip.quaternion.copy(fingerRest[i][1]).multiply(Q().setFromAxisAngle(d.tipAxis,joints[i*3+1]));}model.updateMatrixWorld(true);for(const s of skins)s.skeleton.update();}
const zero=Array(12).fill(0);
const frameLocal=palm0.clone().applyMatrix4(hand.forearm.matrixWorld.clone().invert()),alongLocal=along.clone().applyQuaternion(baseForearmQ.clone().invert()),acrossLocal=across.clone().applyQuaternion(baseForearmQ.clone().invert()),normalLocal=normal.clone().applyQuaternion(baseForearmQ.clone().invert());
function basis(){const r=rot(hand.forearm);return {p:hand.forearm.localToWorld(frameLocal.clone()),a:alongLocal.clone().applyQuaternion(r),b:acrossLocal.clone().applyQuaternion(r),n:normalLocal.clone().applyQuaternion(r)};}
function capture(){for(const p of parts)for(const i of p.ids){p.m.getVertexPosition(i,p.points.get(i));p.points.get(i).applyMatrix4(p.m.matrixWorld);}return parts;}
const tri=new T.Triangle(),closest=V();function measure(center,radius){const gaps=Array(5).fill(Infinity),normals=Array(5).fill(null);for(const p of parts)for(const {a,label} of p.tris){tri.set(...a.map(i=>p.points.get(i)));tri.closestPointToPoint(center,closest);const d=closest.distanceTo(center),g=d-radius;if(g<gaps[label]){gaps[label]=g;normals[label]=d>1e-9?closest.clone().sub(center).divideScalar(d).toArray():null;}}return {gaps,normals,...enclosure(gaps,normals),depth:Math.max(0,...gaps.map(g=>-g)),contacts:gaps.slice(0,4).filter(g=>Math.abs(g)<=.003).length,palmGap:gaps[4]};}
// Fit on actual native triangles using independent angles, translation and radius.
const handLength=Math.max(...hand.fingers.slice(0,3).map(f=>pos(f.tip).distanceTo(palm0)));const width=pos(hand.fingers[0].root).distanceTo(pos(hand.fingers[2].root));if(!(width>.005&&handLength>.005))throw Error('Invalid hand dimensions');
function anchor(b,x){return b.p.clone().addScaledVector(b.a,handLength*x[12]).addScaledVector(b.n,width*x[13]).addScaledVector(b.b,width*x[14]);}
// Same triangle-edge test as V1.1, with AABB pruning and counts for optimization.
const ray=new T.Ray(),hit=V(),dir=V(),t2=new T.Triangle();
function crosses(a,b){t2.set(...b);for(let j=0;j<3;j++){dir.subVectors(a[(j+1)%3],a[j]);const len=dir.length();if(len<1e-8)continue;ray.set(a[j],dir.multiplyScalar(1/len));if(ray.intersectTriangle(t2.a,t2.b,t2.c,false,hit)){const d=hit.distanceTo(a[j]);if(d>1e-5&&d<len-1e-5)return true;}}return false;}
function digitIntersections(){const groups=Array.from({length:4},()=>[]);for(const p of parts)for(const {a,label} of p.tris)if(label<4){const pts=a.map(i=>p.points.get(i));groups[label].push({pts,box:new T.Box3().setFromPoints(pts)});}const pairs=[],counts={};for(let i=0;i<4;i++)for(let j=i+1;j<4;j++){let count=0;for(const a of groups[i])for(const b of groups[j])if(a.box.intersectsBox(b.box)&&(crosses(a.pts,b.pts)||crosses(b.pts,a.pts)))count++;if(count){const key=`${i}:${j}`;pairs.push(key);counts[key]=count;}}return {pairs,counts};}
pose(zero);capture();const baselineResult=digitIntersections(),baseline=baselineResult.pairs;
// Do not exempt new intersections even if the rig has pre-existing rest contacts.
const newCrossings=result=>Object.entries(result.counts).reduce((sum,[k,n])=>sum+Math.max(0,n-(baselineResult.counts[k]||0)),0);
// Freeze the visual V3.4.1 reference. Only the right-hand grip is refitted.
const previousGrip=Object.freeze([0.7589885853632001,-0.5944499370275268,-0.43932932984251194,-0.16834045994537966,0.9422215360230702,-0.48,0.6959116480331996,0.22962113137002954,0.48,-1.269266251831643,1.02336,-0.48,0.21912073372513804,0.9955370629120002,-0.01857472803173325,0.41984929050167263]);
const radius=diameter/2, rf=radius/width;
const limits=[...Array.from({length:4},()=>[[-1.65,1.65],[-1.65,1.65],[-.55,.55]]).flat(),[Math.max(-.15,previousGrip[12]-.25),previousGrip[12]+.25],[previousGrip[13]-.32,previousGrip[13]+.32],[previousGrip[14]-.35,previousGrip[14]+.35],[rf,rf]];
const steps=[...Array.from({length:4},()=>[.30,.30,.16]).flat(),.085,.085,.085,0];
function evaluateGrip(x,path=false){pose(x);capture();const b=basis(),m=measure(anchor(b,x),radius);m.anchorShift=anchor(b,x).distanceTo(anchor(b,previousGrip));m.crossings=newCrossings(digitIntersections());if(path){m.pathCrossings=0;for(let i=1;i<9;i++){pose(x.slice(0,12).map(v=>v*i/9));capture();m.pathCrossings+=newCrossings(digitIntersections());}}return m;}
const seeds=[previousGrip.slice(),largeGrip.slice()];
for(const a of [-.10,.10])for(const b of [-.12,.12]){const x=previousGrip.slice();x[12]+=a;x[14]+=b;seeds.push(x);}
for(const sign of [-1,1]){const x=previousGrip.slice();x[13]+=sign*.10;x[9]+=sign*.25;seeds.push(x);}
for(const sign of [-1,1]){const x=largeGrip.slice();x[0]=sign*.45;x[1]=sign*.55;x[3]=sign*.45;x[4]=sign*.55;seeds.push(x);}
const finishFit=f=>{f.m=evaluateGrip(f.x,true);f.score=wrapLoss(f.m);f.pass=accepted(f.m);return f;};
const fits=seeds.map(x=>finishFit(refineWrap(x,limits,steps,y=>evaluateGrip(y),18)));
fits.push(finishFit({x:previousGrip.slice()}));
fits.sort((a,b)=>Number(b.pass)-Number(a.pass)||a.score-b.score);
const pathFits=fits.slice(0,2).map(f=>finishFit(refineWrap(f.x,limits,steps,y=>evaluateGrip(y,true),10,false)));
const gripCandidates=[...fits,...pathFits].sort((a,b)=>Number(b.pass)-Number(a.pass)||a.score-b.score);
pose(zero);
const baseUpper=hand.upper.quaternion.clone(),baseUpperWorld=rot(hand.upper),baseLowerWorld=rot(hand.forearm);
const shoulder=pos(hand.upper),elbow0=pos(hand.forearm),upperDir=elbow0.clone().sub(shoulder).normalize();
const l1=shoulder.distanceTo(elbow0);let best,solution,reference,referenceFit,l2,virtualDir;
const joints=a=>solution.slice(0,12).map(x=>x*a);
function configureGrip(f){best=f;solution=f.x;hand.upper.quaternion.copy(baseUpper);pose(joints(1));capture();reference=anchor(basis(),solution);referenceFit=measure(reference,radius);referenceFit.anchorShift=reference.distanceTo(anchor(basis(),previousGrip));referenceFit.crossings=newCrossings(digitIntersections());referenceFit.pathCrossings=f.m.pathCrossings;virtualDir=reference.clone().sub(elbow0).normalize();l2=reference.distanceTo(elbow0);}
configureGrip(gripCandidates[0]);
function setWorldQ(b,q){b.quaternion.copy(rot(b.parent).invert().multiply(q));model.updateMatrixWorld(true);}
function armAt(target,grip,pole,roll){
 hand.upper.quaternion.copy(baseUpper);pose(joints(grip));
 const e=solveElbow(shoulder.toArray(),target.toArray(),l1,l2,pole.toArray());if(!e)return null;
 const elbow=V(...e),d=elbow.clone().sub(shoulder).normalize();setWorldQ(hand.upper,Q().setFromUnitVectors(upperDir,d).multiply(baseUpperWorld.clone()));
 const v=target.clone().sub(pos(hand.forearm)).normalize();const q=Q().setFromAxisAngle(v,roll).multiply(Q().setFromUnitVectors(virtualDir,v)).multiply(baseLowerWorld.clone());setWorldQ(hand.forearm,q);
 for(const m of skins)m.skeleton.update();capture();return anchor(basis(),solution);
}
const mat=color=>new T.MeshStandardMaterial({color,roughness:.55,metalness:.04});
const ball=new T.Mesh(new T.SphereGeometry(radius,48,32),mat(0x25cdb2));ball.castShadow=true;ball.receiveShadow=true;scene.add(ball);
const ground=new T.Mesh(new T.PlaneGeometry(100,100),mat(0x3b4f60));ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;scene.add(ground);
function boundsBox(center,dimensions){return new T.Box3().setFromCenterAndSize(center,dimensions);}
function makeTable(place,offset){const top=place.y-radius,w=.34,d=.34;const c=place.clone().add(offset);const boxes=[{name:'table top',b:boundsBox(V(c.x,top-.025,c.z),V(w,.05,d))}];for(const x of [-.135,.135])for(const z of [-.135,.135])boxes.push({name:`leg ${x},${z}`,b:boundsBox(V(c.x+x,(top-.05)/2,c.z+z),V(.045,top-.05,.045))});return boxes;}
const allTri=new T.Triangle(),bodyNear=V();
function fullMetrics(center,boxes){captureBody();let distance=Infinity;const hits=new Set();const shrunk=boxes.map(b=>({name:b.name,b:b.b.clone().expandByScalar(-.003)}));
 for(const p of bodyParts){const near=shrunk.filter(b=>b.b.intersectsBox(p.bounds));const testBall=p.bounds.distanceToPoint(center)<=radius+.01;if(!near.length&&!testBall)continue;
  for(let i=0;i+2<p.idx.length;i+=3){allTri.set(p.points[p.idx[i]],p.points[p.idx[i+1]],p.points[p.idx[i+2]]);if(testBall){allTri.closestPointToPoint(center,bodyNear);distance=Math.min(distance,bodyNear.distanceTo(center));}for(const b of near)if(!hits.has(b.name)&&b.b.intersectsTriangle(allTri))hits.add(b.name);}
 }
 return {bodyDepth:Math.max(0,radius-distance),hitNames:[...hits],floorDepth:Math.max(0,-Math.min(...bodyParts.map(p=>p.bounds.min.y)))};
}
const front=V(0,0,1); // camera and elbow directions are inspected locally, not the production camera
function targetFor(plan,state){return plan.place.clone().addScaledVector(plan.approach,1-state.approach).addScaledVector(plan.lift,state.lift);}
// Check the original pickup/lift trajectory against each new grip candidate.
function evaluatePlan(plan){let score=0,physicalFailures=0,gripFailures=0,failures=0,worst=0;
 for(const t of [0,1,1.25,1.5,1.75,2,2.25,2.5,2.75,2.9,3,3.5,4,4.5,5]){const st=timeline(t),target=targetFor(plan,st),anchorPos=armAt(target,st.grip,plan.pole,plan.roll);if(!anchorPos)return {score:1e6,physicalFailures:1e3,gripFailures:1e3,failures:1e3,worst:0};const c=st.held?anchorPos:plan.place,m=measure(c,radius),err=anchorPos.distanceTo(target);m.crossings=newCrossings(digitIntersections());m.pathCrossings=referenceFit.pathCrossings;
 const b=fullMetrics(c,plan.boxes),d=Math.max(m.depth,b.bodyDepth);worst=Math.max(worst,d);const physical=d>.003||b.hitNames.length>0||b.floorDepth>.003||err>.002||m.crossings>0;const grip=st.held&&!accepted(m);physicalFailures+=Number(physical);gripFailures+=Number(grip);failures+=Number(physical||grip);score+=d*150+b.hitNames.length*3+err*100+b.floorDepth*50;
 }return {score:score+1000*physicalFailures+10*gripFailures,physicalFailures,gripFailures,failures,worst};}
const sideways=V().crossVectors(outward,V(0,1,0)).normalize();
const lockedPlace=V(-1.0286612856473796,1.003318731820992,-0.046083027606749455),lockedApproach=V(0.08000000284140125,0.2,-0.12999999825144534),lockedLift=V(0.11999999999999997,0.38,2.6228319415778694e-09);
const plan={place:lockedPlace,pole:V(0,-1,0).addScaledVector(sideways,.30),roll:0,approach:lockedApproach,lift:lockedLift,boxes:makeTable(lockedPlace,V())};
const planTrials=[];for(const f of gripCandidates){configureGrip(f);const fit=evaluatePlan(plan);planTrials.push({f,fit});}
planTrials.sort((a,b)=>a.fit.physicalFailures-b.fit.physicalFailures||Number(b.f.pass)-Number(a.f.pass)||a.fit.gripFailures-b.fit.gripFailures||a.f.score-b.f.score||a.fit.score-b.fit.score);
const chosen=planTrials[0];if(!chosen||chosen.fit.physicalFailures>=1e3)throw Error('Locked V3.4.1 pickup trajectory unreachable');configureGrip(chosen.f);plan.fit=chosen.fit;
for(const b of plan.boxes){const mesh=new T.Mesh(new T.BoxGeometry(...b.b.getSize(V()).toArray()),mat(b.name==='table top'?0x7898a7:0x435d6f));mesh.position.copy(b.b.getCenter(V()));mesh.castShadow=true;mesh.receiveShadow=true;scene.add(mesh);}
const physicsBoxes=plan.boxes.map(b=>({name:b.name,min:b.b.min.toArray(),max:b.b.max.toArray()}));physicsBoxes.push({name:'floor',min:[-20,-.2,-20],max:[20,0,20]});
const support=simulateBall({start:plan.place.toArray(),radius,boxes:physicsBoxes,seconds:3,bounce:0});const supportEnd=V(...support.report.finalPosition),settleShift=supportEnd.distanceTo(plan.place);
// Bind explicit baked leg tracks; IK foot targets can live outside the leg hierarchy.
const home=model.position.clone(),homeRotation=model.quaternion.clone();const walking=gltf.animations.find(c=>c.name==='Walking'),running=gltf.animations.find(c=>/^running$/i.test(c.name));if(!walking||!running)throw Error('Native Walking/Running clips required. Available: '+gltf.animations.map(c=>c.name).join(', '));
const gaitNodes=[];model.traverse(n=>gaitNodes.push(n));const nativeGait=bindNativeGait(gaitNodes,walking.tracks),runBinding=bindNativeGait(gaitNodes,running.tracks);
// Body translation/rotation are part of the baked native gait. The previous
// partial clip omitted them while using independent foot controls.
const runMap=new Map(running.tracks.map(t=>[t.name,t]));
const bodyNode=gaitNodes.find(n=>n.name==='Body');if(!bodyNode)throw Error('Missing native Body node');
const bodyBindings=['position','quaternion'].map(property=>{const track=walking.tracks.find(t=>t.name==='Body.'+property);if(!track||!runMap.has(track.name))throw Error('Missing native Body '+property+' gait track');return {node:bodyNode,track,property};});
const gaitTracks=[...nativeGait.bindings,...bodyBindings].map(({node,track,property})=>{const run=runMap.get(track.name);if(!run)throw Error('Running clip missing matched track '+track.name);return {node,track,property,rest:node[property].clone(),sample:track.createInterpolant(),runSample:run.createInterpolant(),value:property==='quaternion'?Q():V(),runValue:property==='quaternion'?Q():V()};});
// Retain the native rest ankle-to-shin attachment in the detached foot branch.
// The foot's authored quaternion is retained, only its attachment translation is corrected.
const ankleLinks=nativeGait.legs.map(l=>{if(!l.lower||!l.foot)throw Error('Missing ankle joint');return {leg:l,independent:!desc(l.foot,l.lower),local:l.lower.worldToLocal(pos(l.foot))};});
let maxRawAnkleDrift=0,maxCorrectedAnkleDrift=0;
function connectAnkles(){for(const a of ankleLinks){if(!a.independent)continue;const {lower,foot}=a.leg,desired=lower.localToWorld(a.local.clone());maxRawAnkleDrift=Math.max(maxRawAnkleDrift,pos(foot).distanceTo(desired));foot.position.copy(foot.parent.worldToLocal(desired.clone()));model.updateMatrixWorld(true);maxCorrectedAnkleDrift=Math.max(maxCorrectedAnkleDrift,pos(foot).distanceTo(desired));}}
const cyclePhases=phaseTable(walking.duration,running.duration);
function gaitPose(t){const blend=gaitBlend(t),mix=runMix(t),phase=phaseAt(cyclePhases,t);for(const a of gaitTracks){a.value.fromArray(a.sample.evaluate(phase*walking.duration));a.runValue.fromArray(a.runSample.evaluate(phase*running.duration));if(a.property==='quaternion'){a.value.normalize().slerp(a.runValue.normalize(),mix);a.node.quaternion.copy(a.rest).slerp(a.value,blend);}else{a.value.lerp(a.runValue,mix);a.node.position.copy(a.rest).lerp(a.value,blend);}}model.updateMatrixWorld(true);connectAnkles();for(const m of skins)m.skeleton.update();}
// Skin-weighted lower-leg/foot vertices include foot controls on independent branches.
// The lowest 20% of each side are selected below as sole markers.
const footVertices=nativeGait.legs.map(()=>[]);gaitPose(WALK_START);captureBody();
for(const p of bodyParts){const g=p.m.geometry,si=g.attributes.skinIndex,sw=g.attributes.skinWeight;for(let i=0;i<p.points.length;i++){let weights=[0,0];if(p.m.isSkinnedMesh&&si&&sw){for(let j=0;j<4;j++){const bone=p.m.skeleton.bones[si.array[i*si.itemSize+j]],w=sw.array[i*sw.itemSize+j];for(let k=0;k<2;k++)if(desc(bone,nativeGait.legs[k].foot))weights[k]+=w;}}else for(let k=0;k<2;k++)if(desc(p.m,nativeGait.legs[k].foot))weights[k]=1;
 const k=weights[0]>weights[1]?0:1;if(weights[k]>=.45)footVertices[k].push({p,i,y:p.points[i].y});}}
if(footVertices.some(a=>a.length<3))throw Error('Insufficient native foot surface vertices');
const soles=footVertices.map(a=>{a.sort((x,y)=>x.y-y.y);return a.slice(0,Math.max(3,Math.ceil(a.length*.2)));});
function soleMarkers(){return soles.map(a=>{const c=V();for(const {p,i} of a){const v=p.m.getVertexPosition(i,V()).applyMatrix4(p.m.matrixWorld);c.add(v);}return c.multiplyScalar(1/a.length);});}
function lowestFoot(){let y=Infinity;for(const arr of footVertices)for(const {p,i} of arr)y=Math.min(y,p.m.getVertexPosition(i,V()).applyMatrix4(p.m.matrixWorld).y);return y;}
let runFloor=Infinity;for(let i=0;i<=120;i++){gaitPose(RUN_START+(RUN_END-RUN_START)*i/120);runFloor=Math.min(runFloor,lowestFoot());}gaitPose(WALK_START);
function nativeFlight(t){return flightClearance(lowestFoot(),runFloor,runMix(t),gaitBlend(t));}
// Free left arm: plan a native-bone pose against the actual animated leg skin.
// Keep the approved right-hand grip, arm target, camera and Rapier untouched.
const leftRest=[other.upper.quaternion.clone(),other.forearm.quaternion.clone()];
const leftOut=outward.clone().negate();
function freeArmPose(a){other.upper.quaternion.copy(leftRest[0]);other.forearm.quaternion.copy(leftRest[1]);model.updateMatrixWorld(true);aimBone(other.upper,other.forearm,leftOut.clone().multiplyScalar(a[0]).add(V(0,-1,a[1])));aimBone(other.forearm,other.palms[1],leftOut.clone().multiplyScalar(a[2]).add(V(0,a[3],a[4])));for(const m of skins)m.skeleton.update();}
const isLeftArm=b=>desc(b,other.upper);
const isLeg=b=>nativeGait.legs.some(l=>desc(b,l.upper)||belongsToLowerLeg(b,l));
function skinWeight(p,i,predicate){const g=p.m.geometry,si=g.attributes.skinIndex,sw=g.attributes.skinWeight;if(!p.m.isSkinnedMesh||!si||!sw)return predicate(p.m)?1:0;let w=0;for(let j=0;j<4;j++)if(predicate(p.m.skeleton.bones[si.array[i*si.itemSize+j]]))w+=sw.array[i*sw.itemSize+j];return w;}
function regionTriangles(predicate){const out=[];for(const p of bodyParts){const labels=p.points.map((_,i)=>skinWeight(p,i,predicate)>=.45);for(let i=0;i+2<p.idx.length;i+=3){const ids=[p.idx[i],p.idx[i+1],p.idx[i+2]];if(ids.filter(j=>labels[j]).length>=2)out.push({p,ids});}}return out;}
const leftRegion=regionTriangles(isLeftArm),legRegion=regionTriangles(isLeg);
if(!leftRegion.length||!legRegion.length)throw Error('Missing left arm/leg skin regions for self-contact QA');
function regionGeometry(region){const box=new T.Box3().makeEmpty();const triangles=region.map(({p,ids})=>{const pts=ids.map(i=>p.points[i]);const b=new T.Box3().setFromPoints(pts);box.union(b);return {pts,box:b};});return {box,triangles};}
function leftLegContact(){const a=regionGeometry(leftRegion),b=regionGeometry(legRegion);if(!a.box.intersectsBox(b.box))return {crossing:false,lowestArm:a.box.min.y,lowestLeg:b.box.min.y};for(const x of a.triangles){if(!x.box.intersectsBox(b.box))continue;for(const y of b.triangles)if(x.box.intersectsBox(y.box)&&(crosses(x.pts,y.pts)||crosses(y.pts,x.pts)))return {crossing:true,lowestArm:a.box.min.y,lowestLeg:b.box.min.y};}return {crossing:false,lowestArm:a.box.min.y,lowestLeg:b.box.min.y};}
// Preserve the approved stationary pose, add bounded contra-lateral swing only during locomotion.
const stationaryArm=[.24,0,.12,-.1,.85];
function swingPose(t,candidate){const [l,r]=soleMarkers(),a=armSwing(stationaryArm,t,l.z-r.z,candidate.amplitude,candidate.spread);a[3]+=candidate.raise*gaitBlend(t);freeArmPose(a);}
const freeArmCandidates=[];for(const amplitude of [.32,.18,.09,0])for(const spread of [.25,.50])for(const raise of [.25,.65,1.05])freeArmCandidates.push({amplitude,spread,raise});
// Sample the full walk/run/stop trajectory at 30 Hz; validate every rendered frame again.
const sampleTimes=Array.from({length:Math.round((WALK_END-WALK_START)*30)+1},(_,i)=>WALK_START+i/30);
const freeArmTrials=[];for(const candidate of freeArmCandidates){let crossings=0,lowArm=Infinity;for(const t of sampleTimes){gaitPose(t);swingPose(t,candidate);captureBody();const m=leftLegContact();crossings+=Number(m.crossing);lowArm=Math.min(lowArm,m.lowestArm-m.lowestLeg);}freeArmTrials.push({...candidate,crossings,lowArm,score:crossings*1000+(1-candidate.amplitude)*2+candidate.spread});if(crossings===0&&candidate.amplitude===.32)break;}
freeArmTrials.sort((a,b)=>a.score-b.score);const freeArm=freeArmTrials[0];gaitPose(WALK_START);freeArmPose(stationaryArm);captureBody();
// Root path from weighted sole movement. No artificial constant forward speed or forced pass.
const gaitPath=[[0,0]],turnPath=[[0,0]],gaitSteps=[];let maxTurnResidual=0,maxUncorrectedTurnResidual=0,maxTurnCorrection=0,maxTurnSpeed=0,maxYawRate=0,turnSamples=0;let prev=soleMarkers(),maxStepResidual=0,totalStepResidual=0,maxRootSpeed=0,previous=[0,0],airSteps=0;
for(let i=1;i<=Math.round((WALK_END-WALK_START)*GAIT_HZ);i++){const t=WALK_START+i/GAIT_HZ;gaitPose(t);const now=soleMarkers(),air=nativeFlight(t)>.008,step=rootStep(prev,now,air,previous,1/GAIT_HZ);if(air)airSteps++;
 // Limit abrupt root acceleration, keep actual stance residual visible in QA.
 const delta=step.delta.map((v,k)=>previous[k]+.28*(v-previous[k]));previous=delta;
 const residual=air?0:supportResidual(prev,now,delta,step.weights),last=gaitPath.at(-1);gaitPath.push([last[0]+delta[0],last[1]+delta[1]]);maxStepResidual=Math.max(maxStepResidual,residual);totalStepResidual+=residual;maxRootSpeed=Math.max(maxRootSpeed,Math.hypot(...delta)*GAIT_HZ);gaitSteps.push({delta});
 const yaw0=yawAt(t-1/GAIT_HZ,steeringMode),yaw1=yawAt(t,steeringMode),relative=markers=>markers.map(p=>[p.x-home.x,p.z-home.z]);
 const steering=steeringStep({delta,prev:relative(prev),now:relative(now),weights:step.weights,air,yaw0,yaw1,dt:1/GAIT_HZ});
 const lastTurn=turnPath.at(-1);turnPath.push(lastTurn.map((v,k)=>v+steering.delta[k]));
 maxTurnSpeed=Math.max(maxTurnSpeed,Math.hypot(...steering.delta)*GAIT_HZ);maxYawRate=Math.max(maxYawRate,Math.abs(yaw1-yaw0)*GAIT_HZ);
 if(Math.abs(yaw1-yaw0)>1e-10){turnSamples++;maxTurnResidual=Math.max(maxTurnResidual,steering.residual);maxUncorrectedTurnResidual=Math.max(maxUncorrectedTurnResidual,steering.uncorrectedResidual);maxTurnCorrection=Math.max(maxTurnCorrection,Math.hypot(...steering.correction));}prev=now;}
gaitPose(WALK_START);const walkEnd=gaitPath.at(-1),walkDistance=Math.hypot(...walkEnd),walkPathLength=gaitSteps.reduce((sum,s)=>sum+Math.hypot(...s.delta),0);
const walkMeanSpeed=meanPathSpeed(gaitPath,6.1,7),runMeanSpeed=meanPathSpeed(gaitPath,RUN_START,RUN_END);const gaitPass=walkDistance>=.6&&walkDistance<=35&&walkEnd[1]>.35&&maxRootSpeed<6&&maxStepResidual<.025&&runMeanSpeed>walkMeanSpeed*1.10&&airSteps>0&&maxCorrectedAnkleDrift<.002;
// Ground references stay fixed in world space to reveal real root translation.
for(let i=0;i<turnPath.length;i+=30){const [x,z]=turnPath[i];const marker=new T.Mesh(new T.BoxGeometry(.10,.002,.10),mat(0x7891a0));marker.position.set(home.x+x,.002,home.z+z);scene.add(marker);}
const turnPlan={mode:steeringMode,schedule:schedules[steeringMode],finalYawDegrees:yawAt(WALK_END,steeringMode)*180/Math.PI,turnSamples,maxYawRate,maxTurnSpeed,maxTurnResidual,maxUncorrectedTurnResidual,maxTurnCorrection,displacement:turnPath.at(-1),pathLength:turnPath.slice(1).reduce((a,p,i)=>a+Math.hypot(p[0]-turnPath[i][0],p[1]-turnPath[i][1]),0)};
turnPlan.pass=turnSamples>0&&maxTurnResidual<.025&&maxTurnSpeed<6&&maxYawRate<3;
const camera=new T.PerspectiveCamera(34,W/H,.02,80);const facing=front.clone();if(Math.abs(outward.dot(facing))>.7)facing.copy(sideways);const handView=outward.clone().multiplyScalar(.58).addScaledVector(facing,1).add(V(0,.16,0)).normalize();
const wholeFocus=V().copy(plan.place).multiplyScalar(.38);wholeFocus.y=1.23;const label2=document.createElement('div');Object.assign(label2.style,{position:'fixed',bottom:'4%',left:0,right:0,textAlign:'center',color:'#e8f4ff',font:`600 ${Math.round(W*.042)}px sans-serif`});document.body.appendChild(label2);
window.characterMetadata={version:"3.5",turn:turnPlan,native:true,sizeName,diameter,bones:bones.length,handTriangles:parts.reduce((s,p)=>s+p.tris.length,0),referenceFit,calibration:{pass:accepted(referenceFit),x:solution,radius,source:'V3.4.1 locked reference; local contact enclosure fit',pathCrossings:best.m.pathCrossings,starts:seeds.length,anchorShift:referenceFit.anchorShift,candidateFits:gripCandidates.length,opposition:{palmDot:referenceFit.palmDot,thumbDot:referenceFit.thumbDot}},armLengths:[l1,l2],plan:{lockedToV341:true,candidates:planTrials.length,finalists:planTrials.filter(a=>a.fit.physicalFailures===0).length,fit:plan.fit,place:plan.place.toArray(),approach:plan.approach.toArray(),lift:plan.lift.toArray(),roll:plan.roll},support:support.report,settleShift,gait:{pass:gaitPass,clip:walking.name,clipDuration:walking.duration,runClip:running.name,runClipDuration:running.duration,walkMeanSpeed,runMeanSpeed,tracks:gaitTracks.map(x=>x.track.name),legMapping:nativeGait.legs.map(l=>({side:l.side,upper:l.upper?.name,lower:l.lower?.name,foot:l.foot?.name,footParent:l.foot?.parent?.name})),footCandidateVertices:footVertices.map(x=>x.length),soleVertices:soles.map(x=>x.length),walkDistance,walkPathLength,displacement:walkEnd,maxRootSpeed,maxWeightedSoleStepResidual:maxStepResidual,totalWeightedSoleResidual:totalStepResidual,rate:GAIT_HZ,airSteps,runFloor,maxRawAnkleDrift,maxCorrectedAnkleDrift},freeArm:{pose:stationaryArm,swingAmplitude:freeArm.amplitude,spread:freeArm.spread,raise:freeArm.raise,searchCrossings:freeArm.crossings,lowestArmAboveLeg:freeArm.lowArm,candidates:freeArmTrials.length,poseSamples:sampleTimes.length,leftTriangles:leftRegion.length,legTriangles:legRegion.length},limitations:'Phase C2 steering: V3.4.2 grip and local locomotion preserved; world yaw, curved root and bounded stance compensation added. Local tracking camera keeps fixed world view offset. Turning is procedural, not native turn clips or full foot IK. Contact opposition is geometric, not force closure. Existing gait QA remains unchanged. No force-driven grip, physical flight solver, or complete self collision. Ankle attachment error measures bone pivot linkage, not full mesh seam. Stance residual and triangle checks are sampled. Local inspection camera only.'};
window.renderAt=t=>{const st=carryTimeline(t);model.position.copy(home);model.quaternion.copy(homeRotation);model.updateMatrixWorld(true);gaitPose(WALK_START);freeArmPose(stationaryArm);const target=targetFor(plan,st),anchorPos=armAt(target,st.grip,plan.pole,plan.roll);if(!anchorPos)throw Error('Unreachable target at '+t);
 const [dx,dz]=pathAt(turnPath,t),yaw=yawAt(t,steeringMode),turning=turnTag(t,steeringMode);const parentBefore=hand.upper.parent.matrixWorld.clone().invert();let floorShift=0,flight=0;if(t>=WALK_START){gaitPose(t);swingPose(t,freeArm);captureBody();flight=nativeFlight(t);floorShift=flight-lowestFoot();model.position.copy(home).add(V(dx,floorShift,dz));model.quaternion.copy(Q().setFromAxisAngle(V(0,1,0),yaw)).multiply(homeRotation);model.updateMatrixWorld(true);for(const m of skins)m.skeleton.update();capture();}
 const actualAnchor=anchor(basis(),solution),expectedAnchor=target.clone().applyMatrix4(parentBefore).applyMatrix4(hand.upper.parent.matrixWorld);const c=st.held?actualAnchor:V(...support.positions[Math.min(support.positions.length-1,Math.floor(t/DT))]);ball.position.copy(c);const m=measure(c,radius),collisions=digitIntersections(),newPairs=collisions.pairs.filter(k=>collisions.counts[k]>(baselineResult.counts[k]||0));m.crossings=newCrossings(collisions);m.pathCrossings=referenceFit.pathCrossings;const b=fullMetrics(c,plan.boxes),err=actualAnchor.distanceTo(expectedAnchor),supportGap=st.held?0:Math.abs(c.y-radius-(plan.place.y-radius)),ballFurnitureDepth=Math.max(0,...plan.boxes.map(p=>radius-p.b.distanceToPoint(c)));const failures=[];
 if(m.depth>.003||b.bodyDepth>.003)failures.push('ball/native skin penetration > 3 mm');if(st.held&&!accepted(m))failures.push('grip contact insufficient');if(newPairs.length)failures.push('digit skin intersection: '+newPairs.join(','));if(b.hitNames.length)failures.push('body/furniture intersection: '+b.hitNames.join(','));if(err>.002)failures.push('arm endpoint error > 2 mm');if(b.floorDepth>.003)failures.push('body/floor penetration');if(ballFurnitureDepth>.003)failures.push('ball/table penetration');if(supportGap>.003||settleShift>.003||!support.report.pass)failures.push('Rapier table support QA');if(movingTag(st.tag)&&!gaitPass)failures.push('native gait path or sole residual QA');
 const armLeg=leftLegContact();if(movingTag(st.tag)&&freeArm.amplitude===0)failures.push('no safe dynamic free arm swing found');if(armLeg.crossing)failures.push('left arm/leg skin intersection');const footFloorGap=Math.min(...footVertices.flatMap(a=>a.map(({p,i})=>p.points[i].y)));const lowestBodyParts=bodyParts.filter(p=>p.bounds.min.y<.002).map(p=>p.m.name);if(t>=WALK_START&&Math.abs(footFloorGap-flight)>.003)failures.push('foot clearance differs from planned stance/flight');if(st.held&&referenceFit.pathCrossings>0)failures.push('grip calibration path intersection');
 const focus=wholeFocus.clone().sub(home).applyAxisAngle(V(0,1,0),yaw).add(home).add(V(dx,floorShift*.5,dz));camera.position.copy(focus).addScaledVector(handView,7.8);camera.lookAt(focus);label2.textContent=(turning||st.tag).toUpperCase();renderer.render(scene,camera);return {t,tag:st.tag,turning,yawDegrees:yaw*180/Math.PI,held:st.held,depth:m.depth,contacts:m.contacts,palmGap:m.palmGap,gaps:m.gaps,palmDot:m.palmDot,thumbDot:m.thumbDot,gripPass:st.held?accepted(m):null,bodyDepth:b.bodyDepth,hitNames:b.hitNames,floorDepth:b.floorDepth,ballFurnitureDepth,supportGap,endpointError:err,newDigitIntersections:newPairs,footFloorGap,flight,armLeg,lowestBodyParts,root:[dx,dz],failures};};
window.renderAt(0);window.sceneReady=true;if(!q.has('render')){const start=performance.now();function tick(){window.renderAt((performance.now()-start)/1000%DURATION);requestAnimationFrame(tick);}requestAnimationFrame(tick);}
