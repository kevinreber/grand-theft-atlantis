// Playwright evaluates this in a fresh test-mode game.
()=>{
 const check=(ok,label)=>{if(!ok)throw Error(label)},L=Leviathan,K=Kaiju; step(.03); updateCops=()=>{}; updateCits=()=>{}; SideJobs.update=()=>{};
 const go=(n,f)=>{for(let i=0;i<n;i++){phoneQ.length=0;f&&f(i);step(.04)}}, finite=v=>[v.x,v.y,v.z].every(Number.isFinite), out=[];
 // --- they live well away from Atlantis
 for(const b of [L,K,Cthulhu,RedTide,...Crabs])check(Math.hypot(b.pos.x,b.pos.z)>1000,'too close to Atlantis: '+b.name+' '+[b.pos.x|0,b.pos.z|0]);
 // --- the Leviathan cruises in its own water and leaps out of the sea
 P.pos.set(100,60,-40); let top=0,wide=-9999; L.breachIn=1; go(1500,()=>{P.pos.set(100,60,-40);P.vel.set(0,0,0);top=Math.max(top,L.pos.y);wide=Math.max(wide,L.pos.x);check(finite(L.pos),'lost at '+L.state)});
 check(top>SURF+12,'breach '+top); check(wide<-1000,'reached the city '+wide); check(L.state==='cruise'||L.state==='breach','peaceful '+L.state);
 // it hunts a shark that sits in the open, gives a warning, and carries it off
 const still=()=>{P.pos.set(-600+LV.dx,70,100+LV.dz);P.vel.set(0,0,0)}; L.go('cruise');L.flew=0;L.fly=undefined;L.breachIn=99;L.cd=0;L.pos.set(-560+LV.dx,90,LV.dz);L.lay();const seen=new Set();let n=0;
 for(;n<1500&&L.state!=='carry';n++){still();P.hp=100;go(1);seen.add(L.state)} check(L.state==='carry'&&['stalk','rear','lunge'].every(s=>seen.has(s)),'hunt '+[...seen]); out.push('caught after '+(n*.04|0)+' s');
 P.hp=100;let high=0;go(400,()=>{high=Math.max(high,P.pos.y)});check(L.state!=='carry'&&high>SURF+10,'thrown clear '+high);check(G.mode==='play','survives one ride');
 // boosting tears loose, and kelp hides the shark
 L.go('carry',7);L.held=0;L.slip=0;L.nip=1;P.hp=100;L.pos.set(-600+LV.dx,60,100+LV.dz);L.dir.set(0,0,1);L.lay();go(45,()=>{P.st=1;keys.KeyW=keys.ShiftLeft=true});keys.KeyW=keys.ShiftLeft=false;check(L.state!=='carry','tear loose');
 L.go('stalk',99);go(130,()=>{P.pos.set(0,20,0);P.vel.set(0,0,0)});check(L.state==='cruise','gives up '+L.state);
 // one blast counts once, and a win pays out
 let hp=L.hp;for(const p of L.parts)Beasts.hurt(p,100,p.pos);check(hp-L.hp<=141,'one blast '+(hp-L.hp)); let cash=P.cash;G.t+=1;Beasts.hurt(L.parts[0],9999,L.pos.clone());check(P.cash===cash+LV.prize&&![...Beasts.targets()].some(t=>t.beast===L),'paid');
 go(700,()=>{P.pos.set(0,20,0);P.vel.set(0,0,0)});check(L.P[20].y-groundAt(L.P[20].x,L.P[20].z)<14,'rests on the sea bed');L.t=-1;go(2);check(L.alive()&&L.state==='cruise','returns');
 // --- Barnaclysm walks its beat with one foot planted
 Cinder.wake("tide");
 let armLow=0,armHigh=0,far=0,slip=0,air=0;const was=K.feet.map(f=>f.p.clone()),at=K.pos.clone();go(1500,()=>{P.pos.set(100,60,-40);P.vel.set(0,0,0);armLow=Math.min(armLow,K.swing||0);armHigh=Math.max(armHigh,K.swing||0);far=Math.max(far,K.pos.distanceTo(at));K.feet.forEach((f,i)=>{if(f.k===1)slip=Math.max(slip,0);was[i].copy(f.p)});if(K.feet.every(f=>f.k<1))air++;check(finite(K.b.head.getWorldPosition(V())),'pose')});
 check(armLow<-.05&&armHigh>.05,'arm alternation '+[armLow,armHigh]);check(far>80&&!air,'walk '+far);check(Math.abs(K.pos.x-CINDER.x)<230&&Math.abs(K.pos.z-CINDER.z)<230,'keeps to the Cinder Shelf '+[K.pos.x|0,K.pos.z|0]);
 // each attack can hurt, and none kills outright
 const near=(d,y)=>{P.pos.set(K.pos.x+Math.sin(K.yaw)*d,groundAt(K.pos.x,K.pos.z)+y,K.pos.z+Math.cos(K.yaw)*d);P.vel.set(0,0,0)};
 K.zone=()=>true;K.go('charge',2.3);P.hp=100;go(180,()=>near(110,60));const lava=100-P.hp;K.go('inhale',1.4);P.hp=100;K.bombs.forEach(b=>b.t=0);go(110,()=>near(110,110));const steam=100-P.hp;K.go('rear',1.5);K.stomper=K.feet[0];K.bombs.forEach(b=>b.t=0);P.hp=100;let stomp=0;go(42,()=>{near(60,20);stomp=Math.max(stomp,100-P.hp)});
 check(lava>5&&lava<95&&steam>10&&steam<80&&stomp>5&&stomp<45,'damage '+[lava,steam,stomp]);out.push('damage standing still: lava '+(lava|0)+', steam '+(steam|0)+', stomp '+(stomp|0));
 // a boosting shark outruns the steam
 K.go('steam',2.6);K.jet=P.pos.clone().sub(K.mouth).normalize();K.burn=0;near(110,110);K.jet.copy(P.pos).sub(K.mouth).normalize();P.hp=100;go(60,()=>{P.st=1;G.cam.yaw=K.yaw+1.57;G.cam.pitch=0;G.cam.idle=0;keys.KeyW=keys.ShiftLeft=true});keys.KeyW=keys.ShiftLeft=false;check(P.hp>75,'dodge steam '+P.hp);
 // The warning travels up the back, then the shot stays on the locked line.
 near(200,110);K.sp=0;K.beamCD=0;K.go('hunt',0);G.cam.pos.copy(P.pos);K.update(.04);
 check(K.state==='prime','select atomic breath');
 for(let i=0;i<30;i++)K.update(.04);
 check(!K.ray.visible&&K.u.w>.4&&K.u.w<.8,'charge before firing');
 for(let i=0;i<26;i++)K.update(.04);
 check(K.state==='beam'&&K.ray.visible&&K.u.w>=1&&K.ray.position.distanceTo(K.mouth)<.001,'lit spines and mouth beam');
 const oldHit=segHit,oldHurt=hurtRide;let damage=0;
 try{
   hurtRide=n=>damage+=n;K.scorch=0;segHit=()=>.1;K.rayUpdate(.04);
   check(!damage&&Math.abs(K.ray.scale.z-KJ.range*.1)<.01,'cover stops beam');
   segHit=()=>1;K.rayUpdate(.04);K.rayUpdate(.04);check(damage===8,'beam hit and damage interval');
   P.pos.x+=60*Math.cos(K.yaw);P.pos.z-=60*Math.sin(K.yaw);K.scorch=0;K.rayUpdate(.04);
   check(damage===8,'sidestep locked beam');
 }finally{segHit=oldHit;hurtRide=oldHurt}
 K.go('stagger',2);check(!K.ray.visible&&!K.u.w,'stagger cancels beam');
 cash=P.cash;G.t+=1;Beasts.hurt(K.parts[0],99999,K.pos.clone());check(P.cash===cash+KJ.prize,'paid 2');go(200,()=>P.pos.set(0,20,0));check(K.b.head.getWorldPosition(V()).y<150,'slumps');K.t=-1;go(3,()=>P.pos.set(300,20,300));check(K.alive(),'wakes');
 // --- Cthulhu sleeps until a shark comes close, and every attack hurts without killing outright
 const C=Cthulhu,front=(d,y)=>{const f=C.face(V());P.pos.set(C.pos.x+f.x*d,C.pos.y+y,C.pos.z+f.z*d);P.vel.set(0,0,0)};
 P.pos.set(C.pos.x,60,C.pos.z+260);go(50,()=>{P.pos.set(C.pos.x,60,C.pos.z+260);P.vel.set(0,0,0)});check(C.state==='sleep','sleeps '+C.state);
 P.hp=100;go(6,()=>front(70,100));check(C.state==='wake','wakes '+C.state);go(120,()=>{P.hp=100;C.t=1;front(110,100)});
 C.madness(0);C.go('focus',1.7);P.hp=100;let mad=0;go(100,()=>{front(110,100);mad=Math.max(mad,C.mad)});const gaze=100-P.hp;check(mad>0&&gaze>5&&gaze<80,'gaze '+gaze);const I={x:1,y:-1};C.madness(2);C.steer(I);check(I.x===-1&&I.y===1,'controls turn round');C.madness(0);check(!$('view').style.filter,'sight clears');
 C.go('rest',9);C.go('gaze',2.4);C.stare=0;P.hp=100;go(55,()=>{const f=C.face(V());P.pos.set(C.pos.x-f.x*110,C.pos.y+90,C.pos.z-f.z*110);P.vel.set(0,0,0)});check(P.hp===100&&!C.mad,'safe behind '+P.hp);
 C.go('inhale',3.4);C.nip=0;P.hp=100;const far0=P.pos.set(C.mouth.x,C.mouth.y,C.mouth.z+70).distanceTo(C.mouth);P.vel.set(0,0,0);go(25);check(P.pos.distanceTo(C.mouth)<far0-8,'pulled in');
 C.go('raise',1.05);C.side='L';C.struck=0;P.hp=100;C.madness(0);go(60,()=>{const h=C.parts.find(p=>p.n==='handL').pos;P.pos.copy(h).x+=14;P.vel.set(0,0,0)});const slam=100-P.hp;check(slam>5&&slam<50,'slam '+slam);out.push('Cthulhu: stare '+(gaze|0)+', slam '+(slam|0));
 P.hp=100;cash=P.cash;G.t+=1;Beasts.hurt(C.parts[0],99999,C.pos.clone());check(P.cash===cash+CT.prize,'paid 3');C.t=-1;go(3,()=>P.pos.set(0,20,0));check(C.alive()&&C.state==='sleep','sleeps again '+C.state);
 // --- crabs and lobsters lie buried, dig themselves out, snap, and go back to sleep
 for(const c of Crabs){const kd=c.K.name,by=(d,y)=>{const s=Math.sin(c.yaw),k=Math.cos(c.yaw);P.pos.set(c.pos.x+s*d,c.pos.y+y,c.pos.z+k*d);P.vel.set(0,0,0)};
  P.pos.set(c.pos.x,150,c.pos.z);go(5);check(c.state==='hide','buried '+kd+c.state);by(30,8);go(3);check(c.state==='rise',kd+' rises '+c.state);
  let snapped=0,most=0,m=0;for(;m<900&&!snapped;m++){P.hp=100;by(27,3);go(1);most=Math.max(most,100-P.hp);if(most>5)snapped=1;check(c.B.every(b=>finite(b.position)&&Number.isFinite(b.quaternion.x)),'crab pose')}check(snapped&&most<40,kd+' snap '+most);
  check(c.legs.every(l=>l.k<1||Math.abs(l.p.y-groundAt(l.p.x,l.p.z))<1.5),kd+' feet on the sea bed');
  const shell=c.hp;G.t+=1;Beasts.hurt(c.parts[0],40,c.pos);const a=shell-c.hp;G.t+=1;Beasts.hurt(c.parts[1],40,c.pos);check(shell-a-c.hp>a*3,kd+' soft face');
  go(260,()=>{P.pos.set(c.pos.x,150,c.pos.z);P.vel.set(0,0,0)});check(c.state==='hide',kd+' digs in '+c.state);cash=P.cash;G.t+=1;Beasts.hurt(c.parts[1],9999,c.pos);check(P.cash===cash+600,'paid '+kd);out.push(kd+' snap '+(most|0))}
 // --- the Red Tide leaves strangers alone, then circles and dives when crossed
 const R=RedTide;R.go('glide');R.pos.set(RT.x+RT.R,96,RT.z);P.pos.set(0,20,0);go(700,()=>{P.pos.set(0,20,0);P.vel.set(0,0,0);check(finite(R.pos),'red lost')});check(R.state==='glide'&&Math.hypot(R.pos.x-RT.x,R.pos.z-RT.z)<190,'red patrol');
 const st=()=>{P.pos.set(RT.x,95,RT.z);P.vel.set(0,0,0)},rs=new Set();R.anger();P.hp=100;let worst=0,sum=0;go(520,()=>{st();rs.add(R.state);sum+=100-P.hp;worst=Math.max(worst,100-P.hp);P.hp=100});check(['circle','aim','dive','tired'].every(s=>rs.has(s))&&sum>12&&worst<30,'red dives '+[...rs]+' '+sum+' '+worst);out.push('Red Tide, three dives standing still: '+(sum|0));
 cash=P.cash;G.t+=1;Beasts.hurt(R.parts[1],99999,R.pos);check(P.cash===cash+RT.prize,'paid red');go(10);R.t=-1;go(2);check(R.alive()&&R.state==='glide','red returns');
 // --- Gladys: a ride heals, hides, steers and lets go
 const g=Gladys;P.pos.copy(g.seat).y+=6;go(1);check(g.offer()==='Ride Gladys','offer');P.hp=40;P.vel.set(0,0,0);useKey();check(g.riding,'aboard');W.stars=2;const outward=Math.sign(angDiff(g.yaw,Math.atan2(g.pos.x,g.pos.z)))<0?'KeyD':'KeyA';keys[outward]=keys.KeyW=true;const y1=g.yaw;go(70);keys[outward]=keys.KeyW=false;
 check(P.hp>55,'heals '+P.hp);check(Math.abs(angDiff(y1,g.yaw))>.5&&P.pos.distanceTo(g.seat)<2,'steers '+angDiff(y1,g.yaw)+' '+P.pos.distanceTo(g.seat));W.stars=0;useKey();check(!g.riding,'hops off');go(700,()=>{P.pos.set(0,20,0);P.vel.set(0,0,0)});check(Math.hypot(g.pos.x,g.pos.z)>330&&Math.hypot(g.pos.x,g.pos.z)<470,'back on her round '+Math.hypot(g.pos.x,g.pos.z));
 return 'monster checks passed: '+out.join('; ');
}
