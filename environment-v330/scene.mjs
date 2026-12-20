import {measureContact} from '../production-v326/contact.mjs';
import {runFall} from '../environment-fall-v330.mjs';
import {composeProduction,planRecovery} from '../production-v322/recovery.mjs';
import {validateLayout} from '../environment-v329/environment.mjs';
// Legacy proxy rig is smaller than the display robot; this conservative coordinate conversion is approximate.
export const DISPLAY_SCALE=1.18;
export function solverObstacles(layout){validateLayout(layout);return layout.objects.filter(o=>['wall','prop','trim'].includes(o.role)).map(o=>({id:o.id,center:o.center.map(v=>v/DISPLAY_SCALE),size:o.size.map(v=>v/DISPLAY_SCALE)}));}
export function composeEnvironmentScene({dir,mu,library,layout,mode='strong',miss=false,allowCinematicFallback=true}){
 const contact=measureContact(dir,mode,miss);if(!contact.trigger)return {contact,source:'no-fall',composition:null};
 const obstacles=solverObstacles(layout);
 const measured=runFall(dir,mu,undefined,contact.impulse,obstacles);
 const summarize=p=>({colliders:p.environmentColliders,contacts:p.environmentContacts,peakImpulse:p.peakEnvironmentImpulse});
 // Do not substitute a free-fall clip if actual furniture impact is detected: recovery library does not cover it.
 if(Object.keys(measured.environmentContacts).length)return {contact,source:'obstacle-impact-review',physics:measured,environment:summarize(measured),composition:null,reason:'Furniture contact needs a different recovery clip'};
 const good=p=>p.physicsPass&&p.transitionPass&&p.motionPass;
 const base=measured.frames.findIndex(f=>f.stage==='settled-hold');let rejected='Impact failed physics gates';
 if(good(measured)&&base>=0){try{const plan=planRecovery(measured.frames[base],library);if(plan.ok)return {contact,source:'measured-proxy-impact',physics:measured,environment:summarize(measured),composition:composeProduction(measured.frames,library),rejected:null};rejected=plan.reason;}catch(e){rejected=String(e);}}
 if(!allowCinematicFallback)return {contact,source:'rejected',environment:summarize(measured),composition:null,rejected};
 const fallback=runFall(dir,mu,undefined,0,obstacles);
 if(!fallback.pass||Object.keys(fallback.environmentContacts).length)return {contact,source:'obstacle-or-physics-review',physics:fallback,environment:summarize(fallback),composition:null,rejected};
 return {contact,source:'contact-triggered-calibrated-fall',physics:fallback,environment:summarize(fallback),composition:composeProduction(fallback.frames,library),rejected};
}
