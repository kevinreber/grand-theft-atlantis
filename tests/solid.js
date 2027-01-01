// Playwright evaluates this in a fresh test-mode game.
()=>{
 const check=(ok,label)=>{if(!ok)throw Error(label)},out=[],moved=(p,r)=>{const q=p.clone();collide(q,r);return q.distanceTo(p)};
 const still=()=>{phoneQ.length=0;P.hp=100;P.st=1;P.tethers=[];if(W.stars)clearWanted();G.mode='play';for(const k in keys)keys[k]=false};
 const swim=(to,n,dt=.033)=>{for(let i=0;i<n;i++){still();const d=to().sub(P.pos);G.cam.yaw=Math.atan2(d.x,d.z);G.cam.pitch=clamp(Math.atan2(d.y,Math.hypot(d.x,d.z)),-1.2,1.1);G.cam.idle=0;keys.KeyW=keys.ShiftLeft=true;step(dt)}};
 Leviathan.update=Kaiju.update=Cthulhu.update=()=>{};updateCops=()=>{};G.mode==='title'&&begin();Outer.finishAll();
 // almost everything that is drawn is solid: boost at things all over the map, from every side
 const big=ALLCOL.filter(c=>!c.blob&&!c.thin&&c.y1-c.y0>3&&c.x1-c.x0>3&&c.z1-c.z0>3);let tried=0;const inside=[],kinds={};
 for(let i=0;i<260;i++){const c=big[Math.floor(hash2(i,7)*big.length)],x=(c.x0+c.x1)/2,y=(c.y0+c.y1)/2,z=(c.z0+c.z1)/2,a=hash2(i,8)*TAU,r=Math.hypot(c.x1-c.x0,c.z1-c.z0)/2+9;
  const from=V(x+Math.sin(a)*r,clamp(y,groundAt(x,z)+2.5,SURF-4),z+Math.cos(a)*r);if(from.y<groundAt(from.x,from.z)+2||Solids.at(from,2.2))continue;
  P.veh=null;P.pos.copy(from);P.vel.set(0,0,0);P.stream=null;tried++;kinds[c.k||'upright']=(kinds[c.k||'upright']||0)+1;swim(()=>V(x,from.y,z),20,.05);if(Solids.at(P.pos,.6))inside.push([c.k,x|0,y|0,z|0].join())}
 check(tried>90,'too few tries '+tried);check(!inside.length,'swam into '+inside.slice(0,6).join(' | '));out.push(tried+' walls, rocks and roofs held '+JSON.stringify(kinds));
 // creatures, people and vehicles
 P.stream=null;const face=(name,at,start)=>{still();P.veh=P.stream=null;P.pos.copy(at()).add(start);P.vel.set(0,0,0);let worst=0;for(let i=0;i<45;i++){swim(at,1);Bodies.near();for(let k=0;k<Bodies.n;k++){const b=Bodies.L[k];if(b.pos.distanceTo(at())<.01)worst=Math.max(worst,Bodies.touch(b))}}check(worst<.5,name+' swum through by '+worst.toFixed(2));return worst};
 const mate=cits.find(c=>c.on&&c.pos.y>groundAt(c.pos.x,c.pos.z)+2),ride=cars.find(c=>c.ai==='parked');check(mate&&ride,'someone to meet');
 face('resident',()=>mate.pos.clone(),V(0,0,7));face('car',()=>ride.pos.clone(),V(0,1,12));face('Bess',()=>Yard.bess.position.clone(),V(0,3,12));face('shop shell',()=>Arms.shops[0].m.position.clone(),V(0,0,16));face('whale',()=>amb.w.position.clone(),V(0,14,0));
 // places to go and hide are still open, and nothing worth having is walled in
 for(const c of COVER){const g=groundAt(c.x,c.z);let room=false;for(let a=0;a<12&&!room;a++)for(const f of [0,.4,.75])for(let y=g+2;y<Math.min(c.y1,g+30)&&!room;y+=2)room=moved(V(c.x+Math.sin(a)*c.r*f,y,c.z+Math.cos(a)*c.r*f),1.45)<.1;check(room,'no room to hide in the '+c.kind+' at '+[c.x|0,c.z|0])}
 for(const [n,p] of [...items.map(t=>[t.kind,t.p]),...Arms.pick.map(t=>['weapon',t.p]),...POI.jails.map(p=>['jail',p]),...POI.hospitals.map(p=>['ward',p]),...POI.sprays.map(p=>['respray',p])])check(moved(p,1.45)<3.2,n+' is walled in at '+p.toArray().map(Math.round));
 for(const L of STREAMS)L.pts.forEach(p=>check(moved(p,7)<.01,'current blocked at '+p.toArray().map(Math.round)));
 // a shark can still reach a car door, bite someone, and ride Gladys
 still();P.veh=P.stream=null;const home=ride.pos.clone();P.pos.copy(home).add(V(0,1,7));P.vel.set(0,0,0);swim(()=>ride.pos.clone(),40);still();step(.033);useKey();check(P.veh===ride,"car door out of reach, "+P.pos.distanceTo(home).toFixed(1)+' '+ride.pos.distanceTo(home).toFixed(1));for(let i=0;i<30;i++){still();step(.033)}check(P.veh===ride,'thrown out of the car');useKey();for(let i=0;i<30;i++){still();step(.033)}check(!P.veh&&!Solids.at(P.pos,.6),'getting out');
 const prey=cits.find(c=>c.on&&c.pos.y>groundAt(c.pos.x,c.pos.z)+2);still();P.stream=null;P.pos.copy(prey.pos).add(V(0,0,6));P.vel.set(0,0,0);const hp=prey.hp;let bit=false;for(let i=0;i<90&&!bit;i++){swim(()=>prey.pos.clone(),1);doBite();bit=prey.hp!==hp||!prey.on}check(bit,'bite out of reach');
 still();P.pos.copy(Gladys.seat);P.vel.set(0,0,0);step(.033);P.pos.copy(Gladys.seat);useKey();check(Gladys.riding,'Gladys');for(let i=0;i<60;i++){still();step(.033)}check(Gladys.riding,'fell off Gladys');useKey();check(!Gladys.riding,'hop off');
 face('Cousin Hammer',()=>War.ham.position.clone(),V(9,0,0)); // last, because he starts talking
 return 'solid checks passed: '+out.join(', ');
}
