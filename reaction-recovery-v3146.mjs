import {smooth} from './reaction-motion-v3142.mjs';
// Smooth additional knee flexion during the strong-mode support exchange.
// Zero during the applied force and in all already validated modes.
export function recoveryDrop(t,mode,depth=0){
 if(mode!=='strong')return 0;
 return depth*smooth((t-3.65)/.35)*smooth((4.65-t)/.35);
}
export const RECOVERY_DEPTHS=[0,.006,.012,.020,.030,.045,.060];
