/*
 * CRT-Trinity — flat, neutral WebGL2 adaptation for the PoliView canvas.
 * Based on bone-machine/CRT-Trinity (MIT); see CRT-Trinity-LICENSE.txt.
 * Ports the shared Gaussian beam, aperture grille, optical halation,
 * quarter-resolution bloom and filmic composite. No ReShade host,
 * native-source reconstruction, geometry, interference or phosphor history.
 */
function createTrinity(source,host){
 const output=document.createElement('canvas')
 output.setAttribute('aria-hidden','true')
 output.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none;display:none'
 const gl=output.getContext('webgl2',{alpha:false,antialias:false,depth:false,stencil:false,preserveDrawingBuffer:false})
 if(!gl){console.warn('CRT-Trinity: WebGL2 unavailable; using unprocessed canvas');return {render(){}}}
 const vertex=`#version 300 es
 out vec2 uv;
 void main(){
  vec2 v=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));
  uv=v;gl_Position=vec4(v*2.-1.,0.,1.);
 }`
 const header=`#version 300 es
 precision highp float;
 precision highp int;
 in vec2 uv;
 out vec4 frag;
 uniform sampler2D image,glow;
 uniform vec2 resolution,axis;
 uniform float storageScale;
 const vec3 weights=vec3(.2126,.7152,.0722);
 float peak(vec3 c){return max(c.r,max(c.g,c.b));}
 `
 const scene=header+`
 float beamErf(float x){
  float ax=abs(x),t=1./(1.+.5*ax);
  float tau=t*exp(-ax*ax-1.26551223+t*(1.00002368+t*(.37409196+t*(.09678418+t*(-.18628806+t*(.27886807+t*(-1.13520398+t*(1.48851587+t*(-.82215223+t*.17087277)))))))));
  return x<0.?tau-1.:1.-tau;
 }
 float integral(float lo,float hi,float sigma){
  return sigma*1.2533141373155*(beamErf(hi/(1.41421356237*sigma))-beamErf(lo/(1.41421356237*sigma)));
 }
 float beamAverage(float d,float h,float sigma){
  float sum=0.;
  for(int i=-3;i<=3;i++){
   float p=float(i),lo=max(d-.5*h,p-.5),hi=min(d+.5*h,p+.5);
   if(hi>lo)sum+=integral(lo-p,hi-p,sigma);
  }
  return sum/h;
 }
 float transition(float z){return z-z*z*z+.5*z*z*z*z;}
 float leftIntegral(float x){
  const float inner=.435,outer=.465,width=.03;
  float low=.5-outer,high=.5-inner;
  if(x<=low)return 0.;
  if(x<high)return width*(transition(1.)-transition((.5-x-inner)/width));
  return width*transition(1.)+x-high;
 }
 float cellIntegral(float x){
  float p=floor(x),f=fract(x);
  return p*.9+(f<=.5?leftIntegral(f):.9-leftIntegral(1.-f));
 }
 float channelIntegral(float x,float ch){
  float p=floor(x/3.),f=x-3.*p;
  return p*.9+(f<=ch?0.:f>=ch+1.?.9:cellIntegral(f-ch));
 }
 vec3 aperture(float x){
  float pitch=max(3.,3.*resolution.y/1080.);
  float center=3.*x/pitch,span=1.5/pitch,lo=center-span,hi=center+span;
  vec3 pattern=clamp(vec3(channelIntegral(hi,0.)-channelIntegral(lo,0.),channelIntegral(hi,1.)-channelIntegral(lo,1.),channelIntegral(hi,2.)-channelIntegral(lo,2.))/(2.*span),0.,1.);
  return mix(vec3(1.),pattern,.24)/mix(1.,.3,.24);
 }
 void main(){
  float black=pow(.004,1./2.2);
  vec3 c=pow(mix(vec3(black),vec3(1.),clamp(texture(image,uv).rgb,0.,1.)),vec3(2.2))*1.25;
  float drive=clamp(dot(c,weights)/1.25,0.,1.);
  c*=aperture(gl_FragCoord.x);
  float y=max(dot(c,weights),.00001);
  float curved=clamp(y*1.3+.75*y*y+1.25*y*y*y*y*y,0.,10.);
  c*=curved/y;
  float sigma=mix(.14,.055,.2)*(1.+.65*.75*sqrt(drive));
  float d=fract(uv.y*340.)-.5,h=340./resolution.y;
  float beam=beamAverage(d,h,sigma)/max(integral(-.5,.5,sigma),.001);
  float scans=pow(clamp(mix(1.,beam*.15,.85),0.,1.),.9);
  c*=scans*1.1;
  frag=vec4(c/storageScale,1.);
 }`
 const extract=header+`
 vec4 bright(vec3 c){
  c=max(c,vec3(0.));float p=peak(c);
  const float threshold=4.,knee=.6;
  float soft=clamp(p-threshold+knee,0.,2.*knee);
  float contribution=max(p-threshold,soft*soft/(4.*knee));
  return vec4(c*contribution/max(p,.00001)/storageScale,clamp((dot(c,weights)-.8)/.2,0.,1.));
 }
 void main(){
  vec4 sum=vec4(0.);
  for(int y=0;y<4;y++)for(int x=0;x<4;x++){
   vec2 offset=(vec2(float(x),float(y))-1.5)/resolution;
   sum+=bright(texture(image,uv+offset).rgb*storageScale);
  }
  frag=sum/16.;
 }`
 const blur=header+`
 void main(){
  vec2 stp=axis*(8.*resolution.y/1080.*.25)/resolution;
  frag=texture(image,uv)*.2270270270;
  frag+=(texture(image,uv-stp)+texture(image,uv+stp))*.1945945946;
  frag+=(texture(image,uv-stp*2.)+texture(image,uv+stp*2.))*.1216216216;
  frag+=(texture(image,uv-stp*3.)+texture(image,uv+stp*3.))*.0540540541;
  frag+=(texture(image,uv-stp*4.)+texture(image,uv+stp*4.))*.0162162162;
 }`
 const composite=header+`
 uniform float frameClock;
 // CRT-Trinity output-pixel grain, animated at its reference 60 Hz clock.
 float noiseValue(uvec2 cell,uint frame,uint channel){
  uint v=(cell.x*0x9e3779b9u)^(cell.y*0x85ebca6bu)^(frame*0xc2b2ae35u)^(channel*0x27d4eb2fu);
  v^=v>>16u;v*=0x7feb352du;v^=v>>15u;v*=0x846ca68bu;v^=v>>16u;
  return float(v>>8u)/16777216.;
 }
 float animatedGrain(uint channel){
  uvec2 cell=uvec2(gl_FragCoord.xy);
  uint frame=uint(floor(frameClock));
  float t=smoothstep(0.,1.,fract(frameClock));
  float v=mix(noiseValue(cell,frame,channel),noiseValue(cell,(frame+1u)%640u,channel),t);
  return (v-.5)*inversesqrt(t*t+(1.-t)*(1.-t));
 }
 void main(){
  vec4 spill=texture(glow,uv);
  vec3 c=max(texture(image,uv).rgb*storageScale+.15*spill.rgb*storageScale+.15*spill.a*mix(vec3(1.),vec3(1.,.72,.48),.3),vec3(0.));
  float y=max(dot(c,weights),.00001),x=max(y-.004,0.);
  float mapped=x*(6.2*x+.5)/(x*(6.2*x+1.7)+.06);
  c*=mapped/y;
  c/=max(1.,peak(c));
  vec3 grain=mix(vec3(animatedGrain(0u)),vec3(animatedGrain(1u),animatedGrain(2u),animatedGrain(3u)),.71);
  float lum=dot(c,weights);
  vec3 delta=grain*inversesqrt(.71*.71+.29*.29)*1.03923048*.06*mix(1.,lum*lum,.15);
  vec3 room=min(c,1.-c);
  c+=clamp(delta,-room,room);
  c*=1.-.003*(sin(50.*frameClock+(1.-uv.y)*2.)*.5+.5);
  frag=vec4(c,1.);
 }`
 function compile(type,code){
  const shader=gl.createShader(type);gl.shaderSource(shader,code);gl.compileShader(shader)
  if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader))
  return shader
 }
 function program(fragment){
  const p=gl.createProgram(),vs=compile(gl.VERTEX_SHADER,vertex),fs=compile(gl.FRAGMENT_SHADER,fragment)
  gl.attachShader(p,vs);gl.attachShader(p,fs);gl.linkProgram(p);gl.deleteShader(vs);gl.deleteShader(fs)
  if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p))
  const result={p}
  for(const name of ['image','glow','resolution','axis','storageScale','frameClock'])result[name]=gl.getUniformLocation(p,name)
  return result
 }
 try{
  const programs=[scene,extract,blur,composite].map(program)
  const float=!!gl.getExtension('EXT_color_buffer_float'),storageScale=float?1:12
  const framebuffer=gl.createFramebuffer()
  gl.bindVertexArray(gl.createVertexArray())
  function tex(){
   const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t)
   for(const [key,value] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,key,value)
   return t
  }
  const input=tex(),emission=tex(),a=tex(),b=tex()
  let w=0,h=0,qw=0,qh=0,strength=0,pending=0,lost=false
  function allocate(t,width,height){
   gl.bindTexture(gl.TEXTURE_2D,t)
   gl.texImage2D(gl.TEXTURE_2D,0,float?gl.RGBA16F:gl.RGBA8,width,height,0,gl.RGBA,float?gl.HALF_FLOAT:gl.UNSIGNED_BYTE,null)
   gl.bindFramebuffer(gl.FRAMEBUFFER,framebuffer)
   gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0)
   if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('Incomplete CRT framebuffer')
  }
  function pass(p,src,dst,width,height,x=0,y=0,secondary=null){
   gl.bindFramebuffer(gl.FRAMEBUFFER,dst?framebuffer:null)
   if(dst)gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,dst,0)
   gl.viewport(0,0,width,height);gl.useProgram(p.p)
   gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,src);gl.uniform1i(p.image,0)
   gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,secondary);gl.uniform1i(p.glow,1)
   gl.uniform2f(p.resolution,w,h);gl.uniform2f(p.axis,x,y);gl.uniform1f(p.storageScale,storageScale)
   if(p.frameClock!==null)gl.uniform1f(p.frameClock,clock)
   gl.drawArrays(gl.TRIANGLES,0,3)
  }
  let dirty=true,frames=0,since=null,fps=null,clock=0
  function paint(now){
   pending=0
   if(!strength||lost||!source.width||!source.height)return
   try{
    clock=(now*.06)%640
    // Reuse the scene and blur textures until the UI actually changes.
    if(dirty){
     dirty=false
     if(w!==source.width||h!==source.height){
      output.width=w=source.width;output.height=h=source.height;qw=Math.max(1,Math.ceil(w/4));qh=Math.max(1,Math.ceil(h/4))
      gl.activeTexture(gl.TEXTURE0);allocate(emission,w,h);allocate(a,qw,qh);allocate(b,qw,qh)
     }
     gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,input)
     gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true)
     gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,source)
     pass(programs[0],input,emission,w,h)
     pass(programs[1],emission,a,qw,qh)
     pass(programs[2],a,b,qw,qh,1,0)
     pass(programs[2],b,a,qw,qh,0,1)
    }
    pass(programs[3],emission,null,w,h,0,0,a)
    output.style.opacity=String(strength===1?.5:1)
    output.style.display='block'
    if(since===null||now-since>2500){since=now;frames=0;fps=null}
    else if(++frames&&now-since>=1000){
     fps=Math.round(frames*1000/(now-since));frames=0;since=now
    }
    pending=requestAnimationFrame(paint)
   }catch(err){lost=true;output.style.display='none';console.warn('CRT-Trinity disabled:',err)}
  }
  host.appendChild(output)
  output.addEventListener('webglcontextlost',e=>{e.preventDefault();lost=true;output.style.display='none'})
  output.addEventListener('webglcontextrestored',()=>{output.remove();crt=null;updateCRT()})
  return {get fps(){return lost?'UNAVAILABLE':fps??'...'},render(mode){
   dirty=true
   if(!mode||!strength){since=null;fps=null}
   strength=mode
   if(!mode){output.style.display='none';if(pending)cancelAnimationFrame(pending);pending=0}
   else if(!lost){
    output.style.opacity=String(mode===1?.5:1)
    if(!pending)pending=requestAnimationFrame(paint)
   }
  }}
 }catch(err){console.warn('CRT-Trinity disabled:',err);return {render(){}}}
}
