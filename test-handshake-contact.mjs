import assert from 'node:assert/strict';
import {contactSchedule,contactRank} from './handshake-contact.mjs';
let count=0;const ok=x=>{assert.ok(x);count++;};
let last=contactSchedule(0);
for(let i=0;i<=2400;i++){
 const t=i/240,h=contactSchedule(t);
 for(const key of ['approach','close','curl']){ok(h[key]>=0&&h[key]<=1);ok(Math.abs(h[key]-last[key])<.02);}
 ok(Math.abs(h.shake)<=.022+1e-9);
 if(t<=1||t>=9)ok(h.approach===0&&h.close===0&&h.curl===0);
 if(t<=2.35||t>=7.75)ok(h.close===0);
 if(t<=2.85||t>=7.05)ok(h.curl===0);
 if(h.contact)ok(h.approach===1&&h.close===1&&h.curl===1);
 if(h.curl>0)ok(h.approach===1&&h.close>0);
 if(h.approach<1)ok(h.close===0&&h.curl===0);
 last=h;
}
const ideal={intersections:0,selfHits:[[],[]],digitCross:[0,0],endpointError:0,details:{palm:.002,gap:.001,digits:[3,3],orientation:[{thumb:[0,1,0],palm:[1,0,0]},{thumb:[0,1,0],palm:[-1,0,0]}]}};
const apart={...ideal,details:{...ideal.details,palm:.05,gap:.04,digits:[0,0]}};
for(const n of [1,2,10,100])ok(contactRank({...ideal,intersections:n})>contactRank(apart));
ok(contactRank(ideal)<contactRank(apart));
ok(contactRank({...ideal,selfHits:[['arm/body'],[]]})>contactRank(apart));
ok(contactRank({...ideal,digitCross:[1,0]})>contactRank(apart));
ok(contactRank({...ideal,endpointError:.004})>contactRank(apart));
console.log(`PASS: ${count} synthetic schedule/ranking assertions; no native mesh evaluated.`);
