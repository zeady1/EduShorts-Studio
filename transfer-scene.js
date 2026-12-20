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
import {transferState,handContact,TRANSFER_DURATION} from './transfer.mjs';
import {approachDirection,stagedAnchor,carryAnchor,pathScore,comparePaths} from './transfer-path.mjs';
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

// Left adapter has independent actual native skin, rest axes, fit, and IK.
function makeLeftAdapter(){
const hand=other;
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
const mirrored=solution.map((v,i)=>i<12&&i%3!==2||i===13?-v:v);
const leftLimits=[...Array.from({length:4},()=>[[-1.65,1.65],[-1.65,1.65],[-.55,.55]]).flat(),[-.15,.65],[-1.65,1.65],[-.65,.65],[radius/width,radius/width]];
const leftSteps=[...Array.from({length:4},()=>[.30,.30,.16]).flat(),.085,.12,.085,0];
function fitMeasure(x,path=false){pose(x);capture();const m=measure(anchor(basis(),x),radius);m.crossings=newCrossings(digitIntersections());if(path){m.pathCrossings=0;for(let i=1;i<10;i++){pose(x.slice(0,12).map(v=>v*i/10));capture();m.pathCrossings+=newCrossings(digitIntersections());}}return m;}
const seeds=[mirrored,solution.slice(),largeGrip.slice(),largeGrip.map((v,i)=>i<12&&i%3!==2||i===13?-v:v)];
for(const delta of [-.18,.18]){const a=mirrored.slice();a[12]+=delta;a[14]+=delta;seeds.push(a);}
const fits=seeds.map(x=>{const f=refineWrap(x,leftLimits,leftSteps,y=>fitMeasure(y),18);f.m=fitMeasure(f.x,true);f.pass=accepted(f.m);f.score=wrapLoss(f.m);return f;});
fits.sort((a,b)=>Number(b.pass)-Number(a.pass)||Number(handContact(b.m))-Number(handContact(a.m))||a.score-b.score);const best=fits[0],x=best.x;
pose(zero);const baseUpper=hand.upper.quaternion.clone(),baseUpperWorld=rot(hand.upper),baseLowerWorld=rot(hand.forearm),shoulder=pos(hand.upper),elbow=pos(hand.forearm),upperDir=elbow.clone().sub(shoulder).normalize(),l1=shoulder.distanceTo(elbow);
const park=anchor(basis(),x),virtualDir=park.clone().sub(elbow).normalize(),l2=park.distanceTo(elbow);const parkPole=elbow.clone().sub(shoulder).normalize();
function at(target,grip,pole,roll){hand.upper.quaternion.copy(baseUpper);pose(x.slice(0,12).map(v=>v*grip));const e=solveElbow(shoulder.toArray(),target.toArray(),l1,l2,pole.toArray());if(!e)return null;setWorldQ(hand.upper,Q().setFromUnitVectors(upperDir,V(...e).sub(shoulder).normalize()).multiply(baseUpperWorld.clone()));const v=target.clone().sub(pos(hand.forearm)).normalize();setWorldQ(hand.forearm,Q().setFromAxisAngle(v,roll).multiply(Q().setFromUnitVectors(virtualDir,v)).multiply(baseLowerWorld.clone()));for(const m of skins)m.skeleton.update();capture();return anchor(basis(),x);}
function reset(){hand.upper.quaternion.copy(baseUpper);pose(zero);}
function metrics(c){capture();const m=measure(c,radius);m.crossings=newCrossings(digitIntersections());m.pathCrossings=best.m.pathCrossings;return m;}
return {at,reset,metrics,park,parkPole,shoulder,l1,l2,fit:best,triangles:parts.reduce((s,p)=>s+p.tris.length,0)};
}
const left=makeLeftAdapter();left.reset();
const rightMetrics=c=>{capture();const m=measure(c,radius);m.crossings=newCrossings(digitIntersections());m.pathCrossings=referenceFit.pathCrossings;return m;};
const rightCarry=targetFor(plan,timeline(5));const leftOut=outward.clone().negate();
const rPole=V(0,-1,0).addScaledVector(outward,.65),lPole=V(0,-1,0).addScaledVector(leftOut,.65);
// Region membership from actual skin weights; non-coplanar triangle crossings.
function skinWeight(p,i,predicate){const g=p.m.geometry,si=g.attributes.skinIndex,sw=g.attributes.skinWeight;if(!p.m.isSkinnedMesh||!si||!sw)return predicate(p.m)?1:0;let w=0;for(let j=0;j<4;j++)if(predicate(p.m.skeleton.bones[si.array[i*si.itemSize+j]]))w+=sw.array[i*sw.itemSize+j];return w;}
function region(predicate){const out=[];for(const p of bodyParts){const labels=p.points.map((_,i)=>skinWeight(p,i,predicate)>=.45);for(let i=0;i+2<p.idx.length;i+=3){const ids=[p.idx[i],p.idx[i+1],p.idx[i+2]];if(ids.filter(j=>labels[j]).length>=2)out.push({p,ids});}}return out;}
const rightRegion=region(b=>desc(b,hand.upper)),leftRegion=region(b=>desc(b,other.upper));if(!rightRegion.length||!leftRegion.length)throw Error('Missing bilateral native arm skin');
function crossArms(){const make=r=>r.map(({p,ids})=>{const pts=ids.map(i=>p.points[i]);return {pts,box:new T.Box3().setFromPoints(pts)};});const a=make(rightRegion),b=make(leftRegion),ba=new T.Box3().makeEmpty(),bb=new T.Box3().makeEmpty();for(const x of a)ba.union(x.box);for(const x of b)bb.union(x.box);if(!ba.intersectsBox(bb))return false;for(const x of a)for(const y of b)if(x.box.intersectsBox(y.box)&&(crosses(x.pts,y.pts)||crosses(y.pts,x.pts)))return true;return false;}
const mix=(a,b,t)=>a.clone().lerp(b,t);
// Use a low, side-specific right resting target instead of returning the
// released hand to its high pickup pose. Left rest remains the native park.
const rightPark=shoulder.clone().addScaledVector(outward,.31).add(V(0,-.55,.27));
const rp0=V(0,-1,0).addScaledVector(outward,.35); // low idle elbow, not overhead
const fromArray=a=>V(...a);
function handTarget(park,c,dir,u,p){return fromArray(stagedAnchor(park.toArray(),c.toArray(),dir.toArray(),u,p.clearance,p.arch));}
function poseTransfer(t,p){const st=transferState(t);let c,r,l,rt,lt;
 if(t<5){const old=timeline(t);rt=targetFor(plan,old);r=armAt(rt,old.grip,plan.pole,plan.roll);left.reset();l=null;c=old.held?(r||rt):V(...support.positions[Math.min(support.positions.length-1,Math.floor(t/DT))]);}
 else {c=fromArray(carryAnchor(rightCarry.toArray(),p.c.toArray(),st.centre,p.carryArc));if(st.leftAway)c=mix(c,p.leftCarry,st.leftAway);
 rt=handTarget(p.rPark||rightPark,c,p.rDir||outward,st.right,p);lt=handTarget(left.park,c,p.lDir||leftOut,st.left,p);
 const rp=mix(rp0,mix(plan.pole,p.rPole,st.centre),st.right),lp=mix(left.parkPole,p.lPole,st.left);
 r=armAt(rt,st.rGrip,rp,p.rRoll*st.right*st.centre);if(st.left===0){left.reset();l=null;}else l=left.at(lt,st.lGrip,lp,p.lRoll*st.left);}
 const b=fullMetrics(c,plan.boxes),rm=rightMetrics(c),lm=left.metrics(c),crossing=crossArms();const rError=r?r.distanceTo(rt):Infinity,lError=lt&&st.left>0?(l?l.distanceTo(lt):Infinity):0;const failures=[];const rContact=handContact(rm),lContact=handContact(lm),rStrict=accepted(rm),lStrict=accepted(lm);
 if(!r||!Number.isFinite(lError)||rError>.002||lError>.002)failures.push('arm target unreachable or endpoint error');if(crossing)failures.push('inter-arm skin crossing');if(rm.crossings||lm.crossings)failures.push('new digit skin crossing');if(b.bodyDepth>.003||rm.depth>.003||lm.depth>.003)failures.push('ball/skin penetration > 3 mm');if(b.hitNames.length)failures.push('body/table intersection');if(b.floorDepth>.003)failures.push('body/floor penetration');if(Math.max(...plan.boxes.map(p=>radius-p.b.distanceToPoint(c)))>.003)failures.push('ball/table penetration');
 if((st.owner==='R'||st.owner==='both')&&!rContact)failures.push('right contact insufficient');if((st.owner==='L'||st.owner==='both')&&!lContact)failures.push('left contact insufficient');if((st.owner==='R'||st.owner==='both')&&!rStrict)failures.push('right enclosure QA');if((st.owner==='L'||st.owner==='both')&&!lStrict)failures.push('left enclosure QA');
 return {t,tag:st.tag,owner:st.owner,c,rContact,lContact,rStrict,lStrict,right:rm,left:lm,rError:Number.isFinite(rError)?rError:null,lError:Number.isFinite(lError)?lError:null,bodyDepth:b.bodyDepth,interArmCrossing:crossing,failures};}
// Screen each arm independently before pairing. This expands the elbow/roll
// search without doing thousands of expensive complete mesh-pair tests.
const mid=shoulder.clone().add(left.shoulder).multiplyScalar(.5);
const poleOptions=side=>[V(0,-1,0).addScaledVector(side,.3),V(0,-1,0).addScaledVector(side,1.3),side.clone().add(V(0,-.25,0)),side.clone().add(V(0,-.55,.75))];
const rolls=Array.from({length:12},(_,i)=>-Math.PI+i*Math.PI/6);
function armOptions(c,isRight){const side=isRight?outward:leftOut,opts=[];for(const pole of poleOptions(side))for(const roll of rolls){const result=isRight?armAt(c,1,pole,roll):left.at(c,1,pole,roll);if(!result||result.distanceTo(c)>.002)continue;const m=isRight?rightMetrics(c):left.metrics(c);if(!handContact(m))continue;const radial=V(...m.normals[4]);const facing=radial.dot(side);const dir=fromArray(approachDirection(radial.toArray(),side.toArray(),.7));opts.push({pole,roll,dir,facing,score:-facing+.07*Math.abs(roll)});}return opts.sort((a,b)=>a.score-b.score).slice(0,9);}
const trials=[];let screened=0;for(const dy of [-.20,-.34,-.47,-.57])for(const z of [.46,.56,.66,.76]){
 const c=mid.clone().add(V(0,dy,z));const leftCarry=c.clone().addScaledVector(leftOut,.16).add(V(0,-.10,0));
 const right=armOptions(c,true),leftOpts=armOptions(c,false);for(const a of right)for(const b of leftOpts){screened++;const p={c,leftCarry,rRoll:a.roll,lRoll:b.roll,rPole:a.pole,lPole:b.pole,rDir:a.dir,lDir:b.dir,rPark:rightPark,clearance:.22,arch:.09,carryArc:.12};const m=poseTransfer(9.25,p);const audit=pathScore([m]);trials.push({...p,audit,tie:a.score+b.score});}}
// Keep geometrically viable dual poses ahead of all other candidates; preserve
// diversity across centre heights / depths instead of only one local optimum.
trials.sort(comparePaths);if(!trials.length)throw Error('No reachable bilateral grip candidates. Previous versions remain unchanged.');
const shortlist=[],perCentre=new Map();for(const p of trials){const k=p.c.toArray().join(',');if((perCentre.get(k)||0)>=6)continue;perCentre.set(k,(perCentre.get(k)||0)+1);shortlist.push(p);if(shortlist.length>=48)break;}
function assess(p,rate,start=5,end=20){const samples=[];for(let i=Math.round(start*rate);i<=Math.round(end*rate);i++)samples.push(poseTransfer(i/rate,p));return {...p,audit:pathScore(samples,true)};}
const coarse=shortlist.map(p=>assess(p,5)).sort(comparePaths);
// Vary release clearance, curved approach and resting location for the best
// routes, then test the entire movement again. No acceptance based on the
// centre pose alone. All variants use the same ball and native hand fits.
const refined=[];for(const p of coarse.slice(0,12))for(const [clearance,arch,carryArc] of [[.16,.05,.08],[.22,.09,.12],[.28,.15,.18],[.32,.05,.20],[.22,.20,.22]]){
 refined.push(assess({...p,clearance,arch,carryArc},8));}
for(const p of coarse.slice(0,6)){for(const offset of [V(0,-.10,.10),outward.clone().multiplyScalar(.12)]){refined.push(assess({...p,rPark:rightPark.clone().add(offset)},8));}}
refined.sort(comparePaths);
// Fine sampling uses actual skinned geometry at 60 Hz. Try the next route
// automatically when the current route fails. Strict legacy grasp diagnostics
// remain reported independently; they are not silently treated as a pass.
let transferPlan=null,checked=0;for(const p of refined.slice(0,8)){const f=assess(p,60,0,20);checked++;if(!transferPlan||comparePaths(f,transferPlan)<0)transferPlan=f;if(f.audit.pass)break;}
if(!transferPlan)throw Error('No transfer path available');
const camera=new T.PerspectiveCamera(34,W/H,.02,80);const label=document.createElement('div');Object.assign(label.style,{position:'fixed',bottom:'4%',left:0,right:0,textAlign:'center',color:'#e8f4ff',font:`600 ${Math.round(W*.038)}px sans-serif`});document.body.appendChild(label);
window.characterMetadata={version:'3.6.1',duration:TRANSFER_DURATION,diameter,base:'V3.5 preserved; independent stationary test, fixed V3.6 grip fits',rightFit:referenceFit,leftFit:left.fit,plan:{centre:transferPlan.c.toArray(),leftCarry:transferPlan.leftCarry.toArray(),rightPark:transferPlan.rPark.toArray(),rightRoll:transferPlan.rRoll,leftRoll:transferPlan.lRoll,rightPole:transferPlan.rPole.toArray(),leftPole:transferPlan.lPole.toArray(),clearance:transferPlan.clearance,approachArch:transferPlan.arch,carryArc:transferPlan.carryArc,candidates:screened,shortlist:shortlist.length,refined:refined.length,fineChecked:checked,fineSampleRate:60,geometryGate:transferPlan.audit},support:support.report,triangles:{right:rightRegion.length,left:leftRegion.length},limitations:'Stationary bilateral handoff only. 60 Hz sampled mesh checks, not continuous collision detection. Ball trajectory and release are planned, not force driven. Inherited strict grip enclosure remains separately reported. If no valid path is found, diagnostic output is marked REVIEW REQUIRED. No changes to approved locomotion/camera/physics modules.'};
window.renderAt=t=>{const m=poseTransfer(t,transferPlan);ball.position.copy(m.c);const focus=mid.clone();focus.x-=.12;focus.y=1.20;focus.z=.20;camera.position.copy(focus).add(V(-.65,.45,7.8));camera.lookAt(focus);label.textContent=m.tag.toUpperCase()+' | '+m.owner+(transferPlan.audit.pass?'':' | REVIEW');renderer.render(scene,camera);return {...m,c:m.c.toArray()};};
window.renderAt(0);window.sceneReady=true;
