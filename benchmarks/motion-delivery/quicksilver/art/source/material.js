"use strict";
(() => {
  const header = "#version 300 es\nprecision highp float;\n";
  const quad =
    header +
    `
  out vec2 uv;
  void main(){
    vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
    uv=p;
    gl_Position=vec4(p*2.-1.,0,1);
  }`;
  const field =
    header +
    `
  in vec2 uv;
  out vec4 color;
  uniform float time, amount;
  uniform sampler2D bankMotion;
  uniform vec4 held[6], rings[8];
  void main(){
    vec2 p=(uv-.5)*vec2(11.,5.4);
    float x=p.x,y=p.y;
    float banks=smoothstep(.9,2.9,abs(x));
    float drift=time*.54;
    float phase=2.1*x+2.7*y+.85*sin(1.17*x-1.5*y);
    // Longitudinal folds live in the metal even at rest. They rotate the
    // reflected studio, giving a continuous visual measure of curvature.
    float z=banks*(.035*sin(phase+drift)+.023*cos(4.2*y-1.4*x-.66*drift)
        +.014*sin(6.1*y+1.35*x+.6*sin(2.*x)+.47*drift));
    float eddy=length((p-vec2(-3.15,.09))*vec2(1.,1.18));
    z+=banks*.036*sin(9.3*eddy+.88*drift+.4*sin(3.*y))*exp(-.80*eddy*eddy);
    z+=banks*.028*cos(y*8.7-2.3*x+.9*sin(1.81*x)+.37*drift)*(.65+.35*sin(1.74*x));
    float lateral=.027*sin(1.5*x+1.3*y+drift);
    float energy=0.;
    for(int i=0;i<6;i++){
      vec4 h=held[i];
      if(h.w<=0.)continue;
      vec2 d=p-h.xy;
      float close=exp(-.83*d.x*d.x-2.2*d.y*d.y);
      float coupling=.45+.55*exp(-9.*d.y*d.y);
      lateral+=amount*h.z*exp(-.26*d.x*d.x)*coupling*exp(-.72*d.y*d.y);
      z+=amount*close*(.24*abs(h.z)-.095*h.w);
      z+=amount*.056*h.w*cos(9.*length(d))*exp(-1.4*dot(d,d));
      energy+=h.w*close;
    }
    for(int i=0;i<8;i++){
      vec4 r=rings[i];
      if(r.z<0.)continue;
      vec2 d=p-r.xy;
      float t=r.z, dist=sqrt(dot(d*vec2(.78,1.),d*vec2(.78,1.))+.002);
      float front=dist-4.1*t;
      float packet=exp(-front*front*1.26-.85*t);
      float s=r.w*amount;
      float local=exp(-.27*d.x*d.x-.85*d.y*d.y);
      lateral+=s*local*(.45+.55*exp(-9.*d.y*d.y))*exp(-4.55*t)*cos(22.*t);
      lateral+=s*.25*packet*sin(4.7*front)*exp(-.61*abs(d.y))*(1.-.7*banks)*smoothstep(0.,.12,t);
      z+=s*.128*packet*sin(5.4*front)*smoothstep(0.,.075,t);
      z+=abs(s)*.205*local*cos(18.*t)*exp(-4.4*t);
      energy+=abs(s)*packet;
    }
    vec3 bank=texture(bankMotion,uv).xyz;
    color=vec4(bank.x,lateral+bank.y,z,bank.z);
  }`;
  const vertex =
    header +
    `
  layout(location=0) in vec3 position;
  layout(location=1) in vec3 normal;
  layout(location=2) in vec4 bridge;
  uniform sampler2D displacement;
  uniform vec4 lens, necks[6];
  uniform vec2 azimuth;
  uniform int shadowPass, freeBead;
  uniform mat3 beadAxes;
  uniform vec3 beadCenter;
  out vec3 N,P;
  out float thickness;
  vec4 sampleField(vec2 p){return texture(displacement,p/vec2(11,5.4)+.5);}
  float section(float x,vec4 neck){
    float d=abs(x-neck.x);
    float thin=1.-neck.z*exp(-5.*d*d);
    float edge=d-neck.y;
    float lip=1.+.95*exp(-105.*(edge-.12)*(edge-.12));
    float cap=sqrt(smoothstep(-.025,.12,edge))*lip;
    return thin*mix(1.,cap,neck.w);
  }
  void main(){
    vec3 p=position;
    thickness=1.;
    if(freeBead==1){
      p=beadCenter+beadAxes*p;
      N=normalize(transpose(inverse(beadAxes))*normal);
    }else if(bridge.x< -1.5){
      vec4 d=sampleField(bridge.yz);
      p+=vec3(d.x*.45,d.y*.52,max(-.012,d.z*.54+d.w*.22));
      N=normal;
    }else{
      // A narrow wire follows its centre. Sampling its two sides as separate
      // fingers would turn a strong pluck into a broad sheet.
      float lock=bridge.x<0.?0.:1.-smoothstep(1.02,1.84,abs(p.x));
      vec2 uv=vec2(p.x,mix(p.y,bridge.y,lock));
      vec4 d=sampleField(uv);
      vec4 dx=(sampleField(uv+vec2(.029,0))-sampleField(uv-vec2(.029,0)))/.058;
      vec4 dy=(sampleField(uv+vec2(0,.025))-sampleField(uv-vec2(0,.025)))/.050;
      dx+=dy*lock*bridge.w;dy*=1.-lock;
      float skin=.16+.84*smoothstep(.075,.51,p.z);
      float u=clamp((p.z-.075)/.435,0.,1.);
      float slope=6.*u*(1.-u)*.84/.435;
      vec3 jx=vec3(1.+dx.x,dx.y,dx.z+dx.w*skin);
      vec3 jy=vec3(dy.x,1.+dy.y,dy.z+dy.w*skin);
      vec3 jz=vec3(0,0,1.+d.w*slope);
      if(bridge.x>=0.){
        vec4 neck=necks[int(bridge.x+.5)];
        if(neck.z+neck.w>.0001){
          float k=section(p.x,neck);
          float dk=(section(p.x+.008,neck)-section(p.x-.008,neck))/.016;
          vec2 radial=p.yz-bridge.yz;
          p.yz=bridge.yz+k*radial;
          jx.yz+=dk*radial+(1.-k)*vec2(bridge.w,.04);
          jy.y+=k-1.;jz.z+=k-1.;thickness=k;
        }
      }
      p+=vec3(d.xy,d.z+d.w*skin);
      p.z=max(.009,p.z);
      N=normalize(normal.x*cross(jy,jz)+normal.y*cross(jz,jx)+normal.z*cross(jx,jy));
    }
    P=p;
    if(shadowPass==1){
      p.xy+=vec2(.51,-.59)*p.z;
      p.z=0.;
    }
    float x=azimuth.x*p.x-azimuth.y*p.y;
    float y=azimuth.y*p.x+azimuth.x*p.y;
    gl_Position=vec4(x*lens.x, (y*.823+p.z*.568-.12)*lens.y,
                     (-p.z*.823+y*.568)*.09,1);
  }`;
  const metal =
    header +
    `
  in vec3 N,P;
  in float thickness;
  uniform vec2 azimuth;
  uniform vec2 bankRise;
  uniform sampler2D studio;
  out vec4 color;
  void main(){
    if(thickness<.035)discard;
    vec3 n=normalize(N);
    vec3 eye=vec3(-azimuth.y*.568,-azimuth.x*.568,.823);
    vec3 ray=reflect(-eye,n);
    // Finite-distance reflection cards move across the swollen banks.
    ray=normalize(ray+.053*P*vec3(1.,1.,.4));
    vec2 lookup=vec2(atan(ray.y,ray.x)*.15915494+.5,asin(clamp(ray.z,-1.,1.))*.31830989+.5);
    vec3 c=textureLod(studio,lookup,.65).rgb;
    float rising=P.x<0.?bankRise.x:bankRise.y;
    if(rising>.001&&ray.z<0.){
      float bank=smoothstep(1.55,2.5,abs(P.x))*smoothstep(0.,.46,-ray.z);
      vec3 folded=normalize(vec3(ray.xy+.24*n.yx,abs(ray.z)*.9-.10));
      vec2 other=vec2(atan(folded.y,folded.x)*.15915494+.5,asin(clamp(folded.z,-1.,1.))*.31830989+.5);
      c=mix(c,textureLod(studio,other,1.8).rgb*.87,bank*min(1.,rising*2.)*.83);
    }
    // On the inside of a raised crown the ray sees the opposing silver
    // shoulder before it can see the bed. Trace that secondary reflection
    // against a curved approximation of the pool under the spire.
    if(P.z>.61&&ray.z<-.06){
      vec2 hit=P.xy+ray.xy*(P.z-.45)/(-ray.z);
      vec2 q=(hit-vec2(sign(P.x)*3.05,.10*sign(P.x)))*vec2(.69,.86);
      float bank=(1.-smoothstep(.74,1.42,length(q)))*smoothstep(.61,.93,P.z);
      vec3 shoulder=normalize(vec3(.72*q+.25*vec2(sin(4.*q.y+q.x),cos(3.5*q.x-q.y)),.9));
      vec3 bounce=reflect(ray,shoulder);
      vec2 sampleAt=vec2(atan(bounce.y,bounce.x)*.15915494+.5,asin(clamp(bounce.z,-1.,1.))*.31830989+.5);
      c=mix(c,textureLod(studio,sampleAt,2.1).rgb*.88,bank*.89);
    }
    float occlusion=.82+.18*smoothstep(.01,.45,P.z);
    c*=occlusion;
    c+=vec3(.020,.021,.023)*pow(1.-abs(dot(n,eye)),3.);
    color=vec4(c,1);
  }`;
  const solid =
    header +
    `in float thickness;out vec4 color;void main(){if(thickness<.035)discard;color=vec4(1.);}`;
  const blur =
    header +
    `
    in vec2 uv;out vec4 color;uniform sampler2D source; uniform vec2 axis;
    void main(){
      float a=0.;
      for(int i=-10;i<=10;i++){
        float n=float(i);
        a+=texture(source,uv+axis*n).r*exp(-.045*n*n)*.11991;
      }
      color=vec4(a,0,0,1);
    }`;
  const floor =
    header +
    `
    in vec2 uv;out vec4 color;
    uniform sampler2D shade, penumbra, tooth;
    uniform vec4 lens; uniform vec2 azimuth;
    void main(){
      vec2 xy=vec2((uv.x*2.-1.)/lens.x,((uv.y*2.-1.)/lens.y+.12)/.823);
      vec2 p=vec2(dot(xy,azimuth),dot(xy,vec2(-azimuth.y,azimuth.x)));
      vec4 grain=texture(tooth,p*vec2(.18,.19));
      float spot=exp(-dot((p-vec2(-2.5,2.5))*vec2(.10,.12),(p-vec2(-2.5,2.5))*vec2(.10,.12)));
      float roll=smoothstep(-7.,6.,p.x-p.y*.8);
      vec3 ground=mix(vec3(.703,.304,.193),vec3(.377,.099,.080),roll*.78);
      ground+=vec3(.105,.070,.053)*spot;
      ground+=vec3(1.,.82,.65)*((grain.r-.50)*.031+(grain.g-.50)*.017+(grain.b-.50)*.030);
      float sh=texture(penumbra,uv).r, hard=texture(shade,uv).r;
      ground*=1.-.59*sh-.065*hard;
      ground=mix(ground,vec3(.19,.053,.040),.14*sh);
      color=vec4(ground,1.);
    }`;
  function noiseSeed(seed) {
    let x = seed;
    return () => {
      x ^= x << 13;
      x ^= x >>> 17;
      x ^= x << 5;
      return (x >>> 0) / 4294967296;
    };
  }
  function substrate() {
    const n = 512,
      a = new Uint8Array(n * n * 4),
      rnd = noiseSeed(52013);
    let rolling = 0.5;
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++) {
        const i = 4 * (x + n * y);
        rolling = 0.35 * rolling + 0.65 * rnd();
        a[i] = 255 * rnd();
        a[i + 1] = 255 * rolling;
        a[i + 2] =
          125 +
          13 * Math.sin(x * 0.047 + y * 0.039) +
          9 * Math.sin(y * 0.12 - x * 0.029);
        a[i + 3] = 255;
      }
    // Broken, hairline burnishing marks in the matte casting bed.
    for (let k = 0; k < 175; k++) {
      const x = rnd() * n,
        y = rnd() * n,
        l = 4 + Math.floor(rnd() ** 3 * 75),
        s = 0.22 + 0.24 * rnd();
      for (let j = 0; j < l; j++) {
        const pos =
          4 * ((Math.floor(x + j) % n) + n * (Math.floor(y + j * s) % n));
        a[pos + 2] = Math.max(
          0,
          a[pos + 2] - 95 * Math.sin((Math.PI * j) / l) * rnd(),
        );
      }
    }
    return { w: n, h: n, a };
  }
  function studioMap() {
    const w = 1024,
      h = 512,
      a = new Uint8Array(w * h * 4),
      pi = Math.PI;
    const sat = (v) => Math.max(0, Math.min(1, v));
    function ease(v) {
      v = sat(v);
      return v * v * (3 - 2 * v);
    }
    function window(v, l, r, b) {
      return ease((v - l) / b) * ease((r - v) / b);
    }
    for (let j = 0; j < h; j++)
      for (let i = 0; i < w; i++) {
        const phi = ((i + 0.5) / w - 0.5) * 2 * pi,
          alt = ((j + 0.5) / h - 0.5) * pi;
        const x = Math.cos(phi) * Math.cos(alt),
          y = Math.sin(phi) * Math.cos(alt),
          z = Math.sin(alt);
        // A black studio, a bank of skylights, a slatted stripbox, a cool fill
        // and the red bounce from the table. RGB values are display-encoded.
        const sweep = 0.1 + 0.58 * (1 + Math.cos(phi - 1.48)) * 0.5;
        const crown = 0.48 + 0.49 * Math.tanh(x * 3.1 - y * 1.5);
        let c = [
          0.029 + 0.1 * sweep,
          0.034 + 0.12 * sweep,
          0.047 + 0.15 * sweep,
        ];
        function mix(target, k) {
          c = c.map((v, idx) => v + (target[idx] - v) * sat(k));
        }
        const sky = ease((z + 0.17) / 0.92);
        mix(
          [0.11 + 0.5 * crown, 0.126 + 0.51 * crown, 0.143 + 0.51 * crown],
          sky * 0.94,
        );
        const broad = Math.exp(-((x - 0.12) ** 2 * 3.2 + (y - 0.69) ** 2 * 22));
        mix([0.95, 0.94, 0.87], broad * 0.94);
        const flag = Math.exp(-((x + 0.3) ** 2 * 16 + (y - 0.02) ** 2 * 3.7));
        mix([0.031, 0.038, 0.04], flag * 0.91);
        const edge = Math.exp(-((x + 0.78) ** 2 * 24 + (y + 0.13) ** 2 * 2.3));
        mix([0.91, 0.95, 0.96], edge * 0.88);
        const gel = 0.75 + 0.19 * Math.cos(alt * 2.8 + phi * 0.67);
        mix(
          [gel * 0.98, gel, gel * 1.012],
          window(phi, -2.8, -0.09, 0.25) * window(alt, -0.04, 1.09, 0.22),
        );
        mix(
          [0.11, 0.12, 0.13],
          window(phi, -1.99, -1.84, 0.045) *
            window(alt, 0.13, 0.95, 0.07) *
            0.82,
        );
        mix(
          [0.98, 0.96, 0.85],
          window(phi, -2.83, -0.28, 0.095) * window(alt, 0.03, 0.17, 0.045),
        );
        mix(
          [0.59 + 0.22 * z, 0.7 + 0.19 * z, 0.76 + 0.15 * z],
          window(phi, 0.1, 1.73, 0.24) * window(alt, -0.07, 0.9, 0.19),
        );
        const fins =
          window(phi, 0.52, 1.69, 0.06) * window(alt, 0.09, 0.66, 0.042);
        mix(
          [0.96, 0.98, 0.96],
          fins *
            (0.15 +
              0.66 * ease((Math.cos((alt + 0.06 * phi) * 65) + 0.62) / 0.4)),
        );
        mix(
          [0.92, 0.97, 0.99],
          window(x, -0.96, -0.78, 0.032) *
            window(y, -0.62, 0.55, 0.06) *
            window(alt, 0.25, 1.12, 0.06),
        );
        const ceiling =
          window(x, -0.65, 0.8, 0.085) *
          window(y, -0.55, -0.34, 0.025) *
          window(z, 0.45, 1.04, 0.08);
        mix([0.99, 1, 1], ceiling);
        const high =
          window(x, -0.9, 0.5, 0.09) *
          window(y, 0.42, 0.59, 0.04) *
          window(z, 0.52, 1.02, 0.04);
        mix([0.86, 0.89, 0.86], high);
        mix([0.105, 0.09, 0.089], window(alt, -0.23, 0.04, 0.048) * 0.94);
        const table = ease((-z + 0.012) / 0.62);
        mix([0.66 + 0.12 * -x, 0.25 + 0.06 * -x, 0.16 + 0.04 * -x], table);
        const floorband =
          window(alt, -0.5, -0.34, 0.09) * window(phi, -2.9, -0.6, 0.19);
        mix([0.87, 0.44, 0.28], floorband * 0.67);
        let id = 4 * (j * w + i);
        for (let k = 0; k < 3; k++) a[id + k] = Math.round(sat(c[k]) * 255);
        a[id + 3] = 255;
      }
    return { w, h, a };
  }
  Object.assign(Silver, {
    shader: { quad, field, vertex, metal, solid, blur, floor },
    studioMap,
    substrate,
  });
})();
