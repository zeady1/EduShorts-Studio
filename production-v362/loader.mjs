import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const root = new URL('../.vite-v319/deps/', import.meta.url);
export async function resolve(spec,ctx,next){
 if(spec==='three')return {url:new URL('three.js',root).href,shortCircuit:true};
 if(spec==='@dimforge/rapier3d-compat')return {url:new URL('@dimforge_rapier3d-compat.js',root).href,shortCircuit:true};
 if(spec.startsWith('.') && ctx.parentURL?.includes('/vendor/stick-steel/') && !/\.[a-z]+$/i.test(spec)){
   const candidate=new URL(spec+'.ts',ctx.parentURL);
   if(existsSync(fileURLToPath(candidate)))return next(candidate.href,ctx);
 }
 return next(spec,ctx);
}
