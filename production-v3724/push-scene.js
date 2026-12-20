import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {mapNativeHand} from '../adapter-math.mjs';
import {solveElbow} from '../interaction.mjs';
import {flexion} from '../floor-pickup.mjs';
import {phase,sampleAt,pushAudit,comparePush,DURATION,MASSES} from '../push-motion.mjs';
import {simulateCrate} from './free-x.mjs';
import {boundedReach,effortPose,approachTarget} from '../push-reach.mjs';
import {enclosure,wrappedGrasp as accepted} from '../wrap-fit.mjs';
import {handContact} from '../transfer.mjs';
import {fitFingers,rankFits,gripSummary,rankPaths} from '../push-grip.mjs';
window.addEventListener('error',e=>window.sceneFailure=e.message);window.addEventListener('unhandledrejection',e=>window.sceneFailure=String(e.reason));
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z), Q=()=>new T.Quaternion();const pos=o=>o.getWorldPosition(V()),rot=o=>o.getWorldQuaternion(Q());
const q=new URLSearchParams(location.search),mode=q.get('mode')==='heavy'?'heavy':'light',W=+(q.get('w')||540),H=W*16/9;
const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});renderer.setSize(W,H);renderer.setPixelRatio(1);renderer.toneMapping=T.ACESFilmicToneMapping;renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;document.body.appendChild(renderer.domElement);
const sizeLabel=document.createElement('div');sizeLabel.textContent=`PUSH / PULL | ${MASSES[mode]} kg`;Object.assign(sizeLabel.style,{position:"fixed",top:"4%",left:"0",right:"0",textAlign:"center",color:"#e8f4ff",font:`600 ${Math.round(W*.045)}px sans-serif`,pointerEvents:"none"});document.body.appendChild(sizeLabel);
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
aimBone(hand.upper,hand.forearm,outward.clone().multiplyScalar(.45).add(V(0,-1,0)));aimBone(hand.forearm,hand.palms[1],outward.clone().multiplyScalar(.20).add(V(0,-.9,.25)));
aimBone(other.upper,other.forearm,outward.clone().multiplyScalar(-.45).add(V(0,-1,0)));aimBone(other.forearm,other.palms[1],outward.clone().multiplyScalar(-.20).add(V(0,-.9,.25)));
const bodyParts=[];model.traverse(m=>{if(m.isMesh&&m.geometry?.attributes.position){m.castShadow=true;m.receiveShadow=true;const g=m.geometry,n=g.attributes.position.count;bodyParts.push({m,points:Array.from({length:n},()=>V()),idx:g.index?.array||Array.from({length:n},(_,i)=>i),bounds:new T.Box3()});}});
function captureBody(){model.updateMatrixWorld(true);for(const m of skins)m.skeleton.update();for(const p of bodyParts){p.bounds.makeEmpty();for(let i=0;i<p.points.length;i++){p.m.getVertexPosition(i,p.points[i]);p.points[i].applyMatrix4(p.m.matrixWorld);p.bounds.expandByPoint(p.points[i]);}}}
captureBody();model.position.y-=Math.min(...bodyParts.map(p=>p.bounds.min.y));model.updateMatrixWorld(true);

const desc=(b,a)=>{for(let n=b;n;n=n.parent)if(n===a)return true;return false;};
const ray=new T.Ray(),hit=V(),dir=V(),t2=new T.Triangle();
function crosses(a,b){t2.set(...b);for(let j=0;j<3;j++){dir.subVectors(a[(j+1)%3],a[j]);const len=dir.length();if(len<1e-8)continue;ray.set(a[j],dir.multiplyScalar(1/len));if(ray.intersectTriangle(t2.a,t2.b,t2.c,false,hit)){const d=hit.distanceTo(a[j]);if(d>1e-5&&d<len-1e-5)return true;}}return false;}
function setWorldQ(b,q){b.quaternion.copy(rot(b.parent).invert().multiply(q));model.updateMatrixWorld(true);}
// Separate experiment. Preserve every existing locomotion and transfer source.
const nodes=[];model.traverse(n=>nodes.push(n));const legs=['L','R'].map(side=>{const upper=nodes.find(n=>n.name==='UpperLeg'+side),lower=nodes.find(n=>n.name==='LowerLeg'+side),foot=nodes.find(n=>n.name==='Foot'+side);if(!upper||!lower||!foot||!desc(lower,upper))throw Error('Incomplete native leg mapping '+side);const a=pos(upper),b=pos(lower),c=pos(foot);return {side,upper,lower,foot,a,b,c,upperQ:rot(upper),lowerQ:rot(lower),footQ:rot(foot),l1:a.distanceTo(b),l2:b.distanceTo(c),u:b.clone().sub(a).normalize(),v:c.clone().sub(b).normalize(),ankleLocal:lower.worldToLocal(c.clone()),independent:!desc(foot,lower)};});
const home=model.position.clone(),homeQ=model.quaternion.clone(),hip=legs[0].a.clone().add(legs[1].a).multiplyScalar(.5),front=V(0,0,1),leftOut=outward.clone().negate();
const baselineNodes=bones.map(b=>({b,p:b.position.clone(),q:b.quaternion.clone()}));
const legLength=Math.min(...legs.map(l=>l.l1+l.l2));
function reset(){model.position.copy(home);model.quaternion.copy(homeQ);for(const {b,p,q} of baselineNodes){b.position.copy(p);b.quaternion.copy(q);}model.updateMatrixWorld(true);}
function weight(p,i,predicate){const g=p.m.geometry,si=g.attributes.skinIndex,sw=g.attributes.skinWeight;if(!p.m.isSkinnedMesh||!si||!sw)return predicate(p.m)?1:0;let w=0;for(let j=0;j<4;j++)if(predicate(p.m.skeleton.bones[si.array[i*si.itemSize+j]]))w+=sw.array[i*sw.itemSize+j];return w;}
function region(predicate){const out=[];for(const p of bodyParts){const labels=p.points.map((_,i)=>weight(p,i,predicate)>=.45);for(let i=0;i+2<p.idx.length;i+=3){const ids=[p.idx[i],p.idx[i+1],p.idx[i+2]];if(ids.filter(j=>labels[j]).length>=2)out.push({p,ids});}}return out;}
const legPred=(n,l)=>desc(n,l.upper)||desc(n,l.foot),armPred=(n,h)=>desc(n,h.upper);
const regions={right:region(n=>armPred(n,hand)),left:region(n=>armPred(n,other)),legL:region(n=>legPred(n,legs[0])),legR:region(n=>legPred(n,legs[1]))};if(Object.values(regions).some(a=>!a.length))throw Error('Missing native skin regions');
function regionGeometry(r){const box=new T.Box3().makeEmpty(),tris=r.map(({p,ids})=>{const pts=ids.map(i=>p.points[i]),b=new T.Box3().setFromPoints(pts);box.union(b);return {pts,b};});return {box,tris};}
function intersects(a,b){if(!a.box.intersectsBox(b.box))return false;for(const x of a.tris){if(!x.b.intersectsBox(b.box))continue;for(const y of b.tris)if(x.b.intersectsBox(y.b)&&(crosses(x.pts,y.pts)||crosses(y.pts,x.pts)))return true;}return false;}
captureBody();const feet=legs.map(l=>{const vs=[];for(const p of bodyParts)for(let i=0;i<p.points.length;i++)if(weight(p,i,n=>desc(n,l.foot))>=.45)vs.push({p,i,ref:p.points[i].clone()});if(vs.length<3)throw Error('Missing native foot vertices');return vs;});
const footBox=new T.Box3().setFromPoints(feet.flat().map(x=>x.ref));const floorBox={name:'floor',min:[-20,-.2,-20],max:[20,0,20]};
function balanceProxy(){const h=pos(legs[0].upper).add(pos(legs[1].upper)).multiplyScalar(.5),s=pos(hand.upper).add(pos(other.upper)).multiplyScalar(.5),p=h.multiplyScalar(.65).addScaledVector(s,.35);return Math.hypot(Math.max(0,footBox.min.x-p.x,p.x-footBox.max.x),Math.max(0,footBox.min.z-p.z,p.z-footBox.max.z));}
function lowerBody(st,p){reset();const delta=Q().setFromAxisAngle(V(1,0,0),p.pitch*st.bend); // positive X rotation leans upper body forward
 model.quaternion.copy(delta.clone().multiply(homeQ));const h=hip.clone().sub(home).applyQuaternion(delta);model.position.copy(hip).sub(h).add(V(0,-p.drop*st.bend,-p.back*st.bend));model.updateMatrixWorld(true);
 let kneeFlex=0,ankleError=0,unreachable=false;
 for(const l of legs){const a=pos(l.upper),side=l.side==='R'?outward:leftOut;let k;
  if(st.bend<1e-8){k=l.b.clone();}else{const restAxis=l.c.clone().sub(l.a).normalize(),restPole=l.b.clone().sub(l.a);restPole.addScaledVector(restAxis,-restPole.dot(restAxis));const wanted=front.clone().addScaledVector(side,p.kneeSpread).normalize();const pole=restPole.length()>.001?restPole.normalize().lerp(wanted,Math.min(1,st.bend*5)):wanted;const e=solveElbow(a.toArray(),l.c.toArray(),l.l1,l.l2,pole.toArray());if(!e){unreachable=true;continue;}k=V(...e);}
  const u=k.clone().sub(a),v=l.c.clone().sub(k);kneeFlex=Math.max(kneeFlex,flexion(u.toArray(),v.toArray()));
  setWorldQ(l.upper,Q().setFromUnitVectors(l.u,u.clone().normalize()).multiply(l.upperQ.clone()));setWorldQ(l.lower,Q().setFromUnitVectors(l.v,v.clone().normalize()).multiply(l.lowerQ.clone()));
  const expected=l.lower.localToWorld(l.ankleLocal.clone());ankleError=Math.max(ankleError,expected.distanceTo(l.c));if(l.independent){l.foot.position.copy(l.foot.parent.worldToLocal(l.c.clone()));model.updateMatrixWorld(true);}setWorldQ(l.foot,l.footQ.clone());ankleError=Math.max(ankleError,pos(l.foot).distanceTo(l.c));
 }
 return {delta,kneeFlex,ankleError,unreachable};
}
const mat=color=>new T.MeshStandardMaterial({color,roughness:.7});const ground=new T.Mesh(new T.PlaneGeometry(100,100),mat(0x3b4f60));ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;scene.add(ground);

function adapter(hand,fit){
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
// Fixed measured V3.4.2 grip from the user render; no refitting or resizing.
const radius=.08;
function fitMeasure(x,path=false){pose(x.slice(0,12));capture();const m=measure(anchor(basis(),x),radius);m.crossings=newCrossings(digitIntersections());m.pathCrossings=0;if(path)for(let i=1;i<10;i++){pose(x.slice(0,12).map(v=>v*i/10));capture();m.pathCrossings+=newCrossings(digitIntersections());}return m;}
const original={x:fit.slice(),m:fitMeasure(fit,true)};
const trials=[original];for(const scale of [1,.8,1.15]){const seed=fit.map((v,i)=>i<12&&i%3!==2?T.MathUtils.clamp(v*scale,-1.65,1.65):v);const f=fitFingers(seed,x=>fitMeasure(x),18);f.m=fitMeasure(f.x,true);trials.push(f);}
const improved=trials.slice().sort(rankFits)[0];let solution=original.x,referenceFit=original.m;
const joints=a=>solution.slice(0,12).map(x=>x*a);
pose(joints(1));capture();const reference=anchor(basis(),solution);
pose(zero);const baseUpper=hand.upper.quaternion.clone(),baseUpperWorld=rot(hand.upper),baseLowerWorld=rot(hand.forearm),shoulder0=pos(hand.upper),elbow0=pos(hand.forearm),upperDir=elbow0.clone().sub(shoulder0).normalize(),virtualDir=reference.clone().sub(elbow0).normalize(),l1=shoulder0.distanceTo(elbow0),l2=reference.distanceTo(elbow0);

// Transform the reference arm frame with the whole-body pitch; do not stretch the arm.
function armAt(target,grip,pole,roll,delta){hand.upper.quaternion.copy(baseUpper);pose(joints(grip));const shoulder=pos(hand.upper),safe=boundedReach(shoulder.toArray(),target.toArray(),l1,l2,pole.toArray());const elbow=V(...safe.elbow),end=V(...safe.end),d=elbow.clone().sub(shoulder).normalize();setWorldQ(hand.upper,Q().setFromUnitVectors(upperDir.clone().applyQuaternion(delta),d).multiply(delta.clone()).multiply(baseUpperWorld));const v=end.clone().sub(pos(hand.forearm)).normalize();setWorldQ(hand.forearm,Q().setFromAxisAngle(v,roll).multiply(Q().setFromUnitVectors(virtualDir.clone().applyQuaternion(delta),v)).multiply(delta.clone()).multiply(baseLowerWorld));for(const m of skins)m.skeleton.update();capture();return anchor(basis(),solution);}

return {armAt,get referenceFit(){return referenceFit;},fitOptions:[original,improved],setFit(i){const f=i===1?improved:original;solution=f.x;referenceFit=f.m;},l1,l2,shoulder0,reference,metrics(c){capture();const m=measure(c,radius);m.crossings=newCrossings(digitIntersections());m.pathCrossings=referenceFit.pathCrossings;return m;}};
}

const rightFit=[0.8653258343626465,-0.7802911187402232,-0.55,0.3340798802112,0.12181193230336634,-0.2341761869327203,0.5129195684334266,0.20539105965260832,0.3445813174800165,-1.1457578648775641,1.32336,-0.425485408580115,0.18714098235257123,0.9850892582270243,0.18799937607803774,0.41984929050167263];
const leftFit=[-1.1874943318816191,1.2267630201944963,-0.55,-0.3340798802112,0.1568801494001777,-0.4090216709514946,-0.6174849997664115,0.30481639267233684,0.09527733882630332,1.5598164598270519,-1.32336,-0.12627562812559756,0.14911861497333942,-0.9863510404690465,0.28127105439208566,0.41984921594716407];
const adapters=[adapter(hand,rightFit),adapter(other,leftFit)];reset();captureBody();
const shoulders=adapters.map(a=>a.shoulder0),centre=shoulders[0].clone().add(shoulders[1]).multiplyScalar(.5),span=shoulders[0].distanceTo(shoulders[1]);
// The box is deliberately low enough for an ergonomic two-hand grip. Two
// spherical handles reuse the measured 16cm grasp geometry. Stem contact is
// checked independently and not exempted from collision detection.
const half=[Math.max(.54,span*.67),Math.max(.25,(centre.y-.22)/2),.24],r=.08,stemLength=.20;
const sim=simulateCrate(MASSES[mode],half);
const crate=new T.Group();scene.add(crate);const boxMesh=new T.Mesh(new T.BoxGeometry(...half.map(x=>2*x)),mat(mode==='heavy'?0x9e644a:0x478ba0));boxMesh.castShadow=true;boxMesh.receiveShadow=true;crate.add(boxMesh);
const handles=[],stems=[];for(let i=0;i<2;i++){const knob=new T.Mesh(new T.SphereGeometry(r,32,24),mat(0x23495a));const stem=new T.Mesh(new T.BoxGeometry(.034,.034,stemLength),mat(0x344453));for(const m of [knob,stem]){m.castShadow=true;m.receiveShadow=true;crate.add(m);}handles.push(knob);stems.push(stem);}
const triAll=new T.Triangle(),nearest=V();
function objects(p,s){const z=centre.z+p.distance+s.z;const c=V(centre.x,s.y,z+stemLength+half[2]);const knobs=[1,-1].map(sign=>V(centre.x,centre.y-p.height,z).addScaledVector(outward,sign*span*.48).add(V(0,s.y-half[1],0)));const boxes=[{name:'crate',box:new T.Box3(c.clone().sub(V(...half)),c.clone().add(V(...half)))}];for(let i=0;i<2;i++){const k=knobs[i];boxes.push({name:'stem'+i,box:new T.Box3(k.clone().add(V(-.017,-.017,0)),k.clone().add(V(.017,.017,stemLength)))});}return {c,knobs,boxes};}
function objectMetrics(o){let depth=0;const hits=new Set(),shrunk=o.boxes.map(b=>({name:b.name,box:b.box.clone().expandByScalar(-.003)}));for(const p of bodyParts){const near=shrunk.filter(b=>b.box.intersectsBox(p.bounds));const spheres=o.knobs.filter(k=>p.bounds.distanceToPoint(k)<=r+.005);if(!near.length&&!spheres.length)continue;for(let i=0;i+2<p.idx.length;i+=3){triAll.set(p.points[p.idx[i]],p.points[p.idx[i+1]],p.points[p.idx[i+2]]);for(const b of near)if(!hits.has(b.name)&&b.box.intersectsTriangle(triAll))hits.add(b.name);for(const k of spheres){triAll.closestPointToPoint(k,nearest);depth=Math.max(depth,r-nearest.distanceTo(k));}}}return {depth,boxHits:[...hits]};}
function posePush(t,p){const st=phase(t),f=sampleAt(sim.frames,t),o=objects(p,f);const drive=effortPose(t,st.reach,f.z,mode==='heavy');const bend=drive.bend;const lb=lowerBody({bend},{drop:bend>0?drive.drop/bend:0,back:bend>0?-drive.shift/bend:0,pitch:bend>0?drive.pitch/bend:0,kneeSpread:.30});const ends=[],metrics=[];
 for(let i=0;i<2;i++){const a=adapters[i],side=i===0?outward:leftOut;const park=a.reference.clone();const target=V(...approachTarget(park.toArray(),o.knobs[i].toArray(),st.reach,side.toArray(),p.clearance));const pole=side.clone().multiplyScalar(p.elbow).add(V(0,-1,0));const roll=(i===0?p.rollR:p.rollL)*st.reach;const actual=a.armAt(target,st.grip,pole,roll,lb.delta);ends.push(actual.distanceTo(target));const m=a.metrics(o.knobs[i]);m.anchorMiss=actual.distanceTo(o.knobs[i]);metrics.push(m);}
 captureBody();const g=Object.fromEntries(Object.entries(regions).map(([k,r])=>[k,regionGeometry(r)]));const pairs=[['right','legL'],['right','legR'],['left','legL'],['left','legR'],['right','left'],['legL','legR']].filter(([a,b])=>intersects(g[a],g[b])).map(x=>x.join('/'));
 let footDrift=0;for(const f of feet)for(const {p,i,ref} of f)footDrift=Math.max(footDrift,p.points[i].distanceTo(ref));const floorDepth=Math.max(0,-Math.min(...bodyParts.map(p=>p.bounds.min.y))),obj=objectMetrics(o),depth=Math.max(obj.depth,...metrics.map(m=>m.depth)),endpointError=Math.max(...ends),balanceOffset=balanceProxy();const physical=[];
 if(lb.unreachable||lb.ankleError>.003)physical.push('leg IK / ankle linkage');if(lb.kneeFlex>2.5)physical.push('knee flexion');if(floorDepth>.003)physical.push('floor penetration');if(footDrift>.004)physical.push('foot drift');if(balanceOffset>.15)physical.push('balance proxy');if(endpointError>.002)physical.push('arm target unreachable');if(depth>.003)physical.push('knob / skin penetration');if(obj.boxHits.length)physical.push('crate / stem crossing');if(pairs.length)physical.push('limb crossing '+pairs.join(','));if(metrics.some(m=>m.crossings))physical.push('new digit crossing');
 const contact=metrics.every(handContact),strict=metrics.every(accepted);if(st.engaged&&!contact&&Math.abs(f.v)>.015)physical.push('moving crate without bilateral contact');const failures=[...physical];if(st.engaged&&!contact)failures.push('bilateral grip contact');if(st.engaged&&!strict)failures.push('strict grip enclosure');
 return {...st,t,physical,failures,contact,strict,depth,floorDepth,footDrift,ankleError:lb.ankleError,kneeFlex:lb.kneeFlex,endpointError,balanceOffset,pairs,boxHits:obj.boxHits,metrics,crateZ:f.z,force:f.force,crateVelocity:f.v,effort:drive.effort,torsoPitch:drive.pitch,hipShift:drive.shift,joints:[pos(hand.forearm),pos(other.forearm),pos(hand.palms[1]),pos(other.palms[1]),...legs.map(l=>pos(l.lower))].map(v=>v.toArray())};}
// Search both approach direction and forearm roll. More forward lean for
// the heavier case, while the rigid body remains governed by Rapier.
const candidates=[];for(const distance of [.22,.30,.38,.46])for(const height of [.32,.42])for(const rollR of [-1.6,0,1.6])for(const rollL of [-1.6,0,1.6])for(const elbow of [.45,.85])candidates.push({distance,height,rollR,rollL,elbow,clearance:.12});
function assess(p,rate){adapters.forEach((a,i)=>a.setFit(p.fits?.[i]||0));const times=Array.from({length:DURATION*rate+1},(_,i)=>i/rate),samples=times.map(t=>posePush(t,p));return {...p,audit:pushAudit(samples),gripAudit:gripSummary(samples)};}
const coarse=candidates.map(p=>assess(p,4)).sort(comparePush);let chosen,checked=0;for(const p of coarse.slice(0,12)){const f=assess(p,60);checked++;if(!chosen||comparePush(f,chosen)<0)chosen=f;if(f.audit.geometryPass)break;}if(!chosen)throw Error('No push/pull candidate');
// Freeze the selected V3.11.1 crate location and lower-body trajectory. Search
// only finger calibration and forearm twist. Compare all finalists at 60 Hz.
const baseline={...chosen};const gripCandidates=[];const offsets=[-Math.PI/2,-Math.PI/4,0,Math.PI/4,Math.PI/2];
for(const fits of [[0,0],[1,0],[0,1],[1,1]])for(const dr of offsets)for(const dl of offsets)gripCandidates.push({...baseline,fits,rollR:baseline.rollR+dr,rollL:baseline.rollL+dl});
const ranked=gripCandidates.map(p=>assess(p,4)).sort(rankPaths);let gripChecked=0;
for(const p of ranked.slice(0,8)){const f=assess(p,60);gripChecked++;if(rankPaths(f,chosen)<0)chosen=f;}
adapters.forEach((a,i)=>a.setFit(chosen.fits?.[i]||0));
const camera=new T.PerspectiveCamera(36,W/H,.02,80),label=document.createElement('div');Object.assign(label.style,{position:'fixed',bottom:'4%',left:0,right:0,textAlign:'center',color:'#e8f4ff',font:`600 ${Math.round(W*.038)}px sans-serif`});document.body.appendChild(label);
window.characterMetadata={version:'3.11.2',duration:DURATION,mode,base:'V3.11.1 body/physics frozen; grip-only candidate refinement',physics:sim.report,referenceFits:adapters.map(a=>a.referenceFit),gripFitOptions:adapters.map(a=>a.fitOptions),baselineGrip:baseline.gripAudit,gripCandidates:gripCandidates.length,gripChecked,plan:{...chosen,candidates:candidates.length,fineChecked:checked,fineSampleRate:60},limitations:'Stationary feet, reduced 16cm commanded travel, direction-dependent effort pose; bounded reach avoids rest-pose snaps but any target miss remains a QA violation; Rapier dynamic crate with mass/friction and force cap, locked rotation/lateral translation. Applied force is scheduled, not generated by articulated hand contacts. Hand contact is measured separately and does not drive physics; invalid paths are diagnostic only. Knobs are 16cm spheres with stems; independently refitted fingers with fixed anchors; strict grip enclosure may still fail. Joint and mesh checks sampled, not full continuous collision or full body balance solver. Inspection camera only.'};
window.renderAt=t=>{const m=posePush(t,chosen),o=objects(chosen,sampleAt(sim.frames,t));crate.position.copy(o.c);for(let i=0;i<2;i++){handles[i].position.copy(o.knobs[i]).sub(o.c);stems[i].position.copy(handles[i].position).add(V(0,0,stemLength/2));}const focus=V(centre.x,1.17,centre.z+.55);camera.position.copy(focus).add(V(-5.8,1.3,2.5));camera.lookAt(focus);label.textContent=`${m.tag.toUpperCase()} | ${Math.abs(m.force).toFixed(0)} N`+(chosen.audit.geometryPass&&sim.report.pass?'':' | REVIEW');renderer.render(scene,camera);return m;};window.renderAt(0);window.sceneReady=true;
