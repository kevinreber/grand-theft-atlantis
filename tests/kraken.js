// Playwright evaluates this in a fresh test-mode game.
()=>{
 step(.03);
 const check=(ok,label)=>{if(!ok)throw Error(label)}, blobs=ALLCOL.filter(c=>c.blob);
 // how deep a point is inside the Kraken, with r metres to spare
 const inside=(p,r)=>blobs.some(c=>{const x=p.x-c.cx,y=p.y-c.cy,z=p.z-c.cz,[a,b,e]=c.blob;return Math.hypot((x*KU[0]+z*KU[1])/(a+r),y/(b+r),(x*KN[0]+z*KN[1])/(e+r))<1});
 let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9,y1=-1e9,span=0;const ends=[kPt(-298,0,0),...Kraken.lines.map(A=>A.P[A.n])];
 for(const a of ends)for(const b of ends)span=Math.max(span,a.distanceTo(b));for(const A of Kraken.lines)for(const p of A.P)y1=Math.max(y1,p.y);
 check(span>900,'about a kilometre across: '+span);check(y1>SURF+10,'arms break the surface');
 // everything you can collect or visit is still in open water
 const buried=[];const spot=(n,p,r)=>{if(inside(p,r))buried.push(n+' '+[p.x,p.y,p.z].map(Math.round))};
 for(const t of items)spot(t.kind,t.p,2.5);for(const p of Arms.pick)spot('weapon '+p.id,p.p,2.5);
 Locker.nodes.forEach((p,i)=>spot('bell '+i,p,8));
 for(const m of MISSIONS)for(const s of m.steps||m.stages||[])for(const q of s.route||[])spot('mission',V(...q),6);
 for(const t of TURF){check(t.spots.length>3,'turf '+t.id);t.spots.forEach(p=>spot('turf '+t.id,p,4))}
 STREAM_PTS.forEach(p=>spot('stream',p,8));for(const p of POI.sprays)spot('spray',p,6);
 check(!buried.length,'buried: '+buried.join('; '));
 // arms stay clear of buildings and the pier; lying over rocks is fine
 const hits=new Set();for(const A of Kraken.lines)A.P.forEach((p,k)=>{for(const c of ALLCOL){if(c.blob||c.reef||(c.k&&Math.min(c.hx,c.hz)<1)||c.y1-c.y0<6||(c.r&&ROCK.some(q=>q[0]===c.cx&&q[1]===c.cz)))continue;const r=A.R[k]+1;if(p.x>c.x0-r&&p.x<c.x1+r&&p.z>c.z0-r&&p.z<c.z1+r&&p.y-r<c.y1&&p.y+r>c.y0&&(!c.k||Solids.hit(c,p,r,null)))hits.add([c.x0,c.z0,c.x1,c.z1].map(Math.round).join())}});
 check(!hits.size,'arm through '+[...hits].join(' | '));
 // solid: swimming at it from outside never gets you in, and harpoons stop at the skin
 for(const [s,w,y] of [[-150,-190,60],[-150,0,165],[24,-120,60],[60,150,40]]){const p=kPt(s,w,y),to=kPt(s,0,-10),d=to.clone().sub(p).normalize();
  check(segHit(p,to,false)<1,'shot passes through '+[s,w,y]);for(let i=0;i<400;i++){p.addScaledVector(d,.8);collide(p,1.4)}check(!inside(p,.3),'swam inside from '+[s,w,y]);}
 // a real swim into the eye side with the keys held down
 P.pos.copy(kPt(-150,-170,70));P.vel.set(0,0,0);G.mode='play';const aim=kPt(-150,0,0).sub(P.pos);P.yaw=G.cam.yaw=Math.atan2(aim.x,aim.z);keys.KeyW=true;for(let i=0;i<160;i++){G.cam.yaw=Math.atan2(aim.x,aim.z);step(.05)}keys.KeyW=false;
 check(!inside(P.pos,.3)&&isFinite(P.pos.x),'player went in');check(P.pos.distanceTo(kPt(-150,-170,70))>40,'player got there');
 // it gets angry during a surge and calms down after
 save.side='bell';save.locker=3;P.hp=100;P.pos.copy(Locker.nodes[3]).add(V(0,25,0));let top=0;for(let i=0;i<100;i++){Locker.update(.05);G.t+=.05;top=Math.max(top,Kraken.alarm)}check(top>.8,'alarm '+top);
 delete save.side;save.locker=0;for(let i=0;i<100;i++){Locker.update(.05);G.t+=.05}check(Kraken.alarm<.1,'calm again');
 return 'kraken checks passed: '+Math.round(span)+' m across';
}
