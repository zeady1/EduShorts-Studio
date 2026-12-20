// Independent benchmark; SI units. Native RobotExpressive retargeting is not part of this benchmark.
export const DT=1/240, RELEASE=.75, DURATION=8;
export const LIMITS=Object.freeze({floor:.003,joint:.003,positionJump:.003,rotationJump:.01,settledSpeed:.025,settledAngular:.1,settledTime:.3});
export const parts=[
 {id:'pelvis',p:[0,1.02,0],half:[.15,.105,.10],mass:10},
 {id:'torso',p:[0,1.325,0],half:[.20,.20,.11],mass:18},
 {id:'head',p:[0,1.735,0],half:[.11,.135,.105],mass:5},
];
export const joints=[{a:'pelvis',b:'torso',anchor:[0,1.125,0],kind:'fixed'},{a:'torso',b:'head',anchor:[0,1.54,0],kind:'hinge',axis:[1,0,0],limits:[-.5,.5]}];
for(const side of ['L','R']){
 const s=side==='L'?1:-1;
 for(const [id,p,half,mass] of [
 ['upperArm',[s*.27,1.35,0],[.059,.145,.059],2],['forearm',[s*.27,1.065,0],[.052,.13,.052],1.5],['hand',[s*.27,.86,0],[.05,.071,.035],.5],
 ['thigh',[s*.09,.73,0],[.075,.20,.075],8],['shin',[s*.09,.315,0],[.064,.205,.064],3],['foot',[s*.09,.055,.047],[.074,.055,.14],1]])parts.push({id:id+side,p,half,mass});
 for(const [a,b,anchor,kind,limits] of [
 ['torso','upperArm'+side,[s*.225,1.49,0],'ball'],['upperArm'+side,'forearm'+side,[s*.27,1.205,0],'hinge',[-2.25,.06]],['forearm'+side,'hand'+side,[s*.27,.93,0],'hinge',[-.5,.5]],
 ['pelvis','thigh'+side,[s*.09,.93,0],'ball'],['thigh'+side,'shin'+side,[s*.09,.53,0],'hinge',[-.06,2.3]],['shin'+side,'foot'+side,[s*.09,.11,0],'hinge',[-.45,.45]]])joints.push({a,b,anchor,kind,axis:[1,0,0],limits});
}
export const add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]),mul=(a,s)=>a.map(v=>v*s),norm=a=>Math.hypot(...a),clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
export function rotate(q,p){const [x,y,z,w]=q;const t=[2*(y*p[2]-z*p[1]),2*(z*p[0]-x*p[2]),2*(x*p[1]-y*p[0])];return add(add(p,mul(t,w)),[y*t[2]-z*t[1],z*t[0]-x*t[2],x*t[1]-y*t[0]]);}
export const angleBetween=(a,b)=>2*Math.acos(clamp(Math.abs(a.reduce((s,x,i)=>s+x*b[i],0)),-1,1));
export const cornerPoints=h=>[-1,1].flatMap(x=>[-1,1].flatMap(y=>[-1,1].map(z=>[x*h[0],y*h[1],z*h[2]])));
export const lowest=(part,pose)=>Math.min(...cornerPoints(part.half).map(v=>add(pose.p,rotate(pose.q,v))[1]));
// Accelerating lean (not smoothstep deceleration): nonzero angular velocity is inherited at release.
export function animatedPose(t,direction){const sign=direction==='left'?-1:1,u=clamp(t/RELEASE),theta=sign*.24*u*u,q=[0,0,Math.sin(theta/2),Math.cos(theta/2)];const pivot=[-sign*.164,0,0];const poses=parts.map(part=>({id:part.id,p:add(pivot,rotate(q,sub(part.p,pivot))),q}));const shift=-Math.min(...parts.map((part,i)=>lowest(part,poses[i])));return poses.map(p=>({...p,p:add(p.p,[0,shift,0])}));}
export function releaseVelocity(direction){const a=animatedPose(RELEASE-DT,direction),b=animatedPose(RELEASE,direction);return b.map((x,i)=>({id:x.id,v:mul(sub(x.p,a[i].p),1/DT),w:[0,0,(direction==='left'?-1:1)*.24*(2/RELEASE-DT/RELEASE**2)]}));}
export function jump(a,b){return {position:Math.max(...a.map((x,i)=>norm(sub(x.p,b[i].p)))),rotation:Math.max(...a.map((x,i)=>angleBetween(x.q,b[i].q)))};}
export function anchorGap(j,poses){const a=parts.find(p=>p.id===j.a),b=parts.find(p=>p.id===j.b),pa=poses.find(p=>p.id===j.a),pb=poses.find(p=>p.id===j.b);return norm(sub(add(pa.p,rotate(pa.q,sub(j.anchor,a.p))),add(pb.p,rotate(pb.q,sub(j.anchor,b.p)))));}
