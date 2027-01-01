// Playwright evaluates this in a fresh test-mode game.
()=>{
 const check=(ok,label)=>{if(!ok)throw Error(label)};
 for(let i=0;i<40&&!Rooms.ready;i++)Rooms.tick(renderer); // a piece a frame, as on the title screen
 check(Rooms.ready&&Rooms.u.value===Rooms.out.texture,'the picture is finished');
 // every resident, back wall and piece of furniture has been drawn in its own place, and no resident is cut off at the sides
 const o=Rooms.out,cell=(x,y,w,h)=>{const b=new Uint8Array(w*h*4);renderer.readRenderTargetPixels(o,x,y,w,h,b);let n=0;for(let i=3;i<b.length;i+=4)n+=b[i]>128;return n/(w*h)};
 for(let i=0;i<16;i++){const x=i%8*256,y=(i>>3)*512;check(cell(x,y,256,512)>.03,'resident '+i);check(cell(x,y,2,512)+cell(x+254,y,2,512)<.01,'resident cut off '+i)}
 for(let i=0;i<8;i++){const x=i%4*512,k=i>>2;check(cell(x,1024+k*384,512,384)>.99,'wall '+i);const f=cell(x,1792+k*256,512,256);check(f>.08&&f<.8,'furniture '+i+' '+f)}
 check(MASON===0,'masonry is switched off after the city');
 const e=renderer.getContext().getError();check(!e,'graphics error '+e);return 'room checks passed';
}
