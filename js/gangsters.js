// ---------------------------------------------------------------------------
// gangsters.js: who the gangs of Atlantis are, where their turf is, and their models.
// How they behave is in gangs.js. To add a gang: one entry in GANGS, one in TURF.
// Everything faces +z.
// ---------------------------------------------------------------------------
const eyesOf = (x, y, z, r = .13) => [-1, 1].flatMap(s => [ball(r, WHITE, mat(s * x, y, z), 8), ball(r * .55, BLACK, mat(s * x * 1.12, y, z + r * .7), 6)]);
const hatGeo = (x, y, z, k, c, band, tilt = 0) => [cyl(.62 * k, .62 * k, .06 * k, 16, c, mat(x, y, z, tilt)), cyl(.32 * k, .38 * k, .36 * k, 14, c, mat(x, y + .19 * k, z, tilt)), cyl(.395 * k, .4 * k, .1 * k, 14, band, mat(x, y + .08 * k, z, tilt))];
const wrapGeo = (y, z, r, c, sy = 1) => [paint(new THREE.TorusGeometry(r, .1, 6, 22), c, mat(0, y, z, 0, 0, 0, 1, sy, 1.4)), fin([-.1, .1, -.8, .35, -.65, 0, -.8, -.3], .05, 'yz', c, mat(0, y + r * sy * .7, z - .1))]; // a bandana tied at the back
const clawGeo = (s, x, y, z, k, c, tip) => [cyl(.12 * k, .16 * k, 1.1 * k, 7, c, mat(s * x, y, z - .5 * k, Math.PI / 2, 0, s * .25)), ball(.42 * k, c, mat(s * (x + .12), y, z + .25 * k, 0, 0, 0, .75, .6, 1.2), 10), fin([s * .1, 0, s * .35, .2, s * .18, .85, 0, .75], .18 * k, 'xz', c, mat(s * (x + .1), y, z + .45 * k, 0, 0, 0, k)), fin([s * -.1, 0, s * -.3, .25, s * -.14, .7, 0, .6], .18 * k, 'xz', tip, mat(s * (x + .1), y, z + .45 * k, 0, 0, 0, k))];
const spikes = (n, r, len, c, m, skip) => { const g = []; for (let i = 0; i < n; i++) { const y = 1 - (i + .5) / n * 2, q = Math.sqrt(1 - y * y), a = i * 2.39996, d = V(Math.sin(a) * q, y, Math.cos(a) * q); if (skip && skip(d)) continue; const M = new THREE.Matrix4().compose(d.clone().multiplyScalar(r + len * .45), new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d), _one3); g.push(cyl(0, .07, len, 4, c, m ? m.clone().multiply(M) : M)); } return g; };
const _one3 = V(1, 1, 1);

// The same twelve flames form the sail device and the crew's brand.
function sunBrand(color) {
  const g=[paint(new THREE.CircleGeometry(.68,48),color)];
  const flame=new THREE.Shape();
  flame.moveTo(-.14,.713);
  flame.bezierCurveTo(-.15,.94,.06,.92,.017,1.14);
  flame.bezierCurveTo(.24,.94,.045,.89,.153,.713);
  flame.closePath();
  const ray=paint(new THREE.ShapeGeometry(flame,5),color);
  for(let i=0;i<12;i++) g.push(ray.clone().rotateZ(i*TAU/12));
  return merge(g);
}

const SUN_CREW=[0,1,3,4,5], SUN_CAPTAIN=2;
// Standing heights in metres (incl. crest and sandals). The eel's trident
// rises above his head, so use his body bounds alone to set his scale.
const SUN_HEIGHT=[2.63,3.46,(17*12+1)*.0254,2.2,2.95,3.12];
function corsairScale(rank,geometry){
  return SUN_HEIGHT[rank]/geometry.userData.bodyHeight;
}

function corsairMaterial(_,rank){
  const m=new THREE.MeshLambertMaterial({vertexColors:true});
  m.clock={value:0};
  m.tail={value:rank===4?1:rank===1?-1:0};
  m.onBeforeCompile=shader=>{
    shader.uniforms.strokeTime=m.clock;
    shader.uniforms.tailStroke=m.tail;
    shader.vertexShader='uniform float strokeTime,tailStroke;\n'+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      float kick=sin(strokeTime+position.y*.8)*sign(position.x);
      float legs=smoothstep(tailStroke<0.?1.25:.33,1.72,-position.y)*(1.-abs(tailStroke));
      transformed.x+=max(0.,tailStroke)*smoothstep(.38,1.6,-position.y)*.22*sin(strokeTime+position.z*2.);
      transformed.z+=legs*(kick*.36-.24);
      transformed.y+=legs*.15*abs(kick);
      transformed.z-=smoothstep(.67,.95,abs(position.x))*.1*kick;
    `);
  };
  return m;
}

// A folded mantle fans out behind the shoulders. Double the winding for the lining.
function pirateMantle(outer,lining){
  const cloth=new THREE.PlaneGeometry(1,1,36,16), p=cloth.attributes.position;
  for(let i=0;i<p.count;i++){
    const u=p.getX(i)*3.27,v=.5-p.getY(i),r=.686+.291*v+.038*Math.cos(13*u);
    p.setXYZ(i,r*Math.sin(u),.791-.149*Math.pow(Math.abs(u)/1.635,2)-2.16*v+.055*v*Math.cos(5*u),
      -.58*r*Math.cos(u)-.352*v*v);
  }
  cloth.computeVertexNormals();
  const front=paint(cloth,outer);
  cloth.index.array.reverse(); cloth.computeVertexNormals();
  return merge([front,paint(cloth,lining)]);
}

// Sawshark, helmsman, captain, six-armed deckhand, eel and ray.
function corsairGeo(rank) {
  const saw=rank===0, blue=rank===1, cap=rank===2, oct=rank===3, eel=rank===4, ray=rank===5;
  const flesh=col(['#9299ad','#537597','#ab4e39','#dd9178','#a86543','#a6b0af'][rank]);
  const hair=oct?'#a63d12':'#17161d', bone='#eee2bf', gold='#d69e46', ink='#151523';
  const cloth=['#ffb627','#dbd5ac','#762222','#a6432a','#20222d','#1c2c4b'][rank];
  const skin=(x,y,z)=>flesh.clone().multiplyScalar(.74+.42*noise(x*38+y*17,z*21+y*9));
  const gear=[];
  const g=[], oval=(x,y,z,w,h,d,c,tilt=0,n=12)=>g.push(ball(1,c,mat(x,y,z,0,0,tilt,w,h,d),n));
  const line=(c,r,t,...pts)=>g.push(taper(pts,r,t,c,9,7));
  const upright=(keys,c,n=20)=>solidLoft(keys,n,32,c).rotateX(-Math.PI/2);
  const print=(x,y,z)=>{
    const leaf=Math.sin(x*23+Math.sin(y*21)*2)+Math.sin(y*29+z*18);
    if(oct) return col(Math.cos(y*23)>0?cloth:'#e0ac4a');
    if(blue){
      // Repeating wave pattern woven into the wrap.
      const wave=Math.cos(16*x+2.6*Math.sin(12*y))+Math.sin(16*y+3*z);
      return col('#1d5649').lerp(col('#76aa65'),smooth(.58,1.06,wave));
    }
    if(ray||eel) return col(cloth);
    if(cap) return col(leaf>.41?'#444b2c':'#a0a576');
    return col(leaf>.46?ink:cloth);
  };
  // Rib cage, clavicle slope and an exposed neck. Keep the neck and
  // lapel seam continuous across the shoulder instead of capping it.
  const torso=upright([[-.42,.412,.289],[-.26,.433,.313],[-.067,.425,.309],
    [.178,.491,.336],[.402,.586,.371],[.557,.624,.35],[.665,.557,.291],
    [.747,.379,.226],[.832,.236,.21],[1.056,.201,.191]],
    (y,a,x,z)=>{
      if(y<-.345&&!eel) return col(oct?'#25a985':ray?'#1c2c4b':saw?'#384833':ink);
      if(y>.746||(!oct&&a>2.47)) return skin(x,y,z);
      return print(x,y,z).multiplyScalar(.87+.11*Math.cos(34*y+6*Math.abs(x)));
    },56);
  g.push(torso);
  if(cap||blue) g.push(pirateMantle(cap?'#63212a':'#171629',cap?'#955957':'#343449'));
  if(blue){
    // Full-length wrap robe with a weighted hem, crossed lapels and sash.
    g.push(upright([[-1.38,.699,.526],[-1.29,.711,.54],[-.47,.793,.615],
      [-.21,.793,.626],[.16,.761,.614],[.58,.652,.444],[.78,.414,.246]],
      (y,a,x,z)=>a>3.14-Math.max(0,y-.02)*1.23?skin(x,y,z):print(x,y,z),64));
    line('#c49455',.064,.056,[.331,.768,.21],[.278,.506,.43],[0,.107,.62],[-.294,-.25,.596],[-.282,-1.376,.505]);
    line('#c49455',.066,.057,[-.331,.768,.21],[-.278,.506,.43],[0,.107,.62]);
    g.push(cyl(.825,.837,.131,40,'#a43436',mat(0,-.26,0,0,0,0,1,1,.777)));
    line('#a43436',.083,.042,[0,-.255,.646],[.178,-.51,.65],[.245,-.813,.61]);
  } else {
    const sash=saw?'#542c76':oct?'#25a985':ray?'#11182a':'#392528';
    g.push(cyl(.469,.465,.154,32,sash,mat(0,-.28,0,0,0,0,1,1,.78)));
    if(cap||saw) g.push(box(.19,.113,.044,gold,mat(0,-.28,.374)),box(.142,.075,.044,ink,mat(0,-.28,.39)));
    if(oct||ray) line(sash,.065,.03,[.265,-.245,.281],[.383,-.461,.266],[.404,-.764,.18]);
  }
  if(!oct){
    const size=blue?.123:ray?.14:.202;
    const brand=sunBrand('#8d1b18').scale(size,size,size).translate(saw||ray?.154:0,blue?.393:.448,0);
    const p=brand.attributes.position;
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),y=p.getY(i);
      p.setZ(i,blue?.695-.408*y-.48*x*x:.408-.45*x*x-.27*(y-.51)**2);
    }
    g.push(brand);
  }
  const head=upright([[.856,.16,.17,-.14],[.94,.269,.24,-.105],[1.15,.316,.29,-.065],
    [1.36,.292,.273,-.035],[1.53,.223,.19],[1.588,.035,.06]],(y,a,x,z)=>skin(x,y,z));
  g.push(head);
  const grin=saw||oct;
  oval(0,1.028,.304,grin?.228:.175,grin?.058:.018,.048,'#392225');
  if(!grin) oval(0,.993,.311,.16,.034,.042,skin);
  if(grin) for(let j=-5;j<=5;j++){
    const x=j*.036;
    line(bone,.022,.013,[x,1.054+x*x,.354-x*x],[x,1.007+x*x,.357-x*x]);
  }
  for(const s of [-1,1]){
    oval(s*.125,1.236,.33,.078,.032,.023,bone,s*(oct?-.12:.24));
    line(skin,.016,.006,[s*.054,1.197,.33],[s*.143,1.19,.31],[s*.225,1.204,.257]);
    for(let k=0;k<3;k++) line('#512e2c',.011,.002,[s*.251,1.102-k*.042,.21],[s*.296,1.075-k*.042,.109]);
    oval(s*.118,1.238,.35,.025,.028,.011,ink);
    line(skin,.048,.016,[s*.026,1.25,.352],[s*.14,oct?1.328:1.304,.318],[s*.25,1.29,.229]);
    line(skin,.055,.008,[s*.254,1.13,.235],[s*.275,1.104,.145],[s*.35,1.24,.04]);
    oval(s*.297,1.107,.076,.029,.052,.029,gold);
    for(let j=0;j<(ray||oct?0:12);j++){
      const x=s*(.175+j*.015);
      line(j%3?hair:'#302325',.069,.009,[s*.11,1.46,-.112],[x,1.316,-.083-j*.018],
        [x+s*(.055+.044*Math.sin(j)),1.067,-.104-j*.011],[x+s*.031,.908,-.218],[x+s*(.19+.065*Math.sin(j)),.656+.097*Math.sin(j),-.277]);
    }
    if(blue) line(bone,.053,.004,[s*.189,.976,.298],[s*.21,1.056,.398],[s*.187,1.18,.411]);
    if(cap||blue) for(let j=0;j<5;j++){
      const x=s*j*.029;
      line(hair,.048,.002,[x,.963,.321],[x,.863,.346],[x,.748+.035*j,.323]);
    }
    // Rolled collar and epaulettes.
    if(!oct&&!blue) line(cap?'#859155':blue?'#dc7722':cloth,.091,.039,[s*.249,.761,.154],[s*.335,.604,.273],
      [s*.302,.32,.297],[s*.239,-.214,.27]);
    // Sleeves follow the upper arm, with a slightly rolled seam.
    const sleeve=oct?.126:blue?.186:cap?.174:.158;
    line(print,sleeve*1.16,sleeve,[s*.423,.554,0],[s*.575,.509,-.016],[s*.675,.353,-.031]);
    if(cap){
      oval(s*.592,.707,0,.212,.043,.211,gold,-s*.241);
      for(let j=-4;j<=4;j++) line(bone,.021,.015,[s*(.774-.007*j*j),.661,j*.043],[s*(.818-.008*j*j),.505,j*.048]);
      for(let k=0;k<5;k++) oval(s*(.676+.039*k),.425-k*.29,-.011-.034*k,.026,.041,.035,gold);
    }
    if(blue) line(print,.206,.218,[s*.493,.518,0],[s*.681,.259,.012],[s*.792,-.055,.081]);
    if(ray) g.push(fin([.657,.33,1.165,-.303,.914,-.196,.691,-.164],
      .057,'xz','#8c9a9f',mat(0,0,-.053,-Math.PI/2,0,0,s,s,1)));
    for(let j=0;j<(oct?3:1);j++){
      const y=.516-j*.29, r=oct?.079:blue?.121:cap?.145:saw?.12:.132;
      const elbow=oct?[s*(1.16-j*.086),y+.21-j*.24,.041]:[s*(blue?.816:.748),y-.531,-.089];
      const hand=oct?[s*(1.41+j*.07),[1.225,.467,-.539][j],.237]:[s*(blue?.818:.731),cap?-.565:-.511,.204];
      const start=[s*(oct&&j?.416:.57),y,0];
      // A continuous contour from shoulder to wrist avoids overlapping joint spheres.
      const curve=new THREE.CatmullRomCurve3([V(...start),V(...elbow),V(...hand)]);
      const arm=new THREE.TubeGeometry(curve,24,1,10), points=arm.attributes.position;
      const radii=oct?[1,.94,.88,.8,.72,.67,.59]:[1.08,1.044,.993,.721,.828,.647,.48];
      for(let i=0;i<=24;i++){
        const centre=curve.getPointAt(i/24), k=Math.min(5,Math.floor(i/4));
        const size=r*lerp(radii[k],radii[k+1],smooth(k,k+1,i/4));
        for(let j=0;j<=10;j++){
          const idx=i*11+j, v=V().fromBufferAttribute(points,idx).lerp(centre,1-size);
          points.setXYZ(idx,v.x,v.y,v.z);
        }
      }
      arm.computeVertexNormals();
      g.push(paint(arm,skin));
      if(oct) oval(...start,r,r,r,skin);
      const up=oct&&j===0?1:-1;
      const [hx,hy,hz]=hand;
      oval(hx,hy,hz,r*.636,r*.905,r*.455,skin);
      for(let f=-1.5;f<=1.5;f++) {
        const x=hx+f*r*.273;
        line(skin,r*.173,r*.112,[x,hy+up*r*.43,hz+.037],[x,hy+up*r*1.31,hz+.084],
          [x+f*(oct?.04:0),hy+up*r*1.81,hz+(oct?.11:.017)]);
      }
      line(skin,r*.26,r*.15,[hx-s*r*.42,hy,hz],[hx-s*r*.86,hy+up*.08,hz+.078]);
      if(oct) for(let k=1;k<5;k++){
        const f=k*.19;
        oval(lerp(elbow[0],hx,f),lerp(elbow[1],hy,f),lerp(elbow[2],hz,f)+.081,.034,.029,.021,bone);
      }
    }
    if(eel) continue;
    const pants=saw?'#384833':oct?print:ray?cloth:ink;
    // One flowing profile from the hip over the knee and calf to the ankle.
    const leg=upright([[-1.765,.082,.102,.097],[-1.624,.083,.094,.101],
      [-1.46,.098,.115,.077],[-1.303,.121,.139,.057],[-1.17,.112,.121,-.011],
      [-1.072,.133,.146,-.048],[-.986,.128,.157,-.042],[-.764,.164,.189,-.021],
      [-.509,.202,.211,.009],[-.354,.204,.216,0],[-.287,.17,.156,0]],
      (y,a,x,z)=>{
        if(!cap&&(blue||y< -1.108)) return skin(x,y,z);
        const c=oct?print(x,y,z):col(pants);
        return c.multiplyScalar(.92+.108*Math.sin(52*y+6*a));
      },36);
    const lp=leg.attributes.position;
    for(let i=0;i<lp.count;i++){
      const y=lp.getY(i);
      lp.setX(i,lp.getX(i)+s*(.192+.099*smooth(-.28,-1.68,y)));
    }
    g.push(leg);
    oval(s*.296,-1.751,.027,.118,.076,.247,skin);
    oval(s*.296,-1.811,.027,.126,.038,.263,'#43291b');
    oval(s*.296,-1.717,.096,.122,.048,.049,'#573422');
    g.push(cyl(.096,.098,.04,14,gold,mat(s*.291,-1.622,-.099)));
  }
  if(eel){
    const spine=[[0,-.248,0],[0,-.618,-.03],[.247,-1.277,-.137],[.799,-1.547,-.333],[1.31,-1.26,-.703],[1.47,-.772,-1.128]];
    const tail=taper(spine,.411,.049,(x,y,z)=>col('#472335').lerp(col('#ad6334'),
      smooth(-1.18,-.4,y)*smooth(.29,.64,noise(x*14,y*19))),36,16);
    tail.scale(1,1,.82);
    g.push(tail);
    const path=new THREE.CatmullRomCurve3(spine.map(v=>V(...v)));
    for(let i=0;i<19;i++){
      const v=path.getPointAt(.18+.817*i/18);
      oval(v.x-.048,v.y+.287-.011*i,v.z*.82-.071,.079,.173,.176,'#b37935',-.37);
    }
    const start=g.length;
    // Lash a three-tined spear behind the right shoulder.
    line('#754129',.036,.036,[-.81,-1.49,-.48],[.74,1.497,-.48]);
    for(let i=-1;i<=1;i++) line('#b1bec1',.043,.004,[.708,1.41,-.48],
      [.824+.178*i,1.65-.089*i,-.48],[1.037+.19*i,2.07-.103*i-.129*Math.abs(i),-.48]);
    gear.push(...g.splice(start));
    for(let i=0;i<5;i++) line(hair,.053,.006,[0,1.438,-.09],[.192+.021*i,1.54,-.307],
      [.287,1.214,-.391-i*.04],[.268,.935,-.581-i*.028],[.499+.026*i,.57,-.67],[.539+.013*i,.366,-.793]);
  }
  if(ray) for(const s of [-1,1]) line(ink,.059,.027,[s*.168,1.418,0],[s*.207,1.753,.085]);
  if(saw){
    line(skin,.077,.006,[0,1.163,.301],[0,1.183,1.108]);
    for(let j=0;j<6;j++) for(const s of [-1,1])
      line(bone,.021,.001,[0,1.174,.47+j*.093],[s*(.131-.013*j),1.18,.497+j*.093]);
  } else oval(0,1.149,.336,.085,.081,.08,skin);
  if(cap||saw){
    g.push(cyl(.297,.318,.148,36,cap?'#697340':bone,mat(0,1.406,.018,-.08)));
    for(let j=-3;j<=3;j++) oval(j*.077,1.413,.331-.123*j*j/9,.031,.022,.012,cap?'#383f24':'#af8559',j);
  }
  if(ray){
    line(cloth,.086,.063,[.35,.762,.226],[.167,.408,.397],[-.228,-.238,.316]);
    line(cloth,.09,.074,[-.35,.762,.226],[-.137,.43,.376],[.037,.282,.359]);
  }
  if(cap) for(const j of [-1,0,1]) line(skin,.078,.004,[j*.14,1.42,.017],[j*.224,1.774-.1*Math.abs(j),-.026]);
  if(blue) oval(0,1.643,-.064,.153,.157,.149,hair);
  if(oct) g.push(sunBrand('#91291a').scale(.093,.093,.093).translate(0,1.399,.308));
  if(oct) for(let j=-5;j<=5;j++) line('#c8c1bc',.107,.003,[j*.044,1.39,0],[j*.151,1.962-.019*j*j,-.077]);
  const mesh=merge(g.concat(gear));
  // Broaden the helmsman's lower face and draw out the sawshark's snout.
  const pos=mesh.attributes.position;
  for(let i=0;i<pos.count;i++){
    const y=pos.getY(i),z=pos.getZ(i);
    const x=pos.getX(i);
    // Widen the captain across the clavicles and narrow the deckhand at the waist.
    const chest=smooth(-.36,.59,y)*smooth(1.06,.75,y);
    const face=smooth(.808,1.05,y)*smooth(.56,.34,Math.abs(x));
    const jaw=smooth(.86,.99,y)*smooth(1.31,1.05,y);
    const waist=smooth(-.58,-.21,y)*smooth(.46,-.12,y);
    const width=1+chest*(cap?.062:ray?.047:0)-face*(blue?.111:cap?.123:.139)
      -waist*(blue?.047:oct?.151:.113)*smooth(.79,.47,Math.abs(x));
    pos.setX(i,x*width*(1+jaw*(blue?.33:cap?.14:saw?-.13:0)));
    if(y<-.43 && (cap||saw)) pos.setX(i,x*(1+.197*smooth(-.43,-1.68,y)));
    if(saw) pos.setZ(i,z+.088*jaw*smooth(.06,.3,z));
    // Raise the hips relative to the knee and reduce the head-to-body ratio.
    const leg=Math.min(0,y+.36)*(eel?0:blue?.053:saw?.221:.146);
    const head=smooth(.86,1.01,y)*(y-.86)*(cap?.257:blue?.244:oct?.134:.226);
    const neck=smooth(.718,.899,y)*smooth(.61,.32,Math.abs(x));
    pos.setY(i,y+leg-head+neck*(blue?.042:.072));
    // Subtle sternum and paired pectoral relief, shared by the skin and tattoo.
    if(!blue&&!oct&&z>.2&&y>-.214&&y<.776){
      const relief=smooth(.2,.31,z)*smooth(.441,.334,Math.abs(x));
      const pec=smooth(.21,.397,y)*smooth(.723,.528,y)*smooth(0,.15,Math.abs(x));
      pos.setZ(i,z+relief*(.036*pec+.009*Math.cos(y*35)*smooth(.29,.014,y)));
    }
  }
  const breadth=[.66,.813,.774,.674,.728,.765][rank];
  const depth=[.748,.833,.814,.725,.799,.773][rank];
  mesh.scale(breadth,1,depth);
  mesh.computeBoundingBox();
  const body=mesh.boundingBox;
  if(gear.length){
    const count=pos.count-gear.reduce((n,part)=>n+part.attributes.position.count,0);
    const bounds=new THREE.Box3(), point=V();
    for(let i=0;i<count;i++) bounds.expandByPoint(point.fromBufferAttribute(pos,i));
    mesh.userData.bodyHeight=bounds.max.y-bounds.min.y;
  } else mesh.userData.bodyHeight=body.max.y-body.min.y;
  mesh.userData.beltDepth=depth;
  mesh.computeBoundingSphere();
  return mesh;
}

function corsairFlag(){
  const cloth=new THREE.PlaneGeometry(5.4,3.6,48,8);
  const stamp=sunBrand('#ffe7bd').scale(1.407,1.407,1);
  // Bake the same triangles into the cloth so both sides deform together.
  const canvas=document.createElement('canvas');
  canvas.width=768; canvas.height=512;
  const ctx=canvas.getContext('2d'), points=stamp.attributes.position;
  ctx.fillStyle='#97252b'; ctx.fillRect(0,0,768,512);
  ctx.translate(384,256); ctx.scale(768/5.4,-512/3.6);
  ctx.fillStyle=ctx.strokeStyle='#ffe7bd'; ctx.lineWidth=.009;
  for(let i=0;i<points.count;i+=3){
    ctx.beginPath();
    for(let j=i;j<i+3;j++) ctx.lineTo(points.getX(j),points.getY(j));
    ctx.closePath(); ctx.fill(); ctx.stroke();
  }
  const map=new THREE.CanvasTexture(canvas);
  map.colorSpace=THREE.SRGBColorSpace;
  const p=cloth.attributes.position;
  for(let i=0;i<p.count;i++) p.setZ(i,.18*Math.sin((p.getX(i)+2.7)*1.89));
  cloth.computeVertexNormals();
  return new THREE.Mesh(cloth,new THREE.MeshLambertMaterial({map,side:THREE.DoubleSide}));
}

const GANGSTER = {
  corsair: corsairGeo,
  dogfish(c) {
    const t = col('#8b8272'), b = col('#efe8d8'), v = col(c), g = [loft([[-2.6, .06, .1, .1], [-1.8, .2, .26, .05], [-.6, .5, .56], [.5, .62, .64], [1.4, .5, .46, .05], [2.1, .26, .2, .1], [2.4, .06, .05, .12]], 40, 22, (z, a) => z > -.7 && z < .75 ? (a > .55 && a < 1.0 ? b : v) : a > 1.8 ? b : (Math.floor(z * 5) + Math.floor(a * 4)) % 5 ? t : b)];
    g.push(fin([-.4, 0, .5, 0, 0, .55, -.4, .95], .08, 'yz', t, mat(0, .55, 0)), fin([.3, 0, -.7, 1.1, -.42, .05, -.6, -.7, -.05, -.25], .07, 'yz', t, mat(0, .1, -2.4)), ...wrapGeo(.1, 1.2, .54, c, .95), ...eyesOf(.32, .26, 1.95, .14), box(.42, .05, .1, '#4a2530', mat(0, -.12, 2.1, .3)), ball(.05, BLACK, mat(.09, .16, 2.36), 5), ball(.05, BLACK, mat(-.09, .16, 2.36), 5));
    for (const s of [-1, 1]) g.push(fin([0, .35, 0, -.3, s * .9, -.8, s * 1.2, -.9, s * .6, .05], .08, 'xz', t, mat(s * .45, -.25, .4, 0, 0, -s * .3)));
    return merge(g);
  },
  urchin(c) {
    const g = [ball(.85, '#2b1740', null, 18), ...spikes(110, .8, .95, (x, y) => y > .1 ? col(c).multiplyScalar(1.25) : col('#3a1d57'), null, d => d.z > .72 && Math.abs(d.y) < .5)];
    g.push(ball(.62, '#4a2a68', mat(0, 0, .4), 14), ...eyesOf(.26, .16, .95, .2), box(.3, .07, .1, BLACK, mat(-.26, .42, 1.05, 0, 0, -.35)), box(.3, .07, .1, BLACK, mat(.26, .42, 1.05, 0, 0, .35)), box(.4, .06, .06, '#f4e9ff', mat(0, -.22, 1)));
    for (let i = 0; i < 6; i++) g.push(ball(.09, '#c9a2ff', mat(Math.sin(i * 1.05) * .5, -.95 - (i % 2) * .15, Math.cos(i * 1.05) * .5), 6)); return merge(g);
  },
  puffer(c) {
    const t = col(c), b = col('#fff6dc'), g = [paint(new THREE.SphereGeometry(1, 22, 16), (x, y, z) => y < -.12 ? b : (Math.sin(x * 9) * Math.sin(z * 9 + 1) > .55) ? col('#8a6414') : t, mat(0, 0, 0, 0, 0, 0, .95, .9, 1.1)), ...spikes(60, .93, .32, '#fff3c4', null, d => d.z > .75 || d.z < -.85)];
    g.push(paint(new THREE.TorusGeometry(.2, .1, 6, 14), '#e8806a', mat(0, -.1, 1.08)), fin([.2, 0, -.7, .6, -.5, 0, -.7, -.6], .07, 'yz', t, mat(0, 0, -1.15)), ...eyesOf(.5, .36, .85, .22), ...wrapGeo(.55, .1, .72, '#f7f3e4', .5));
    for (const s of [-1, 1]) g.push(fin([0, .3, s * .75, .1, s * .8, -.45, 0, -.25], .06, 'xz', t, mat(s * .85, -.05, .15, 0, 0, s * .2))); return merge(g);
  },
  bluering(c) {
    const s1 = col('#e2b25c'), ring = col('#2fa8ff').multiplyScalar(2.2), g = [ball(.72, s1, mat(0, .5, -.1, -.4, 0, 0, 1, 1.25, 1.05), 16), ...eyesOf(.32, .28, .62, .17), ...wrapGeo(.62, .05, .72, c, .8)];
    const R = (x, y, z, r, rx, ry) => g.push(paint(new THREE.TorusGeometry(r, .035, 5, 12), ring, mat(x, y, z, rx, ry)));
    for (const s of [-1, 1]) { R(s * .7, .55, .1, .15, 0, Math.PI / 2); R(s * .6, 1, -.25, .13, -.5, s * 1.2); R(s * .66, .3, -.4, .12, 0, s * 1.9); } R(0, 1.25, .3, .14, -.7, 0);
    for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; for (let k = 0; k < 7; k++) { const x = Math.sin(a) * (.35 + k * .14), y = -.1 + Math.cos(a) * .32, z = -.25 - k * .32; g.push(ball(.22 - k * .024, k % 2 ? s1 : '#c98f3a', mat(x, y, z), 6)); if (k === 2 || k === 4) R(x, y, z, .24 - k * .024, 0, 0); } } return merge(g);
  },
  flounder(c) {
    const a1 = col('#b59a6a'), a2 = col('#8d744a'), g = [loft([[-2, .12, .06], [-1.5, .3, .1], [-.6, 1.05, .2], [.4, 1.2, .24], [1.2, .75, .2], [1.7, .2, .1]], 30, 26, (z, a, x) => a > 1.7 ? col('#f3ead6') : noise(x * 4 + 9, z * 4 + 9) > .55 ? a2 : a1)];
    for (const s of [-1, 1]) g.push(fin([s * .3, 1.2, s * 1.35, .7, s * 1.65, -.1, s * 1.2, -.9, s * .4, -1.4], .05, 'xz', '#9c8354')); g.push(fin([0, .3, .55, -.5, 0, -.35, -.55, -.5], .06, 'xz', c, mat(0, 0, -1.9)));
    // both eyes on the same side of the face, as nature intended
    g.push(ball(.19, WHITE, mat(.34, .3, 1.02), 9), ball(.11, BLACK, mat(.38, .4, 1.14), 6), ball(.15, WHITE, mat(.02, .3, 1.2), 9), ball(.09, BLACK, mat(.05, .38, 1.3), 6));
    g.push(cyl(.4, .46, .24, 16, c, mat(-.25, .36, .55, .12, 0, .1)), fin([-.35, 0, .35, 0, .3, .5, -.3, .5], .05, 'xz', c, mat(-.25, .32, .9)), box(.3, .04, .3, '#fff', mat(-.25, .49, .55, .12))); return merge(g);
  },
  hermit(c) {
    const o = '#e8703a', d = '#b84a22', g = [cyl(.85, .85, 1.9, 18, (x, y) => Math.abs(y) < .55 ? (Math.abs(y) < .12 ? col('#fff3dc') : col(c)) : col('#b9c2c6'), mat(0, .35, -.7, Math.PI / 2 - .25)), paint(new THREE.TorusGeometry(.86, .06, 6, 18), '#dfe5e8', mat(0, .12, .24, -.25)), ball(.6, o, mat(0, -.1, .4, 0, 0, 0, 1, .7, 1), 14)];
    for (const s of [-1, 1]) { g.push(cyl(.05, .06, .55, 6, d, mat(s * .2, .42, .7, .3)), ball(.13, WHITE, mat(s * .2, .7, .78), 8), ball(.075, BLACK, mat(s * .2, .71, .88), 6), ...clawGeo(s, .65, -.15, 1.1, s > 0 ? 1.15 : .8, o, d)); for (let i = 0; i < 3; i++) g.push(cyl(.05, .09, 1, 5, d, mat(s * .85, -.5, .55 - i * .4, 0, 0, s * .8))); }
    return merge(g);
  },
  eel(c) {
    const k = col('#48504a'), b = col('#b9bd9a'), st = col(c), g = [loft([[-5, .03, .1], [-4, .14, .34], [-2.5, .28, .46], [-.8, .4, .48], [.6, .44, .48], [1.5, .42, .42, .04], [2.1, .28, .24, .06], [2.4, .08, .08, .06]], 70, 18, (z, a) => z > -1.6 && z < .95 ? (a > 2.55 ? col('#f7f7f4') : z > .82 ? col('#f7f7f4') : st) : noise(z * 5 + 9, a * 3) > .6 ? b : k)];
    g.push(fin([-4.4, .1, -.5, 0, -.9, .42, -4, .45], .05, 'yz', '#6b7468', mat(0, .32, 0)), box(.1, .5, .06, '#c22f45', mat(0, -.45, .95, .4)), box(.86, .2, .1, BLACK, mat(0, .3, 1.75, -.15)), box(.06, .06, .8, BLACK, mat(.42, .33, 1.35)), box(.06, .06, .8, BLACK, mat(-.42, .33, 1.35)));
    for (let i = 0; i < 7; i++) g.push(cyl(0, .035, .14, 4, WHITE, mat((i - 3) * .07, .02, 2.32 - Math.abs(i - 3) * .06, Math.PI))); return merge(g);
  },
  seahorse(c) {
    const s = '#c98a3a', d = '#8a5522', L = '#1c1d22', g = [ball(.55, L, mat(0, .3, 0, 0, 0, 0, .8, 1.25, .95), 12), ball(.4, s, mat(0, 1.25, .16), 12), cyl(.1, .14, .8, 8, s, mat(0, 1.18, .75, 1.5)), paint(new THREE.SphereGeometry(.47, 14, 8, 0, TAU, 0, 1.5), c, mat(0, 1.32, .1, -.25)), cyl(0, .09, .5, 5, '#dfe5e8', mat(0, 1.95, -.02, -.2)), box(.56, .5, .05, c, mat(0, .45, -.52, .12))];
    for (let i = 0; i < 11; i++) g.push(ball(.34 - i * .023, i % 2 ? s : d, mat(0, -.35 - Math.sin(i * .27) * 1.15, -.05 + (i > 5 ? (i - 5) * .17 : -i * .05)), 8));
    // handlebars and pipes: no bike needed
    g.push(cyl(.05, .05, 1.9, 7, '#dfe5e8', mat(0, .75, .75, 0, 0, Math.PI / 2)), cyl(.045, .045, .9, 6, '#dfe5e8', mat(0, .5, .5, .8)), ball(.2, col('#fff3c4').multiplyScalar(3), mat(0, .55, .92), 9), ...eyesOf(.32, 1.32, .4, .1));
    for (const q of [-1, 1]) g.push(cyl(.09, .09, .4, 7, BLACK, mat(q * .85, .75, .75, 0, 0, Math.PI / 2)), cyl(.11, .15, 1.2, 8, '#dfe5e8', mat(q * .5, -.1, -.5, 1.2)), cyl(.09, .1, .9, 6, s, mat(q * .6, .55, .4, 1.1, 0, q * .3))); return merge(g);
  },
  angler(c) {
    const k = col('#241c2e'), k2 = col('#3a2c48'), g = [paint(new THREE.SphereGeometry(1, 22, 16), (x, y, z) => noise(x * 5 + 9, z * 5 + y * 4 + 9) > .55 ? k2 : k, mat(0, .1, -.1, 0, 0, 0, .95, 1, 1.25)), paint(new THREE.SphereGeometry(1, 18, 10), '#51152a', mat(0, -.22, .72, 0, 0, 0, .72, .42, .55)), paint(new THREE.SphereGeometry(1, 18, 8, 0, TAU, Math.PI / 2, Math.PI / 2), k2, mat(0, -.42, .55, 0, 0, 0, .9, .5, .95))];
    for (let i = 0; i <= 10; i++) { const a = (i / 10 - .5) * 2.6, h = .3 + (i % 2) * .2; g.push(cyl(0, .06, h, 4, '#f4f0dc', mat(Math.sin(a) * .78, -.3 + h * .3, .55 + Math.cos(a) * .82)), cyl(0, .05, h * .8, 4, '#f4f0dc', mat(Math.sin(a) * .7, .1 - h * .2, .55 + Math.cos(a) * .68, Math.PI))); }
    for (let i = 0; i < 9; i++) { const u = i / 8; g.push(ball(.06, k2, mat(0, 1.05 + Math.sin(u * 2.2) * .8, .2 + u * 1.7), 5)); } g.push(ball(.26, col(c).multiplyScalar(3.2), mat(0, 1.62, 2), 12), ...eyesOf(.5, .5, .85, .15), fin([.2, 0, -.8, .75, -.55, 0, -.8, -.75], .08, 'yz', c, mat(0, .1, -1.25)), paint(new THREE.TorusGeometry(.96, .07, 6, 24), '#e8c25a', mat(0, .1, -.35)));
    for (const s of [-1, 1]) g.push(fin([0, .3, s * .7, 0, s * .6, -.6, 0, -.25], .07, 'xz', c, mat(s * .85, -.1, -.3))); return merge(g);
  },
  lobster(c) {
    const r = col(c), st = col('#20242e'), pin = col('#cfd4dc'), g = [loft([[-2.7, .3, .12, -.1], [-2.2, .36, .22], [-1.2, .42, .34], [-.2, .5, .46], [.8, .52, .5], [1.5, .36, .34, .04], [1.9, .1, .1, .06]], 44, 24, (z, a) => z > -.9 && z < .95 ? (a > 2.4 ? WHITE : Math.floor(a * 9) % 3 ? st : pin) : (z * 3.2 % 1 + 1) % 1 < .18 ? r.clone().multiplyScalar(.6) : r)];
    g.push(...hatGeo(0, .52, 1.2, 1, '#20242e', c, .1), ...eyesOf(.3, .3, 1.6, .12), fin([0, .3, .9, -.2, .6, -.8, -.6, -.8, -.9, -.2], .07, 'xz', r, mat(0, -.1, -2.7)), box(.14, .6, .05, '#c22f45', mat(0, -.5, .6, 1.2)), cyl(.05, .05, .5, 6, '#8a5a2e', mat(.12, -.05, 2.05, 1.4)), ball(.07, col('#ff7a2e').multiplyScalar(3), mat(.12, -.01, 2.3), 6));
    for (const s of [-1, 1]) { g.push(...clawGeo(s, .75, -.05, 1.6, 1.2, r, '#8f1f22'), cyl(.02, .035, 2.6, 4, r, mat(s * .55, .75, .7, -1.05, 0, -s * .35))); for (let i = 0; i < 4; i++) g.push(cyl(.04, .06, .8, 5, r, mat(s * .7, -.35, .5 - i * .35, 0, 0, s * .9))); } return merge(g);
  },
  crab(c) {
    const r = col(c), g = [paint(new THREE.SphereGeometry(1, 22, 14), (x, y, z) => y < -.12 ? (Math.abs(x) < .3 ? WHITE : col('#2b3350')) : Math.hypot(((x * 3 + 9) % 1) - .5, ((z * 3 + 9) % 1) - .5) < .2 ? r.clone().multiplyScalar(.7) : r, mat(0, 0, 0, 0, 0, 0, 1.5, .62, .95))];
    g.push(...hatGeo(0, .58, .1, 1.05, '#2b3350', '#f7f3e4'), fin([-.32, .16, .32, -.16, .32, .16, -.32, -.16], .08, 'yz', '#f7f3e4', mat(0, -.3, .86, 0, Math.PI / 2)), box(.5, .06, .05, BLACK, mat(0, -.06, .95)));
    for (const s of [-1, 1]) { g.push(cyl(.05, .06, .5, 6, r, mat(s * .42, .5, .72, .4)), ball(.14, WHITE, mat(s * .42, .76, .84), 8), ball(.08, BLACK, mat(s * .42, .77, .95), 6), ...clawGeo(s, 1.35, .05, .95, 1.35, r, '#fff0d8')); for (let i = 0; i < 4; i++) g.push(cyl(.06, .1, 1, 5, r, mat(s * 1.55, -.3, .2 - i * .3, 0, 0, s * 1.1)), cyl(.02, .06, .8, 5, r, mat(s * 1.95, -.75, .2 - i * .3, 0, 0, s * .15))); } return merge(g);
  },
  cuttle(c) {
    const p = col(c), w = col('#f6eedd'), g = [loft([[-2.4, .1, .08], [-1.8, .45, .3], [-.6, .7, .48], [.4, .66, .5], [.9, .42, .4]], 34, 22, (z, a) => a > 2.2 ? w : Math.sin(z * 11 + Math.sin(a * 6) * 1.4) > .45 ? w : p), ball(.48, p, mat(0, .05, 1.05, 0, 0, 0, 1, .95, 1), 14)];
    for (const s of [-1, 1]) { const f = [s * .3, .7]; for (let i = 0; i <= 8; i++) f.push(s * (.95 + (i % 2) * .16 - Math.abs(i - 4) * .06), .5 - i * .36); f.push(s * .1, -2.4); g.push(fin(f, .04, 'xz', w)); }
    for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + .2; for (let k = 0; k < 5; k++) g.push(ball(.15 - k * .02, k % 2 ? w : p, mat(Math.sin(a) * (.22 + k * .05), -.08 + Math.cos(a) * (.2 + k * .03) - k * .04, 1.45 + k * .2), 6)); }
    g.push(box(1, .22, .1, BLACK, mat(0, .22, 1.46)), ...hatGeo(0, .55, .85, .95, '#f6eedd', c, .15), paint(new THREE.TorusGeometry(.5, .07, 6, 20), '#ffd23d', mat(0, 0, .72))); return merge(g);
  },
  bones(c) { // a fish skeleton in a pirate's bandana
    const b = col('#ece4ca'), d = col('#b7ab88'), g = [ball(.62, b, mat(0, .12, 1.25, 0, 0, 0, .8, .85, 1.1), 14), loft([[-.1, .3, .16], [.5, .42, .14], [1, .1, .08]], 8, 12, () => b, true).applyMatrix4(mat(0, -.42, 1.1, .25))];
    for (let i = 0; i < 12; i++) { const z = .55 - i * .27, k = Math.sin((i + 2) / 13 * Math.PI); g.push(ball(.15, i % 2 ? b : d, mat(0, .12, z), 7), cyl(.02, .07, .3 + k * .5, 5, b, mat(0, .3 + k * .25, z - .08, -.4))); if (i < 9) for (const s of [-1, 1]) g.push(paint(new THREE.TorusGeometry(.62 * k + .05, .045, 5, 12, 2.2), b, mat(s * .04, .1 - .62 * k, z, 0, s > 0 ? 0 : Math.PI, 0).multiply(mat(0, 0, 0, 0, 0, -.65)))); }
    for (let i = 0; i < 7; i++) { const a = (i - 3) * .36; g.push(cyl(.03, .07, 1.2, 5, b, mat(0, .12 + Math.sin(a) * .6, -2.7 - Math.cos(a) * .55, -Math.PI / 2 - a))); }
    for (let i = 0; i < 7; i++) g.push(cyl(0, .05, .2, 4, WHITE, mat((i - 3) * .1, -.24, 1.86 - Math.abs(i - 3) * .07, Math.PI)));
    g.push(ball(.2, BLACK, mat(.33, .22, 1.62), 9), ball(.08, col(c).multiplyScalar(1.6), mat(.42, .24, 1.8), 7), cyl(.24, .24, .06, 14, BLACK, mat(-.38, .22, 1.64, Math.PI / 2, 0, .5)), ...wrapGeo(.4, 1.2, .52, c, .55), paint(new THREE.SphereGeometry(.56, 14, 7, 0, TAU, 0, 1.35), c, mat(0, .3, 1.18, -.12)));
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) g.push(cyl(.025, .06, .95, 5, b, mat(s * (.5 + i * .04), -.2 - i * .06, .35 - i * .16, .5 + i * .2, 0, s * 1.1))); return merge(g);
  },
  narwhal(c) {
    const b = col('#8fa3b3'), d = col('#5d7182'), w = col('#eef4f6'), coat = col('#2a4256'), g = [loft([[-3, .1, .1, .05], [-2.2, .24, .26], [-.9, .66, .7], [.4, .86, .88], [1.4, .74, .76], [2, .48, .46, .04], [2.25, .14, .14, .04]], 48, 26, (z, a) => z > -1 && z < .7 ? (a > 2.75 ? w : z > .52 ? w : coat) : a > 2.1 ? w : noise(z * 4 + 9, a * 5) > .58 ? d : b)];
    g.push(cyl(.015, .13, 3, 8, (x, y) => Math.floor(y * 6 + Math.atan2(x, 1) * 2) % 2 ? col('#fff8e0') : col('#cdbb90'), mat(0, .22, 3.5, Math.PI / 2)), ...eyesOf(.56, .2, 1.65, .1), paint(new THREE.TorusGeometry(.88, .16, 7, 26), c, mat(0, 0, .95)), box(.26, .9, .1, c, mat(.45, -.75, 1.05, .3)), paint(new THREE.SphereGeometry(.56, 14, 8, 0, TAU, 0, 1.45), c, mat(0, .5, 1.35, .15)), ball(.17, WHITE, mat(0, 1.08, 1.42), 8));
    for (let i = 0; i < 3; i++) g.push(ball(.07, '#ffd23d', mat(0, -.88, .3 - i * .35), 6));
    for (const s of [-1, 1]) g.push(fin([0, .4, s * .8, 0, s * .7, -.6, 0, -.3], .12, 'xz', d, mat(s * .7, -.4, .5, 0, 0, -s * .35)), fin([0, .3, s * .5, .15, s * 1.1, -.55, s * .5, -.4, 0, -.2], .09, 'xz', d, mat(0, .05, -2.9))); return merge(g);
  },
};

// tier: 1 street gang, 2 working crew, 3 professionals.
// temper: seconds you can hang around on their turf before they come for you. Without it, they leave you alone until you start something.
const GANGS = {
  dogfish: { name: 'The Kelp Court Dogfish', c: '#4fd05a', tier: 1, model: 'dogfish', r: 1.4, spd: 25, gun: .4, ally: 1, rivals: ['urchins', 'puffers'], biz: 'Family. Small sharks, big hearts.', idle: ['Vinnie! You owe me lunch.', 'Kelp Court till I croak.', 'Hammer says hi.', 'Got your back fin, cuz.', 'Nice shirt. Is it on fire?'], fight: ['For Kelp Court!', 'Fins up!', 'Nobody touches Vinnie!'], down: ['Tell my mum... I flossed...'] },
  urchins: { name: 'The Street Urchins', c: '#a45cff', tier: 1, model: 'urchin', r: 1.5, spd: 19, gun: .35, temper: 4, boss: 'Prickly Pete', rivals: ['dogfish', 'puffers'], biz: 'Loitering with a point.', idle: ['What are you looking at?', 'Hug? Anyone? No?', 'Mind the spikes.', 'We run this pavement.'], fight: ['Get the shark!', 'Stick him!', 'You are on Urchin rocks!'], down: ['That really... popped...'] },
  puffers: { name: 'The Yellow Bellies', c: '#ffc928', tier: 1, model: 'puffer', r: 1.4, spd: 20, gun: .25, puff: 1, temper: 6, boss: 'Big Puff', rivals: ['dogfish', 'urchins', 'bluerings'], biz: 'Puffed up about everything.', idle: ['Who are you calling a coward?', 'I am NOT touchy!', 'I will blow up. I mean it.', 'Deep breaths, deep breaths.'], fight: ['NOW I am angry!', 'Puff up, boys!', 'Say that to my cheeks!'], down: ['Pfffffffft...'] },
  bluerings: { name: 'The Blue Rings', c: '#25d6c8', tier: 1, model: 'bluering', r: 1.3, spd: 22, gun: .5, boss: 'Inkwell Ida', rivals: ['puffers', 'lowtides'], biz: 'Jewellery you should not touch.', idle: ['Like the rings? Do not touch the rings.', 'Eight arms, zero patience.', 'We are lovers, not biters. Mostly.', 'Three hearts and you broke all of them.'], fight: ['He touched the rings!', 'All arms, let us go!'], down: ['One heart... to go...'] },
  lowtides: { name: 'The Low Tides', c: '#7cc4ff', tier: 1, model: 'flounder', r: 1.3, spd: 24, gun: .4, boss: 'Pancake', rivals: ['bluerings', 'hermits'], biz: 'They keep a low profile.', idle: ['You never saw us.', 'Both my eyes are on you.', 'Lie flat, live long.', 'I am the floor. Move along.'], fight: ['Surprise!', 'Rise, Low Tides, rise!'], down: ['Flat... out...'] },
  hermits: { name: 'The Harbor Hermits', c: '#ff6a3d', tier: 2, model: 'hermit', r: 1.4, spd: 17, gun: .6, temper: 8, boss: 'Can-Do Carl', rivals: ['lanterns', 'lowtides'], biz: 'Smuggling. They live in the evidence.', idle: ['This can is taken.', 'Fell off a ship. Literally.', 'No visitors on the docks.', 'Looking for a bigger place, honestly.'], fight: ['He has seen the containers!', 'Pinch him!'], down: ['Can... crushed...'] },
  eels: { name: 'The Slick Syndicate', c: '#aab4b8', tier: 2, model: 'eel', r: 1.4, spd: 27, gun: .6, boss: 'Slick Vic', rivals: ['riders', 'coldfront'], biz: 'Glow algae, wholesale.', idle: ['Shocking weather.', 'We are in agriculture.', 'Strictly algae, officer.', 'You did not get this from me.'], fight: ['Ground him!', 'He is bad for business!'], down: ['Lights... out...'] },
  riders: { name: 'The Salt Riders', c: '#d8452e', tier: 2, model: 'seahorse', r: 1.4, spd: 30, gun: .5, boss: 'Mama Mare', rivals: ['eels'], biz: 'Bikers who are also the bikes.', idle: ['Vroom. I do my own noises.', 'Born to be tidal.', 'Live to gallop.', 'My other ride is me.'], fight: ['Mount up! I mean, me!', 'Run him off the reef!'], down: ['Out of... petrol...'] },
  lanterns: { name: 'The Lantern Society', c: '#52ffb0', tier: 3, model: 'angler', r: 1.6, spd: 20, gun: .7, boss: 'The Lamplighter', rivals: ['hermits', 'coldfront'], biz: 'Old, quiet and very deep.', idle: ['Follow the light.', 'We have been expecting you.', 'Few find the Society. Fewer leave.', 'Do close the door. It is dark in here.'], fight: ['Put him out.', 'The Society thanks you for coming.'], down: ['The bulb... has gone...'] },
  thermidors: { name: 'The Thermidor Family', c: '#ff3344', tier: 3, model: 'lobster', r: 1.5, spd: 21, gun: .8, boss: 'Old Man Thermidor', rivals: ['dungeness', 'cuttlebones'], biz: 'Casinos, tailoring and butter.', idle: ['The family is at dinner. Not AS dinner.', 'Nice shirt. Did you lose a bet?', 'Never say the B word. Butter.', 'We own this side of the Strip.'], fight: ['Boil him!', 'This is a respectable establishment!'], down: ['Not... the pot...'] },
  dungeness: { name: 'The Dungeness Family', c: '#ff9a3d', tier: 3, model: 'crab', r: 1.7, spd: 19, gun: .8, boss: 'Sideways Sid', rivals: ['thermidors', 'cuttlebones'], biz: 'Protection. It comes with a shell.', idle: ['We take a cut. Snip snip.', 'Everything here is above board. Sideways, but above.', 'Mister Sid sends his regards.', 'Shellfish? Yes. We never share.'], fight: ['Cut him down to sardine size!', 'Nobody walks forward on Mister Sid!'], down: ['I am... cracked...'] },
  cuttlebones: { name: 'The Cuttlebone Family', c: '#ff6fc4', tier: 3, model: 'cuttle', r: 1.4, spd: 25, gun: .8, boss: 'Madam Cuttlebone', rivals: ['thermidors', 'dungeness'], biz: 'Card tables. The house changes colour.', idle: ['The house always wins, darling.', 'Pick a card. Pick a tentacle.', 'Madam does not see walk-ins.', 'That was not cheating. That was camouflage.'], fight: ['Show him out, darling.', 'He is counting cards!'], down: ['I fold...'] },
  coldfront: { name: 'The Cold Front', c: '#d9f2ff', tier: 3, model: 'narwhal', r: 1.8, spd: 24, gun: .8, boss: 'The Icicle', rivals: ['lanterns', 'eels'], biz: 'Weapons, straight off the wreck.', idle: ['Buy something or leave.', 'We have a point to make.', 'Everything is fresh from the wreck.', 'Cold hands, cold cash.'], fight: ['Charge!', 'No refunds!'], down: ['I am... melting...'] },
  bones: { name: 'The Skeleton Crew', c: '#b8ff4a', tier: 2, model: 'bones', r: 1.4, spd: 24, gun: .55, temper: 7, boss: 'Captain Marrow', rivals: ['coldfront', 'hermits'], biz: 'Pirates. Dead ones. Still on the clock.', idle: ['No body told me you were coming.', 'I have a bone to pick with you.', 'Arrr. Humerus, aren\'t ye.', 'Died in 1720. Still no pension.', 'Seen me other leg?'], fight: ['All hands on neck!', 'Rattle him!', 'Ye will join the crew!'], down: ['Not... again...'] },
  sun: { name:'The Sun Pirates', c:'#f49a28', tier:2, model:'corsair', r:1.65, spd:23, gun:.36, temper:10,
    boss:'Captain Sol Vane', rivals:['bones','eels'], biz:'They raid the debt ships and burn the ledgers.',
    idle:['No chains. No interest. No refunds.', 'We took the bank. Left the vault.', 'The sun still shines down here.'],
    fight:['Cut the towlines!', 'For the free shoals!', 'Send him the bill!'], down:['Keep the sun flying…'] },
};
const GTIER = [null, { hp: 40, dmg: 5, shot: 4, grudge: 40, cash: 25, rent: 40 }, { hp: 75, dmg: 6, shot: 4, grudge: 70, cash: 50, rent: 70 }, { hp: 110, dmg: 7, shot: 5, grudge: 150, cash: 90, rent: 120 }];

// Turf: [x0, z0, x1, z1]. Streets run every 84 m from -420 to 420. home = where the boss is.
const TURF = [
  { id: 'court', name: 'Kelp Court', gang: 'dogfish', at: [-420, 84, -252, 252], home: 1 },
  { id: 'pin', name: 'The Pincushion', gang: 'urchins', at: [-420, -168, -252, 84], home: 1 },
  { id: 'spine', name: 'Spine Street', gang: 'urchins', at: [-420, -420, -168, -168] },
  { id: 'puff', name: 'Puffer Flats', gang: 'puffers', at: [-168, -420, 84, -168], home: 1 },
  { id: 'row', name: 'Bloat Row', gang: 'puffers', at: [168, 84, 420, 252] },
  { id: 'ring', name: 'Ringside', gang: 'bluerings', at: [84, -420, 420, -168], home: 1 },
  { id: 'flat', name: 'Flatside', gang: 'lowtides', at: [168, -168, 420, 84], home: 1 },
  { id: 'docks', name: 'The Container Yard', gang: 'hermits', at: [440, -205, 725, 205], home: 1, step: 1 },
  { id: 'farm', name: 'The Algae Farm', gang: 'eels', at: [-280, 470, 250, 740], home: 1 },
  { id: 'reef', name: 'Handlebar Reef', gang: 'riders', at: [-780, 270, -450, 740], home: 1 },
  { id: 'deep', name: 'Lantern Deep', gang: 'lanterns', at: [450, 450, 770, 790], home: 1 },
  { id: 'claw', name: 'The Gilded Claw', gang: 'thermidors', at: [-420, 252, -84, 420], home: 1 },
  { id: 'house', name: 'The House of Cards', gang: 'cuttlebones', at: [-84, 252, 168, 420], home: 1 },
  { id: 'shell', name: 'Shell Corporate', gang: 'dungeness', at: [168, 252, 420, 420], home: 1 },
  { id: 'wreck', name: 'Icebreaker Row', gang: 'coldfront', at: [440, -480, 800, -225], home: 1 },
  { id: 'sunwake', name: 'Sunwake Cut', gang: 'sun', at: [-423, 480, -292, 713], home: 1 },
  { id: 'yard', name: 'The Ship Graveyard', gang: 'bones', at: [290, -800, 790, -490], home: 1 },
];
