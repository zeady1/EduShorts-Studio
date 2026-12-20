// Non-destructive hybrid routing. No physics forces during cached recovery playback.
// This is for the exact validated fall traces, not an arbitrary dynamic state.
export function composeCachedRecovery(fall,trial,initial=fall.find(f=>f.stage==='settled-hold')) {
 if(!Array.isArray(fall)||fall.length!==481||!trial?.handoff||!Array.isArray(trial.rows))throw Error('Invalid validated source');
 const base=fall.findIndex(f=>f.stage==='settled-hold');
 if(base<0||!initial?.poses||!Number.isInteger(trial.handoff.index)||trial.handoff.index<0||trial.handoff.index>=trial.rows.length)throw Error('No stable handoff');
 const expected=fall[base].poses;
 if(initial.poses.length!==expected.length)throw Error('Unexpected skeleton');
 for(let i=0;i<expected.length;i++){
  const a=expected[i],b=initial.poses[i];
  if(a.id!==b.id||!b.p?.every(Number.isFinite)||!b.q?.every(Number.isFinite)||b.p.length!==3||b.q.length!==4||Math.abs(Math.hypot(...b.q)-1)>1e-5)throw Error('Invalid handoff pose');
  const distance=Math.hypot(...a.p.map((v,k)=>v-b.p[k])),angle=2*Math.acos(Math.min(1,Math.abs(a.q.reduce((s,v,k)=>s+v*b.q[k],0))));
  if(distance>1e-6||angle>1e-3)throw Error('Unmatched settled state; no cached recovery allowed');
 }
 return {base,frames:fall.map((f,i)=>i<=base?f:{...trial.rows[Math.min(i-base-1,trial.handoff.index)],stage:'recovery'}),mode:'cached-assisted-origin',runtimeRecoveryTorques:false};
}
