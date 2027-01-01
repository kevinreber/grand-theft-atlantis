// Playwright evaluates this in a fresh test-mode game.
()=>{
 const check=(ok,label)=>{if(!ok)throw Error(label)};Squid.update=()=>{};
 const still=()=>{phoneQ.length=0;P.hp=100;clearWanted();for(const k in keys)keys[k]=false};
 const kSW_=()=>kSW(P.pos.x,P.pos.z).map(Math.round)+' y '+Math.round(P.pos.y);
 check(SURF-Math.min(...HM)>980,'a kilometre deep');
 for(let s=-215;s<=-15;s+=40)for(const w of [-45,0,45]){const [x,z]=riftPt(s,w);check(groundAt(x,z)<-740,'floor at '+[s,w,Math.round(groundAt(x,z))])}
 // the sea bed under the arms is unchanged, and Rock Bottom keeps its own shaft
 check(bedAt(595,580)===KRAKEN.y&&groundAt(-300,0)===bedAt(-300,0),'old sea bed');check(groundAt(ABYSS.x,ABYSS.z)>-450,'Rock Bottom');
 // swim down from open water with the keys
 still();P.pos.copy(kPt(-325,-60,30));P.vel.set(0,0,0);G.clock=12;let secs=0;
 for(let i=0;i<2200&&!save.rift;i++){const [s,w]=kSW(P.pos.x,P.pos.z),to=kPt(-150,0,0);P.yaw=G.cam.yaw=Math.atan2(to.x-P.pos.x,to.z-P.pos.z);G.cam.pitch=-1.2;G.cam.idle=0;keys.KeyC=keys.ShiftLeft=true;keys.KeyW=P.pos.y<-250&&s<-170;P.hp=100;step(.04);secs+=.04}
 check(save.rift===1,'reached the floor: '+kSW_());check(districtAt(P.pos.x,P.pos.z)==='Midnight Trench','district');
 // it is dark at noon, apart from the light overhead, and cops can barely see you
 step(.04);check(OC.oT.value.y<.01&&sunL.intensity<.05&&Rift.light.visible,'dark');check(W.cover==='dark','cover');
 // way out: from all over the floor, steering at the nearest light gets you back to open water
 const slow=[];for(const s of [-210,-120,-30])for(const w of [-40,40]){
  still();const [x,z]=riftPt(s,w);P.pos.set(x,groundAt(x,z)+6,z);P.vel.set(0,0,0);let t=0;
  for(let i=0;i<2600&&P.pos.y<20;i++){const [,wn]=kSW(P.pos.x,P.pos.z),side=Math.sign(w),to=kPt(kSW(P.pos.x,P.pos.z)[0],side*116,0);P.yaw=G.cam.yaw=Math.atan2(to.x-P.pos.x,to.z-P.pos.z);G.cam.pitch=0;G.cam.idle=0;keys.Space=keys.ShiftLeft=true;keys.KeyW=P.pos.y>-420&&Math.abs(wn)<112;P.hp=100;step(.04);t+=.04}
  check(P.pos.y>=20,'stuck on the way up from '+[s,w]+': '+kSW_());slow.push(t)}
 // and holding "up" alone never traps you under the Kraken for good: nudging towards the light frees you
 still();P.pos.copy(kPt(-130,0,-250));P.vel.set(0,0,0);for(let i=0;i<300;i++){keys.Space=true;P.hp=100;step(.04)}check(P.pos.y<-60,'the Kraken is solid from below '+kSW_());
 for(let i=0;i<700&&P.pos.y<20;i++){const to=kPt(-130,-116,0);P.yaw=G.cam.yaw=Math.atan2(to.x-P.pos.x,to.z-P.pos.z);G.cam.pitch=0;G.cam.idle=0;keys.KeyW=Math.abs(kSW(P.pos.x,P.pos.z)[1])<112;P.hp=100;step(.04)}check(P.pos.y>=20,'slid out from under it '+kSW_());
 // boosting into the cliff must not lift the shark or push the camera through the rock
 let up=0;for(let a=0;a<4;a++){still();P.pos.copy(kPt(-120,0,-640));P.vel.set(0,0,0);for(let i=0;i<110;i++){G.cam.yaw=a*TAU/4+.4;G.cam.pitch=0;G.cam.idle=0;P.st=1;P.hp=100;keys.KeyW=keys.ShiftLeft=true;step(.04);up=Math.max(up,P.pos.y+640);check(G.cam.pos.y>groundAt(G.cam.pos.x,G.cam.pos.z)-.5,'camera in the rock')}}check(up<25,'climbed '+up);
 // nothing spawns in the hole, and the city is as bright as before
 for(const t of TURF)for(const p of t.spots)check(riftAt(p.x,p.z)>1,'turf post in the hole');
 still();G.clock=12;P.pos.set(0,12,42);P.vel.set(0,0,0);for(let i=0;i<3;i++)step(.04);check(Rift.k===0&&!Rift.light.visible&&sunL.intensity>3,'city light');
 return `rift checks passed, ${secs.toFixed(0)} s down, ${Math.min(...slow).toFixed(0)} to ${Math.max(...slow).toFixed(0)} s up, wall ${up.toFixed(1)}`;
}
