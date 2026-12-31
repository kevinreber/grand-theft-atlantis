// Playwright evaluates this in a fresh test-mode game.
()=>{
 const check=(ok,label)=>{if(!ok)throw Error(label)},A=ABYSS,Q=Squid; step(.03); updateCops=()=>{}; Deep.hunt=()=>{};
 const go=(n,f)=>{for(let i=0;i<n;i++){phoneQ.length=0;f&&f(i);step(.04)}};
 const stay=()=>{P.pos.set(A.x,-330,A.z);P.vel.set(0,0,0);P.hp=100};
 // it finds a shark that sits still, warns, and grabs it
 stay();Q.pos.set(A.x+30,-320,A.z);Q.cd=0;const seen=new Set();let n=0;for(;n<900&&!Q.hold;n++){stay();go(1);seen.add(Q.state)}
 check(Q.hold&&seen.has('stalk')&&seen.has('warn')&&seen.has('strike'),'grab '+[...seen]);
 // hanging there hurts, boosting tears loose
 P.hp=100;go(50);check(Q.hold&&P.hp<95&&P.hp>40,'beak '+P.hp);const left=P.hp;P.st=1;go(40,()=>{keys.KeyW=keys.ShiftLeft=true});keys.KeyW=keys.ShiftLeft=false;check(!Q.hold&&G.mode==='play','tear loose');
 // a shark that keeps swimming across it can dodge
 Q.go('warn',.85);Q.cd=0;P.st=1;P.pos.copy(Q.pos).add(V(0,6,24));P.vel.set(0,0,0);G.cam.pitch=0;let caught=0;go(40,()=>{G.cam.yaw=Math.atan2(Q.pos.x-P.pos.x,Q.pos.z-P.pos.z)+1.57;G.cam.idle=0;keys.KeyW=keys.ShiftLeft=true;P.st=1;caught=caught||Q.hold});keys.KeyW=keys.ShiftLeft=false;check(!caught,'dodge');
 // it flees when hurt, stays in the shaft, and can be beaten
 Q.go('roam');Q.wound=0;Q.hurt(Q.parts[0],215,Q.pos.clone());check(Q.state==='flee','flee');let out=0;P.pos.set(0,12,42);P.pos.set(A.x,-150,A.z);go(500,()=>{P.pos.set(A.x,-150,A.z);P.vel.set(0,0,0);out=Math.max(out,abyssAt(Q.pos.x,Q.pos.z))});check(out<.75,'left the shaft '+out);
 const cash=P.cash;Q.hurt(Q.parts[1],999,Q.pos.clone());check(P.cash===cash+SQ.prize&&!Q.targets().length,'beaten');Q.off=0;P.pos.set(A.x,-50,A.z);go(3);check(Q.hp===SQ.hp,'returns');
 return 'squid checks passed, grab after '+(n*.04).toFixed(1)+' s, health after 2 s held '+left;
}
