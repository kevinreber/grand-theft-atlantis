// Playwright evaluates this in a fresh test-mode game.
()=>{
 step(.03);
 const j=SideJobs,l=Locker,check=(ok,label)=>{if(!ok)throw Error(label)};
 const visit=p=>{P.pos.copy(p);P.veh=null;useKey();Talk.skip();j.update(.01);l.update(.01);updateHud(.01,camera);drawFull()};
 visit(j.club);check(save.side==='club','start F');War.begin();check(!War.on,'conflict');
 for(let i=0;i<250;i++)j.update(.05);
 check(!save.side,'lost wagon');
 visit(j.club);
 for(let i=0;i<1000&&!save.tape;i++){P.pos.copy(j.courier.position);P.pos.y+=25;j.update(.05)}
 check(save.tape===1,'tape');j.drop();visit(j.club);check(save.tape===1,'resume');
 P.pos.copy(j.route[4]);j.update(.02);check(W.stars&&save.tape===2,'cops');
 P.pos.copy(j.club);j.update(.02);check(!save.mix,'wanted');
 clearWanted();j.update(.02);P.ink=0;j.update(.02);check(save.mix==='aired'&&P.ink===5,'air');
 j.reset();save.tape=1;visit(j.club);P.pos.copy(j.route[4]);j.update(.02);j.drop();check(save.tape===1,'drop chase');clearWanted();visit(j.club);P.pos.copy(j.route[4]);j.update(.02);clearWanted();P.pos.copy(j.buyer);j.update(.01);check(save.mix==='sold','sell');
 visit(l.jones.position);check(save.locker===1,'start J');P.pos.copy(l.target);l.update(.1);check(save.locker===2,'whale');
 const hp=P.hp;P.pos.copy(l.target);G.t=50-2*1.7+.2;l.update(.05);check(P.hp<hp&&save.locker===2,'surge');
 j.drop();visit(l.jones.position);check(save.locker===2,'resume J');
 for(let i=2;i<=5;i++){P.pos.copy(l.target);G.t=65+i*5-i*1.7+3;l.update(.05)}
 check(save.locker===6&&!save.side,'finish');j.reset();check(!save.locker&&!save.mix,'reset');
 return 'side job checks passed';
 }
