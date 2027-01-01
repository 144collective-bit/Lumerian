import * as T from './three.module.min.js';
const $=s=>document.querySelector(s), calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
// a richer film look: deeper shadows, fuller colour
T.ShaderChunk.tonemapping_pars_fragment=T.ShaderChunk.tonemapping_pars_fragment.replace('color = agxDefaultContrastApprox( color );','color = agxDefaultContrastApprox( color ); { color=pow(max(color,vec3(0.)),vec3(1.38)); float lu=dot(color,vec3(.2126,.7152,.0722)); color=max(vec3(0.),lu+1.24*(color-lu)); }');
const V=(x,y,z)=>new T.Vector3(x,z,-y);            // the temple was modelled with z up
const lerp=(a,b,t)=>a+(b-a)*t, clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)), ease=t=>t*t*(3-2*t);
const canvas=$('#c'), R=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
R.toneMapping=T.AgXToneMapping; R.toneMappingExposure=2.1;
const S=new T.Scene(), cam=new T.PerspectiveCamera(60,1,.05,160); cam.rotation.order='YXZ';
const U={t:{value:0},flick:{value:0},star:{value:0},signs:{value:0},grain:{value:null},sign:{value:null}};
const AGX=`
#include <tonemapping_fragment>
#include <colorspace_fragment>
`;
const COMMON=`
uniform float t,flick; uniform sampler2D grain; varying vec3 wp; varying vec3 wn;
vec3 dec(vec3 c){return c*c*c*3.;}
float hash(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
vec3 live(vec3 c){ float warm=clamp((c.r-c.b)/(c.r+.004),0.,1.); return c*(1.+flick*warm*warm); }   // only firelight flickers
vec3 haze(vec3 c){ float d=distance(cameraPosition,wp); float f=1.-exp(-d*.007); return mix(c,vec3(.115,.066,.034)*(1.+.5*flick),f*.62); }
float rough(vec3 p,vec3 n){ vec3 w=pow(abs(n),vec3(4.)); w/=w.x+w.y+w.z; return texture2D(grain,p.zy*.55).r*w.x+texture2D(grain,p.xz*.55).r*w.y+texture2D(grain,p.xy*.55).r*w.z; }
`;
const VERT=`varying vec2 vu; varying vec3 wp; varying vec3 wn;
void main(){ vu=uv; vec4 w=modelMatrix*vec4(position,1.); wp=w.xyz; wn=normalize(mat3(modelMatrix)*normal); gl_Position=projectionMatrix*viewMatrix*w; }`;
const base=()=>({t:U.t,flick:U.flick,grain:U.grain});
function stone(map,o={}){
  return new T.ShaderMaterial({side:o.side??T.FrontSide,uniforms:{...base(),map:{value:map},rect:{value:new T.Vector4(...(o.rect||[0,0,1,1]))},sign:U.sign,signs:U.signs,which:{value:o.which||0},flip:{value:o.flip||0}},vertexShader:VERT,
  fragmentShader:COMMON+`uniform sampler2D map,sign; uniform vec4 rect; uniform float signs,flip; varying vec2 vu;
  void main(){ vec3 c=live(dec(texture2D(map,rect.xy+vu*rect.zw).rgb)); float d=distance(cameraPosition,wp);
    vec3 n=normalize(cross(dFdx(wp),dFdy(wp))); c*=mix(1.,rough(wp,n)*2.,.75*exp(-d*.07));
    ${o.signs?`
    vec2 g=vec2(0.); float u8=vu.x*8.; vec2 su=vec2(-1.);
    if(u8>1.&&u8<2.) su=vec2((u8-1.)*.5,vu.y); else if(u8>5.&&u8<6.) su=vec2((u8-5.)*.5+.5,vu.y);
    vec2 q=vec2(u8>4.?(u8-5.)*.5+.5:(u8-1.)*.5,vu.y); vec2 gx=dFdx(q),gy=dFdy(q);
    if(su.x>=0.){ vec2 s=textureGrad(sign,su,gx,gy).rg; float w=clamp(fwidth(s.r)*.9,.012,.3);
      float line=smoothstep(.5-w,.5+w,s.r); float y=vu.y*10.5;
      float wave=clamp(signs*1.25-(1.-vu.y)*1.0+.0,0.,1.); float on=smoothstep(0.,.25,wave); float edge=smoothstep(0.,.12,wave)*(1.-smoothstep(.12,.4,wave));
      vec3 em=vec3(.07,1.,.47); c+=em*(line*(.62+1.6*edge)*on)+vec3(.35)*line*on*.35+em*s.g*s.g*.10*on*(1.+edge*2.); }`:''}
    gl_FragColor=vec4(haze(c)+(hash(gl_FragCoord.xy+t)-.5)*.0025,1.); ${AGX} }`});
}
// ---------- loading
let got=0,total=1; const bar=$('#bar');
const files={}; const names=['hall.json','near.bin','far.bin','thoth.bin','moon.bin','env_pend.bin','env_stat.bin'];
const pics=['near','far','floor','cout','signs','grain','granite','moon',...[0,1,2,3,4,5,6,7].map(i=>'c'+i),...[0,1,2,3,4,5,6].map(i=>'w'+i)];
const step=()=>{got++;bar.style.width=100*got/(names.length+pics.length)+'%'};
const tex={};
async function load(){
  const tl=new T.TextureLoader();
  await Promise.all([...names.map(async n=>{const r=await fetch(n);if(!r.ok)throw Error(n);files[n]=n.endsWith('json')?await r.json():await r.arrayBuffer();step()}),
    ...pics.map(async n=>{const x=await tl.loadAsync(n+'.webp');x.colorSpace=n=='granite'?T.SRGBColorSpace:T.NoColorSpace;x.anisotropy=Math.min(8,R.capabilities.getMaxAnisotropy());if(n=='grain'||n=='granite')x.wrapS=x.wrapT=T.RepeatWrapping;tex[n]=x;step()})]);
}
const TA={float32:Float32Array,uint16:Uint16Array,uint8:Uint8Array,int8:Int8Array,uint32:Uint32Array};
function geo(n){ const m=files['hall.json'].bins[n],b=files[n+'.bin'],g=new T.BufferGeometry(),a=k=>new TA[m[k].t](b,m[k].o,m[k].n);
  const p=a('p'); for(let i=0;i<p.length;i+=3){const y=p[i+1];p[i+1]=p[i+2];p[i+2]=-y} g.setAttribute('position',new T.BufferAttribute(p,3));
  if(m.n){const q=a('n');for(let i=0;i<q.length;i+=3){const y=q[i+1];q[i+1]=q[i+2];q[i+2]=-y}g.setAttribute('normal',new T.BufferAttribute(q,3,true))}
  if(m.uv)g.setAttribute('uv',new T.BufferAttribute(a('uv'),2,true)); if(m.l)g.setAttribute('lit',new T.BufferAttribute(a('l'),3,true));
  g.setIndex(new T.BufferAttribute(a('i'),1)); return g }
function env(n){ const d=new Uint16Array(files[`env_${n}.bin`]),x=new T.DataTexture(d,256,128,T.RGBAFormat,T.HalfFloatType); x.mapping=T.EquirectangularReflectionMapping; x.minFilter=x.magFilter=T.LinearFilter; x.needsUpdate=true; const p=new T.PMREMGenerator(R),r=p.fromEquirectangular(x).texture; p.dispose(); return r }

const pend=new T.Group(), swing={a:.02,v:0,L:0,top:null,push:0,ext:0}; let bob, green, mirror, statueMat={wake:{value:0}}, flames=[], floorMat, H;
const cy=12;
function build(){
  H=files['hall.json'].scene; U.grain.value=tex.grain; U.sign.value=tex.signs;
  S.add(new T.Mesh(geo('near'),stone(tex.near,{side:T.DoubleSide})),new T.Mesh(geo('far'),stone(tex.far,{side:T.DoubleSide})));
  // columns: a smooth shell wearing the baked, carved surface
  const shell=(seg)=>{const g=new T.BufferGeometry(),p=[],u=[],ix=[],h=H.HH;for(let j=0;j<2;j++)for(let i=0;i<=seg;i++){const a=i/seg*6.283185307,r=H.R*(1-.1*j);p.push(r*Math.cos(a),j*h,-r*Math.sin(a));u.push(i/seg,j)}for(let i=0;i<seg;i++){const a=i,b=i+1,c=i+seg+1,d=c+1;ix.push(a,b,d,a,d,c)}g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(u,2));g.setIndex(ix);g.computeVertexNormals();return g};
  const g1=shell(72),g2=shell(36);
  H.spots.forEach(([x,y,rz],i)=>{const k=i-8,m=new T.Mesh(i<8?g1:g2,i<8?stone(tex['c'+i],{signs:1}):stone(tex.cout,{rect:[(k%4)/4+.002,(k>>2)/2,.246,.5]}));m.position.copy(V(x,y,.55));m.rotation.y=rz;S.add(m)});
  // carved walls
  const yh=(H.Y1-H.Y0)/2,wall=(w,h,x,y,rot,t)=>{const g=new T.PlaneGeometry(w,h);g.translate(0,h/2,0);const m=new T.Mesh(g,stone(t,{side:T.DoubleSide}));m.position.copy(V(x,y,0));m.rotation.y=rot;S.add(m)};
  let w=0;for(const s of[-1,1])for(const yc of[H.Y0+yh/2,H.Y1-yh/2])wall(yh,H.T+1.6,s*18.48,yc,-s*Math.PI/2,tex['w'+w++]);
  wall(24,16,0,H.Y1-.02,0,tex.w4);for(const s of[-1,1])wall(16.9,H.T+1.6,s*10.05,H.Y0+.02,Math.PI,tex['w'+(s<0?5:6)]);
  floor(); sky(); shaft(); fires(); statue(); pendulum();
}
function floor(){
  const rt=new T.WebGLRenderTarget(512,512,{type:T.HalfFloatType,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter}); mirror={rt,cam:new T.PerspectiveCamera(),m:new T.Matrix4(),on:true};
  tex.granite.repeat.set(1,1);
  floorMat=new T.ShaderMaterial({uniforms:{...base(),light:{value:tex.floor},gran:{value:tex.granite},refl:{value:rt.texture},tm:{value:mirror.m},star:U.star,y01:{value:new T.Vector2(H.Y0-1.5,H.Y1)},bobp:{value:new T.Vector3()},lod:{value:1}},
  vertexShader:`uniform mat4 tm; varying vec4 rp; `+VERT.replace('gl_Position','rp=tm*w; gl_Position'),
  fragmentShader:COMMON+`uniform sampler2D light,gran,refl; uniform vec2 y01; uniform float star; uniform vec3 bobp; varying vec2 vu; varying vec4 rp;
  float seg(vec2 p,vec2 a,vec2 b,float k){ vec2 d=b-a; float h=clamp(dot(p-a,d)/dot(d,d),0.,clamp(k,0.0001,1.)); return length(p-a-d*h); }
  vec2 pt(float i){ float a=6.2831853*i/7.; return 3.*vec2(sin(a),cos(a)); }
  float ln(float d,float w){ float f=fwidth(d)*.9+.0005; return (1.-smoothstep(w-f,w+f,d))*min(1.,w*2.2/f); }
  void main(){ vec2 p=vec2(wp.x,-wp.z); vec2 uvl=vec2((p.x+18.5)/37.,(p.y-y01.x)/(y01.y-y01.x));
    vec3 L=live(dec(texture2D(light,uvl).rgb)); float d=distance(cameraPosition,wp);
    vec3 a=texture2D(gran,p*.14).rgb; a=mix(a,a*texture2D(grain,p*.9).r*2.,.6); a*=vec3(.24,.22,.20)*1.15;
    float no=texture2D(grain,p*.045).r+texture2D(grain,p*.013+.3).r*.7; float ro=clamp((no-.55)*1.3,.04,1.);
    float joint=smoothstep(.0,.35,texture2D(gran,p*.14).r*2.6);
    vec3 v=normalize(cameraPosition-wp); float fr=.05+.75*pow(1.-max(v.y,0.),4.);
    float sh=smoothstep(.15,1.5,length(p-vec2(bobp.x,bobp.y))); L*=mix(.45,1.,sh);
    vec2 q=rp.xy/rp.w; vec2 wob=(vec2(texture2D(grain,p*.35).r,texture2D(grain,p*.35+.5).r)-.5)*.022; q+=wob; float lo=1.2+ro*3.2;
    vec3 r=textureLod(refl,q,lo).rgb*.34+textureLod(refl,q+vec2(0.,.012+.02*ro),lo+.6).rgb*.24+textureLod(refl,q-vec2(0.,.012+.02*ro),lo+.6).rgb*.24+textureLod(refl,q+vec2(0.,.05*ro),lo+1.6).rgb*.18;
    vec3 c=a*L*.9+r*fr*joint*(1.-.45*ro);
    // the seven-pointed star: one line for each swing
    vec2 s=p-vec2(0.,${cy}.); float R=length(s); vec3 em=vec3(.07,1.,.47); float l=0.,g=0.;
    if(R<7.){ for(int i=0;i<7;i++){ float k=star-float(i); if(k<=0.) break; vec2 A=pt(mod(float(i)*3.,7.)),B=pt(mod(float(i)*3.+3.,7.)); float e=seg(s,A,B,k); float b=clamp(k*3.,0.,1.); l+=ln(e,.014)*b; g+=exp(-e*e*40.)*.10*b+exp(-e*2.6)*.028*b; }
      float al=clamp(star/7.,0.,1.); float ang=atan(s.x,s.y)/6.2831853; ang=ang<0.?ang+1.:ang; float arc=step(ang,al); float e1=abs(R-3.),e2=abs(R-3.55); l+=(ln(e1,.012)+ln(e2,.009)*.8)*arc; g+=(exp(-e1*e1*50.)+exp(-e2*e2*50.))*.05*arc; 
      float e3=abs(R-3.45); l+=ln(e3,.004)*arc*.6;
      float idle=1.-smoothstep(0.,.6,star); l+=(ln(e1,.008)+ln(e2,.006))*.12*idle;
      c+=em*(min(l,1.4)*.95+g*1.2)+vec3(.35)*min(l,1.)*.4; }
    gl_FragColor=vec4(haze(c)+(hash(gl_FragCoord.xy+t)-.5)*.0025,1.); ${AGX} }`});
  const g=new T.PlaneGeometry(37,H.Y1-H.Y0+1.5);g.rotateX(-Math.PI/2);const m=new T.Mesh(g,floorMat);m.position.copy(V(0,(H.Y0-1.5+H.Y1)/2,0));S.add(m);mirror.mesh=m;
}
function sky(){ const m=new T.Mesh(new T.SphereGeometry(120,32,20),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:base(),vertexShader:VERT,fragmentShader:COMMON+`varying vec2 vu;
  void main(){ vec3 d=normalize(wp-cameraPosition); float h=d.y; vec3 c=mix(vec3(.62,.27,.13),vec3(.16,.12,.24),smoothstep(0.,.16,h)); c=mix(c,vec3(.008,.014,.04),smoothstep(.1,.6,h));
   float dune=.018+.014*sin(d.x*9.+1.)+.008*sin(d.x*23.); c=mix(vec3(.05,.028,.02),c,smoothstep(dune-.003,dune+.003,h));
   vec2 g=vec2(atan(d.x,d.z)*60.,h*70.); vec2 i=floor(g); float s=hash(i); vec2 f=fract(g)-.5-.6*(vec2(hash(i+3.),hash(i+7.))-.5); c+=step(.93,s)*smoothstep(.1,.0,length(f))*smoothstep(.15,.5,h)*(.4+.6*hash(i+1.))*(.8+.2*sin(t*2.+s*90.)); gl_FragColor=vec4(c,1.); ${AGX} }`})); m.renderOrder=-1; S.add(m) }
let dust;
function shaft(){
  const top=V(1.1,14,H.T+1.5),bot=V(0,cy,0),g=new T.CylinderGeometry(2.6,4.4,1,48,1,true),m=new T.Mesh(g,new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,uniforms:base(),vertexShader:VERT,
   fragmentShader:COMMON+`varying vec2 vu; void main(){ vec3 v=normalize(cameraPosition-wp); float e=pow(abs(dot(normalize(wn),v)),2.6); float n=.75+.25*texture2D(grain,vec2(vu.x*.8+t*.004,vu.y*.25-t*.006)).r*2.; float a=e*(.25+.75*vu.y)*smoothstep(0.,.14,vu.y)*smoothstep(1.,.72,vu.y)*.13*n*smoothstep(1.,6.,distance(cameraPosition,wp)); gl_FragColor=vec4(vec3(.72,.82,1.)*a,1.); }`}));
  const d=new T.Vector3().subVectors(top,bot);m.scale.y=d.length();m.position.copy(bot).addScaledVector(d,.5);m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.clone().normalize());S.add(m);m.renderOrder=3;
  const n=420,p=new Float32Array(n*3),s=new Float32Array(n);for(let i=0;i<n;i++){const a=Math.random()*6.28,r=Math.sqrt(Math.random())*4.2;const q=V(Math.cos(a)*r,cy+Math.sin(a)*r,Math.random()*11);p.set([q.x,q.y,q.z],i*3);s[i]=Math.random()}
  const dg=new T.BufferGeometry();dg.setAttribute('position',new T.BufferAttribute(p,3));dg.setAttribute('s',new T.BufferAttribute(s,1));
  dust=new T.Points(dg,new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{t:U.t,px:{value:1}},vertexShader:`attribute float s;uniform float t,px;varying float a;void main(){vec3 p=position;p.y=mod(p.y-t*(.03+.05*s),11.);p.x+=sin(t*.2+s*40.)*.35;p.z+=cos(t*.17+s*70.)*.35;vec4 m=viewMatrix*vec4(p,1.);a=(.3+.7*s)*smoothstep(0.,1.5,p.y)*smoothstep(.6,2.5,-m.z);gl_Position=projectionMatrix*m;gl_PointSize=px*(4.+7.*s)/max(1.,-m.z)*2.2;}`,fragmentShader:`varying float a;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(vec3(.8,.88,1.)*a*smoothstep(.5,.0,d)*.34,1.);}`}));dust.frustumCulled=false;dust.renderOrder=4;S.add(dust);
}
const lathe=(a,n=48)=>new T.LatheGeometry(a.map(([x,y])=>new T.Vector2(x,y)),n);
let envP,envS;
function fires(){
  envP=env('pend');envS=env('stat'); const br=new T.MeshStandardMaterial({color:new T.Color(.30,.17,.08),metalness:1,roughness:.42,envMap:envP,envMapIntensity:1.1}),h=1.1;
  const g=lathe([[.001,0],[.34,0],[.34,.06],[.1,.14],[.07,h*.5],[.1,h-.1],[.34,h],[.5,h+.22],[.53,h+.24],[.47,h+.22],[.3,h+.06],[.001,h+.04]]),cg=new T.IcosahedronGeometry(.075,0);
  const hot=[[2.6,.5,.07],[1.1,.16,.02],[.03,.02,.018]].map(c=>new T.MeshBasicMaterial({color:new T.Color(...c)}));
  const q=new T.PlaneGeometry(1.5,1.9);q.translate(0,.82,0);const hq=new T.PlaneGeometry(4.6,4.6);
  H.br.forEach(([x,y],k)=>{const o=new T.Group();o.position.copy(V(x,y,0));const b=new T.Mesh(g,br);o.add(b);
   for(let i=0;i<30;i++){const c=new T.Mesh(cg,hot[i%3]),a=i*2.4,r=Math.sqrt(i/30)*.38;c.position.set(r*Math.cos(a),h+.17+(1-r)*.07*((i*7%5)/4),r*Math.sin(a));c.rotation.set(i,i*2,i*3);c.scale.setScalar(.8+.5*((i*5%7)/7));o.add(c)}
   const f=new T.Mesh(q,new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{t:U.t,k:{value:k*7.3}},vertexShader:`varying vec2 vu;void main(){vu=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 vu;uniform float t,k; float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);} float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);} float fb(vec2 p){return n(p)*.5+n(p*2.1+3.)*.28+n(p*4.3+9.)*.16;}
     void main(){ vec2 p=vec2((vu.x-.5)*1.5,vu.y*1.9); float y=p.y-.12; float w=fb(vec2(p.x*2.6+k,y*1.9-t*2.1+k)); float w2=fb(vec2(p.x*5.+k*2.,y*3.2-t*3.4)); p.x+=(w-.47)*.55*clamp(y,0.,1.2); 
      float prof=.36*pow(clamp(1.-y/1.45,0.,1.),.8)*smoothstep(-.1,.16,y)+.004; float d=clamp(1.-abs(p.x)/prof,0.,1.);
      float body=smoothstep(0.,.75,d); float lick=fb(vec2(p.x*7.+k*3.,y*3.-t*3.9)); float f=body*(.45+1.1*lick)-.75*smoothstep(.15,1.35,y)*(1.15-lick*1.3); f=clamp(f,0.,1.)*smoothstep(-.1,.08,y)*smoothstep(1.5,1.1,y);
      vec3 c=mix(vec3(.75,.085,.006),vec3(1.5,.46,.05),smoothstep(.08,.45,f)); c=mix(c,vec3(2.1,1.15,.34),smoothstep(.42,.9,f)); c*=mix(vec3(.5,.45,.7),vec3(1.),smoothstep(.0,.28,y));
      gl_FragColor=vec4(c*smoothstep(0.,.3,f)*.8,1.); ${AGX} }`}));f.position.y=h+.1;f.userData.bill=1;f.renderOrder=5;o.add(f);flames.push(f);
   const a=new T.Mesh(hq,new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{flick:U.flick},vertexShader:`varying vec2 vu;void main(){vu=uv;vec4 m=modelViewMatrix*vec4(0.,0.,0.,1.);m.xy+=position.xy;gl_Position=projectionMatrix*m;}`,fragmentShader:`varying vec2 vu;uniform float flick;void main(){float d=length(vu-.5)*2.;float a=pow(max(0.,1.-d),2.6)*.22*(1.+flick);gl_FragColor=vec4(vec3(1.,.42,.12)*a,1.);}`}));a.position.y=h+.6;a.renderOrder=6;o.add(a);
   const l=new T.PointLight(0xff8a3c,26,16,2);l.position.y=h+.8;o.add(l);o.userData.l=l;flames[k].userData.l=l;S.add(o)});
}
function statue(){
  // the gold is worked out from position, so its edges stay crisp at any distance
  const g=geo('thoth'),st=new T.MeshStandardMaterial({envMap:envS,envMapIntensity:1,color:0xffffff});
  st.onBeforeCompile=q=>{q.uniforms.flick=U.flick;q.uniforms.wake=statueMat.wake;
    q.vertexShader=q.vertexShader.replace('#include <common>','#include <common>\nattribute vec3 lit;varying vec3 vL,vO;').replace('#include <begin_vertex>','#include <begin_vertex>\nvL=lit*lit*lit*3.;vO=vec3(position.x,-position.z,position.y);');
    q.fragmentShader=q.fragmentShader.replace('#include <common>',`#include <common>
    varying vec3 vL,vO;uniform float flick,wake; float gG,gE;
    float ins(float v,float a,float b){float f=fwidth(v)*.7+1e-4;return smoothstep(a-f,a+f,v)*(1.-smoothstep(b-f,b+f,v));}
    float bx(vec3 p,vec3 c,vec3 b){vec3 q=abs(p-c)-b;return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.);}`)
    .replace('#include <color_fragment>',`vec3 q=vec3(abs(vO.x),vO.y,vO.z); gG=0.; float cut=1.;
    float rr=length((q-vec3(0.,.6,6.5))*vec3(1.,1.15,1.22)); float lap=bx(q,vec3(.54,.2,6.5),vec3(.17,.13,.89))-.06;
    float col=ins(rr,.63,1.415)*step(q.y,.8)*step(5.2,q.z)*(1.-smoothstep(6.68,6.72,q.z))*smoothstep(.028,.034,lap);
    float k=(rr-.62)/.16,row=floor(k),an=atan(q.x,6.5-q.z); float bd=smoothstep(.0,.16,fract(k))*smoothstep(1.,.84,fract(k)); bd*=mix(1.,smoothstep(.0,.35,abs(cos(an*(18.+row*5.)))),.75); 
    gG=max(gG,col); cut=mix(cut,mix(.12,1.,bd),col);
    float t=dot(q-vec3(1.42,.75,4.5),vec3(-.56,-1.75,-.43))/3.561; gG=max(gG,ins(t,.80,.93)*step(3.7,q.z)*step(q.z,4.5)*step(.55,q.x)*step(q.y,-.5));
    gG=max(gG,ins(q.z,5.42,5.62)*step(1.06,q.x)*step(q.y,1.3)); gG=max(gG,ins(q.z-4.05-.06*(q.y-.9),-.1,.1)*step(-.15,q.y)*step(q.y,1.5)*step(q.x,1.02));
    gG=max(gG,ins(q.z-8.02-.42*(q.y-.4),-.06,.06)*step(7.7,q.z)*step(.1,q.x));
    float f=fwidth(q.y)+1e-4; gG=max(gG,(1.-smoothstep(-.36-f,-.36+f,q.y))*step(5.9,q.z)*step(q.z,7.9)*step(q.x,.3));
    float ed=length((q-vec3(.345,.05,7.71))/vec3(.055,.115,.085)); gE=1.-smoothstep(1.02,1.02+fwidth(ed)+.03,ed);
    diffuseColor.rgb=mix(vec3(.017,.018,.022),vec3(1.,.7,.32)*cut*1.25,gG);`)
    .replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(.27,.27+.3*(1.-cut),gG);').replace('#include <metalnessmap_fragment>','float metalnessFactor=gG;')
    .replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
    float oc=clamp(dot(vL,vec3(.5))*3.2,.12,1.); reflectedLight.indirectDiffuse=diffuseColor.rgb*(1.-gG)*vL*(1.+flick*.6); reflectedLight.indirectSpecular*=oc*(1.+.9*gG); reflectedLight.directDiffuse*=oc; reflectedLight.directSpecular*=oc; totalEmissiveRadiance+=gE*mix(vec3(.02,.05,.035),vec3(.3,2.3,1.1),wake);`)};
  const m=new T.Mesh(g,st);
  const mg=geo('moon'),mp=mg.attributes.position,mu=new Float32Array(mp.count*2);for(let i=0;i<mp.count;i++){mu[i*2]=mp.getX(i)/1.8+.5;mu[i*2+1]=(mp.getY(i)-8)/1.8}mg.setAttribute('uv',new T.BufferAttribute(mu,2)); const mo=new T.Mesh(mg,new T.MeshStandardMaterial({color:new T.Color(1,.62,.22),map:tex.moon,emissiveMap:tex.moon,roughness:.42,metalness:1,envMap:envS,envMapIntensity:.9,emissive:new T.Color(1,.55,.17),emissiveIntensity:.3}));statueMat.moon=mo.material;
  for(const o of[m,mo]){o.position.copy(V(0,31,1.6));o.scale.setScalar(1.2);S.add(o)}
  const key=new T.SpotLight(0xffd9a8,70,0,.42,.7,1.6);key.position.copy(V(-5,22,11));key.target=m;S.add(key);
  statueMat.glow=new T.PointLight(0x35ff9c,0,14,1.8);statueMat.glow.position.copy(V(0,26.3,1.9));S.add(statueMat.glow);
}
function pendulum(){
  const top=H.T+1.3;swing.L=top-1.75;swing.top=V(0,cy,top);pend.position.copy(swing.top);
  const gold=new T.MeshStandardMaterial({color:new T.Color(1,.66,.27),metalness:1,roughness:.17,envMap:envP,envMapIntensity:1.35,roughnessMap:null}),br=new T.MeshStandardMaterial({color:new T.Color(.42,.25,.12),metalness:1,roughness:.35,envMap:envP});
  const prof=new T.SplineCurve([[.001,-.98],[.02,-.94],[.1,-.72],[.3,-.55],[.48,-.32],[.55,0],[.48,.3],[.3,.5],[.13,.58],[.1,.68],[.14,.74],[.14,.8],[.05,.86],[.001,.87]].map(p=>new T.Vector2(...p))).getPoints(90).map(p=>new T.Vector2(Math.max(.001,p.x),p.y));
  bob=new T.Mesh(new T.LatheGeometry(prof,80),gold);bob.scale.setScalar(1.35);bob.position.y=-swing.L;
  const ring=new T.Mesh(new T.TorusGeometry(.56,.035,16,96),br);ring.rotation.x=Math.PI/2;bob.add(ring);for(const y of[.2,-.2]){const r=new T.Mesh(new T.TorusGeometry(.52,.009,8,80),br);r.rotation.x=Math.PI/2;r.position.y=y;bob.add(r)}
  const wire=new T.Mesh(new T.CylinderGeometry(.022,.022,swing.L-1.1,10),br);wire.position.y=-(swing.L-1.1)/2;pend.add(bob,wire);S.add(pend);
  green=new T.PointLight(0x35ff9c,0,7,1.6);green.position.copy(V(0,cy,.35));S.add(green);
  const moon=new T.SpotLight(0xcfe0ff,420,0,.24,.6,1.7);moon.position.copy(V(1.6,14.5,H.T+4));moon.target=bob;S.add(moon);
}
// ---------- walking and looking
const stops={door:{p:V(.55,-5,1.72),l:V(0,13,4.1)},bell:{p:V(-1.5,4.7,1.7),l:V(.1,12,2.75)},signs:{p:V(-2.1,5.6,1.7),l:V(-5.6,6.6,3.4)},thoth:{p:V(2.5,18.8,1.72),l:V(0,31,7.2)}};
let at='door',yaw=0,pit=0,vy=0,vp=0,walk=null; const aim=(p,l)=>{const d=new T.Vector3().subVectors(l,p).normalize();return[Math.atan2(-d.x,-d.z),Math.asin(d.y)]};
function go(n){ if(walk||n==at)return; const a=cam.position.clone(),b=stops[n].p,ya=-a.z,yb=-b.z,mid=[a]; if((ya<9)!=(yb<9)){const s=-3.9;const A=V(s,8.2,1.7),B=V(s,15.8,1.7);ya<yb?mid.push(A,B):mid.push(B,A)} mid.push(b.clone());
  const c=new T.CatmullRomCurve3(mid,false,'centripetal'),[y1,p1]=aim(b,stops[n].l); walk={c,n,t:0,T:calm?.01:clamp(c.getLength()/3.1,1.8,7),y0:yaw,y1:yaw+Math.atan2(Math.sin(y1-yaw),Math.cos(y1-yaw)),p0:pit,p1}; hide(); if(calm)blink() }
function blink(){const f=$('#fade');f.style.transition='none';f.style.opacity=1;requestAnimationFrame(()=>requestAnimationFrame(()=>{f.style.transition='opacity .6s';f.style.opacity=0}))}
let drag=null; const ray=new T.Raycaster(),v2=new T.Vector3();
const bobAt=()=>{bob.getWorldPosition(v2);const d=v2.distanceTo(cam.position);v2.project(cam);return{x:(v2.x+1)/2*innerWidth,y:(1-v2.y)/2*innerHeight,r:Math.max(38,innerHeight*.95/(d*Math.tan(cam.fov*Math.PI/360)*2)),ok:v2.z<1&&d<16}};
function down(e){ canvas.focus({preventScroll:true}); const b=bobAt(),hit=b.ok&&at!='door'&&Math.hypot(e.clientX-b.x,e.clientY-b.y)<b.r; drag={x:e.clientX,y:e.clientY,lx:e.clientX,hit,m:0,tv:0}; canvas.setPointerCapture?.(e.pointerId) }
canvas.addEventListener('pointerdown',down);
canvas.addEventListener('pointermove',e=>{ if(!drag)return; const dx=e.clientX-drag.x,dy=e.clientY-drag.y; drag.x=e.clientX;drag.y=e.clientY;drag.m+=Math.abs(dx)+Math.abs(dy);
  if(drag.hit){ const d=cam.position.distanceTo(bob.getWorldPosition(v2)),per=2*d*Math.tan(cam.fov*Math.PI/360)/innerHeight; const na=clamp(swing.a+dx*per/swing.L,-.27,.27); drag.tv=lerp(drag.tv,(na-swing.a)*60,.35); swing.a=na;swing.v=0; }
  else if(!walk){ const k=cam.fov/innerHeight*Math.PI/180*1.15; vy=dx*k;vp=dy*k;yaw+=vy;pit=clamp(pit+vp,-.9,1.15) } });
const up=()=>{ if(drag?.hit){ if(drag.m<8)push(); else{swing.v=clamp(drag.tv*.3,-.3,.3);started()} } drag=null }; canvas.addEventListener('pointerup',up); canvas.addEventListener('pointercancel',up);
canvas.addEventListener('keydown',e=>{const k={ArrowLeft:[.09,0],ArrowRight:[-.09,0],ArrowUp:[0,.07],ArrowDown:[0,-.07]}[e.key];if(k&&!walk){yaw+=k[0];pit=clamp(pit+k[1],-.9,1.15);e.preventDefault()}});
const W=()=>Math.sqrt(9.81/swing.L)*1.28;
function push(){ const s=Math.abs(swing.v)>.02?Math.sign(swing.v):1; swing.v=s*Math.min(Math.abs(swing.v)+.16,.235*W()/1); started() }
// ---------- the lesson
const card=$('#card'); let phase='start',learned=false,asked=false,showT=0;
function show(html,acts){ clearTimeout(showT); card.innerHTML=html; for(const[id,f]of Object.entries(acts||{}))card.querySelector('#'+id)?.addEventListener('click',f); card.classList.remove('off') }
function hide(){card.classList.add('off')}
function started(){ if(phase=='bell'||phase=='look'){ phase='watch'; show(`<h2>Watch it swing</h2><p>Each swing draws one line of the star. However far it goes to one side, it returns to the other.</p>`) } }
const SRC=`<p class="src">Modern: from <em>The Kybalion</em>, 1908.</p>`;
function ask(){ if(asked)return;asked=true;phase='ask'; const o=[['The tide comes in, then goes out',1],['A stone sits still on the floor',0],['Hot and cold are two ends of one scale',0]].sort(()=>Math.random()-.5);
  show(`<h2>Which of these is Rhythm?</h2><p id="hint">Choose the one that swings.</p>`+o.map(([s],i)=>`<button id="o${i}">${s}</button>`).join(''),Object.fromEntries(o.map(([s,y],i)=>['o'+i,e=>{ if(learned)return; const b=e.currentTarget;
   if(!y){b.classList.add('no');b.disabled=true;$('#hint').textContent=s[0]=='H'?'Close. That is another principle, Polarity. Which one moves back and forth?':'A still stone does not swing. Try again.';return}
   learned=true;phase='learned';b.classList.add('yes');card.querySelectorAll('button:not(.yes)').forEach(x=>x.remove());$('#hint').textContent='Yes. What goes out comes back.';card.insertAdjacentHTML('beforeend','<button class="go" id="wk">Walk to Thoth</button>');$('#wk').onclick=()=>go('thoth') }]))) }
function arrive(n){ at=n;
  if(n=='bell'){ if(phase=='start'||phase=='door'){phase='bell';show(`<h2>Rhythm</h2><p>Everything swings, like this pendulum. What goes out comes back.</p>${SRC}<button class="go" id="ps">Give it a push</button>`,{ps:push})} else if(phase=='ask'&&!learned){asked=false;ask()} else if(learned)show(`<h2>Rhythm is yours</h2><p>Push the pendulum again, or look around the hall.</p><button class="go" id="ps">Push again</button>`,{ps:push}) }
  if(n=='signs')show(`<h2>The carved signs</h2><p>${learned?'They woke because you learned Rhythm. ':'They light up when you learn a principle. '}These are real Egyptian signs, but in this test they are arranged for looks and do not spell a text yet.</p>`);
  if(n=='thoth')show(learned?`<h2>Thoth has seen you learn</h2><p>To the Egyptians he was the scribe of the gods. The Greeks matched him with Hermes, and the two became one: Hermes, the thrice great.</p><p class="src">This is the end of the test room. Six more principles would be learned in this hall.</p><button class="go" id="ag">Start again</button>`:`<h2>Thoth</h2><p>The scribe of the gods, who knows the words. His eyes are still dark. Learn from the pendulum first.</p><button class="go" id="bk">Walk to the pendulum</button>`,{ag:reset,bk:()=>go('bell')});
  if(n=='door'&&phase=='start')show(`<h2>You are the adept</h2><p>Drag to look around. Tap a ring of light to walk to it.</p>`) }
function reset(){ learned=asked=false;phase='door';swing.v=0;swing.a=.015;swing.ext=0;starGoal=0;signGoal=0;go('bell') }
const spots=Object.entries({bell:['Walk to the pendulum',()=>V(0,cy,1.75)],push:['Push',null],signs:['See the signs',()=>V(-4.5,5.5,2.6)],thoth:['Walk to Thoth',()=>V(.6,25.2,2.1)],door:['Back to the door',()=>V(.5,-5.6,1.5)]}).map(([k,[s,f]])=>{const b=document.createElement('button');b.className='spot';b.innerHTML=`<i></i><span>${s}</span>`;document.body.insertBefore(b,card);b.onclick=()=>k=='push'?push():go(k);return{k,b,f,o:-1}});
function spotsUpdate(){ const shown=[],box=card.classList.contains('off')?null:card.getBoundingClientRect(); for(const s of [...spots].sort((a,b)=>(b.k=='push')-(a.k=='push')||(b.k=='bell')-(a.k=='bell'))){ let on=!walk&&phase!='load',q;
   if(s.k=='push'){on=on&&at=='bell'&&Math.abs(swing.v)<.02&&Math.abs(swing.a)<.03&&phase!='ask';bob.getWorldPosition(v2);q=v2.clone()} else {on=on&&s.k!=at;q=s.f()}
   const d=q.distanceTo(cam.position);q.project(cam);const x=(q.x+1)/2*innerWidth,y=(1-q.y)/2*innerHeight,c=!box||x<box.left-70||x>box.right+70?innerHeight-30:box.top+30; on=on&&q.z<1&&x>40&&x<innerWidth-40&&y>70&&y<c-20;
   if(on&&shown.some(p=>Math.abs(p[0]-x)<130&&Math.abs(p[1]-y)<64))on=false; if(on)shown.push([x,y]);
   if(s.k=='push'&&on){s.b.style.pointerEvents='none'} else s.b.style.pointerEvents=on?'auto':'none';
   s.b.style.opacity=on?1:0; s.b.tabIndex=on?0:-1; if(on)s.b.style.transform=`translate(${x}px,${y}px) translate(-50%,-26px)` } }
// ---------- frame
let starGoal=0,signGoal=0,prevV=0,dpr=Math.min(devicePixelRatio||1,2),fps=60,ft=[],slow=0,full=dpr,info=false,lowR=false;
function size(){ const w=innerWidth,h=innerHeight;R.setPixelRatio(dpr);R.setSize(w,h,false);cam.aspect=w/h;cam.fov=w/h<.75?74:w/h<1.2?66:54;cam.updateProjectionMatrix(); const k=lowR?.3:.5;mirror.rt.setSize(Math.round(w*dpr*k),Math.round(h*dpr*k));dust.material.uniforms.px.value=h*dpr/900 }
addEventListener('resize',size);
const plane=new T.Plane(),cp=new T.Vector4(),qq=new T.Vector4();
function reflect(){ const c=mirror.cam;c.copy(cam);c.position.copy(cam.position);c.position.y*=-1;const d=cam.getWorldDirection(new T.Vector3()),u=new T.Vector3(0,1,0).applyQuaternion(cam.quaternion);d.y*=-1;u.y*=-1;c.up.copy(u).negate();c.lookAt(c.position.clone().add(d));c.up.set(0,1,0);c.updateMatrixWorld();c.projectionMatrix.copy(cam.projectionMatrix);
  mirror.m.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse);
  plane.set(new T.Vector3(0,1,0),-.005).applyMatrix4(c.matrixWorldInverse);cp.set(plane.normal.x,plane.normal.y,plane.normal.z,plane.constant);const P=c.projectionMatrix.elements;qq.set((Math.sign(cp.x)+P[8])/P[0],(Math.sign(cp.y)+P[9])/P[5],-1,(1+P[10])/P[14]);cp.multiplyScalar(2/cp.dot(qq));P[2]=cp.x;P[6]=cp.y;P[10]=cp.z+1;P[14]=cp.w;
  mirror.mesh.visible=false;dust.visible=false;R.setRenderTarget(mirror.rt);R.clear();R.render(S,c);R.setRenderTarget(null);mirror.mesh.visible=true;dust.visible=true }
let last=0;
let lift=0,slide=0;
function update(dt){
  const open=!card.classList.contains('off'),flat=innerHeight<=520&&innerWidth>innerHeight,k2=calm?1:1-Math.exp(-dt*3);
  lift=lerp(lift,open&&!flat?card.offsetHeight*.42:0,k2); slide=lerp(slide,open&&flat?card.offsetWidth*.45:0,k2); cam.setViewOffset(innerWidth,innerHeight,slide,lift,innerWidth,innerHeight);
  U.t.value+=dt; const t=U.t.value; U.flick.value=.10*(Math.sin(t*9.1)*.3+Math.sin(t*13.7+1)*.3+Math.sin(t*5.3+2)*.4); flames.forEach((f,i)=>{f.userData.l.intensity=26*(1+.16*Math.sin(t*(9+i)+i*3)+.1*Math.sin(t*17+i))});
  // a true pendulum: gravity pulls it back, a little is lost each time
  if(!drag?.hit){ const w=W(); for(let i=0;i<4;i++){const h=dt/4;swing.v+=(-w*w*Math.sin(swing.a)-.012*swing.v)*h;swing.a+=swing.v*h} }
  pend.rotation.z=swing.a; const amp=Math.hypot(swing.a,swing.v/W());
  if(phase!='start'&&phase!='door'&&phase!='bell'&&amp>.05&&starGoal<7){ starGoal=Math.min(7,starGoal+dt*W()/Math.PI); }
  if(starGoal>=7&&U.star.value>6.97&&phase=='watch'&&at=='bell'&&!walk)ask();
  U.star.value+=(starGoal-U.star.value)*Math.min(1,dt*(starGoal?6:3)); if(learned)signGoal=1; U.signs.value+=clamp(signGoal-U.signs.value,-dt,dt*.28);
  const k=U.star.value/7;green.intensity=k*5; const e=ease(clamp(U.signs.value*2-1)); statueMat.wake.value=e; statueMat.glow.intensity=e*16; statueMat.moon.emissiveIntensity=.3+.75*e;
  const bx=swing.L*Math.sin(swing.a);floorMat.uniforms.bobp.value.set(bx,cy,0);
  if(walk){ walk.t+=dt/walk.T;const u=ease(clamp(walk.t));walk.c.getPointAt(u,cam.position);cam.position.y+=Math.sin(walk.t*walk.T*5.4)*.022*Math.sin(Math.PI*clamp(walk.t)); yaw=lerp(walk.y0,walk.y1,u);pit=lerp(walk.p0,walk.p1,u); if(walk.t>=1){const n=walk.n;walk=null;yaw=Math.atan2(Math.sin(yaw),Math.cos(yaw));arrive(n)} }
  else if(!drag){ yaw+=vy;pit=clamp(pit+vp,-.9,1.15);vy*=Math.exp(-dt*5);vp*=Math.exp(-dt*5) }
  cam.rotation.set(pit,yaw,0);cam.updateMatrixWorld(); for(const f of flames)f.rotation.y=Math.atan2(cam.position.x-f.parent.position.x,cam.position.z-f.parent.position.z);
}
function frame(now){ requestAnimationFrame(frame); const raw=(now-last)/1000;last=now; const dt=clamp(raw,0,.05); update(dt); reflect(); R.render(S,cam); spotsUpdate();
  if(raw<.5){ft.push(raw);if(ft.length>50){ft.sort((a,b)=>a-b);fps=1/ft[25];ft=[]; if(fps<42){if(++slow>=2){slow=0;if(dpr>1.01){dpr=Math.max(1,dpr-.25);size()}else if(!lowR){lowR=true;size()}}}else slow=0; if(info)stats()}} }
function stats(){ $('#info').innerHTML=`<b>${Math.round(fps)}</b> pictures a second<br>Sharpness ${dpr.toFixed(2)} of ${full.toFixed(2)}<br>Reflections ${lowR?'light':'full'}<br>${(R.info.render.triangles/1e3).toFixed(0)}k triangles` }
$('#ib').onclick=()=>{info=!info;$('#info').hidden=!info;stats()};
async function main(){ try{ await load(); build(); size(); cam.position.copy(stops.door.p);[yaw,pit]=aim(stops.door.p,stops.door.l); cam.updateMatrixWorld(); update(.001); reflect(); R.render(S,cam);
   $('#load').remove(); $('#fade').style.opacity=0; arrive('door'); requestAnimationFrame(t=>{last=t;frame(t)}); 
   window.hall={go,push,ask,state:()=>({at,phase,learned,star:U.star.value,signs:U.signs.value,fps,walk:!!walk,a:swing.a}),step:(s)=>{for(let i=0;i<s*30;i++)update(1/30)},draw:()=>{reflect();R.render(S,cam);spotsUpdate()},look:(y,p)=>{yaw=y;pit=p}};
  }catch(e){ console.error(e); $('#lt').textContent='The hall could not load. Please refresh the page to try again.'; } }
main();
