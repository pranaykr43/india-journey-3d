// GLSL shared by the Earth, cloud and route passes. World units: mercator km, origin = central India, z up.
export const COMMON = /* glsl */`
precision highp float; precision highp sampler2D;
uniform vec2 uC;                       // camera target in world km (everything is rendered relative to it)
uniform vec3 uCam; uniform mat4 uVP, uIVP;
uniform float uEx, uW, uRad, uTime, uNight, uGold, uFar;
uniform vec3 uSun, uSunCol, uAmb, uHor, uZen;
uniform sampler2D tMain, tMainH, tWide, tWideH, tNoise;
uniform vec4 bMain, bMainH, bWide, bWideH;           // x0, yNorth, 1/width, 1/height
uniform sampler2D tP0, tP1, tP2, tH0, tH1, tH2;
uniform vec4 bP0, bP1, bP2, bH0, bH1, bH2; uniform vec3 uPW; uniform vec4 uTx; // texel km of main,p0,p1,p2 heights
vec2 uvOf(vec4 b, vec2 w){ return vec2((w.x-b.x)*b.z, (b.y-w.y)*b.w); }
float feather(vec2 uv, float e){ vec2 d = min(uv, 1.-uv); return smoothstep(0., e, min(d.x,d.y)); }
vec2 hs(sampler2D t, vec4 b, vec2 w, float sp, float tx){ return textureLod(t, uvOf(b,w), max(0., log2(sp/tx))).rg; }
// returns height km (negative = sea depth) and water mask
vec2 height(vec2 w, float sp){
  vec2 h = hs(tWideH, bWideH, w, sp, 4.9);
  vec2 u = uvOf(bMainH, w); float f = feather(u, .03); if (f>0.) h = mix(h, hs(tMainH,bMainH,w,sp,uTx.x), f);
  if (uPW.z>0.){ f = feather(uvOf(bH2,w), .08)*uPW.z; if (f>0.) h = mix(h, hs(tH2,bH2,w,sp,uTx.w), f); }
  if (uPW.y>0.){ f = feather(uvOf(bH1,w), .08)*uPW.y; if (f>0.) h = mix(h, hs(tH1,bH1,w,sp,uTx.z), f); }
  if (uPW.x>0.){ f = feather(uvOf(bH0,w), .08)*uPW.x; if (f>0.) h = mix(h, hs(tH0,bH0,w,sp,uTx.y), f); }
  return vec2(h.x*.001, h.y);
}
float drop(vec2 p){ return dot(p,p)/(2.*uRad); }       // earth curvature
vec3 place(vec2 p, float z){ return vec3(p, z - drop(p)); }
float nz(vec2 p){ return textureLod(tNoise, p, 0.).r; }
float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)))*43758.5453); }
vec3 skyCol(vec3 d, float hm){                       // hm: closest approach above the ground, km
  float s = max(0., dot(normalize(d), uSun));
  float k = exp(-max(hm,0.)/(uW*.16+22.)), space = smoothstep(500., 3000., uW);
  vec3 z = mix(uZen, uZen*.03, space);
  vec3 c = mix(z, mix(uHor, vec3(.20,.46,1.05)*mix(1.,.45,uNight), space*.85), k*mix(1.,.8,space));
  c += uSunCol*(pow(s, 6.)*.10 + pow(s, 60.)*.35 + pow(s,1200.)*6.)*(1.-uNight)*mix(1.,k,.6);
  return c;
}`;

export const GRID_VERT = /* glsl */`
in vec3 position; out vec2 vW; out vec3 vP; out float vH;
void main(){
  vec2 n = position.xy*vec2(1.12,1.10);
  vec4 a = uIVP*vec4(n,-1.,1.), b = uIVP*vec4(n,1.,1.); vec3 o = uCam, d = normalize(b.xyz/b.w - a.xyz/a.w);
  float A = dot(d.xy,d.xy)/(2.*uRad), B = d.z + dot(o.xy,d.xy)/uRad, C = o.z + dot(o.xy,o.xy)/(2.*uRad);
  float disc = max(B*B - 4.*A*C, 0.);
  float t = B<0. ? 2.*C/(-B + sqrt(disc)) : 1e6; t = clamp(t, 0., uFar);
  vec2 p = o.xy + d.xy*t; float sp = max(t*.0016, .004);
  vec2 h = height(uC+p, sp); vH = max(h.x,0.);
  vP = place(p, vH*uEx); vW = p; gl_Position = uVP*vec4(vP,1.);
}`;

export const EARTH_FRAG = /* glsl */`
in vec2 vW; in vec3 vP; in float vH; out vec4 o;
uniform sampler2D tNight, tNightW; uniform vec4 bNight, bNightW; uniform float uCloud, uOutline;
vec3 img(vec2 w, vec2 dx, vec2 dy){
  #define S(t,b) textureGrad(t, uvOf(b,w), vec2(dx.x*b.z,-dx.y*b.w), vec2(dy.x*b.z,-dy.y*b.w)).rgb
  vec3 c = S(tWide,bWide); c = mix(c, S(tMain,bMain), feather(uvOf(bMain,w), .03));
  if (uPW.z>0.) c = mix(c, S(tP2,bP2), feather(uvOf(bP2,w), .10)*uPW.z);
  if (uPW.y>0.) c = mix(c, S(tP1,bP1), feather(uvOf(bP1,w), .10)*uPW.y);
  if (uPW.x>0.) c = mix(c, S(tP0,bP0), feather(uvOf(bP0,w), .10)*uPW.x);
  return c;
}
float spark(vec2 w,float s){ vec2 g=w/s, id=mod(floor(g),1013.), f=fract(g)-.5; vec2 k=(vec2(hash(id+19.7),hash(id+41.3))-.5)*.6; return pow(hash(id),2.5)*3.*exp(-dot(f-k,f-k)*38.); }
float cloudD(vec2 w){ vec2 q = w + uTime*vec2(1.6,.7)*uW*.004; float a=0.,s=0.;
  for(int i=0;i<4;i++){ float l = uW*1.1/pow(2.3,float(i)); float lv = exp2(floor(log2(l))); float f = fract(log2(l)); float g = pow(.55,float(i));
    a += g*mix(nz(q/(lv*5.)), nz(q/(lv*10.)), f); s+=g; } return a/s; }
void main(){
  vec2 w = uC+vW, dx = dFdx(vW), dy = dFdy(vW); float sp = clamp(max(length(dx),length(dy)), .003, 60.);
  vec2 hw = height(w, sp); float h = hw.x, water = smoothstep(.35,.65,hw.y), e = max(sp*1.1, .03);
  float hx = max(height(w+vec2(e,0.),sp).x,0.)-max(height(w-vec2(e,0.),sp).x,0.), hy = max(height(w+vec2(0.,e),sp).x,0.)-max(height(w-vec2(0.,e),sp).x,0.);
  vec3 n = normalize(vec3(-vec2(hx,hy)*uEx*1.35/(2.*e), 1.));
  vec3 v = normalize(uCam - vP); float dist = length(uCam - vP), D = length(uCam);
  // terrain shadows: march towards the sun through the height field
  float sh = 1., z0 = max(h,0.)*uEx; vec2 sd = normalize(uSun.xy); float tanS = uSun.z/max(length(uSun.xy),1e-3);
  if (water<.5 || h>-.001) { float tm = min(uW*.45, 9.*uEx/max(tanS,.05)), j = hash(gl_FragCoord.xy+uTime*60.)*.6;
    for (int i=0;i<16;i++){ float t = tm*pow((float(i)+.4+j)/16.6, 2.); vec2 q = w+sd*t; float hq = max(height(q, max(sp*1.5,t*.05)).x,0.)*uEx;
      sh = min(sh, smoothstep(-1.,1., (z0 + t*tanS + sp*.8 - hq)/(t*.05+sp*.8+.001))); } }
  float wide = max(height(w, max(sp*14.,uW*.02)).x,0.), ao = clamp(1. + (max(h,0.)-wide)*uEx/(uW*.05), .55, 1.25);
  // land colour: satellite, lifted and enriched
  vec3 a = pow(img(w,dx,dy), vec3(2.2)); float lum = dot(a, vec3(.3,.59,.11));
  a = max(mix(vec3(lum), a, 1.18), 0.); a = a*2.5/(1.+a*1.5);
  { vec2 uw = uvOf(bWide,w); float eg = 1.-feather(uw,.10); a = mix(a, vec3(.20,.22,.20), eg); }
  float ndl = max(dot(n,uSun),0.), flat_ = max(uSun.z,.05);
  float cs = 1.; if (uCloud>0.) { cs = 1.-.42*uCloud*smoothstep(.50,.66, cloudD(w+sd*uW*.09)); }
  vec3 land = a*(uSunCol*mix(ndl, ndl/flat_*.55, .45)*sh*cs + uAmb*ao*(.75+.25*n.z));
  { float ll = dot(land,vec3(.3,.55,.15)); land = mix(land, ll*vec3(.72,.95,1.45), .55*uNight); }
  // sea: colour from real depth, wind ripples, sun glint
  float dep = max(-h,0.)*1000.; vec3 deep = vec3(.004,.045,.105), mid = vec3(.006,.17,.26), shal = vec3(.05,.50,.47);
  vec3 wc = mix(shal, mid, 1.-exp(-dep/38.)); wc = mix(wc, deep, 1.-exp(-max(dep-60.,0.)/900.));
  wc = mix(wc, vec3(.55,.62,.45), .55*smoothstep(9.,0.,dep)*smoothstep(.98,.55,hw.y));
  vec2 wn = vec2(0.); for (int i=0;i<4;i++){ float l = uW*.5/pow(2.7,float(i)), lv = exp2(floor(log2(l))); float f = fract(log2(l)); vec2 q = w + uTime*vec2(.03,.05)*l*float(i+1);
    #define G(s) vec2(nz((q+vec2(s*.02,0.))/(s*4.))-nz((q-vec2(s*.02,0.))/(s*4.)), nz((q+vec2(0.,s*.02))/(s*4.))-nz((q-vec2(0.,s*.02))/(s*4.)))
    wn += mix(G(lv), G(lv*2.), f)*.9; }
  vec3 nw = normalize(vec3(wn, 1.)), hv = normalize(v+uSun); float fr = .03+.6*pow(1.-max(dot(nw,v),0.),5.);
  float gl = pow(max(dot(nw,hv),0.), 90.)*1.5 + pow(max(dot(nw,hv),0.), 700.)*5.;
  vec3 sc = mix(uSunCol, vec3(dot(uSunCol,vec3(.34))), .7); vec3 sea = wc*(sc*.80*max(uSun.z,.12)*cs + uAmb*.85)*(1.+wn.x*1.6) + skyCol(reflect(-v,nw), uW*.05)*fr*.7 + uSunCol*gl*(1.-uNight*.85)*cs*.55;
  vec3 c = mix(land, sea, water);
  // foam line where sea meets land
  float edge = smoothstep(.25,.5,hw.y)*smoothstep(.85,.5,hw.y); c += (uSunCol*.25+uAmb*.4)*edge*.35*step(h,.02);
  // city lights
  if (uNight>0.) { vec2 un = uvOf(bNight,w); float fe = feather(un,.03);
    #define NL(L) mix(textureLod(tNightW, uvOf(bNightW,w), max(0.,L-3.)).rgb, textureLod(tNight, un, L).rgb, fe)
    float L0 = max(0., log2(sp/.61)); vec3 q0 = NL(L0), q1 = NL(max(L0,2.)+1.6);
    float l0 = smoothstep(.16,.95, q0.r-.45*q0.b+.05), l1 = smoothstep(.10,.95, q1.r-.45*q1.b+.05);
    float sl = log2(max(sp,.004)*6.5), sf = fract(sl), s0 = exp2(floor(sl)); float gr = mix(1., .22+7.5*mix(spark(w,s0),spark(w,s0*2.),sf), smoothstep(1.3,.35,sp));
    c += uNight*(1.-water*.7)*(vec3(1.,.58,.22)*l0*l0*mix(.55,1.9,smoothstep(120.,900.,uW))*gr + vec3(1.,.44,.13)*l1*mix(.16,.30,smoothstep(120.,900.,uW))); }
  // aerial perspective
  float hz = 1.-exp(-pow(max(dist-D*.9,0.)/(D*3.6), 1.35)); hz = max(hz, .05);
  vec3 hc = mix(uHor, vec3(.16,.34,.72)*mix(1.,.35,uNight), smoothstep(500.,3000.,uW)*.85) + uSunCol*.10*pow(max(dot(-v,uSun),0.),4.)*(1.-uNight);
  c = mix(c, hc, hz*.86); c = mix(c, hc, .8*(1.-feather(uvOf(bWide,w),.07)));
  o = vec4(c,1.);
}`;

export const SKY_VERT = `in vec3 position; out vec2 vN; void main(){ vN=position.xy; gl_Position=vec4(position.xy,.99999,1.); }`;
export const SKY_FRAG = /* glsl */`
in vec2 vN; out vec4 o;
void main(){
  vec4 a = uIVP*vec4(vN,-1.,1.), b = uIVP*vec4(vN,1.,1.); vec3 d = normalize(b.xyz/b.w-a.xyz/a.w), q = uCam;
  float A = dot(d.xy,d.xy)/(2.*uRad), B = d.z+dot(q.xy,d.xy)/uRad, C = q.z+dot(q.xy,q.xy)/(2.*uRad);
  float hm = B<0. ? C-B*B/(4.*A) : 1e5; vec3 c = skyCol(d, hm);
  float k = smoothstep(uW*.12, uW*.6+60., hm)*max(uNight, smoothstep(600.,2500.,uW));
  vec2 g = vec2(atan(d.x,d.y), asin(clamp(d.z,-1.,1.)))*120.; vec2 id = floor(g); float r = hash(id); vec2 f = fract(g)-.5-(vec2(hash(id+7.),hash(id+3.))-.5)*.6;
  c += vec3(.8,.9,1.)*k*step(.90,r)*smoothstep(.12,.0,length(f))*(r-.88)*14.;
  o = vec4(c,1.);
}`;

export const DEPTH_FRAG = `out vec4 o; void main(){ o=vec4(0.); }`;

// clouds: three parallax slices + one veil close to the lens for the dive
export const CLOUD_VERT = /* glsl */`
in vec3 position; uniform float uAlt; out vec2 vW; out vec3 vP;
void main(){ vW = position.xy*uW*4.5; vP = place(vW, uAlt); gl_Position = uVP*vec4(vP,1.); }`;
export const CLOUD_FRAG = /* glsl */`
in vec2 vW; in vec3 vP; out vec4 o; uniform float uAmt, uCov, uHole, uAlt, uVeil; uniform vec2 uHoleP;
float oct(vec2 q, float l){ float lv = exp2(floor(log2(l))), f = fract(log2(l)); return mix(nz(q/(lv*5.)), nz(q/(lv*10.)), f); }
float den(vec2 w){ vec2 q = w + uTime*vec2(1.6,.7)*uW*.004; float a=0.,s=0.;
  for(int i=0;i<6;i++){ float g = pow(.56,float(i)); a += g*oct(q + float(i)*17., uW*1.1/pow(2.3,float(i))); s+=g; } return a/s; }
void main(){
  vec2 w = uC+vW; float d = den(w), c = smoothstep(uCov, uCov+.13, d);
  float lit = clamp((d-den(w+normalize(uSun.xy)*uW*.035))*5.+.55, 0., 1.);
  float r = length(vW-uHoleP)/uW; c *= mix(1., smoothstep(.30,.95,r), uHole);
  c *= smoothstep(4.4,2.2,length(vW)/uW);
  if (uVeil>0.) c = max(c, 0.)*1.0;
  vec3 col = mix(uAmb*.85+uHor*.18, uSunCol*.80+uAmb*.55, lit*(1.-uNight*.4));
  float dist = length(uCam-vP), D = length(uCam); col = mix(col, uHor, .5*(1.-exp(-pow(max(dist-D,0.)/(D*2.4),1.4))));
  float a = c*uAmt; o = vec4(col*a, a);
}`;

// ribbons: constant pixel width, draped on terrain or lifted on a flight arc
export const LINE_VERT = /* glsl */`
in vec4 aPos;   // xy, side, s
in vec4 aNext;  // neighbour xy, arc height, neighbour arc
uniform vec2 uRes; uniform float uPx, uArc, uLift, uSgn; out float vS, vD;
vec4 pr(vec2 w, float arc){ float h = max(height(w, uW*.004).x,0.)*uEx; return uVP*vec4(place(w-uC, h + arc*uArc + uLift*uW),1.); }
void main(){
  vec4 a = pr(aPos.xy,aPos.w<-5.?0.:aNext.z), b = pr(aNext.xy,aNext.w); vS = aPos.w; vD = aPos.z;
  vec2 t = (b.xy/max(b.w,1e-4)-a.xy/max(a.w,1e-4))*uRes*(aPos.w>.9999?-1.:1.); t = length(t)<1e-6?vec2(1.,0.):normalize(t);
  a.xy += vec2(-t.y,t.x)*aPos.z*uPx/uRes*2.*a.w; a.z -= .0022*a.w*(1.+uArc); gl_Position = a;
}`;
export const LINE_FRAG = /* glsl */`
in float vS, vD; out vec4 o; uniform float uHead, uTail, uCore, uGlow, uAlpha, uPulse, uPx; uniform vec3 uCol, uHot;
void main(){
  if (vS > uHead) discard; float d = abs(vD)*uPx, hot = uTail>0. ? exp(-(uHead-vS)/uTail) : 0.;
  float pl = uPulse>=0. ? exp(-pow((fract(vS-uPulse+.5)-.5)/.055,2.)) : 0.; hot = max(hot, pl);
  float core = smoothstep(uCore+1.,uCore-1.,d*(1.-.25*hot)), gl = exp(-d*d/(uPx*uPx*.12))*uGlow*(.45+.75*hot);
  float edge = smoothstep(uPx, uPx*.8, d); float a = clamp(core + gl*(1.-core), 0., 1.)*edge*uAlpha;
  vec3 c = mix(uCol, uHot, core*(mix(.04,.30,uNight)+.80*hot)); c *= mix(1.,1.15,hot); o = vec4(c*a, a);
}`;
export const DOT_VERT = /* glsl */`
in vec3 position; uniform vec2 uP, uRes; uniform float uSize; out vec2 vN;
void main(){ vN = position.xy; float h = max(height(uP,uW*.004).x,0.)*uEx; vec4 a = uVP*vec4(place(uP-uC,h+uW*.002),1.); a.xy += position.xy*uSize/uRes*2.*a.w; a.z -= .004*a.w; gl_Position = a; }`;
export const DOT_FRAG = /* glsl */`
in vec2 vN; out vec4 o; uniform float uAlpha, uSize; uniform vec3 uCol;
void main(){ float r = length(vN)*uSize, R = uSize*.42; float f = smoothstep(R+1.,R-1.,r), in_ = smoothstep(R*.62+1.,R*.62-1.,r); float sh = smoothstep(uSize,R*.8,r)*.35;
  float a = max(f, sh)*uAlpha; vec3 c = mix(vec3(0.), mix(vec3(1.), uCol, in_), f); o = vec4(c*a,a); }`;
export const RING_VERT = /* glsl */`
in vec3 position; uniform vec2 uP; uniform float uR; out vec2 vN;
void main(){ vN = position.xy; float h = max(height(uP,uW*.03).x,0.)*uEx; gl_Position = uVP*vec4(place(uP-uC+position.xy*uR, h+uW*.004),1.); }`;
export const RING_FRAG = /* glsl */`
in vec2 vN; out vec4 o; uniform float uK; uniform vec3 uCol;
void main(){ float r = length(vN); if (r>1.) discard; float w = mix(.10,.012,uK); float a = exp(-pow((r-.96+w)/w,2.))*pow(1.-uK,1.5) + .22*smoothstep(1.,.1,r)*pow(1.-uK,5.);
  a = clamp(a*.95,0.,1.); vec3 c = mix(vec3(2.4,.80,.20), vec3(3.4,2.7,2.), smoothstep(.2,.9,a)); o = vec4(c*a,a); }`;
export const RESOLVE_FRAG = /* glsl */`
precision highp float; in vec2 vN; out vec4 o; uniform sampler2D tA; uniform float uOpaque, uSeed;
float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)))*43758.5453); }
vec3 film(vec3 x){ x *= .92; return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); }
void main(){ vec4 c = texture(tA, vec2(vN.x,-vN.y)*.5+.5); float a = clamp(c.a,0.,1.); vec3 x = a>1e-4 ? c.rgb/a : vec3(0.);
  x = pow(film(x), vec3(1./2.2)); x += (hash(gl_FragCoord.xy+uSeed)-.5)/255.; o = vec4(x, uOpaque>.5?1.:a); }`;
