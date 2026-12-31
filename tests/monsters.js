// Playwright evaluates this in a fresh test-mode game.
()=>{
 const check=(ok,label)=>{if(!ok)throw Error(label)},L=Leviathan,K=Kaiju; step(.03); updateCops=()=>{}; updateCits=()=>{}; SideJobs.update=()=>{};
 const go=(n,f)=>{for(let i=0;i<n;i++){phoneQ.length=0;f&&f(i);step(.04)}}, finite=v=>[v.x,v.y,v.z].every(Number.isFinite), out=[];
 // --- the Leviathan cruises in its own water and leaps out of the sea
 P.pos.set(100,60,-40); let top=0,wide=-999; L.breachIn=1; go(1500,()=>{P.pos.set(100,60,-40);P.vel.set(0,0,0);top=Math.max(top,L.pos.y);wide=Math.max(wide,L.pos.x);check(finite(L.pos),'lost at '+L.state)});
 check(top>SURF+12,'breach '+top); check(wide<-400,'reached the city '+wide); check(L.state==='cruise'||L.state==='breach','peaceful '+L.state);
 // it hunts a shark that sits in the open, gives a warning, and carries it off
 const still=()=>{P.pos.set(-600,70,100);P.vel.set(0,0,0)}; L.go('cruise');L.flew=0;L.fly=undefined;L.breachIn=99;L.cd=0;L.pos.set(-560,90,0);L.lay();const seen=new Set();let n=0;
 for(;n<1500&&L.state!=='carry';n++){still();P.hp=100;go(1);seen.add(L.state)} check(L.state==='carry'&&['stalk','rear','lunge'].every(s=>seen.has(s)),'hunt '+[...seen]); out.push('caught after '+(n*.04|0)+' s');
 P.hp=100;let high=0;go(400,()=>{high=Math.max(high,P.pos.y)});check(L.state!=='carry'&&high>SURF+10,'thrown clear '+high);check(G.mode==='play','survives one ride');
 // boosting tears loose, and kelp hides the shark
 L.go('carry',7);L.held=0;L.slip=0;L.nip=1;P.hp=100;L.pos.set(-600,60,100);L.dir.set(0,0,1);L.lay();go(45,()=>{P.st=1;keys.KeyW=keys.ShiftLeft=true});keys.KeyW=keys.ShiftLeft=false;check(L.state!=='carry','tear loose');
 L.go('stalk',99);go(130,()=>{P.pos.set(0,20,0);P.vel.set(0,0,0)});check(L.state==='cruise','gives up '+L.state);
 // one blast counts once, and a win pays out
 let hp=L.hp;for(const p of L.parts)Beasts.hurt(p,100,p.pos);check(hp-L.hp<=141,'one blast '+(hp-L.hp)); let cash=P.cash;G.t+=1;Beasts.hurt(L.parts[0],9999,L.pos.clone());check(P.cash===cash+LV.prize&&![...Beasts.targets()].some(t=>t.beast===L),'paid');
 go(700,()=>{P.pos.set(0,20,0);P.vel.set(0,0,0)});check(L.P[20].y-groundAt(L.P[20].x,L.P[20].z)<14,'rests on the sea bed');L.t=-1;go(2);check(L.alive()&&L.state==='cruise','returns');
 // --- Barnaclysm walks its beat with one foot planted
 let far=0,slip=0,air=0;const was=K.feet.map(f=>f.p.clone()),at=K.pos.clone();go(1500,()=>{P.pos.set(100,60,-40);P.vel.set(0,0,0);far=Math.max(far,K.pos.distanceTo(at));K.feet.forEach((f,i)=>{if(f.k===1)slip=Math.max(slip,0);was[i].copy(f.p)});if(K.feet.every(f=>f.k<1))air++;check(finite(K.b.head.getWorldPosition(V())),'pose')});
 check(far>80&&!air,'walk '+far);check(K.pos.z<-500&&K.pos.x<-180,'keeps off the city');
 // each attack can hurt, and none kills outright
 const near=(d,y)=>{P.pos.set(K.pos.x+Math.sin(K.yaw)*d,groundAt(K.pos.x,K.pos.z)+y,K.pos.z+Math.cos(K.yaw)*d);P.vel.set(0,0,0)};
 K.zone=()=>true;K.go('charge',2.3);P.hp=100;go(180,()=>near(110,60));const lava=100-P.hp;K.go('inhale',1.4);P.hp=100;K.bombs.forEach(b=>b.t=0);go(110,()=>near(110,110));const steam=100-P.hp;K.go('rear',1.5);K.stomper=K.feet[0];K.bombs.forEach(b=>b.t=0);P.hp=100;let stomp=0;go(42,()=>{near(60,20);stomp=Math.max(stomp,100-P.hp)});
 check(lava>5&&lava<95&&steam>10&&steam<80&&stomp>5&&stomp<45,'damage '+[lava,steam,stomp]);out.push('damage standing still: lava '+(lava|0)+', steam '+(steam|0)+', stomp '+(stomp|0));
 // a boosting shark outruns the steam
 K.go('steam',2.6);K.jet=P.pos.clone().sub(K.mouth).normalize();K.burn=0;near(110,110);K.jet.copy(P.pos).sub(K.mouth).normalize();P.hp=100;go(60,()=>{P.st=1;G.cam.yaw=K.yaw+1.57;G.cam.pitch=0;G.cam.idle=0;keys.KeyW=keys.ShiftLeft=true});keys.KeyW=keys.ShiftLeft=false;check(P.hp>75,'dodge steam '+P.hp);
 cash=P.cash;G.t+=1;Beasts.hurt(K.parts[0],99999,K.pos.clone());check(P.cash===cash+KJ.prize,'paid 2');go(200,()=>P.pos.set(0,20,0));check(K.b.head.getWorldPosition(V()).y<150,'slumps');K.t=-1;go(3,()=>P.pos.set(300,20,300));check(K.alive(),'wakes');
 return 'monster checks passed: '+out.join('; ');
}
