// Every weapon has a model, a menu picture and a muzzle that lines up, and still fires.
()=>{
 const assert=(ok,x)=>{if(!ok)throw Error(x)}, out={};
 for(const id of SLOTS){
  const g=Arms.geo[id], w=WEAPONS[id];
  assert(g&&g.attributes.aM,'model '+id); assert(g.attributes.position.array.every(Number.isFinite)&&g.attributes.normal.array.every(Number.isFinite),'broken shape '+id);
  assert((Arms.icon[id]||'').length>2000,'picture '+id);
  const tris=g.index.count/3; assert(tris<12000,'too heavy '+id+' '+tris);
  if(id==='teeth')continue;
  g.computeBoundingBox(); const b=g.boundingBox; assert(b.containsPoint(V(0,0,0)),'grip '+id);
  if(w.len&&id!=='grenade')assert(b.max.z>=w.len-.1,'muzzle '+id);
  Arms.give(id,w.pack||0,true); Arms.select(id); Arms.cd=0; const n=Arms.ammo[id], shots=Arms.shots.length; Arms.fire();
  assert(!w.max||Arms.ammo[id]===n-1,'ammo '+id); if(Arms.mesh[id])assert(Arms.shots.length===shots+(w.n||1),'shots '+id);
  Arms.update(.03); assert(Arms.hold.visible&&Arms.hold.geometry===g,'in hand '+id); out[id]=Math.round(tris);
 }
 return out;
}
