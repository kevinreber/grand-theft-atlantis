// ---------------------------------------------------------------------------
// gfx.js: how a frame is drawn. Sun shadows, contact shading, light shafts,
// glow and the final colour grade. Call GFX.render() instead of renderer.render().
//
// The scene is drawn into a floating point image in screen colours. Anything
// brighter than 1 (oGlow in the shaders, vertex colours above 1) blooms.
// ---------------------------------------------------------------------------
const GFX = {
  tier: 2, choice: 'auto', on: false, frame: 0,       // tiers: 2 everything, 1 no contact shading, 0 no shadows or shafts
  init(renderer, scene, camera, sun, choice) {
    Object.assign(this, { r: renderer, scene, camera, sun }); this.on = renderer.capabilities.isWebGL2;
    const s = sun.shadow, R = 150; scene.add(sun.target); s.mapSize.set(2048, 2048); s.bias = -.0006; s.normalBias = .22; s.radius = 1.6;
    Object.assign(s.camera, { left: -R, right: R, top: R, bottom: -R, near: 1, far: 720 }); s.camera.updateProjectionMatrix();
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.shadowMap.autoUpdate = false;
    const float = renderer.extensions.has('EXT_color_buffer_float') || renderer.extensions.has('EXT_color_buffer_half_float'); this.type = float ? THREE.HalfFloatType : THREE.UnsignedByteType;
    if (this.on) this.build(); this.set(choice || 'auto');
  },
  target(w, h, o = {}) { const t = new THREE.WebGLRenderTarget(w, h, { type: this.type, depthBuffer: false, ...o }); t.texture.generateMipmaps = false; return t; },
  pass(fragmentShader, uniforms, o = {}) { return new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, toneMapped: false, uniforms, fragmentShader: 'varying vec2 u;\n' + fragmentShader, vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=vec4(position.xy,0.,1.); }', ...o }); },
  build() {
    const T = () => ({ value: null }), M = () => ({ value: new THREE.Matrix4() });
    this.main = this.target(4, 4, { samples: 4, depthBuffer: true, depthTexture: new THREE.DepthTexture(4, 4, THREE.UnsignedIntType) });
    this.main.isXRRenderTarget = true; this.main.texture.colorSpace = THREE.SRGBColorSpace; // makes three.js apply tone mapping here, as it does on screen
    this.half = this.target(2, 2); this.half2 = this.target(2, 2); this.mips = [...Array(5)].map(() => this.target(2, 2));
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.quad.frustumCulled = false; this.qs = new THREE.Scene(); this.qs.add(this.quad); this.qc = new THREE.Camera();
    const DEPTH = `uniform sampler2D tD; uniform mat4 uPi; vec3 viewPos(vec2 p){ vec4 v=uPi*vec4(vec3(p,texture2D(tD,p).r)*2.-1.,1.); return v.xyz/v.w; }
      float ign(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))); }`;
    this.u = { tD: T(), uPi: M(), uCam: M(), uSh: M(), tS: T(), uOn: { value: new THREE.Vector4() }, uPx: { value: new THREE.Vector2() }, uP: { value: 1 }, uL: { value: new THREE.Vector3() } };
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
    this.mOut = this.pass(`uniform sampler2D tA,tH,tB; uniform vec4 oT,uOn; ${OCEAN_GLSL}
      void main(){ vec3 c=texture2D(tA,u).rgb; vec4 h=texture2D(tH,u); float d=h.b*900., clear=exp(-pow(d*oT.z,1.35)), l=dot(c,vec3(.3,.59,.11));
        if(uOn.x>.5) c*=mix(vec3(1.),mix(vec3(h.r),vec3(1.),oMid.rgb*.25),clear*(1.-smoothstep(.75,1.1,l)));
        if(uOn.y>.5) c+=h.g*oT.y*mix(oUp.rgb,vec3(1.),.25);
        c+=texture2D(tB,u).rgb*.42;
        c=mix(c,.82+.18*(1.-exp((.82-c)/.18)),step(.82,c));                       // roll off highlights instead of clipping
        c=mix(vec3(dot(c,vec3(.3,.59,.11))),c,1.12); c=mix(c,c*c*(3.-2.*c),.28);    // a touch more colour and contrast
        vec2 v=u-.5; c*=1.-dot(v,v)*.5; c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/255.;
        gl_FragColor=vec4(c,1.); }`, { ...OC, tA: T(), tH: T(), tB: T(), uOn: this.u.uOn });
  },
  resize() {
    if (!this.on) return; const v = this.r.getDrawingBufferSize(new THREE.Vector2()); let w = v.x, h = v.y; this.main.setSize(w, h);
    w = Math.max(2, w >> 1); h = Math.max(2, h >> 1); this.half.setSize(w, h); this.half2.setSize(w, h); this.u.uPx.value.set(1 / w, 1 / h); for (const m of this.mips) { m.setSize(w, h); w = Math.max(2, w >> 1); h = Math.max(2, h >> 1); }
  },
  // 'auto' starts at the top and steps down if the frame rate drops
  set(choice) { this.choice = choice; this.apply({ high: 2, medium: 1, low: 0 }[choice] ?? 2); },
  apply(t) { this.tier = t; const s = t > 0; if (this.sun.castShadow !== s) { this.sun.castShadow = s; this.frame = 0; } },
  slower() { if (this.choice !== 'auto' || !this.tier) return false; this.apply(this.tier - 1); return true; },
  blit(m, to) { this.quad.material = m; this.r.setRenderTarget(to); this.r.render(this.qs, this.qc); },
  shadows() {
    const { sun, camera } = this, d = this._d ??= V(), f = this._f ??= V(), m = this._m ??= new THREE.Matrix4(), i = this._i ??= new THREE.Matrix4();
    if (this.frame % 30 === 0) this.scene.traverse(o => { if (o.isMesh && o.material.isMeshLambertMaterial) { const c = !o.material.transparent; o.castShadow = c && !o.userData.nocast; o.receiveShadow = c; } if (o.userData.far) this.far = (this.far || new Set()).add(o); });
    if (this.far) for (const o of this.far) o.visible = o.boundingSphere.center.distanceTo(camera.position) - o.boundingSphere.radius < o.userData.far;
    d.copy(sun.position).normalize(); d.y = Math.max(d.y, .55); d.normalize();        // keep dusk shadows a sensible length
    camera.getWorldDirection(f); f.y = 0; f.normalize().multiplyScalar(85).add(camera.position); f.y = camera.position.y * .6;
    m.lookAt(d, _zero, THREE.Object3D.DEFAULT_UP); i.copy(m).invert(); const k = 300 / 2048; f.applyMatrix4(i); f.x = Math.round(f.x / k) * k; f.y = Math.round(f.y / k) * k; f.applyMatrix4(m); // whole texels, so edges don't crawl
    sun.target.position.copy(f); sun.position.copy(f).addScaledVector(d, 360); Object.assign(OC.oSun.value, { x: d.x, y: d.y, z: d.z });
    if (this.tier > 0 && this.frame % 2 === 0) this.r.shadowMap.needsUpdate = true;
  },
  render() {
    const { r, scene, camera, u, tier, mips } = this; this.shadows(); this.frame++;
    const post = this.on, shafts = post && tier > 0; world.rays.visible = !shafts;
    if (!post) { r.setRenderTarget(null); return r.render(scene, camera); }
    r.setRenderTarget(this.main); r.render(scene, camera);
    const map = this.sun.shadow.map; u.uOn.value.set(tier > 1 ? 1 : 0, shafts && OC.oT.value.y > .02 ? 1 : 0, map && tier > 0 ? 1 : 0, 0); u.tD.value = this.main.depthTexture; u.uPi.value.copy(camera.projectionMatrixInverse); u.uCam.value.copy(camera.matrixWorld); u.uP.value = camera.projectionMatrix.elements[0] * .5;
    if (map) { u.tS.value = map.texture; u.uSh.value.copy(this.sun.shadow.matrix); } u.uL.value.copy(OC.oSun.value);
    this.blit(this.mHalf, this.half); this.mBlur.uniforms.tA.value = this.half.texture; this.blit(this.mBlur, this.half2);
    const b = this.mBright.uniforms, src = (t, m, to) => { b.tA.value = t.texture; b.uPx.value.set(1 / t.width, 1 / t.height); this.blit(m, to); };
    src(this.main, this.mBright, mips[0]); for (let i = 1; i < 5; i++) src(mips[i - 1], this.mDown, mips[i]);
    r.autoClear = false; for (let i = 4; i > 0; i--) src(mips[i], this.mUp, mips[i - 1]); r.autoClear = true;
    const o = this.mOut.uniforms; o.tA.value = this.main.texture; o.tH.value = this.half2.texture; o.tB.value = mips[0].texture; this.blit(this.mOut, null);
  },
};
const _zero = V();
// soften the edge of the shadowed area so it never shows as a line
THREE.ShaderChunk.shadowmap_pars_fragment = THREE.ShaderChunk.shadowmap_pars_fragment.replace('return shadow;', 'vec2 sE=abs(shadowCoord.xy-.5); return mix(shadow,1.,smoothstep(.42,.495,max(sE.x,sE.y)));');
