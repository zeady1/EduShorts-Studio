import {smooth} from './interaction.mjs';
export const DURATION=9, SEATED=3.3, RISE=5.4;
const ease=(t,a,b)=>smooth((t-a)/(b-a));
export function sitState(t,p){
 let bend=0,lean=0,arm=0,tag='ready';
 if(t>=.8&&t<1.3){tag='prepare';lean=ease(t,.8,1.3);arm=.25*lean;}
 else if(t>=1.3&&t<SEATED){tag='descend';bend=ease(t,1.3,SEATED);lean=1-ease(t,2.2,SEATED);arm=.25+.75*Math.sin(Math.PI*bend/2);}
 else if(t>=SEATED&&t<RISE){tag='seated';bend=1;arm=1;}
 else if(t>=RISE&&t<6){tag='lean-to-rise';bend=1;lean=ease(t,RISE,6);arm=1;}
 else if(t>=6&&t<8){tag='rise';bend=1-ease(t,6,8);lean=1-ease(t,7,8);arm=.25*lean+.75*Math.sin(Math.PI*bend/2);}
 else if(t>=8){tag='rest';}
 return {tag,bend,lean,arm,pitch:p.pitch*bend+p.lean*lean,drop:p.drop*bend,back:p.back*bend,needsSeat:t>=SEATED&&t<=6};
}
// Clip a triangle against a rectangle in X/Z and return lowest surface Y.
// Infinity means no surface in the footprint, not a valid support contact.
export function footprintMinY(tri,r){let poly=tri.map(v=>[...v]);for(const [axis,bound,sign] of [[0,r.minX,1],[0,r.maxX,-1],[2,r.minZ,1],[2,r.maxZ,-1]]){const next=[];for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length],da=sign*(a[axis]-bound),db=sign*(b[axis]-bound);if(da>=0)next.push(a);if((da>=0)!==(db>=0)){const u=da/(da-db);next.push(a.map((v,k)=>v+(b[k]-v)*u));}}poly=next;if(!poly.length)return Infinity;}return Math.min(...poly.map(v=>v[1]));}
export function sitAudit(samples){const max=k=>Math.max(0,...samples.map(s=>s[k]));let speed=0;for(let i=1;i<samples.length;i++){const a=samples[i-1],b=samples[i],dt=b.t-a.t;if(dt<=0)continue;for(let j=0;j<b.joints.length;j++)speed=Math.max(speed,Math.hypot(...b.joints[j].map((x,k)=>x-a.joints[j][k]))/dt);}
 const coverage=['ready','prepare','descend','seated','lean-to-rise','rise','rest'].every(k=>samples.some(s=>s.tag===k));const seated=samples.filter(s=>s.needsSeat),bad=samples.filter(s=>s.failures.length||s.chairHits.length||s.pairs.length||s.floorDepth>.003||s.footDrift>.004||s.ankleError>.003||s.kneeFlex>2.5||s.rootError>.003||s.balanceOffset>.15),missing=seated.filter(s=>!s.seatContact);const finite=samples.every(s=>['floorDepth','footDrift','ankleError','kneeFlex','rootError','balanceOffset','seatGap','seatPenetration'].every(k=>Number.isFinite(s[k]))&&s.joints.every(v=>v.every(Number.isFinite)));
 return {pass:finite&&coverage&&seated.length>0&&!bad.length&&!missing.length&&speed<=4,finite,coverage,physical:bad.length,seatedFrames:seated.length,missingSeatFrames:missing.length,maxJointSpeed:speed,maxFloorDepth:max('floorDepth'),maxFootDrift:max('footDrift'),maxAnkleError:max('ankleError'),maxKneeFlex:max('kneeFlex'),maxRootError:max('rootError'),maxBalanceOffset:max('balanceOffset'),maxSeatGap:Math.max(0,...seated.map(s=>s.seatGap)),maxSeatPenetration:max('seatPenetration'),chairCollisionFrames:samples.filter(s=>s.chairHits.length).length,crossingFrames:samples.filter(s=>s.pairs.length).length};}
export function compareSit(a,b){const x=a.audit,y=b.audit;return Number(y.pass)-Number(x.pass)||x.physical-y.physical||x.missingSeatFrames-y.missingSeatFrames||x.chairCollisionFrames-y.chairCollisionFrames||x.maxSeatPenetration-y.maxSeatPenetration||x.maxSeatGap-y.maxSeatGap||x.maxJointSpeed-y.maxJointSpeed;}
