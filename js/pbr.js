// ---------------------------------------------------------------------------
// pbr.js: physically based surfaces.
//
// Ten seamless 4096 x 4096 materials (colour, height, slope, roughness, open
// sky) tint whatever paint is underneath, so the city keeps its own colours.
//
//   storage   assets/pbr holds each one as a neural texture: two grids of 4-bit
//             numbers and a tiny network (tools/bake_ntc.py)
//   memory    the 512 px copies are always on the graphics card. Finer ones are
//             cut into 128 px pages, and only pages on screen are unpacked, into
//             one shared pool. Every surface pixel writes the page it wanted next
//             to its colour. That picture comes back a few frames later (Pages)
//   sampling  one random choice per pixel and frame between projections, tiles,
//             mip levels and materials. The temporal filter in gfx.js averages them
//
// A shader asks for a surface with surf() (see PBR_GLSL). GFX.tier decides how much
// of this runs. Tier 0 uses only the 512 px copies and no random choices.
// ---------------------------------------------------------------------------
const PM = { sand: 0, rock: 1, plaster: 2, stone: 3, asphalt: 4, steel: 5, wood: 6, reef: 7, basalt: 8, hide: 9 };
const PM_TILE = [6, 16, 10, 10, 6, 8, 8, 7, 12, 3], PM_DEEP = [.13, 1.1, .07, .16, .07, .05, .14, .32, .5, .03]; // as in tools/make_materials.py
const PM_NAMES = Object.keys(PM), PG = 128, PB = 4, PS = PG + PB * 2; // a page, its border, and its place in the pool

// three.js copies the textures it finds in a list of uniforms. These refuse, so each stays one object, and Pages fills in what is behind it.
const _hold = arr => { const t = arr ? new THREE.DataArrayTexture(null, 1, 1, 1) : new THREE.Texture(); t.clone = () => t; return { value: t }; };
Object.assign(OC, {
  pQ: { value: { x: 0, y: 0, z: 1, w: 0 } },         // quality tier, frame for the random choices, size of the pool, on or off
  pT: _hold(), pA: _hold(), pB: _hold(),             // page table and the pool
  pLA: _hold(true), pLB: _hold(true),                // the 512 px copies
});

// what everything else writes there. See-through things leave the page behind them as it was
const WANT_NONE = `
#ifdef OPAQUE
pWant=vec4(0.,0.,0.,.25);
#else
pWant=vec4(0.);
#endif
`;
const PBR_PARS = `
layout(location=1) out highp vec4 pWant;             // the page this pixel needs. alpha: 1 = part of the world, .25 = moves, 0 = sparks and other dots drawn on top
uniform vec4 pQ; uniform highp sampler2D pT; uniform sampler2D pA,pB; uniform mediump sampler2DArray pLA,pLB;
vec4 pNeed=vec4(0.); float pRough=-1., pAO=1., pSun=1., pMetal=0.;`;
const PBR_GLSL = `
const float pTile[10]=float[10](${PM_TILE.map(n => n.toFixed(2))});
const float pDeep[10]=float[10](${PM_DEEP.map(n => n.toFixed(3))});
float pDice(float k){ return pQ.x<.5?.5:fract(52.9829189*fract(dot(gl_FragCoord.xy+k+5.588238*pQ.y,vec2(.06711056,.00583715)))); }
vec2 pHash(vec2 p){ vec3 q=fract(p.xyx*vec3(.1031,.103,.0973)); q+=dot(q,q.yzx+33.33); return fract((q.xx+q.yz)*q.zy); }
// look one texel up. lv 0..2 come from the page pool when they have arrived, anything else from the 512 px copies
bool pFind(int m,vec2 uv,int lv,out vec2 at){
  vec2 f=fract(uv); if(lv>2||pQ.w<.5) return false; int n=32>>lv; ivec2 pg=min(ivec2(f*float(n)),n-1);
  vec4 e=texelFetch(pT,ivec2(pg.x+64-(64>>lv),pg.y+m*32),0)*255.; if(e.a<.5) return false;
  float k=exp2(5.-floor(e.b+.5)); at=(floor(e.rg+.5)*${PS}.+fract(f*k)*${PG}.+${PB}.)/pQ.z; return true; }
// noise with its slope, for detail finer than any texture
vec3 pGrain(vec2 x){ vec2 i=floor(x),f=x-i,u=f*f*(3.-2.*f),d=6.*f*(1.-f); float a=pHash(i).x,b=pHash(i+vec2(1,0)).x,c=pHash(i+vec2(0,1)).x,e=pHash(i+1.).x; return vec3(mix(mix(a,b,u.x),mix(c,e,u.x),u.y),d*(vec2(b-a,c-a)+(a-b-c+e)*u.yx)); }

// Cover a surface with material m.
//   q, qn  place and normal, in the world or on a body, in game units
//   V, L   directions from the eye and to the sun in the same space. L = vec3(0) means no depth or self-shadow
//   amt    how much of it shows. c and n (the normal as the camera sees it) are changed
void surf(int m,vec3 q,vec3 qn,vec3 V,vec3 L,float dist,float amt,inout vec3 c,inout vec3 n){
  vec3 qx=dFdx(q), qy=dFdy(q), sx=dFdx(-vViewPosition), sy=dFdy(-vViewPosition);
  if(m<0||amt<.01) return;
  // one of three projections
  vec3 w=pow(abs(qn),vec3(8.)); w/=w.x+w.y+w.z; float r=pDice(0.); int ax=pQ.x<.5?(w.y>w.x&&w.y>w.z?1:w.x>w.z?0:2):r<w.y?1:r<w.y+w.x?0:2;
  float T=pTile[m]; vec3 e1=ax==0?vec3(0,0,1):vec3(1,0,0), e2=ax==1?vec3(0,0,1):vec3(0,1,0), e3=ax==0?vec3(1,0,0):ax==1?vec3(0,1,0):vec3(0,0,1);
  vec2 uv=vec2(dot(q,e1),dot(q,e2))/T, ux=vec2(dot(qx,e1),dot(qx,e2))/T, uy=vec2(dot(qy,e1),dot(qy,e2))/T;
  // anisotropic footprint: sharp along its short side, one random step along the long one
  float lx=dot(ux,ux), ly=dot(uy,uy); vec2 lng=lx>ly?ux:uy; float hi=sqrt(max(lx,ly)), lo=max(sqrt(min(lx,ly)),hi/8.);
  float lod=log2(max(pQ.x<.5?hi*.5:lo,1e-7)*4096.)-(pQ.x<.5?0.:.35);
  if(pQ.x>.5) uv+=lng*(pDice(23.)-.5);
  // break up the repeats: every hexagon of ground gets its own offset and turn
  mat2 R=mat2(1.);
  if(m==${PM.wood}) uv.x+=pHash(vec2(floor(uv.y*8.),7.)).x;       // planks slide along instead
  else if(pQ.x>.5){
    vec2 s=mat2(1.,0.,-.57735027,1.15470054)*(uv*1.9), b=floor(s); vec3 t=vec3(s-b,0.); t.z=1.-t.x-t.y; float k=step(0.,-t.z), k2=2.*k-1.;
    vec3 h=vec3(-t.z*k2,k-t.y*k2,k-t.x*k2); h=pow(max(h,0.),vec3(5.)); h/=h.x+h.y+h.z; float d=pDice(61.);
    vec2 id=b+(d<h.x?vec2(k):d<h.x+h.y?vec2(k,1.-k):vec2(1.-k,k)), o=pHash(id+float(m)*17.);
    if(m==0||m==4||m>=7){ float a=o.x*6.2831853; R=mat2(cos(a),sin(a),-sin(a),cos(a)); }
    uv=R*uv+o; }
  int lv=int(clamp(floor(lod+pDice(97.)),0.,9.)); float deep=pDeep[m], near=smoothstep(46.,18.,dist);
  #ifdef PBR_WORLD
  // depth: walk the ray down through the height map, starting a random fraction of a step in. The walk reads the
  // 512 px copies and its length is a constant, because both make it 2 to 3 ms a frame faster on an M5 Max
  float h0=-1., hm=float(m), hl=max(lod-3.,0.); vec2 ld=vec2(0.);
  if(pQ.x>1.5&&near>.01&&lv<5){
    float vn=max(abs(dot(V,e3)),.18); vec2 run=R*(vec2(dot(V,e1),dot(V,e2))/vn*deep*near/T); const int N=8; float st=1./float(N), d=st*pDice(131.), pd=0., ph=1.; vec2 p0=uv;
    for(int i=0;i<N;i++){ float z=textureLod(pLA,vec3(p0+run*d,hm),hl).a, gap=(1.-z)-d; if(gap<=0.){ float g=ph/(ph-gap+1e-5); d=mix(pd,d,g); break; } pd=d; ph=gap; d=min(d+st,1.); }
    uv=p0+run*d; h0=1.-d;
    // the same walk towards the sun finds the small shadows
    float ln=dot(L,e3)*sign(dot(qn,e3)); if(ln>.05){ ld=R*(vec2(dot(L,e1),dot(L,e2))/max(ln,.25)*deep*near/T); const int K=3; float s=0.,j=pDice(173.);
      for(int i=0;i<K;i++){ float t=(float(i)+j)/float(K); t*=t; float z=textureLod(pLA,vec3(uv+ld*t*(1.-h0),hm),hl).a; s=max(s,(z-h0-(1.-h0)*t)/(.06+t*.3)); } pSun*=1.-.85*clamp(s,0.,1.)*near; }
  }
  #endif
  vec2 at; vec4 A,B; if(pFind(m,uv,lv,at)){ A=textureLod(pA,at,0.); B=textureLod(pB,at,0.); } else { float l=max(lod-3.,0.); A=textureLod(pLA,vec3(uv,float(m)),l); B=textureLod(pLB,vec3(uv,float(m)),l); }
  if(lv<3){ float k=float(32>>lv); pNeed=vec4(float(m*3+lv+1),floor(fract(uv)*k),0.)/255.; }
  vec2 sl=(B.rg*255.-127.5)/127.5; sl/=max(sqrt(1.-min(dot(sl,sl),.95)),.25);
  // closer than the texture can resolve: carry on with noise worked out on the spot
  if(lod<1.5&&pQ.x>.95){ float f=1024., g=.10*smoothstep(1.5,-.5,lod); for(int i=0;i<3;i++){ vec3 z=pGrain(uv*f); float on=g*smoothstep(.5,.2,f*hi); sl-=(z.yz)*on; A.rgb*=1.+(z.x-.5)*on; f*=2.7; } }
  sl=(sl*R)*amt;                                                // turn the slope back. vector*matrix is the inverse turn
  c*=mix(vec3(1.),A.rgb*A.rgb*4.,amt);
  pRough=mix(pRough<0.?.8:pRough,B.b,amt); pAO*=mix(1.,B.a,amt);
  vec3 g=e1*sl.x+e2*sl.y; g-=qn*dot(g,qn);
  #ifdef PBR_WORLD
    n=normalize(n+mat3(viewMatrix)*g);
  #else // carry the slope from the body to the screen by how both change from pixel to pixel
    float a=dot(qx,qx), b=dot(qx,qy), d=dot(qy,qy), D=a*d-b*b, gx=dot(g,qx), gy=dot(g,qy);
    if(D>1e-16){ vec3 v=(sx*(gx*d-gy*b)+sy*(gy*a-gx*b))/D; n=normalize(n+v*min(length(g)/max(length(v),1e-6),1.)); }
  #endif
}`;

// --- how light leaves every surface in the game -------------------------------------------------
// GGX highlights with Smith shadowing and Schlick's Fresnel, and the split-sum fit by Karis for
// the light of the water all round. Metals use the measured reflectance of iron.
const LIGHT_GLSL = `
vec3 pShine(vec3 N,vec3 V,vec3 L,vec3 F0,float ro){ vec3 H=normalize(V+L); float a=ro*ro,a2=a*a,nh=max(dot(N,H),0.),nl=max(dot(N,L),0.),nv=max(dot(N,V),.02),d=nh*nh*(a2-1.)+1.; return (F0+(1.-F0)*pow(1.-max(dot(V,H),0.),5.))*(a2/(3.14159*d*d)*.5/mix(2.*nl*nv,nl+nv,a)*nl); }
vec3 pAround(vec3 F0,float ro,float nv){ vec4 r=ro*vec4(-1.,-.0275,-.572,.022)+vec4(1.,.0425,1.04,-.04); float a=min(r.x*r.x,exp2(-9.28*nv))*r.x+r.y; vec2 k=vec2(-1.04,1.04)*a+r.zw; return F0*k.x+k.y; }
// small hollows shade themselves when the sun is low (Chan 2018)
float pHollow(float nl){ return clamp(nl+2.*pAO*pAO-1.+.35,0.,1.); }`;
{
  const S = THREE.ShaderChunk, L = THREE.ShaderLib.lambert;
  const a = 'getDirectionalLightInfo( directionalLight, geometryPosition, directLight );';
  S.lights_fragment_begin = S.lights_fragment_begin.replace(a, a + '\n#ifdef LAMBERT\ndirectLight.color*=pSun*pHollow(dot(normal,directLight.direction));\n#endif');
  L.fragmentShader = PBR_PARS + '\n' + L.fragmentShader
    .replace('uniform vec3 oSun;', () => `uniform vec3 oSun;\n${LIGHT_GLSL}\n#ifdef PBR\n${PBR_GLSL}\n#endif\n`)
    .replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse*=pAO;')
    .replace('#include <dithering_fragment>', `#include <dithering_fragment>
  #ifdef PBR_WORLD
    pWant=vec4(pNeed.rgb,1.);
  #else
    ${WANT_NONE}
  #endif`)
    .replace('outgoingLight+=directionalLights[0].color*pow(max(dot(r,oSun),0.),28.)*sh*oT.y*GLOSS*.3;', `
      float gl=clamp(float(GLOSS),0.,1.), ro=pRough<0.?mix(.72,.3,gl):max(pRough,.06); vec3 F0=pRough<0.?vec3(.05*gl+.01):mix(vec3(.04),vec3(.53,.51,.49),pMetal);
      if(pRough>=0.){ float vr=dot(dFdx(wN),dFdx(wN))+dot(dFdy(wN),dFdy(wN)); ro=sqrt(min(ro*ro+min(vr*.25,.18),1.)); } // bumps smaller than a pixel count as roughness
      outgoingLight+=directionalLights[0].color*min(pShine(wN,-vd,oSun,F0,ro),vec3(6.))*sh*oT.y;`)
    .replace('vec3 env=oceanCol(r); float fr=1.-abs(dot(vd,wN)); outgoingLight+=env*env*fr*fr*fr*GLOSS;', `
      vec3 env=oceanCol(r);
      if(pRough<0.){ float fr=1.-abs(dot(vd,wN)); outgoingLight+=env*env*fr*fr*fr*GLOSS; }
      else { vec3 all=mix(env,(oMid.rgb*2.+oUp.rgb+oDown.rgb)*.25,pRough*pRough); outgoingLight+=all*all*pAround(mix(vec3(.04),vec3(.53,.51,.49),pMetal),pRough,max(-dot(vd,wN),0.))*pAO; }`);
  for (const k in THREE.ShaderLib) Object.assign(THREE.ShaderLib[k].uniforms, OC);
}

// --- pages: what is on the graphics card, and how it gets there -----------------------------------
const Pages = {
  on: false, base: 'assets/pbr/', size: 0, side: -1, slots: [], where: new Map(), files: new Map(), mats: [], busy: 0, wait: null, ready: 0, stats: { decoded: 0, bytes: 0, evicted: 0 },
  init(renderer) {
    const gl = this.gl = renderer.getContext(); this.r = renderer; if (!renderer.capabilities.isWebGL2) return;
    // WebGL wants every shader that draws into two pictures to write both. Shaders that know nothing of pages ask for none
    const src = gl.shaderSource; gl.shaderSource = function (o, t) { if (t.includes('pc_fragColor') && !t.includes('pWant')) t = t.replace(/void\s+main\s*\(\s*(void)?\s*\)\s*\{/, `layout(location=1) out highp vec4 pWant;\n$&${t.includes('gl_PointCoord') ? 'pWant=vec4(0.,0.,0.,1.);' : WANT_NONE}`); return src.call(this, o, t); };
    const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return o; }, p = this.prog = gl.createProgram();
    gl.attachShader(p, sh(gl.VERTEX_SHADER, `#version 300 es
      void main(){ gl_Position=vec4(vec2(gl_VertexID&1,gl_VertexID>>1)*4.-1.,0.,1.); }`));
    // the decoder: 24 numbers in, two layers of 32, eight channels out
    gl.attachShader(p, sh(gl.FRAGMENT_SHADER, `#version 300 es
      precision highp float; precision highp int; uniform mediump sampler2D H,Lo; uniform ivec4 uO; uniform ivec2 uL; layout(std140) uniform Net{ vec4 W[530]; }; layout(location=0) out vec4 a; layout(location=1) out vec4 b;
      vec4 act(vec4 x){ return max(x,.1*x); }
      void main(){ ivec2 o=ivec2(gl_FragCoord.xy)-uO.xy; vec2 t=vec2(o)+.5+vec2(uO.zw);         // texel, counted from the corner of the numbers sent
        vec2 u=t/4.-.5, v=t/8.-.5; ivec2 i=ivec2(floor(u)), j=ivec2(floor(v)); vec2 f=u-vec2(i), g=v-vec2(j); i.x+=uL.x; j.x+=uL.y;
        vec4 x[6]; x[0]=texelFetch(H,i,0); x[1]=texelFetch(H,i+ivec2(1,0),0); x[2]=texelFetch(H,i+ivec2(0,1),0); x[3]=texelFetch(H,i+1,0);
        x[4]=mix(mix(texelFetch(Lo,j,0),texelFetch(Lo,j+ivec2(1,0),0),g.x),mix(texelFetch(Lo,j+ivec2(0,1),0),texelFetch(Lo,j+1,0),g.x),g.y); x[5]=vec4(f,f.x*f.y,(1.-f.x)*(1.-f.y));
        vec4 y[8],z[8]; int k=0;
        for(int n=0;n<8;n++){ vec4 s=vec4(0.); for(int m=0;m<6;m++,k+=4) s+=mat4(W[k],W[k+1],W[k+2],W[k+3])*x[m]; y[n]=act(s+W[k++]); }
        for(int n=0;n<8;n++){ vec4 s=vec4(0.); for(int m=0;m<8;m++,k+=4) s+=mat4(W[k],W[k+1],W[k+2],W[k+3])*y[m]; z[n]=act(s+W[k++]); }
        vec4 q[2]; for(int n=0;n<2;n++){ vec4 s=vec4(0.); for(int m=0;m<8;m++,k+=4) s+=mat4(W[k],W[k+1],W[k+2],W[k+3])*z[m]; q[n]=s+W[k++]; }
        a=q[0]; b=q[1]; }`));
    gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { console.warn('pbr: no decoder', gl.getProgramInfoLog(p)); return; }
    const U = n => gl.getUniformLocation(p, n); this.u = { H: U('H'), Lo: U('Lo'), uO: U('uO'), uL: U('uL') }; gl.uniformBlockBinding(p, gl.getUniformBlockIndex(p, 'Net'), 0);
    this.fb = gl.createFramebuffer(); this.vao = gl.createVertexArray(); this.N = 8;             // pages unpacked in one go
    const lat = (w, h) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA4, w, h); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST); return t; };
    this.hi = lat(36 * this.N, 36); this.lo = lat(20 * this.N, 20); this.latent = lat;
    this.la = this.array(); this.lb = this.array(); this.wrap(OC.pLA, this.la); this.wrap(OC.pLB, this.lb);
    this.table = new Uint8Array(64 * 320 * 4); this.tt = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.tt); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, 64, 320); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST); this.wrap(OC.pT, this.tt);
    this.ubo = PM_NAMES.map(() => gl.createBuffer()); renderer.resetState(); this.on = true;
    this.loading = Promise.all(PM_NAMES.map((n, i) => this.get(n).then(b => b && (this.mats[i] = b)))); // unpacked by frame(), one a frame
  },
  // hand a raw texture to three.js
  wrap(u, tex) { const p = this.r.properties.get(u.value); p.__webglTexture = tex; p.__webglInit = true; },
  array() {
    const gl = this.gl, t = gl.createTexture(), e = gl.getExtension('EXT_texture_filter_anisotropic'); gl.bindTexture(gl.TEXTURE_2D_ARRAY, t); gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 10, gl.RGBA8, 512, 512, 10);
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MAG_FILTER, gl.LINEAR); if (e) gl.texParameterf(gl.TEXTURE_2D_ARRAY, e.TEXTURE_MAX_ANISOTROPY_EXT, 8);
    const px = new Uint8Array(512 * 512 * 4); for (let i = 0; i < px.length; i += 4) { px[i] = px[i + 1] = this.la ? 128 : 127; px[i + 2] = this.la ? 200 : 127; px[i + 3] = this.la ? 255 : 127; } // plain until the real one is unpacked
    for (let l = 0; l < 10; l++) for (let z = 0; z < 10; z++) gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, l, 0, 0, z, 512 >> l, 512 >> l, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); this.la ??= t; return t;
  },
  // room for side x side pages. 0 gives the memory back
  resize(side) {
    if (!this.on || side === this.side) return; const gl = this.gl; for (const k of ['ta', 'tb']) if (this[k]) { gl.deleteTexture(this[k]); this[k] = null; }
    this.side = side; this.size = side * PS; this.where.clear(); this.slots = [...Array(side * side)].map((_, i) => ({ i, key: -1, used: -1 })); this.dirty = true; OC.pQ.value.z = this.size || 1; OC.pQ.value.w = side ? 1 : 0;
    const mk = () => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, this.size || 1, this.size || 1); for (const f of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, f, gl.LINEAR); for (const f of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, f, gl.CLAMP_TO_EDGE); return t; };
    this.ta = mk(); this.tb = mk(); this.wrap(OC.pA, this.ta); this.wrap(OC.pB, this.tb); this.r.resetState();
  },
  get(name) { // a file, kept while it is useful
    let f = this.files.get(name); if (f) { f.t = this.now; return f.p; }
    f = { t: this.now, data: null, p: null }; this.files.set(name, f); this.busy++;
    f.p = fetch(this.base + name + '.bin').then(r => { if (!r.ok) throw Error(r.status); return r.arrayBuffer(); }).then(b => { this.stats.bytes += b.byteLength; return f.data = b; }).catch(() => { f.bad = this.now; return null; }).finally(() => { this.busy--; }); return f.p;
  },
  // where the numbers for a 1024 px block start: [file, offset, cells along a side]
  block(m, lv, px, py) { const n = PM_NAMES[m]; if (lv === 2) return [n, 4 + 2120 * 2, 256]; if (lv === 3) return [n, 4 + 2120 * 2 + (260 * 260 + 132 * 132) * 2, 128]; return [`${n}_${lv}_${px >> 3}_${py >> 3}`, 0, 256]; },
  net(m) { // half floats from the file, laid out as the shader reads them
    const d = new Uint16Array(this.mats[m], 4, 2120), out = new Float32Array(530 * 4); let s = 0, k = 0;
    for (const [I, O] of [[24, 32], [32, 32], [32, 8]]) { const M = s, B = s + I * O; for (let n = 0; n < O / 4; n++) { for (let i = 0; i < I; i++) for (let c = 0; c < 4; c++) out[k++] = THREE.DataUtils.fromHalfFloat(d[M + i * O + n * 4 + c]); for (let c = 0; c < 4; c++) out[k++] = THREE.DataUtils.fromHalfFloat(d[B + n * 4 + c]); } s = B + O; }
    const gl = this.gl; gl.bindBuffer(gl.UNIFORM_BUFFER, this.ubo[m]); gl.bufferData(gl.UNIFORM_BUFFER, out, gl.STATIC_DRAW);
  },
  begin(w, h) { const gl = this.gl; gl.bindFramebuffer(gl.FRAMEBUFFER, this.fb); gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]); gl.useProgram(this.prog); gl.bindVertexArray(this.vao); for (const c of [gl.BLEND, gl.DEPTH_TEST, gl.CULL_FACE, gl.STENCIL_TEST]) gl.disable(c); gl.enable(gl.SCISSOR_TEST); gl.colorMask(true, true, true, true); gl.viewport(0, 0, w, h); gl.uniform1i(this.u.H, 0); gl.uniform1i(this.u.Lo, 1); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 2); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); },
  // the 512 px copy of a material
  copy(m) {
    const gl = this.gl, [, o] = this.block(m, 3, 0, 0), b = this.mats[m], H = this.latent(132, 132), L = this.latent(68, 68); this.net(m); this.begin(512, 512);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, H); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 132, 132, gl.RGBA, gl.UNSIGNED_SHORT_4_4_4_4, new Uint16Array(b, o, 132 * 132)); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, L); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 68, 68, gl.RGBA, gl.UNSIGNED_SHORT_4_4_4_4, new Uint16Array(b, o + 132 * 132 * 2, 68 * 68));
    gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, this.la, 0, m); gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT1, this.lb, 0, m); gl.bindBufferBase(gl.UNIFORM_BUFFER, 0, this.ubo[m]); gl.scissor(0, 0, 512, 512); gl.uniform4i(this.u.uO, 0, 0, 0, 0); gl.uniform2i(this.u.uL, 2, 2);
    gl.drawArrays(gl.TRIANGLES, 0, 3); gl.deleteTexture(H); gl.deleteTexture(L); this.ready++; this.mips = true;
  },
  now: 0,
  // called once a frame, before the scene is drawn
  frame() {
    if (!this.on) return; this.now++; const gl = this.gl; let touched = false;
    const m = this.mats.findIndex((b, i) => b && !this.mats['d' + i]); if (m >= 0) { this.mats['d' + m] = true; this.copy(m); touched = true; }
    else if (this.mips && this.ready === this.mats.filter(Boolean).length) { for (const t of [this.la, this.lb]) { gl.bindTexture(gl.TEXTURE_2D_ARRAY, t); gl.generateMipmap(gl.TEXTURE_2D_ARRAY); } this.mips = false; touched = true; }
    if (this.side > 0) { this.read(); touched = this.unpack() || touched; if (this.dirty) { this.index(); touched = true; } }
    if (touched) this.r.resetState();
  },
  // --- what the last frames asked for
  ask(target) { // target: the small picture of wanted pages, just drawn and still bound
    if (this.wait || this.side < 1) return; const gl = this.gl, w = target.width, h = target.height, n = w * h * 4; if (this.pn !== n) { this.pbo ??= gl.createBuffer(); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, this.pbo); gl.bufferData(gl.PIXEL_PACK_BUFFER, n, gl.STREAM_READ); this.pn = n; this.px = new Uint8Array(n); } else gl.bindBuffer(gl.PIXEL_PACK_BUFFER, this.pbo);
    gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, 0); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null); this.wait = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush();
  },
  want: [],
  read() {
    const gl = this.gl; if (!this.wait) return; const s = gl.clientWaitSync(this.wait, 0, 0); if (s === gl.TIMEOUT_EXPIRED) return; gl.deleteSync(this.wait); this.wait = null;
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER, this.pbo); gl.getBufferSubData(gl.PIXEL_PACK_BUFFER, 0, this.px); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
    const c = this.count ??= new Map(), p = this.px; c.clear(); for (let i = 0; i < p.length; i += 4) { const a = p[i], n = 32 >> (a - 1) % 3; if (!a || a > 30 || p[i + 1] >= n || p[i + 2] >= n) continue; const k = (a - 1) << 10 | p[i + 2] << 5 | p[i + 1]; c.set(k, (c.get(k) || 0) + 1); }
    this.want.length = 0; for (const [k, n] of c) { const s = this.where.get(k); if (s) s.used = this.now; else { this.want.push([k, n]); const lv = (k >> 10) % 3; if (lv < 2) { const q = (k >> 10) + 1 << 10 | (k >> 6 & 15) << 5 | (k >> 1 & 15), t = this.where.get(q); if (t) t.used = this.now; } } } // keep the coarser page while the finer one is on its way
    this.want.sort((a, b) => b[1] * (1 + (b[0] >> 10) % 3) - a[1] * (1 + (a[0] >> 10) % 3));
  },
  unpack() {
    if (!this.want.length) return false; const gl = this.gl, L = [], left = []; let asked = 0;
    for (const w of this.want) {
      const k = w[0], m = (k >> 10) / 3 | 0, lv = (k >> 10) % 3, x = k & 31, y = k >> 5 & 31; if (L.length >= this.N) { left.push(w); continue; } if (!this.mats['d' + m] || this.where.has(k)) continue; // its network has to be on the graphics card first
      const [f, o, n] = this.block(m, lv, x, y), e = this.files.get(f); if (!e || e.bad && this.now - e.bad > 600) { if (e) this.files.delete(f); if (this.busy < 6 && asked++ < 3) this.get(f); continue; } e.t = this.now; if (!e.data) continue;
      let s = null; for (const q of this.slots) if (!s || q.used < s.used) s = q; if (s.key >= 0 && s.used > this.now - 30) break; // everything in the pool is on screen
      if (s.key >= 0) { this.where.delete(s.key); this.stats.evicted++; } s.key = k; s.used = this.now; this.where.set(k, s); L.push([s, m, e.data, o, n, lv === 2 ? x : x & 7, lv === 2 ? y : y & 7]);
    }
    this.want = left; if (this.files.size > 90) for (const [k, f] of this.files) if (this.files.size > 70 && k.includes('_') && f.data && this.now - f.t > 600) this.files.delete(k);
    if (!L.length) return false; this.begin(this.size, this.size);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.hi); L.forEach(([, , b, o, n, x, y], i) => { const W = n + 4; gl.pixelStorei(gl.UNPACK_ROW_LENGTH, W); gl.texSubImage2D(gl.TEXTURE_2D, 0, i * 36, 0, 36, 36, gl.RGBA, gl.UNSIGNED_SHORT_4_4_4_4, new Uint16Array(b, o + (y * 32 * W + x * 32) * 2, 35 * W + 36)); });
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.lo); L.forEach(([, , b, o, n, x, y], i) => { const W = n / 2 + 4; gl.pixelStorei(gl.UNPACK_ROW_LENGTH, W); gl.texSubImage2D(gl.TEXTURE_2D, 0, i * 20, 0, 20, 20, gl.RGBA, gl.UNSIGNED_SHORT_4_4_4_4, new Uint16Array(b, o + (n + 4) * (n + 4) * 2 + (y * 16 * W + x * 16) * 2, 19 * W + 20)); }); gl.pixelStorei(gl.UNPACK_ROW_LENGTH, 0);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.ta, 0); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT1, gl.TEXTURE_2D, this.tb, 0);
    L.forEach(([s, m], i) => { const X = s.i % this.side * PS, Y = (s.i / this.side | 0) * PS; gl.bindBufferBase(gl.UNIFORM_BUFFER, 0, this.ubo[m]); gl.scissor(X, Y, PS, PS); gl.uniform4i(this.u.uO, X + PB, Y + PB, 0, 0); gl.uniform2i(this.u.uL, i * 36 + 2, i * 20 + 2); gl.drawArrays(gl.TRIANGLES, 0, 3); });
    this.stats.decoded += L.length; this.dirty = true; return true;
  },
  // the table says where each page is, or the closest coarser one
  index() {
    const t = this.table, gl = this.gl; t.fill(0); for (let m = 0; m < 10; m++) for (let lv = 2; lv >= 0; lv--) { const n = 32 >> lv, X = 64 - (64 >> lv), Y = m * 32, pn = n >> 1, PX = 64 - (64 >> lv + 1);
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const o = ((Y + y) * 64 + X + x) * 4, s = this.where.get(m * 3 + lv << 10 | y << 5 | x); if (s) { t[o] = s.i % this.side; t[o + 1] = s.i / this.side | 0; t[o + 2] = lv; t[o + 3] = 255; } else if (lv < 2) { const q = ((Y + (y >> 1)) * 64 + PX + (x >> 1)) * 4; t[o] = t[q]; t[o + 1] = t[q + 1]; t[o + 2] = t[q + 2]; t[o + 3] = t[q + 3]; } } }
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.tt); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 64, 320, gl.RGBA, gl.UNSIGNED_BYTE, t); this.dirty = false;
  },
  // bytes on the graphics card, and what the same textures would take stored plainly
  memory() { const lo = 2 * 10 * 512 * 512 * 4 * 4 / 3; return { used: this.size ** 2 * 8 + lo, plain: 2 * 10 * 4096 * 4096 * 4 * 4 / 3, pages: this.where.size, slots: this.slots.length, ...this.stats }; },
};
