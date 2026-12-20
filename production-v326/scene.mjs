import {measureContact} from './contact.mjs';
import {runFall as impactFall} from '../contact-fall-v326.mjs';
import {runFall as calibratedFall} from '../live-fall-v323.mjs';
import {composeProduction,planRecovery} from '../production-v322/recovery.mjs';
const acceptable=p=>p.physicsPass&&p.transitionPass&&p.motionPass;
export function composeContactScene({dir,mu,mode='strong',miss=false,library,allowCinematicFallback=true}){
 const contact=measureContact(dir,mode,miss);
 if(!contact.trigger)return {contact,source:'no-fall',reason:'No supported strong contact',composition:null};
 const measured=impactFall(dir,mu,undefined,contact.impulse);const base=measured.frames.findIndex(f=>f.stage==='settled-hold');let plan=null,reason=null;
 if(!acceptable(measured)||base<0)reason='Impact failed geometry/motion/settling gates';else try{plan=planRecovery(measured.frames[base],library);if(!plan.ok)reason=plan.reason;}catch(e){reason=String(e);}
 if(!reason){return {contact,source:'measured-proxy-impact',physics:measured,composition:composeProduction(measured.frames,library),rejected:null};}
 const rejected={reason,fit:plan?.score??null,nearest:plan?.nearest??null,geometryPass:measured.physicsPass,transitionPass:measured.transitionPass,motionPass:measured.motionPass};
 if(!allowCinematicFallback)return {contact,source:'rejected',rejected,composition:null};
 const physics=calibratedFall(dir,mu);if(!physics.pass)throw Error('Calibrated fall failed');
 return {contact,source:'contact-triggered-calibrated-fall',physics,composition:composeProduction(physics.frames,library),rejected};
}
