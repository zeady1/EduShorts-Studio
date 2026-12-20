import {fixSource as refine} from './refine-fixes.mjs';
export function fixSource(src,kind){
 src=refine(src,kind);const replace=(a,b)=>{if(!src.includes(a))throw Error('Missing source anchor '+a);src=src.replace(a,b);};
 if(kind==='sit'){
  // Do not lift in the preparation phase. The lean correction is a continuous rise-only trajectory.
  replace('st.drop+=(p.leanSeat??0)*st.lean;','if(t>=RISE)st.drop+=(p.leanSeat??0)*st.lean;');
  replace('[-.006,-.009,-.012,-.015,-.018,-.021,-.024,-.03,-.036,-.045]','[-.006,-.009,-.012,-.015,-.018,-.021,-.024,-.03]');
 }else if(kind==='stairs'){
  // Shift knee bend plane laterally and keep pelvis lift within the original reach window.
  replace('for(const forward of [.04,.08,.12,.16,.20])for(const lift of [.0,.04,.08])for(const drop of [.075,.115,.155])candidates.push({...seed,forward,lift,drop});','for(const forward of [.04,.10,.16,.22])for(const lift of [-.08,-.04,0])for(const drop of [.08,.16])for(const kneeSpread of [.6,1.2])candidates.push({...seed,forward,lift,drop,kneeSpread,side:.75});');
 }
 return src;
}
