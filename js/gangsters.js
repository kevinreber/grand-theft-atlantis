// ---------------------------------------------------------------------------
// gangsters.js: who the gangs of Atlantis are, where their turf is, and their models.
// How they behave is in gangs.js. To add a gang: one entry in GANGS, one in TURF.
// Everything faces +z.
// ---------------------------------------------------------------------------
const hatGeo = (x, y, z, k, c, band, tilt = 0) => [cyl(.62 * k, .62 * k, .06 * k, 16, c, mat(x, y, z, tilt)), cyl(.32 * k, .38 * k, .36 * k, 14, c, mat(x, y + .19 * k, z, tilt)), cyl(.395 * k, .4 * k, .1 * k, 14, band, mat(x, y + .08 * k, z, tilt))];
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

// The octopus has a separate silhouette and six individually posed arms.
function deckhandGeo(){
  const parts=[], rose=col('#e8a197'), burgundy=col('#70232b'), ochre=col('#e1ac4d');
  const skin=(x,y,z)=>rose.clone().multiplyScalar(.88+.2*noise(x*26+y*13,z*27));
  const stripes=(y,a)=>burgundy.clone().lerp(ochre,smooth(-.11,.11,Math.cos((y-.226)*25)))
    .multiplyScalar(.92+.075*Math.cos(a*16+y*8));
  const oval=(x,y,z,w,h,d,c,tilt=0,n=12)=>parts.push(ball(1,c,mat(x,y,z,0,0,tilt,w,h,d),n));
  const tube=(color,r,t,...pts)=>parts.push(taper(pts,r,t,color,10,8));
  const vertical=(keys,c,n=28)=>solidLoft(keys,n,28,c).rotateX(-Math.PI/2);
  parts.push(vertical([[-.29,.32,.212],[-.128,.348,.22],[.16,.393,.257],[.56,.469,.316],
    [.91,.511,.305],[1.066,.441,.243],[1.146,.21,.155]],stripes,86));

  // Side locks, five swept blades and the sun brand above the eyes.
  for(const s of [-1,1]){
    for(let j=0;j<8;j++){
      const a=j*.34;
      oval(s*(.203+.099*Math.sin(a)),1.177+.151*Math.cos(a),.111,.106,.116,.142,
        j%2?'#bd5228':'#d16732',s*a);
    }
  }
  for(let j=-2;j<=2;j++){
    const x=j*.227, y=[1.94,1.811,1.504][Math.abs(j)];
    tube((x,y,z)=>col('#889ab3').lerp(col('#eef6fc'),smooth(-.11,.107,z)),
      .114,.003,[j*.044,1.363,-.051],[x*.52,lerp(1.362,y,.56),-.056],[x,y,-.128]);
  }
  parts.push(vertical([[.982,.086,.104,-.144],[1.108,.118,.132,-.12],
    [1.293,.107,.119,-.129],[1.438,.117,.118,-.116],[1.53,.085,.089,-.108],
    [1.563,.008,.009,-.095]],(y,a,x,z)=>skin(x,y,z)));
  parts.push(sunBrand('#961e22').scale(.073,.073,.073).translate(0,1.449,.239));
  for(const s of [-1,1]){
    oval(s*.056,1.305,.233,.031,.039,.026,'#fff4dc');
    oval(s*.05,1.305,.256,.013,.021,.009,'#221924');
    tube('#833e3a',.009,.004,[s*.019,1.337,.249],[s*.06,1.367,.229],[s*.082,1.35,.209]);
  }
  // Flared siphon with rounded lip and two curved rows of teeth.
  parts.push(solidLoft([[.177,.081,.119,1.16],[.253,.102,.101,1.133],
    [.365,.158,.086,1.06],[.436,.173,.073,1.053]],24,28,(z,a,x,y)=>skin(x,y,z)));
  oval(0,1.052,.439,.176,.074,.021,'#411920',.06,24);
  parts.push(paint(new THREE.TorusGeometry(.163,.018,8,36),'#aa5650',mat(0,1.055,.444,0,0,.061,1.093,.493,1)));
  for(let j=-3;j<=3;j++) for(const side of [-1,1]){
    const x=j*.043;
    parts.push(box(.04,.043-.0015*j*j,.023,'#f9ecda',
      mat(x,1.047+.068*x+.78*x*x+side*.022,.459-.58*x*x,0,.95*x,.07+x)));
  }

  // Each hand has a local axis. The two outer fingers fold in for the V sign.
  function hand(x,y,z,angle,pose){
    const pt=(u,v,d=0)=>[x+u*Math.cos(angle)-v*Math.sin(angle),y+u*Math.sin(angle)+v*Math.cos(angle),z+d];
    const fist=pose==='fist';
    oval(x,y,z,.109,.118,.059,skin,angle);
    for(let i=0;i<4;i++){
      const u=(i-1.5)*.048, fold=fist||(pose==='peace'&&i>1);
      const spread=pose==='open'?u*2.6:pose==='peace'?(i===0?-.117:.041):u;
      const end=fold?pt(u,.014,.088):pt(spread,.283-.028*Math.abs(i-1),.012);
      tube(skin,.026,.019,pt(u,.054),fold?pt(u,.117,.071):pt(lerp(u,spread,.53),.179,.024),end);
      oval(...end,.019,.019,.019,skin,0,7);
    }
    tube(skin,.037,.022,pt(-.078,-.041),pt(-.117,.031,.049),pt(fist?-.011:-.157,.092,.076));
  }
  function arm(start,elbow,wrist,angle,pose){
    const mix=(a,b,t)=>a.map((v,i)=>lerp(v,b[i],t));
    const path=new THREE.CatmullRomCurve3([start,mix(start,elbow,.71),elbow,mix(elbow,wrist,.31),wrist].map(q=>V(...q)));
    const limb=new THREE.TubeGeometry(path,32,1,12),p=limb.attributes.position;
    const radii=[.168,.18,.15,.128,.114,.121,.105,.081,.063];
    for(let i=0;i<=32;i++){
      const k=Math.min(7,i>>2), r=lerp(radii[k],radii[k+1],smooth(k,k+1,i/4));
      const centre=path.getPointAt(i/32);
      for(let j=0;j<=12;j++){
        const idx=i*13+j,v=V().fromBufferAttribute(p,idx).lerp(centre,1-r);
        p.setXYZ(idx,v.x,v.y,v.z);
      }
    }
    limb.computeVertexNormals();
    parts.push(paint(limb,skin));
    for(const t of [.28,.66]){
      const [x,y,z]=mix(elbow,wrist,t);
      oval(x,y,z+.109-.041*t,.069,.055,.034,'#f3c2b2',angle);
      oval(x,y,z+.131-.041*t,.049,.038,.018,'#953f40',angle);
    }
    hand(wrist[0]-.066*Math.sin(angle),wrist[1]+.066*Math.cos(angle),wrist[2],angle,pose);
  }
  arm([-.419,.972,0],[-1.156,.723,.071],[-1.142,1.388,.213],-.11,'palm');
  arm([.419,.972,0],[1.156,.761,.071],[1.178,1.381,.243],.134,'fist');
  arm([-.411,.626,-.083],[-1.043,.351,-.071],[-1.394,.002,.071],2.437,'open');
  arm([.411,.626,-.083],[.955,.212,.08],[1.288,.428,.329],-.385,'peace');
  arm([-.368,.321,.018],[-.922,-.024,.172],[-.489,-.272,.389],-2.75,'palm');
  arm([.368,.321,.018],[.847,-.074,.142],[1.164,-.338,.212],-2.376,'open');

  for(const s of [-1,1]){
    const leg=vertical([[-1.832,.089,.096],[-1.485,.063,.064],[-1.111,.105,.12],
      [-.902,.118,.126],[-.813,.145,.161],[-.272,.157,.195],[-.18,.152,.17]],
      (y,a,x,z)=>y<-.89?skin(x,y,z):stripes(y,a),64);
    const p=leg.attributes.position;
    for(let i=0;i<p.count;i++) p.setX(i,p.getX(i)+s*(.152+.279*smooth(-.26,-1.823,p.getY(i))));
    parts.push(leg,cyl(.072,.107,.116,12,'#cbd5dd',mat(s*.399,-1.528,0)),
      cyl(.081,.081,.039,16,'#dea638',mat(s*.39,-1.455,0)));
    oval(s*.434,-1.832,.079,.146,.078,.201,skin);
    oval(s*.434,-1.89,.079,.16,.036,.235,'#382727');
    for(const j of [-1,1]) tube('#3a2221',.022,.013,[s*.434+j*.136,-1.864,.079],
      [s*.434+j*.075,-1.773,.123],[s*.434,-1.801,.228]);
  }
  for(let i=-1;i<=1;i++) parts.push(cyl(.367,.361,.107,36,i?'#399e7c':'#62cda7',
    mat(0,-.108+i*.078,0,0,0,.076*i,1,1,.69)));
  oval(.242,-.084,.217,.073,.083,.079,'#2f996e');
  for(const j of [-1,1]) parts.push(box(.096,.42,.061,j>0?'#52b78f':'#278e6c',
    mat(.277+j*.034,-.299,.227,.081,0,.164+j*.088)));
  const geo=merge(parts);
  geo.computeBoundingBox();
  geo.userData.bodyHeight=geo.boundingBox.max.y-geo.boundingBox.min.y;
  geo.userData.beltDepth=.684;
  geo.computeBoundingSphere();
  return geo;
}

// Sawshark, helmsman, captain, six-armed deckhand, eel and ray.
function corsairGeo(rank) {
  if(rank===3) return deckhandGeo();
  const saw=rank===0, blue=rank===1, cap=rank===2, eel=rank===4, ray=rank===5;
  const flesh=col(['#9299ad','#537597','#ab4e39','#dd9178','#a86543','#a6b0af'][rank]);
  const hair='#17161d', bone='#eee2bf', gold='#d69e46', ink='#151523';
  const cloth=['#ffb627','#dbd5ac','#762222','#a6432a','#20222d','#1c2c4b'][rank];
  const skin=(x,y,z)=>flesh.clone().multiplyScalar(.74+.42*noise(x*38+y*17,z*21+y*9));
  const gear=[];
  const g=[], oval=(x,y,z,w,h,d,c,tilt=0,n=12)=>g.push(ball(1,c,mat(x,y,z,0,0,tilt,w,h,d),n));
  const line=(c,r,t,...pts)=>g.push(taper(pts,r,t,c,9,7));
  const upright=(keys,c,n=20)=>solidLoft(keys,n,32,c).rotateX(-Math.PI/2);
  const print=(x,y,z)=>{
    const leaf=Math.sin(x*23+Math.sin(y*21)*2)+Math.sin(y*29+z*18);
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
      if(y<-.345&&!eel) return col(ray?'#1c2c4b':saw?'#384833':ink);
      if(y>.746||a>2.47) return skin(x,y,z);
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
    const sash=saw?'#542c76':ray?'#11182a':'#392528';
    g.push(cyl(.469,.465,.154,32,sash,mat(0,-.28,0,0,0,0,1,1,.78)));
    if(cap||saw) g.push(box(.19,.113,.044,gold,mat(0,-.28,.374)),box(.142,.075,.044,ink,mat(0,-.28,.39)));
    if(ray) line(sash,.065,.03,[.265,-.245,.281],[.383,-.461,.266],[.404,-.764,.18]);
  }
  {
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
  const grin=saw;
  oval(0,1.028,.304,grin?.228:.175,grin?.058:.018,.048,'#392225');
  if(!grin) oval(0,.993,.311,.16,.034,.042,skin);
  if(grin) for(let j=-5;j<=5;j++){
    const x=j*.036;
    line(bone,.022,.013,[x,1.054+x*x,.354-x*x],[x,1.007+x*x,.357-x*x]);
  }
  for(const s of [-1,1]){
    oval(s*.125,1.236,.33,.078,.032,.023,bone,s*.24);
    line(skin,.016,.006,[s*.054,1.197,.33],[s*.143,1.19,.31],[s*.225,1.204,.257]);
    for(let k=0;k<3;k++) line('#512e2c',.011,.002,[s*.251,1.102-k*.042,.21],[s*.296,1.075-k*.042,.109]);
    oval(s*.118,1.238,.35,.025,.028,.011,ink);
    line(skin,.048,.016,[s*.026,1.25,.352],[s*.14,1.304,.318],[s*.25,1.29,.229]);
    line(skin,.055,.008,[s*.254,1.13,.235],[s*.275,1.104,.145],[s*.35,1.24,.04]);
    oval(s*.297,1.107,.076,.029,.052,.029,gold);
    for(let j=0;j<(ray?0:12);j++){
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
    if(!blue) line(cap?'#859155':blue?'#dc7722':cloth,.091,.039,[s*.249,.761,.154],[s*.335,.604,.273],
      [s*.302,.32,.297],[s*.239,-.214,.27]);
    // Sleeves follow the upper arm, with a slightly rolled seam.
    const sleeve=blue?.186:cap?.174:.158;
    line(print,sleeve*1.16,sleeve,[s*.423,.554,0],[s*.575,.509,-.016],[s*.675,.353,-.031]);
    if(cap){
      oval(s*.592,.707,0,.212,.043,.211,gold,-s*.241);
      for(let j=-4;j<=4;j++) line(bone,.021,.015,[s*(.774-.007*j*j),.661,j*.043],[s*(.818-.008*j*j),.505,j*.048]);
      for(let k=0;k<5;k++) oval(s*(.676+.039*k),.425-k*.29,-.011-.034*k,.026,.041,.035,gold);
    }
    if(blue) line(print,.206,.218,[s*.493,.518,0],[s*.681,.259,.012],[s*.792,-.055,.081]);
    if(ray) g.push(fin([.657,.33,1.165,-.303,.914,-.196,.691,-.164],
      .057,'xz','#8c9a9f',mat(0,0,-.053,-Math.PI/2,0,0,s,s,1)));
    {
      const y=.516, r=blue?.121:cap?.145:saw?.12:.132;
      const elbow=[s*(blue?.816:.748),y-.531,-.089];
      const hand=[s*(blue?.818:.731),cap?-.565:-.511,.204];
      const start=[s*.57,y,0];
      // A continuous contour from shoulder to wrist avoids overlapping joint spheres.
      const curve=new THREE.CatmullRomCurve3([V(...start),V(...elbow),V(...hand)]);
      const arm=new THREE.TubeGeometry(curve,24,1,10), points=arm.attributes.position;
      const radii=[1.08,1.044,.993,.721,.828,.647,.48];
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
      const [hx,hy,hz]=hand;
      oval(hx,hy,hz,r*.636,r*.905,r*.455,skin);
      for(let f=-1.5;f<=1.5;f++) {
        const x=hx+f*r*.273;
        line(skin,r*.173,r*.112,[x,hy-r*.43,hz+.037],[x,hy-r*1.31,hz+.084],
          [x,hy-r*1.81,hz+.017]);
      }
      line(skin,r*.26,r*.15,[hx-s*r*.42,hy,hz],[hx-s*r*.86,hy-.08,hz+.078]);
    }
    if(eel) continue;
    const pants=saw?'#384833':ray?cloth:ink;
    // One flowing profile from the hip over the knee and calf to the ankle.
    const leg=upright([[-1.765,.082,.102,.097],[-1.624,.083,.094,.101],
      [-1.46,.098,.115,.077],[-1.303,.121,.139,.057],[-1.17,.112,.121,-.011],
      [-1.072,.133,.146,-.048],[-.986,.128,.157,-.042],[-.764,.164,.189,-.021],
      [-.509,.202,.211,.009],[-.354,.204,.216,0],[-.287,.17,.156,0]],
      (y,a,x,z)=>{
        if(!cap&&(blue||y< -1.108)) return skin(x,y,z);
        const c=col(pants);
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
      -waist*(blue?.047:.113)*smooth(.79,.47,Math.abs(x));
    pos.setX(i,x*width*(1+jaw*(blue?.33:cap?.14:saw?-.13:0)));
    if(y<-.43 && (cap||saw)) pos.setX(i,x*(1+.197*smooth(-.43,-1.68,y)));
    if(saw) pos.setZ(i,z+.088*jaw*smooth(.06,.3,z));
    // Raise the hips relative to the knee and reduce the head-to-body ratio.
    const leg=Math.min(0,y+.36)*(eel?0:blue?.053:saw?.221:.146);
    const head=smooth(.86,1.01,y)*(y-.86)*(cap?.257:blue?.244:.226);
    const neck=smooth(.718,.899,y)*smooth(.61,.32,Math.abs(x));
    pos.setY(i,y+leg-head+neck*(blue?.042:.072));
    // Subtle sternum and paired pectoral relief, shared by the skin and tattoo.
    if(!blue&&z>.2&&y>-.214&&y<.776){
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

// The Lamplighter's skin: the lower jaw moves when he talks (uJ), and his own lure lights his face
function anglerMat() {
  const m = Real.mat(0), base = m.onBeforeCompile; m.uJ = { value: 0 };
  m.onBeforeCompile = (s, r) => {
    base(s, r); s.uniforms.uJ = m.uJ;
    s.vertexShader = 'attribute float aJ; uniform float uJ; varying vec3 vLure;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvLure=(modelViewMatrix*vec4(.03,1.42,1.95,1.)).xyz;\n{ float a=uJ*aJ, y=transformed.y+.08, z=transformed.z-.25; transformed.y=-.08+y*cos(a)-z*sin(a); transformed.z=.25+z*cos(a)+y*sin(a); }');
    s.fragmentShader = 'varying vec3 vLure;\n' + s.fragmentShader.replace('#include <aomap_fragment>', `#include <aomap_fragment>
      { vec3 q=vec3(.03,1.42,1.95)-vR; float d=length(q); q/=max(d,.01); vec3 n=normalize(vRN);
        reflectedLight.directDiffuse+=diffuseColor.rgb*vec3(.7,1.,.9)*(max(dot(n,q)*.8+.2,0.)*7./(.5+d*d))*step(.2,d);
        vec3 wet=normalize(normalize(vLure+vViewPosition)+normalize(vViewPosition)); float eye=step(vM.x,.01); // he is wet, and his eyes catch the light
        reflectedLight.directDiffuse+=vec3(.7,1.,.9)*pow(max(dot(normal,wet),0.),mix(26.,90.,eye))*mix(.09,.9,eye)*step(.2,d); }`);
  };
  const key = m.customProgramCacheKey; m.customProgramCacheKey = () => key() + 'lamplighter'; return m;
}
const GANGSTER = {
  corsair: corsairGeo,
  dogfish(c) { // spiny dogfish: slate back, pale spots, a spine before each dorsal fin
    const keys = [[-2.75, .05, .07, .1], [-2.2, .11, .12, .07], [-1.3, .25, .28, .02], [-.3, .45, .5], [.6, .54, .55], [1.3, .47, .42, .02], [1.85, .33, .25, .07], [2.25, .16, .11, .1], [2.42, .05, .035, .11]], t = col('#4c514f'), m = col('#7d8079'), w = col('#cfcdc2'), f = '#474c4a', { as, foil, pair, eye, body } = Real;
    const g = [as(M_HIDE, body(keys, 130, 48, (z, a) => { const cell = [Math.round(z * 4.2), Math.round(a * 4.5)], d = Math.hypot(z * 4.2 - cell[0] - (hash2(...cell) - .5) * .5, a * 4.5 - cell[1] - (hash2(cell[1], cell[0]) - .5) * .5), C = t.clone().lerp(m, smooth(.7, 1.5, a)).lerp(w, smooth(1.6, 2, a)); if (d < .16 && a < 1.5 && a > .3 && hash2(cell[0], cell[1] + 9) > .45) C.lerp(w, .7); const k = (1.5 - z) / .1; return k > -.3 && k < 4.6 && a > .95 && a < 1.95 && Math.abs(k - Math.round(k)) < .2 ? C.multiplyScalar(.3) : C; },
      (p, z, a) => { const k = (1.5 - z) / .1; if (k > -.4 && k < 4.5) p[0] *= 1 - .06 * Math.exp(-(((k - Math.round(k)) / .2) ** 2)) * smooth(.8, 1, a) * smooth(2.1, 1.9, a); const mouth = Math.exp(-(((z - 1.78 + Math.abs(p[0]) * .7) / .05) ** 2)) * smooth(2.1, 2.4, a); p[1] += mouth * .07; }))];
    g.push(as(M_HIDE, foil({ a: [0, .48, .6], b: [0, .44, -.1], c: [0, 1.15, -.15], d: [0, 1, -.35], bow: [0, .12, .12], cut: [0, -.1, .2], th: .045, colour: f }), foil({ a: [0, .24, -1.15], b: [0, .18, -1.6], c: [0, .62, -1.7], d: [0, .5, -1.85], bow: [0, .06, .08], cut: [0, -.08, .12], th: .035, colour: f }), foil({ a: [0, .14, -2.3], b: [0, .03, -2.75], c: [0, 1.05, -3.35], d: [0, .85, -3.45], bow: [0, .02, .12], cut: [0, -.12, .18], th: .04, colour: f }), foil({ a: [0, .05, -2.7], b: [0, -.02, -2.3], c: [0, -.48, -2.95], d: [0, -.5, -2.8], cut: [0, -.06, .1], bow: [0, .05, .12], th: .035, colour: f }), pair({ a: [.42, -.2, 1.05], b: [.4, -.26, .5], c: [1.45, -.62, .15], d: [1.2, -.6, -.1], bow: [.15, .02, .16], cut: [.05, 0, .18], th: .045, colour: f }), pair({ a: [.2, -.24, -.95], b: [.16, -.24, -1.35], c: [.5, -.42, -1.4], d: [.4, -.4, -1.5], th: .03, colour: f })));
    g.push(as(M_SMOOTH, Real.thorns([[[0, .5, .66], [0, 1, .3], .035], [[0, .24, -1.1], [0, .56, -1.36], .028]], '#d8d2c0')));
    for (const s of [-1, 1]) g.push(eye(s * .25, .13, 1.88, .075, '#7f9a5a', '#3c403e', [s, .12, .2], 1)); return Real.weld([g, Real.band(.98, .55, .53, .01, c)]);
  },
  urchin(c) { // long-spined sea urchin. The five teeth are at the front
    const L = [], short = [], tip = col(c).multiplyScalar(.75); for (let i = 0; i < 210; i++) { const y = 1 - (i + .5) / 210 * 2, q = Math.sqrt(1 - y * y), a = i * 2.39996, d = V(Math.sin(a) * q, y, Math.cos(a) * q); if (d.z > .86) continue; const j = V(hash2(i, 1) - .5, hash2(i, 2) - .5, hash2(i, 3) - .5), e = d.clone().addScaledVector(j, .55).normalize(), long = i % 3 === 0 ? .45 : .75 + hash2(i, 4) * .5; L.push([d.clone().multiplyScalar(.74).toArray(), d.clone().multiplyScalar(.74).addScaledVector(e, long).toArray(), .026]); }
    const g = [Real.as([1, 0, 0, .1], paint(new THREE.SphereGeometry(.78, 46, 32), (x, y, z) => col('#1c1220').lerp(col('#4a2b40'), .8 * smooth(.3, .9, Math.abs(Math.sin(Math.atan2(x, y) * 2.5)))).lerp(col('#6b4650'), smooth(.6, .76, z)))), Real.as([.4, 0, 0, 0], Real.thorns(L, '#150d1b', tip, 5))];
    g.push(Real.as(M_HIDE, paint(new THREE.TorusGeometry(.27, .09, 12, 34), '#7a4c4e', mat(0, 0, .76)), paint(new THREE.SphereGeometry(.25, 20, 12), '#1a0a0c', mat(0, 0, .7, 0, 0, 0, 1, 1, .4)))); for (let i = 0; i < 5; i++) { const a = i * TAU / 5, x = Math.sin(a), y = Math.cos(a); g.push(Real.as(M_SMOOTH, taper([[x * .25, y * .25, .72], [x * .17, y * .17, .9], [x * .03, y * .03, .97]], .062, .014, '#cfc5a8', 8, 7))); }
    for (let i = 0; i < 46; i++) { const a = i * 2.4, r = .36 + hash2(i, 7) * .36, x = Math.sin(a) * r, y = Math.cos(a) * r, z = Math.sqrt(Math.max(.6 - r * r, 0)), l = .2 + hash2(i, 8) * .25; g.push(Real.as(M_HIDE, taper([[x, y, z], [x * 1.2, y * 1.2 - .03, z + l * .6], [x * 1.25 + .05, y * 1.3 - .1, z + l]], .014, .011, '#8e5a63', 6, 5), ball(.022, '#b98a86', mat(x * 1.25 + .05, y * 1.3 - .1, z + l), 7))); } return Real.weld(g);
  },
  puffer(c) { // porcupinefish, half blown up
    const { egg, rod, pair } = Sculpt, { as, foil, clay, eye } = Real, tan = col('#8a6a34').lerp(col(c).multiplyScalar(.6), .35), dark = col('#33230f'), pale = col('#d3c8a6');
    const skin = (x, y, z) => { const n = noise(x * 2.3 + 20, z * 2.3 + y * 1.5 + 20), C = tan.clone().lerp(dark, .8 * smooth(.56, .68, n) + .25 * smooth(.6, .7, noise(x * 9 + 9, z * 9 + y * 7))); return C.lerp(pale, smooth(-.05, -.42, y)); };
    const g = [as(M_HIDE, clay([egg([0, 0, -.6], [8.8, 8.2, 9.2], 2), egg([0, 1, 6.2], [5.6, 4.4, 4.2], 3), ...pair(egg([4.7, 2.7, 5.9], [1.9, 2.1, 2.1], 1.6)), rod([0, .5, -8], [0, .5, -13], 3, 1.5, 4), egg([0, -.2, 9.9], [2.5, 1.9, 1.5], 1.5), { ...egg([0, -.2, 11.3], [1.5, .75, 1.3], .5), cut: 1 }], .5, skin))];
    g.push(as(M_SMOOTH, ball(1, '#d8cfb4', mat(0, .035, 1.03, 0, 0, 0, .14, .055, .09), 14), ball(1, '#c9bf9f', mat(0, -.075, 1.02, 0, 0, 0, .135, .05, .09), 14)), as(M_HIDE, foil({ a: [0, .15, -1.15], b: [0, -.05, -1.15], c: [0, .42, -1.85], d: [0, -.32, -1.85], cut: [0, 0, -.12], th: .03, colour: '#a08850', edge: '#5b4a25', rays: 8 }), foil({ a: [0, .66, -.68], b: [0, .4, -.95], c: [0, 1, -1.15], d: [0, .66, -1.3], bow: [0, .1, 0], th: .025, colour: '#a08850', edge: '#5b4a25', rays: 7 }), Real.pair({ a: [.84, .16, .22], b: [.84, -.28, .12], c: [1.42, .3, -.3], d: [1.3, -.45, -.35], bow: [.08, .1, .1], cut: [.1, -.1, 0], th: .025, colour: '#a08850', edge: '#5b4a25', rays: 10, wave: .03 })));
    for (const s of [-1, 1]) g.push(eye(s * .56, .29, .68, .17, '#a98a3c', '#6d532a', [s, .1, .55])); const L = []; for (let i = 0; i < 190; i++) { const y = 1 - (i + .5) / 190 * 2, q = Math.sqrt(1 - y * y), a = i * 2.39996, d = [Math.sin(a) * q, y, Math.cos(a) * q]; if (d[2] > .68 || d[2] < -.86 || Math.abs(d[0]) > .9 && Math.abs(d[1]) < .35) continue; const p = [d[0] * .86, d[1] * .8, d[2] * .9 - .06]; L.push([p, [p[0] + d[0] * .24, p[1] + d[1] * .24, p[2] + d[2] * .2 - .11], .03]); } g.push(as(M_SMOOTH, Real.thorns(L, '#8c7443', '#e5dcc0'))); return Real.weld(g);
  },
  bluering(c) { // blue-ringed octopus
    const { egg, rod, pair } = Sculpt, { as, clay, eye } = Real, sand = col('#9c7436'), brown = col('#53371a'), pale = col('#c9ae7c'), ring = col(c).lerp(col('#0a6cff'), .8).multiplyScalar(.95), skin = (x, y, z) => sand.clone().lerp(brown, .85 * smooth(.45, .7, noise(x * 4 + 9, z * 4 + y * 3 + 9))).lerp(pale, .5 * smooth(.6, .8, noise(x * 9, y * 9 + z * 5)));
    const g = [as([1, 0, 0, .05], clay([egg([0, 6.8, -4.2], [6, 7.6, 6.4], 2), egg([0, .8, 1], [4.6, 3.7, 4.2], 3.5), ...pair(egg([3.3, 3, 2.4], [1.7, 1.8, 1.7], 1.3)), rod([2.4, -.4, 3.2], [3.3, -.9, 5.2], 1, .75, .9), ...[...Array(8)].map((_, i) => { const a = (i + .5) / 8 * TAU; return rod([Math.sin(a) * 2, -1.4, Math.cos(a) * 2 + .3], [Math.sin(a) * 5, -3.2, Math.cos(a) * 4.6], 1.9, 1.5, 1.5); })], .46, skin))];
    const M = V(0, .68, -.42), R = [.6, .76, .64], hoop = (x, y, z, n, r) => g.push(as(M_SMOOTH, paint(new THREE.TorusGeometry(r, .017, 5, 14), ring, new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromUnitVectors(V(0, 0, 1), n), V(1, 1, .4))), paint(new THREE.CircleGeometry(r * .8, 10), '#4d3115', new THREE.Matrix4().compose(V(x, y, z).addScaledVector(n, .006), new THREE.Quaternion().setFromUnitVectors(V(0, 0, 1), n), V(1, 1, 1)))));
    for (let i = 0; i < 26; i++) { const y = 1 - (i + .5) / 26 * 1.5, q = Math.sqrt(1 - y * y), a = i * 2.39996 + .4, d = V(Math.sin(a) * q, y, Math.cos(a) * q), n = V(d.x / R[0], d.y / R[1], d.z / R[2]).normalize(); if (d.z > .55 && y < .2) continue; hoop(M.x + d.x * R[0] * 1.005, M.y + d.y * R[1] * 1.005, M.z + d.z * R[2] * 1.005, n, .07 + hash2(i, 5) * .035); }
    for (let i = 0; i < 8; i++) { const a = (i + .5) / 8 * TAU, x = Math.sin(a), z = Math.cos(a), w = hash2(i, 3), pts = [[x * .46, -.3, z * .42], [x * .85, -.5, z * .7 - .15], [x * 1.1, -.8 + w * .2, z * .85 - .6], [x * (1.05 + w * .3), -1.05 + w * .5, z * .7 - 1.15], [x * (.8 + w * .5), -.85 + w * .5, z * .5 - 1.6], [x * .8, -.65 + w * .4, z * .5 - 1.75]]; g.push(as([1, 0, 0, .05], taper(pts, .165, .012, (px, py, pz) => skin(px, py, pz), 26, 10)));
      const C = new THREE.CatmullRomCurve3(pts.map(p => V(...p))); for (let k = 1; k < 11; k++) { const u = k / 12, p = C.getPointAt(u), r = lerp(.165, .012, u), t = C.getTangentAt(u), o = V(0, 1, 0).addScaledVector(t, -t.y).normalize(), sd = V().crossVectors(t, o); if (k < 8 && k % 2) hoop(p.x + o.x * r, p.y + o.y * r, p.z + o.z * r, o, r * .5); if (k % 2 || k < 5) for (const s of [-1, 1]) g.push(as(M_HIDE, ball(r * .3, pale, mat(p.x - o.x * r * .9 + sd.x * s * r * .4, p.y - o.y * r * .9 + sd.y * s * r * .4, p.z - o.z * r * .9 + sd.z * s * r * .4), 6))); } }
    for (const s of [-1, 1]) g.push(eye(s * .43, .33, .32, .1, '#b99036', '#7a5a2a', [s, .25, .6], .45)); return Real.weld(g);
  },
  flounder(c) { // both eyes on the same side of the face, as nature intended
    const { as, eye, body, foil } = Real, keys = [[-1.75, .1, .07], [-1.35, .3, .1], [-.5, .98, .19], [.4, 1.12, .23], [1.1, .74, .2], [1.6, .28, .12], [1.72, .1, .05]], a1 = col('#8a7350'), a2 = col('#4c3c26'), a3 = col('#b9a67e'), top = (x, z) => a1.clone().lerp(a2, .85 * smooth(.5, .68, noise(x * 3 + 9, z * 3 + 9))).lerp(a3, .8 * smooth(.66, .76, noise(x * 7 + 30, z * 7 + 9)));
    const g = [as([1, 0, 0, .035], body(keys, 80, 56, (z, a, x) => top(x, z).lerp(col('#8f8266'), smooth(1.62, 2.1, a)), (p, z, a) => { if (a < 1.3) p[1] += .05 * Math.exp(-((p[0] / .05) ** 2)) * smooth(1.2, .6, z); const gill = Math.exp(-(((z - .82 + p[0] * p[0] * .5) / .035) ** 2)) * smooth(1.5, 1.2, a); p[1] -= gill * .035; }))];
    for (const s of [-1, 1]) g.push(as(M_HIDE, face(Real.grid(70, 10, (u, v) => { const z = lerp(1.2, -1.45, u), w = Real.sect(keys, z)[0], r = Math.abs(Math.sin(u * 105)), out = (.1 + .36 * Math.sin(Math.PI * u ** .8)) * v; return [s * (w * .97 + out), Math.sin(u * 16) * .06 * v + (r - .5) * .012, z - v * .16]; }, (u, v, x, y, z) => top(x, z).multiplyScalar((.65 + .35 * Math.abs(Math.sin(u * 105))) * (1 - v * .25))), (p, n) => n[1])), as(M_HIDE, face(Real.grid(70, 4, (u, v) => { const z = lerp(1.2, -1.45, u), w = Real.sect(keys, z)[0], out = (.1 + .36 * Math.sin(Math.PI * u ** .8)) * v; return [s * (w * .97 + out), Math.sin(u * 16) * .06 * v - .016, z - v * .16]; }, () => col('#7d7158')), (p, n) => -n[1])));
    g.push(as(M_HIDE, foil({ a: [.14, 0, -1.6], b: [-.14, 0, -1.6], c: [.5, .02, -2.3], d: [-.5, .02, -2.3], cut: [-.08, 0, 0], bow: [.08, 0, 0], th: .03, colour: a1, edge: a2, rays: 11 }), taper([[-.2, .05, 1.5], [-.06, .07, 1.68], [.08, .06, 1.66]], .013, .006, '#1d140c', 14, 6)));
    g.push(as(M_HIDE, ball(1, '#5f4c30', mat(.36, .19, 1.1, 0, 0, 0, .13, .1, .14), 18), ball(1, '#5f4c30', mat(.04, .19, 1.3, 0, 0, 0, .11, .09, .12), 18)), eye(.38, .25, 1.13, .07, '#a58a3e', '#5f4c30', [.9, .55, .5], .6), eye(.04, .24, 1.335, .06, '#a58a3e', '#5f4c30', [-.3, .6, .9], .6)); return Real.weld([g, Real.band(-1.3, .36, .135, 0, c, .11)]);
  },
  hermit(c) { // a hermit crab living in a rusty food drum
    const { as, clay, thorns, eye } = Real, { rod, egg, pair } = Sculpt, a = col('#8e3a1c'), b = col('#c26a3a'), d = col('#4b190d'), label = col(c).multiplyScalar(.45), m = mat(0, .32, -.7, -.22), g = [];
    const skin = (x, y, z) => a.clone().lerp(b, smooth(.5, .75, noise(x * 6 + 9, z * 6 + y * 5 + 9))).lerp(d, .8 * smooth(.6, .75, noise(x * 11, z * 11 + y * 9 + 5)));
    g.push(as(M_RUSTY, Real.grid(70, 40, (u, v) => { const q = v * TAU, z = lerp(.98, -.98, u), dent = .14 * Math.exp(-(((q - 1.1) / .5) ** 2) - (((z + .3) / .35) ** 2)) + .1 * Math.exp(-(((q - 4.6) / .4) ** 2) - (((z - .35) / .3) ** 2)), r = .88 + .016 * Math.sin(u * 84) + (u < .025 || u > .975 ? .035 : 0) - dent; return [Math.sin(q) * r, Math.cos(q) * r, z]; }, (u, v, x, y, z) => Math.abs(z) < .62 && noise(x * 3 + 40, z * 3 + y * 3 + 9) < .66 ? Math.abs(z) < .1 ? col('#a89f86') : label : col('#7c8285'), true).applyMatrix4(m), cyl(.86, .86, .03, 40, '#6e7477', m.clone().multiply(mat(0, 0, -.94, Math.PI / 2)))), as(M_RUSTY, paint(new THREE.CylinderGeometry(.84, .84, 1.86, 40, 1, true), '#15100c', m.clone().multiply(mat(0, 0, 0, Math.PI / 2))).applyMatrix4(mat())));
    { const inner = g[g.length - 1][0], p = inner.attributes.position, n = inner.attributes.normal; for (let i = 0; i < p.count; i += 3) { const q = p.getX(i), y = p.getY(i), z = p.getZ(i); p.setXYZ(i, p.getX(i + 1), p.getY(i + 1), p.getZ(i + 1)); p.setXYZ(i + 1, q, y, z); } for (let i = 0; i < n.count; i++) n.setXYZ(i, -n.getX(i), -n.getY(i), -n.getZ(i)); }
    const legs = [0, 1, 2].flatMap(i => pair(rod([3.6, -2, 4.6 - i * 2.4], [8.6, -1 - i * .3, 6 - i * 3.6], 1.1, .8, .7)).concat(pair(rod([8.6, -1 - i * .3, 6 - i * 3.6], [10.6, -6, 7.4 - i * 4.4], .85, .5, .5)), pair(rod([10.6, -6, 7.4 - i * 4.4], [10.2, -9.6, 8.6 - i * 4.8], .55, .12, .4)))), claw = (s, k, x, y, z) => [rod([s * 3, -1.5, 5], [s * (x + .8), y - 1.2, z - 3.4 * k], 1.3, 1.6 * k, 1), egg([s * x, y, z], [2.5 * k, 2.1 * k, 3.6 * k], 1.3), rod([s * (x + .9 * k), y - .3, z + 2 * k], [s * (x + .1), y - .1, z + 6.9 * k], 1.3 * k, .3, 1.2), rod([s * (x - 1.4 * k), y + .3, z + 1.8 * k], [s * (x - 1.7 * k), y + .3, z + 4.6 * k], .9 * k, .75 * k, .7), rod([s * (x - 1.7 * k), y + .3, z + 4.6 * k], [s * (x - .2 * k), y + .1, z + 6.9 * k], .75 * k, .25, .6), ...[0, 1, 2].map(i => egg([s * (x + .1 * k), y - .2, z + (3.4 + i * 1.1) * k], [.45 * k, .4 * k, .5 * k], .3))];
    g.push(as([1, 0, 0, .07], clay([egg([0, -.5, 3], [4.6, 3.3, 5], 2), ...pair(egg([1.2, -2, 7.4], [.9, 1.5, 1.1], .6)), ...legs, ...claw(1, 1.15, 6.4, -1.2, 13), ...claw(-1, .8, 5.6, -2, 12)], .42, skin))); const L = []; for (let i = 0; i < 60; i++) { const k = hash2(i, 1), q = hash2(i, 2) * TAU, s = i % 3 ? 1 : -1, r = s > 0 ? [.64, -.12, 1.3, .27] : [.56, -.2, 1.2, .19], n = [Math.sin(q), Math.abs(Math.cos(q)) * .8, (k - .5) * 1.5]; L.push([[s * r[0] + n[0] * r[3], r[1] + n[1] * r[3], r[2] + n[2] * r[3] * 1.3], [s * r[0] + n[0] * r[3] * 1.3, r[1] + n[1] * r[3] * 1.35, r[2] + n[2] * r[3] * 1.4 + .03], .022]); } g.push(as(M_SMOOTH, thorns(L, '#c98a5c', '#3a150b')));
    for (const s of [-1, 1]) g.push(as(M_HIDE, taper([[s * .14, .12, .74], [s * .19, .3, .86], [s * .22, .44, .94]], .05, .042, '#a8552f', 8, 9), taper([[s * .1, .02, .84], [s * .4, .5, 1.5], [s * .95, .75, 1.9]], .018, .004, '#8e3a1c', 16, 5), taper([[s * .06, .05, .85], [s * .1, .28, 1.1], [s * .14, .3, 1.25]], .016, .006, '#c26a3a', 8, 5)), eye(s * .222, .46, .95, .062, '#3a4a30', '#8e3a1c', [s * .35, .3, 1])); return Real.weld(g);
  },
  eel(c) { // moray eel, jaws open
    const { rod, egg } = Sculpt, { as, body, clay, eye } = Real, k = col('#3a3a20'), b = col('#7c7440'), d = col('#17170d'), skin = (x, y, z) => k.clone().lerp(b, smooth(.42, .62, noise(z * 4 + 30, y * 5 + Math.abs(x) * 4 + 9))).lerp(d, .8 * smooth(.6, .7, noise(z * 9 + 60, y * 10 + Math.abs(x) * 9))), mouth = col('#8d5a50');
    const g = [as(M_HIDE, body([[-5, .03, .08], [-4, .12, .26], [-2.5, .25, .42], [-.8, .36, .5], [.5, .42, .55], [1.05, .38, .5], [1.35, .3, .4]], 110, 36, (z, a, x, y) => skin(x, y, z)))];
    g.push(as(M_HIDE, clay([rod([0, .3, 9], [0, .9, 15], 4.1, 2.9, 2), egg([0, 1.9, 14.5], [2.5, 2.3, 3.4], 2), rod([0, 1.5, 16], [0, 1.5, 23.4], 2.2, 1.05, 1.6), rod([0, -1.2, 14], [0, -2.9, 21.8], 1.8, .85, 1.2), { ...rod([0, -.2, 17.6], [0, -.7, 25], .75, 1.15, .7), cut: 1 }], .36, (x, y, z, nx, ny) => y > -.2 && y < .07 && z > 1.55 && (ny < -.45 && y > -.08 || ny > .45 && y < .02) ? mouth : skin(x, y, z))));
    const T = []; for (let i = 0; i < 8; i++) for (const s of [-1, 1]) { const z = 2.38 - i * .085, w = .035 + i * .016; T.push([[s * w, .075, z], [s * w * .85, -.03 - (i % 3 ? 0 : .03), z - .03], .017], [[s * w * .9, -.2 + i * .012, z - .13], [s * w * .8, -.1 + i * .012, z - .16], .015]); } for (let i = 0; i < 3; i++) T.push([[0, .07, 2.3 - i * .12], [0, -.06, 2.26 - i * .12], .018]); g.push(as(M_SMOOTH, Real.thorns(T, '#e8e2cc', '#f6f2e4')));
    g.push(as(M_HIDE, ...[0, 1].map(q => face(Real.grid(90, 6, (u, v) => { const z = lerp(.9, -4.95, u), h = Real.sect([[-5, .03, .08], [-4, .12, .26], [-2.5, .25, .42], [-.8, .36, .5], [.5, .42, .55], [1.05, .38, .5]], z)[1]; return [Math.sin(z * 5) * .035 * v + (q ? .012 : -.012) * (1 - v), h * .95 + v * (.34 * Math.sin(Math.PI * Math.min(u * 1.1 + .06, 1)) ** .5 + .02), z - v * .12]; }, (u, v, x, y, z) => skin(x, y, z).lerp(col('#b8b070'), smooth(.8, 1, v) * .8)), (p, n) => q ? n[0] : -n[0]))));
    for (const s of [-1, 1]) g.push(eye(s * .175, .3, 1.84, .062, '#c9c8b0', '#3a3a20', [s, .2, .45]), as(M_HIDE, taper([[s * .05, .2, 2.35], [s * .06, .24, 2.44]], .018, .014, '#8a7f45', 4, 7)), as(M_SMOOTH, ball(.06, '#0d0c08', mat(s * .385, 0, .92, 0, 0, 0, .4, 1, .8), 10))); return Real.weld([g, Real.band(.55, .44, .57, 0, c, .12)]);
  },
  seahorse(c) { // a bony-plated seahorse
    const { egg, rod, pair } = Sculpt, { as, hose, clay, foil, eye } = Real, s1 = col('#8f6230'), s2 = col('#4d2e14'), s3 = col('#c79c5c'), path = [[1.15, -.1], [.9, -.3], [.5, -.22], [.05, .02], [-.45, 0], [-.95, -.18]], skin = (x, y, z) => s1.clone().lerp(s2, .8 * smooth(.48, .68, noise(y * 4 + 9, z * 5 + Math.abs(x) * 4 + 9))).lerp(s3, .6 * smooth(.62, .74, noise(y * 9, z * 9 + Math.abs(x) * 8)));
    for (let i = 0; i <= 15; i++) { const a = i * .42, r = .5 - i * .027; path.push([-1.25 - r * Math.sin(a) * .95, .32 - r * Math.cos(a)]); } const N = 46;
    const g = [as([1, 0, 0, 0], hose(path, (u, a) => { const f = u * N, ring = Math.exp(-(((f - Math.round(f)) / .2) ** 2)), base = u < .36 ? lerp(.17, .37, Math.sin(clamp(u / .36, 0, 1) * Math.PI) ** .8) : lerp(.17, .025, (u - .36) / .64), ridge = Math.abs(Math.cos(a * 3.5)) ** 3; return base * (.9 + .1 * ring + (.07 + .16 * ring) * ridge); }, (u, v, x, y, z) => skin(x, y, z).multiplyScalar(.72 + .4 * Math.exp(-(((u * N - Math.round(u * N)) / .25) ** 2))), N * 6, 42))];
    g.push(as([1, 0, 0, .05], clay([rod([0, 11, -1.2], [0, 12.8, .6], 1.9, 2.3, 1.5), egg([0, 13, 1.4], [2.1, 2.5, 3], 1.5), rod([0, 12.4, 3.4], [0, 11, 9.6], 1.15, .72, 1.4), egg([0, 10.9, 9.9], [.85, 1.15, .7], .6), ...pair(egg([1.7, 13.4, 1.9], [.8, .9, .9], .6)), rod([0, 15, .2], [0, 17.4, -.8], 1, .7, .9), ...[0, 1, 2, 3, 4].map(i => rod([0, 17, -.8], [Math.sin(i * 1.256) * 1.1, 18.4, -.9 + Math.cos(i * 1.256) * 1.1], .5, .2, .4))], .34, skin)));
    const L = []; for (let i = 0; i < 9; i++) { const y = 1.05 - i * .16; for (const s of [-1, 1]) L.push([[s * .24, y, -.1], [s * (.44 + .05 * (i % 2)), y + .03, -.14], .03]); } g.push(as(M_HIDE, Real.thorns(L, '#6b4520', '#c79c5c'), foil({ a: [0, .3, -.36], b: [0, -.32, -.24], c: [0, .5, -.88], d: [0, -.28, -.8], bow: [0, .05, 0], cut: [0, 0, 0], th: .02, colour: '#a87b42', edge: '#d9b878', rays: 14, wave: .05 }), Real.pair({ a: [.2, 1.2, -.12], b: [.19, .98, -.16], c: [.42, 1.32, -.42], d: [.4, .96, -.45], th: .015, colour: '#a87b42', edge: '#d9b878', rays: 7 })));
    for (const s of [-1, 1]) g.push(eye(s * .225, 1.35, .22, .075, '#b88b2e', '#5a3818', [s, .05, .4])); const B = Real.band(0, .33, .33, 0, c, .1); for (const q of B) q.applyMatrix4(mat(0, .78, -.27, -Math.PI / 2)); return Real.weld([g, B]);
  },
  // A humpback anglerfish: loose near-black skin, a bear trap of glassy teeth and clouded eyes. cell sets how fine the skin is
  angler(c, cell = .52) {
    const { egg, rod, pair } = Sculpt, { as, clay, foil, eye } = Real, cut = o => ({ ...o, cut: 1 }), k = col('#2b2420'), b = col('#54463c'), pale = col('#6f6257'), gum = col('#4b2a28'), gut = col('#1a0b0c'), light = col(c).lerp(col('#d8fff2'), .45), lower = g => { for (const q of [g].flat(9)) q.userData.low = 1; return g; };
    // the two jaws, as curves from corner to corner (t = -1..1), in tenths of a metre
    const up = t => { const a = Math.abs(t); return [Math.sin(t * 1.5) * 6.3, 2.9 - a ** 2.2 * 3.1, 9 - a ** 1.9 * 5.6]; }, low = t => { const a = Math.abs(t); return [Math.sin(t * 1.5) * 6.7, -5 + a ** 2.4 * 4.2, 11.4 - a ** 2 * 8.2]; }, jaw = (f, r, q = 1) => [...Array(8)].map((_, i) => rod(f(i / 4 - 1), f((i + 1) / 4 - 1), r, r, q));
    const skin = (x, y, z, nx, ny, nz) => {
      const X = x * 10, Y = y * 10, Z = z * 10, t = clamp(Math.asin(clamp(X / 6.6, -1, 1)) / 1.5, -1, 1), U = up(t), W = low(t), mouth = Math.abs(X) < 6.2 && Y < U[1] - .1 && Y > W[1] + .2 && Z < Math.max(U[2], W[2]) + .6 && Z > -1, edge = Math.min(Math.hypot(Y - U[1], Z - U[2]), Math.hypot(Y - W[1], Z - W[2]));
      const q = k.clone().lerp(b, smooth(.42, .78, fbm(x * 3.3 + 9, z * 3.3 + y * 3 + 9))).lerp(pale, .26 * smooth(.7, .86, noise(x * 13 + 4 + y * 5, z * 11 + y * 9)) + .16 * smooth(-.2, -.9, ny || 0)); if (mouth) q.lerp(gut, .92).lerp(gum, .8 * smooth(3, .8, edge)); else q.lerp(gum, .35 * smooth(1.7, .7, edge));
      // rows of pale pores that feel the water move
      for (const [h, f] of [[3.9, 1.4], [-3, 2.1]]) { const d = Math.abs(Y - h - Math.sin(Z * .35 + f) * .9); if (!mouth && d < .32 && Math.sin(Z * 4.2) > .35 && Z < 7) q.lerp(pale, .7); } return q;
    };
    const folds = [], lumps = []; for (let i = 0; i < 7; i++) { const z = 3.4 - i * 1.55, r = 7.7 - i * .32, p = a => [Math.sin(a) * r, 1 - Math.cos(a) * (8.4 - i * .25), z - Math.cos(a) * 1.4]; for (let j = -2; j < 3; j++) folds.push(rod(p((j - .5) * .5), p((j + .5) * .5), .5, .5, .8)); } // slack skin under the throat and belly
    for (let i = 0; i < 32; i++) { const y = .92 - i * .049, a = i * 2.39996, q = Math.sqrt(Math.max(1 - y * y, 0)), r = .22 + .42 * hash2(i, 3) ** 2; const e = egg([Math.sin(a) * q * 8.1, 1.4 + y * 8.3, -2 + Math.cos(a) * q * 10], [r, r, r], .6); if (e.c[2] < 5.5) lumps.push(e); }
    const S = [egg([0, 1.4, -2], [7.9, 8.2, 10], 2), egg([0, 5, 3.6], [5.6, 4.2, 4.8], 3), egg([0, -4.6, 1.5], [6.8, 4.4, 7.4], 2.5), rod([0, 1, -9], [0, .8, -16], 4, 1.9, 4), ...jaw(up, .8), ...pair(rod([6.5, 1.6, .5], [6.9, -3.4, 2.6], 1.5, 1.5, 2)), ...pair(rod([2.1, 6.6, 4.6], [4.6, 5.4, 6.3], .95, .8, 1.6)), ...pair(rod([4.6, 5.4, 6.3], [5.2, 6.4, 6.7], .6, .18, .5)), ...pair(rod([1.2, 8, 2], [1.4, 9.3, -4], .6, .5, 1.6)), ...folds, ...lumps,
      cut(egg([0, -1, 8.4], [6, 4.7, 9], 1)), ...jaw(low, 1.05), egg([0, -6.1, 10.6], [1.5, 1, 1.2], 1.4), ...pair(cut(egg([5, 4.1, 6.9], [.95, .95, .9], .7))), ...pair(cut(egg([7.6, -1.6, -3.2], [1.1, 1.5, .5], .6))), rod([0, -4.9, 2], [0, -4.3, 7.4], 2, 1.2, 1.2)];
    const g = [as([1, 0, 0, .045], clay(S, cell, skin))], fin = '#241c18', web = '#5a4a40', n = cell < .4 ? 7 : 5;
    // teeth: every one a different length, leaning inwards, a few snapped off
    const fang = (f, t, l, h, s, row) => { const p = f(t), d = [Math.sin(t * 9 + h * 40) * .22 * l, s * l, (h - .8) * .5 * l], w = .5 + row * .9, x = p[0] * (1 - w * .09), z = p[2] - w * .55, r = .1 + l * .05, y = p[1] + s * .3; return spike([[x, y, z], [x + d[0] * .4 - p[0] * .02 * l, y + d[1] * .5, z + d[2] * .2 + .1 * l], [x + d[0] - p[0] * .07 * l, y + d[1], z + d[2]]].map(q => q.map(v => v / 10)), r / 10, '#4a4234', h > .86 ? '#6d6452' : '#bfb9a4', n); };
    for (let i = 0; i < 25; i++) { const h = hash2(i, 7), t = (i / 24 * 2 - 1) * .84 + (h - .5) * .05, mid = 1 - Math.abs(t) * .55; g.push(as(M_SMOOTH, lower(fang(low, t, (i % 3 ? 1 + h * 1.5 : 3 + h * 2.2) * mid * (h > .9 ? .35 : 1), h, 1, i % 3 ? 0 : 1)))); if (i % 8 !== 3) g.push(as(M_SMOOTH, fang(up, t * .94, (i % 4 ? .8 + h * 1.1 : 2.2 + h * 1.9) * mid, 1 - h, -1, i % 4 ? 0 : 1))); }
    // the fishing rod grows out of the brow: two joints, and a lump of living light with skin half closed over it
    g.push(as(M_HIDE, taper([[0, .82, .46], [0, 1.18, .5], [0, 1.52, .78]], .062, .034, fin, 20, 9), taper([[0, 1.5, .76], [.015, 1.72, 1.08], [.03, 1.74, 1.5], [.03, 1.58, 1.82]], .036, .02, fin, 26, 8), ball(1, fin, mat(0, 1.51, .77, 0, 0, 0, .05), 10)));
    const E = [.03, 1.47, 1.86], bulb = new THREE.SphereGeometry(1, 30, 22); { const p = bulb.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), r = 1 + .16 * (noise(x * 2.2 + 5, z * 2.2 + y * 2 + 5) - .5) + .12 * Math.max(y, 0); p.setXYZ(i, x * r * .088, y * r * .12, z * r * .088); } bulb.computeVertexNormals(); }
    g.push(as(M_SMOOTH, paint(bulb, (X, Y, Z) => { const x = X - E[0], y = Y - E[1], z = Z - E[2], v = smooth(.045, -.03, y + (noise(x * 50 + 9, z * 50 + 9) - .5) * .05), veins = .72 + .28 * noise(x * 90 + 3, y * 70 + z * 90); return col('#2c211d').lerp(light.clone().multiplyScalar(1.55 * veins), v); }, mat(...E))));
    g.push(as(M_HIDE, [...Array(9)].map((_, i) => { const a = i * 2.4, l = .1 + .16 * hash2(i, 2), q = .05 + .05 * hash2(i, 5); return taper([[E[0] + Math.sin(a) * .05, E[1] - .07, E[2] + Math.cos(a) * .05], [E[0] + Math.sin(a) * q * 1.5, E[1] - .13 - l * .4, E[2] + Math.cos(a) * q * 1.5], [E[0] + Math.sin(a + .7) * q * 1.3, E[1] - .12 - l, E[2] + Math.cos(a + .7) * q * 1.3]], .009, .002, (x, y) => col('#3c2f29').lerp(light, .5 * smooth(E[1] - .1, E[1] - .34, y)), 9, 5); })));
    for (const s of [-1, 1]) g.push(eye(s * .485, .405, .665, .078, '#aab5a8', '#352a24', [s * .75, .25, 1]));
    // ragged fins: the rays stick out past the torn skin between them
    const rays = (A, B, L) => L.map(([t, x, y, z]) => { const r = V(...A).lerp(V(...B), t); return taper([[r.x, r.y, r.z], [(r.x + x) / 2 + .01, (r.y + y) / 2 + .02, (r.z + z) / 2], [x, y, z]], .024, .005, (X, Y, Z) => col(fin).lerp(col(web), .5 * smooth(.1, .7, Math.hypot(X - r.x, Y - r.y, Z - r.z))), 8, 6); });
    g.push(as(M_HIDE, foil({ a: [0, .25, -1.5], b: [0, -.1, -1.5], c: [0, .58, -2.02], d: [0, -.44, -1.98], cut: [0, 0, .12], th: .03, colour: fin, edge: web, rays: 8, wave: .05 }), rays([0, .24, -1.5], [0, -.09, -1.5], [...Array(8)].map((_, i) => [i / 7, .05 * Math.sin(i * 2), .66 - i * .165, -2.2 - .16 * hash2(i, 1) + Math.abs(i - 3.5) * .02])),
      foil({ a: [0, .78, -.9], b: [0, .42, -1.4], c: [0, 1.06, -1.3], d: [0, .62, -1.7], th: .028, colour: fin, edge: web, rays: 5 }), rays([0, .76, -.92], [0, .44, -1.38], [0, 1, 2, 3, 4].map(i => [i / 4, .03 * Math.sin(i * 3), 1.2 - i * .12 + .07 * hash2(i, 4), -1.36 - i * .11])), foil({ a: [0, -.22, -1.4], b: [0, -.45, -1], c: [0, -.55, -1.72], d: [0, -.76, -1.4], th: .025, colour: fin, edge: web, rays: 4 }),
      ...[-1, 1].map(s => [foil({ a: [s * .76, -.02, -.42], b: [s * .74, -.34, -.5], c: [s * 1.16, .02, -.86], d: [s * 1.08, -.46, -.86], th: .03, colour: fin, edge: web, rays: 8, wave: .04 }), rays([s * .76, -.03, -.42], [s * .74, -.33, -.5], [...Array(8)].map((_, i) => [i / 7, s * (1.3 - Math.abs(i - 2.5) * .035), .1 - i * .1, -.98 - .08 * hash2(i, 6)]))])));
    const out = Real.weld(g), J = new Float32Array(out.attributes.position.count), p = out.attributes.position; let o = 0; // how far each point follows the lower jaw
    for (const q of g.flat(9)) { const m = q.attributes.position.count; for (let i = o; i < o + m; i++) J[i] = q.userData.low ? 1 : o ? 0 : smooth(.05, .5, p.getZ(i)) * smooth(-.1, -.36, p.getY(i)); o += m; } out.setAttribute('aJ', new THREE.BufferAttribute(J, 1)); return out;
  },
  lobster(c) { // a clawed lobster with a blue-black shell, red where it is worn
    const { egg, rod, pair } = Sculpt, { as, clay, foil, thorns, eye } = Real, k = col('#1c1218'), r = col(c).multiplyScalar(.42), o = col('#b5542f'), skin = (x, y, z, nx, ny) => k.clone().lerp(r, smooth(.32, .62, noise(x * 4 + 9, z * 4 + y * 3 + 9))).lerp(o, .55 * smooth(.62, .8, noise(x * 11 + 3, z * 11 + y * 8)) + .5 * smooth(-.2, -.8, ny || 0));
    const claw = (s, k) => { const x = 7.6, z = 17; return [rod([s * 3.4, -1.5, 9], [s * 8.4, -1, 12], 1.1, 1.3, .8), rod([s * 8.4, -1, 12], [s * 8, -.4, 15.4], 1.3, 1.7 * k, .8), egg([s * x, 0, z + 1.5], [2.9 * k, 1.8 * k, 4.6], 1.2), rod([s * (x + 1.3), 0, z + 4], [s * (x - .1), 0, z + 11.4], 1.7 * k, .4, 1.5), rod([s * (x - 1.9 * k), .3, z + 3.8], [s * (x - 2.4 * k), .3, z + 7.4], 1.05 * k, .9 * k, .8), rod([s * (x - 2.4 * k), .3, z + 7.4], [s * (x - .8), .1, z + 11], .9 * k, .3, .7), ...[0, 1, 2, 3].map(i => egg([s * (x + .1 - i * .12), 0, z + 5.6 + i * 1.3], [.5, .5, .55], .35))]; };
    const S = [rod([0, .3, -1], [0, .2, 12], 4.7, 3.7, 2), rod([0, 3.2, 0], [0, 2.8, 12], 1.6, 1.3, 2.4), egg([0, -1.6, 12.4], [2.6, 2, 2.6], 1.2), ...claw(1, 1.15), ...claw(-1, .88)]; for (let i = 0; i < 6; i++) { const q = lerp(4.5, 2.9, i / 5), z = -4.5 - i * 3.6; S.push(egg([0, .2 - i * .12, z], [q, q * .78, 2.9], .45), ...pair(egg([q * .86, -1.9, z - .4], [.75, 1.6, 1.1], .5))); }
    for (let i = 0; i < 4; i++) S.push(...pair(rod([3.4, -2.4, 8 - i * 2.6], [8.2, -1.2, 9 - i * 4], .75, .6, .5)), ...pair(rod([8.2, -1.2, 9 - i * 4], [10, -6, 9 - i * 4.8], .6, .36, .4)), ...pair(rod([10, -6, 9 - i * 4.8], [10, -8.6, 10 - i * 5], .38, .1, .3)));
    const g = [as([.8, 0, 0, .06], clay(S, .42, skin))]; for (const s of [-1, 0, 1]) g.push(as([.8, 0, 0, .06], foil({ a: [s * .1 + .1, 0, -2.5], b: [s * .1 - .1, 0, -2.5], c: [s * .52 + .2, -.02, -3.35 + Math.abs(s) * .2], d: [s * .52 - .2, -.02, -3.35 + Math.abs(s) * .2], bow: [.07, 0, 0], cut: [-.07, 0, 0], th: .06, colour: r, edge: o, rays: 5 })));
    for (const s of [-1, 1]) g.push(as(M_HIDE, taper([[s * .18, .12, 1.45], [s * .7, .8, 2.2], [s * 1.5, 1.35, 1.5], [s * 1.9, 1.1, -.4]], .045, .006, o, 34, 7), taper([[s * .1, .08, 1.48], [s * .2, .42, 2.05], [s * .38, .5, 2.4]], .022, .004, o, 12, 5), taper([[s * .18, .25, 1.35], [s * .25, .33, 1.5]], .05, .05, '#3a1a1a', 4, 8)), eye(s * .262, .345, 1.53, .065, '#2a2320', '#3a1a1a', [s * .5, .3, 1]));
    g.push(as([.8, 0, 0, .06], thorns([[[0, .33, 1.2], [0, .42, 1.85], .09], ...[-1, 1].flatMap(s => [[[s * .16, .36, 1.1], [s * .2, .5, 1.42], .045], [[s * .3, .3, .8], [s * .36, .45, 1.05], .04]])], r, o, 8))); return Real.weld([g, Real.band(.3, .5, .5, .02, c, .1)]);
  },
  crab(c) { // a Dungeness crab
    const { egg, rod, pair } = Sculpt, { as, clay, thorns, eye } = Real, a = col('#7a3d26'), b = col(c).multiplyScalar(.5), p = col('#c9a982'), d = col('#3c1b1a'), skin = (x, y, z, nx, ny) => a.clone().lerp(b, .8 * smooth(.4, .66, noise(x * 3 + 9, z * 3 + 9))).lerp(d, .75 * smooth(.58, .74, noise(x * 8 + 2, z * 8 + y * 6))).lerp(p, .85 * smooth(.05, -.5, ny || 0));
    const claw = (s, k) => [rod([s * 9.5, -1.4, 5.5], [s * 15, -1, 9], 1.5, 1.7, 1), rod([s * 15, -1, 9], [s * 13.4, -.6, 13.4], 1.7, 1.9 * k, 1), egg([s * 12.2, -.4, 16.8], [2.8 * k, 2.3 * k, 4.3], 1.3), rod([s * 13.2, -.9, 19], [s * 10.2, -1, 25.6], 1.7 * k, .45, 1.3), rod([s * 10.9, 1, 19], [s * 9.6, 1.2, 22.4], 1.15 * k, 1 * k, .8), rod([s * 9.6, 1.2, 22.4], [s * 9.7, -.3, 25.4], 1 * k, .35, .7), ...[0, 1, 2, 3].map(i => egg([s * (11.8 - i * .5), .1 - i * .1, 20.4 + i * 1.2], [.55, .5, .55], .4))];
    const S = [egg([0, 0, 0], [13.6, 3.9, 8.2], 2), egg([0, 1.7, -.8], [9.6, 3.4, 6], 3), ...pair(egg([4.4, 3.5, 1.4], [3.2, 1.7, 2.8], 1.8)), egg([0, 3.9, -2.6], [3, 1.5, 2.6], 1.8), ...pair(egg([8.4, 2, -.6], [2.8, 1.7, 2.8], 1.6)), egg([0, -2.2, -.6], [8.6, 2.6, 6], 1.5), ...pair(egg([1.3, -1.5, 7], [1.2, 1.9, 1.2], .5)), ...claw(1, 1.18), ...claw(-1, 1)];
    for (let i = 0; i < 4; i++) { const z = 3 - i * 2.8, f = (1.4 - i) * 2.6; S.push(...pair(rod([10, -1.6, z], [17, 1.2, z + f * .5], 1.35, 1.1, .7)), ...pair(rod([17, 1.2, z + f * .5], [20, -4.6, z + f], 1.1, .75, .5)), ...pair(rod([20, -4.6, z + f], [19.6, -9.4, z + f * 1.25], .75, .14, .5))); }
    const L = []; for (const s of [-1, 1]) for (let i = 0; i < 10; i++) { const q = lerp(.28, 1.5, i / 9), x = Math.sin(q), z = Math.cos(q); L.push([[s * x * 1.3, .02, z * .77], [s * x * 1.43, .04, z * .9 + .03], .055]); } const g = [as([.7, 0, 0, .05], clay(S, .5, skin), thorns(L, a, p, 7))];
    for (const s of [-1, 1]) g.push(as(M_HIDE, taper([[s * .2, .18, .74], [s * .26, .3, .84]], .06, .055, a, 5, 9), taper([[s * .1, .1, .8], [s * .16, .3, 1.02], [s * .26, .38, 1.1]], .018, .005, p, 8, 5)), eye(s * .27, .33, .86, .08, '#33261d', a, [s * .4, .25, 1])); return Real.weld(g);
  },
  cuttle(c) { // a cuttlefish flashing its stripes
    const { egg, rod, pair } = Sculpt, { as, body, clay, eye } = Real, p = col(c).lerp(col('#6a3040'), .72).multiplyScalar(.62), w = col('#cdbfa6'), d = col('#35191f'), skin = (x, y, z, a) => { const n = noise(x * 3 + 20, z * 2 + 20), st = Math.sin(z * 13 + n * 7 + Math.abs(x) * 5), C = p.clone().lerp(d, .8 * smooth(.1, .7, st)).lerp(w, .6 * smooth(-.55, -.9, st)); return C.lerp(w, smooth(-.02, -.28, y)); }, keys = [[-2.35, .06, .05], [-2, .36, .22], [-1.1, .62, .38], [0, .66, .42, .01], [.62, .56, .38, .02], [.78, .46, .32, .02], [.8, .3, .2, .02]];
    const g = [as([1, 0, 0, .04], body(keys, 110, 48, (z, a, x, y) => skin(x, y, z))), as([1, 0, 0, .04], clay([egg([0, .2, 9.4], [4, 3.3, 4.2], 1.5), ...pair(egg([3.3, .9, 10], [1.5, 1.6, 1.8], 1.2)), egg([0, -.3, 13], [2.9, 2.6, 2.6], 2), rod([0, -2.6, 6], [0, -3, 9.6], 1.5, 1.1, .8)], .36, skin))];
    for (const q of [0, 1]) for (const s of [-1, 1]) g.push(as(M_HIDE, face(Real.grid(100, 7, (u, v) => { const z = lerp(.6, -2.38, u), W = Real.sect(keys, z)[0], o = .3 * Math.sin(Math.PI * clamp(u * .93 + .05, 0, 1)) ** .4 * v; return [s * (W * .96 + o), Math.sin(u * 26) * .1 * v + (q ? .009 : -.009), z - o * .25]; }, (u, v, x, y, z) => w.clone().lerp(p, .5 * smooth(.9, .3, v)).multiplyScalar(v > .93 ? 1.15 : .85)), (P, n) => q ? n[1] : -n[1])));
    for (let i = 0; i < 8; i++) { const a = (i + .5) / 8 * TAU, x = Math.sin(a), y = Math.cos(a), k = hash2(i, 6), pts = [[x * .16, y * .15, 1.3], [x * .3, y * .26 - .03, 1.7], [x * (.3 + k * .12), y * .24 - .12, 2.1], [x * (.16 + k * .2), y * .14 - .3 + k * .1, 2.5]]; g.push(as([1, 0, 0, .04], taper(pts, .105, .008, (px, py, pz) => skin(px, py, pz).lerp(w, .15), 20, 9))); }
    for (const s of [-1, 1]) g.push(as(M_HIDE, taper([[s * .1, -.05, 1.35], [s * .2, -.08, 2], [s * .14, -.05, 2.6]], .035, .03, w, 16, 7), ball(1, w, mat(s * .13, -.05, 2.68, 0, 0, 0, .06, .045, .14), 12)), eye(s * .415, .12, 1.03, .1, '#b3a06a', '#4b2530', [s, .12, .35], .32)); return Real.weld([g, Real.band(.55, .6, .415, .015, c, .08)]);
  },
  bones(c) { // what is left of a very large fish
    const { egg, rod, pair } = Sculpt, { as, clay, thorns } = Real, b = col('#a89a78'), d = col('#4f4530'), m = col('#3f4a2e'), cut = o => ({ ...o, cut: 1 }), M = [1, 0, 0, .05], skin = (x, y, z) => b.clone().lerp(d, .8 * smooth(.45, .7, noise(x * 5 + 9, z * 5 + y * 5 + 9))).lerp(m, .6 * smooth(.6, .78, noise(x * 3 + 40, z * 3 + y * 2))), tone = i => b.clone().multiplyScalar(.7 + .45 * hash2(i, 9)).lerp(m, .35 * hash2(i, 2));
    const g = [as(M, clay([egg([0, 2, 11], [4.4, 4.6, 6], 2), rod([0, 1.6, 15], [0, .4, 20.4], 2.7, 1.1, 2), ...pair(rod([3, .6, 9], [1.2, -1.4, 19], 1, .6, 1)), rod([0, 6, 7], [0, 6.4, 12], .7, .9, 1.2), ...pair(rod([3.2, -1.2, 8.6], [2.8, -4.4, 11], .8, .8, .7)), ...pair(rod([2.8, -4.4, 11], [.5, -4.6, 19.6], 1, .6, .7)), ...pair(cut(egg([3.9, 2.6, 13.2], [2, 1.9, 2], .5))), ...pair(cut(egg([4.3, 1.2, 8.4], [1, 1.9, 1.2], .5))), ...pair(cut(egg([1.3, 2.3, 18], [.5, .5, .9], .3))), cut(egg([0, -1.6, 11.5], [2.2, 2.2, 6.2], .8))], .36, skin))], T = [], L = [];
    for (let i = 0; i < 11; i++) for (const s of [-1, 1]) { const z = 2 - i * .085, w = .05 + i * .019; T.push([[s * w, -.06 - i * .006, z], [s * w * .96, -.2 - (i % 3 ? 0 : .05), z - .03], .022], [[s * w * .95, -.42, z - .06], [s * w * .9, -.3, z - .08], .019]); } g.push(as(M_SMOOTH, thorns(T, '#8d805c', '#d8cfb0', 6)));
    for (let i = 0; i < 17; i++) { const z = .62 - i * .2, k = Math.sin((i + 3) / 20 * Math.PI), y = .14 + .05 * Math.sin(i * .35), r = lerp(.125, .055, i / 16), C = tone(i); g.push(as(M, cyl(r, r * .72, .085, 12, C, mat(0, y, z + .045, Math.PI / 2)), cyl(r * .72, r, .085, 12, C, mat(0, y, z - .045, Math.PI / 2)), taper([[0, y + r * .6, z], [0, y + .25 + k * .25, z - .12], [0, y + .32 + k * .5, z - .3]], .032, .008, C, 8, 6), ...(i > 9 ? [taper([[0, y - r * .6, z], [0, y - .2 - k * .2, z - .12], [0, y - .22 - k * .4, z - .3]], .028, .007, C, 8, 6)] : [])));
      if (i < 11 && i !== 4) for (const s of [-1, 1]) { if (i === 7 && s > 0) continue; const w = .58 * k; g.push(as(M, taper([[s * r * .6, y, z], [s * w * .85, y - .12, z - .05], [s * w, y - w * .75, z - .12], [s * w * .6, y - w * 1.45, z - .16], [s * w * .2, y - w * 1.65, z - .14]], .036, .012, tone(i * 2 + s), 16, 7))); } }
    for (let i = 0; i < 11; i++) { const a = (i - 5) * .2; L.push([[0, .12 + Math.sin(a) * .1, -2.78], [(hash2(i, 1) - .5) * .06, .12 + Math.sin(a) * (1 - .25 * hash2(i, 4)), -2.9 - Math.cos(a) * (.75 - .3 * hash2(i, 5))], .026]); } for (const s of [-1, 1]) for (let i = 0; i < 6; i++) L.push([[s * .32, -.12, .78 - i * .03], [s * (.85 + .1 * hash2(i, s + 3)), -.35 - i * .09, .5 - i * .13], .022]); g.push(as(M, thorns(L, b, d, 5)));
    for (const s of [-1, 1]) g.push(as(M_SMOOTH, ball(.035, col(c).multiplyScalar(1.7), mat(s * .24, .25, 1.3), 10))); const weed = (x, y, z, l) => g.push(as(M_HIDE, Real.foil({ a: [x, y, z + .03], b: [x, y, z - .03], c: [x + .08, y - l, z - .2], d: [x + .05, y - l, z - .26], th: .008, colour: '#3c4a22', wave: .05, nv: 5 }))); weed(.2, .1, .1, .7); weed(-.3, -.1, -.3, .6); weed(.05, .1, -1.4, .5); return Real.weld([g, Real.band(.7, .25, .25, .13, c, .09)]);
  },
  narwhal(c) { // an old, scarred narwhal
    const keys = [[-3.1, .06, .12, .04], [-2.5, .17, .26, .03], [-1.4, .5, .58], [-.1, .8, .84], [.9, .8, .8], [1.55, .62, .62, .04], [2, .46, .46, .06], [2.25, .24, .25, .03], [2.33, .08, .08, .01]], { as, body, foil, pair, eye } = Real, b = col('#76828a'), d = col('#2c343b'), w = col('#c3c7c4'), f = '#39434b';
    const g = [as([.6, 0, 0, 0], body(keys, 120, 60, (z, a, x, y) => { const n = noise(z * 5 + 40, a * 7), m = noise(z * 13 + 9, a * 17), t = smooth(2.5, 1, a), C = w.clone().lerp(b, .9 * smooth(2.5, 1.5, a)).lerp(d, t * clamp(.85 * smooth(.45, .62, n) + .55 * smooth(.58, .7, m), 0, .9)); const scar = Math.abs(Math.sin(z * 1.9 + a * 3.1 + 1)) < .014 && a < 1.9 && n > .4; return scar ? C.lerp(w, .8) : C; }, (p, z, a) => { const mouth = Math.exp(-(((a - 1.95 + (z - 2) * .5) / .05) ** 2)) * smooth(1.75, 1.95, z); p[0] *= 1 - mouth * .09; if (a < .5) p[1] += .035 * Math.exp(-((p[0] / .07) ** 2)) * smooth(.4, -.2, z) * smooth(-2.4, -1.6, z); }))];
    g.push(as([.2, 0, 0, 0], Real.grid(150, 16, (u, v) => { const a = v * TAU, r = lerp(.085, .012, u) * (1 + .17 * Math.sin(a + u * 62)); return [-.1 + Math.sin(a) * r - u * .03, .04 + Math.cos(a) * r + Math.sin(u * 2) * .02, 2.1 + u * 2.9]; }, (u, v) => col('#cfc3a0').lerp(col('#5d5030'), .75 * smooth(.1, -.8, Math.sin(v * TAU + u * 62)) * (1 - u * .8)).lerp(WHITE, u > .93 ? .5 : 0), true)).map(q => face(q, (p, n) => (p[0] + .1) * n[0] + (p[1] - .04) * n[1])));
    g.push(as([.5, 0, 0, 0], pair({ a: [.6, -.45, 1.15], b: [.55, -.52, .65], c: [1.2, -.72, .6], d: [1.05, -.78, .3], bow: [.12, -.06, .12], cut: [.05, 0, -.12], th: .07, colour: f }), pair({ a: [.02, .05, -2.75], b: [.02, .04, -3.45], c: [1.05, .05, -3.05], d: [.85, .05, -3.5], bow: [.1, 0, .12], cut: [0, 0, -.25], th: .05, colour: f })));
    for (const s of [-1, 1]) g.push(eye(s * .52, .08, 1.74, .055, '#35271d', d, [s, .05, .3])); g.push(as(M_SMOOTH, ball(1, '#0c0e10', mat(0, .675, 1.35, 0, 0, 0, .09, .02, .05), 12))); return Real.weld([g, Real.band(.55, .83, .85, 0, c, .13)]);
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
