import fs from 'node:fs';
const window={addEventListener(){}};const document={createElement:()=>({style:{}}),body:{appendChild(){}}};const location={search:"?mode=handshake"};
import * as T from '../.vite-v319/deps/three.js';
import {GLTFLoader} from '../.vite-v319/deps/three_addons_loaders_GLTFLoader__js.js';
import {clone} from '../.vite-v319/deps/three_addons_utils_SkeletonUtils__js.js';
import {mapNativeHand} from '../adapter-math.mjs';
import {boundedReach} from '../push-reach.mjs';
import {enclosure,wrappedGrasp as accepted} from '../wrap-fit.mjs';
import {handContact} from '../transfer.mjs';
import {projectedRoll,handshakeReach,orientationBlend,orientationOK} from '../handshake-orientation.mjs';
import {contactSchedule,contactRank,compareContact} from '../handshake-contact.mjs';
import {partnerState,ballPath,partnerAudit,comparePartner,DURATION} from '../partner-motion.mjs';
window.addEventListener('error',e=>window.sceneFailure=e.message);window.addEventListener('unhandledrejection',e=>window.sceneFailure=String(e.reason));
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z), Q=()=>new T.Quaternion();const pos=o=>o.getWorldPosition(V()),rot=o=>o.getWorldQuaternion(Q());
const q=new URLSearchParams(location.search),mode=q.get('mode')==='handoff'?'handoff':'handshake',W=+(q.get('w')||540),H=W*16/9;
const renderer={render(){}};
const sizeLabel=document.createElement('div');sizeLabel.textContent=mode==='handshake'?'TWO CHARACTERS | HANDSHAKE':'TWO CHARACTERS | HANDOFF';Object.assign(sizeLabel.style,{position:"fixed",top:"4%",left:"0",right:"0",textAlign:"center",color:"#e8f4ff",font:`600 ${Math.round(W*.045)}px sans-serif`,pointerEvents:"none"});document.body.appendChild(sizeLabel);
const scene=new T.Scene();scene.background=new T.Color(0x1b2638);
scene.add(new T.HemisphereLight(0xe9f5ff,0x6e6259,2));for(const [x,y,z,intensity] of [[3,5,4,3],[-4,1,-3,2]]){const l=new T.DirectionalLight(0xffffff,intensity);l.position.set(x,y,z);if(x===3){l.castShadow=true;l.shadow.mapSize.set(1024,1024);Object.assign(l.shadow.camera,{left:-4,right:4,top:4,bottom:-4,near:.1,far:15});l.shadow.normalBias=.02;}scene.add(l);}
const rightFit=[0.8653258343626465,-0.7802911187402232,-0.55,0.3340798802112,0.12181193230336634,-0.2341761869327203,0.5129195684334266,0.20539105965260832,0.3445813174800165,-1.1457578648775641,1.32336,-0.425485408580115,0.18714098235257123,0.9850892582270243,0.18799937607803774,0.41984929050167263];
const gltf=await new GLTFLoader().parseAsync(Uint8Array.from(fs.readFileSync(new URL('../assets/RobotExpressive.glb',import.meta.url))).buffer,'');
const template=gltf.scene;template.updateMatrixWorld(true);const bounds=new T.Box3().setFromObject(template),height=bounds.max.y-bounds.min.y;if(!(height>0))throw Error('Invalid model bounds');
const mat=color=>new T.MeshStandardMaterial({color,roughness:.65});const ground=new T.Mesh(new T.PlaneGeometry(100,100),mat(0x3b4f60));ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;scene.add(ground);
const ball=new T.Mesh(new T.SphereGeometry(.08,48,32),mat(0xffcf45));ball.visible=mode==='handoff';ball.castShadow=true;scene.add(ball);
function makeActor(index){
 const model=clone(template),group=new T.Group();scene.add(group);group.add(model);group.rotation.y=index?Math.PI:0;model.scale.setScalar(2.45/height);model.position.set(-bounds.getCenter(V()).x*model.scale.x,-bounds.min.y*model.scale.y,-bounds.getCenter(V()).z*model.scale.z);model.updateWorldMatrix(true,true);
 model.traverse(m=>{if(m.isMesh){const tint=original=>{const c=original.clone();if(c.color)c.color.lerp(new T.Color(index?0xffa54b:0x55bde9),.48);return c;};m.material=Array.isArray(m.material)?m.material.map(tint):tint(m.material);}});
const bones=[],skins=[],rest=[];model.traverse(o=>{if(o.isBone){bones.push(o);rest.push([o,o.quaternion.clone()]);}if(o.isSkinnedMesh)skins.push(o);});const hand=mapNativeHand(bones,'R');
// Put the right arm away from the torso for inspection. World direction is derived from both shoulders.
const opposite=bones.find(b=>b.name==='UpperArmL');if(!opposite)throw Error('Missing opposite shoulder');
const outward=pos(hand.upper).sub(pos(opposite));outward.y=0;outward.normalize();if(outward.lengthSq()<.5)throw Error('Degenerate shoulder axis');
function aimBone(b,child,target){model.updateMatrixWorld(true);const current=pos(child).sub(pos(b)).normalize();const delta=Q().setFromUnitVectors(current,target.clone().normalize());const desired=delta.multiply(rot(b));b.quaternion.copy(rot(b.parent).invert().multiply(desired));model.updateMatrixWorld(true);}
aimBone(hand.upper,hand.forearm,outward.clone().add(V(0,-.12,0)));
aimBone(hand.forearm,hand.palms[1],outward.clone().add(V(0,.16,0)));
// Keep the native body and lower the inactive arm out of the way.
const other=mapNativeHand(bones,'L');aimBone(other.upper,other.forearm,outward.clone().multiplyScalar(-.40).add(V(0,-1,0)));aimBone(other.forearm,other.palms[1],outward.clone().multiplyScalar(-.12).add(V(0,-.10,.85)));
aimBone(hand.upper,hand.forearm,outward.clone().multiplyScalar(.45).add(V(0,-1,0)));aimBone(hand.forearm,hand.palms[1],outward.clone().multiplyScalar(.20).add(V(0,-.9,.25)));
aimBone(other.upper,other.forearm,outward.clone().multiplyScalar(-.45).add(V(0,-1,0)));aimBone(other.forearm,other.palms[1],outward.clone().multiplyScalar(-.20).add(V(0,-.9,.25)));
if(mode==='handshake'){
 const front=V(0,0,index?-1:1);
 for(const [h,sign] of [[hand,1],[other,-1]]){
  aimBone(h.upper,h.forearm,outward.clone().multiplyScalar(sign*.55).add(V(0,-1,0)));
  aimBone(h.forearm,h.palms[1],outward.clone().multiplyScalar(sign*.32).add(V(0,-1,0)).addScaledVector(front,.10));
 }
}
const bodyParts=[];model.traverse(m=>{if(m.isMesh&&m.geometry?.attributes.position){m.castShadow=true;m.receiveShadow=true;const g=m.geometry,n=g.attributes.position.count;bodyParts.push({m,points:Array.from({length:n},()=>V()),idx:g.index?.array||Array.from({length:n},(_,i)=>i),bounds:new T.Box3()});}});
function captureBody(){model.updateMatrixWorld(true);for(const m of skins)m.skeleton.update();for(const p of bodyParts){p.bounds.makeEmpty();for(let i=0;i<p.points.length;i++){p.m.getVertexPosition(i,p.points[i]);p.points[i].applyMatrix4(p.m.matrixWorld);p.bounds.expandByPoint(p.points[i]);}}}
captureBody();model.position.y-=Math.min(...bodyParts.map(p=>p.bounds.min.y));model.updateMatrixWorld(true);

const desc=(b,a)=>{for(let n=b;n;n=n.parent)if(n===a)return true;return false;};
function region(predicate){const out=[];for(const p of bodyParts){const g=p.m.geometry,si=g.attributes.skinIndex,sw=g.attributes.skinWeight;const labels=p.points.map((_,i)=>{if(!p.m.isSkinnedMesh||!si||!sw)return predicate(p.m);let w=0;for(let j=0;j<4;j++)if(predicate(p.m.skeleton.bones[si.array[i*si.itemSize+j]]))w+=sw.array[i*sw.itemSize+j];return w>=.55;});for(let i=0;i+2<p.idx.length;i+=3){const ids=[p.idx[i],p.idx[i+1],p.idx[i+2]];if(ids.every(j=>labels[j]))out.push({p,ids});}}return out;}
const legsPred=n=>{for(let b=n;b;b=b.parent)if(/^(UpperLeg|LowerLeg|Foot)[LR]$/.test(b.name))return true;return false;};
const bodyPred=n=>!desc(n,hand.upper)&&!desc(n,other.upper);
const regions=mode==='handshake'?{right:region(n=>desc(n,hand.upper)),left:region(n=>desc(n,other.upper)),rightDistal:region(n=>desc(n,hand.forearm)),leftDistal:region(n=>desc(n,other.forearm)),body:region(bodyPred),legs:region(legsPred)}:null;
if(regions&&Object.values(regions).some(r=>!r.length))throw Error('Missing native self-collision skin regions');
function setWorldQ(b,q){b.quaternion.copy(rot(b.parent).invert().multiply(q));model.updateMatrixWorld(true);}
function adapter(hand,fit){
const digitFor=b=>hand.fingers.findIndex(f=>desc(b,f.root));const handBone=b=>hand.palms.some(p=>desc(b,p))||digitFor(b)>=0;
const parts=[];for(const m of skins){const g=m.geometry,si=g.attributes.skinIndex,sw=g.attributes.skinWeight;if(!si||!sw)continue;const labels=[];for(let i=0;i<si.count;i++){let sums=[0,0,0,0,0];for(let j=0;j<4;j++){const b=m.skeleton.bones[si.array[i*si.itemSize+j]],w=sw.array[i*sw.itemSize+j];if(handBone(b)){const d=digitFor(b);sums[d<0?4:d]+=w;}}const max=Math.max(...sums);labels.push(max>.25?sums.indexOf(max):-1);}const idx=g.index?.array||Array.from({length:si.count},(_,i)=>i);const tris=[];const ids=new Set();for(let i=0;i+2<idx.length;i+=3){const a=[idx[i],idx[i+1],idx[i+2]],ls=a.map(j=>labels[j]).filter(j=>j>=0);if(ls.length>=2){const counts=Array(5).fill(0);for(const l of ls)counts[l]++;const label=counts.indexOf(Math.max(...counts));tris.push({a,label});a.forEach(j=>ids.add(j));}}if(tris.length)parts.push({m,tris,ids:[...ids],points:new Map([...ids].map(i=>[i,V()]))});}
if(!parts.length)throw Error('No native hand skin triangles found');
const palm0=hand.palms.map(pos).reduce((a,b)=>a.add(b),V()).multiplyScalar(1/3);const finger0=hand.fingers.slice(0,3).map(f=>pos(f.root)).reduce((a,b)=>a.add(b),V()).multiplyScalar(1/3);
const along=finger0.clone().sub(palm0).normalize();let across=pos(hand.fingers[2].root).sub(pos(hand.fingers[0].root));across.addScaledVector(along,-across.dot(along)).normalize();if(across.lengthSq()<.5||along.lengthSq()<.5)throw Error('Degenerate hand basis');const normal=V().crossVectors(along,across).normalize();const baseForearmQ=rot(hand.forearm),axisLocal=pos(hand.palms[1]).sub(pos(hand.forearm)).normalize().applyQuaternion(baseForearmQ.clone().invert());
const restDirs=hand.fingers.map(f=>{const d=pos(f.tip).sub(pos(f.root)).normalize();const flex=V().crossVectors(d,normal).normalize();return {axis:flex.clone().applyQuaternion(rot(f.root).invert()),tipAxis:flex.clone().applyQuaternion(rot(f.tip).invert()),spread:normal.clone().applyQuaternion(rot(f.root).invert())};});
const thumbVector=pos(hand.fingers[3].root).sub(finger0);const thumbLocal=thumbVector.clone().normalize().applyQuaternion(baseForearmQ.clone().invert());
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
// Fixed measured V3.4.2 grip from the user render; no refitting or resizing.
const radius=.08;
const solution=fit.slice();
const joints=a=>solution.slice(0,12).map((x,i)=>a*(mode==='handshake'&&Array.isArray(curl)&&curl.length===12?curl[i]:x*(mode==='handshake'?(Array.isArray(curl)?curl[Math.floor(i/3)]:curl):1)));
let curl=.55;
if(mode==='handshake'){solution[12]=.23;solution[13]=0;solution[14]=0;}
pose(zero);capture();const reference=anchor(basis(),solution);
const baseUpper=hand.upper.quaternion.clone(),baseForearmLocal=hand.forearm.quaternion.clone(),baseUpperWorld=rot(hand.upper),baseLowerWorld=rot(hand.forearm),shoulder0=pos(hand.upper),elbow0=pos(hand.forearm),upperDir=elbow0.clone().sub(shoulder0).normalize(),virtualDir=reference.clone().sub(elbow0).normalize(),l1=shoulder0.distanceTo(elbow0),l2=reference.distanceTo(elbow0);
const parkPole=elbow0.clone().sub(shoulder0);const parkAxis=reference.clone().sub(shoulder0).normalize();parkPole.addScaledVector(parkAxis,-parkPole.dot(parkAxis));if(parkPole.lengthSq()>1e-8)parkPole.normalize();else parkPole.copy(outward);
function armAt(target,grip,pole,normalTarget,rollBias,amount,reach=1){curl=amount;hand.upper.quaternion.copy(baseUpper);pose(joints(grip));if(mode==='handshake'&&reach===0){capture();return anchor(basis(),solution);}if(mode==='handshake')pole=parkPole.clone().lerp(pole.clone().normalize(),orientationBlend(reach));const shoulder=pos(hand.upper),safe=boundedReach(shoulder.toArray(),target.toArray(),l1,l2,pole.toArray());const elbow=V(...safe.elbow),end=V(...safe.end),d=elbow.clone().sub(shoulder).normalize();setWorldQ(hand.upper,Q().setFromUnitVectors(upperDir,d).multiply(baseUpperWorld.clone()));const v=end.clone().sub(pos(hand.forearm)).normalize();const base=Q().setFromUnitVectors(virtualDir,v).multiply(baseLowerWorld.clone());let n=normalLocal.clone().applyQuaternion(base);n.addScaledVector(v,-n.dot(v));const wanted=normalTarget.clone().multiplyScalar(Math.sign(fit[13])||1);wanted.addScaledVector(v,-wanted.dot(v));let roll=0;if(n.lengthSq()>1e-8&&wanted.lengthSq()>1e-8){n.normalize();wanted.normalize();roll=Math.atan2(v.dot(V().crossVectors(n,wanted)),n.dot(wanted));}if(mode==='handshake'){
 const thumb=thumbLocal.clone().applyQuaternion(base);
 // Choose roll using the actual native thumb-side vector, not an arbitrary palm sign.
 const upright=projectedRoll(v.toArray(),thumb.toArray(),[0,1,0]);
 roll=orientationBlend(reach)*((upright??0)+rollBias);
 setWorldQ(hand.forearm,Q().setFromAxisAngle(v,roll).multiply(base));
 }else setWorldQ(hand.forearm,Q().setFromAxisAngle(v,roll+rollBias).multiply(base));for(const m of skins)m.skeleton.update();capture();return anchor(basis(),solution);}
function blendFromPark(u){hand.upper.quaternion.copy(baseUpper.clone().slerp(hand.upper.quaternion.clone(),u));hand.forearm.quaternion.copy(baseForearmLocal.clone().slerp(hand.forearm.quaternion.clone(),u));model.updateMatrixWorld(true);for(const m of skins)m.skeleton.update();capture();}
function geometry(){capture();return parts.flatMap(p=>p.tris.map(({a,label})=>({label,pts:a.map(i=>p.points.get(i))}))).map(g=>({...g,box:new T.Box3().setFromPoints(g.pts)}));}
return {armAt,blendFromPark,reference,shoulder0,l1,l2,width,handLength,geometry,orientation(){const r=rot(hand.forearm),axis=anchor(basis(),solution).sub(pos(hand.forearm)).normalize();const thumb=thumbLocal.clone().applyQuaternion(r),side=thumb.clone().addScaledVector(axis,-thumb.dot(axis)).normalize();const palm=normalLocal.clone().applyQuaternion(r);return {thumb:side.toArray(),rawThumb:thumb.toArray(),palm:palm.toArray()};},metrics(c){capture();const m=measure(c,radius);m.crossings=newCrossings(digitIntersections());m.pathCrossings=0;return m;},crossings(){capture();return newCrossings(digitIntersections());}};
}
const a=adapter(hand,rightFit);const saved=bones.map(b=>({b,q:b.quaternion.clone(),p:b.position.clone()}));
// The adapter leaves the model in the rest pose. Each frame starts here.
const floorRef=()=>{captureBody();return Math.min(...bodyParts.map(p=>p.bounds.min.y));};
const initialFloor=floorRef();const legs=bones.filter(b=>/^Foot[LR]$/.test(b.name));const feet=legs.map(pos);if(feet.length!==2)throw Error('Missing feet');
function reset(){for(const {b,q,p} of saved){b.quaternion.copy(q);b.position.copy(p);}model.updateMatrixWorld(true);}
return {group,model,a,outward,bodyParts,captureBody,reset,initialFloor,legs,feet,regions};
}
const A=makeActor(0),B=makeActor(1),actors=[A,B];
// Group translations do not change calibrated directions, segment lengths or bone rotations.
const centreX=(A.a.shoulder0.x+B.a.shoulder0.x)/2;
const shoulderX=[A.a.shoulder0.x,B.a.shoulder0.x],baseY=(A.a.shoulder0.y+B.a.shoulder0.y)/2;
const reach=Math.min(A.a.l1+A.a.l2,B.a.l1+B.a.l2),width=(A.a.width+B.a.width)/2;
function layout(p){
 const spacing=p.spacing*reach;
 A.group.position.set(centreX-shoulderX[0]+p.offset*width/2,0,-spacing/2-A.a.shoulder0.z);
 B.group.position.set(centreX-shoulderX[1]-p.offset*width/2,0,spacing/2-B.a.shoulder0.z);
 for(const actor of actors){actor.group.updateMatrixWorld(true);actor.reset();}
 const parks=actors.map(x=>x.a.reference.clone().add(x.group.position));
 return {parks,centre:V(centreX,baseY-p.drop*reach,0)};
}
const ray=new T.Ray(),hit=V(),direction=V(),tri=new T.Triangle(),near=V();
function edgeCross(a,b){tri.set(...b);for(let j=0;j<3;j++){direction.subVectors(a[(j+1)%3],a[j]);const len=direction.length();if(len<1e-8)continue;ray.set(a[j],direction.multiplyScalar(1/len));if(ray.intersectTriangle(tri.a,tri.b,tri.c,false,hit)){const d=hit.distanceTo(a[j]);if(d>1e-5&&d<len-1e-5)return true;}}return false;}
// All inter-character skin triangles are considered, pruned by mesh and local AABB.
function bodyCross(){let count=0;for(const a of A.bodyParts)for(const b of B.bodyParts){if(!a.bounds.intersectsBox(b.bounds))continue;const overlap=a.bounds.clone().intersect(b.bounds);const collect=p=>{const arr=[];for(let i=0;i+2<p.idx.length;i+=3){const pts=[p.points[p.idx[i]],p.points[p.idx[i+1]],p.points[p.idx[i+2]]],box=new T.Box3().setFromPoints(pts);if(box.intersectsBox(overlap))arr.push({pts,box});}return arr;};const aa=collect(a),bb=collect(b);for(const x of aa)for(const y of bb)if(x.box.intersectsBox(y.box)&&(edgeCross(x.pts,y.pts)||edgeCross(y.pts,x.pts))){count++;if(count>=100)return count;}}return count;}
function selfCross(actor){
 const geo=Object.fromEntries(Object.entries(actor.regions).map(([name,r])=>{const box=new T.Box3().makeEmpty();const tris=r.map(({p,ids})=>{const pts=ids.map(i=>p.points[i]),box=new T.Box3().setFromPoints(pts);return {pts,box};});for(const x of tris)box.union(x.box);return [name,{box,tris}];}));
 function cross(a,b){if(!a.box.intersectsBox(b.box))return false;for(const x of a.tris){if(!x.box.intersectsBox(b.box))continue;for(const y of b.tris)if(x.box.intersectsBox(y.box)&&(edgeCross(x.pts,y.pts)||edgeCross(y.pts,x.pts)))return true;}return false;}
 return [['rightDistal','body'],['leftDistal','body'],['right','legs'],['left','legs'],['right','left']].filter(([a,b])=>cross(geo[a],geo[b])).map(x=>x.join('/'));
}
function gapMeasures(ga,gb){const groups=Array(5).fill(Infinity),other=Array(5).fill(Infinity);let palm=Infinity;for(const a of ga){const expanded=a.box.clone().expandByScalar(.05);for(const b of gb){if(!expanded.intersectsBox(b.box))continue;let d=Infinity;tri.set(...b.pts);for(const p of a.pts){tri.closestPointToPoint(p,near);d=Math.min(d,p.distanceTo(near));}tri.set(...a.pts);for(const p of b.pts){tri.closestPointToPoint(p,near);d=Math.min(d,p.distanceTo(near));}groups[a.label]=Math.min(groups[a.label],d);other[b.label]=Math.min(other[b.label],d);if(a.label===4&&b.label===4)palm=Math.min(palm,d);}}return {gap:Math.min(...groups,...other,.10),palm:Math.min(palm,.10),digits:[groups.slice(0,4).filter(d=>d<=.012).length,other.slice(0,4).filter(d=>d<=.012).length],digitDistances:[groups.slice(0,4).map(d=>Math.min(d,.10)),other.slice(0,4).map(d=>Math.min(d,.10))]};}
function ballDepth(c){let d=Infinity;for(const actor of actors)for(const p of actor.bodyParts){if(p.bounds.distanceToPoint(c)>.085)continue;for(let i=0;i+2<p.idx.length;i+=3){tri.set(p.points[p.idx[i]],p.points[p.idx[i+1]],p.points[p.idx[i+2]]);tri.closestPointToPoint(c,near);d=Math.min(d,near.distanceTo(c));}}return Math.max(0,.08-d);}
function sample(t,p,L){const st=partnerState(t,mode);for(const x of actors)x.reset();let c=L.centre.clone(),targets,normal=[V(-p.side,0,0),V(p.side,0,0)];
 if(mode==='handshake'){
  const h=contactSchedule(t);st.reach=[h.approach,h.approach];st.grip=[h.curl,h.curl];st.contact=h.contact;st.shake=h.shake;c.y+=h.shake;
  // Separate palms by a real adjustable distance, never by coincident hand anchors.
  const separation=(p.gap+(1-h.close)*p.clearance)*width;
  targets=actors.map((x,i)=>{const sign=i===0?1:-1;return c.clone().add(V(sign*p.side*separation/2,sign*p.yOffset*width,sign*p.zOffset*width));});
 }else{
  c=V(...ballPath(st,L.parks[0].toArray(),L.centre.toArray(),L.parks[1].toArray()));targets=actors.map((x,i)=>{const active=i===0?st.owner!=='B':st.owner!=='A';if(active)return c.clone();if(i===1){const r=st.reach[i];return L.parks[i].clone().lerp(c,r).add(V(-p.side*.12*(1-st.grip[i])*r,0,.08*(1-st.grip[i])*r));}const r=st.reach[0];return L.parks[0].clone().lerp(L.centre,r).add(V(p.side*.16*(1-st.grip[0])*r,0,-.10*(1-st.grip[0])*r));});
 }
 const errors=actors.map((x,i)=>{
  if(mode==='handshake'){
   if(st.reach[i]===0)return 0; // exact native park, no IK target in this phase
   const pole=x.outward.clone().multiplyScalar(p.elbow).add(V(0,-1,0));
   const end=x.a.armAt(targets[i],st.grip[i],pole,normal[i],i===0?p.rollA:p.rollB,i===0?p.curlA:p.curlB,1);
   const miss=end.distanceTo(targets[i]);
   // This is an authored joint-space approach, not an unachievable world target.
   // Audit the target pose reachability as well as every blended mesh pose.
   if(st.reach[i]<1)x.a.blendFromPark(st.reach[i]);
   return miss;
  }
  return x.a.armAt(targets[i],st.grip[i],V().copy(x.outward).multiplyScalar(.5).add(V(0,-1,0)),normal[i],(i===0?p.rollA:p.rollB),p.curl,st.reach[i]).distanceTo(targets[i]);
 });
 for(const x of actors)x.captureBody();const endpointError=Math.max(...errors),intersections=bodyCross(),digitCross=actors.map(x=>x.a.crossings()),floorDepth=Math.max(0,...actors.flatMap(x=>x.bodyParts.map(p=>-p.bounds.min.y))),footDrift=Math.max(...actors.flatMap(x=>x.legs.map((b,i)=>pos(b).distanceTo(x.feet[i].clone().add(x.group.position)))));const failures=[];
 if(endpointError>.003)failures.push('arm target unreachable');if(intersections)failures.push('inter-character skin intersection');if(digitCross.some(n=>n>0))failures.push('new digit intersection');if(floorDepth>.003||footDrift>.004)failures.push('foot support');
 const selfHits=mode==='handshake'?actors.map(selfCross):[[],[]];if(selfHits.some(h=>h.length))failures.push('own arm/body skin intersection');
 let contactGap=0,depth=0,details={},penalty=0;
 if(mode==='handshake'){if(st.contact){const g=gapMeasures(A.a.geometry(),B.a.geometry());const o=actors.map(x=>x.a.orientation());details={...g,orientation:o};if(!orientationOK(o[0].thumb,o[1].thumb,o[0].palm,o[1].palm))failures.push('handshake thumb/palm orientation');contactGap=g.palm;if(g.palm>.012||g.digits.some(n=>n<2))failures.push('handshake contact incomplete');penalty=80*g.palm+20*g.gap+5*g.digits.reduce((s,n)=>s+Math.max(0,2-n),0);}}
 else{const m=actors.map(x=>x.a.metrics(c));depth=ballDepth(c);const holds=[st.owner!=='B',st.owner!=='A'];details={grips:m,contact:m.map(handContact),strict:m.map(accepted)};if(depth>.003)failures.push('ball / skin penetration');for(let i=0;i<2;i++)if(holds[i]){const g=m[i];contactGap=Math.max(contactGap,Math.abs(g.palmGap));if(!handContact(g))failures.push('owner '+(i?'B':'A')+' contact insufficient');if(!accepted(g))failures.push('owner '+(i?'B':'A')+' enclosure incomplete');penalty+=Math.abs(g.palmGap)*100+Math.abs(g.gaps[3])*60+Math.max(0,3-g.contacts)*10;}}
 return {...st,failures,endpointError,intersections,selfHits,digitCross,floorDepth,footDrift,contactGap,ballDepth:depth,details,penalty,c:c.toArray()};
}
// Search open and partially curled native hands with larger separation and longitudinal offsets.
// The zero-intersection criterion remains hard in sample() and partnerAudit().
const shapes=[[.35,.35,.35,.25],[.62,.62,.62,.42],[.82,.58,.42,.35],[.42,.58,.82,.35]];
const seed={spacing:1.36,drop:.18,side:1,offset:.85,gap:1,clearance:.65,zOffset:0,yOffset:0,rollA:0,rollB:0,elbow:1.1,curlA:shapes[0],curlB:shapes[0]};
const plans=[];
for(const side of [-1,1])for(const gap of [.45,.65,.85,1.05,1.25,1.5,1.8])for(const zOffset of [-.35,0,.35])for(const shape of [0,1])plans.push({...seed,side,offset:side*.85,gap,zOffset,curlA:shapes[shape],curlB:shapes[shape]});
function staticAssess(p){const L=layout(p),s=sample(4.25,p,L);return {...p,rank:contactRank(s)+50000*Math.max(0,(s.details.palm??.1)-.009)+4000*(s.details.digitDistances||[]).reduce((sum,a)=>sum+[...a].sort((x,y)=>x-y).slice(0,2).reduce((x,y)=>x+Math.max(0,y-.012),0),0),staticResult:{intersections:s.intersections,failures:s.failures,details:s.details}};}
const old=JSON.parse(fs.readFileSync(new URL('../production-v356/results/handshake-handshake-grip.json',import.meta.url),'utf8')).plan.staticBest;const trial=JSON.parse(fs.readFileSync(new URL('./results/handshake-handshake.json',import.meta.url),'utf8')).plan.staticBest;
const expand=p=>{const {rank,staticResult,...a}=p;for(const key of ['curlA','curlB'])a[key]=rightFit.slice(0,12).map((v,i)=>v*a[key][Math.floor(i/3)]);return a;};const seeds=[expand(old)];let staticScreen=seeds.map(staticAssess).sort(compareContact);let count=seeds.length;console.log("seed",JSON.stringify(staticScreen[0].staticResult));
function evaluate(p){count++;const a=staticAssess(p);if(a.rank<staticScreen[0].rank){staticScreen.unshift(a);staticScreen.sort(compareContact);staticScreen=staticScreen.slice(0,8);}return a;}
for(let iter=0;iter<4;iter++){const {rank,staticResult,...p}=staticScreen[0];const scale=[1,.65,.35,.18][iter];for(const key of ['gap','zOffset','yOffset','rollA','rollB','spacing','offset'])for(const sign of [-1,1])evaluate({...p,[key]:p[key]+sign*scale*(key.startsWith('roll')?.22:.085)});for(const key of ['curlA','curlB'])for(const digit of [0,1,2,3]){const {rank,staticResult,...cur}=staticScreen[0];for(const axis of [0,1,2])for(const sign of [-1,1]){const c=[...cur[key]],i=digit*3+axis;c[i]=Math.max(axis===2?-.65:-1.35,Math.min(axis===2?.65:1.45,c[i]+sign*scale*(axis===2?.20:.45)));evaluate({...cur,[key]:c});}}console.log('static calibration',iter,count,staticScreen[0].rank,JSON.stringify(staticScreen[0].staticResult));}
const refinements=[];const pathPlans=staticScreen.slice(0,2).flatMap(({rank,staticResult,...p})=>[.65,1.1].map(clearance=>({...p,clearance})));function assess(p,times){const L=layout(p);return {...p,audit:partnerAudit(times.map(t=>sample(t,p,L)),mode)};}
const times=rate=>Array.from({length:DURATION*rate+1},(_,i)=>i/rate);const coarse=pathPlans.map(p=>assess(p,times(5))).sort(comparePartner);let chosen=null,checked=0;for(const p of coarse.slice(0,2)){const {audit,...plan}=p;const f=assess(plan,times(60));checked++;if(!chosen||comparePartner(f,chosen)<0)chosen=f;if(f.audit.pass)break;}
if(!chosen)throw Error('No handshake candidate');const L=layout(chosen);
const camera=new T.PerspectiveCamera(35,W/H,.02,80),label=document.createElement('div');Object.assign(label.style,{position:'fixed',bottom:'4%',left:0,right:0,textAlign:'center',color:'#e8f4ff',font:`600 ${Math.round(W*.038)}px sans-serif`});document.body.appendChild(label);
window.characterMetadata={version:'3.13.2',mode,duration:DURATION,plan:{...chosen,candidates:plans.length+refinements.length,pathCandidates:pathPlans.length,staticBest:staticScreen[0],coarse:coarse.length,fineChecked:checked,fineSampleRate:60},dimensions:{reach,width},limitations:'Independent geometric palm spacing and digit curls; separated joint-space approach and reverse withdrawal; actual skin collision audit throughout. Shake amplitude reduced to 22mm. No collision exemption or claim of complete volume collision detection. Independent native right-arm kinematic IK; stationary feet; two cloned independent skeletons. Handshake contact is sampled vertex-to-triangle proximity, not interlocking grip or force constraint. Noncoplanar edge-triangle crossing tests are sampled, not continuous collision detection or complete volume containment. Ball follows a continuous commanded trajectory; ownership audited, no force-driven hold. Local inspection camera only; previous engines unchanged. Diagnostic render if no plan passes.'};
window.renderAt=t=>{const s=sample(t,chosen,L);ball.position.fromArray(s.c);const focus=V(centreX,1.27,0);camera.position.copy(focus).add(V(6.9,1.8,2.9));camera.lookAt(focus);label.textContent=s.tag.toUpperCase()+(chosen.audit.pass?'':' | REVIEW');renderer.render(scene,camera);return s;};window.renderAt(0);window.sceneReady=true;

export const native={scene,camera,actors:actors.map(x=>x.group),duration:DURATION,metadata:{...window.characterMetadata,search:'v357-natived'},at(t){const sample=window.renderAt(t);return {sample,supports:{L:{y:0,stance:true},R:{y:0,stance:true}},palms:actors.map(x=>{const g=x.a.geometry().filter(g=>g.label===4);const points=g.flatMap(g=>g.pts);return points.length?points.reduce((s,p)=>s.add(p),V()).divideScalar(points.length).toArray():null;})};}};
