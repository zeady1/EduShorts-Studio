// Original EduShorts vector character art. Read-only native motion driver.
import * as T from '../.vite-v319/deps/three.js';
export const PROFILES=Object.freeze([
 {id:'teal',label:'Everyday',shirt:0x278b8b,shade:0x176768,pants:0x35445b,skin:0xeeb589,hair:0x302a32,body:1,limb:1,head:1},
 {id:'ochre',label:'Slim',shirt:0xd68b39,shade:0xa96127,pants:0x394b56,skin:0xd89668,hair:0x392a27,body:.88,limb:.88,head:.98},
 {id:'violet',label:'Broad',shirt:0x7763ae,shade:0x58488e,pants:0x34374e,skin:0xf0c39e,hair:0x50342c,body:1.15,limb:1.12,head:1.04},
 {id:'blue',label:'Athletic',shirt:0x477bb8,shade:0x315d97,pants:0x343e50,skin:0xc9855d,hair:0x292831,body:1.04,limb:1.08,head:1}
]);
const N=['Body','Head','UpperArmL','LowerArmL','Palm2L','UpperArmR','LowerArmR','Palm2R','UpperLegL','LowerLegL','FootL','UpperLegR','LowerLegR','FootR'];
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z), mid=(a,b)=>a.clone().lerp(b,.5), ink=0x26323c;
function shape(draw){const s=new T.Shape();draw(s);s.closePath();return new T.ShapeGeometry(s,16);}
export function bindCharacterV340(actor,index=0){
 const p=PROFILES[index%PROFILES.length],j=Object.fromEntries(N.map(n=>[n,actor.getObjectByName(n)]));if(N.some(n=>!j[n]))throw Error('Missing native joints');
 const root=new T.Group();root.name='edushort-original-v340';const original=[],materials=new Map(),geos=new Set();let disposed=false;
 const reg=g=>(geos.add(g),g),circle=reg(new T.CircleGeometry(1,32)),bar=reg(shape(s=>{s.moveTo(-1,-1);s.lineTo(1,-1);s.lineTo(1,1);s.lineTo(-1,1);}));
 const sleeveGeo=reg(shape(s=>{s.moveTo(-.8,-1);s.quadraticCurveTo(-1,-1,-1,-.72);s.lineTo(-.94,.55);s.quadraticCurveTo(-.8,1.1,0,1);s.quadraticCurveTo(.8,1.1,.94,.55);s.lineTo(1,-.72);s.quadraticCurveTo(1,-1,.8,-1);s.lineTo(-.8,-1);}));
 const torso=reg(shape(s=>{s.moveTo(-.66,1);s.bezierCurveTo(-1.03,.99,-1.03,.74,-.94,.37);s.bezierCurveTo(-.88,.04,-.77,-.52,-.84,-.88);s.quadraticCurveTo(0,-1.06,.84,-.88);s.bezierCurveTo(.77,-.52,.88,.04,.94,.37);s.bezierCurveTo(1.03,.74,1.03,.99,.66,1);s.quadraticCurveTo(0,.92,-.66,1);}));
 const pelvis=reg(shape(s=>{s.moveTo(-.98,.78);s.quadraticCurveTo(0,1.03,.98,.78);s.bezierCurveTo(1,.28,.81,-.58,.6,-.92);s.quadraticCurveTo(0,-1.08,-.6,-.92);s.bezierCurveTo(-.81,-.58,-1,.28,-.98,.78);}));
 const head=reg(shape(s=>{s.moveTo(0,1);s.bezierCurveTo(.8,1,1.02,.6,.96,.08);s.bezierCurveTo(.91,-.57,.5,-1,0,-1);s.bezierCurveTo(-.5,-1,-.91,-.57,-.96,.08);s.bezierCurveTo(-1.02,.6,-.8,1,0,1);}));
 const hair=reg(shape(s=>{s.moveTo(-1,-.4);s.bezierCurveTo(-1.13,.35,-.94,.98,-.25,1.1);s.quadraticCurveTo(.18,1.28,.56,.97);s.bezierCurveTo(1.06,.89,1.12,.38,.98,-.28);s.lineTo(.74,.02);s.quadraticCurveTo(.74,.53,.49,.58);s.quadraticCurveTo(-.03,.37,-.5,.75);s.quadraticCurveTo(-.83,.34,-.79,-.23);s.lineTo(-1,-.4);}));
 const shoe=reg(shape(s=>{s.moveTo(-1,-.52);s.quadraticCurveTo(-1.03,.1,-.63,.49);s.quadraticCurveTo(-.22,.68,.13,.41);s.lineTo(.49,.18);s.quadraticCurveTo(1.12,.13,1,-.52);s.quadraticCurveTo(0,-.72,-1,-.52);}));
 const smile=reg(shape(s=>{s.moveTo(-1,.28);s.quadraticCurveTo(0,-.88,1,.28);s.lineTo(.82,.44);s.quadraticCurveTo(0,-.45,-.82,.44);}));
 function mesh(n,color,g=circle){if(!materials.has(color))materials.set(color,new T.MeshBasicMaterial({color,side:T.DoubleSide,toneMapped:false}));const m=new T.Mesh(g,materials.get(color));m.name=n;root.add(m);return m;}
 const pair=(n,c,g=circle)=>[mesh(n+'-outline',ink,g),mesh(n,c,g)];
 function set(m,c,x,y,a,z){m.position.set(c.x,c.y,z);m.scale.set(Math.max(.0001,x),Math.max(.0001,y),1);m.rotation.z=a;m.visible=true;}
 function oval(pp,c,x,y,a,z,stroke=.012){set(pp[0],c,x+stroke,y+stroke,a,z);set(pp[1],c,x,y,a,z+.004);}
 // Each limb is a unified silhouette: all outline pieces below all fill pieces.
 // Rounded overlaps remove the detached cuffs, knees and joints of the earlier rig.
 function limb(n,c){return {seg:[pair(n+'-upper',c,bar),pair(n+'-lower',c,bar)],cap:[pair(n+'-start',c),pair(n+'-joint',c),pair(n+'-end',c)]};}
 function tube(l,a,b,c,r,z){const pts=[a,b,c];for(let i=0;i<2;i++){const d=pts[i+1].clone().sub(pts[i]);const m=mid(pts[i],pts[i+1]);const len=Math.hypot(d.x,d.y);const angle=Math.atan2(-d.x,d.y);const rad=r*(i? .94:1);oval(l.seg[i],m,rad,len/2+.005,angle,z,.012);}
  for(let i=0;i<3;i++){const rad=r*(i===2?.94:1);oval(l.cap[i],pts[i],rad,rad,0,z,.012);}}
 const arms={},legs={},sleeves={},hands={},shoes={},soles={},thumbs={};
 for(const s of ['L','R']){arms[s]=limb('arm-'+s,p.skin);legs[s]=limb('leg-'+s,p.pants);sleeves[s]=pair('sleeve-'+s,p.shirt,sleeveGeo);hands[s]=pair('hand-'+s,p.skin);thumbs[s]=mesh('thumb-'+s,p.skin);shoes[s]=pair('shoe-'+s,0x35414c,shoe);soles[s]=mesh('sole-'+s,0xf1eadb,bar);}
 const pants=pair('pelvis',p.pants,pelvis),shirt=pair('torso',p.shirt,torso),neck=pair('neck',p.skin,bar),collar=mesh('collar',p.shade),seam=mesh('shirt-hem',p.shade,bar),pocket=mesh('pocket',p.shade,bar),face=pair('head',p.skin,head),hairTop=mesh('hair',p.hair,hair),hairBack=mesh('hair-back',p.hair,head),ears=['L','R'].map(s=>pair('ear-'+s,p.skin)),eyes=['L','R'].map(s=>[mesh('eye-white-'+s,0xfff9f0),mesh('eye-pupil-'+s,ink),mesh('eye-glint-'+s,0xffffff)]),brows=['L','R'].map(s=>mesh('brow-'+s,p.hair)),nose=mesh('nose',0xb77d58),mouth=mesh('mouth',0x763c36,smile),openMouth=mesh('mouth-open',0x763c36),blush=['L','R'].map(s=>mesh('cheek-'+s,0xe99d80));
 actor.traverse(o=>{if(o.isMesh){original.push([o,o.visible]);o.visible=false;}});
 function update(camera,expression='neutral'){
  if(disposed)throw Error('Disposed');actor.updateWorldMatrix(true,true);camera.updateWorldMatrix(true,false);camera.matrixWorldInverse.copy(camera.matrixWorld).invert();
  const q=Object.fromEntries(N.map(n=>[n,j[n].getWorldPosition(V()).applyMatrix4(camera.matrixWorldInverse)]));const base=-q.Body.z;
  if(base<=camera.near||N.some(n=>-q[n].z<=camera.near)){root.visible=false;return false;}
  root.visible=actor.visible;root.position.copy(camera.localToWorld(V(0,0,-base)));camera.getWorldQuaternion(root.quaternion);
  const pt=Object.fromEntries(N.map(n=>[n,V(q[n].x*base/-q[n].z,q[n].y*base/-q[n].z)]));
  const hip=mid(pt.UpperLegL,pt.UpperLegR),sh=mid(pt.UpperArmL,pt.UpperArmR),up=pt.Head.clone().sub(hip).normalize();if(up.lengthSq()<.01)up.set(0,1,0);const rt=V(up.y,-up.x),ang=Math.atan2(-up.x,up.y),loc=(a,x,y)=>a.clone().addScaledVector(rt,x).addScaledVector(up,y);
  const h=Math.max(.22,sh.distanceTo(hip)),span=pt.UpperArmL.distanceTo(pt.UpperArmR),hipSpan=pt.UpperLegL.distanceTo(pt.UpperLegR),unit=Math.max(.90,Math.min(1.04,h/.36));
  const toCamera=camera.getWorldPosition(V()).sub(actor.getWorldPosition(V())).normalize(),front=V(0,0,1).applyQuaternion(actor.getWorldQuaternion(new T.Quaternion())),facing=front.dot(toCamera),right=camera.getWorldQuaternion(new T.Quaternion()),sign=front.dot(V(1,0,0).applyQuaternion(right))>=0?1:-1,view=facing>.55?'front':facing<-.55?'back':'side';
  root.userData.viewMode=view;root.userData.profile=p.id;
  const bodyW=Math.max(.205*unit,span*.50+.052*unit)*p.body,hipW=Math.max(.18*unit,hipSpan*.5+.07*unit)*p.body;
  const zFor=n=>base+q[n].z;
  for(const s of ['L','R']){
   const a=pt['UpperLeg'+s],b=pt['LowerLeg'+s],c=pt['Foot'+s],sa=pt['UpperArm'+s],el=pt['LowerArm'+s],ha=pt['Palm2'+s];
   const legZ=Math.max(-.25,Math.min(.25,(zFor('UpperLeg'+s)+zFor('LowerLeg'+s)+zFor('Foot'+s))/3))-.065;
   tube(legs[s],a,b,loc(c,0,.065*unit),.110*unit*p.limb,legZ);const shoeC=loc(c,view==='side'?.075*unit*sign:0,-.025*unit);
   oval(shoes[s],shoeC,.128*unit,.10*unit,ang,legZ+.012,.009*unit);set(soles[s],loc(shoeC,0,-.053*unit),.12*unit,.012*unit,ang,legZ+.022);
   const armZ=(zFor('UpperArm'+s)+zFor('LowerArm'+s)+zFor('Palm2'+s))/3;const depth=Math.max(-.35,Math.min(.35,armZ))+(armZ>=0?.06:-.07);
   const sleeveEnd=sa.clone().lerp(el,.62),d=sleeveEnd.clone().sub(sa),aAng=Math.atan2(-d.x,d.y);tube(arms[s],sa.clone().lerp(el,.48),el,ha,.069*unit*p.limb,depth);oval(sleeves[s],mid(sa,sleeveEnd),.105*unit*p.limb,d.length()/2+.053*unit,aAng,depth+.012,.010*unit);
   const hd=ha.clone().sub(el).normalize();if(hd.lengthSq()<.01)hd.copy(up).negate();const hAng=Math.atan2(-hd.x,hd.y),hc=ha.clone().addScaledVector(hd,.003*unit);
   oval(hands[s],hc,.068*unit,.072*unit,hAng,depth+.017,.008*unit);set(thumbs[s],hc.clone().add(V(hd.y,-hd.x).multiplyScalar(.055*unit*(s==='L'?1:-1))),.026*unit,.039*unit,hAng,depth+.025);
  }
  oval(pants,loc(hip,0,-.055*unit),hipW,.147*unit,ang,.02,.011*unit);
  const center=mid(hip,sh).addScaledVector(up,.018*unit);oval(shirt,center,bodyW,h*.5+.11*unit,ang,.035,.012*unit);
  set(seam,loc(center,0,-h*.5-.065*unit),bodyW*.73,.014*unit,ang,.045);
  const neckCenter=mid(sh,pt.Head).addScaledVector(up,.005*unit);oval(neck,neckCenter,.083*unit,sh.distanceTo(pt.Head)*.5+.012*unit,ang,.018,.010*unit);
  set(collar,loc(sh,0,.07*unit),.118*unit,.044*unit,ang,.047);set(pocket,loc(center,bodyW*.43,.04*unit),.063*unit,.055*unit,ang,.046);pocket.visible=view!=='back';
  const hc=loc(pt.Head,0,.075*unit),hw=.236*unit*p.head,hh=.267*unit*p.head,hz=Math.max(.065,zFor('Head')+.07);oval(face,hc,hw,hh,ang,hz,.012*unit);
  for(let i=0;i<2;i++){const s=i?1:-1;oval(ears[i],loc(hc,s*hw*.96,-.025*unit),.043*unit,.065*unit,ang,hz-.007,.008*unit);}
  set(hairTop,loc(hc,0,.015*unit),hw*1.04,hh*1.06,ang,hz+.018);hairTop.visible=view!=='back';set(hairBack,hc,hw*1.04,hh*1.04,ang,hz+.019);hairBack.visible=view==='back';
  for(let i=0;i<2;i++){const s=i?1:-1,show=view==='front'||(view==='side'&&s===sign),ep=loc(hc,view==='side'?sign*.095*unit:s*.079*unit,.011*unit),eh=expression==='surprised'?.052:expression==='happy'?.032:.042;
   set(eyes[i][0],ep,.046*unit,eh*unit,ang,hz+.026);set(eyes[i][1],loc(ep,view==='side'?sign*.012*unit:.007*unit,-.003*unit),.020*unit,.029*unit,ang,hz+.030);set(eyes[i][2],loc(ep,.008*unit,.015*unit),.007*unit,.009*unit,ang,hz+.033);
   set(brows[i],loc(ep,0,(expression==='surprised'?.081:.067)*unit),.048*unit,.013*unit,ang+(expression==='angry'?s*-.25:0),hz+.027);set(blush[i],loc(hc,s*.135*unit,-.074*unit),.035*unit,.012*unit,ang,hz+.023);for(const m of [...eyes[i],brows[i],blush[i]])m.visible=show;
  }
  set(nose,loc(hc,view==='side'?sign*.15*unit:0,-.054*unit),.023*unit,.029*unit,ang,hz+.028);nose.visible=view!=='back';const mc=loc(hc,view==='side'?sign*.075*unit:0,-.135*unit);
  set(mouth,mc,.047*unit,(expression==='happy'?.025:.010)*unit,ang,hz+.028);mouth.visible=view!=='back'&&expression!=='surprised';set(openMouth,mc,.032*unit,.042*unit,ang,hz+.029);openMouth.visible=view!=='back'&&expression==='surprised';
  // Preserve projected shape while assigning world-depth layers; no engine mutation.
  for(const m of root.children){const z=m.position.z,d=base-z;if(d<=camera.near){m.visible=false;continue;}const ratio=d/base;m.position.x*=ratio;m.position.y*=ratio;m.scale.x*=ratio;m.scale.y*=ratio;}
  root.updateMatrixWorld(true);return true;
 }
 return {root,actor,update,dispose(){if(disposed)return;disposed=true;root.removeFromParent();for(const [m,v] of original)m.visible=v;for(const g of geos)g.dispose();for(const m of materials.values())m.dispose();}};
}
