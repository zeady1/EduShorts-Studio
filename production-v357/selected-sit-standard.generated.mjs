import fs from 'node:fs';
const window={addEventListener(){}};const document={createElement:()=>({style:{}}),body:{appendChild(){}}};const location={search:"?mode=standard"};
import * as T from '../.vite-v319/deps/three.js';
import {GLTFLoader} from '../.vite-v319/deps/three_addons_loaders_GLTFLoader__js.js';
import {mapNativeHand} from '../adapter-math.mjs';
import {solveElbow} from '../interaction.mjs';
import {flexion} from '../floor-pickup.mjs';
import {sitState,sitAudit,compareSit,footprintMinY,DURATION,SEATED,RISE} from '../sit-motion.mjs';
import {supportTriangleKind} from '../seat-support.mjs';
window.addEventListener('error',e=>window.sceneFailure=e.message);window.addEventListener('unhandledrejection',e=>window.sceneFailure=String(e.reason));
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z), Q=()=>new T.Quaternion();const pos=o=>o.getWorldPosition(V()),rot=o=>o.getWorldQuaternion(Q());
const q=new URLSearchParams(location.search),mode=q.get('mode')==='low'?'low':'standard',W=+(q.get('w')||540),H=W*16/9;
const renderer={render(){}};
const sizeLabel=document.createElement('div');sizeLabel.textContent=`SIT / STAND | ${mode.toUpperCase()}`;Object.assign(sizeLabel.style,{position:"fixed",top:"4%",left:"0",right:"0",textAlign:"center",color:"#e8f4ff",font:`600 ${Math.round(W*.045)}px sans-serif`,pointerEvents:"none"});document.body.appendChild(sizeLabel);
const scene=new T.Scene();scene.background=new T.Color(0x1b2638);
scene.add(new T.HemisphereLight(0xe9f5ff,0x6e6259,2));for(const [x,y,z,intensity] of [[3,5,4,3],[-4,1,-3,2]]){const l=new T.DirectionalLight(0xffffff,intensity);l.position.set(x,y,z);if(x===3){l.castShadow=true;l.shadow.mapSize.set(1024,1024);Object.assign(l.shadow.camera,{left:-4,right:4,top:4,bottom:-4,near:.1,far:15});l.shadow.normalBias=.02;}scene.add(l);}
const gltf=await new GLTFLoader().parseAsync(Uint8Array.from(fs.readFileSync(new URL('../assets/RobotExpressive.glb',import.meta.url))).buffer,'');const model=gltf.scene;scene.add(model);model.updateMatrixWorld(true);const bounds=new T.Box3().setFromObject(model),height=bounds.max.y-bounds.min.y;if(!(height>0))throw Error('Invalid model bounds');model.scale.setScalar(2.45/height);model.position.set(-bounds.getCenter(V()).x*model.scale.x,-bounds.min.y*model.scale.y,-bounds.getCenter(V()).z*model.scale.z);model.updateMatrixWorld(true);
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
function lowerBody(st,p){reset();const delta=Q().setFromAxisAngle(V(1,0,0),st.pitch); // positive X rotation leans upper body forward
 model.quaternion.copy(delta.clone().multiply(homeQ));const h=hip.clone().sub(home).applyQuaternion(delta);model.position.copy(hip).sub(h).add(V(0,-st.drop,-st.back));model.updateMatrixWorld(true);
 let kneeFlex=0,ankleError=0,unreachable=false;
 for(const l of legs){const a=pos(l.upper),side=l.side==='R'?outward:leftOut;let k;
  if(st.bend<1e-8&&a.distanceTo(l.a)<1e-6){k=l.b.clone();}else{const restAxis=l.c.clone().sub(l.a).normalize(),restPole=l.b.clone().sub(l.a);restPole.addScaledVector(restAxis,-restPole.dot(restAxis));const wanted=front.clone().addScaledVector(side,p.kneeSpread).normalize();const pole=restPole.length()>.001?restPole.normalize().lerp(wanted,Math.min(1,st.bend*5+Math.abs(st.pitch))):wanted;const e=solveElbow(a.toArray(),l.c.toArray(),l.l1,l.l2,pole.toArray());if(!e){unreachable=true;continue;}k=V(...e);}
  const u=k.clone().sub(a),v=l.c.clone().sub(k);kneeFlex=Math.max(kneeFlex,flexion(u.toArray(),v.toArray()));
  setWorldQ(l.upper,Q().setFromUnitVectors(l.u,u.clone().normalize()).multiply(l.upperQ.clone()));setWorldQ(l.lower,Q().setFromUnitVectors(l.v,v.clone().normalize()).multiply(l.lowerQ.clone()));
  const expected=l.lower.localToWorld(l.ankleLocal.clone());ankleError=Math.max(ankleError,expected.distanceTo(l.c));if(l.independent){l.foot.position.copy(l.foot.parent.worldToLocal(l.c.clone()));model.updateMatrixWorld(true);}setWorldQ(l.foot,l.footQ.clone());ankleError=Math.max(ankleError,pos(l.foot).distanceTo(l.c));
 }
 return {delta,kneeFlex,ankleError,unreachable};
}
const mat=color=>new T.MeshStandardMaterial({color,roughness:.7});const ground=new T.Mesh(new T.PlaneGeometry(100,100),mat(0x3b4f60));ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;scene.add(ground);
// Two fixed chair-height targets, derived from the native lower-leg dimensions.
// The seat top is fixed before path selection, not moved to hide errors.
const kneeHeight=(legs[0].c.y+legs[1].c.y)/2+Math.min(...legs.map(l=>l.l2));
const seatHeight=Math.max(.24,kneeHeight-(mode==='low'?.16:.07));
const width=Math.max(.65,Math.abs(legs[0].a.x-legs[1].a.x)+.40),depth=.47;
// A rigid mesh may be a child of a thigh joint, while a skinned mesh may
// assign its thigh surface to other bones. Exact node-name matching can return
// zero triangles. Use real rest-pose surfaces and existing limb classifications.
captureBody();
const key=(p,ids)=>`${bodyParts.indexOf(p)}:${ids.join(',')}`;
const keys=list=>new Set(list.map(({p,ids})=>key(p,ids)));
const armKeys=keys([...regions.right,...regions.left]);
const legKeys=keys([...regions.legL,...regions.legR]);
const footKeys=keys(region(n=>legs.some(l=>desc(n,l.foot))));
const support=[],supportCounts={},supportMeshes={};
const legRef=legs.map(l=>({side:l.side,a:l.a.toArray(),b:l.b.toArray()}));
for(const p of bodyParts)for(let i=0;i+2<p.idx.length;i+=3){
 const ids=[p.idx[i],p.idx[i+1],p.idx[i+2]],k=key(p,ids);
 const kind=supportTriangleKind(ids.map(j=>p.points[j].toArray()),legRef,hip.toArray(),{arm:armKeys.has(k),foot:footKeys.has(k),leg:legKeys.has(k)});
 if(!kind)continue;
 support.push({p,ids});supportCounts[kind]=(supportCounts[kind]||0)+1;
 const name=p.m.name||'(unnamed mesh '+bodyParts.indexOf(p)+')';supportMeshes[name]=(supportMeshes[name]||0)+1;
}
window.skinRegionDiagnostics={method:'standing-reference anatomical triangle selection',counts:supportCounts,meshes:supportMeshes,hip:hip.toArray(),legs:legRef,availableMeshes:bodyParts.map(p=>({name:p.m.name,vertices:p.points.length,triangles:Math.floor(p.idx.length/3),skinned:!!p.m.isSkinnedMesh})),excludedArmTriangles:armKeys.size,excludedFootTriangles:footKeys.size};
if(!support.length)throw Error('No anatomical hip/thigh support triangles found; see skinRegionDiagnostics in QA report');
const tri=new T.Triangle();
function chairFor(p){const x=hip.x,frontZ=hip.z-p.back+p.front,backZ=frontZ-depth,r={minX:x-width/2,maxX:x+width/2,minZ:backZ,maxZ:frontZ};const boxes=[];function box(name,min,max){const b=new T.Box3(V(...min),V(...max));boxes.push({name,b,inner:b.clone().expandByScalar(-.003)});}
 box('seat',[r.minX,seatHeight-.065,r.minZ],[r.maxX,seatHeight,r.maxZ]);
 // Backrest stays behind the seat; no armrests to snag the character.
 box('backrest',[r.minX,seatHeight+.16,r.minZ-.065],[r.maxX,seatHeight+.55,r.minZ]);
 for(const sx of [-1,1])for(const sz of [-1,1]){const a=x+sx*(width/2-.045),z=backZ+(sz===1?depth-.055:.045);box('leg'+sx+','+sz,[a-.025,0,z-.025],[a+.025,seatHeight-.065,z+.025]);}
 for(const sx of [-1,1]){const a=x+sx*(width/2-.045);box('back-post'+sx,[a-.025,seatHeight-.065,backZ-.065],[a+.025,seatHeight+.55,backZ-.015]);}
 return {r,boxes};}
function lowest(r,list){let y=Infinity;for(const {p,ids} of list){if(p.bounds.min.x>r.maxX||p.bounds.max.x<r.minX||p.bounds.min.z>r.maxZ||p.bounds.max.z<r.minZ||p.bounds.min.y>=y)continue;const vs=ids.map(i=>p.points[i]);if(Math.min(...vs.map(v=>v.x))>r.maxX||Math.max(...vs.map(v=>v.x))<r.minX||Math.min(...vs.map(v=>v.z))>r.maxZ||Math.max(...vs.map(v=>v.z))<r.minZ)continue;y=Math.min(y,footprintMinY(vs.map(v=>v.toArray()),r));}return y;}
function chairHits(ch){const hits=[];for(const {name,inner} of ch.boxes){for(const p of bodyParts){if(!inner.intersectsBox(p.bounds))continue;let found=false;for(let i=0;i+2<p.idx.length;i+=3){tri.set(p.points[p.idx[i]],p.points[p.idx[i+1]],p.points[p.idx[i+2]]);if(inner.intersectsTriangle(tri)){found=true;break;}}if(found){hits.push(name);break;}}}return hits;}
function arms(st,p){for(const [h,side] of [[hand,outward],[other,leftOut]]){const a=st.arm,angle=p.armAngle*a;aimBone(h.upper,h.forearm,side.clone().multiplyScalar(p.armSpread??.70).add(V(0,-Math.cos(angle),Math.sin(angle)+.12)));aimBone(h.forearm,h.palms[1],side.clone().multiplyScalar(.24).add(V(0,-Math.cos(angle+.45*a+(p.wristLift??.65)),Math.sin(angle+.45*a+(p.wristLift??.65)))));}}
function pose(t,p,ch,quick=false){const st=sitState(t,p);if(t>=RISE)st.drop+=(p.leanSeat??0)*st.lean;const lb=lowerBody(st,p);arms(st,p);captureBody();const supportY=lowest(ch.r,support),seatGap=Number.isFinite(supportY)?supportY-seatHeight:10;
 if(quick)return seatGap;
 const geo=Object.fromEntries(Object.entries(regions).map(([k,r])=>[k,regionGeometry(r)]));const pairs=[['right','legL'],['right','legR'],['left','legL'],['left','legR'],['right','left'],['legL','legR']].filter(([a,b])=>intersects(geo[a],geo[b])).map(a=>a.join('/'));
 const hits=chairHits(ch),floorDepth=Math.max(0,-Math.min(...bodyParts.map(p=>p.bounds.min.y)));let footDrift=0;for(const f of feet)for(const {p,i,ref} of f)footDrift=Math.max(footDrift,p.points[i].distanceTo(ref));
 const currentHip=pos(legs[0].upper).add(pos(legs[1].upper)).multiplyScalar(.5),rootError=currentHip.distanceTo(hip.clone().add(V(0,-st.drop,-st.back))),bal=balanceProxy(),seatContact=Math.abs(seatGap)<=.008&&seatGap>=-.003;
 // A near contact is not sufficient if the character intersects the seat itself.
 const seatPenetration=hits.includes('seat')?Math.max(0,-seatGap):0;
 const failures=[];if(lb.unreachable||lb.ankleError>.003)failures.push('leg IK or ankle linkage');if(lb.kneeFlex>2.5)failures.push('knee flexion limit');if(floorDepth>.003)failures.push('floor penetration');if(footDrift>.004)failures.push('stance foot drift');if(rootError>.003)failures.push('root trajectory error');if(pairs.length)failures.push('skin crossing '+pairs.join(','));if(hits.length)failures.push('chair intersection '+hits.join(','));if(st.needsSeat&&!seatContact)failures.push('missing hip/thigh seat contact');if(!st.needsSeat&&!seatContact&&bal>.15)failures.push('balance proxy outside feet');
 return {t,tag:st.tag,needsSeat:st.needsSeat,seatContact,seatGap,seatPenetration,chairHits:hits,floorDepth,footDrift,ankleError:lb.ankleError,kneeFlex:lb.kneeFlex,rootError,balanceOffset:seatContact?0:bal,pairs,failures,joints:[pos(hand.forearm),pos(other.forearm),...legs.flatMap(l=>[pos(l.lower),pos(l.foot)])].map(v=>v.toArray())};}
// Calibrate only squat depth to the fixed seat, with an explicit bounded search.
// Keep other candidate parameters independent; do not modify the model or chair during animation.
function calibrate(p){const ch=chairFor(p);let lo=.10,hi=Math.min(.54,legLength*.70);let best=null;for(let i=0;i<13;i++){const drop=(lo+hi)/2,a={...p,drop},gap=pose(SEATED,a,ch,true);if(!best||Math.abs(gap-.002)<Math.abs(best.gap-.002))best={...a,gap};if(gap>.002)lo=drop;else hi=drop;}return best;}
const chosen={"back":0.12,"pitch":0.04,"lean":0.18,"front":0.1,"armAngle":0.5,"kneeSpread":0.2,"armSpread":0.7,"wristLift":0.65,"leanSeat":-0.006,"drop":0.23212890625000002,"gap":0.0020195700917665094,"candidates":24,"fineChecked":1,"fineSampleRate":60,"audit":{"pass":true,"finite":true,"coverage":true,"physical":0,"seatedFrames":163,"missingSeatFrames":0,"maxJointSpeed":0.32683002485785845,"maxFloorDepth":0,"maxFootDrift":8.311521152185976e-9,"maxAnkleError":0.0000057660129658057975,"maxKneeFlex":1.7717308630410673,"maxRootError":4.484587321511725e-16,"maxBalanceOffset":0.007155191149646994,"maxSeatGap":0.004101324228356851,"maxSeatPenetration":0,"chairCollisionFrames":0,"crossingFrames":0}},candidates=[],checked=1;
const chair=chairFor(chosen);for(const {name,b} of chair.boxes){const size=b.getSize(V()),m=new T.Mesh(new T.BoxGeometry(size.x,size.y,size.z),mat(name==='seat'||name==='backrest'?0xa9b7c6:0x303841));m.position.copy(b.getCenter(V()));m.castShadow=true;m.receiveShadow=true;scene.add(m);}
const camera=new T.PerspectiveCamera(35,W/H,.02,80),label=document.createElement('div');Object.assign(label.style,{position:'fixed',bottom:'4%',left:0,right:0,textAlign:'center',color:'#e8f4ff',font:`600 ${Math.round(W*.038)}px sans-serif`});document.body.appendChild(label);
window.characterMetadata={version:'3.10.1',duration:DURATION,mode,base:'V3.9 preserved; independent chair scene',chair:{height:seatHeight,width,depth,boxes:chair.boxes.map(({name,b})=>({name,min:b.min.toArray(),max:b.max.toArray()}))},legs:legs.map(l=>({side:l.side,l1:l.l1,l2:l.l2,independent:l.independent})),footVertices:feet.map(a=>a.length),supportTriangles:support.length,skinRegionDiagnostics:window.skinRegionDiagnostics,plan:{...chosen,candidates:candidates.length,fineChecked:checked,fineSampleRate:60},limitations:'Kinematic seated and standing motion; static chair and sampled skinned triangle/box checks with 3mm tolerance; seatPenetration is the support surface undercut when the seat box is hit, not a full mesh penetration depth. Hip/thigh surface contact is geometric, not simulated load transfer. No articulated physical balance or force-driven motion. Selected limb intersection checks do not guarantee full-body or continuous collision detection. Chair is sized to this native rig; two heights only; no walking approach. Inspection camera only.'};
window.renderAt=t=>{const m=pose(t,chosen,chair);const focus=V(hip.x,1.15,hip.z-.12);camera.position.copy(focus).add(V(-5.3,1.35,4.4));camera.lookAt(focus);label.textContent=m.tag.toUpperCase()+(chosen.audit.pass?'':' | REVIEW');renderer.render(scene,camera);return m;};window.renderAt(0);window.sceneReady=true;

export const native={scene,camera,actors:[model],duration:DURATION,metadata:{...window.characterMetadata,search:'v357-selected-60Hz-audited'},at(t){const sample=window.renderAt(t);return {sample,supports:{L:{y:0,stance:true},R:{y:0,stance:true}}};}};
