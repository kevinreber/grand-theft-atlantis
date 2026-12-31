// Playwright evaluates this in a fresh test-mode game.
()=>{
 const check=(ok,label)=>{if(!ok)throw Error(label)},A=ABYSS,_=(Squid.update=()=>{}),still=()=>{phoneQ.length=0;P.hp=100;clearWanted();for(const k in keys)keys[k]=false};
 const go=(n,f)=>{for(let i=0;i<n;i++){f&&f(i);step(.04)}};
 // the lowest point is about 600 m down, and the floor is wide open
 check(SURF-Math.min(...HM)>=580,'depth'); check(groundAt(A.x,A.z)<-395,'floor');
 // swim from the trench rim to the bottom with real input
 still(); P.pos.set(480,-60,665); P.vel.set(0,0,0); G.cam.yaw=Math.atan2(A.x-480,A.z-665); G.cam.pitch=-1; let secs=0;
 go(900,()=>{const d=Math.hypot(P.pos.x-A.x,P.pos.z-A.z);G.cam.idle=0;keys.KeyW=d>25;keys.KeyC=true;keys.ShiftLeft=true;P.hp=100;if(P.pos.y>-390)secs+=.04;});
 check(P.pos.y<-390,'reach the bottom '+P.pos.y); check(districtAt(P.pos.x,P.pos.z)===A.name,'district'); check(OC.oT.value.y<.05,'dark at noon');
 // boosting into the cliff must not lift the shark up it, or put the camera above it
 let up=0,cam=0; for(let a=0;a<8;a++){still();P.pos.set(A.x,-380,A.z);P.vel.set(0,0,0);G.cam.yaw=P.yaw=a*TAU/8;G.cam.pitch=0;go(120,i=>{G.cam.pitch=0;G.cam.idle=0;P.st=1;P.hp=100;keys.KeyW=keys.ShiftLeft=true;up=Math.max(up,P.pos.y+380);if(i)cam=Math.max(cam,G.cam.pos.y-P.pos.y)});check(Deep.inside(P.pos.x,P.pos.z),'left the shaft '+a)}
 check(up<25,'climbed '+up); check(cam<16,'camera '+cam);
 // an anglerfish lunges, bites, and can be bitten back
 still(); const a=Deep.anglers[0]; for(const b of Deep.anglers)if(b!==a)b.pos.set(A.x,-250,A.z); P.pos.set(A.x,-370,A.z);P.vel.set(0,0,0);a.pos.set(A.x+9,-370,A.z);a.cd=0;P.hp=100; let low=100; go(60,()=>{P.vel.set(0,0,0);low=Math.min(low,P.hp)}); check(low<100,'angler bite');
 const cash=P.cash; for(let i=0;i<5&&a.hp>0;i++){a.pos.copy(P.pos).addScaledVector(P.fwd,5);P.biteCd=0;doBite();go(8)} check(a.hp<=0,'bite back'); go(20); check([...Arms.targets()].filter(t=>t[2]==='deep').length===6+Squid.targets().length,'gun targets');
 // the dark hides a shark from the cops
 still(); P.pos.set(A.x,-380,A.z);P.vel.set(0,0,0);go(2);check(W.cover==='dark'&&W.sight<=16,'hidden');
 // The Sailback keeps swimming above the southern shelf during a dive.
 const sail=amb.sailback, previous=sail.position.clone();
 go(8);
 check(sail.parent===G.scene && sail.position.distanceTo(previous)>1,'Sailback cruise');
 check(sail.position.z>CITY && sail.position.y<SURF-8 && sail.material.clock.value===G.t,'Sailback route and stroke');
 // back up top nothing changed
 P.pos.set(0,12,42);go(3);check(!Deep.root.visible&&Deep.k===0,'city');
 return `deep checks passed, ${secs.toFixed(1)} s down, wall ${up.toFixed(1)}, camera ${cam.toFixed(1)}`;
}
