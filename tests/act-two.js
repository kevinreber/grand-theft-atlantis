// Playwright evaluates this in a fresh test-mode game.
()=>{
 const assert=(ok,x)=>{if(!ok)throw Error(x)};
 const w=War,start=(i)=>{save.war=i;w.place(); P.pos.copy(w.spot);w.update(.03);assert(Talk.on&&!w.on,'briefing '+i);Talk.skip();assert(w.on===MISSIONS[i],'start '+i)};
 const tick=(n)=>{for(let i=0;i<n;i++){G.t+=.05;w.update(.05);w.hud(camera);}};
 const money0=P.cash;
 start(4);tick(5);assert(!w.job.running,'on foot');
 const drive=cars[0]; P.veh=drive; P.pos.copy(w.gates[0].position);tick(1);
 w.job.elapsed=41.99;tick(1);assert(!w.on&&!w.gates[0].visible&&save.war===4,'timeout');
 start(4); const route=w.job.route.map(p=>p.toArray());
 for(let i=0;i<6;i++){P.pos.copy(w.gates[0].position);tick(1)}
 P.veh=null;assert(save.war===5&&!w.on,'finish M5');
 start(5);P.pos.copy(w.gates[0].position);tick(30);const t=w.job.elapsed;P.pos.x+=25;tick(5);assert(w.job.elapsed===t,'hold pause');
 for(const f of w.foes)w.kill(f);tick(34);assert(w.stage===0,'no early finish');
 P.pos.copy(w.gates[0].position);tick(300);assert(w.stage===1&&w.foes.some(f=>!f.dead),'backup');
 for(const f of w.foes)if(!f.dead)w.kill(f);tick(34);assert(save.war===6,'finish M6');
 for(const deal of ['family','city']){
 start(6);for(const f of w.foes)w.kill(f);tick(35);
 assert(w.anchor.visible&&w.job.kind==='salvage','salvage');P.pos.copy(w.gates[0].position);tick(1);
 assert(w.job.kind==='deal','choice');P.pos.copy(w.gates[deal==='city'?0:1].position);tick(1);
 assert(!w.on&&!w.gates[1].visible&&!w.anchor.visible&&save.anchorDeal===deal&&save.war===7,'finish M7');
 assert(JSON.parse(localStorage.getItem(SAVE_KEY)).anchorDeal===deal,'store choice');
 const f=w.sub(550,55,330),prev=P.cash;w.kill(f);assert(P.cash-prev===(deal==='family'?600:300),'bounty');
 w.patrolT=0;w.patrols(.05);assert(w.patrolT===(deal==='city'?60:25),'patrol');
 }
 const money1=P.cash;w.reset();assert(!save.anchorDeal&&save.war===0,'reset');start(0);w.hit(w.foes[0],2);tick(35);assert(w.foes.length===5,'Act 1 still works');
 return {route,delta:money1-money0};
 }
