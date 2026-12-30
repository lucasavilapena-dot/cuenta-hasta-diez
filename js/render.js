// Imagen: escena en alto rango dinámico, resplandor, revelado de película y efectos de miedo.
import * as THREE from 'three';
const VS = 'varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }';
export const QUAL = { baja: { pr: .8, sh: 512, aa: 0, far: 26 }, media: { pr: 1, sh: 1024, aa: 4, far: 34 }, alta: { pr: 1.6, sh: 2048, aa: 4, far: 46 } };
export class Render {
  constructor(canvas, q) {
    const r = this.r = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false }); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.toneMapping = THREE.NoToneMapping; r.info.autoReset = false; r.setClearColor(0x000000, 1);
    this.scene = new THREE.Scene(); this.scene.fog = new THREE.FogExp2(0x04070a, .042); this.cam = new THREE.PerspectiveCamera(74, 1, .045, 80); this.cam.rotation.order = 'YXZ'; this.scene.add(this.cam); this.scale = 1; this.ms = 16; this.auto = true;
    this.q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.q.frustumCulled = false; this.qs = new THREE.Scene(); this.qs.add(this.q); this.oc = new THREE.Camera();
    const M = (u, f) => new THREE.ShaderMaterial({ uniforms: u, vertexShader: VS, fragmentShader: f, depthTest: false, depthWrite: false }); const T = () => ({ value: null });
    this.down = M({ a: T(), p: { value: new THREE.Vector2() }, k: { value: 0 } }, `varying vec2 v; uniform sampler2D a; uniform vec2 p; uniform float k; void main(){ vec3 c=texture2D(a,v).rgb*4.; c+=texture2D(a,v+p*vec2(1,1)).rgb+texture2D(a,v+p*vec2(-1,1)).rgb+texture2D(a,v+p*vec2(1,-1)).rgb+texture2D(a,v+p*vec2(-1,-1)).rgb; c/=8.; if(k>0.){ c=min(c,vec3(12.)); float l=max(c.r,max(c.g,c.b)); c*=smoothstep(.35,1.6,l)*.8+.06; } gl_FragColor=vec4(c,1.); }`);
    this.up = M({ a: T(), b: T(), p: { value: new THREE.Vector2() } }, `varying vec2 v; uniform sampler2D a,b; uniform vec2 p; void main(){ vec3 c=vec3(0.); for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){ float w=(i==0?2.:1.)*(j==0?2.:1.); c+=texture2D(a,v+p*vec2(float(i),float(j))).rgb*w; } gl_FragColor=vec4(c/16.+texture2D(b,v).rgb,1.); }`);
    this.fx = { fear: 0, hurt: 0, black: 1, white: 0, slat: 0, bed: 0, lid: 0, red: 0, tape: 0, expo: 1, zoom: 0 };
    this.fin = M({ a: T(), b: T(), t: { value: 0 }, asp: { value: 1 }, px: { value: new THREE.Vector2() }, fear: { value: 0 }, hurt: { value: 0 }, black: { value: 0 }, white: { value: 0 }, slat: { value: 0 }, bed: { value: 0 }, lid: { value: 0 }, red: { value: 0 }, tape: { value: 0 }, expo: { value: 1 }, zoom: { value: 0 }, look: { value: this.look = new THREE.Vector3(0, 0, .75) } }, `
      varying vec2 v; uniform sampler2D a,b; uniform vec3 look; uniform float t,asp,fear,hurt,black,white,slat,bed,lid,red,tape,expo,zoom; uniform vec2 px;
      float h(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
      vec3 aces(vec3 x){ const mat3 A=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777),B=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602); x=A*x; x=(x*(x+.0245786)-.000090537)/(x*(.983729*x+.4329510)+.238081); return clamp(B*x,0.,1.); }
      void main(){
        vec2 c=v-.5; float r=length(c*vec2(asp,1.)); vec2 u=v;
        u-=c*zoom*.14; u+=c*r*r*(.03+.10*fear*(.6+.4*sin(t*2.1))); u.x+=(sin(v.y*26.+t*7.)*.0016+sin(v.y*61.-t*11.)*.0008)*(fear*fear*1.1+hurt*2.2);
        if(tape>0.){ float ln=floor(v.y*220.); u.x+=(h(vec2(ln,floor(t*22.)))-.5)*.02*tape*step(.93,h(vec2(floor(v.y*18.),floor(t*9.)))); }
        u=1.-abs(1.-abs(u)); // fuera de la imagen se refleja el borde, en vez de estirar la última fila
        float ca=(.0010+.0035*fear*fear+.009*hurt)*(.4+r*1.6); vec2 d=normalize(c+1e-5)*ca; vec3 s=vec3(texture2D(a,u+d).r,texture2D(a,u).g,texture2D(a,u-d).b);
        vec3 bl=texture2D(b,u).rgb; s+=bl*(.17+.12*hurt); s*=2.0*expo;
        s=aces(s); float l=dot(s,vec3(.3,.59,.11)); s=mix(vec3(l),s,mix(.86,.45,fear*.7)); s=mix(s,s*vec3(.96,1.02,1.0)+vec3(.0,.0012,.001),1.);
        s*=1.-smoothstep(.35,1.05,r*(1.+fear*.35))*(.62+.3*fear); s=mix(s,vec3(l*1.1,l*.10,l*.07),red);
        if(slat>0.||bed>0.){ // rayo de este píxel girado al espacio del mueble: q = punto (en metros) donde corta la puerta, a 30 cm de los ojos
          vec3 e=vec3(c.x*2.*look.z*asp,c.y*2.*look.z,-1.); float cp=cos(look.y),sp=sin(look.y),cy=cos(look.x),sy=sin(look.x);
          e=vec3(e.x,e.y*cp-e.z*sp,e.y*sp+e.z*cp); e=vec3(e.x*cy+e.z*sy,e.y,-e.x*sy+e.z*cy); float fr=max(-e.z,.02); vec2 q=e.xy/fr*.30; float side=smoothstep(.16,.05,-e.z);
          if(slat>0.){ float w=fwidth(q.y)*18.; float ra=smoothstep(.27-w,.38+w,abs(fract(q.y*21.)-.5)); float marco=max(smoothstep(.37,.40,abs(q.x)),max(smoothstep(.40,.43,q.y),smoothstep(-.50,-.53,q.y))); float m=max(max(ra,marco),max(smoothstep(.0115,.0085,abs(q.x)),side));
            float gr=.6+.25*sin(q.y*760.+sin(q.x*11.+q.y*30.)*2.5)+.15*sin(q.y*2100.+q.x*23.); s=mix(s,mix(s,vec3(.0105,.0072,.0046)*gr*(1.-.6*side)*(.5+.5*smoothstep(.55,.1,length(q))),m),slat); }
          if(bed>0.) s*=mix(1.,smoothstep(.128,.108,q.y+sin(q.x*21.)*.004+sin(q.x*83.)*.0015)*(1.-side)*(.35+.65*smoothstep(.75,.35,abs(q.x))),bed); }
        if(lid>0.){ float o=(1.-lid)*.75; s*=smoothstep(o,o*.6-.02,abs(c.y)+c.x*c.x*.25); }
        float g=h(gl_FragCoord.xy+fract(t)*vec2(311.,173.))-.5; s+=g*(.005+.034*sqrt(l)+.02*fear*fear+.06*tape)*(1.-l*.7); s=mix(s,vec3(.93,.95,.92),white); s*=1.-black;
        s=mix(s*12.92,1.055*pow(max(s,vec3(.0031308)),vec3(1./2.4))-.055,step(.0031308,s)); gl_FragColor=vec4(s+(h(gl_FragCoord.xy+7.)-.5)/255.,1.);
      }`);
    this.setQ(q || 'media'); addEventListener('resize', () => this.size()); this.size();
  }
  fov(f) { if (Math.abs(this.cam.fov - f) > .01) { this.cam.fov = f; this.cam.updateProjectionMatrix(); } }
  setQ(n) { this.qn = n; this.Q = QUAL[n]; this.scale = 1; this.auto = true; this.size(); if (this.spot) { this.spot.shadow.mapSize.set(this.Q.sh, this.Q.sh); if (this.spot.shadow.map) { this.spot.shadow.map.dispose(); this.spot.shadow.map = null; } } }
  size() {
    const w = innerWidth, h = innerHeight, p = Math.min(devicePixelRatio || 1, this.Q.pr) * this.scale, W = Math.max(2, Math.round(w * p)), H = Math.max(2, Math.round(h * p)); this.r.setPixelRatio(1); this.r.setSize(W, H, false); this.cam.aspect = w / h; this.cam.updateProjectionMatrix();
    for (const t of [this.t, ...(this.ts || [])]) t && t.dispose(); const o = { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }; this.t = new THREE.WebGLRenderTarget(W, H, { ...o, depthBuffer: true, samples: this.Q.aa }); this.ts = []; let a = W, b = H; for (let i = 0; i < 5; i++) { a = Math.max(2, a >> 1); b = Math.max(2, b >> 1); this.ts.push(new THREE.WebGLRenderTarget(a, b, o)); } this.us = this.ts.slice(0, 4).map(t => new THREE.WebGLRenderTarget(t.width, t.height, o)); this.ts.push(...this.us); this.W = W; this.H = H;
  }
  pass(m, t) { this.q.material = m; this.r.setRenderTarget(t); this.r.render(this.qs, this.oc); }
  draw(dt, t) {
    const r = this.r; r.info.reset(); r.setRenderTarget(this.t); r.render(this.scene, this.cam); this.calls = r.info.render.calls; this.tris = r.info.render.triangles; let s = this.t;
    for (let i = 0; i < 5; i++) { const u = this.down.uniforms; u.a.value = s.texture; u.p.value.set(1 / s.width, 1 / s.height); u.k.value = i ? 0 : 1; this.pass(this.down, this.ts[i]); s = this.ts[i]; }
    for (let i = 3; i >= 0; i--) { const u = this.up.uniforms; u.a.value = s.texture; u.b.value = this.ts[i].texture; u.p.value.set(1 / s.width, 1 / s.height); this.pass(this.up, this.us[i]); s = this.us[i]; }
    const u = this.fin.uniforms; u.a.value = this.t.texture; u.b.value = s.texture; u.t.value = t % 100; u.asp.value = this.cam.aspect; for (const k in this.fx) u[k].value = this.fx[k]; this.pass(this.fin, null);
    // resolución dinámica: primero baja nitidez, nunca fluidez
    if (this.auto && dt < .25 && !document.hidden) { this.ms += (dt * 1000 - this.ms) * .03; this.hold = (this.hold || 0) + dt; if (this.hold > 2.5) { if (this.ms > 34 && this.scale <= .5 && this.qn != 'baja') { this.setQ('baja'); this.hold = -2; } else if (this.ms > 26 && this.scale > .5) { this.scale = Math.max(.5, this.scale - .12); this.size(); this.hold = 0; this.top = this.scale + .1; } else if (this.ms < 17.2 && this.scale < Math.min(1, this.top || 1)) { this.scale = Math.min(1, this.scale + .06); this.size(); this.hold = -4; } } }
  }
}
