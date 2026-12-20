import {smooth} from './interaction.mjs';
export const DURATION=13, START=1, STEP=1.75, COUNT=3;
export function stairHeight(i,mode,rise){return (mode==='down'?COUNT-i:i)*rise;}
export const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
// Lead foot lands before the root rises; follow foot travels while the lead supports the body.
export function stairState(t,p,mode){
 const k=clamp((t-START)/STEP,0,COUNT*2),active=t>=START&&k<COUNT*2,n=Math.min(COUNT*2-1,Math.floor(k)),u=k-n,stair=Math.floor(n/2),lead=n%2===0,swinging=lead?0:1;
 const start=[stair+(lead?0:1),stair],end=start.slice();end[swinging]++;
 const offsets=start.map(i=>({y:stairHeight(i,mode,p.rise),z:i*p.tread,stance:true,index:i}));
 // Do not translate until the sole is above the higher surface. Land before the next phase.
 if(active){const i=start[swinging],next=end[swinging],a=stairHeight(i,mode,p.rise),b=stairHeight(next,mode,p.rise),top=Math.max(a,b)+p.clearance;
 const lift=smooth((u-.06)/.22),advance=smooth((u-.28)/.31),lower=smooth((u-.59)/.19);
 if(u>=.78)offsets[swinging]={y:b,z:next*p.tread,stance:true,index:next};
 else if(u>.06)offsets[swinging]={y:u<.28?a+(top-a)*lift:u<.59?top:top+(b-top)*lower,z:(i+advance)*p.tread,stance:false,index:i};
 }else if(k===COUNT*2){for(const o of offsets){o.y=stairHeight(COUNT,mode,p.rise);o.z=COUNT*p.tread;o.index=COUNT;}}
 // Horizontal transfer starts near touchdown, vertical transfer starts only after touchdown.
 // On follow phase the leading foot is already planted at the higher/lower tread.
 const centerZ=active?stair+(lead?.5*smooth((u-.56)/.44):.5+.5*smooth(u)):k===COUNT*2?COUNT:0;
 const centerY=active?stair+(lead?.5*smooth((u-.78)/.22):.5+.5*smooth(u)):k===COUNT*2?COUNT:0;
 const envelope=smooth((t-START)/.45)*smooth((START+COUNT*2*STEP-t)/.45);
 const weight=active?smooth(u/.18)*smooth((1-u)/.22):0;
 return {tag:active?`${mode}-${stair+1}-${lead?'lead':'follow'}`:t<START?'ready':'rest',active,swinging:active?swinging:-1,u,offsets,rootY:stairHeight(centerY,mode,p.rise)-p.drop*envelope-(active?p.extra*Math.sin(Math.PI*u)**2:0),rootZ:centerZ*p.tread,weight,envelope};
}
// Reachable common vertical translation of both hips without stretching bones.
// legs contain world hip and desired ankle, and fixed bone lengths.
export function rootHeightWindow(legs,margin=.002){
 let min=-Infinity,max=Infinity;
 for(const {hip,target,l1,l2} of legs){const r=l1+l2-margin,h=Math.hypot(target[0]-hip[0],target[2]-hip[2]);if(!(r>h))return {feasible:false,min,max};const vertical=Math.sqrt(r*r-h*h),dy=target[1]-hip[1];min=Math.max(min,dy-vertical);max=Math.min(max,dy+vertical);}
 return {feasible:min<=max,min,max};
}
export function stairAudit(samples){const max=k=>Math.max(0,...samples.map(s=>s[k]??0));let maxJointSpeed=0;for(let i=1;i<samples.length;i++){const a=samples[i-1],b=samples[i],dt=b.t-a.t;if(dt<=1e-8)continue;for(let j=0;j<b.joints.length;j++)maxJointSpeed=Math.max(maxJointSpeed,Math.hypot(...b.joints[j].map((x,k)=>x-a.joints[j][k]))/dt);}
 const tags=new Set(samples.map(s=>s.tag)),coverage=tags.has('ready')&&tags.has('rest')&&[1,2,3].every(i=>['lead','follow'].every(k=>tags.has(`${samples[0].mode}-${i}-${k}`)));const physical=samples.filter(s=>s.failures.length).length;return {pass:coverage&&physical===0&&maxJointSpeed<8,coverage,physical,maxJointSpeed,maxStanceDrift:max('stanceDrift'),maxStanceGap:max('stanceGap'),maxAnkleError:max('ankleError'),maxKneeFlex:max('kneeFlex'),maxFloorDepth:max('floorDepth'),maxBalanceOffset:max('balanceOffset'),maxRootCorrection:max('rootCorrection'),unreachableFrames:samples.filter(s=>s.unreachable).length,handClearanceFrames:samples.filter(s=>s.handHits?.length).length,stairHitFrames:samples.filter(s=>s.hits.length).length,crossingFrames:samples.filter(s=>s.pairs.length).length};}
export function compareStair(a,b){return Number(b.audit.pass)-Number(a.audit.pass)||a.audit.unreachableFrames-b.audit.unreachableFrames||a.audit.handClearanceFrames-b.audit.handClearanceFrames||a.audit.physical-b.audit.physical||a.audit.stairHitFrames-b.audit.stairHitFrames||a.audit.maxAnkleError-b.audit.maxAnkleError||a.audit.maxStanceGap-b.audit.maxStanceGap||a.audit.maxJointSpeed-b.audit.maxJointSpeed;}
