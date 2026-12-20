// Coordinates in the local object/palm plane. Fingers wrap on the front, thumb opposes them.
export const duration=24;
export const segments=['OPEN / CLOSE','INDEPENDENT FINGERS','SMALL SPHERE','LARGE SPHERE','CYLINDER GRIP','BOX GRIP','WRIST ROTATION','RELEASE'];
export const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
export const ease=v=>{v=clamp(v);return v*v*(3-2*v)};
export function arc(radius,x,angles,tube=.065){return angles.map(a=>[x,Math.cos(a)*(radius+tube)/Math.cos(.24),Math.sin(a)*(radius+tube)/Math.cos(.24)]);}
export function spherePath(radius,x,tube=.065){const r=Math.sqrt(Math.max(0,(radius+tube)**2-x*x))/Math.cos(.24);return [0,.48,.96,1.44].map(a=>[x,r*Math.cos(a),r*Math.sin(a)]);}
