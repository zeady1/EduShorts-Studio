import assert from 'node:assert/strict';import {mapNativeHand,sourceCurl,curlAngle,testState} from './adapter-math.mjs';
const bones=[];function bone(name,parent){const b={name,parent};bones.push(b);return b;}const upper=bone('UpperArmR'),lower=bone('LowerArmR',upper);for(const n of ['Palm1','Palm2','Palm3'])bone(n+'R',lower);for(const [a,b] of [['Index','Index2'],['Middle1','Middle2'],['Ring1','Ring2'],['Thumb','Thumb2']])bone(b+'R',bone(a+'R',lower));
assert.equal(mapNativeHand(bones,'R').fingers.length,4);assert.throws(()=>mapNativeHand(bones.filter(b=>b.name!=='Index2R'),'R'));assert.ok(Math.abs(sourceCurl()-.48)<1e-9);assert.equal(curlAngle(0),0);assert.ok(curlAngle(.5)<curlAngle(1));assert.equal(testState(7.99).tag,'release');assert.equal(testState(4.5).tag,'carry-turn');console.log('PASS: 7 adapter math / rig mapping assertions (synthetic rig only)');

import {accepted,refine} from './fit.mjs';
const m=(x)=>({gaps:[Math.abs(x[0]-.5),.04,.04,Math.abs(x[1]-.3),0],depth:0,palmGap:0});assert.ok(!accepted(m([0,0])));assert.ok(accepted(m([.5,.3])));assert.ok(!accepted({...m([.5,.3]),depth:.004}));const r=refine([0,0],[[0,1],[0,1]],[.25,.15],m,12);assert.ok(r.pass);console.log('PASS: 4 synthetic fit/contact assertions');
import {sizeOf,sizes} from './sizes.mjs';
assert.deepEqual(Object.values(sizes),[.084,.12,.16]);assert.throws(()=>sizeOf('bad'));assert.ok(!accepted({...m([.5,.3]),crossings:1}));assert.ok(!accepted({...m([.5,.3]),pathCrossings:1}));
const fixed=refine([.5,.3,100],[[0,1],[0,1],[.06,.06]],[.1,.1,1],m,4);assert.equal(fixed.x[2],.06);
const avoid=x=>({...m([.5,.3]),crossings:x[0]>.1?1:0});assert.ok(refine([.5],[[0,1]],[.5],avoid,6).pass);
console.log('PASS: 6 fixed diameter / collision penalty synthetic assertions');
import {solveElbow,timeline,DURATION} from './interaction.mjs';import {largeGrip} from './calibration.mjs';
const e=solveElbow([0,0,0],[1,0,0],1,1,[0,-1,0]);assert.ok(e);assert.ok(Math.abs(Math.hypot(...e)-1)<1e-10);assert.ok(Math.abs(Math.hypot(e[0]-1,e[1],e[2])-1)<1e-10);assert.ok(e[1]<0);assert.equal(solveElbow([0,0,0],[3,0,0],1,1,[0,-1,0]),null);assert.equal(solveElbow([0,0,0],[1,0,0],1,1,[1,0,0]),null);assert.equal(timeline(3).held,true);assert.equal(timeline(9).held,false);assert.equal(timeline(9).lift,0);assert.equal(timeline(9).grip,1);assert.equal(timeline(11).grip,0);assert.equal(timeline(5).lift,1);assert.equal(timeline(DURATION).tag,'rest');assert.equal(largeGrip.length,16);assert.ok(largeGrip.every(Number.isFinite));console.log('PASS: 15 IK, timeline and calibration-data synthetic assertions');
import {carryTimeline,gaitBlend,stanceStep,stanceWeights,pathAt,WALK_START,WALK_END} from './gait.mjs';
assert.equal(carryTimeline(2).held,false);assert.equal(carryTimeline(3).held,true);assert.equal(carryTimeline(5.3).tag,'hold');assert.equal(carryTimeline(6).tag,'walk');assert.equal(carryTimeline(11).tag,'carry-stop');assert.equal(gaitBlend(WALK_START),0);assert.equal(gaitBlend(7),1);assert.equal(gaitBlend(WALK_END),0);assert.deepEqual(stanceWeights(0,.1),[1,0]);assert.deepEqual(stanceWeights(.01,.01),[.5,.5]);const step=stanceStep([{x:0,y:0,z:0},{x:0,y:.1,z:0}],[{x:0,y:0,z:-.02},{x:0,y:.1,z:.03}]);assert.ok(Math.abs(step.delta[1]-.02)<1e-10);assert.equal(step.weightedResidual,0);assert.deepEqual(pathAt([[0,0],[0,1]],WALK_START-1),[0,0]);assert.deepEqual(pathAt([[0,0],[0,1]],WALK_END),[0,1]);console.log('PASS: 14 synthetic gait, stance and timeline assertions');
import {bindNativeGait,belongsToLowerLeg} from './gait-binding.mjs';
const rigRoot={name:'Root'},body={name:'Body',parent:rigRoot};const nativeNodes=[rigRoot,body];const nativeTracks=[];
for(const side of ['L','R']){const upper={name:'UpperLeg'+side,parent:body},lower={name:'LowerLeg'+side,parent:upper},foot={name:'Foot'+side,parent:rigRoot};nativeNodes.push(upper,lower,foot);for(const [n,p] of [[upper,'quaternion'],[lower,'quaternion'],[foot,'position'],[foot,'quaternion']])nativeTracks.push({name:`${n.name}.${p}`,getValueSize:()=>p==='position'?3:4});}
nativeTracks.push({name:'UpperArmR.quaternion',getValueSize:()=>4},{name:'Body.position',getValueSize:()=>3});
const bound=bindNativeGait(nativeNodes,nativeTracks);assert.equal(bound.bindings.length,8);assert.equal(bound.legs[0].foot.parent,rigRoot);assert.ok(bound.bindings.some(b=>b.track.name==='UpperLegL.quaternion'));assert.ok(bound.bindings.some(b=>b.track.name==='FootR.position'));assert.ok(!bound.bindings.some(b=>b.track.name.startsWith('UpperArm')||b.track.name.startsWith('Body')));assert.ok(belongsToLowerLeg(bound.legs[0].lower,bound.legs[0]));assert.ok(belongsToLowerLeg(bound.legs[0].foot,bound.legs[0]));assert.ok(!belongsToLowerLeg(bound.legs[1].foot,bound.legs[0]));assert.ok(!belongsToLowerLeg(body,bound.legs[0]));assert.throws(()=>bindNativeGait(nativeNodes,nativeTracks.filter(t=>t.name!=='LowerLegL.quaternion')),/LowerLegL.quaternion/);assert.throws(()=>bindNativeGait([...nativeNodes,{name:'UpperLegL'}],nativeTracks),/Ambiguous/);assert.equal(bindNativeGait(nativeNodes,nativeTracks.filter(t=>!t.name.startsWith('Foot'))).bindings.length,4);console.log('PASS: 12 gait binding assertions with detached native foot controls (synthetic rig)');
import * as loco from './locomotion.mjs';
assert.equal(loco.DURATION,15);assert.equal(loco.carryTimeline(6).tag,'walk');assert.equal(loco.carryTimeline(7.5).tag,'accelerate');assert.equal(loco.carryTimeline(9).tag,'run');assert.equal(loco.carryTimeline(11).tag,'decelerate');assert.equal(loco.carryTimeline(12.5).tag,'walk-out');assert.equal(loco.carryTimeline(14).tag,'carry-stop');assert.ok(loco.carryTimeline(9).held);assert.equal(loco.runMix(7),0);assert.equal(loco.runMix(8.2),1);assert.equal(loco.runMix(12),0);assert.equal(loco.gaitBlend(13.5),0);const phases=loco.phaseTable(1,.5);assert.equal(phases.length,961);assert.ok(phases.every((v,i)=>i===0||v>phases[i-1]));assert.ok(phases[480]-phases[479]>phases[60]-phases[59]);assert.ok(loco.phaseAt(phases,9)>=0&&loco.phaseAt(phases,9)<1);assert.throws(()=>loco.phaseTable(0,1));const base=[.24,0,.12,-.1,.85];assert.deepEqual(loco.armSwing(base,5.5,.4,.65,.2),base);assert.deepEqual(loco.armSwing(base,13.5,.4,.65,.2),base);assert.ok(loco.armSwing(base,9,.4,.65,.2)[1]<0);assert.ok(loco.armSwing(base,9,-.4,.65,.2)[1]>0);assert.ok(loco.armSwing(base,9,100,.65,.2)[1]>=-.65);const pth=Array.from({length:961},(_,i)=>[0,i/120*2]);assert.ok(Math.abs(loco.meanPathSpeed(pth,8.2,10.8)-2)<1e-9);assert.deepEqual(loco.pathAt(pth,15),pth.at(-1));assert.ok(loco.movingTag('run')&&!loco.movingTag('carry-stop'));console.log('PASS: 25 synthetic locomotion schedule, blend, swing and root path assertions');
import {secureGrasp,gripLoss,optimizeGrip} from './grasp-fit.mjs';
import {flightClearance,rootStep,supportResidual} from './run-support.mjs';
const strong={gaps:[.001,.001,.03,.001,.001],depth:0,palmGap:.001};
assert.ok(secureGrasp(strong));assert.ok(!secureGrasp({...strong,gaps:[.001,.04,.03,.001,.001]}));assert.ok(!secureGrasp({...strong,palmGap:.005}));assert.ok(!secureGrasp({...strong,crossings:1}));assert.ok(!secureGrasp({...strong,pathCrossings:1}));assert.ok(!secureGrasp({...strong,depth:.004}));assert.ok(gripLoss(strong)<gripLoss({...strong,gaps:[.001,.04,.03,.001,.001]}));const opt=optimizeGrip([.04],[[0,.04]],[.02],x=>({...strong,gaps:[.001,x[0],.03,.001,.001]}));assert.ok(opt.pass);
assert.equal(flightClearance(.1,0,0,1),0);assert.equal(flightClearance(.1,0,1,1),.1);assert.equal(flightClearance(.2,0,1,1),.14);assert.equal(flightClearance(-.1,0,1,1),0);
const before=[{x:0,y:0,z:0},{x:0,y:.1,z:0}],after=[{x:0,y:0,z:-.02},{x:0,y:.1,z:.1}];const planted=rootStep(before,after,false,[0,0],.01);assert.equal(planted.delta[1],.02);assert.equal(supportResidual(before,after,planted.delta,planted.weights),0);assert.equal(rootStep(before,after,true,[0,.03],.01).delta[1],.03);assert.equal(rootStep(after,before,false,[0,0],.01).delta[1],0);console.log('PASS: 16 synthetic stronger-grip, flight, forward-root and stance-residual assertions');
import {wrappedGrasp,wrapLoss,refineWrap,enclosure} from './wrap-fit.mjs';
const wrapped={gaps:[.0005,.0007,.009,.0008,.0005],depth:0,palmGap:.0005,normals:[[0,-1,0],[1,0,0],[0,0,1],[-1,0,0],[0,1,0]],crossings:0,pathCrossings:0};
assert.ok(wrappedGrasp(wrapped));assert.equal(enclosure(wrapped.gaps,wrapped.normals).palmDot,-1);assert.equal(enclosure(wrapped.gaps,wrapped.normals).thumbDot,-1);
const pinched={...wrapped,normals:Array.from({length:5},()=>[0,1,0])};assert.ok(!wrappedGrasp(pinched));assert.ok(wrapLoss(pinched)>wrapLoss(wrapped));
assert.ok(!wrappedGrasp({...wrapped,palmGap:.00368}));assert.ok(!wrappedGrasp({...wrapped,gaps:[.0005,.007,.009,.0008,.0005]}));assert.ok(!wrappedGrasp({...wrapped,crossings:1}));assert.ok(!wrappedGrasp({...wrapped,pathCrossings:1}));assert.ok(!wrappedGrasp({...wrapped,depth:.0031}));assert.ok(!wrappedGrasp({...wrapped,normals:undefined}));assert.equal(wrapLoss({...wrapped,normals:undefined}),Infinity);
const rwrap=refineWrap([.004],[[0,.01]],[.002],x=>({...wrapped,gaps:[.0005,.0007,.009,.0008,x[0]],palmGap:x[0]}));assert.ok(rwrap.pass);assert.ok(rwrap.m.palmGap<=.002);
console.log('PASS: 14 synthetic wrap, opposition, and grasp tolerance assertions');
import {yawAt,turnTag,rotateXZ,steeringStep,turnMode} from './turning.mjs';
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-9);
near(yawAt(5),0);near(yawAt(8.1),Math.PI/2);near(yawAt(8.2),Math.PI/2);near(yawAt(11.7),-Math.PI/2);near(yawAt(13,'full'),2*Math.PI);near(yawAt(15,'full'),2*Math.PI);assert.equal(turnTag(7),'turn-90');assert.equal(turnTag(9),'turn-180');assert.equal(turnTag(9,'full'),'turn-360');assert.equal(turnTag(13.2,'full'),null);assert.throws(()=>turnMode('invalid'));near(rotateXZ([0,1],Math.PI/2)[0],1);near(rotateXZ([0,1],Math.PI/2)[1],0);
const steer={delta:[0,.02],prev:[[.2,0],[-.2,0]],now:[[.2,-.02],[-.2,.02]],weights:[1,0],air:false,yaw0:0,yaw1:0,dt:1/120};
const straight=steeringStep(steer);assert.deepEqual(straight.delta,steer.delta);near(straight.residual,0);const bent=steeringStep({...steer,yaw1:.01});assert.ok(bent.residual<bent.uncorrectedResidual);assert.ok(Math.hypot(...bent.correction)<=1/120+1e-12);const airborne=steeringStep({...steer,yaw1:.01,air:true});assert.deepEqual(airborne.correction,[0,0]);near(airborne.residual,0);assert.throws(()=>steeringStep({...steer,dt:0}));
for(const mode of ['combined','full']){let max=0;for(let i=1;i<=1800;i++)max=Math.max(max,Math.abs(yawAt(i/120,mode)-yawAt((i-1)/120,mode))*120);assert.ok(max<3);}
console.log('PASS: 22 synthetic steering / heading / stance-correction assertions');
import {transferState,handContact,transferAudit,TRANSFER_DURATION} from './transfer.mjs';
assert.equal(TRANSFER_DURATION,20);assert.equal(transferState(2).owner,'table');assert.equal(transferState(5).owner,'R');assert.equal(transferState(9.25).owner,'both');assert.equal(transferState(10).owner,'L');assert.equal(transferState(12).leftAway,.5);assert.equal(transferState(16.25).owner,'both');assert.equal(transferState(17).owner,'R');assert.equal(transferState(20).centre,0);
for(const t of [9,9.49,16,16.49]){const a=transferState(t);assert.equal(a.rGrip,1);assert.equal(a.lGrip,1);assert.equal(a.right,1);assert.equal(a.left,1);}
for(let i=150;i<600;i++){const a=transferState(i/30),b=transferState((i+1)/30);for(const key of ['centre','right','left','rGrip','lGrip','leftAway'])assert.ok(Math.abs((a[key]||0)-(b[key]||0))<.06,`${key} discontinuity ${i}`);}
const contact={gaps:[.001,.001,.03,.001,.001],depth:0,contacts:3,palmGap:.001,crossings:0};assert.ok(handContact(contact));assert.ok(!handContact({...contact,crossings:1}));assert.ok(!handContact({...contact,depth:.004}));assert.ok(!handContact({...contact,palmGap:.005}));
const clean=['dual-RL','dual-LR','left-carry','right-finish'].map(tag=>({tag,owner:'both',rContact:true,lContact:true,rStrict:true,lStrict:true,failures:[]}));assert.ok(transferAudit(clean).pass);assert.ok(!transferAudit(clean.slice(1)).pass);assert.ok(!transferAudit(clean.map((s,i)=>i===0?{...s,lStrict:false}:s)).pass);assert.ok(!transferAudit(clean.map((s,i)=>i===1?{...s,failures:['collision']}:s)).pass);
console.log('PASS: synthetic bilateral transfer timeline, continuity, contact and QA assertions');
import {approachDirection,stagedAnchor,carryAnchor,pathScore,comparePaths} from './transfer-path.mjs';
const park=[.4,.7,.2],center=[0,1,.6],dir=approachDirection([1,0,0],[1,0,0]);
assert.deepEqual(stagedAnchor(park,center,dir,0),park);assert.deepEqual(stagedAnchor(park,center,dir,1),center);assert.deepEqual(stagedAnchor(park,center,dir,.76),[.22,1,.6]);
assert.ok(stagedAnchor(park,center,dir,.38)[2]>(park[2]+center[2])/2);assert.ok(Math.abs(Math.hypot(...approachDirection([1,0,0],[0,0,1]))-1)<1e-12);
assert.deepEqual(carryAnchor(park,center,0),park);assert.deepEqual(carryAnchor(park,center,1),center);assert.ok(carryAnchor(park,center,.5)[2]>.4);
for(const u of [.76,1]){const a=stagedAnchor(park,center,dir,u-1e-7),b=stagedAnchor(park,center,dir,u);assert.ok(Math.hypot(...a.map((v,i)=>v-b[i]))<1e-5);}
const baseTransfer={owner:'both',rContact:true,lContact:true,rError:0,lError:0,bodyDepth:0,interArmCrossing:false,failures:[]};
const goodPath=pathScore([baseTransfer]);assert.ok(goodPath.pass);const legacyPath=pathScore([{...baseTransfer,failures:['right enclosure QA']}]);assert.ok(legacyPath.pass);assert.equal(legacyPath.strict,1);
const collisionPath=pathScore([{...baseTransfer,interArmCrossing:true,failures:['inter-arm skin crossing']}]);assert.ok(!collisionPath.pass);assert.equal(collisionPath.crossings,1);assert.ok(comparePaths({audit:goodPath},{audit:collisionPath})<0);
const badContact=pathScore([{...baseTransfer,rContact:false,failures:['right contact insufficient']}]);assert.ok(!badContact.pass);assert.equal(badContact.contact,1);assert.ok(!pathScore([]).pass);
assert.ok(!pathScore([{...baseTransfer,rError:null,failures:['arm target unreachable or endpoint error']}]).pass);
assert.equal(pathScore([{...baseTransfer,bodyDepth:.02448,failures:['ball/skin penetration > 3 mm']}]).depth,.02448);
assert.ok(comparePaths({audit:legacyPath},{audit:badContact})<0);
console.log('PASS: 22 synthetic path / approach / geometry gate assertions');
assert.ok(!pathScore([{...baseTransfer,tag:'dual-RL'}],true).pass);
assert.ok(pathScore([{...baseTransfer,tag:'dual-RL'},{...baseTransfer,tag:'dual-LR'}],true).pass);
assert.ok(!pathScore([{...baseTransfer,bodyDepth:.01}]).pass);
console.log('PASS: 3 gate coverage and fail-safe assertions');

// V3.7 floor pickup timeline and quality gate regression (synthetic, no GLB).
{
 const {floorState,pickupAudit,comparePickup,flexion,PICKUP_DURATION,GRASP_TIME}=await import('./floor-pickup.mjs');
 const assert=(await import('node:assert/strict')).default;
 assert.equal(PICKUP_DURATION,12);assert.equal(GRASP_TIME,5.5);
 for(const [t,tag] of [[0,'ready'],[1,'crouch-reach'],[4,'close'],[5.5,'stand-with-ball'],[9.5,'hold'],[12,'hold']])assert.equal(floorState(t).tag,tag);
 for(let i=0;i<=720;i++){const t=i/60,s=floorState(t);assert.ok([s.bend,s.reach,s.grip,s.rise].every(x=>x>=0&&x<=1));assert.equal(s.held,t>=5.5);if(s.held)assert.equal(s.grip,1);if(!s.held)assert.equal(s.rise,0);}
 for(const t of [1,4,5.5,9.5])for(const k of ['bend','reach','grip','rise'])assert.ok(Math.abs(floorState(t-1e-5)[k]-floorState(t+1e-5)[k])<1e-6);
 assert.equal(flexion([0,-1,0],[0,-1,0]),0);assert.ok(Math.abs(flexion([0,-1,0],[0,0,1])-Math.PI/2)<1e-12);assert.equal(flexion([0,0,0],[0,0,1]),Infinity);
 const sample=t=>({...floorState(t),physical:[],strict:true,contact:true,depth:0,footDrift:0,balanceOffset:0,kneeFlex:0,endpointError:0});const a=[0,2,4.5,7,10].map(sample);
 assert.ok(pickupAudit(a).pass);assert.ok(!pickupAudit(a.slice(1)).pass);const b=a.map(x=>({...x,strict:false}));assert.ok(pickupAudit(b).geometryPass);assert.ok(!pickupAudit(b).pass);const c=a.map(x=>({...x,physical:['collision']}));assert.ok(!pickupAudit(c).geometryPass);assert.ok(comparePickup({audit:pickupAudit(a)},{audit:pickupAudit(c)})<0);assert.ok(!pickupAudit(a.map(x=>({...x,contact:false}))).geometryPass);
 console.log('V3.7 synthetic floor pickup timeline, continuity, flexion and geometry/strict gates PASS');
}
{
 const {pickupAudit}=await import('./floor-pickup.mjs');const assert=(await import('node:assert/strict')).default;
 const a=[{t:0,tag:'ready'},{t:1,tag:'crouch-reach'},{t:4,tag:'close'},{t:5.5,tag:'stand-with-ball'},{t:10,tag:'hold'}].map(x=>({...x,held:x.t>=5.5,physical:[],contact:true,strict:true,depth:0,footDrift:0,balanceOffset:0,kneeFlex:0,endpointError:0,jointPositions:[[0,0,0]]}));
 assert.equal(pickupAudit(a).maxJointSpeed,0);assert.ok(pickupAudit(a).geometryPass);a[1].jointPositions=[[5,0,0]];assert.equal(pickupAudit(a).continuous,false);assert.ok(!pickupAudit(a).geometryPass);
 console.log('V3.7 synthetic joint continuity gate PASS');
}
