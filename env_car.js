/* =====================================================================
   env_car.js — le auto in gara: disegni 2D visti dall'alto (assets/cars/*.png), in pixel grandi quanto quelli della scena (1,5 per unità).
   1) game.js ridisegna ogni auto visibile, dritta, in una casella di un canvas (drawCar: ruote che sterzano, mescola, danni, numero)
   2) qui la casella viene ruotata (a passi di 2,5°) e ridotta: ogni pixel prende un colore vero del disegno, bordi netti, contorno scuro di 1 pixel
   3) la luce della scena la schiarisce o la mette in ombra senza cambiare la prospettiva: resta sempre piatta, dall'alto
   ===================================================================== */
(function () {
'use strict';
const E = window.Env; if (!E) return;
const TX = 221 / 34.14, TY = 83 / 11.79, GAP = 2, CW = 2048, STEP = Math.PI / 72;                  // px della casella per unità: 1 px del disegno = 1 px della casella
const SIZE = { car: [46, 21], pit: [84, 60], sc: [44, 20] };                  // misure delle caselle in unità di mondo
let api = null, gl = null, P = null, tx = null, cv = null, cx2 = null, list = [], pen = null, need = 0, txH = 0;

const VS = `layout(location=0) in vec4 a;layout(location=1) in vec4 b;layout(location=2) in vec4 c;out vec2 vT;out vec2 vW;out vec2 vS;flat out vec4 vR;flat out vec3 vA;out vec2 vP;flat out vec4 vC;uniform vec4 uCam,uV;uniform vec4 uP; // a: x,y,z,angolo · b: casella · c: mezze misure
void main(){vec2 q=vec2(gl_VertexID&1,(gl_VertexID>>1)&1)*2.-1.,l=q*c.xy;float s=sin(a.w),k=cos(a.w);vec2 w=a.xy+vec2(l.x*k-l.y*s,l.x*s+l.y*k),d=w-vec2(0.,uCam.w*a.z);vW=w;vP=w-a.xy;vC=vec4((b.xy+b.zw)*.5,a.xy);vS=(d-uCam.xy);vT=mix(b.xy,b.zw,q*.5+.5);vR=vec4(b.xy+1.,b.zw-1.);vA=vec3(a.z,k,s);
vec2 e=d-uP.xy;float r=uV.w,cr=cos(r),sr=sin(r);e=vec2(e.x*cr-e.y*sr,e.x*sr+e.y*cr)*uV.z+uP.zw;gl_Position=vec4(e/uV.xy*vec2(2.,-2.),0.,1.);}`;
const FS = `#define TILE ${TX.toFixed(4)},${TY.toFixed(4)}
in vec2 vT;in vec2 vW;in vec2 vS;flat in vec4 vR;flat in vec3 vA;in vec2 vP;flat in vec4 vC;uniform sampler2D uA,uH,uLm,uGn,uL2;uniform vec4 uPl;uniform vec2 uDir;uniform vec3 uSun,uAmb;uniform float uTan,uNight,uOnS;layout(location=0) out vec4 o;
vec4 S(vec2 p){if(p.x<vR.x||p.y<vR.y||p.x>=vR.z||p.y>=vR.w)return vec4(0.);return texelFetch(uA,ivec2(p),0);}
float Ht(vec2 w){vec2 t=(w-uPl.xy)/uPl.zw+.5;return texture(uH,vec2(t.x,1.-t.y)).r*255.;}
vec2 J(vec2 d){return vec2(d.x*vA.y+d.y*vA.z,-d.x*vA.z+d.y*vA.y)*vec2(TILE);}
vec4 A(vec2 p,vec2 X,vec2 Y){return (S(p-X*.25-Y*.25)+S(p+X*.25-Y*.25)+S(p-X*.25+Y*.25)+S(p+X*.25+Y*.25))*.25;}
void main(){const float G=1.5;vec2 cp=(floor(vP*G)+.5)/G,T=vC.xy+J(cp),X=J(vec2(1./G,0.)),Y=J(vec2(0.,1./G)); // griglia dei pixel: grande come quella della scena, ancorata all'auto (cosi' non sfarfalla quando si muove)
ivec2 gs=textureSize(uGn,0);vec2 lp=vS*uS+vec2(gs)*.5;ivec2 li=ivec2(floor(lp));
#define GH(d) (texelFetch(uGn,clamp(ivec2(li.x,gs.y-1-li.y)+ivec2(0,d),ivec2(0),gs-1),0).b*255.-vA.x)
if(GH(0)>7.5||(GH(3)>14.&&GH(-3)>14.))discard;float la=texture(uL2,lp/vec2(gs)).a;if(la>.945&&la<.985)discard;
vec4 q[16];vec4 a=vec4(0.);for(int i=0;i<4;i++)for(int j=0;j<4;j++){vec4 v=S(T+X*(float(i)-1.5)*.25+Y*(float(j)-1.5)*.25);q[i*4+j]=v;a+=v;}a/=16.;bool body=a.a>.5;
if(!body){float m=max(max(A(T+X,X,Y).a,A(T-X,X,Y).a),max(A(T+Y,X,Y).a,A(T-Y,X,Y).a));if(m<=.5)discard;o=vec4(.05,.04,.08,.8);return;} // contorno scuro di 1 pixel
vec3 mc=a.rgb/a.a,c=mc;float bd=9.;for(int i=0;i<16;i++){if(q[i].a<.6)continue;vec3 v=q[i].rgb/q[i].a,e=v-mc;float d=dot(e,e);if(d<bd){bd=d;c=v;}} // un colore vero del disegno, non una media: niente sfocatura
c=mix(mc,c,.75);vec2 sd=J(uDir/G);float ed=S(T+sd*1.6).a-S(T-sd*1.6).a;
float sh=0.;if(uOnS>.5){float t=16.;for(int i=0;i<16;i++){float h=vA.x+4.+t*uTan;if(h>190.)break;if(Ht(vC.zw+cp+uDir*t)>h+1.5){sh=1.;break;}t*=1.26;}}
vec2 pt=(vW-uPl.xy)/uPl.zw+.5;vec3 lm=min(texture(uLm,vec2(pt.x,1.-pt.y)).rgb,vec3(1.05,1.,.92))*uNight;const vec3 Y3=vec3(.3,.59,.11);
vec3 L=uAmb*1.1+uSun*(1.-sh)*.95+lm;float l=max(.05,dot(L,Y3)),k=clamp(l,.74,1.08);vec3 r=c*mix(vec3(1.),L/l,.30)*k*1.08;r*=1.-clamp(ed,-.2,1.)*.16*(1.-sh);r=mix(vec3(dot(r,Y3)),r,1.16);
o=vec4(r,1.);}`;

E.carInit = a => {
  api = a; gl = a.gl; const p = gl.createProgram();
  for (const [t, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) { const o = gl.createShader(t); gl.shaderSource(o, a.HEAD + s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error('env auto: ' + gl.getShaderInfoLog(o)); gl.attachShader(p, o); }
  gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('env auto: ' + gl.getProgramInfoLog(p));
  const u = {}; for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) { const k = gl.getActiveUniform(p, i).name; u[k] = gl.getUniformLocation(p, k); }
  P = { p, u }; tx = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tx); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
};
E.carsOn = () => !!P && E.active();
E.carClear = () => {
  if (!cv) { cv = document.createElement('canvas'); cv.width = CW; cv.height = 608; cx2 = cv.getContext('2d'); }
  if (need > cv.height) cv.height = Math.min(4096, Math.ceil(need / 304) * 304); need = 0; list.length = 0; pen = [0, 0, 0]; cx2.setTransform(1, 0, 0, 1, 0, 0); cx2.clearRect(0, 0, cv.width, cv.height);
};
// prenota una casella e restituisce il canvas già orientato: chi disegna usa le coordinate del mondo, l'auto esce dritta. null = non c'è più posto
E.carAdd = o => {                                                         // o: { x, y, a, z, kind: 'car' | 'pit' | 'sc' }
  const [w, h] = SIZE[o.kind || 'car'], pw = Math.ceil(w * TX) | 1, ph = Math.ceil(h * TY) | 1; if (pen[0] + pw > CW) { pen[1] += pen[2] + GAP; pen[0] = pen[2] = 0; } need = Math.max(need, pen[1] + ph); if (pen[1] + ph > cv.height) return null;
  const x = pen[0], y = pen[1]; pen[0] += pw + GAP; pen[2] = Math.max(pen[2], ph); list.push(Object.assign(o, { r: [x, y, x + pw, y + ph], hw: pw / 2 / TX, hh: ph / 2 / TY }));
  cx2.setTransform(TX, 0, 0, TY, x + pw / 2, y + ph / 2); cx2.rotate(-o.a); cx2.translate(-o.x, -o.y); cx2.globalAlpha = 1; cx2.imageSmoothingEnabled = true; cx2.imageSmoothingQuality = 'high'; return cx2;
};
E.carList = () => list;
E.carPass = (V, L, H, M, G, view) => {                                   // → { t } livello auto grande come lo schermo, o null
  if (!P || !list.length) return null; const dw = Math.round(V.W * V.dpr), dh = Math.round(V.H * V.dpr), F = gl.FLOAT, u = P.u, bt = api.bindT, q = list.slice().sort((a, b) => a.z - b.z || a.y - b.y), d = new Float32Array(q.length * 12);
  q.forEach((o, i) => d.set([o.x, o.y, o.z, Math.round(o.a / STEP) * STEP, ...o.r, o.hw, o.hh, 0, 0], i * 12));
  const R = api.fbo('cl', dw, dh, gl.NEAREST); gl.bindFramebuffer(gl.FRAMEBUFFER, R.f); gl.viewport(0, 0, dw, dh); gl.disable(gl.DEPTH_TEST); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.useProgram(P.p);
  gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tx); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); if (txH === cv.height) gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, cv); else { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, cv); txH = cv.height; } gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  bt(u.uA, 0, tx); bt(u.uH, 1, H.t[0]); bt(u.uLm, 2, M.t[0]); bt(u.uGn, 3, G.t[1]); bt(u.uL2, 4, view.l2); gl.uniform4f(u.uCam, V.cx, V.cy, E.LEAN, E.K); gl.uniform4f(u.uV, V.W, V.H, V.z, V.rot || 0); gl.uniform4f(u.uP, V.cam.x, V.cam.y, V.sx, V.sy);
  gl.uniform1f(u.uS, view.s); gl.uniform4f(u.uPl, ...view.pl); gl.uniform2fv(u.uDir, L.dir); gl.uniform3fv(u.uSun, L.sun); gl.uniform3fv(u.uAmb, L.amb); gl.uniform1f(u.uTan, L.tan); gl.uniform1f(u.uNight, L.night); gl.uniform1f(u.uOnS, E.layers.shadows && L.night < 0.98 ? 1 : 0);
  gl.bindBuffer(gl.ARRAY_BUFFER, view.dyn); gl.bufferData(gl.ARRAY_BUFFER, d, gl.DYNAMIC_DRAW); for (let k = 0; k < 3; k++) { gl.enableVertexAttribArray(k); gl.vertexAttribPointer(k, 4, F, false, 48, k * 16); gl.vertexAttribDivisor(k, 1); } gl.disableVertexAttribArray(3);
  gl.enable(gl.BLEND); gl.blendEquation(gl.FUNC_ADD); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, q.length); gl.disable(gl.BLEND); gl.clearColor(0, 0, 0, 1); return R;
};
})();
