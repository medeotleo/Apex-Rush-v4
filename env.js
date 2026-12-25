/* =====================================================================
   env.js — scena 2D in pixel art con volume e luce del sole (WebGL2). La usano tutti i circuiti: Monza da env_monza.js, gli altri 23 da env_world.js + env_props.js + env_tracks.js.
   Vista a 3/4: un punto alto z si disegna più in su di K·z e un filo più lontano dal centro (LEAN = parallasse).
   Tutto nasce a bassa risoluzione, 1,5 pixel per unità (9,31 px/m), e si ingrandisce con pixel netti.
   LIVELLI, dal basso: 1 terreno · 2 pista, cordoli, gomma (nastro + canvas G) · 3 ombre proiettate · 4 auto e persone (canvas B) · 5 oggetti con volume e tribune
   · 6 chiome alte e ponti · 7 luce solare · 8 atmosfera · 9 interfaccia (resta sul canvas #game, la luce non la tocca).
   Le ombre si calcolano ogni fotogramma: una mappa delle altezze vista da sopra + un raggio verso il sole per ogni pixel. Cambi l'ora e girano tutte insieme.
   ===================================================================== */
(function () {
'use strict';
const E = window.Env = { S: 1.5, K: 0.8, LEAN: 0.0011, scenes: {}, ready: false, fail: false };
const S = E.S, K = E.K;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), lerp = (a, b, t) => a + (b - a) * t;
const store = (k, v) => { try { if (v === undefined) return localStorage.getItem('apex.env.' + k); localStorage.setItem('apex.env.' + k, v); } catch (e) { return null; } };
let cv = null, gl = null, P = {}, T = {}, F = {}, A = null, cur = null, lw = 0, lh = 0, vKey = '', gC, bC, gX, bX, men = [], V = null, Q = 2, avg = 16, since = 0, was = 0, lastT = 0, RS = S;      // RS: pixel per unità di questo fotogramma. Con la vista allargata scende insieme allo zoom: stesso numero di pixel da calcolare, grandi uguale sullo schermo

/* ------------------------------ sole ------------------------------ */
// posizione vera del sole a Monza (45,62° N, 9,28° E) il 6 settembre, giorno del GP 2026. L'altezza "di scena" è compressa: al tramonto le ombre sarebbero lunghe oltre 130 m
const G0 = { lat: 45.62, lon: 9.28, tz: 2, dec: 6.4 };      // ogni scena può avere le sue coordinate, il fuso e la declinazione del giorno di gara
E.sunAt = h => { const g = (cur && cur.geo) || G0, LAT = g.lat * Math.PI / 180, DEC = g.dec * Math.PI / 180, ha = (h - g.tz + g.lon / 15 + 0.025 - 12) * Math.PI / 12, el = Math.asin(Math.sin(LAT) * Math.sin(DEC) + Math.cos(LAT) * Math.cos(DEC) * Math.cos(ha)), az = Math.atan2(Math.sin(ha), Math.cos(ha) * Math.sin(LAT) - Math.tan(DEC) * Math.cos(LAT)) + Math.PI; return { el: el * 180 / Math.PI, az: az * 180 / Math.PI }; };
E.PRESETS = { golden: { hour: 19, power: 100, warm: 70, angle: 0 }, morning: { hour: 8.5, power: 95, warm: 45, angle: 0 }, noon: { hour: 13.5, power: 100, warm: 15, angle: 0 }, night: { hour: 21.5, power: 100, warm: 50, angle: 0 } };
// gli orari dei quattro preset seguono il sole vero del posto e del giorno di gara: «Golden hour» è sempre il momento in cui il sole è a 9° sull'orizzonte
const HOURS = { golden: 19, morning: 8.5, noon: 13.5, night: 21.5 };
function setHours(g) { if (!g) { for (const k in HOURS) E.PRESETS[k].hour = HOURS[k]; return; } const q = h => Math.round(h * 4) / 4; let noon = 12, set = 18, gold = 17, morn = 8; for (let h = 9, b = -99; h < 16; h += 0.25) { const e = E.sunAt(h).el; if (e > b) { b = e; noon = h; } } for (let h = noon; h < 24; h += 0.05) { const e = E.sunAt(h).el; if (e > 9) gold = h; if (e > 0) set = h; } for (let h = noon; h > 3; h -= 0.05) if (E.sunAt(h).el > 20) morn = h; E.PRESETS.golden.hour = q(gold); E.PRESETS.morning.hour = Math.max(6.5, q(morn)); E.PRESETS.noon.hour = q(noon); E.PRESETS.night.hour = Math.min(22, q(set + 1.6)); }
E.sun = Object.assign({}, E.PRESETS.golden); try { const s = JSON.parse(store('sun')); if (s && isFinite(s.hour)) E.sun = Object.assign(E.sun, s); } catch (e) { /* prima volta */ }
E.layers = { track: 1, shadows: 1, objects: 1, canopy: 1, sun: 1, air: 1 };
function lightNow() {
  const u = E.sun, p = E.sunAt(u.hour), day = clamp((p.el + 1) / 7, 0, 1), el = clamp(20 + Math.max(0, p.el) * 0.75, 20, 62), az = (p.az + u.angle) * Math.PI / 180, low = clamp(1 - p.el / 38, 0, 1), w = clamp(u.warm / 100 * (0.35 + low), 0, 1.25), I = u.power / 100 * day;
  const mix = (a, b, t) => a.map((v, i) => lerp(v, b[i], t)), sun = mix([1.02, 1.0, 0.94], [1.20, 0.88, 0.52], Math.min(1, w)).map(v => v * I);
  const amb = mix([0.13, 0.15, 0.30], mix([0.50, 0.55, 0.68], [0.56, 0.52, 0.70], Math.min(1, w)), day);
  if (cur && cur.geo) for (let k = 0; k < 3; k++) amb[k] += [0.05, 0.055, 0.075][k] * (1 - day);      // gare sotto i fari: il fondo resta leggibile
  return { dir: [Math.sin(az), -Math.cos(az)], el, tan: Math.tan(el * Math.PI / 180), sun, amb, night: 1 - day, low: low * day, I, real: p };
}
E.light = lightNow;

/* ------------------------------ shader ------------------------------ */
const HEAD = '#version 300 es\nprecision highp float;precision highp int;precision highp sampler2D;uniform float uS;\n';
const PROJ = `uniform vec4 uCam;uniform vec2 uRes;uniform float uTime;   // uCam: centro x,y, lean, K
vec4 proj(vec3 p,float dz){vec2 q=(p.xy-uCam.xy)*(1.+uCam.z*p.z);q.y-=uCam.w*p.z;return vec4(q*vec2(2.,-2.)*uS/uRes,-(p.z+dz)/420.,1.);}
vec4 plan(vec2 p){return vec4((p-uCam.xy)*vec2(2.,-2.)/uRes,0.,1.);}\n`;
const OUT = 'layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;\nvoid put(vec3 c,float m,vec3 n,float z){o0=vec4(c,m);n=normalize(n);o1=vec4(n.xy*.5+.5,clamp(z/255.,0.,1.),1.);}\n';
const QUAD = HEAD + 'out vec2 uv;void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);uv=vec2(p.x,1.-p.y);gl_Position=vec4(p*2.-1.,.999,1.);}';
const HASH = 'float hash(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}\nfloat vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}\n';
const HEX = h => { const n = parseInt(h.slice(1), 16); return 'vec3(' + [n >> 16, n >> 8 & 255, n & 255].map(v => (v / 255).toFixed(3)).join(',') + ')'; };
E.PAL = { grass: ['#4f6a3c', '#6b8241', '#86984a', '#a3ab58'], tuft: ['#5a7139', '#b9bc66'], flower: ['#f4eee6', '#e58aa6', '#e9a13f', '#8f7ac0', '#d4574e'], wood: ['#4a5236', '#646139', '#8a7443'], path: ['#c9a067', '#d6b27a', '#e2c592'], asphalt: ['#474653', '#52515e', '#5f5e6a'], runoff: ['#75747f', '#82808a'], gravel: ['#c0a27a', '#d3b98f', '#a88b68'], kerb: ['#c8393f', '#ece4da'], line: ['#ece7df'], strip: ['#87809a'], paved: ['#6b6870', '#787479', '#848083'], water: ['#1f4f74', '#2d6d8f', '#5d9fb2', '#cfe6e2'], outline: ['#2c2133'], shadow: ['#6b5b8c'] };
const pal = k => { const l = E.PAL[k]; return 'vec3[' + l.length + '](' + l.map(HEX).join(',') + ')'; };
const PAL0 = E.PAL, mkSRC = () => ({
  ground: [QUAD, HEAD + 'in vec2 uv;uniform vec4 uCam;uniform vec2 uRes;uniform sampler2D uG,uMask;uniform vec4 uB;uniform float uTime;' + OUT + `void main(){vec2 a=floor(uv*uRes)+.5;vec2 w=uCam.xy+(a-uRes*.5)/uS;vec2 px=floor(w*uS+.001);
vec4 g=texture(uG,(px+.5)/512.);float m2=texture(uG,(floor(px/3.)*3.+vec2(170,60))/1530.).r;vec4 k=texture(uMask,(w-uB.xy)/uB.zw);
vec3 gr[4]=${pal('grass')};float v=g.r*.62+m2*.5;int i=v<.42?0:v<.56?1:v<.70?2:3;vec3 c=gr[i];
vec3 wd[3]=${pal('wood')};float e=k.r+(g.r-.5)*.5;if(e>.46){c=mix(gr[min(i,1)],wd[g.r>.52?1:0],.75);if(g.b>.80)c=wd[2];}
vec3 pt[3]=${pal('path')};float q=k.g+(g.r-.5)*.55+(g.b-.5)*.10;bool path=q>.46;if(path){c=pt[g.b>.72?2:g.b<.22?0:1];}else if(q>.40)c=gr[1]*.86;
if(!path){int t=int(g.g*255.+.5);if(t==40||t==100)c=mix(c,${HEX(E.PAL.tuft[0])},.7);else if(t==70)c=mix(c,${HEX(E.PAL.tuft[1])},.55);else if(t>=120&&e<.5){vec3 fl[5]=${pal('flower')};c=t==230?${HEX('#f3d35c')}:fl[(t-120)/20];}}
float pv=k.a+(g.r-.5)*.16;if(pv>.5){vec2 q=floor(px/vec2(9.,9.));bool ln=mod(px.x,18.)<1.||mod(px.y+floor(px.x/18.)*9.,18.)<1.;vec3 pa[3]=${pal('paved')};c=pa[g.b>.70?2:g.b<.32?0:1];if(ln)c*=.90;if(m2>.62)c=mix(c,pa[0],.35);}
float wa=k.b+(g.r-.5)*.10;if(wa>.47){vec3 wc[4]=${pal('water')};if(wa<.53){put(wc[3]*.8+.1,0.,vec3(0.,0.,1.),0.);return;}vec2 q=px*vec2(1.,2.1);float r1=texture(uG,(floor(q+vec2(uTime*5.,uTime*2.))+.5)/512.).r,r2=texture(uG,(floor(q*1.7-vec2(uTime*3.,uTime*4.))+.5)/512.).b;float d=smoothstep(.53,.95,wa);float t=r1*.55+r2*.45;
c=mix(wc[1],wc[0],d);if(t>.60)c=wc[2];if(t>.72||(r2>.80&&r1>.55))c=wc[3];put(c,.62,vec3((r1-.5)*.7,(r2-.5)*.7,1.),0.);return;}
put(c,0.,vec3((g.b-.5)*.12,(g.r-.5)*.14,1.),0.);}`],
  road: [HEAD + 'layout(location=0) in vec4 a;layout(location=1) in vec4 b;layout(location=2) in vec4 c;layout(location=3) in vec4 d;out vec4 vA,vB,vC;out vec2 vW;out float vH;' + PROJ + 'void main(){vW=a.xy;vA=a;vB=b;vC=c;vH=d.x;vec4 p=proj(vec3(a.xy,d.x),0.);p.z=abs(a.z)/1000.+.002-d.x/420.;gl_Position=p;}',
    HEAD + 'in vec4 vA,vB,vC;in vec2 vW;in float vH;uniform sampler2D uG;uniform vec4 uDim;' + OUT + `void main(){float l=vA.z,al=abs(l),s=vA.w,H=vC.w,KB=uDim.y,RO=uDim.z;vec2 px=floor(vW*uS+.001);vec4 g=texture(uG,(px+.5)/512.);vec4 g2=texture(uG,(floor(px/2.)+.5)/512.);
float wall=vB.x,kp=vB.y,sd=l<0.?-1.:1.;float gv=l<0.?vB.z:vB.w,fl=l<0.?vC.x:vC.y;if(al>wall+2.||(vH>1.&&al>H+KB+4.))discard;
vec3 as[3]=${pal('asphalt')},ro[2]=${pal('runoff')},gvl[3]=${pal('gravel')},gr[4]=${pal('grass')};float w=(g.r-.5)*9.+(g.b-.5)*5.;
if(al<H){float patchy=texture(uG,vec2(s*.0021,l*.004)).r;vec3 c=as[g.b>.78?2:g.b<.30?0:1];c=mix(c,as[2],step(.60,patchy)*.45);float rub=exp(-pow((l-vC.z)/(H*.34),2.));c*=1.-.20*rub;if(fract(s/186.)<.006)c*=.88;
 if(al>H-3.2&&al<H-.8)c=${HEX(E.PAL.line[0])}*(g.b>.85?.86:1.);put(c,.4,vec3((g.b-.5)*.2,(g.g-.2)*.02,1.),vH);return;}
if(al<H+KB){float kerb=step(.0011,kp*sd)+step(.0024,-kp*sd);if(kerb>.5){bool r=fract(s/18.)<.5;vec3 c=r?${HEX(E.PAL.kerb[0])}:${HEX(E.PAL.kerb[1])};if(al<H+1.4||al>H+KB-1.2)c*=.72;put(c,.4,vec3(0.,0.,1.),1.+vH);return;}
 vec3 c=mix(as[2],ro[0],.5);if(g.b>.75)c=ro[1];put(c,.4,vec3(0.,0.,1.),vH);return;}
if(al<H+KB+RO+w*.55){vec3 c=ro[g2.b>.6?1:0];if(g.b>.86)c*=.9;if(fl>.5&&fract((l*.8+s*sd)/34.)<.5)c=mix(c,${HEX(E.PAL.strip[0])},.45);float gq=(al-(H+KB+RO*.62))/(RO*.38);if(gv<.4&&g.r+gq*.34>.86)c=gr[1];put(c,.4,vec3((g.b-.5)*.2,0.,1.),vH);return;}
if(gv>.4&&al<wall-3.+w*.2){vec3 c=gvl[g.b>.66?1:g.b<.26?2:0];if(mod(floor(l*uS+w*.15),9.)<1.)c*=.90;put(c,0.,vec3((g.b-.5)*.9,(g.r-.5)*.6,1.),vH);return;}
discard;}`],
  mesh: [HEAD + 'layout(location=0) in vec3 p;layout(location=1) in vec3 t;layout(location=2) in vec4 c;layout(location=3) in vec4 n;out vec3 vT;out vec4 vC;out vec3 vN;out float vZ;uniform bool uPlan;' + PROJ + `void main(){vec3 q=p;if(t.z>7.5&&t.z<8.5){float a=t.x*.11;q.y+=sin(uTime*5.+t.x*.5+p.x*.03)*a*1.6;q.x+=cos(uTime*3.7+t.x*.4)*a*.6;}
if(t.z>12.5){float k=c.a;q.y+=sin(uTime*5.5+p.x*.05+k*4.)*1.5*k;q.x-=k*k*1.2*(1.+sin(uTime*3.1+p.y));}
vT=t;vC=c;vN=n.xyz;vZ=q.z;gl_Position=uPlan?plan(q.xy):proj(q,0.);}`,
    HEAD + 'in vec3 vT;in vec4 vC;in vec3 vN;in float vZ;uniform bool uPlan;uniform sampler2D uTxt;uniform float uTime,uNight;' + HASH + OUT + `void main(){int m=int(vT.z+.5);vec2 u=floor(vT.xy*1.5+.01);
if(m==4){bool post=mod(u.x,36.)<2.;if(uPlan)discard;if(!post&&(mod(u.x+u.y,5.)>=1.&&mod(u.x-u.y,5.)>=1.))discard;if(!post&&mod(u.x+u.y*2.,3.)<1.)discard;put(post?vec3(.45,.45,.52):vec3(.62,.62,.68),0.,vN,vZ);return;}
if(uPlan&&m>10&&m!=13)discard;if(uPlan){o0=vec4(vZ/255.,0.,0.,1.);o1=o0;return;}
vec3 c=vC.rgb;float mt=vC.a,h=hash(u);
if(m==0)c*=h>.93?.90:h<.05?1.07:1.;
else if(m==1){vec2 k=mod(u,vec2(15.,21.));bool w=k.x>=4.&&k.x<12.&&k.y>=5.&&k.y<15.;if(w){bool fr=k.x<5.||k.x>10.||k.y<6.||k.y>13.;if(fr)c*=.62;else{bool on=hash(floor(u/vec2(15.,21.))+3.)<.14+uNight*.36;c=on?vec3(1.,.74,.36):mix(vec3(.30,.40,.56),vec3(.55,.66,.76),step(k.y,9.));mt=on?mix(.6,1.,uNight):.6;}}else if(h>.94)c*=.93;}
else if(m==2){c*=mod(u.x,5.)<1.?.80:1.;}
else if(m==3){vec2 k=mod(u,vec2(6.,4.));bool belt=mod(floor(u.x/24.),2.)<1.;c=belt?${HEX('#c8393f')}:${HEX('#ece4da')};if(k.x<1.||k.y<1.)c*=.45;else if(k.x>4.)c*=.8;}
else if(m==5){c=mod(floor(u.x/12.),2.)<1.?c:${HEX('#f0e9dc')};if(h>.95)c*=.94;}
else if(m==6){vec4 t=texture(uTxt,vT.xy);if(t.a<.5)discard;c=t.rgb;}
else if(m==7){float k=mod(u.y,4.);c*=k<1.?.72:k<2.?1.08:1.;if(mod(u.x,30.)<2.)c*=.6;}
else if(m==8){float k=vT.x/15.;c=vC.a>.5?(k<.34?vec3(.17,.52,.32):k<.67?vec3(.95,.93,.88):vec3(.80,.20,.21)):vC.rgb;c*=.88+.2*sin(uTime*5.+vT.x*.5);mt=0.;}
else if(m==9){c*=.94+.10*hash(floor(u/6.));if(mod(u.x,46.)<1.)c*=.7;if(vnoise(u*.045)>.70&&h>.35)c=mix(c,vec3(.42,.50,.27),.8);if(mod(u.y,31.)<1.)c*=.88;}
else if(m==10){c=mix(c,vec3(.72,.80,.86),step(mod(u.x+u.y,22.),5.)*.6);mt=.6;}
else if(m==11){mt=mix(.0,1.,uNight);}
else if(m==13){vec4 t=texture(uTxt,vT.xy);if(t.a<.5)discard;c=t.rgb*(.90+.16*sin(uTime*5.5+vC.a*7.+1.));mt=0.;}
else if(m==14){vec2 k=mod(u,vec2(7.,9.));bool w=k.x>=1.&&k.x<6.&&k.y>=2.&&k.y<7.;if(w){float r=hash(floor(u/vec2(7.,9.))+7.);bool on=r<.08+uNight*.30;c=on?(r<.3?vec3(1.,.80,.48):vec3(.78,.90,1.)):mix(vec3(.22,.32,.46),vec3(.46,.60,.72),step(k.y,4.));mt=on?mix(.6,1.,uNight):.6;}else if(h>.95)c*=.93;}
else if(m==15){float k=fract(vT.x/14.+uTime*.35)*3.;vec3 q=k<1.?vC.rgb:k<2.?vec3(.98,.95,.90):vC.rgb*.55;c=q;mt=mix(.6,1.,uNight);}
put(c,mt,vN,vZ);}`.replace('vnoise', 'vn')],
  spr: [HEAD + `layout(location=0) in vec4 i0;layout(location=1) in vec4 i1;layout(location=2) in vec4 i2;layout(location=3) in vec4 i3;out vec2 vT;flat out vec3 vC;flat out vec2 vF;uniform vec2 uAt;` + PROJ + `void main(){ // i0 x,y,z,flip · i1 rettangolo · i2 ox,oy,sporgenza,altezza dello strato · i3 colore, vento
vec2 c=vec2(gl_VertexID&1,(gl_VertexID>>1)&1);vec2 q=i2.xy+c*i1.zw;if(i0.w>.5)q.x=-q.x-0.;float zt=max(0.,-q.y/1.5/uCam.w);vec2 b=(i0.xy-uCam.xy)*(1.+uCam.z*(i0.z+i2.w));
float sw=i3.w*sin(uTime*1.3+i0.x*.021+i0.y*.013)+i3.w*.5*sin(uTime*2.9+i0.y*.05);vec2 s=floor((b+vec2(0.,-uCam.w*i0.z))*uS+(q+vec2(sw,0.))*(uS/1.5)+uRes*.5+.5);
gl_Position=vec4((s/uRes*2.-1.)*vec2(1.,-1.),-(i0.z+zt+i2.z)/420.,1.);vT=i1.xy+c*i1.zw;vC=i3.rgb;vF=vec2(i0.w>.5?-1.:1.,i0.z);}`,
    HEAD + 'in vec2 vT;flat in vec3 vC;flat in vec2 vF;uniform sampler2D uA,uN;uniform vec2 uAt;' + OUT + 'void main(){ivec2 t=ivec2(floor(vT));vec4 a=texelFetch(uA,t,0);if(a.a<.5)discard;vec4 n=texelFetch(uN,t,0);vec3 N=vec3((n.xy*2.-1.)*vec2(vF.x,1.),0.);N.z=sqrt(max(0.,1.-dot(N.xy,N.xy)));int k=int(a.a*255.+.5);vec3 c=a.rgb;float m=0.;if(k>=236&&k<=244)c*=vC;else if(k<=230){m=.2;c*=vC;}put(c,m,N,n.z*255.+vF.y);}'],
  crowd: [HEAD + `layout(location=0) in vec4 i0;layout(location=1) in vec4 i1;uniform vec4 uR[72];uniform vec3 uHot;out vec2 vT;flat out vec3 vC;flat out float vZ;` + PROJ + HASH + `void main(){ // i0 x,y,z,variante+12*lato · i1 posto lungo la tribuna 0..1, tribuna, caso, colore
int va=int(i0.w+.5);float T=8.,p=mod(uTime+i1.y*.61,T)/3.4,d=abs(p-i1.x*.9-.05);int f=d<.05?2:d<.11?1:0;float hot=step(distance(i0.xy,uHot.xy),uHot.z);
if(f==0){float r=fract(i1.z*7.+floor(uTime*mix(.5,2.4,hot)+i1.z*9.)*.371);f=r<mix(.03,.24,hot)?2:r<mix(.16,.62,hot)?1:0;}
if(i1.y>900.)f=max(f,1);vec4 q=uR[(va%12)*6+(va/12)*3+f];vec2 c=vec2(gl_VertexID&1,(gl_VertexID>>1)&1);vec2 o=vec2(-q.z*.5,-q.w)+c*q.zw;float up=f==2?1.:0.;vec2 b=(i0.xy-uCam.xy)*(1.+uCam.z*i0.z);b.y-=uCam.w*i0.z;
vec2 s=floor(b*uS+(o-vec2(0.,up))*(uS/1.5)+uRes*.5+.5);gl_Position=vec4((s/uRes*2.-1.)*vec2(1.,-1.),-(i0.z+4.+(1.-c.y)*q.w/1.5/uCam.w)/420.,1.);vT=q.xy+c*q.zw;vZ=i0.z;float k=i1.w;vC=vec3(floor(k/65536.),floor(mod(k,65536.)/256.),mod(k,256.))/255.;}`,
    HEAD + 'in vec2 vT;flat in vec3 vC;flat in float vZ;uniform sampler2D uA,uN;' + OUT + 'void main(){ivec2 t=ivec2(floor(vT));vec4 a=texelFetch(uA,t,0);if(a.a<.5)discard;vec4 n=texelFetch(uN,t,0);vec3 N=vec3(n.xy*2.-1.,.45);int k=int(a.a*255.+.5);put(k>=236&&k<=244?a.rgb*vC:a.rgb,0.,N,n.z*255.+vZ);}'],
  disc: [HEAD + 'layout(location=0) in vec4 a;layout(location=1) in vec4 b;out vec2 q;flat out vec3 v;' + PROJ + 'void main(){vec2 c=vec2(gl_VertexID&1,(gl_VertexID>>1)&1)*2.-1.;q=c;v=vec3(a.w,b.w,b.z);vec2 r=c*vec2(a.z,b.x),k=vec2(cos(b.y),sin(b.y));gl_Position=plan(a.xy+vec2(r.x*k.x-r.y*k.y,r.x*k.y+r.y*k.x));}',
    HEAD + 'in vec2 q;flat in vec3 v;layout(location=0) out vec4 o;' + HASH + 'void main(){float d=dot(q,q);if(v.y>.5){vec2 c=q*v.z*.105+v.x*3.1;float n=vn(c)*.65+vn(c*2.3+7.)*.35;if(d+n*.75-.30>1.||n<.30+d*.10)discard;o=vec4(v.x*(1.-.30*d)/255.,0.,0.,1.);}else o=vec4(v.x/255.,0.,0.,1.);}'],
  lamp: [HEAD + 'layout(location=0) in vec4 a;layout(location=1) in vec4 b;out vec2 q;flat out vec3 v;' + PROJ + 'void main(){vec2 c=vec2(gl_VertexID&1,(gl_VertexID>>1)&1)*2.-1.;q=c;v=b.rgb;gl_Position=plan(a.xy+c*a.z);}', HEAD + 'in vec2 q;flat in vec3 v;layout(location=0) out vec4 o;void main(){float d=clamp(1.-dot(q,q),0.,1.);o=vec4(v*d*d,1.);}'],
  light: [QUAD, HEAD + `in vec2 uv;uniform sampler2D uC,uN,uL1,uL2,uH,uLm;uniform vec2 uRes,uPR;uniform vec4 uCam,uPl;uniform vec2 uDir;uniform vec3 uSun,uAmb;uniform float uTan,uTime,uNight,uLow,uSoft;uniform vec4 uOn;uniform int uRays;layout(location=0) out vec4 o;` + HASH + `
float Ht(vec2 w){vec2 t=(w-uPl.xy)/uPl.zw+.5;return texture(uH,vec2(t.x,1.-t.y)).r*255.;}
void main(){ivec2 ip=ivec2(gl_FragCoord.xy);vec2 a=vec2(gl_FragCoord.x,uRes.y-gl_FragCoord.y);vec4 c=texelFetch(uC,ip,0),n=texelFetch(uN,ip,0);float z=n.b*255.,m=c.a;vec3 N=vec3(n.xy*2.-1.,0.);N.z=sqrt(max(.0,1.-dot(N.xy,N.xy)));vec3 al=c.rgb;
vec2 uT=a/uRes;float gl=0.;
if(z<4.){vec4 g=texture(uL1,uT);if(g.a>.01){al=al*(1.-g.a)+g.rgb;}
 vec4 b=texture(uL2,uT);if(b.a>.01){float k=b.a>.55?1.:b.a;vec3 bc=b.a>.55?b.rgb/b.a:b.rgb;al=al*(1.-k)+bc*(b.a>.55?1.:1.);if(k>.9){vec2 e=1./uRes;float ax=texture(uL2,uT-vec2(2.*e.x,0)).a-texture(uL2,uT+vec2(2.*e.x,0)).a,ay=texture(uL2,uT-vec2(0,2.*e.y)).a-texture(uL2,uT+vec2(0,2.*e.y)).a;
  float lm=dot(b.rgb,vec3(.4)),lx=dot(texture(uL2,uT+vec2(e.x,0)).rgb,vec3(.4))-lm,ly=dot(texture(uL2,uT+vec2(0,e.y)).rgb,vec3(.4))-lm;N=normalize(vec3(-ax*.9-lx*.7,-ay*.9-ly*.7,1.));m=.6;z=5.;}}}
else if(m<.1||m>.5){float e=0.;for(int k=0;k<4;k++){ivec2 d=k==0?ivec2(1,0):k==1?ivec2(-1,0):k==2?ivec2(0,1):ivec2(0,-1);float q=texelFetch(uN,clamp(ip+d,ivec2(0),ivec2(uRes)-1),0).b*255.;if(q<z-9.)e=1.;}if(e>.5&&z>9.)al=mix(al,${HEX(E.PAL.outline[0])},.72);}
vec2 w=uCam.xy+vec2((a.x-uRes.x*.5)/uS,(a.y-uRes.y*.5)/uS+uCam.w*z)/(1.+uCam.z*z);
float sh=0.;if(uOn.x>.5&&uNight<.98){float st=m>.1&&m<.3?16.:3.;for(int r=0;r<uRays;r++){float an=(float(r)-float(uRays-1)*.5)*uSoft;vec2 d=vec2(uDir.x-uDir.y*an,uDir.y+uDir.x*an);float t=st;for(int i=0;i<24;i++){float h=z+t*uTan;if(h>190.)break;if(Ht(w+d*t)>h+1.5){sh+=1.;break;}t*=1.21;}}sh/=float(uRays);if(m>.1&&m<.3)sh*=.50;}
float cl=smoothstep(.58,.80,vn(w*.0016+vec2(uTime*.012,uTime*.005))*.7+vn(w*.005+uTime*.01)*.3)*.45*uOn.z;sh=max(sh,cl);
float el=atan(uTan);vec3 L=vec3(uDir*cos(el),sin(el));float nl=dot(N,L),lit=clamp((nl+.30)/(L.z+.30),0.,1.28);lit=floor(lit*6.+.5)/6.;
float back=m>.1&&m<.3?max(0.,-dot(N.xy,uDir))*.30*(1.-sh):0.;
vec3 amb=uAmb*(.82+.30*N.z)*(m>.1&&m<.3?.9:1.);amb+=uSun*.10*max(0.,-dot(N.xy,uDir));vec3 li=uOn.y>.5?amb+uSun*(lit*(1.-sh)+back)*.86:vec3(1.);
vec2 pt=(w-uPl.xy)/uPl.zw+.5;vec3 lm=texture(uLm,vec2(pt.x,1.-pt.y)).rgb;li+=min(lm,vec3(1.05,1.,.92))*uNight*(.55+.45*max(0.,N.z));
vec3 col=al*li;
if(uOn.y>.5){vec3 H=normalize(L+normalize(vec3(0.,.62,.78)));float sp=pow(max(0.,dot(N,H)),m>.5&&m<.7?22.:8.);if(m>.5&&m<.7){col+=uSun*(sp*.75+pow(max(0.,dot(N.xy,uDir)),2.)*.30)*(1.-sh)+lm*uNight*.12;}
 else if(m>.3&&m<.5){vec2 q=(a/uRes-.5)*vec2(uRes.x/uRes.y,1.);float gz=clamp(dot(q,uDir)*1.1+.45,0.,1.);float gr=hash(floor(a*.5)+floor(w*.7));col+=uSun*(1.-sh)*gz*gz*(.13+.20*step(.965,gr))*uLow;}}
if(m>.9)col=al*mix(1.05,1.5,uNight);
o=vec4(col,1.);}`],
  half: [QUAD, HEAD + 'in vec2 uv;uniform sampler2D uC;uniform vec2 uD;uniform float uTh;out vec4 o;void main(){vec2 u=vec2(uv.x,1.-uv.y);vec3 c=vec3(0.);float w=0.;for(int i=-3;i<=3;i++){float k=exp(-float(i*i)*.16);c+=max(vec3(0.),texture(uC,u+uD*float(i)).rgb-uTh)*k;w+=k;}o=vec4(c/w,1.);}'],
  final: [QUAD, HEAD + `in vec2 uv;uniform sampler2D uC,uBl,uCr;uniform float uHas;uniform vec2 uRes,uScr,uOff,uShk;uniform vec3 uView;uniform vec2 uDir;uniform vec3 uSun;uniform vec4 uCam;uniform float uTime,uLow,uAir,uNight;out vec4 o;` + HASH + `void main(){vec2 p=(uv-.5)*uScr-uShk;float cr=cos(-uView.y),sr=sin(-uView.y);p=vec2(p.x*cr-p.y*sr,p.x*sr+p.y*cr)/uView.x*uS;vec2 t=p+uOff+uRes*.5;
float sc=uView.x*uView.z/uS;vec2 i=floor(t),f=t-i;vec2 b=sc>1.?clamp(f*sc,0.,.5)+clamp((f-1.)*sc+.5,0.,.5):f;vec2 u=(i+b)/uRes;vec3 c=texture(uC,vec2(u.x,1.-u.y)).rgb;
if(uHas>.5){vec4 k=texelFetch(uCr,ivec2(gl_FragCoord.xy),0);c=c*(1.-k.a)+k.rgb;}
if(uAir>.5){vec3 bl=texture(uBl,vec2(u.x,1.-u.y)).rgb;c+=min(bl*.5,vec3(.22));vec2 w=uCam.xy+(i-uRes*.5)/uS;vec2 q=(uv-.5)*vec2(uScr.x/uScr.y,1.);float k=clamp(dot(q,uDir)+.30,0.,1.);
 float ac=dot(w,vec2(-uDir.y,uDir.x)),al=dot(w,uDir);float ray=smoothstep(.52,.86,vn(vec2(ac*.017,al*.0016+uTime*.02)))*k;c+=uSun*(k*k*.12+floor(ray*4.+.5)/4.*.075)*uLow;
 vec2 mv=w*uS+vec2(uTime*7.,-uTime*3.+sin(uTime*.6)*4.);vec2 cell=floor(mv/46.);float h=hash(cell);vec2 pos=vec2(hash(cell+7.),hash(cell+13.))*44.;vec2 d=floor(mv-cell*46.-pos);if(h>.55&&d.x==0.&&d.y==0.)c+=uSun*(.18+.22*sin(uTime*2.+h*40.))*uLow;}
c=mix(c,c*c*(3.-2.*c),.18);float dv=dot(uv-.5,uv-.5);c*=1.-dv*.16;o=vec4(c,1.);}`]
});
let SRC = mkSRC(), palKey = '';
// ogni circuito ha la sua terra: erba, sabbia, ghiaia, cordoli (si ricompilano solo i due shader del suolo)
function setPal(p) { const k = JSON.stringify(p || 0); if (k === palKey) return; palKey = k; E.PAL = Object.assign({}, PAL0, p || {}); SRC = mkSRC(); for (const q of ['ground', 'road']) { if (P[q]) gl.deleteProgram(P[q].p); prog(q); } }
function prog(k) {
  const mk = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error('env ' + k + ': ' + gl.getShaderInfoLog(o)); return o; };
  const p = gl.createProgram(); gl.attachShader(p, mk(gl.VERTEX_SHADER, SRC[k][0])); gl.attachShader(p, mk(gl.FRAGMENT_SHADER, SRC[k][1])); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('env ' + k + ': ' + gl.getProgramInfoLog(p));
  const u = {}; for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) { const a = gl.getActiveUniform(p, i).name.replace('[0]', ''); u[a] = gl.getUniformLocation(p, a); } P[k] = { p, u };
}
function tex(w, h, f, data, rep) { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); if (data && data.tagName) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, data); else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, data || null); const r = rep ? gl.REPEAT : gl.CLAMP_TO_EDGE; for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, f], [gl.TEXTURE_MAG_FILTER, f], [gl.TEXTURE_WRAP_S, r], [gl.TEXTURE_WRAP_T, r]]) gl.texParameteri(gl.TEXTURE_2D, a, b); return t; }
function fbo(k, w, h, f, two) { const o = F[k]; if (o && o.w === w && o.h === h) return o; if (o) { gl.deleteFramebuffer(o.f); o.t.forEach(t => gl.deleteTexture(t)); if (o.d) gl.deleteRenderbuffer(o.d); }
  const r = { w, h, f: gl.createFramebuffer(), t: [tex(w, h, k === 'cl' ? gl.LINEAR : f)] }; if (two) r.t.push(tex(w, h, gl.NEAREST)); gl.bindFramebuffer(gl.FRAMEBUFFER, r.f); r.t.forEach((t, i) => gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, t, 0));
  if (two) { r.d = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, r.d); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, r.d); gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]); } return (F[k] = r); }

/* ------------------------------ avvio ------------------------------ */
const img = s => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = s; });
let boot = null;
E.boot = () => boot || (boot = (async () => {
  try {
    A = window.ENV_ATLAS; if (!A) throw new Error('atlas');
    cv = document.createElement('canvas'); cv.id = 'envCv'; cv.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;display:none'; gl = cv.getContext('webgl2', { alpha: false, antialias: false, depth: false, powerPreference: 'high-performance' }); if (!gl) throw new Error('webgl2');
    const g = document.getElementById('game'); g.parentNode.insertBefore(cv, g);
    cv.addEventListener('webglcontextlost', e => { e.preventDefault(); E.ready = false; E.fail = true; cv.style.display = 'none'; });
    const [a, n, gr] = await Promise.all(['atlas.png', 'atlas_n.png', 'ground.png'].map(f => img('assets/env/' + f)));
    for (const k in SRC) prog(k);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
    E.atlasImg = a; T.a = tex(0, 0, gl.NEAREST, a); T.n = tex(0, 0, gl.NEAREST, n); T.g = tex(0, 0, gl.NEAREST, gr, true); T.l1 = tex(1, 1, gl.NEAREST); T.l2 = tex(1, 1, gl.NEAREST);
    gC = document.createElement('canvas'); bC = document.createElement('canvas'); gX = gC.getContext('2d'); bX = bC.getContext('2d'); T.vao = gl.createVertexArray(); T.dyn = gl.createBuffer(); T.no = tex(1, 1, gl.NEAREST); if (E.carInit) E.carInit({ gl, HEAD, fbo, bindT }); E.ready = true;
  } catch (e) { E.fail = true; if (cv) cv.style.display = 'none'; console.warn('env', e && e.message); }
})());

/* ------------------------------ costruttore della scena ------------------------------ */
const CELL = 512, ck = (x, y) => Math.floor(x / CELL) * 4096 + Math.floor(y / CELL);
function Builder() {
  const mesh = new Map(), spr = new Map(), crowd = new Map(), disc = new Map(), lamps = [], bk = (m, k) => { let a = m.get(k); if (!a) m.set(k, a = []); return a; };
  const B = { lamps, count: { trees: 0, crowd: 0, quads: 0 }, texts: [] };
  const col = h => { const n = parseInt(h.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255]; }; B.col = col;
  // q: quattro punti [x,y,z] · n normale · c colore · pat motivo · uv in unità · mat materiale (0-255)
  B.quad = (q, n, c, pat, uv, mat) => { const a = bk(mesh, ck((q[0][0] + q[2][0]) / 2, (q[0][1] + q[2][1]) / 2)); uv = uv || [[0, 0], [1, 0], [1, 1], [0, 1]]; const C = Array.isArray(c) ? c : col(c); for (const i of [0, 1, 2, 0, 2, 3]) a.push(q[i][0], q[i][1], q[i][2], uv[i][0], uv[i][1], pat || 0, C[0], C[1], C[2], mat || 0, n[0], n[1], n[2]); B.count.quads++; };
  B.wall = (a, b, z0, z1, c, pat, mat, u0) => { const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, u = u0 || 0; B.quad([[a[0], a[1], z0], [b[0], b[1], z0], [b[0], b[1], z1], [a[0], a[1], z1]], [dy / l, -dx / l, 0], c, pat, [[u, z1 - z0], [u + l, z1 - z0], [u + l, 0], [u, 0]], mat); };      // normale a sinistra di a→b (y in giù)
  B.box = (x, y, a, w, d, z0, z1, wall, roof, pw, pr, mat) => { const ca = Math.cos(a), sa = Math.sin(a), p = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(q => [x + ca * q[0] * w / 2 - sa * q[1] * d / 2, y + sa * q[0] * w / 2 + ca * q[1] * d / 2]);
    for (let i = 0; i < 4; i++) B.wall(p[i], p[(i + 1) % 4], z0, z1, wall, pw, mat); B.quad(p.map(q => [q[0], q[1], z1]), [0, 0, 1], roof || wall, pr, [[0, 0], [w, 0], [w, d], [0, d]], mat); };
  B.flat = (x, y, a, w, d, z, c, pat, mat, uv) => { const ca = Math.cos(a), sa = Math.sin(a); B.quad([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(q => [x + ca * q[0] * w / 2 - sa * q[1] * d / 2, y + sa * q[0] * w / 2 + ca * q[1] * d / 2, z]), [0, 0, 1], c, pat, uv || [[0, 0], [w, 0], [w, d], [0, d]], mat); };
  B.sprite = (q, x, y, z, o) => { o = o || {}; const f = o.flip ? 1 : 0; bk(spr, ck(x, y)).push(x, y, z, f, q[0], q[1], q[2], q[3], q[4], q[5], o.bias || 1, o.par || 0, ...(o.tint || [1, 1, 1]), o.sway || 0); };
  B.tree = (sp, v, x, y, r) => { const t = A.tree[sp][v], tint = 0.94 + r * 0.12, f = r * 97 % 1 > 0.5, small = t.h < 45; t.l.forEach((q, i) => B.sprite(q, x, y, 0, { flip: f, bias: i ? t.r * 0.5 + i * 2 : 1, par: small ? 0 : [0, t.h * 0.55, t.h * 0.95][i], sway: i ? (small ? 0.3 : 0.45 * i) : 0, tint: [tint, tint, 0.96 + r * 0.06] })); bk(disc, ck(x, y)).push(x, y, t.r, t.h, t.r, 0, t.r, 1); B.count.trees++; };
  B.fan = (x, y, z, face, u, id, r, c) => { bk(crowd, ck(x, y)).push(x, y, z, Math.floor(r * 977) % 12 + (face ? 12 : 0), u, id, r, parseInt(c.slice(1), 16)); B.count.crowd++; };
  B.plate = (x, y, w, d, h, a) => bk(disc, ck(x, y)).push(x, y, w / 2, h, d / 2, a || 0, 0, 0);
  // testo in caratteri a pixel: ritorna le coordinate nella texture delle scritte
  B.text = (s, bg, fg, w, h) => { const k = s + bg + fg; let t = B.texts.find(q => q.k === k); if (!t) { t = { k, s, bg, fg, w: Math.round(w * S), h: Math.round(h * S) }; const l = B.texts[B.texts.length - 1]; t.x = l ? l.x + l.w + 1 : 0; t.y = l ? l.y : 0; t.rh = l ? Math.max(l.rh, t.h) : t.h; if (t.x + t.w > 1024) { t.x = 0; t.y += l.rh + 1; t.rh = t.h; } B.texts.push(t); } const e = 0.02; return [[t.x + e, t.y + e], [t.x + t.w - e, t.y + e], [t.x + t.w - e, t.y + t.h - e], [t.x + e, t.y + t.h - e]].map(q => [q[0] / 1024, q[1] / 512]); };
  const FW = 24, FH = 16;                                                // bandiera: 24 × 16 pixel
  const flagUV = c => { const n = B.texts.length, uv = B.text('flag:' + c, '#000', '#000', FW / S, FH / S); if (B.texts.length > n) B.texts[n].fl = c; return uv; };
  B.flag = (x, y, z, c, k, sd) => { const uv = flagUV(c), w = FW / S * (k || 1), h = FH / S * (k || 1), g = sd || 1, a = bk(mesh, ck(x, y)), n = 4, U0 = uv[0][0], U1 = uv[1][0], V0 = uv[0][1], V1 = uv[2][1]; for (let i = 0; i < n; i++) { const f0 = i / n, f1 = (i + 1) / n, P4 = [[f0, 0], [f1, 0], [f1, 1], [f0, 1]]; for (const q of [0, 1, 2, 0, 2, 3]) { const [f, v] = P4[q]; a.push(x + g * f * w, y, z - v * h / K, U0 + (U1 - U0) * f, V0 + (V1 - V0) * v, 13, 255, 255, 255, Math.round(f * 255), 0, 0.8, 0.6); } } B.count.quads += n; };
  B.pole = (x, y, h, c, k, col0) => { B.box(x, y, 0, 1.1, 1.1, 0, h, col0 || '#cfcac8', '#efe9e0'); if (c) B.flag(x + 0.5, y, h, c, k); };
  B.flagPlate = (q, c, n) => { const u = flagUV(c); B.quad(q, n || [0, 0.8, 0.6], '#ffffff', 6, [u[3], u[2], u[1], u[0]], 0); };
  B.finish = () => {
    const pack = (m, n) => { const R = new Map(); let c = 0; m.forEach(a => { c += a.length; }); const f = new Float32Array(c); let o = 0; m.forEach((a, k) => { R.set(k, [o, a.length / n]); f.set(a, o); o += a.length; }); return [f, R]; }, buf = d => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW); return b; };
    const R = { lamps, count: B.count }; { const V13 = 13, cells = new Map(); let nV = 0; mesh.forEach(a => { nV += a.length / V13; }); const ab = new ArrayBuffer(nV * 32), fl = new Float32Array(ab), u8 = new Uint8Array(ab), i8 = new Int8Array(ab); let v = 0; mesh.forEach((a, k) => { cells.set(k, [v, a.length / V13]); for (let i = 0; i < a.length; i += V13, v++) { fl.set(a.slice(i, i + 6), v * 8); u8.set(a.slice(i + 6, i + 10), v * 32 + 24); i8.set([a[i + 10] * 127, a[i + 11] * 127, a[i + 12] * 127, 0], v * 32 + 28); } }); R.mesh = [buf(new Uint8Array(ab)), cells]; }
    for (const [k, m, n] of [['spr', spr, 16], ['crowd', crowd, 8], ['disc', disc, 8]]) { const [f, c] = pack(m, n); R[k] = [buf(f), c]; }
    const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const x = c.getContext('2d'); x.textAlign = 'center'; x.textBaseline = 'middle'; for (const t of B.texts) { if (t.fl) { x.save(); x.beginPath(); x.rect(t.x, t.y, t.w, t.h); x.clip(); x.translate(t.x, t.y); (E.drawFlag || (() => {}))(x, t.fl, t.w, t.h); x.restore(); continue; } x.fillStyle = t.bg; x.fillRect(t.x, t.y, t.w, t.h); let fs = t.h * 0.86; x.font = '900 ' + fs + 'px "Formula1 Display", sans-serif'; const mw = x.measureText(t.s).width; if (mw > t.w - 4) fs *= (t.w - 4) / mw; x.font = '900 ' + fs + 'px "Formula1 Display", sans-serif'; x.fillStyle = t.fg; x.fillText(t.s, t.x + t.w / 2, t.y + t.h / 2 + 0.5); }
    R.txt = tex(0, 0, gl.NEAREST, c); R.txtCv = c; return R;
  };
  return B;
}
E.A = () => A;
E.has = id => !!E.scenes[id];
E.active = () => E.ready && !E.fail && cur && cur.on;
E.load = o => {                                                        // chiamata da game.js a ogni pista caricata
  const d = E.scenes[o.TR.id]; if (cur) { cur.on = false; if (cv) cv.style.display = 'none'; } if (!d || E.off) return (E.loading = Promise.resolve());
  return (E.loading = E.boot().then(() => {
    if (E.fail || o.TR.id !== o.id) return; if (cur) { [cur.mesh, cur.spr, cur.crowd, cur.disc].forEach(q => gl.deleteBuffer(q[0])); gl.deleteBuffer(cur.road); gl.deleteTexture(cur.mask); gl.deleteTexture(cur.txt); }
    setPal(d.pal); const B = Builder(), s = d.build(B, o), R = B.finish(); E._mask = s.mask; cur = Object.assign(R, s, { o, on: true, id: o.id, geo: d.geo }); E.cur = cur; setHours(d.geo); E.sun = Object.assign({}, E.PRESETS[d.preset || 'golden']); try { const q = JSON.parse(store('sun' + (o.id === 15 ? '' : o.id))); if (q && isFinite(q.hour)) Object.assign(E.sun, q); } catch (e) { /* prima volta */ }
    // nastro della pista: per ogni campione due file (sinistra, centro, destra); la profondità è |distanza dalla mezzeria|, così nelle curve strette vince sempre la parte giusta
    const { C, N, ANG, ds } = o.TR, f = new Float32Array(N * 12 * 16), ZR = s.roadZ; let q = 0; const LT = [-o.D_BAR - 6, 0, o.D_BAR + 6], pt = (i, k) => { const j = (i + N) % N, l = LT[k], x = C[j].x - Math.sin(ANG[j]) * l, y = C[j].y + Math.cos(ANG[j]) * l; f.set([x, y, l, i * ds, o.TR.wallD[j], o.TR.KAP[j], s.gravel[0][j], s.gravel[1][j], s.painted[0][j], s.painted[1][j], s.rub[j], o.TR.hw[j], ZR ? ZR[j] : 0, 0, 0, 0], q); q += 16; };
    for (let i = 0; i < N; i++) for (const k of [0, 1]) { pt(i, k); pt(i, k + 1); pt(i + 1, k); pt(i + 1, k); pt(i, k + 1); pt(i + 1, k + 1); }
    cur.road = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, cur.road); gl.bufferData(gl.ARRAY_BUFFER, f, gl.STATIC_DRAW); cur.nRoad = N * 12; cur.maskB = s.mask.b; cur.mask = tex(s.mask.w, s.mask.h, gl.LINEAR, s.mask.d); if (E.onload) E.onload(cur);
  }));
};

/* ------------------------------ fotogramma ------------------------------ */
E.begin = v => {                                                       // v: { cam, z, rot, sx, sy, W, H, dpr, t } → contesti 2D di terreno (G) e corpi (B), già in coordinate di mondo
  // la grandezza dei livelli non segue lo zoom (cambia a ogni fotogramma con la velocità: rifarli ogni volta costava gran parte degli fps): si riservano una volta per lo zoom più largo (zMin)
  // e si disegna solo il rettangolo che si vede (vw × vh)
  RS = S * (v.res || 1) * (Q < 0 ? 0.8 : 1);
  const half = z => (v.rot ? [Math.hypot(v.W, v.H) / 2 / z, Math.hypot(v.W, v.H) / 2 / z] : [v.W / 2 / z, v.H / 2 / z]), px = q => Math.min(4096, Math.ceil(q * RS) * 2 + 16), a16 = q => Math.ceil(q / 16) * 16, [hw, hh] = half(v.z), w = px(hw), h = px(hh), big = half(Math.min(v.z, v.zMin || v.z));
  // misura fissa per lo zoom più largo; se una scena ne chiede di più cresce solo finché serve, poi torna alla sua misura
  const key = v.W + 'x' + v.H + 'x' + (v.zMin || 0).toFixed(3) + 'x' + RS, nw = a16(px(big[0])), nh = a16(px(big[1])), fits = w <= nw && h <= nh, tw = fits ? nw : Math.max(nw, a16(w)), th = fits ? nh : Math.max(nh, a16(h));
  if (key !== vKey || w > lw || h > lh || (fits && (lw > nw || lh > nh))) { vKey = key; lw = tw; lh = th; gC.width = bC.width = lw; gC.height = bC.height = lh; }
  const cx = Math.round(v.cam.x * RS) / RS, cy = Math.round(v.cam.y * RS) / RS; V = Object.assign({}, v, { dpr: Math.min(v.dpr, Q > 1 ? 3 : Q > 0 ? 2 : 1.5), cx, cy, hw: Math.min(w, lw) / 2 / RS, hh: Math.min(h, lh) / 2 / RS, L: lightNow() }); men.length = 0;
  for (const c of [gX, bX]) { c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; c.clearRect(0, 0, lw, lh); c.setTransform(RS, 0, 0, RS, lw / 2 - cx * RS, lh / 2 - cy * RS); c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high'; }
  return { G: gX, B: bX, V };
};
// persone in piedi (meccanici, commissari): si raccolgono e si disegnano alla fine, ordinate per profondità
E.man = (c, x, y, face, col, pose) => { const m = c.getTransform(), X = m.a * x + m.c * y + m.e, Y = m.b * x + m.d * y + m.f, a = Math.atan2(m.b, m.a) + (face || 0); men.push([X, Y, a, col, pose || 0, c.globalAlpha]); };
let sheet = null; const tinted = new Map();
function manImg(col) { let c = tinted.get(col); if (c) return c; if (!sheet) { sheet = []; const F0 = ['S', 'N', 'E']; let x = 0; for (const f of F0) for (const q of A.man[f]) { sheet.push([q, x]); x += q[2] + 1; } sheet.w = x; }
  c = document.createElement('canvas'); c.width = sheet.w; c.height = 20; const g = c.getContext('2d', { willReadFrequently: true }); if (!E.atlasImg) return null; for (const [q, x] of sheet) g.drawImage(E.atlasImg, q[0], q[1], q[2], q[3], x, 0, q[2], q[3]);
  const d = g.getImageData(0, 0, c.width, 20), p = d.data, n = parseInt((/^#[0-9a-f]{6}$/i.test(col) ? col : '#ff7a1a').slice(1), 16); for (let i = 0; i < p.length; i += 4) { if (p[i + 3] > 234 && p[i + 3] < 246) { p[i] = p[i] * (n >> 16) / 255; p[i + 1] = p[i + 1] * (n >> 8 & 255) / 255; p[i + 2] = p[i + 2] * (n & 255) / 255; } if (p[i + 3]) p[i + 3] = 255; } g.putImageData(d, 0, 0); tinted.set(col, c); return c; }
// chi sta davanti all'auto (più in basso sullo schermo) la copre: si segna con un'alfa particolare che il livello auto riconosce
const front = (X, Y) => { const wx = (X - lw / 2) / RS + V.cx, wy = (Y - lh / 2) / RS + V.cy; for (const o of (E.carList ? E.carList() : [])) { const dx = wx - o.x, dy = wy - o.y; if (dx * dx + dy * dy < 900 && dy > -Math.abs(Math.sin(o.a)) * 17 * 0 + 1 + (Math.abs(Math.sin(o.a)) > 0.7 ? -30 : 0)) return true; } return false; };
function flushMen() {
  bX.setTransform(1, 0, 0, 1, 0, 0); bX.imageSmoothingEnabled = false; men.sort((a, b) => a[1] - b[1]);
  for (const [X, Y, a, col, pose, al] of men) { const im = manImg(col); if (!im) continue; const cs = Math.cos(a), sn = Math.sin(a), f = Math.abs(cs) > Math.abs(sn) * 0.9 ? 2 : sn > 0 ? 0 : 1, [q, sx] = sheet[f * 3 + pose], mw = Math.round(q[2] * RS / S), mh = Math.round(q[3] * RS / S), x = Math.round(X - mw / 2), y = Math.round(Y - mh + 1); bX.globalAlpha = al > 0.98 && front(X, Y) ? 0.965 : al; if (f === 2 && cs < 0) { bX.save(); bX.translate(x + mw, y); bX.scale(-1, 1); bX.drawImage(im, sx, 0, q[2], q[3], 0, 0, mw, mh); bX.restore(); } else bX.drawImage(im, sx, 0, q[2], q[3], x, y, mw, mh); }
  bX.globalAlpha = 1;
  // uccelli lenti sopra la pista e foglie nel vento
  const L = V.L; if (E.layers.air) { const t = V.t; for (let k = 0; k < 5; k++) { const per = 900 + k * 130, bx = ((t * (22 + k * 3) + k * 311) % per) - 80, by = ((k * 173 + Math.floor(t * 22 / per) * 91) % lh), wy = by + Math.sin(t * 0.7 + k) * 10 - bx * 0.12, up = Math.floor(t * 5 + k * 0.7) % 2; if (L.night > 0.6) break; bX.fillStyle = '#3a3048'; const x = Math.round(bx * lw / 420), y = Math.round(wy); bX.fillRect(x, y, 2, 1); bX.fillRect(x - 2, y - up, 2, 1); bX.fillRect(x + 2, y - up, 2, 1); }
    for (let k = 0; k < 10; k++) { const x = Math.round(((t * 14 + k * 97 - V.cx * RS) % lw + lw) % lw), y = Math.round((((t * 9 + k * 151 + Math.sin(t * 1.4 + k) * 8) - V.cy * RS) % lh + lh) % lh); bX.fillStyle = k % 3 ? '#c99a45' : '#8f9f4c'; bX.fillRect(x, y, Math.sin(t * 3 + k) > 0 ? 2 : 1, 1); } }
}
const use = k => { gl.useProgram(P[k].p); return P[k].u; }, bindT = (u, i, t) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(u, i); };
function attr(n, spec, stride, off, div) { for (let i = 0; i < 4; i++) { if (i < spec.length) { const [c, t, norm, o] = spec[i]; gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, c, t, norm, stride, off + o); gl.vertexAttribDivisor(i, div); } else { gl.disableVertexAttribArray(i); } } }
function cells(m, x0, y0, x1, y1, fn) { for (let i = Math.floor(x0 / CELL); i <= Math.floor(x1 / CELL); i++) for (let j = Math.floor(y0 / CELL); j <= Math.floor(y1 / CELL); j++) { const r = m.get(i * 4096 + j); if (r) fn(r); } }
E.render = dyn => {                                                     // dyn: corpi che fanno ombra [x, y, mezza lunghezza, altezza, mezza larghezza, angolo]
  flushMen(); const s = cur, L = V.L, { cx, cy, hw, hh } = V, t = V.t % 3600, FL = gl.FLOAT; cv.style.display = 'block';
  const dw = Math.round(V.W * V.dpr), dh = Math.round(V.H * V.dpr); if (cv.width !== dw || cv.height !== dh) { cv.width = dw; cv.height = dh; }
  gl.bindVertexArray(T.vao); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE);
  const PM = 2 * S / RS;
  // mappa delle altezze: copre lo schermo più un margine dalla parte del sole
  const mar = Math.min(420, 150 / L.tan), px = cx + L.dir[0] * mar / 2, py = cy + L.dir[1] * mar / 2 + 40, pw = lw / RS + Math.abs(L.dir[0]) * mar + 60, ph = lh / RS + Math.abs(L.dir[1]) * mar + 200, qw = 2 * hw + Math.abs(L.dir[0]) * mar + 60, qh = 2 * hh + Math.abs(L.dir[1]) * mar + 200, H = fbo('h', Math.ceil(pw / PM / 32) * 32, Math.ceil(ph / PM / 32) * 32, gl.NEAREST), PW = H.w * PM, PH = H.h * PM, b0 = [px - qw / 2 - 90, py - qh / 2 - 90, px + qw / 2 + 90, py + qh / 2 + 90];
  const snapx = Math.round(px / PM) * PM, snapy = Math.round(py / PM) * PM, LAY = E.layers;
  gl.bindFramebuffer(gl.FRAMEBUFFER, H.f); gl.viewport(0, 0, H.w, H.h); gl.disable(gl.DEPTH_TEST); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendEquation(gl.MAX); gl.blendFunc(gl.ONE, gl.ONE);
  const planU = u => { gl.uniform4f(u.uCam, snapx, snapy, 0, 0); gl.uniform2f(u.uRes, PW, PH); if (u.uS) gl.uniform1f(u.uS, RS); if (u.uTime) gl.uniform1f(u.uTime, t); };
  const MESH = [[3, FL, false, 0], [3, FL, false, 12], [4, gl.UNSIGNED_BYTE, true, 24], [4, gl.BYTE, true, 28]], I4 = n => Array.from({ length: n }, (_, i) => [4, FL, false, i * 16]);
  if (LAY.shadows && L.night < 0.98) {
    if (LAY.objects) { const u = use('mesh'); planU(u); gl.uniform1i(u.uPlan, 1); gl.bindBuffer(gl.ARRAY_BUFFER, s.mesh[0]); attr(4, MESH, 32, 0, 0); cells(s.mesh[1], ...b0, r => gl.drawArrays(gl.TRIANGLES, r[0], r[1])); }
    { const u = use('disc'); planU(u); if (LAY.canopy) { gl.bindBuffer(gl.ARRAY_BUFFER, s.disc[0]); cells(s.disc[1], ...b0, r => { attr(2, I4(2), 32, r[0] * 4, 1); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, r[1]); }); }
      const d = new Float32Array(dyn.length * 8); dyn.forEach((q, i) => d.set([q[0], q[1], q[2], q[3], q[4], q[5], 0, 0], i * 8)); gl.bindBuffer(gl.ARRAY_BUFFER, T.dyn); gl.bufferData(gl.ARRAY_BUFFER, d, gl.DYNAMIC_DRAW); attr(2, I4(2), 32, 0, 1); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, dyn.length); }
  }
  const M = fbo('lm', 128, Math.max(64, Math.round(128 * PH / PW)), gl.LINEAR); gl.bindFramebuffer(gl.FRAMEBUFFER, M.f); gl.viewport(0, 0, M.w, M.h); gl.clear(gl.COLOR_BUFFER_BIT);
  if (L.night > 0.02) { gl.blendEquation(gl.FUNC_ADD); const u = use('lamp'); planU(u); const l = s.lamps.filter(q => q[0] + q[2] > b0[0] && q[0] - q[2] < b0[2] && q[1] + q[2] > b0[1] && q[1] - q[2] < b0[3]), d = new Float32Array(l.length * 8); l.forEach((q, i) => d.set([q[0], q[1], q[2], 0, q[3], q[4], q[5], 0], i * 8)); gl.bindBuffer(gl.ARRAY_BUFFER, T.dyn); gl.bufferData(gl.ARRAY_BUFFER, d, gl.DYNAMIC_DRAW); attr(2, I4(2), 32, 0, 1); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, l.length); }
  gl.blendEquation(gl.FUNC_ADD); gl.disable(gl.BLEND);
  // colore + normale + altezza
  const cw = Math.min(lw, Math.ceil(hw * RS) * 2 + 16), ch = Math.min(lh, Math.ceil(hh * RS) * 2 + 16), box = k => gl.scissor(((lw - cw) >> 1) >> k, ((lh - ch) >> 1) >> k, (cw >> k) + 1, (ch >> k) + 1); gl.enable(gl.SCISSOR_TEST); box(0);
  const G = fbo('g', lw, lh, gl.NEAREST, true); gl.bindFramebuffer(gl.FRAMEBUFFER, G.f); gl.viewport(0, 0, lw, lh); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(true); gl.clearDepth(1); gl.clear(gl.DEPTH_BUFFER_BIT);
  const camU = u => { gl.uniform4f(u.uCam, cx, cy, E.LEAN, K); gl.uniform2f(u.uRes, lw, lh); if (u.uS) gl.uniform1f(u.uS, RS); if (u.uTime) gl.uniform1f(u.uTime, t); }, v0 = [cx - hw - 70, cy - hh - 70, cx + hw + 70, cy + hh + 230];
  attr(0, [], 0, 0, 0);
  { const u = use('ground'); camU(u); bindT(u.uG, 0, T.g); bindT(u.uMask, 1, s.mask); gl.uniform4fv(u.uB, s.maskB); if (u.uTime) gl.uniform1f(u.uTime, t); gl.drawArrays(gl.TRIANGLES, 0, 3); }
  if (LAY.track) { const u = use('road'); camU(u); bindT(u.uG, 0, T.g); gl.uniform4f(u.uDim, s.o.HALF, s.o.KERB, s.o.RUNOFF, 0); gl.bindBuffer(gl.ARRAY_BUFFER, s.road); attr(4, I4(4), 64, 0, 0); gl.drawArrays(gl.TRIANGLES, 0, s.nRoad); }
  if (LAY.objects) { const u = use('mesh'); camU(u); gl.uniform1i(u.uPlan, 0); bindT(u.uTxt, 0, s.txt); gl.uniform1f(u.uNight, L.night); gl.bindBuffer(gl.ARRAY_BUFFER, s.mesh[0]); attr(4, MESH, 32, 0, 0); cells(s.mesh[1], ...v0, r => gl.drawArrays(gl.TRIANGLES, r[0], r[1]));
    const c = use('crowd'); camU(c); bindT(c.uA, 0, T.a); bindT(c.uN, 1, T.n); gl.uniform4fv(c.uR, s.rects || (s.rects = new Float32Array(A.crowd.flat().map(q => q.slice(0, 4)).flat()))); gl.uniform3f(c.uHot, V.hot ? V.hot.x : -1e6, V.hot ? V.hot.y : 0, 240); gl.bindBuffer(gl.ARRAY_BUFFER, s.crowd[0]); cells(s.crowd[1], ...v0, r => { attr(2, I4(2), 32, r[0] * 4, 1); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, r[1]); }); }
  if (LAY.canopy) { const u = use('spr'); camU(u); bindT(u.uA, 0, T.a); bindT(u.uN, 1, T.n); gl.bindBuffer(gl.ARRAY_BUFFER, s.spr[0]); cells(s.spr[1], ...v0, r => { attr(4, I4(4), 64, r[0] * 4, 1); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, r[1]); }); }
  // luce
  gl.disable(gl.DEPTH_TEST); attr(0, [], 0, 0, 0); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  for (const [k, c] of [['l1', gC], ['l2', bC]]) { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, T[k]); if (T[k + 's'] === lw + 'x' + lh) gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, c); else { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); T[k + 's'] = lw + 'x' + lh; } } gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  const C = fbo('c', lw, lh, gl.LINEAR); gl.bindFramebuffer(gl.FRAMEBUFFER, C.f); gl.viewport(0, 0, lw, lh);
  { const u = use('light'); camU(u); bindT(u.uC, 0, G.t[0]); bindT(u.uN, 1, G.t[1]); bindT(u.uL1, 2, T.l1); bindT(u.uL2, 3, T.l2); bindT(u.uH, 4, H.t[0]); bindT(u.uLm, 5, M.t[0]); gl.uniform4f(u.uPl, snapx, snapy, PW, PH); gl.uniform2fv(u.uDir, L.dir); gl.uniform3fv(u.uSun, L.sun); gl.uniform3fv(u.uAmb, L.amb); gl.uniform1f(u.uTan, L.tan); gl.uniform1f(u.uNight, L.night); gl.uniform1f(u.uLow, L.low); gl.uniform1f(u.uSoft, 0.05); gl.uniform4f(u.uOn, LAY.shadows, LAY.sun, LAY.air, 0); gl.uniform1i(u.uRays, Q > 1 ? 3 : Q > 0 ? 2 : 1); gl.drawArrays(gl.TRIANGLES, 0, 3); }
  // bagliore: un quarto della risoluzione, due passaggi
  const b1 = fbo('b1', lw >> 2, lh >> 2, gl.LINEAR), b2 = fbo('b2', lw >> 2, lh >> 2, gl.LINEAR); if (LAY.air) { const u = use('half'); for (const [d, src, x, y, th] of [[b1, C.t[0], 3 / lw, 0, 0.90], [b2, b1.t[0], 0, 5 / lh, 0]]) { gl.bindFramebuffer(gl.FRAMEBUFFER, d.f); gl.viewport(0, 0, d.w, d.h); box(2); bindT(u.uC, 0, src); gl.uniform2f(u.uD, x, y); gl.uniform1f(u.uTh, th); gl.drawArrays(gl.TRIANGLES, 0, 3); } }
  gl.disable(gl.SCISSOR_TEST);
  const CR = E.carPass ? E.carPass(V, L, H, M, G, { l2: T.l2, pl: [snapx, snapy, PW, PH], s: RS, dyn: T.dyn }) : null; attr(0, [], 0, 0, 0);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, dw, dh);
  { const u = use('final'); camU(u); bindT(u.uC, 0, C.t[0]); bindT(u.uBl, 1, b2.t[0]); bindT(u.uCr, 2, CR ? CR.t[0] : T.no); gl.uniform1f(u.uHas, CR ? 1 : 0); gl.uniform2f(u.uScr, V.W, V.H); gl.uniform2f(u.uOff, (V.cam.x - cx) * RS, (V.cam.y - cy) * RS); gl.uniform2f(u.uShk, V.sx, V.sy); gl.uniform3f(u.uView, V.z, V.rot || 0, V.dpr); gl.uniform2fv(u.uDir, L.dir); gl.uniform3fv(u.uSun, L.sun); gl.uniform1f(u.uLow, L.low); gl.uniform1f(u.uAir, LAY.air); gl.uniform1f(u.uNight, L.night); gl.drawArrays(gl.TRIANGLES, 0, 3); }
  // se il dispositivo fatica si alleggerisce da sola, un gradino ogni secondo e mezzo: ombre meno morbide, meno pixel dello schermo da riempire (3× → 2× → 1,5×), infine scena un po' più grossa.
  // conta la durata media dei fotogrammi (sotto i 55 al secondo). Se arrivati in fondo non è servito a nulla (schermo bloccato a 30, risparmio energetico) si torna alla qualità piena
  const now = performance.now(), dt = now - lastT; lastT = now;
  if (!E.warming && dt > 4 && dt < 200 && was >= 0) {
    avg += (dt - avg) * 0.03; since++;
    if (since > 90 && Q > -1 && avg > 18.2) { if (Q === 2) was = avg; Q--; since = 0; }
    else if (since > 150 && Q === -1) { if (was && avg > was * 0.92) Q = 2; was = -1; }
  }
};
E.deckZ = c => (cur && cur.roadZ && cur.o.TR.br[c.idx] !== 1 ? cur.roadZ[c.idx] || 0 : 0);
// prima del via: giro completo della pista dietro alla schermata di caricamento, così mappa, livelli e programmi sono già tutti nella memoria della scheda grafica
// pts: punti da visitare · v: come per E.begin · step(0..1) → promessa
E.warm = async (pts, v, cols, step) => {
  if (!E.active()) return; for (const c of cols) manImg(c); const me = cur, one = new Uint8Array(4); E.warming = true;
  const T0 = performance.now();
  try { for (let i = 0; i < pts.length && cur === me && E.active() && performance.now() - T0 < 10000; i++) { E.begin(Object.assign({}, v, { cam: pts[i], z: i % 2 ? v.zMin : v.z })); E.render([]); if (i % 3 === 2 || i === pts.length - 1) { gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, one); await step((i + 1) / pts.length); } } } finally { E.warming = false; slow = 0; lastT = performance.now(); }
};
E.hide = () => { if (cv) cv.style.display = 'none'; };
Object.defineProperty(E, 'quality', { get: () => Q, set: v => { Q = v; } });

/* ------------------------------ pannello SUNLIGHT ------------------------------ */
E.panel = () => {
  let p = document.getElementById('envPanel'); if (p) { p.remove(); return; } p = document.createElement('div'); p.id = 'envPanel';
  const sl = (k, n, a, b, st) => '<label><span>' + n + '</span><input type="range" min="' + a + '" max="' + b + '" step="' + st + '" data-k="' + k + '"><output></output></label>', LN = { track: 'Track', shadows: 'Shadows', objects: 'Stands', canopy: 'Trees', sun: 'Sun', air: 'Air' };
  p.innerHTML = '<div class="env-h"><b>SUNLIGHT</b><button data-x aria-label="Close">✕</button></div><div class="env-r">' + [['golden', 'Golden hour'], ['morning', 'Morning'], ['noon', 'Noon'], ['night', 'Night']].map(q => '<button data-p="' + q[0] + '">' + q[1] + '</button>').join('') + '</div>' + sl('hour', 'Time', 5.5, 23, 0.25) + sl('power', 'Strength', 0, 140, 5) + sl('warm', 'Colour', 0, 100, 5) + sl('angle', 'Angle', -180, 180, 5) + '<div class="env-r env-l">' + Object.keys(LN).map(k => '<button data-l="' + k + '">' + LN[k] + '</button>').join('') + '</div>';
  const f = { hour: v => Math.floor(v) + ':' + String(Math.round(v % 1 * 60)).padStart(2, '0'), power: v => v + '%', warm: v => v < 25 ? 'cool' : v < 60 ? 'warm' : 'gold', angle: v => (v > 0 ? '+' : '') + v + '°' };
  const sync = () => { p.querySelectorAll('input').forEach(i => { i.value = E.sun[i.dataset.k]; i.nextElementSibling.textContent = f[i.dataset.k](+E.sun[i.dataset.k]); }); p.querySelectorAll('[data-p]').forEach(b => b.classList.toggle('on', Object.keys(E.sun).every(k => E.sun[k] === E.PRESETS[b.dataset.p][k]))); p.querySelectorAll('[data-l]').forEach(b => b.classList.toggle('on', !!E.layers[b.dataset.l])); store('sun' + (cur && cur.id !== 15 ? cur.id : ''), JSON.stringify(E.sun)); };
  p.addEventListener('input', e => { const k = e.target.dataset.k; if (k) { E.sun[k] = +e.target.value; sync(); } }); p.addEventListener('click', e => { const d = e.target.dataset; if (d.x !== undefined) p.remove(); else if (d.p) { E.sun = Object.assign({}, E.PRESETS[d.p]); sync(); } else if (d.l) { E.layers[d.l] = E.layers[d.l] ? 0 : 1; sync(); } });
  for (const t of ['pointerdown', 'touchstart', 'keydown']) p.addEventListener(t, e => e.stopPropagation()); document.body.appendChild(p); sync();
};
})();
