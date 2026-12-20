export function fixSource(src,kind){
 if(kind!=='handshake')throw Error('handshake only');
 const a=src.indexOf('const first=plans.map'),b=src.indexOf('if(!chosen)throw Error(\'No handshake candidate\')',a);if(a<0||b<0)throw Error('missing anchors');
 return src.slice(0,a)+`// Search actual palm and digit geometry with original orientation/collision gates.
const candidates=[];for(const side of [-1,1])for(const gap of [.05,.25,.45,.65,.85])for(const zOffset of [-.35,0,.35])for(const elbow of [.35,1.1])candidates.push({...seed,side,offset:side*.85,gap,zOffset,elbow});
let first=candidates.map(staticAssess).sort(compareContact);let staticScreen=first;
for(let round=0;round<2;round++){const trial=[];for(const {rank,staticResult,...p} of staticScreen.slice(0,4)){for(const roll of [-.65,-.32,.32,.65]){trial.push({...p,rollA:p.rollA+roll});trial.push({...p,rollB:p.rollB+roll});}for(const delta of [-.12,.12]){trial.push({...p,gap:Math.max(0,p.gap+delta)});trial.push({...p,zOffset:p.zOffset+delta});trial.push({...p,yOffset:p.yOffset+delta});trial.push({...p,drop:p.drop+delta*.3});}for(const curl of shapes){trial.push({...p,curlA:curl});trial.push({...p,curlB:curl});}}staticScreen=[...staticScreen,...trial.map(staticAssess)].sort(compareContact);}
const refinements=[];const pathPlans=staticScreen.slice(0,6).map(({rank,staticResult,...p})=>p);function assess(p,times){const L=layout(p);return {...p,audit:partnerAudit(times.map(t=>sample(t,p,L)),mode)};}
const times=rate=>Array.from({length:DURATION*rate+1},(_,i)=>i/rate);const coarse=pathPlans.map(p=>assess(p,times(4))).sort(comparePartner);let chosen=null,checked=0;
for(const p of coarse.slice(0,2)){const {audit,...plan}=p;const f=assess(plan,times(60));checked++;if(!chosen||comparePartner(f,chosen)<0)chosen=f;if(f.audit.pass)break;}
`+src.slice(b);
}
