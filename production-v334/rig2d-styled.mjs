// V3.35 bespoke illustrated 2D body rig.
// Existing GLB skeleton remains an invisible, read-only motion driver.
// Every visible part is a planar vector mesh rendered in the 3D camera/depth context.
import * as T from '../.vite-v319/deps/three.js';

const REQUIRED=['Body','Head','UpperArmL','LowerArmL','Palm2L','UpperArmR','LowerArmR','Palm2R','UpperLegL','LowerLegL','FootL','UpperLegR','LowerLegR','FootR'];
const V=()=>new T.Vector3();
const OUTLINE=0x26313b;

export const CHARACTER_PROFILES=Object.freeze([
 {id:'athletic-blue',label:'Athletic',shirt:0x287fa5,shirtShade:0x15516f,shirtLight:0x69b7cf,pants:0x34435f,skin:0xf1bd98,skinShade:0xc98268,hair:0x392c2c,shoe:0x263341,sole:0xe2d9ca,torsoWidth:1.00,torsoHeight:1.00,headWidth:.185,headHeight:.222,arm:.158,forearm:.122,thigh:.165,shin:.132,hairStyle:'textured'},
 {id:'relaxed-orange',label:'Relaxed',shirt:0xd87932,shirtShade:0x95491f,shirtLight:0xf3ad62,pants:0x46435b,skin:0xe7ad86,skinShade:0xb96f54,hair:0x2f292b,shoe:0x28313c,sole:0xe2d9ca,torsoWidth:1.07,torsoHeight:1.04,headWidth:.184,headHeight:.218,arm:.15,forearm:.118,thigh:.17,shin:.135,hairStyle:'side-swept'},
 {id:'slim-green',label:'Slim',shirt:0x4f927a,shirtShade:0x2e6554,shirtLight:0x8ac5a5,pants:0x394b52,skin:0xeab99b,skinShade:0xbd8268,hair:0x47362e,shoe:0x28343a,sole:0xe6dfd2,torsoWidth:.92,torsoHeight:1.00,headWidth:.178,headHeight:.220,arm:.145,forearm:.112,thigh:.15,shin:.125,hairStyle:'side-swept'},
 {id:'stocky-purple',label:'Stocky',shirt:0x765ca6,shirtShade:0x49386f,shirtLight:0xb29bd7,pants:0x39405a,skin:0xe6ad87,skinShade:0xb96f54,hair:0x30272c,shoe:0x28313c,sole:0xe2d9ca,torsoWidth:1.18,torsoHeight:1.06,headWidth:.190,headHeight:.222,arm:.17,forearm:.132,thigh:.18,shin:.14,hairStyle:'textured'}
]);

function geoFromShape(draw,steps=20){const s=new T.Shape();draw(s);s.closePath();return new T.ShapeGeometry(s,steps);}
function capsuleGeometry(){return geoFromShape(s=>{s.moveTo(-.58,1);s.bezierCurveTo(-1.08,.76,-1.08,-.76,-.58,-1);s.quadraticCurveTo(0,-1.12,.58,-1);s.bezierCurveTo(1.08,-.76,1.08,.76,.58,1);s.quadraticCurveTo(0,1.12,-.58,1);},16);}
function torsoGeometry(variant=0){
 return geoFromShape(s=>{
  const waist=variant===0?.63:.73,hip=variant===0?.78:.86;
  s.moveTo(-.72,1.0);
  s.bezierCurveTo(-.92,.99,-1.02,.82,-.98,.58);
  s.bezierCurveTo(-.95,.35,-.78,.16,-waist,-.18);
  s.bezierCurveTo(-.68,-.48,-.76,-.78,-hip,-.91);
  s.bezierCurveTo(-.48,-1.08,.48,-1.08,hip,-.91);
  s.bezierCurveTo(.76,-.78,.68,-.48,waist,-.18);
  s.bezierCurveTo(.78,.16,.95,.35,.98,.58);
  s.bezierCurveTo(1.02,.82,.92,.99,.72,1.0);
  s.bezierCurveTo(.42,1.08,-.42,1.08,-.72,1.0);
 },28);
}
function pelvisGeometry(){return geoFromShape(s=>{s.moveTo(-.88,.92);s.bezierCurveTo(-1,.48,-.74,.05,-.68,-.62);s.quadraticCurveTo(0,-1.08,.68,-.62);s.bezierCurveTo(.74,.05,1,.48,.88,.92);s.quadraticCurveTo(0,1.08,-.88,.92);},20);}
function headGeometry(){return geoFromShape(s=>{
 s.moveTo(0,1);s.bezierCurveTo(.64,1,.98,.58,.94,.08);s.bezierCurveTo(.91,-.42,.62,-.82,.28,-.98);s.bezierCurveTo(.12,-1.05,-.12,-1.05,-.28,-.98);s.bezierCurveTo(-.62,-.82,-.91,-.42,-.94,.08);s.bezierCurveTo(-.98,.58,-.64,1,0,1);
},28);}
function upperArmGeometry(){return geoFromShape(s=>{
 s.moveTo(-.62,1);s.bezierCurveTo(-.94,.84,-.92,.46,-.70,.12);s.bezierCurveTo(-.55,-.18,-.46,-.64,-.36,-1);s.quadraticCurveTo(0,-1.10,.36,-1);s.bezierCurveTo(.46,-.64,.55,-.18,.70,.12);s.bezierCurveTo(.92,.46,.94,.84,.62,1);s.quadraticCurveTo(0,1.12,-.62,1);
},22);}
function forearmGeometry(){return geoFromShape(s=>{
 s.moveTo(-.56,1);s.bezierCurveTo(-.78,.78,-.70,.40,-.52,.08);s.bezierCurveTo(-.42,-.25,-.36,-.72,-.30,-1);s.quadraticCurveTo(0,-1.06,.30,-1);s.bezierCurveTo(.36,-.72,.42,-.25,.52,.08);s.bezierCurveTo(.70,.40,.78,.78,.56,1);s.quadraticCurveTo(0,1.08,-.56,1);
},22);}
function thighGeometry(){return geoFromShape(s=>{
 s.moveTo(-.72,1);s.bezierCurveTo(-.98,.74,-.86,.38,-.66,.06);s.bezierCurveTo(-.54,-.30,-.48,-.74,-.42,-1);s.quadraticCurveTo(0,-1.10,.42,-1);s.bezierCurveTo(.48,-.74,.54,-.30,.66,.06);s.bezierCurveTo(.86,.38,.98,.74,.72,1);s.quadraticCurveTo(0,1.12,-.72,1);
},22);}
function shinGeometry(){return geoFromShape(s=>{
 s.moveTo(-.58,1);s.bezierCurveTo(-.76,.74,-.67,.38,-.50,.05);s.bezierCurveTo(-.40,-.34,-.34,-.74,-.28,-1);s.quadraticCurveTo(0,-1.08,.28,-1);s.bezierCurveTo(.34,-.74,.40,-.34,.50,.05);s.bezierCurveTo(.67,.38,.76,.74,.58,1);s.quadraticCurveTo(0,1.10,-.58,1);
},22);}
function hairGeometry(style){return geoFromShape(s=>{
 if(style==='side-swept'){
  s.moveTo(-.98,-.04);s.bezierCurveTo(-1.06,.58,-.62,1.12,.08,1.10);s.bezierCurveTo(.58,1.12,1.04,.82,1,.18);s.bezierCurveTo(.82,.42,.55,.40,.30,.58);s.bezierCurveTo(.08,.30,-.18,.36,-.40,.56);s.bezierCurveTo(-.55,.30,-.76,.16,-.98,-.04);
 }else{
  s.moveTo(-.98,-.02);s.bezierCurveTo(-1.04,.62,-.66,1.10,0,1.10);s.bezierCurveTo(.70,1.10,1.04,.62,.98,-.02);s.lineTo(.72,.20);s.lineTo(.48,.10);s.lineTo(.20,.30);s.lineTo(-.06,.12);s.lineTo(-.34,.28);s.lineTo(-.62,.12);s.closePath();
 }
},24);}
function collarGeometry(){return geoFromShape(s=>{s.moveTo(-.56,.62);s.lineTo(0,-.16);s.lineTo(.56,.62);s.lineTo(.27,.78);s.lineTo(0,.35);s.lineTo(-.27,.78);},12);}
function pocketGeometry(){return geoFromShape(s=>{s.moveTo(-.92,.88);s.quadraticCurveTo(0,1.04,.92,.88);s.lineTo(.82,-.74);s.quadraticCurveTo(0,-1.02,-.82,-.74);},12);}
function beltGeometry(){return geoFromShape(s=>{s.moveTo(-1,.52);s.quadraticCurveTo(0,.68,1,.52);s.lineTo(.98,-.52);s.quadraticCurveTo(0,-.68,-.98,-.52);},12);}
function shoeGeometry(){return geoFromShape(s=>{s.moveTo(-1,-.18);s.quadraticCurveTo(-.96,.44,-.46,.50);s.lineTo(.34,.40);s.quadraticCurveTo(.76,.34,.98,-.02);s.quadraticCurveTo(1,-.38,.58,-.50);s.lineTo(-.72,-.48);s.quadraticCurveTo(-1,-.42,-1,-.18);},18);}
function soleGeometry(){return geoFromShape(s=>{s.moveTo(-1,-.15);s.quadraticCurveTo(-.75,-.45,0,-.44);s.quadraticCurveTo(.82,-.44,1,-.08);s.lineTo(.96,.20);s.quadraticCurveTo(0,.36,-.96,.20);},14);}
function palmGeometry(){return geoFromShape(s=>{s.moveTo(-.68,-.72);s.bezierCurveTo(-.96,-.36,-.86,.32,-.56,.66);s.bezierCurveTo(-.34,.92,.34,.92,.56,.66);s.bezierCurveTo(.86,.32,.96,-.36,.68,-.72);s.quadraticCurveTo(0,-1.05,-.68,-.72);},18);}
function smileGeometry(){return geoFromShape(s=>{s.moveTo(-1,.25);s.quadraticCurveTo(0,-.8,1,.25);s.lineTo(.78,.3);s.quadraticCurveTo(0,-.35,-.78,.3);},12);}
function browGeometry(){return geoFromShape(s=>{s.moveTo(-1,-.15);s.quadraticCurveTo(0,.18,1,.1);s.lineTo(1,.42);s.quadraticCurveTo(0,.5,-1,.12);},8);}

export function bindIllustrated2DActor(actor,index=0){
 const joints=Object.fromEntries(REQUIRED.map(n=>[n,actor.getObjectByName(n)]));
 if(REQUIRED.some(n=>!joints[n]))throw Error('Missing native joints: '+REQUIRED.filter(n=>!joints[n]).join(','));
 const profile=CHARACTER_PROFILES[index%CHARACTER_PROFILES.length];
 const root=new T.Object3D();root.name='illustrated-2d-actor-'+index;root.userData.characterProfile=profile.id;
 const geometries=new Set(),mats=new Map(),original=[];
 const reg=g=>(geometries.add(g),g);
 const circle=reg(new T.CircleGeometry(1,24)),capsule=reg(capsuleGeometry()),torsoGeo=reg(torsoGeometry(index%2)),pelvisGeo=reg(pelvisGeometry()),headGeo=reg(headGeometry()),upperArmGeo=reg(upperArmGeometry()),forearmGeo=reg(forearmGeometry()),thighGeo=reg(thighGeometry()),shinGeo=reg(shinGeometry()),hairGeo=reg(hairGeometry(profile.hairStyle)),collarGeo=reg(collarGeometry()),pocketGeo=reg(pocketGeometry()),beltGeo=reg(beltGeometry()),shoeGeo=reg(shoeGeometry()),soleGeo=reg(soleGeometry()),palmGeo=reg(palmGeometry()),smileGeo=reg(smileGeometry()),browGeo=reg(browGeometry());
 const material=color=>{if(!mats.has(color))mats.set(color,new T.MeshBasicMaterial({color,side:T.DoubleSide,toneMapped:false}));return mats.get(color);};
 function mesh(name,color,geometry=circle,z=.01){const m=new T.Mesh(geometry,material(color));m.name=name;m.position.z=z;root.add(m);return m;}
 function layered(name,color,geometry=capsule,z=.01){const outline=mesh(name+'-outline',OUTLINE,geometry,z),fill=mesh(name,color,geometry,z+.001);return {name,outline,fill,z};}
 function set(p,x,y,sx,sy,angle=0,z=p.z){for(const [m,pad] of [[p.outline,1.09],[p.fill,1]]){m.position.set(x,y,z+(pad===1?.001:0));m.scale.set(sx*pad,sy*pad,1);m.rotation.z=angle;}}
 function place(m,x,y,sx,sy,a=0,z){m.position.set(x,y,z??m.position.z);m.scale.set(sx,sy,1);m.rotation.z=a;}
 function segment(p,a,b,r,overlap=.018){const dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy);set(p,(a.x+b.x)/2,(a.y+b.y)/2,r,len/2+overlap,Math.atan2(-dx,dy));}
 function oval(name,color,x,y,sx,sy,z,angle=0,outline=true){if(!outline){const m=mesh(name,color,circle,z);place(m,x,y,sx,sy,angle,z);return m;}const p=layered(name,color,circle,z);set(p,x,y,sx,sy,angle);return p;}
 const arms={},legs={},hands={},fingers={},thumbs={},shoes={},elbows={},knees={},socks={},soles={},sleeveCuffs={},wristCuffs={},limbHighlights={},pantsStripes={};
 for(const side of ['L','R']){
  arms[side]=layered('upper-arm-'+side,profile.shirt,upperArmGeo,.012);
  legs[side]=[layered('thigh-'+side,profile.pants,thighGeo,.011),layered('shin-'+side,profile.pants,shinGeo,.011)];
  const forearm=layered('forearm-'+side,profile.skin,forearmGeo,.018);arms[side].forearm=forearm;
  hands[side]=layered('hand-'+side,profile.skin,palmGeo,.027);
  fingers[side]=[0,1,2,3].map(f=>layered('finger-'+f+'-'+side,profile.skin,capsule,.028));
  thumbs[side]=layered('thumb-'+side,profile.skin,capsule,.029);
  shoes[side]=layered('shoe-'+side,profile.shoe,shoeGeo,.018);soles[side]=layered('sole-'+side,profile.sole,soleGeo,.016);
  elbows[side]=oval('elbow-'+side,profile.skinShade,0,0,.04,.04,.019);
  knees[side]=oval('knee-'+side,profile.pants,0,0,.055,.055,.014);
  socks[side]=layered('sock-'+side,0xe6e1d8,capsule,.014);
  sleeveCuffs[side]=layered('sleeve-cuff-'+side,profile.shirtShade,capsule,.019);
  wristCuffs[side]=layered('wrist-cuff-'+side,profile.skinShade,capsule,.024);
  limbHighlights[side]=mesh('forearm-highlight-'+side,0xffdfc3,capsule,.019);
  pantsStripes[side]=mesh('pants-stripe-'+side,0x68738a,capsule,.013);
 }
 const pelvis=layered('pelvis',profile.pants,pelvisGeo,.0105);
 const torso=layered('torso',profile.shirt,torsoGeo,.012);
 const shirtShade=mesh('shirt-shade',profile.shirtShade,torsoGeo,.0125);
 const shirtHighlight=mesh('shirt-highlight',profile.shirtLight,capsule,.0135);
 const belt=layered('belt',0x2b3440,beltGeo,.016),beltBuckle=layered('belt-buckle',0xd6b66e,circle,.018);
 const collar=layered('collar',0xf0e6d8,collarGeo,.021);
 const pocket=layered('shirt-pocket',profile.shirtLight,pocketGeo,.019);
 const pocketButton=oval('shirt-pocket-button',0xf2e7d6,0,0,.012,.012,.021,0,false);
 const shirtSeams=[mesh('shirt-seam-L',profile.shirtShade,capsule,.014),mesh('shirt-seam-R',profile.shirtShade,capsule,.014)];
 const head=layered('head',profile.skin,headGeo,.03),ears=['L','R'].map(s=>layered('ear-'+s,profile.skin,circle,.027));
 const earInner=['L','R'].map(s=>oval('ear-inner-'+s,profile.skinShade,0,0,.016,.026,.028,0,false));
 const hair=layered('hair',profile.hair,hairGeo,.034),sideburns=['L','R'].map(s=>layered('sideburn-'+s,profile.hair,capsule,.035));
 const eyes=['L','R'].map(s=>({white:oval('eye-white-'+s,0xffffff,0,0,.042,.056,.04,0,false),pupil:oval('eye-pupil-'+s,0x202b34,0,0,.018,.028,.041,0,false),shine:oval('eye-shine-'+s,0xffffff,0,0,.007,.009,.042,0,false)}));
 const brows=['L','R'].map(s=>mesh('brow-'+s,profile.hair,browGeo,.043));
 const nose=oval('nose',profile.skinShade,0,0,.022,.03,.041,0,false);
 const mouths={neutral:mesh('mouth-neutral',0x713f3b,circle,.044),happy:mesh('mouth-happy',0x713f3b,smileGeo,.044),surprised:mesh('mouth-surprised',0x713f3b,circle,.044),angry:mesh('mouth-angry',0x713f3b,circle,.044)};
 const cheekHighlights=['L','R'].map(s=>oval('cheek-highlight-'+s,0xf7c9ad,0,0,.028,.012,.041,0,false));
 actor.traverse(o=>{if(o.isMesh){original.push([o,o.visible]);o.visible=false;}});
 let disposed=false;
 function update(camera,expression='neutral'){
  if(disposed)throw Error('2D rig disposed');if(!['neutral','surprised','happy','angry'].includes(expression))throw Error('Unknown expression');
  actor.updateWorldMatrix(true,true);camera.updateWorldMatrix(true,false);camera.matrixWorldInverse.copy(camera.matrixWorld).invert();
  const q=Object.fromEntries(REQUIRED.map(n=>[n,joints[n].getWorldPosition(V()).applyMatrix4(camera.matrixWorldInverse)]));
  const depth=-q.Body.z;if(depth<=camera.near||Object.values(q).some(p=>-p.z<=camera.near)){root.visible=false;return false;}
  root.visible=actor.visible;root.position.copy(camera.localToWorld(new T.Vector3(0,0,-depth)));camera.getWorldQuaternion(root.quaternion);
  const pts=Object.fromEntries(Object.entries(q).map(([n,p])=>[n,{x:p.x*depth/-p.z,y:p.y*depth/-p.z}]));
  const actorWorld=actor.getWorldPosition(V()),cameraWorld=camera.getWorldPosition(V()),toCamera=cameraWorld.sub(actorWorld).normalize(),frontDir=new T.Vector3(0,0,1).applyQuaternion(actor.getWorldQuaternion(new T.Quaternion())).normalize(),facing=frontDir.dot(toCamera),cameraRight=new T.Vector3(1,0,0).applyQuaternion(camera.getWorldQuaternion(new T.Quaternion())).normalize(),sideSign=frontDir.dot(cameraRight)>=0?1:-1,viewMode=facing>.55?'front':facing<-.55?'back':'side',nearEye=sideSign>0?1:0;
  root.userData.viewMode=viewMode;
  const mid=(a,b)=>({x:(a.x+b.x)/2,y:(a.y+b.y)/2}),mix=(a,b,t)=>({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t});
  const hip=mid(pts.UpperLegL,pts.UpperLegR),shoulder=mid(pts.UpperArmL,pts.UpperArmR),axis=new T.Vector2(pts.Head.x-hip.x,pts.Head.y-hip.y);if(axis.lengthSq()<1e-6)axis.set(0,1);axis.normalize();const angle=Math.atan2(-axis.x,axis.y);
  const shoulderSpan=Math.max(.2,Math.hypot(pts.UpperArmL.x-pts.UpperArmR.x,pts.UpperArmL.y-pts.UpperArmR.y));
  const hipSpan=Math.max(.2,Math.hypot(pts.UpperLegL.x-pts.UpperLegR.x,pts.UpperLegL.y-pts.UpperLegR.y));
  const torsoLength=Math.max(.25,Math.hypot(shoulder.x-hip.x,shoulder.y-hip.y));
  const effectiveShoulderSpan=Math.max(shoulderSpan,torsoLength*1.15),effectiveHipSpan=Math.max(hipSpan,torsoLength*1.12);
  const torsoWidth=effectiveShoulderSpan*.43*profile.torsoWidth,torsoHeight=torsoLength*.72*profile.torsoHeight;
  const armBase=Math.max(shoulderSpan,torsoLength*1.45),legBase=Math.max(hipSpan,torsoLength*1.38);
  root.userData.bodyMetrics={profile:profile.id,viewMode,shoulderSpan,hipSpan,torsoLength,torsoWidth,torsoHeight,headWidth:profile.headWidth,headHeight:profile.headHeight,torsoToHeadWidth:torsoWidth/profile.headWidth,effectiveShoulderSpan,effectiveHipSpan};
  for(const side of ['L','R']){
   const sh=pts['UpperArm'+side],el=pts['LowerArm'+side],hand=pts['Palm2'+side],hipPt=pts['UpperLeg'+side],knee=pts['LowerLeg'+side],foot=pts['Foot'+side];
   const upperRadius=armBase*profile.arm,foreRadius=armBase*profile.forearm,thighRadius=legBase*profile.thigh,shinRadius=legBase*profile.shin;
   segment(arms[side],sh,el,upperRadius,.025);segment(arms[side].forearm,el,hand,foreRadius,.024);
   set(sleeveCuffs[side],mix(sh,el,.82).x,mix(sh,el,.82).y,upperRadius*.86,.018,Math.atan2(-(el.x-sh.x),el.y-sh.y));
   set(wristCuffs[side],mix(el,hand,.88).x,mix(el,hand,.88).y,foreRadius*.72,.014,Math.atan2(-(hand.x-el.x),hand.y-el.y));
   const foreMid=mix(el,hand,.48),foreAngle=Math.atan2(-(hand.x-el.x),hand.y-el.y);place(limbHighlights[side],foreMid.x-axis.x*.012,foreMid.y+axis.y*.012,foreRadius*.13,Math.max(.035,Math.hypot(hand.x-el.x,hand.y-el.y)*.27),foreAngle,.019);
   set(hands[side],hand.x,hand.y,shoulderSpan*.105,shoulderSpan*.125,angle);
   for(let f=0;f<4;f++){
    const lateral=(f-1.5)*shoulderSpan*.034,fx=hand.x+axis.y*lateral+axis.x*shoulderSpan*.065,fy=hand.y-axis.x*lateral+axis.y*shoulderSpan*.065;
    set(fingers[side][f],fx,fy,shoulderSpan*.018,shoulderSpan*.047,angle+lateral*1.3);
   }
   const thumbX=hand.x+axis.y*shoulderSpan*.095+(side==='L'?-1:1)*axis.x*shoulderSpan*.015,thumbY=hand.y-axis.x*shoulderSpan*.095+(side==='L'?-1:1)*axis.y*shoulderSpan*.015;
   set(thumbs[side],thumbX,thumbY,shoulderSpan*.027,shoulderSpan*.055,angle+(side==='L'?.55:-.55));
   segment(legs[side][0],hipPt,knee,thighRadius,.026);segment(legs[side][1],knee,foot,shinRadius,.024);
   set(elbows[side],el.x,el.y,foreRadius*.58,foreRadius*.58,angle);set(knees[side],knee.x,knee.y,shinRadius*.58,shinRadius*.58,angle);
   const ankle={x:foot.x-axis.x*.045,y:foot.y-axis.y*.045};set(socks[side],ankle.x,ankle.y,shinRadius*.58,.055,angle);
   place(pantsStripes[side],mix(hipPt,knee,.50).x+(side==='L'?-1:1)*thighRadius*.46,mix(hipPt,knee,.50).y,thighRadius*.09,Math.max(.04,Math.hypot(knee.x-hipPt.x,knee.y-hipPt.y)*.28),Math.atan2(-(knee.x-hipPt.x),knee.y-hipPt.y),.013);
   const shoeAngle=angle+.08;set(shoes[side],foot.x+axis.x*.012,foot.y-axis.y*.035,shoulderSpan*.205,shoulderSpan*.092,shoeAngle);
   set(soles[side],foot.x+axis.x*.012,foot.y-axis.y*.070,shoulderSpan*.205,shoulderSpan*.026,shoeAngle);
  }
  const torsoCenter=mid(hip,shoulder);set(pelvis,hip.x-axis.x*torsoHeight*.04,hip.y-axis.y*torsoHeight*.04,torsoWidth*.78,torsoHeight*.25,angle);set(torso,torsoCenter.x,torsoCenter.y,torsoWidth,torsoHeight,angle);
  place(shirtShade,torsoCenter.x-axis.y*torsoWidth*.30,torsoCenter.y+axis.x*torsoWidth*.30,torsoWidth*.42,torsoHeight*.88,angle,.0127);
  place(shirtHighlight,torsoCenter.x-axis.y*torsoWidth*.52,torsoCenter.y+axis.x*torsoWidth*.52,torsoWidth*.075,torsoHeight*.70,angle,.0135);
  set(belt,hip.x,hip.y+axis.y*torsoHeight*.77,torsoWidth*.83,torsoHeight*.105,angle);
  set(beltBuckle,hip.x,hip.y+axis.y*torsoHeight*.77,torsoWidth*.11,torsoHeight*.11,angle);
  set(collar,shoulder.x,shoulder.y-axis.y*torsoHeight*.79,torsoWidth*.28,torsoHeight*.19,angle);
  const pocketPos={x:torsoCenter.x+axis.y*torsoWidth*.47-axis.x*torsoHeight*.15,y:torsoCenter.y-axis.x*torsoWidth*.47-axis.y*torsoHeight*.15};
  set(pocket,pocketPos.x,pocketPos.y,torsoWidth*.18,torsoHeight*.17,angle);place(pocketButton,pocketPos.x,pocketPos.y+axis.y*torsoHeight*.10,.012,.012,angle,.021);
  for(const [i,line] of shirtSeams.entries()){const sign=i===0?-1:1;place(line,torsoCenter.x+axis.y*sign*torsoWidth*.70,torsoCenter.y-axis.x*sign*torsoWidth*.70,torsoWidth*.018,torsoHeight*.52,angle,.014);}
  const h=pts.Head,center={x:h.x+axis.x*.13,y:h.y+axis.y*.13};set(head,center.x,center.y,profile.headWidth,profile.headHeight,angle);
  const face=(x,y)=>[center.x+x*axis.y+y*axis.x,center.y-x*axis.x+y*axis.y];
  for(const [i,e] of eyes.entries()){
   const eyeVisible=viewMode==='front'||(viewMode==='side'&&i===nearEye);for(const part of [e.white,e.pupil,e.shine])part.visible=eyeVisible;
   const [x,y]=face(viewMode==='side'?(i===nearEye?sideSign*.075:sideSign*.075):(i?.067:-.067),.025),wide=expression==='surprised'?1.18:1,height=expression==='surprised'?1.25:expression==='happy'?.68:1;
   place(e.white,x,y,.032*wide,.043*height,angle,.04);place(e.pupil,x+.004*axis.y,y-.002*axis.x,.014,.023*height,angle,.041);place(e.shine,x+.008*axis.y,y+.012*axis.x,.006,.008,angle,.042);
   const b=brows[i];b.visible=eyeVisible;place(b,x,y+.073*axis.y+(expression==='surprised'?.018:0),.044,.011,angle+(expression==='angry'?(i?-.24:.24):0),.043);
  }
  const [nx,ny]=face(viewMode==='side'?sideSign*.13:0,-.052);nose.visible=viewMode!=='back';place(nose,nx,ny,.018,.024,angle,.041);
  for(const [k,m] of Object.entries(mouths))m.visible=k===expression&&viewMode!=='back';
  const [mx,my]=face(viewMode==='side'?sideSign*.045:0,-.115);place(mouths.neutral,mx,my,.045,.011,angle,.044);place(mouths.happy,mx,my,.044,.034,angle,.044);place(mouths.surprised,mx,my,.024,.038,angle,.044);place(mouths.angry,mx,my,.045,.010,angle,.044);
  if(viewMode==='back')set(hair,center.x+axis.x*.012,center.y+axis.y*.012,profile.headWidth*1.02,profile.headHeight*.90,angle);else set(hair,center.x+axis.x*profile.headHeight*.38,center.y+axis.y*profile.headHeight*.38,profile.headWidth*.99,profile.headHeight*.39,angle);
  const frontClothes=viewMode!=='back';for(const m of [pocket.outline,pocket.fill,pocketButton,collar.outline,collar.fill,beltBuckle,...shirtSeams])m.visible=frontClothes;
  for(const [i,e] of ears.entries()){
   const sign=i===0?-1:1,[x,y]=face(sign*profile.headWidth*.91,0);e.outline.visible=viewMode!=='back';e.fill.visible=viewMode!=='back';set(e,x,y,.031,.047,angle);
   earInner[i].visible=viewMode!=='back';place(earInner[i],x+axis.y*sign*.004,y-axis.x*sign*.004,.012,.023,angle,.028);
   set(sideburns[i],x-axis.y*sign*.012,y-axis.x*sign*.012,.022,.062,angle);
   const [cx,cy]=face(sign*.105,-.045);cheekHighlights[i].visible=viewMode==='front';place(cheekHighlights[i],cx,cy,.026,.010,angle,.041);
  }
  root.updateMatrixWorld(true);return true;
 }
 function dispose(){if(disposed)return;disposed=true;root.removeFromParent();for(const [o,v] of original)o.visible=v;for(const g of geometries)g.dispose();for(const m of mats.values())m.dispose();}
 return {root,actor,update,dispose,profile,metrics:()=>({...root.userData.bodyMetrics})};
}
