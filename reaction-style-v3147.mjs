import {smooth} from './reaction-motion-v3142.mjs';
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const pulse=(t,a,b,c,d)=>smooth((t-a)/(b-a))*smooth((d-t)/(d-c));
// Only animation overlays: original force curve and foot targets are not changed.
export const STYLES=[
 {id:'natural',strength:1,armBlend:.88,side:.38,drive:1},
 {id:'balanced',strength:.8,armBlend:.72,side:.48,drive:.75},
 {id:'wide-clearance',strength:.75,armBlend:.68,side:.64,drive:.65},
 {id:'gentle',strength:.55,armBlend:.52,side:.60,drive:.45},
 {id:'conservative',strength:.35,armBlend:.35,side:.70,drive:.25},
 {id:'arms-first',strength:0,armBlend:.45,side:.70,drive:0}
];
export function styleState(t,st,mode,style){
 const s=style.strength, intensity={light:.35,medium:.65,strong:1}[mode];
 const anticip=pulse(t,1.03,1.48,1.70,2.48)*s*style.drive;
 // Weight transfer peaks with the existing force pulse, not before contact.
 const drive=pulse(t,2.87,3.21,3.30,3.54)*s*style.drive*intensity;
 const recoil=pulse(t,3.55,3.82,4.02,4.75)*s*intensity;
 const idle=(1-smooth((t-.65)/.35)+smooth((t-5.9)/.65))*s;
 const breath=Math.sin(2*Math.PI*t/3.1)*idle;
 // Accelerating approach, with the exact old contact and withdrawal times.
 const reach=t<2.7?st.reach*(1-s*.55)+smooth((t-1.20)/1.40)*s*.55:st.reach;
 return {reach,anticip,drive,recoil,idle,breath,
  aShift:-.025*anticip+.025*drive,aDrop:.025*anticip+.014*drive+.004*(breath+idle),aPitch:-.045*anticip+.05*drive+.008*breath,
  bDrop:.015*recoil+.003*(breath+idle),bPitch:-.05*recoil-.006*breath,
  rightPark:style.armBlend*(1-smooth((reach-.06)/.57)),leftPark:style.armBlend,
  receiverPark:style.armBlend,side:style.side,
  swing:recoil, counter:drive, drift:breath};
}
// Metrics are measured on real world-space rig landmarks, not inferred from the intended curve.
export function motionAudit(samples){
 let peakSpeed=0,peakAcceleration=0,maxStep=0,peakAngularSpeed=0,peakAngularAcceleration=0,valid=true,peakSpeedJoint='',peakAccelJoint='',peakAngularJoint='';const velocities=new Map(), angularVelocities=new Map();
 const dist=(a,b)=>Math.hypot(...a.map((x,i)=>x-b[i]));
 for(let i=0;i<samples.length;i++){
  const s=samples[i],prev=samples[i-1],dt=prev?s.t-prev.t:0;
  if(!s.landmarks?.length||!s.landmarks.every(k=>k.position.length===3&&k.rotation.length===4&&[...k.position,...k.rotation].every(Number.isFinite)))valid=false;
  if(!prev)continue;if(!(dt>0)||!s.landmarks?.length||!prev.landmarks?.length||s.landmarks.length!==prev.landmarks.length){valid=false;continue;}
  for(let j=0;j<s.landmarks.length;j++){
   const a=s.landmarks[j],b=prev.landmarks[j];if(a.id!==b.id){valid=false;continue;}
   const step=dist(a.position,b.position),v=a.position.map((x,k)=>(x-b.position[k])/dt),speed=Math.hypot(...v);maxStep=Math.max(maxStep,step);
   if(speed>peakSpeed){peakSpeed=speed;peakSpeedJoint=a.id;}
   if(velocities.has(a.id)){const acc=dist(v,velocities.get(a.id))/dt;if(acc>peakAcceleration){peakAcceleration=acc;peakAccelJoint=a.id;}}
   velocities.set(a.id,v);
   const dot=clamp(Math.abs(a.rotation.reduce((n,x,k)=>n+x*b.rotation[k],0)),0,1),w=2*Math.acos(dot)/dt;
   if(w>peakAngularSpeed){peakAngularSpeed=w;peakAngularJoint=a.id;}
   if(angularVelocities.has(a.id))peakAngularAcceleration=Math.max(peakAngularAcceleration,Math.abs(w-angularVelocities.get(a.id))/dt);
   angularVelocities.set(a.id,w);
  }
 }
 return {valid,samples:samples.length,maxStep,peakSpeed,peakSpeedJoint,peakAcceleration,peakAccelJoint,peakAngularSpeed,peakAngularJoint,peakAngularAcceleration,units:'m, m/s, m/s^2, rad/s, rad/s^2 (angular speed-magnitude change)',reviewFlags:[...(peakSpeed>6?['landmark speed > 6 m/s']:[]),...(peakAngularSpeed>20?['joint angular speed > 20 rad/s']:[]),...(peakAcceleration>100?['landmark acceleration > 100 m/s²']:[])],reviewThresholdsAreHeuristic:true,visualApprovalRequired:true};
}
// Fixed shot encloses the complete motion envelope. Coordinates are along camera right/up/back.
export function requiredDistance(corners,aspect,fovDegrees,margin=.83){
 const ty=Math.tan(fovDegrees*Math.PI/360)*margin,tx=ty*aspect;
 return Math.max(.5,...corners.map(([x,y,z])=>z+Math.max(Math.abs(x)/tx,Math.abs(y)/ty)));
}
