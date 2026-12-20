// Independent Rapier world adapter: fixed colliders for environment geometry; not the legacy fall world.
export function attachEnvironmentColliders(R,world,layout,{friction=.8}={}){
 if(!Number.isFinite(friction)||friction<0)throw Error('Invalid friction');
 const colliders=new Map();try{for(const o of layout.objects){const c=world.createCollider(R.ColliderDesc.cuboid(...o.size.map(x=>x/2)).setTranslation(...o.center).setFriction(friction).setRestitution(0));colliders.set(o.id,c);}}catch(e){for(const c of colliders.values())world.removeCollider(c,false);throw e;}
 return {colliders,dispose(){for(const c of colliders.values())world.removeCollider(c,false);colliders.clear();}};
}
