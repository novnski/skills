"use strict";
(() => {
  const canvas = document.querySelector("canvas"),
    gl = canvas.getContext("webgl2", {
      alpha: false,
      antialias: false,
      preserveDrawingBuffer: true,
      powerPreference: "low-power",
    });
  const query = new URLSearchParams(location.search),
    capture = query.has("render"),
    quiet = matchMedia("(prefers-reduced-motion: reduce)");
  function fallback() {
    const v = document.createElement("video");
    v.src = "film.mp4";
    v.poster = "poster.jpg";
    v.loop = v.muted = v.playsInline = true;
    v.autoplay = !quiet.matches;
    v.tabIndex = 0;
    v.setAttribute("aria-label", "Molt film fallback. Tap to play or pause.");
    v.onclick = () => (v.paused ? v.play() : v.pause());
    v.onkeydown = (e) => {
      if (e.key === " " || e.key === "Enter") v.click();
    };
    canvas.replaceWith(v);
  }
  if (!gl) {
    fallback();
    return;
  }
  const hdr =
    !!gl.getExtension("EXT_color_buffer_float") &&
    !!gl.getExtension("OES_texture_float_linear");
  const tau = Math.PI * 2,
    { sin, cos } = Math;
  let seed = 739157;
  function rnd() {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  function shader(type, source) {
    const sh = gl.createShader(type);
    gl.shaderSource(sh, "#version 300 es\nprecision highp float;\n" + source);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS))
      throw Error(gl.getShaderInfoLog(sh));
    return sh;
  }
  function program(v, f) {
    const p = gl.createProgram();
    gl.attachShader(p, shader(gl.VERTEX_SHADER, v));
    gl.attachShader(p, shader(gl.FRAGMENT_SHADER, f));
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS))
      throw Error(gl.getProgramInfoLog(p));
    return p;
  }
  const set = (p, k) => gl.getUniformLocation(p, k);
  const common = `
uniform float time,aspect,shape,still;uniform vec2 gaze;
uniform vec4 hits[4];
uniform vec4 trail[12];
const float TAU=6.2831853;
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
float sat(float x){return clamp(x,0.,1.);}
vec3 safe(vec3 v){return v*inversesqrt(max(dot(v,v),.000001));}
vec3 spine(float t){
 float s=time*.21;
 vec3 p=vec3(.63*(sin(t)+2.*sin(2.*t)),.52*(cos(t)-2.*cos(2.*t)),-.80*sin(3.*t));
 vec3 q=vec3(1.72*cos(t),1.15*sin(2.*t),.78*sin(t)+.22*cos(3.*t));
 p=mix(p,q,shape);
 p.y+=.08;
 p.xz=rot(.25*sin(time*.47)+shape*.31+gaze.x*.34)*p.xz;
 p.yz=rot(gaze.y*.28+shape*.15)*p.yz;
 p+=vec3(.085*sin(4.*t+s),.10*sin(3.*t-s),.13*cos(2.*t+s));
 p.xz=rot(.28*sin(s*.72)+.14)*p.xz;
 p.yz=rot(.22*sin(s+.7))*p.yz;
 p.xy=rot(-.38+.12*sin(s*.57)+1.35*(1.-smoothstep(.58,1.12,aspect)))*p.xy;
 return p;
}
float zoom(){return (2.12+.02*shape)*min(1.,aspect/mix(.85,1.28,smoothstep(.55,1.2,aspect)));}
vec2 screen(vec3 p){return p.xy*zoom()/max(1.,5.15-p.z);}
vec4 project(vec3 p){float z=max(.18,5.15-p.z);return vec4(p.x*zoom()/aspect,p.y*zoom(),z*1.01-.42,z);}
void frame(float t,out vec3 c,out vec3 T,out vec3 N,out vec3 B){
 c=spine(t);T=safe(spine(t+.003)-spine(t-.003));
 N=safe(cross(T,vec3(0.,0.,1.)));B=cross(T,N);
}
float radius(float t){return .31+.105*sin(3.*t+.6)+.068*cos(5.*t-time*.37)+.026*sin(11.*t);}
vec3 field(vec3 p,float id,out float heat,out float lift){
 vec2 xy=screen(p);vec3 force=vec3(0.);heat=0.;lift=0.;
 for(int i=0;i<12;i++){
  vec4 h=trail[i];vec2 d=xy-h.xy;
  float w=h.z*exp(-dot(d,d)*11.);
  vec3 dir=safe(vec3(d,.045+.13*sin(id*17.)));
  force+=(dir*.53+vec3(-dir.y,dir.x,.2)*.26)*w;
  heat+=w;lift+=w*.44;
 }
 for(int i=0;i<4;i++){
  vec4 h=hits[i];float age=time-h.z;
  if(age<0.||age>4.6||h.w==0.)continue;
  vec2 d=xy-h.xy;float l=length(d);
  bool inward=h.w<0.;
  float delay=inward?l*.58:l*.37;
  float a=max(0.,age-delay-.08*fract(id*71.));
  float kick=(1.-exp(-a*12.))*exp(-a*1.25)*(1.-smoothstep(2.1,3.65,a));
  float wave=exp(-pow(abs(age-delay-.09)*5.6,2.))*(1.-smoothstep(3.5,4.6,age));
  vec3 dir=safe(vec3(d,.55*sin(id*112.))+.09*vec3(cos(id*93.),sin(id*31.),0.));
  dir.xy=rot(.85*a)*dir.xy;
  float power=abs(h.w);
  if(inward){
   float local=exp(-l*l*1.15);
   vec3 tangent=vec3(-dir.y,dir.x,.24*sin(id*39.));
   float unwind=sin(a*4.8)*exp(-a*2.25);
   force+=power*((-.72*dir+1.65*tangent)*kick*(.14+.86*local)+tangent*unwind*.28);
   heat+=power*(wave*(.56+local*.89)+kick*.12);
   lift+=power*(kick*(.13+.91*local)+wave*.14);
  }else{
   float response=.39+.61*exp(-l*l*.84);
   force+=(dir*1.72+vec3(-dir.y,dir.x,.45)*1.08)*kick*power*response;
   heat+=(wave*.93+kick*.39)*power*response;lift+=kick*1.7*power*response;
  }
 }
 heat=min(2.,heat);lift=min(1.7,lift);return force;
}
`;
  const vert =
    common +
    `
layout(location=0) in vec3 local;
layout(location=1) in vec4 data;
layout(location=2) in vec4 attrs;
out vec3 world;out vec3 smoothN;out vec3 axis;out vec2 uv;out vec4 info;out float hot;out float depth;
void main(){
 float t=data.x,phi=data.y,id=data.z,kind=data.w;
 vec3 c,T,N,B;frame(t,c,T,N,B);
 float twist=phi+2.*t+.72*sin(3.*t+time*.29)+.23*sin(7.*t-time*.4);
 float ripple=sin(5.*twist+3.*t-time*.9);
 float open=pow(.5+.5*cos(3.*twist-5.*t+time*.48),7.);
 vec3 radial=N*cos(twist)+B*sin(twist),side=cross(T,radial);
 float rad=radius(t)*attrs.z*(1.+.14*ripple+.07*sin(13.*twist+7.*t));
 vec3 center=c+radial*rad;
 float heat,lift;vec3 force=field(center,id,heat,lift);
 float loose=attrs.w;
 float sway=.15*sin(time*.8+t*7.+phi*2.)+.12*ripple;
 float pitch=.20+sway+open*.72+lift*(1.1+id);
 float yaw=.24+.30*sin(2.*t+twist)+.17*(id-.5);
 if(kind>1.5){pitch+=.45; yaw+=.35*sin(34.*id+time*.5);}
 vec3 forward=T*cos(yaw)+side*sin(yaw),across=cross(radial,forward);
 vec3 along=forward*cos(pitch)+radial*sin(pitch);
 vec3 up=cross(along,across);
 float roll=lift*(id*9.-4.)*loose+.14*sin(97.*id);
 vec3 lateral=across*cos(roll)+up*sin(roll);up=cross(along,lateral);
 vec3 p=center+force*loose+radial*lift*(.24+id*.53)*loose;
 float x=local.x,y=local.y,z=local.z;
 float family=fract(id*37.19);
 if(kind<.5){
  if(family<.23){y*=.42;x*=1.48;z*=.54;}
  else if(family<.46){y*=1.22;x=x*.76+.16*y;z*=1.35;}
  else if(family>.84){y*=.76+.44*x;x*=.61;z*=.73;}
 }
 float lengthOf=attrs.x*(1.+.13*sin(4.*t+time*.7));
 p+=along*x*lengthOf+lateral*y*attrs.y+up*(z*attrs.y-.18*x*x*lengthOf);
 p+=side*x*x*lengthOf*(.16*sin(3.*t+phi)+.22*lift);
 world=p;axis=along;smoothN=safe(up+lateral*y*.48+along*(x*.32-.08));uv=local.xy;
 info=vec4(id,kind,open,local.z);hot=heat;depth=p.z;gl_Position=project(p);
}`;
  const frag = `
in vec3 world,smoothN,axis;in vec2 uv;in vec4 info;in float hot,depth;
out vec4 color;
float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float strip(vec3 r,vec3 n,float power){return pow(max(0.,dot(r,normalize(n))),power);}
void main(){
 float id=info.x,kind=info.y;
 vec3 v=normalize(vec3(0.,0.,5.15)-world);
 vec3 fd=cross(dFdx(world),dFdy(world));vec3 face=fd*inversesqrt(max(dot(fd,fd),1.e-24));
 vec3 n=normalize(mix(face,faceforward(normalize(smoothN),-v,normalize(smoothN)),.54));
 vec2 st=vec2(uv.x,uv.y);
 float grain=hash(floor(st*vec2(86.,230.)+id*231.));
 float ridge=uv.y+.18*sin(uv.x*4.+id*5.);
 float vein=ridge*34.+uv.x*7.;
 float resolved=1.-smoothstep(.55,3.,fwidth(vein));
 float striae=sin(vein)*resolved;
 float keel=exp(-abs(ridge)*28.);
 float rim=smoothstep(.67,.94,abs(uv.y));
 float flake=hash(floor(vec2(uv.x*19.+id*83.,ridge*54.)));
 n=normalize(n+axis*((grain-.5)*.017+striae*.044+keel*.16+rim*.09));
 vec3 r=reflect(-v,n);float fres=pow(clamp(1.-abs(dot(n,v)),0.,1.),3.);
 float bands=.5+.5*striae;
 float polish=.93+.05*bands+.09*(grain-.5);
 vec3 cool=vec3(.13,.36,1.0),pearl=vec3(1.,.83,.61),fire=vec3(1.,.095,.009);
 float light=max(0.,dot(n,normalize(vec3(-.5,.84,.48))));
 float key=strip(r,vec3(-.62,.8,.4),9.)+2.8*strip(r,vec3(-.67,.7,.35),85.);
 float edge=strip(r,vec3(.9,.12,-.32),18.)+1.8*strip(r,vec3(.87,.12,-.32),110.);
 float foot=strip(r,vec3(-.3,-.8,-.4),27.);
 float bar=exp(-abs(r.y-.28-.23*r.x)*45.)*smoothstep(-.5,.6,r.x);
 vec3 irid=.5+.5*cos(vec3(.3,2.1,4.3)+6.1*abs(dot(n,v))+id*2.4+uv.x*.65);
 vec3 base=mix(vec3(.009,.015,.027),vec3(.036,.055,.08),id);
 vec3 col=base*(.16+light*1.6)+polish*(pearl*key+cool*edge*1.9+vec3(.7,.17,.035)*foot+bar*vec3(.42,.79,1.)*2.);
 col+=fres*(.055+.3*irid)*(.25+light);
 col*=.23+.77*smoothstep(-1.35,.68,depth);
 float seam=pow(clamp(1.-uv.x,0.,1.),5.);
 col*=.34+.26*light;
 col*=.91+.07*striae+.16*flake;
 col+=(keel+rim*.52)*(.08+key+.55*edge)*mix(vec3(.21,.4,.64),pearl,.3+id*.55);
 col+=pow(flake,24.)*pow(grain,12.)*pearl*(.5+light+hot);
 col+=vec3(.08,.23,.7)*pow(clamp(1.-abs(dot(n,v)),0.,1.),2.)*(.13+id*.16);col+=fire*(.03+.18*info.z+hot*.58)*(seam+.008);
 col+=hot*(.009+key*.13+fres*.22)*mix(fire,pearl,clamp(hot-.6,0.,1.));
 if(kind>.5&&kind<1.5)col=mix(fire,vec3(1.,.64,.18),id*id)*(.15+1.65*info.z+hot*2.7)*(.5+.5*light);
 if(kind>1.5)col+=mix(cool,pearl,id)*(.04+.9*key+hot*.65);
 color=vec4(clamp(col,0.,7.),1.);
}`;
  const filament =
    common +
    `
layout(location=0) in vec4 data;
out vec3 tint;
void main(){
 float t=data.x,id=data.y,f=data.z,layer=data.w;
 float phase=id*TAU*19.+time*(.19+.09*sin(id*84.));
 float a=phase+2.*t+sin(t*3.+time*.29)*.72+.23*sin(7.*t-time*.4);
 float twist=sin(t*(5.+floor(7.*id))+phase+time*.44);
 float r=radius(t)*(.33+.27*f+.115*twist);
 if(layer>.5)r=radius(t)*(1.13+.22*twist+.32*f);
 a+=.33*twist+.08*sin(33.*t+phase);
 vec3 c,T,N,B;frame(t,c,T,N,B);
 vec3 radial=N*cos(a)+B*sin(a);
 vec3 p=c+radial*r;
 float heat,lift;vec3 force=field(p,id,heat,lift);
 p+=force*(.1+.31*f)+radial*lift*(.06+f*.22);
 float pulse=pow(.5+.5*cos(4.*t-time*2.+id*6.),12.);
 vec3 gold=mix(vec3(1.,.06,.004),vec3(1.,.55,.06),f);
 tint=gold*(.036+1.5*pulse+heat*.52);
 if(layer>.5)tint=mix(vec3(.04,.16,.49),vec3(.8,.57,.32),f)*(.065+pulse*.42+heat*.32);
 gl_Position=project(p);
}`;
  const sparks =
    common +
    `
layout(location=0) in vec4 data;
uniform float pixels;
out vec3 tint;out float soft;
void main(){
 float id=data.x,t=data.y,a=data.z,f=data.w;
 float life=fract(time*(.14+.13*f)+id*17.);
 t+=time*(.025+.045*id)+.11*sin(a+time*.55);
 vec3 c,T,N,B;frame(t,c,T,N,B);
 a+=time*(.17+.15*id)+t*2.+.27*sin(6.*t+time);
 vec3 radial=N*cos(a)+B*sin(a);
 float radius0=radius(t)*(.4+1.15*f);
 vec3 p=c+radial*radius0;
 float heat,lift;vec3 force=field(p,id,heat,lift);
 float drift=life*life*(.1+1.9*pow(f,5.));
 p+=radial*(drift+lift*(.15+f*1.17))+force*(.31+1.35*id)+T*life*.34;
 p.y+=life*life*(.13-.72*lift);
 p.z+=sin(id*238.)*pow(f,12.)*2.4;
 float fl=smoothstep(0.,.11,life)*(1.-smoothstep(.62,1.,life));
 float focus=abs(p.z-.4);soft=smoothstep(1.65,3.8,focus);
 vec3 ember=mix(vec3(1.,.09,.004),vec3(1.,.78,.32),id*id);
 tint=mix(ember,vec3(.17,.54,1.),step(.76,id))*(.07+heat*1.6+pow(id,13.)*.45)*fl;
 tint*=1.-.86*soft;
 gl_Position=project(p);
 gl_PointSize=clamp(pixels*(1.15+pow(f,15.)*3.5+heat*1.1+soft*11.)/max(.7,gl_Position.w*.18),1.,36.);
}`;
  const tri = `out vec2 uv;void main(){uv=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(uv*2.-1.,0.,1.);}`;
  const down = `in vec2 uv;uniform sampler2D src;uniform vec2 stepSize;out vec4 color;
void main(){vec3 c=texture(src,uv).rgb*.25;
 c+=(texture(src,uv+stepSize).rgb+texture(src,uv-stepSize).rgb+texture(src,uv+vec2(stepSize.x,-stepSize.y)).rgb+texture(src,uv+vec2(-stepSize.x,stepSize.y)).rgb)*.1875;
 color=vec4(c,1.);}`;
  const finish = `in vec2 uv;uniform sampler2D src,b1,b2,b3,b4,b5;uniform float aspect,time,phase;out vec4 color;
vec3 film(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
float hash(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711056,.00583715))));}
void main(){
 vec2 q=uv-.5;vec2 d=q*dot(q,q)*.0025;
 vec3 a=texture(src,uv).rgb;a.r=texture(src,uv+d).r;a.b=texture(src,uv-d).b;
 vec3 haze=texture(b1,uv).rgb*.12+texture(b2,uv).rgb*.16+texture(b3,uv).rgb*.22+texture(b4,uv).rgb*.38+texture(b5,uv).rgb*.55;
 a=clamp(a,0.,16.);haze=clamp(haze,0.,5.);
 vec3 c=a+haze*vec3(.19,.115,.17);c=mix(c,vec3(c.b*.54+c.g*.08,c.r*.78+c.g*.31,c.r*1.12+c.b*.4),phase*.88);
 c+=vec3(.002,.003,.006)+vec3(.006,.013,.027)*exp(-6.*dot(q+vec2(.14,-.07),q+vec2(.14,-.07)));
 c*=1.-.78*dot(q,q);
 c=pow(film(c*.73),vec3(.454545));
 c+=(hash(gl_FragCoord.xy+floor(time*24.))-.5)*.022;
 color=vec4(c,1.);
}`;
  const shell = program(vert, frag),
    wire = program(
      filament,
      "in vec3 tint;out vec4 color;void main(){color=vec4(tint,1.);}",
    ),
    dust = program(
      sparks,
      `in vec3 tint;in float soft;out vec4 color;void main(){float r=length(gl_PointCoord-.5)*2.;if(r>1.)discard;float v=mix(exp(-r*r*5.),.5+.12*exp(-pow(abs(r-.70)*6.,2.)),soft);color=vec4(tint*v*(1.-smoothstep(.8,1.,r)),1.);}`,
    ),
    blur = program(tri, down),
    post = program(tri, finish);
  function attr(i, size, list, stride = 0, offset = 0, divisor = 0) {
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(list), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(i);
    gl.vertexAttribPointer(i, size, gl.FLOAT, false, stride * 4, offset * 4);
    gl.vertexAttribDivisor(i, divisor);
  }
  const plates = gl.createVertexArray();
  gl.bindVertexArray(plates);
  const mesh = [],
    instances = [];
  const rows = [
    [0, 0.21, 0.05],
    [0.18, 0.8, 0.2],
    [0.57, 1, 0.33],
    [0.86, 0.52, 0.15],
    [1, 0.005, 0],
  ];
  function point(i, j) {
    let [x, w, h] = rows[i];
    return [x, j * w, h * (1 - Math.abs(j))];
  }
  for (let i = 0; i < 4; i++)
    for (let j = -1; j < 1; j++)
      mesh.push(
        ...point(i, j),
        ...point(i + 1, j),
        ...point(i + 1, j + 1),
        ...point(i, j),
        ...point(i + 1, j + 1),
        ...point(i, j + 1),
      );
  attr(0, 3, mesh);
  for (let i = 0; i < 228; i++)
    for (let j = 0; j < 32; j++) {
      let t = (tau * (i + (j % 2) * 0.48 + rnd() * 0.24)) / 228,
        a = (tau * (j + 0.24 * rnd())) / 32,
        id = rnd(),
        v = 0.5 + 0.5 * sin(t * 9 + a * 4 + sin(t * 3) * 2);
      if (v < 0.075 && rnd() < 0.83) continue;
      let size = 0.65 + 0.55 * v + 0.42 * rnd();
      instances.push(
        t,
        a,
        id,
        0,
        (0.125 + 0.13 * v + 0.12 * id) * size,
        (0.029 + 0.017 * rnd()) * size,
        0.92 + 0.15 * rnd(),
        0.54 + 0.57 * rnd(),
      );
    }
  for (let i = 0; i < 4400; i++)
    instances.push(
      rnd() * tau,
      rnd() * tau,
      rnd(),
      1,
      0.028 + 0.089 * rnd(),
      0.006 + 0.021 * rnd(),
      0.42 + 0.36 * rnd(),
      0.14 + 0.41 * rnd(),
    );
  for (let i = 0; i < 2600; i++)
    instances.push(
      rnd() * tau,
      rnd() * tau,
      rnd(),
      2,
      0.055 + 0.43 * Math.pow(rnd(), 4),
      0.0012 + 0.004 * rnd(),
      1 + 0.46 * rnd(),
      0.8 + 0.6 * rnd(),
    );
  attr(1, 4, instances, 8, 0, 1);
  attr(2, 4, instances, 8, 4, 1);
  const threads = gl.createVertexArray();
  gl.bindVertexArray(threads);
  let strands = [],
    indices = [],
    steps = 420;
  for (let j = 0; j < 112; j++) {
    const f = rnd(),
      id = rnd();
    for (let i = 0; i <= steps; i++) {
      let k = strands.length / 4;
      strands.push((i * tau) / steps, id, f, j < 76 ? 0 : 1);
      if (i) indices.push(k - 1, k);
    }
  }
  attr(0, 4, strands);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(
    gl.ELEMENT_ARRAY_BUFFER,
    new Uint16Array(indices),
    gl.STATIC_DRAW,
  );
  const motes = gl.createVertexArray();
  gl.bindVertexArray(motes);
  let dots = [];
  for (let i = 0; i < 20500; i++)
    dots.push(rnd(), rnd() * tau, rnd() * tau, rnd());
  attr(0, 4, dots);
  gl.bindVertexArray(null);
  let targets = [],
    width = 0,
    height = 0;
  function target(w, h, depth) {
    const fb = gl.createFramebuffer(),
      tex = gl.createTexture();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(
      gl.TEXTURE_2D,
      0,
      hdr ? gl.RGBA16F : gl.RGBA8,
      w,
      h,
      0,
      gl.RGBA,
      hdr ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE,
      null,
    );
    for (const p of [gl.TEXTURE_MAG_FILTER, gl.TEXTURE_MIN_FILTER])
      gl.texParameteri(gl.TEXTURE_2D, p, gl.LINEAR);
    for (const p of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T])
      gl.texParameteri(gl.TEXTURE_2D, p, gl.CLAMP_TO_EDGE);
    gl.framebufferTexture2D(
      gl.FRAMEBUFFER,
      gl.COLOR_ATTACHMENT0,
      gl.TEXTURE_2D,
      tex,
      0,
    );
    let rb = null;
    if (depth) {
      rb = gl.createRenderbuffer();
      gl.bindRenderbuffer(gl.RENDERBUFFER, rb);
      gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w, h);
      gl.framebufferRenderbuffer(
        gl.FRAMEBUFFER,
        gl.DEPTH_ATTACHMENT,
        gl.RENDERBUFFER,
        rb,
      );
    }
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE)
      throw Error("Framebuffer unavailable");
    return { w, h, tex, fb, rb };
  }
  function size(w, h) {
    if (w === width && h === height) return;
    for (let v of targets) {
      gl.deleteFramebuffer(v.fb);
      gl.deleteTexture(v.tex);
      if (v.rb) gl.deleteRenderbuffer(v.rb);
    }
    width = canvas.width = w;
    height = canvas.height = h;
    targets = [];
    for (let i = 0; i < 6; i++)
      targets.push(target(Math.max(1, w >> i), Math.max(1, h >> i), i === 0));
  }
  function bind(p, k, unit, tex) {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.uniform1i(set(p, k), unit);
  }
  function dest(v) {
    gl.bindFramebuffer(gl.FRAMEBUFFER, v ? v.fb : null);
    gl.viewport(0, 0, v ? v.w : width, v ? v.h : height);
  }
  const hits = new Float32Array(16),
    trail = new Float32Array(48);
  let gx = 0,
    gy = 0;
  let initialShape = query.has("spiral") ? 1 : 0,
    baseShape = initialShape,
    turn = 0,
    changed = -20,
    clock = 0,
    paused = false,
    active = false,
    px = 0,
    py = 0,
    last = 0,
    shape = query.has("spiral") ? 1 : 0,
    hit = 0,
    dirty = true;
  function use(p) {
    gl.useProgram(p);
    gl.uniform1f(set(p, "time"), clock);
    gl.uniform1f(set(p, "aspect"), width / height);
    gl.uniform1f(set(p, "shape"), shape);
    gl.uniform2f(set(p, "gaze"), gx, gy);
    gl.uniform4fv(set(p, "hits[0]"), hits);
    gl.uniform4fv(set(p, "trail[0]"), trail);
  }
  function draw() {
    dest(targets[0]);
    gl.enable(gl.DEPTH_TEST);
    gl.depthMask(true);
    gl.disable(gl.BLEND);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    use(shell);
    gl.bindVertexArray(plates);
    gl.drawArraysInstanced(
      gl.TRIANGLES,
      0,
      mesh.length / 3,
      instances.length / 8,
    );
    gl.depthMask(false);
    gl.enable(gl.BLEND);
    gl.blendFuncSeparate(gl.ONE, gl.ONE, gl.ZERO, gl.ONE);
    use(wire);
    gl.bindVertexArray(threads);
    gl.drawElements(gl.LINES, indices.length, gl.UNSIGNED_SHORT, 0);
    use(dust);
    gl.uniform1f(set(dust, "pixels"), height / 760);
    gl.bindVertexArray(motes);
    gl.drawArrays(gl.POINTS, 0, dots.length / 4);
    gl.disable(gl.BLEND);
    gl.disable(gl.DEPTH_TEST);
    gl.bindVertexArray(null);
    gl.useProgram(blur);
    for (let i = 1; i < 6; i++) {
      let a = targets[i - 1];
      dest(targets[i]);
      bind(blur, "src", 0, a.tex);
      gl.uniform2f(set(blur, "stepSize"), 1.15 / a.w, 1.15 / a.h);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    dest(null);
    gl.useProgram(post);
    for (let i = 0; i < 6; i++)
      bind(post, i ? "b" + i : "src", i, targets[i].tex);
    gl.uniform1f(set(post, "time"), clock);
    gl.uniform1f(set(post, "phase"), shape);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    dirty = false;
  }
  function resize() {
    let d = Math.min(
      devicePixelRatio,
      1.65,
      1900 / Math.max(innerWidth, innerHeight),
    );
    size(
      Math.max(1, Math.round(innerWidth * d)),
      Math.max(1, Math.round(innerHeight * d)),
    );
    dirty = true;
  }
  function pointAt(e) {
    px = (e.clientX * 2 - innerWidth) / innerHeight;
    py = 1 - (e.clientY * 2) / innerHeight;
    active = true;
    dirty = true;
  }
  function touches(x, y, radius) {
    const cx = Math.round((x * height + width) / 2),
      cy = Math.round(((y + 1) * height) / 2);
    const x0 = Math.max(0, cx - radius),
      y0 = Math.max(0, cy - radius);
    const w = Math.min(width, cx + radius + 1) - x0,
      h = Math.min(height, cy + radius + 1) - y0;
    if (w <= 0 || h <= 0) return false;
    const data = hdr ? new Float32Array(w * h * 4) : new Uint8Array(w * h * 4);
    gl.bindFramebuffer(gl.FRAMEBUFFER, targets[0].fb);
    gl.readPixels(
      x0,
      y0,
      w,
      h,
      gl.RGBA,
      hdr ? gl.FLOAT : gl.UNSIGNED_BYTE,
      data,
    );
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    for (let i = 3; i < data.length; i += 4) if (data[i] > 0.5) return true;
    return false;
  }
  function pulse(keyboard = false) {
    const radius = Math.max(3, Math.round(height * 0.022));
    if (!touches(px, py, radius)) {
      if (!keyboard) return;
      let found = false;
      for (let j = 1; j <= 8 && !found; j++)
        for (let i = 0; i < 12; i++) {
          const x = px + j * 0.1 * Math.cos((i * tau) / 12),
            y = py + j * 0.1 * Math.sin((i * tau) / 12);
          if (touches(x, y, radius)) {
            px = x;
            py = y;
            found = true;
            break;
          }
        }
      if (!found) return;
    }
    if (quiet.matches) {
      shape = 1 - shape;
      baseShape = shape;
      turn = shape === initialShape ? 0 : 1;
      changed = clock - 3;
      dirty = true;
      return;
    }
    paused = false;
    baseShape = shape;
    turn = 1 - turn;
    changed = clock;
    hits.set([px, py, clock, turn ? 1 : -1], 4 * (hit++ % 4));
    dirty = true;
  }
  canvas.onpointermove = pointAt;
  canvas.onpointerdown = (e) => {
    pointAt(e);
    canvas.setPointerCapture(e.pointerId);
    pulse();
  };
  canvas.onpointerleave = canvas.onpointercancel = () => {
    active = false;
    dirty = true;
  };
  canvas.onpointerup = (e) => {
    if (e.pointerType !== "mouse") active = false;
  };
  window.onkeydown = (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    let k = e.key.toLowerCase();
    if (k === "p") paused = !paused;
    else if (k === " " || k === "enter") pulse(true);
    else if (k.startsWith("arrow")) {
      px += k === "arrowright" ? 0.13 : k === "arrowleft" ? -0.13 : 0;
      py += k === "arrowup" ? 0.13 : k === "arrowdown" ? -0.13 : 0;
      px = Math.max(-width / height, Math.min(width / height, px));
      py = Math.max(-1, Math.min(1, py));
      active = true;
    } else return;
    e.preventDefault();
    dirty = true;
  };
  canvas.addEventListener("webglcontextrestored", () => location.reload());
  canvas.addEventListener("webglcontextlost", (e) => e.preventDefault());
  function loop(now) {
    const dt = last ? Math.min(0.08, (now - last) / 1000) : 0;
    last = now;
    if (!paused && !quiet.matches && !document.hidden) {
      clock += dt;
      dirty = true;
    }
    if (dirty) {
      const g = quiet.matches ? 1 : 1 - Math.exp(-dt * 4);
      gx += ((active ? Math.tanh(px) : 0) - gx) * g;
      gy += ((active ? py : 0) - gy) * g;
      const u = Math.min(1, Math.max(0, (clock - changed - 0.28) / 1.68));
      shape =
        baseShape +
        ((turn ? 1 - initialShape : initialShape) - baseShape) *
          u *
          u *
          (3 - 2 * u);
      trail.copyWithin(4, 0, 44);
      trail.set([px, py, active ? 0.26 : 0, 0], 0);
      for (let i = 1; i < 12; i++) trail[i * 4 + 2] *= 0.84;
      if (quiet.matches) {
        trail.fill(0);
        trail.set([px, py, active ? 0.72 : 0, 0]);
        hits.fill(0);
      }
      draw();
    }
    requestAnimationFrame(loop);
  }
  resize();
  addEventListener("resize", resize);
  quiet.addEventListener("change", () => (dirty = true));
  if (capture) {
    window.contactAt = touches;
    window.renderFrame = (t, w, h, mode = 0) => {
      size(w, h);
      clock = t;
      hits.fill(0);
      trail.fill(0);
      const ease = (x) => {
        x = Math.min(1, Math.max(0, x));
        return x * x * (3 - 2 * x);
      };
      shape =
        initialShape +
        (1 - 2 * initialShape) *
          (ease((t - 4.53) / 1.68) - ease((t - 8.44) / 1.68));
      gx = mode ? 0 : Math.sin(t * 0.75 - 1) * 0.68;
      gy = mode ? 0 : 0.43 * Math.sin(t * 0.88);
      if (!mode) {
        for (let i = 0; i < 12; i++) {
          let u = t - i / 60,
            x = -1.5 + 0.49 * u,
            y = 0.52 * sin(u * 1.55 - 0.8),
            a = Math.min(
              1,
              Math.max(0, (u - 0.3) * 2),
              Math.max(0, (6.1 - u) * 1.8),
            );
          trail.set([x, y, 0.26 * Math.pow(0.84, i) * a, 0], i * 4);
        }
        hits.set([0.39, -0.44, 4.25, 1], 0);
        hits.set([-0.63, 0.19, 8.16, -1], 4);
      }
      draw();
      return { hdr, error: gl.getError(), w: width, h: height };
    };
    draw();
  } else requestAnimationFrame(loop);
})();
