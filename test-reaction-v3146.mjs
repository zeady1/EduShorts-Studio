import assert from 'node:assert/strict';
import {recoveryDrop,RECOVERY_DEPTHS} from './reaction-recovery-v3146.mjs';
import {reactionState,pushForce} from './reaction-motion-v3142.mjs';
let n=0; const check=x=>{assert.ok(x);n++;};
for(const mode of ['light','medium','strong'])for(const depth of RECOVERY_DEPTHS)for(let i=0;i<=2400;i++){
 const t=i/240,extra=recoveryDrop(t,mode,depth),next=recoveryDrop(t+1/240,mode,depth);
 check(extra>=0&&extra<=depth+1e-12);check(Math.abs(next-extra)<=depth*1.5/(.35*240)+1e-12);
 if(mode!=='strong'||t<=3.65||t>=4.65)check(extra===0);
 if(pushForce(t,mode)>0)check(extra===0);
 if(mode==='strong'&&t>=4.116&&t<=4.2)check(Math.abs(extra-depth)<1e-12);
 const st=reactionState(t,.41550397872924805,.41550397872924805,mode);check(st.drop+extra<=.105+1e-12);
}
console.log(`PASS: ${n} synthetic recovery envelope checks`);
