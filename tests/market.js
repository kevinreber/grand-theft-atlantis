// Playwright evaluates this in a fresh test-mode game.
()=>{
 const check=(ok,label)=>{if(!ok)throw Error(label)},M=Market;save.voices='off';G.clock=12;
 const still=()=>{phoneQ.length=0;P.hp=100;P.vel.set(0,0,0);for(const k in keys)keys[k]=false},at=(p,n=1)=>{for(let i=0;i<n;i++){still();P.pos.copy(p);step(.04)}};
 // the lamps are small: from 300 m up the market throws no light, and daylight still does not reach it
 check(DIM_STALLS.every(s=>Math.abs(groundAt(s.p.x,s.p.z)-DIM.y)<2.5),'level ground');check(!M.boss,'built too early');
 at(dimPt(-135,0,300),2);check(copL.every(l=>!l.intensity),'light from far above');
 at(dimPt(-76,0,7),4);check(M.boss&&Wreck.done&&Wreck.parts.every(o=>o.visible)&&Gangs.mem.filter(m=>m.role==='stall').length===6,'nobody home');check(save.dimMet===1&&Rift.k>.95&&copL[0].intensity>20,'stall lamps');
 check(Gangs.mem.filter(m=>m.role==='stall').every(m=>m.hp>0&&!Gangs.hostile(m)),'hostile traders');
 // you can swim down the aisle to the Lamplighter
 still();P.pos.copy(dimPt(-60,0,7));for(let i=0;i<260&&!M.offer();i++){P.hp=100;P.yaw=G.cam.yaw=Math.atan2(M.home.x-P.pos.x,M.home.z-P.pos.z);G.cam.pitch=0;G.cam.idle=0;keys.KeyW=true;step(.04)}check(M.offer(),'could not reach him');still();
 // he wants a shark with a name
 useKey();check(!Talk.on&&!M.on,'worked with a stranger');check(!M.dealing(),'sold to a stranger');save.war=1;
 Gangs.grudge.lanterns=9;useKey();check(!Talk.on,'worked with an enemy');Gangs.grudge={};
 useKey();check(Talk.on&&!M.on,'no briefing');const L=Talk.on.lines;check(L.length>5&&L.every(l=>typeof l[1]==="string")&&L.at(-1)[0]===LAMPLIGHTER,'briefing');Talk.skip();check(M.on&&!M.offer()&&!SideJobs.offer(),'not started');
 // three drums, in the open and well apart
 M.drums.forEach((d,i)=>{const p=d.home.clone();collide(p.setY(p.y+3),1.5);check(near(p,d.home,5),'drum '+i+' is buried');check(d.home.y<-450,'drum '+i+' is not in the dark');still();P.pos.copy(p);M.update(.01);check(M.got===i+1,'drum '+i)});
 const G3=Gangs.mem.filter(m=>m.dim);check(G3.length===3&&G3.every(m=>Gangs.hostile(m)),'ambush');at(P.pos.clone(),5);
 const cash=P.cash;still();P.pos.copy(M.home).add(V(0,0,8));M.update(.01);check(!M.on&&save.dim===1&&P.cash===cash+1500,'payment');check(Gangs.mem.every(m=>!m.dim||m.role==='leave'),'ambush over');
 // friends can shop, even when wanted
 const st=DIM_STALLS[1];still();P.pos.copy(dimPt(st[0],st[1]*6,4));check(M.dealing()&&Arms.atShop(),'stall');W.stars=2;Arms.openShop();check(G.mode==='shop'&&document.querySelector('#shop h2').textContent===DIM.name,'shop');setMode('play');clearWanted();
 // dropping out and going down both end the job; biting a trader starts a grudge
 P.pos.copy(M.home).add(V(0,0,8));useKey();Talk.skip();check(M.on,'repeat job');drawFull();$('dropjob').onclick();check(!M.on,'drop');useKey();Talk.skip();G.mode='down';M.update(.01);G.mode='play';check(!M.on,'down');
 const t=Gangs.mem.find(m=>m.role==='stall');Gangs.hurt(t,5,t.pos);check(M.cross()&&!M.dealing(),'grudge');Gangs.grudge={};
 $('reset').onclick();check(!save.dim&&!save.dimMet,'reset');return 'market checks passed';
}
