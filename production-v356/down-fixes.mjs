import {fixSource as refine} from './refine-fixes.mjs';
export function fixSource(src,kind){
 if(kind!=='stairs')throw Error('down only');src=refine(src,kind);
 const replace=(a,b)=>{if(!src.includes(a))throw Error('Missing source anchor '+a);src=src.replace(a,b);};
 // Shift placement within the available tread, never change stair boxes or sole heights.
 replace('st.rootY+=(p.lift??0)*w;}return st;','st.rootY+=(p.lift??0)*w;}if(mode===\'down\'){for(const o of st.offsets)o.z+=(p.footAdvance??0);st.rootZ+=(p.footAdvance??0);}return st;');
 replace('const wanted=front.clone().addScaledVector(side,p.kneeSpread).normalize();','const wanted=front.clone().multiplyScalar(p.kneeForward??1).addScaledVector(side,p.kneeSpread).normalize();');
 replace('for(const forward of [.04,.08,.12,.16,.20])for(const lift of [.0,.04,.08])for(const drop of [.075,.115,.155])candidates.push({...seed,forward,lift,drop});','for(const footAdvance of [0,.025,.05])for(const kneeForward of [.15,.4,.75,1])for(const drop of [.08,.14,.20])for(const forward of [.0,.08])candidates.push({...seed,footAdvance,kneeForward,drop,forward,lift:0,kneeSpread:.6,side:.65});');
 // Export actual minimum native stance-foot rectangle margin per pose for the independent 12 fps audit.
 replace('let stanceDrift=0,stanceGap=0;','let stanceDrift=0,stanceGap=0,stanceTreadMargin=Infinity;');
 replace('minY=Math.min(minY,v.y);support.expandByPoint(v);','minY=Math.min(minY,v.y);support.expandByPoint(v);const index=st.offsets[j].index,low=centerZ+index*tread-tread/2-(index===0?1.2:0),high=centerZ+index*tread+tread/2+(index===COUNT?1.2:0);stanceTreadMargin=Math.min(stanceTreadMargin,v.z-low,high-v.z);');
 replace("if(stanceDrift>.004||stanceGap>.004)failures.push('stance foot contact');","if(stanceDrift>.004||stanceGap>.004)failures.push('stance foot contact');if(stanceTreadMargin<-.003)failures.push('stance footprint outside tread');");
 replace('return {t,mode,tag:st.tag,stanceDrift,stanceGap,','return {t,mode,tag:st.tag,stanceTreadMargin,stanceDrift,stanceGap,');
 return src;
}
