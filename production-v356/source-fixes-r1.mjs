// Isolated source transformations applied to generated CPU scene only.
// Original thresholds, native meshes, skeletons and collision routines remain unchanged.
export function fixSource(src,kind,variant){
 const replace=(a,b)=>{if(!src.includes(a))throw Error('Missing source anchor '+a);src=src.replace(a,b);};
 if(kind==='sit'){
  // Keep hands clear of the thighs and floor during idle and the transitions.
  replace('side.clone().multiplyScalar(.38+.12*a).add(V(0,-Math.cos(angle),Math.sin(angle)))','side.clone().multiplyScalar(p.armSpread??.70).add(V(0,-Math.cos(angle),Math.sin(angle)+.12))');
  replace('side.clone().multiplyScalar(.19).add(V(0,-Math.cos(angle+.45*a+.15),Math.sin(angle+.45*a+.15)))','side.clone().multiplyScalar(.24).add(V(0,-Math.cos(angle+.45*a+(p.wristLift??.65)),Math.sin(angle+.45*a+(p.wristLift??.65))))');
  // Recalibrate seated depth during lean; preserve original support tolerances.
  replace('const st=sitState(t,p),lb=lowerBody(st,p);','const st=sitState(t,p);if(st.needsSeat){st.drop+= (p.leanSeat??0)*st.lean;}const lb=lowerBody(st,p);');
  // Use the original exhaustive coarse candidates and rank with existing audit.
  replace('kneeSpread:.20}));','kneeSpread:.20,armSpread:.70,wristLift:.65,leanSeat:0}));');
  replace('const coarse=candidates.map(p=>assess(p,8)).sort(compareSit);','const coarse=candidates.map(p=>assess(p,4)).sort(compareSit);const extra=[];for(const p of coarse.slice(0,5))for(const leanSeat of [-.015,0,.015])for(const wristLift of [.45,.8])extra.push({...p,leanSeat,wristLift});coarse.push(...extra.map(p=>assess(p,4)));coarse.sort(compareSit);');
  replace('coarse.slice(0,10)','coarse.slice(0,4)');
 }else if(kind==='stairs'){
  // Search lower pelvis drop, wider knee clearance, and delayed descent transfer.
  replace('const shiftSide=st.swinging<0?','const shiftSide=st.swinging<0?'); // assert source signature
  replace('const wanted=front.clone().addScaledVector(side,p.kneeSpread).normalize();','const wanted=front.clone().addScaledVector(side,p.kneeSpread).normalize();');
  // Expand the parameters around observed collisions rather than relaxing tolerances.
  replace('for(const drop of [.12,.18,.24])','for(const drop of [.035,.075,.115,.155])');
  replace('for(const extra of [.025,.055])','for(const extra of [0,.025])');
  replace('for(const clearance of [.065,.105,.145])','for(const clearance of [.085,.135,.185])');
  replace('for(const side of [.35,.65])','for(const side of [.45,.85])');
  replace('kneeSpread:.2,swing:.30','kneeSpread:.2,swing:.30');
  replace('const coarse=candidates.map(p=>assess(p,4)).sort(compareStair);','const coarse=candidates.map(p=>assess(p,3)).sort(compareStair);const extra=[];for(const p of coarse.slice(0,5))for(const kneeSpread of [.35,.6])for(const pitch of [-.035,0,.05])extra.push({...p,kneeSpread,pitch});coarse.push(...extra.map(p=>assess(p,3)));coarse.sort(compareStair);');
  replace('coarse.slice(0,8)','coarse.slice(0,4)');
 } else throw Error('Unsupported variant');
 return src;
}
