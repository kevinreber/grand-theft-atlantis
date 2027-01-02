// ---------------------------------------------------------------------------
// gfx.js: how a frame is drawn. Sun shadows, contact shading, light shafts,
// glow and the final colour grade. Call GFX.render() instead of renderer.render().
//
// Above 'low', the scene is drawn slightly shifted each frame, often at less than
// full size, and added up over time at full size (mTime). That smooths edges and the
// random choices in pbr.js, so there is no need for 4 samples in every pixel.
//
// The scene is drawn into a floating point image in screen colours. Anything
// brighter than 1 (oGlow in the shaders, vertex colours above 1) blooms.
// ---------------------------------------------------------------------------
const GFX = {
  tier: 3, choice: 'auto', on: false, frame: 0, scale: 1, cut: true, // tiers: 3 everything, 2 the same at 77% size, 1 no depth or contact shading and 67% size, 0 small textures, no shadows or shafts
  init(renderer, scene, camera, sun, choice) {
    Object.assign(this, { r: renderer, scene, camera, sun }); this.on = renderer.capabilities.isWebGL2;
    const s = sun.shadow, R = 150; scene.add(sun.target); this.lens(R, 2048); s.bias = -.0006; s.normalBias = .22; s.radius = 1.6;
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.shadowMap.autoUpdate = false;
    const float = renderer.extensions.has('EXT_color_buffer_float') || renderer.extensions.has('EXT_color_buffer_half_float'); this.type = float ? THREE.HalfFloatType : THREE.UnsignedByteType;
    if (this.on) this.build(); { Pages.init(renderer); Lean.init(renderer); Phone.init(renderer); } this.set(choice || 'auto');
  },
  // shadows reach R units each way, drawn into a picture of `size` pixels
  lens(R, size) { const s = this.sun.shadow; if (this.R === R) return; this.R = R; s.mapSize.set(size, size); s.map?.dispose(); s.map = null; Object.assign(s.camera, { left: -R, right: R, top: R, bottom: -R, near: 1, far: 720 }); s.camera.updateProjectionMatrix(); this.frame = 0; },
  target(w, h, o = {}) { const t = new THREE.WebGLRenderTarget(w, h, { type: this.type, depthBuffer: false, ...o }); t.texture.generateMipmaps = false; return t; },
  pass(fragmentShader, uniforms, o = {}) { return new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, toneMapped: false, uniforms, fragmentShader: 'varying vec2 u;\n' + fragmentShader, vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=vec4(position.xy,0.,1.); }', ...o }); },
  build() {
    const T = () => ({ value: null }), M = () => ({ value: new THREE.Matrix4() });
    this.hist = [this.target(2, 2), this.target(2, 2)]; this.small = new THREE.WebGLRenderTarget(2, 2, { depthBuffer: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
    this.half = this.target(2, 2); this.half2 = this.target(2, 2); this.mips = [...Array(5)].map(() => this.target(2, 2));
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.quad.frustumCulled = false; this.qs = new THREE.Scene(); this.qs.add(this.quad); this.qc = new THREE.Camera();
    const DEPTH = `uniform sampler2D tD; uniform mat4 uPi; vec3 viewPos(vec2 p){ vec4 v=uPi*vec4(vec3(p,texture2D(tD,p).r)*2.-1.,1.); return v.xyz/v.w; }
      float ign(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))); }`;
    this.u = { tD: T(), uPi: M(), uCam: M(), uSh: M(), tS: T(), uOn: { value: new THREE.Vector4() }, uPx: { value: new THREE.Vector2() }, uP: { value: 1 }, uL: { value: new THREE.Vector3() } };
    const V4 = () => ({ value: new THREE.Vector4() });
    // half size: r = contact shading, g = light shafts, b = distance
    this.mHalf = this.pass(`#include <packing>
      uniform vec4 oT,uOn; uniform mat4 uCam,uSh; uniform sampler2D tS; uniform vec2 uPx; uniform float uP; uniform vec3 uL; ${OCEAN_GLSL} ${DEPTH}
      void main(){ vec3 P=viewPos(u); float n=ign(gl_FragCoord.xy), dist=length(P), ao=0., sh=0.;
        if(uOn.x>.5&&dist<160.){
          vec3 r=viewPos(u+vec2(uPx.x,0.))-P,l=P-viewPos(u-vec2(uPx.x,0.)),t=viewPos(u+vec2(0.,uPx.y))-P,b=P-viewPos(u-vec2(0.,uPx.y));
          vec3 N=normalize(cross(abs(r.z)<abs(l.z)?r:l,abs(t.z)<abs(b.z)?t:b)); float R=clamp(uP*2.6/-P.z,.004,.12);
          for(int i=0;i<10;i++){ float k=(float(i)+n)/10., a=(float(i)*2.39996)+n*6.2832; vec3 v=viewPos(u+vec2(cos(a),sin(a)*uPx.y/uPx.x)*R*sqrt(k)*vec2(1.,1.))-P; float vv=dot(v,v); ao+=max(dot(v,N)-.02*-P.z*.12-.03,0.)/(vv+.12)*smoothstep(9.,2.,vv); }
          ao=clamp(ao*.24,0.,.85)*smoothstep(160.,70.,dist);
        }
        if(uOn.y>.5&&oT.w<.5){
          vec3 o=uCam[3].xyz,d=normalize((uCam*vec4(P,0.)).xyz); float L=min(dist,190.);
          for(int i=0;i<12;i++){ float t=(float(i)+n)/12.; t=t*t*L*.85+t*L*.15; vec3 p=o+d*t; float up=${SURF.toFixed(1)}-p.y; if(up<0.) continue;
            vec2 q=p.xz+uL.xz/uL.y*up; float c=texture2D(oN,q*.0085+vec2(oT.x*.0022,oT.x*.0013)).b*.6+texture2D(oN,q*.021-vec2(oT.x*.003,0.)).b*.4; c=smoothstep(.47,.68,c);
            if(uOn.z>.5){ vec4 s=uSh*vec4(p,1.); if(all(lessThan(abs(s.xy-.5),vec2(.49)))) c*=step(s.z-.002,unpackRGBAToDepth(texture2D(tS,s.xy))); }
            sh+=c*exp(-up*.0085-t*.006)*(.35+t/L); }
          sh*=.17*min(L/90.,1.)*(.45+.75*pow(max(dot(d,uL),0.),2.));
        }
        gl_FragColor=vec4(1.-ao,sh,min(dist,900.)/900.,1.); }`, { ...OC, ...this.u });
    this.mBlur = this.pass(`uniform sampler2D tA; uniform vec2 uPx; void main(){ vec4 c=texture2D(tA,u); float a=0.,w=0.,s=0.;
        for(int i=-1;i<=2;i++) for(int j=-1;j<=2;j++){ vec4 t=texture2D(tA,u+(vec2(i,j)-.5)*uPx); float k=1./(1.+abs(t.b-c.b)/max(c.b,.004)*60.); a+=t.r*k; w+=k; s+=t.g; }
        gl_FragColor=vec4(a/w,s/16.,c.b,1.); }`, { tA: T(), uPx: this.u.uPx });
    this.mBright = this.pass(`uniform sampler2D tA; uniform vec2 uPx; void main(){ vec3 c=vec3(0.); for(int i=0;i<4;i++) c+=min(max(texture2D(tA,u+(vec2(i&1,i>>1)-.5)*uPx).rgb-.93,0.),3.); gl_FragColor=vec4(c*.25,1.); }`, { tA: T(), uPx: { value: new THREE.Vector2() } });
    this.mDown = this.pass(`uniform sampler2D tA; uniform vec2 uPx; void main(){ vec3 c=texture2D(tA,u).rgb*.2; for(int i=0;i<4;i++) c+=texture2D(tA,u+(vec2(i&1,i>>1)*2.-1.)*uPx).rgb*.2; gl_FragColor=vec4(c,1.); }`, this.mBright.uniforms);
    this.mUp = this.pass(`uniform sampler2D tA; uniform vec2 uPx; void main(){ vec3 c=texture2D(tA,u).rgb*.25; for(int i=-1;i<=1;i++) for(int j=-1;j<=1;j++) if(i!=0||j!=0) c+=texture2D(tA,u+vec2(i,j)*uPx).rgb*((i==0||j==0)?.125:.0625); gl_FragColor=vec4(c,1.); }`, this.mBright.uniforms, { transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor });
    // one pixel in 256 of the pages the surfaces asked for, a different one each frame
    this.mWant = this.pass(`uniform sampler2D tW; uniform vec2 uO; void main(){ gl_FragColor=texelFetch(tW,min(ivec2(gl_FragCoord.xy)*16+ivec2(uO),textureSize(tW,0)-1),0); }`, { tW: T(), uO: { value: new THREE.Vector2() } });
    // add this frame to the ones before it
    this.mTime = this.pass(`uniform sampler2D tA,tW,tD,tP; uniform vec4 uS,uHero,uJ; uniform mat4 uPi,uCam,uPV,uMv;
      vec3 yc(vec3 c){ return vec3(dot(c,vec3(.25,.5,.25)),dot(c,vec3(.5,0.,-.5)),dot(c,vec3(-.25,.5,-.25))); } vec3 cy(vec3 c){ return vec3(c.x+c.y-c.z,c.x+c.z,c.x-c.y-c.z); }
      vec3 old(vec2 p){ vec2 q=p*uS.zw, c=floor(q-.5)+.5, f=q-c, a=f*(-.5+f*(1.-.5*f)), b=1.+f*f*(-2.5+1.5*f), d=f*(.5+f*(2.-1.5*f)), e=f*f*(-.5+.5*f), m=b+d; vec2 t0=(c-1.)/uS.zw, t1=(c+d/m)/uS.zw, t2=(c+2.)/uS.zw;
        vec4 s=vec4(texture2D(tP,vec2(t1.x,t0.y)).rgb,1.)*m.x*a.y+vec4(texture2D(tP,vec2(t0.x,t1.y)).rgb,1.)*a.x*m.y+vec4(texture2D(tP,t1).rgb,1.)*m.x*m.y+vec4(texture2D(tP,vec2(t2.x,t1.y)).rgb,1.)*e.x*m.y+vec4(texture2D(tP,vec2(t1.x,t2.y)).rgb,1.)*m.x*e.y; return max(s.rgb/s.a,0.); }
      void main(){ vec2 o=u*uS.xy; ivec2 b=ivec2(floor(o+uJ.xy)), top=ivec2(uS.xy)-1, nb=b; float z=2., W=0., pk=0.; vec3 C=vec3(0.),m=vec3(0.),v=vec3(0.);
        for(int i=-1;i<2;i++) for(int j=-1;j<2;j++){ ivec2 t=clamp(b+ivec2(i,j),ivec2(0),top); vec3 c=yc(min(texelFetch(tA,t,0).rgb,8.)); vec2 d=vec2(b+ivec2(i,j))+.5-uJ.xy-o; float k=exp(-2.3*dot(d,d)), q=texelFetch(tD,t,0).r; pk=max(pk,k); k/=1.+c.x; C+=c*k; W+=k; m+=c; v+=c*c; if(q<z){ z=q; nb=t; } }
        C/=W; m/=9.; v=sqrt(max(v/9.-m*m,0.));
        vec2 n=(vec2(nb)+.5)/uS.xy; vec4 w=uPi*vec4(vec3(n,z)*2.-1.,1.); w=uCam*(w/w.w); float still=texelFetch(tW,nb,0).a; bool me=still<.5&&distance(w.xyz,uHero.xyz)<uHero.w; if(me) w=uMv*w;
        vec4 q=uPV*w; vec2 p=u+(q.xy/q.w*.5+.5)-(n-uJ.xy/uS.xy);
        if(uJ.z>.5||q.w<=0.||p!=clamp(p,0.,1.)){ gl_FragColor=vec4(cy(C),1.); return; }
        float dots=step(still,.1), mov=step(still,.5), slide=min(length((p-u)*uS.zw)*.04,1.); vec3 h=yc(old(p)), e=v*mix(1.35,1.,max(mov,slide))+.004, f=h-m; float over=max(max(abs(f.x/e.x),abs(f.y/e.y)),abs(f.z/e.z)); if(over>1.) h=m+f/over;
        float a=mix(.035,.085,pk)*(1.+mov*(me?1.:2.5)+slide*.7); a=max(a,dots*.6); float hk=(1.-a)/(1.+h.x), ck=a/(1.+C.x);
        gl_FragColor=vec4(max(cy((h*hk+C*ck)/(hk+ck)),0.),1.); }`, { tA: T(), tW: T(), tD: this.u.tD, tP: T(), uS: V4(), uHero: V4(), uJ: V4(), uPi: this.u.uPi, uCam: this.u.uCam, uPV: M(), uMv: M() });
    this.mOut = this.pass(`uniform sampler2D tA,tH,tB; uniform vec4 oT,uOn; ${OCEAN_GLSL}
      void main(){ vec3 c=texture2D(tA,u).rgb; if(uOn.w>0.){ ivec2 i=ivec2(gl_FragCoord.xy), t=textureSize(tA,0)-1; vec3 a=texelFetch(tA,min(i+ivec2(1,0),t),0).rgb,b=texelFetch(tA,max(i-ivec2(1,0),0),0).rgb,d=texelFetch(tA,min(i+ivec2(0,1),t),0).rgb,e=texelFetch(tA,max(i-ivec2(0,1),0),0).rgb; c=clamp(c+(c-(a+b+d+e)*.25)*uOn.w,min(c,min(min(a,b),min(d,e))),max(c,max(max(a,b),max(d,e)))); } vec4 h=texture2D(tH,u); float d=h.b*900., clear=exp(-pow(d*oT.z,1.35)), l=dot(c,vec3(.3,.59,.11));
        if(uOn.x>.5) c*=mix(vec3(1.),mix(vec3(h.r),vec3(1.),oMid.rgb*.25),clear*(1.-smoothstep(.75,1.1,l)));
        if(uOn.y>.5) c+=h.g*oT.y*mix(oUp.rgb,vec3(1.),.25);
        c+=texture2D(tB,u).rgb*.42;
        c=mix(c,.82+.18*(1.-exp((.82-c)/.18)),step(.82,c));                       // roll off highlights instead of clipping
        c=mix(vec3(dot(c,vec3(.3,.59,.11))),c,1.12); c=mix(c,c*c*(3.-2.*c),.28);    // a touch more colour and contrast
        vec2 v=u-.5; c*=1.-dot(v,v)*.5; c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/255.;
        gl_FragColor=vec4(c,1.); }`, { ...OC, tA: T(), tH: T(), tB: T(), uOn: this.u.uOn });
  },
  // the picture the scene is drawn into: one shifted sample and a second picture for the pages, or 4 samples on 'low'
  setup() {
    const t = this.time = this.tier > 0 || Phone.on; if (this.main) { this.main.depthTexture.dispose(); this.main.dispose(); } const depthTexture = new THREE.DepthTexture(4, 4, THREE.UnsignedIntType), m = this.main = t ? new THREE.WebGLMultipleRenderTargets(4, 4, 2, { depthTexture, generateMipmaps: false }) : this.target(4, 4, { samples: 4, depthBuffer: true, depthTexture });
    m.isXRRenderTarget = true; m.texture.colorSpace = THREE.SRGBColorSpace; this.mainTex = t ? m.texture[0] : m.texture; if (t) { m.texture[0].type = this.type; m.texture[1].minFilter = m.texture[1].magFilter = THREE.NearestFilter; } // isXRRenderTarget makes three.js apply tone mapping here, as it does on screen
    Pages.resize(t ? [0, 15, 20, 24][this.tier] : 0); OC.pQ.value.x = this.tier === 1 && Phone.on ? .9 : this.tier; // .9: medium without the grain that is finer than any texture
  },
  resize() {
    if (!this.on) return; if (!this.main) this.setup(); const v = this.r.getDrawingBufferSize(new THREE.Vector2()), k = this.time ? [.52, .67, .77, 1][this.tier] * this.scale : 1; for (const h of this.hist) h.setSize(this.time ? v.x : 2, this.time ? v.y : 2); this.cut = true;
    let w = Math.max(4, Math.round(v.x * k)), h = Math.max(4, Math.round(v.y * k)); this.main.setSize(w, h); this.small.setSize(Math.max(1, w >> 4), Math.max(1, h >> 4));
    w = Math.max(2, w >> 1); h = Math.max(2, h >> 1); const q = Phone.on ? 1 : 0; this.half.setSize(w >> q, h >> q); this.half2.setSize(w >> q, h >> q); this.u.uPx.value.set(1 / this.half.width, 1 / this.half.height); for (const m of this.mips) { m.setSize(w, h); w = Math.max(2, w >> 1); h = Math.max(2, h >> 1); }
  },
  // 'auto' starts at the top and steps down if the frame rate drops
  set(choice) { this.choice = choice; this.scale = 1; this.apply({ ultra: 3, high: 2, medium: 1, low: 0 }[choice] ?? (TOUCH ? 1 : 3)); },
  apply(t) { this.tier = t; Phone.on = !!Phone.worker && t < 2; if (Phone.on) this.lens(100, 1024); else this.lens(150, 2048); const s = t > 0; if (this.sun.castShadow !== s) { this.sun.castShadow = s; this.frame = 0; } if (this.on) { this.setup(); this.resize(); } },
  slower() { if (this.choice !== 'auto' || !this.tier) return false; if (this.time && this.scale > .8) { this.scale -= .12; this.resize(); } else { this.scale = 1; this.apply(this.tier - 1); } return true; },
  blit(m, to) { this.quad.material = m; this.r.setRenderTarget(to); this.r.render(this.qs, this.qc); },
  shadows() {
    const { sun, camera } = this, d = this._d ??= V(), f = this._f ??= V(), m = this._m ??= new THREE.Matrix4(), i = this._i ??= new THREE.Matrix4();
    // Bootstrap immediately, then scan on odd frames away from shadow refreshes.
    if (!this.frame || this.frame % 30 === 25) { const all = Lean.every; all.length = 0; this.scene.traverse(o => { if (o.isMesh && o.frustumCulled && o.geometry.attributes.position) all.push(o); if (o.isInstancedMesh) Lean.herd(o); if (o.isMesh && o.material.isMeshLambertMaterial) { const c = !o.material.transparent; o.castShadow = c && !o.userData.nocast; o.receiveShadow = c; } if (o.isPoints && o.material.blending === THREE.AdditiveBlending) Object.assign(o.material, { blending: THREE.CustomBlending, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor }); if (o.userData.far) this.far = (this.far || new Set()).add(o); }); }
    if (this.far) for (const o of this.far) { const d = o.boundingSphere.center.distanceTo(camera.position) - o.boundingSphere.radius; o.visible = d < o.userData.far; if (o.userData.reef) Reef.swap(o, d); }
    Reef.update(camera); d.copy(sun.position).normalize(); d.y = Math.max(d.y, .55); d.normalize();        // keep dusk shadows a sensible length
    camera.getWorldDirection(f); f.y = 0; f.normalize().multiplyScalar(this.R * .567).add(camera.position); f.y = camera.position.y * .6;
    m.lookAt(d, _zero, THREE.Object3D.DEFAULT_UP); i.copy(m).invert(); const k = 2 * this.R / this.sun.shadow.mapSize.x; f.applyMatrix4(i); f.x = Math.round(f.x / k) * k; f.y = Math.round(f.y / k) * k; f.applyMatrix4(m); // whole texels, so edges don't crawl
    sun.target.position.copy(f); sun.position.copy(f).addScaledVector(d, 360); Object.assign(OC.oSun.value, { x: d.x, y: d.y, z: d.z });
    if (this.tier > 0 && this.frame % (Phone.on ? 3 : 2) === 0) this.r.shadowMap.needsUpdate = true;
  },
  render() {
    const { r, scene, camera, u, tier, mips } = this; this.shadows(); this.frame++;
    if (!Rooms.ready) Rooms.tick(r); const post = this.on, shafts = post && tier > 0; world.rays.visible = !shafts;
    if (!post) { r.setRenderTarget(null); return r.render(scene, camera); }
    Pages.frame(); const e = camera.projectionMatrix.elements, e8 = e[8], e9 = e[9], W = this.main.width, H = this.main.height, jx = this.time ? halton(this.frame % 16 + 1, 2) - .5 : 0, jy = this.time ? halton(this.frame % 16 + 1, 3) - .5 : 0;
    const PV = this._pv ??= new THREE.Matrix4(); camera.updateMatrixWorld(); PV.multiplyMatrices(camera.projectionMatrix, (this._vi ??= new THREE.Matrix4()).copy(camera.matrixWorld).invert()); e[8] -= 2 * jx / W; e[9] -= 2 * jy / H; camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert(); OC.pQ.value.y = this.frame % 64;
    Phone.t++; Lean.frame(camera, H); Lean.pick(camera, H); r.setRenderTarget(this.main); scene.matrixWorldAutoUpdate = false; Lean.move(scene, false); r.render(scene, camera); scene.matrixWorldAutoUpdate = true; Lean.putBack(); Lean.ask(camera);
    const map = this.sun.shadow.map; u.uOn.value.set(tier > 1 ? 1 : 0, shafts && OC.oT.value.y > .02 ? 1 : 0, map && tier > 0 ? 1 : 0, this.time ? .4 : 0); u.tD.value = this.main.depthTexture; u.uPi.value.copy(camera.projectionMatrixInverse); u.uCam.value.copy(camera.matrixWorld); u.uP.value = camera.projectionMatrix.elements[0] * .5;
    if (map) { u.tS.value = map.texture; u.uSh.value.copy(this.sun.shadow.matrix); } u.uL.value.copy(OC.oSun.value);
    this.blit(this.mHalf, this.half); this.mBlur.uniforms.tA.value = this.half.texture; this.blit(this.mBlur, this.half2);
    let pic = this.mainTex;
    if (this.time) {
      const w = this.mWant.uniforms, t = this.mTime.uniforms, [now, old] = this.frame & 1 ? this.hist : [this.hist[1], this.hist[0]], g = hero?.group, last = this._last ??= { pv: new THREE.Matrix4(), g: new THREE.Matrix4(), at: V() };
      if (!Pages.wait && Pages.side > 0) { w.tW.value = this.main.texture[1]; w.uO.value.set(this.frame * 7 % 16, this.frame * 11 % 16); this.blit(this.mWant, this.small); Pages.ask(this.small); }
      if (camera.position.distanceTo(last.at) > 25) this.cut = true; last.at.copy(camera.position);
      t.tA.value = pic; t.tW.value = this.main.texture[1]; t.tP.value = old.texture; t.uS.value.set(W, H, now.width, now.height); t.uJ.value.set(jx, jy, this.cut ? 1 : 0, 0); t.uPV.value.copy(last.pv); if (g) { t.uHero.value.set(g.position.x, g.position.y, g.position.z, 9); t.uMv.value.copy(g.matrixWorld).invert().premultiply(last.g); last.g.copy(g.matrixWorld); }
      this.blit(this.mTime, now); last.pv.copy(PV); this.cut = false; pic = now.texture;
    }
    e[8] = e8; e[9] = e9; camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    const b = this.mBright.uniforms, src = (t, m, to) => { b.tA.value = t.texture; b.uPx.value.set(1 / t.width, 1 / t.height); this.blit(m, to); };
    b.tA.value = pic; b.uPx.value.set(1 / W, 1 / H); this.blit(this.mBright, mips[0]); for (let i = 1; i < 5; i++) src(mips[i - 1], this.mDown, mips[i]);
    r.autoClear = false; for (let i = 4; i > 0; i--) src(mips[i], this.mUp, mips[i - 1]); r.autoClear = true;
    const o = this.mOut.uniforms; o.tA.value = pic; o.tH.value = this.half2.texture; o.tB.value = mips[0].texture; this.blit(this.mOut, null);
  },
};
const _zero = V();
const halton = (i, b) => { let f = 1, r = 0; while (i) { f /= b; r += f * (i % b); i = i / b | 0; } return r; };
// soften the edge of the shadowed area so it never shows as a line
THREE.ShaderChunk.shadowmap_pars_fragment = THREE.ShaderChunk.shadowmap_pars_fragment.replace('return shadow;', 'vec2 sE=abs(shadowCoord.xy-.5); return mix(shadow,1.,smoothstep(.42,.495,max(sE.x,sE.y)));');
