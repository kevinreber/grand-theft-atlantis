// Playwright evaluates this in a fresh test-mode game.
()=>{
 const check=(ok,label)=>{if(!ok)throw Error(label)},out=[],still=()=>{phoneQ.length=0;P.hp=100;P.tethers=[];if(W.stars)clearWanted();for(const k in keys)keys[k]=false};
 const go=(n,f)=>{for(let i=0;i<n;i++){f&&f(i);step(.04)}}, here=()=>districtAt(P.pos.x,P.pos.z);
 Leviathan.update=Kaiju.update=Cthulhu.update=()=>{}; G.mode==='title'&&begin();
 check(!Outer.places.some(p=>p.ready),'places wait until the game has started');
 // the old ground and the new ground meet without a step
 for(let s=-890;s<=890;s+=7){check(Math.abs(groundAt(-900,s)-groundAt(-900.01,s))<.2,'west seam '+s);check(Math.abs(groundAt(s,-900)-groundAt(s,-900.01))<.2,'north seam '+s)}
 const t0=performance.now();Outer.finishAll();out.push('towns built in '+(performance.now()-t0|0)+' ms');check(Outer.places.length===4&&Outer.places.every(p=>p.ready)&&!CHUNKS.size&&!LIFT,'built');
 // both lanes of the Conveyor stay clear of hills, buildings and the surface
 for(const L of STREAMS)if(L.long)L.pts.forEach((p,i)=>{const q=p.clone();collide(q,7);check(q.distanceTo(p)<.01,'lane '+L.way+' blocked at '+[p.x|0,p.y|0,p.z|0]);check(p.y<SURF-10,'lane too high')});
 // ride from Atlantis to each stop, hands off the controls
 for(const L of STREAMS)if(L.long){still();const s=L.stops.find(s=>s.name==='Atlantis West'),seen=new Set();P.pos.copy(s.p);P.vel.set(0,0,0);let secs=0,city=0,off=0;
  go(2200,()=>{if(seen.size>=6)return;still();secs+=.04;if(!P.stream)off++;for(const q of L.stops)if(near(q.p,P.pos,30)&&!seen.has(q.name)){seen.add(q.name);if(q.name==='San Francisquid')city=secs}});
  check(seen.size===6&&off<5,'lap '+[...seen]+' off '+off);out.push((L.way>0?'west':'north')+' lane: city in '+city.toFixed(0)+' s, lap in '+secs.toFixed(0)+' s')}
 // a rider can steer out
 {const L=STREAMS[1],s=L.stops.find(s=>s.name==='San Francisquid');P.pos.copy(L.pts[s.k-30]);P.vel.copy(L.tan[s.k-30]).multiplyScalar(140);G.cam.yaw=Math.atan2(-1,0);G.cam.pitch=-.2;let left=0;go(100,()=>{still();G.cam.idle=0;keys.KeyW=keys.ShiftLeft=true;P.st=1;if(!P.stream)left++});check(left>40,'steer out '+left);check(P.pos.x<L.pts[s.k].x-20,'off at the stop');still()}
 // every prize can be reached, and no quest point is inside a wall
 for(const p of [...POI.conches.slice(25),...POI.sprays,...POI.jails,...POI.hospitals,...Arms.shops.map(s=>s.p)]){const q=p.clone();q.y+=.5;collide(q,1.45);check(q.distanceTo(p)<5,'buried '+[p.x|0,p.y|0,p.z|0]+' '+q.distanceTo(p).toFixed(1))}
 check(new Set(items.filter(t=>t.kind==='conch').map(t=>t.id)).size===POI.conches.length&&POI.conches.length>=33,'conches');
 // the streets of the second city have traffic that follows the hills, residents and police
 still();P.pos.set(SFC.x,sfHeight(SFC.x,SFC.z+42)+12,SFC.z+42);P.vel.set(0,0,0);let low=99,high=-99,n=0;go(500,()=>{still();P.pos.set(SFC.x,sfHeight(SFC.x,SFC.z+42)+12,SFC.z+42);P.vel.set(0,0,0);for(const v of cars)if(v.ai==='traffic'&&near(v.pos,P.pos,250)){const h=v.pos.y-groundAt(v.pos.x,v.pos.z);low=Math.min(low,h);high=Math.max(high,h);n++}});
 check(n>2000&&low>.3&&high<20,'traffic '+[n,low,high]);check(cits.filter(c=>c.on&&near(c.pos,P.pos,260)).length>15,'residents');check(cops.length>2,'police');out.push('traffic rides '+low.toFixed(1)+' to '+high.toFixed(1)+' above the road');
 for(const [p,name] of [[SFC,'Haight-Abyssbury'],[GULP,'Dry Gulp'],[CRUDE,'Crudewater'],[BRR,'Brrmuda'],[{x:BRIDGE.x,z:-1300},'The Golden Bait Bridge'],[ROCKPEN,'Alcatrawl']]){const d=districtAt(p.x-(p===SFC?100:0),p.z);check(d===name,name+' '+d)}
 check(districtAt(0,0)!=='Haight-Abyssbury'&&districtAt(-40,-40)==='Poseidon Plaza','Atlantis keeps its names');
 // losing out here wakes you in the nearest ward, and a respray puts you back on the street
 check(nearest(POI.hospitals).name==='San Francisquid General'&&nearest(POI.jails).x<-900,'nearest ward');
 // the edge of the world pushes back, and the old west edge no longer does
 still();P.pos.set(WORLD.x0+30,165,300);P.vel.set(0,0,0);go(60,()=>{still();P.pos.y=165});check(P.pos.x>WORLD.x0+34,'edge current '+P.pos.x);still();P.pos.set(-870,80,75);P.vel.set(0,0,0);go(20,still);check(Math.abs(P.pos.x+870)<3,'free in the pass');
 // the map opens on both scales and the base map is restored after drawing
 setMode('map');check(MV===BASE,'map view');zoomMap(9);check(view.half===WHOLE&&MV===BASE,'whole ocean');setMode('play');
 P.pos.set(0,12,42);go(3);check(here()==='Downtown Atlantis','home');
 return out.join(', ');
}
