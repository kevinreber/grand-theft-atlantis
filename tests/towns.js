// Playwright evaluates this in a fresh test-mode game.
()=>{
 const check=(ok,label)=>{if(!ok)throw Error(label)},out=[],still=()=>{phoneQ.length=0;P.hp=100;P.tethers=[];if(W.stars)clearWanted();for(const k in keys)keys[k]=false};
 const go=(n,f)=>{for(let i=0;i<n;i++){f&&f(i);step(.04)}}, here=()=>districtAt(P.pos.x,P.pos.z);
 Leviathan.update=Kaiju.update=Cthulhu.update=()=>{}; G.mode==='title'&&begin();
 check(!Outer.places.some(p=>p.ready),'places wait until the game has started');
 // the old ground and the new ground meet without a step
 for(let s=-890;s<=890;s+=7){check(Math.abs(groundAt(-900,s)-groundAt(-900.01,s))<.2,'west seam '+s);check(Math.abs(groundAt(900,s)-groundAt(900.01,s))<.2,'east seam '+s);check(Math.abs(groundAt(s,-900)-groundAt(s,-900.01))<.2,'north seam '+s)}
 const t0=performance.now();Outer.finishAll();out.push('towns built in '+(performance.now()-t0|0)+' ms');check(Outer.places.length===8&&Outer.places.every(p=>p.ready)&&!CHUNKS.size&&!LIFT,'built');
 // both lanes of the Conveyor stay clear of hills, buildings and the surface
 for(const L of STREAMS)if(L.long)L.pts.forEach((p,i)=>{const q=p.clone();collide(q,7);check(q.distanceTo(p)<.01,'lane '+L.way+' blocked at '+[p.x|0,p.y|0,p.z|0]);check(p.y<SURF-10,'lane too high')});
 // ride from Atlantis to each stop, hands off the controls
 for(const L of STREAMS)if(L.long){still();const s=L.stops.find(s=>s.name==='Atlantis West'),seen=new Set();P.pos.copy(s.p);P.vel.set(0,0,0);let secs=0,city=0,off=0;
  go(3200,()=>{if(seen.size>=L.stops.length)return;still();secs+=.04;if(!P.stream)off++;for(const q of L.stops)if(near(q.p,P.pos,30)&&!seen.has(q.name)){seen.add(q.name);if(q.name==='San Fransquidsco')city=secs}});
  check(seen.size===STOPS.length&&off<5,'lap '+[...seen]+' off '+off);out.push((L.way>0?'west':'north')+' lane: city in '+city.toFixed(0)+' s, lap in '+secs.toFixed(0)+' s')}
 // a rider can steer out
 {const L=STREAMS[1],s=L.stops.find(s=>s.name==='San Fransquidsco');P.pos.copy(L.pts[s.k-30]);P.vel.copy(L.tan[s.k-30]).multiplyScalar(140);G.cam.yaw=Math.atan2(-1,0);G.cam.pitch=-.2;let left=0;go(100,()=>{still();G.cam.idle=0;keys.KeyW=keys.ShiftLeft=true;P.st=1;if(!P.stream)left++});check(left>40,'steer out '+left);check(P.pos.x<L.pts[s.k].x-20,'off at the stop');still()}
 // every prize can be reached, and no quest point is inside a wall
 for(const p of [...POI.conches.slice(25),...POI.sprays,...POI.jails,...POI.hospitals,...Arms.shops.map(s=>s.p)]){const q=p.clone();q.y+=.5;collide(q,1.45);check(q.distanceTo(p)<5,'buried '+[p.x|0,p.y|0,p.z|0]+' '+q.distanceTo(p).toFixed(1))}
 check(new Set(items.filter(t=>t.kind==='conch').map(t=>t.id)).size===POI.conches.length&&POI.conches.length>=33,'conches');
 // the new streets are furnished, and nothing stands on a door, a ward, a respray or a conch
 check(Street.count>3000,'street furniture '+Street.count);for(const c of Street.cells.values())for(const k in c)for(const [x,y,z] of c[k])for(const p of [...POI.sprays,...POI.jails,...POI.hospitals,...Arms.shops.map(s=>s.p),...POI.conches.slice(25)])check(Math.hypot(p.x-x,p.y-y,p.z-z)>2.5,k+' in the way at '+[x|0,y|0,z|0]);
 // the streets of the second city have traffic that follows the hills, residents and police
 still();P.pos.set(SFC.x,sfHeight(SFC.x,SFC.z+42)+12,SFC.z+42);P.vel.set(0,0,0);let low=99,high=-99,n=0;go(500,()=>{still();P.pos.set(SFC.x,sfHeight(SFC.x,SFC.z+42)+12,SFC.z+42);P.vel.set(0,0,0);for(const v of cars)if(v.ai==='traffic'&&near(v.pos,P.pos,250)){const h=v.pos.y-groundAt(v.pos.x,v.pos.z);low=Math.min(low,h);high=Math.max(high,h);n++}});
 check(n>2000&&low>.3&&high<20,'traffic '+[n,low,high]);check(cits.filter(c=>c.on&&near(c.pos,P.pos,260)).length>15,'residents');check(cops.length>2,'police');out.push('traffic rides '+low.toFixed(1)+' to '+high.toFixed(1)+' above the road');
 for(const [p,name] of [[SFC,'Haight-Abyssbury'],[GULP,'Dry Gulp'],[CRUDE,'Crudewater'],[BRR,'Brrmuda'],[{x:BRIDGE.x,z:-1300},'The Golden Bait Bridge'],[ROCKPEN,'Alcatrawl'],[NYC,'Mantahattan'],[{x:NYC.x,z:NYC.z-294},'Central Shark'],[{x:NYC.x-84,z:NYC.z},'Tides Square'],[BKN,'Brookfin'],[HARBOR,'Lady Libertide'],[RLYEH,"R'lyeh"],[CINDER,'The Cinder Shelf']]){const d=districtAt(p.x-(p===SFC?100:0),p.z);check(d===name,name+' '+d)}
 check(districtAt(0,0)!=='Haight-Abyssbury'&&districtAt(-40,-40)==='Poseidon Plaza','Atlantis keeps its names');
 // New Orca has its own traffic, mostly yellow cabs, and its own ward and jail
 still();const ny=()=>{still();P.pos.set(NYC.x,NYC.base+14,NYC.z+42);P.vel.set(0,0,0)};ny();let m=0,lo=99,hi=-99;go(500,()=>{ny();for(const v of cars)if(v.ai==='traffic'&&near(v.pos,P.pos,250)){const h=v.pos.y-groundAt(v.pos.x,v.pos.z);lo=Math.min(lo,h);hi=Math.max(hi,h);m++}});check(m>2000&&lo>.3&&hi<20,'New Orca traffic '+[m,lo,hi]);check(nearest(POI.jails).x>NYC.x&&nearest(POI.hospitals).name==='Mount Siren Hospital','New Orca wards');
 still();P.pos.set(SFC.x,60,SFC.z);
 // losing out here wakes you in the nearest ward, and a respray puts you back on the street
 check(nearest(POI.hospitals).name==='San Fransquidsco General'&&nearest(POI.jails).x<-900,'nearest ward');
 // the edge of the world pushes back, and the old west edge no longer does
 still();P.pos.set(WORLD.x0+30,165,300);P.vel.set(0,0,0);go(60,()=>{still();P.pos.y=165});check(P.pos.x>WORLD.x0+34,'edge current '+P.pos.x);still();P.pos.set(-870,80,75);P.vel.set(0,0,0);go(20,still);check(Math.abs(P.pos.x+870)<3,'free in the pass');
 // the map opens on both scales and the base map is restored after drawing
 setMode('map');check(MV===BASE,'map view');zoomMap(9);check(view.whole&&MV===BASE,'whole ocean');
 // a pin can be dropped with a click, taken up with a second one, and clears itself when you arrive
 {const cv=$('fullmap'),r=()=>cv.getBoundingClientRect(),send=(t,x,y)=>cv.dispatchEvent(new PointerEvent(t,{clientX:x,clientY:y,pointerId:1,bubbles:true}));cv.setPointerCapture=()=>{};
  const spot=(x,z)=>{const b=r(),k=cv.clientHeight/2/view.half;return[b.left+b.width/2+(x-view.x)*k,b.top+b.height/2+(z-view.z)*k]},click=(a,b,c=a,d=b)=>{send('pointerdown',a,b);send('pointermove',c,d);send('pointerup',c,d)};
  P.pos.set(-700,60,60);click(...spot(HARBOR.x,HARBOR.z));check(save.pin&&Math.hypot(save.pin[0]-HARBOR.x,save.pin[1]-HARBOR.z)<12,'pin '+save.pin);check(/Lady Libertide/.test($('pininfo').textContent)&&/Atlantis West to New Orca/.test($('pininfo').textContent),$('pininfo').textContent);
  click(...spot(...save.pin));check(!save.pin,'pin taken up');zoomMap(1/3);const[a,b]=spot(0,0);click(a,b,a+60,b);check(!save.pin,'a drag drops no pin');Pin.set(200,-400);setMode('play');still();go(3);check(Pin.el.style.display===''&&/\d m/.test(Pin.el.textContent)&&Pin.beam.visible,'marker');
  P.pos.set(210,60,-400);P.vel.set(0,0,0);go(2,still);check(!save.pin&&Pin.el.style.display==='none','arrived')}
 setMode('play');
 P.pos.set(0,12,42);go(3);check(here()==='Downtown Atlantis','home');
 return out.join(', ');
}
