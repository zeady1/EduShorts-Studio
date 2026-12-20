import {smooth} from './interaction.mjs';
export const TRANSFER_DURATION=20;
const s=(t,a,b)=>smooth((t-a)/(b-a));
// Each hand has its own grip envelope. Both are closed during each dwell.
// Ball centre is continuous: no object switch or discontinuous reparenting.
export function transferState(t){
 t=Math.max(0,Math.min(TRANSFER_DURATION,t));
 if(t<5)return {tag:'pickup',owner:t<3?'table':'R',right:null,left:null};
 if(t<6.5)return {tag:'bring-to-centre',owner:'R',centre:s(t,5,6.5),right:1,left:0,rGrip:1,lGrip:0};
 if(t<8)return {tag:'left-approach',owner:'R',centre:1,right:1,left:.76*s(t,6.5,8),rGrip:1,lGrip:0};
 if(t<9)return {tag:'left-close',owner:'R',centre:1,right:1,left:.76+.24*s(t,8,9),rGrip:1,lGrip:s(t,8,9)};
 if(t<9.5)return {tag:'dual-RL',owner:'both',centre:1,right:1,left:1,rGrip:1,lGrip:1};
 if(t<10.5)return {tag:'right-open',owner:'L',centre:1,right:1-.24*s(t,9.5,10.5),left:1,rGrip:1-s(t,9.5,10.5),lGrip:1};
 if(t<11.5)return {tag:'right-withdraw',owner:'L',centre:1,right:.76*(1-s(t,10.5,11.5)),left:1,rGrip:0,lGrip:1};
 if(t<12.5)return {tag:'left-carry',owner:'L',centre:1,leftAway:s(t,11.5,12.5),right:0,left:1,rGrip:0,lGrip:1};
 if(t<13.5)return {tag:'left-return',owner:'L',centre:1,leftAway:1-s(t,12.5,13.5),right:0,left:1,rGrip:0,lGrip:1};
 if(t<15)return {tag:'right-approach',owner:'L',centre:1,right:.76*s(t,13.5,15),left:1,rGrip:0,lGrip:1};
 if(t<16)return {tag:'right-close',owner:'L',centre:1,right:.76+.24*s(t,15,16),left:1,rGrip:s(t,15,16),lGrip:1};
 if(t<16.5)return {tag:'dual-LR',owner:'both',centre:1,right:1,left:1,rGrip:1,lGrip:1};
 if(t<17.5)return {tag:'left-open',owner:'R',centre:1,right:1,left:1-.24*s(t,16.5,17.5),rGrip:1,lGrip:1-s(t,16.5,17.5)};
 if(t<18.5)return {tag:'left-withdraw',owner:'R',centre:1,right:1,left:.76*(1-s(t,17.5,18.5)),rGrip:1,lGrip:0};
 return {tag:'right-finish',owner:'R',centre:1-s(t,18.5,20),right:1,left:0,rGrip:1,lGrip:0};
}
// Strict result is separate from geometric proximity (inherited right grip may fail).
export function handContact(m){return !!m&&m.gaps?.length===5&&m.gaps.every(Number.isFinite)&&m.depth<=.003&&m.contacts>=3&&Math.abs(m.gaps[3])<=.003&&Math.abs(m.palmGap)<=.002&&m.crossings===0;}
export function transferAudit(samples){
 const dualRL=samples.filter(s=>s.tag==='dual-RL'),dualLR=samples.filter(s=>s.tag==='dual-LR');
 const held=samples.filter(s=>s.owner!=='table');
 const bad=held.filter(s=>s.failures.length);
 const dualGood=s=>s.rContact&&s.lContact&&s.rStrict&&s.lStrict&&!s.failures.length;
 const complete=dualRL.length>0&&dualLR.length>0&&samples.some(s=>s.tag==='left-carry')&&samples.some(s=>s.tag==='right-finish');
 return {pass:complete&&bad.length===0&&dualRL.every(dualGood)&&dualLR.every(dualGood),coverage:complete,heldFrames:held.length,failedHeldFrames:bad.length,dualRLFrames:dualRL.length,dualLRFrames:dualLR.length,dualRLContactFrames:dualRL.filter(s=>s.rContact&&s.lContact).length,dualLRContactFrames:dualLR.filter(s=>s.rContact&&s.lContact).length,dualRLStrictFrames:dualRL.filter(dualGood).length,dualLRStrictFrames:dualLR.filter(dualGood).length};
}
