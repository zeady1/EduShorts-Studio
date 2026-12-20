import {LIMITS as OLD,clamp,ease,gravityProgress} from './fall-motion-v3167.mjs';
export const DURATION=8;
export const LIMITS=OLD; // never modify the prior limits
export function sideState(t,p,sim){
 let amount=0,tag='ready';
 if(t>=.65&&t<1.15){tag='stumble';amount=.10*ease((t-.65)/.50);}
 else if(t>=1.15&&t<2.65){tag='fall';const u=clamp((t-1.15)/1.50);amount=.10+.90*ease(.6*u+.4*gravityProgress(sim,u));}
 else if(t>=2.65&&t<3.85){tag='landed';amount=1;}
 else if(t>=3.85&&t<7.35){tag='recover';amount=1-ease((t-3.85)/3.5);}
 else if(t>=7.35)tag='rest';
 // Flex the legs during descent and recovery; extend them in the landed pose.
 const flex=(tag==='fall'||tag==='stumble'||tag==='recover')?Math.sin(Math.PI*amount)**2:0;
 return {t,tag,amount,roll:p.roll*amount,flex,reach:ease(amount),landed:tag==='landed',stable:['ready','landed','rest'].includes(tag)};
}
export function profiles(){const a=[];let n=0;
 for(const roll of [1.49,1.55,Math.PI/2])for(const legIn of [.24,.37,.50])for(const neckTuck of [.62,.85,1.08])for(const neckLift of [.08,.16,.24])for(const rightArm of [[.18,-.55,.95,.30,-.40,.85],[.38,-.20,1,.45,-.35,.9],[.55,-.15,.9,.35,-.65,.7]]){
 a.push({id:`side-${++n}`,roll,legIn,neckTuck,neckLift,knee:.62,rightArm,leftArm:[.55,-.50,.6,.65,-.25,.7]});
 }return a;}
export function fallAudit(samples,dense=true){
 const keys=['roll','floorDepth','headClearance','sideGap','ankleError','balanceOffset','mountMin','correction','supportCount'];
 const finite=samples.length>0&&samples.every(s=>keys.every(k=>Number.isFinite(s[k]))&&['footGaps','footTravel','legAngles','legSpan','handGaps','handContacts'].every(k=>s[k]?.length===2&&s[k].every(Number.isFinite))&&Array.isArray(s.selfHits)&&Array.isArray(s.failures)&&s.landmarks?.length>0&&s.landmarks.every(x=>[...x.position,...x.rotation].every(Number.isFinite)));
 const coverage=['ready','stumble','fall','landed','recover','rest'].every(tag=>samples.some(s=>s.tag===tag));
 const down=samples.filter(s=>s.landed),bad=samples.filter(s=>s.failures.length||s.floorDepth>LIMITS.floor||s.mountMin< -LIMITS.floor||s.headClearance<LIMITS.head||s.ankleError>LIMITS.ankle||s.selfHits.length||s.supportCount<1||(s.stable&&s.balanceOffset>LIMITS.balance)||(s.landed&&(s.sideGap>LIMITS.handGap||s.sideGap< -LIMITS.floor||s.footTravel.some(v=>v<.20)||s.legSpan.some(v=>v<.91))));
 const max=k=>Math.max(0,...samples.map(s=>s[k])),maxSideGap=Math.max(0,...down.map(s=>s.sideGap));
 let restError=Infinity;if(samples.length){const a=samples[0],b=samples.at(-1);if(a.landmarks.length===b.landmarks.length)restError=Math.max(...a.landmarks.map((l,i)=>Math.hypot(...l.position.map((v,k)=>v-b.landmarks[i].position[k]))));}
 const minTravel=[0,1].map(i=>down.length?Math.min(...down.map(s=>s.footTravel[i])):0);
 const full=down.length>0&&down.every(s=>s.roll>=1.45)&&minTravel.every(v=>v>=.20);
 const duration=samples.length?samples.at(-1).t-samples[0].t:0;
 const complete=!dense||duration>=DURATION-1/30-1e-8;
 return {pass:finite&&coverage&&complete&&full&&!bad.length&&restError<=.006,finite,coverage,complete,samples:samples.length,failedFrames:bad.length,landedFrames:down.length,fullSideLanding:full,maxSideGap,maxFloorDepth:max('floorDepth'),maxAnkleError:max('ankleError'),minHeadClearance:Math.min(...samples.map(s=>s.headClearance)),minLandedFootTravel:minTravel,maxRoll:max('roll'),crossingFrames:samples.filter(s=>s.selfHits.length).length,maxStableBalance:Math.max(0,...samples.filter(s=>s.stable).map(s=>s.balanceOffset)),restError,maxGroundCorrection:max('correction')};
}
export function compareSide(a,b){const x=a.audit,y=b.audit;return Number(y.pass)-Number(x.pass)||x.failedFrames-y.failedFrames||x.crossingFrames-y.crossingFrames||x.maxSideGap-y.maxSideGap||y.minHeadClearance-x.minHeadClearance;}
