'use strict'
if(!gl)throw Error('WebGL 2 is required. Enable hardware acceleration and reload.')
const stage=$('#screen'),raw=$('#raw'),dialog=$('dialog'),statusLine=$('#status')
const names={poli:'PoliView · RGB',consumer:'Consumer TV · Composite',trinitron:'Trinitron · S-Video',pvm:'Studio monitor · RGB',rf:'Vintage TV · RF',proj:'Arcade projector',vga:'PC monitor · VGA',amiga1084:'Amiga 1084S · RGB'}
PRESETS.poli={v:{...PRESETS.pvm.v,curvX:0,curvY:0,overscan:0,maskStr:.32,glow:.05,sigLo:.32,sigHi:.5,hfocus:.15,corner:0}}
const base={...state,system:'ps1',corner:.045,lines:540}
const groups={
 'Screen & glow':[
 ['lines','Scanlines',[[0,'Native'],[240,'240 lines'],[288,'288 lines'],[360,'360 lines'],[480,'480 lines'],[540,'540 lines'],[720,'720 lines'],[1080,'1080 lines']]],
 ['glow','Glass glow',0,.4,.01],['vignette','Vignette',0,.7,.01],['curvX','Horizontal curvature',0,.15,.005],['curvY','Vertical curvature',0,.15,.005],['corner','Corner radius',0,.15,.005],['overscan','Overscan',-.08,.12,.005],['ambient','Ambient light',0,.03,.001]],
 'Phosphor mask':[['maskType','Mask',MASKS.map(([k,v])=>[k,({lenticular:'Lenticular',none:'None'})[k]||v])],['maskStr','Strength',0,1,.01],['maskPitch','Pitch (px)',2,10,.25],['white','White point (K)',6500,9300,100]],
 'Beam & focus':[['sigLo','Dark beam width',.08,.4,.005],['sigHi','Bright beam width',.2,.7,.005],['hfocus','Horizontal focus',0,1.5,.01],['conv','Convergence',0,1.5,.01],['persist','Persistence',0,.8,.01]],
 'Picture':[['bright','Brightness',-.12,.12,.005],['contrast','Contrast',.6,1.4,.01],['sat','Saturation',0,2,.01],['gamma','Gamma',2,2.8,.01],['sharp','Sharpness',0,1,.01],['tint','NTSC tint (°)',-30,30,1]],
 'Signal & timing':[['cable','Cable',CABLES],['system','Timing',Object.entries(SYSTEMS).map(([k,v])=>[k,v.name])],['pal','Standard',[[false,'NTSC'],[true,'PAL']]],['decoder','Decoder',[['notch','Notch'],['comb','Comb']]],['noise','RF noise',0,.3,.005],['steady','Color phase',[[false,'Live'],[true,'Fixed']]]]
}
const fields=Object.values(groups).flat(),controls={},key='poliview.lola.v1'
let image,sourceURL,serial=0,selected='poli',original=false,framed=false,lastView=null
const say=t=>statusLine.textContent=t
for(const [id,title] of Object.entries(names))$('#preset').add(new Option(title,id))
for(const [title,entries] of Object.entries(groups)){
 const section=document.createElement('details'),head=document.createElement('summary')
 head.textContent=title;section.append(head);section.open=title==='Screen & glow';$('#groups').append(section)
 for(const [k,text,min,max,step] of entries){
  const label=document.createElement('label'),pick=Array.isArray(min),input=document.createElement(pick?'select':'input'),out=document.createElement('output')
  label.append(text);input.id='s-'+k;input.setAttribute('aria-label',text)
  if(pick)for(const [id,name] of min)input.add(new Option(name,String(id)))
  else{Object.assign(input,{type:'range',min,max,step});label.append(out)}
  label.append(input);section.append(label);controls[k]={input,out}
  input.oninput=()=>{
   state[k]=pick?min.find(o=>String(o[0])===input.value)[0]:Number(input.value)
   if(k==='lines')prepare()
   changed(k)
  }
 }
}
function sync(){
 $('#preset').value=selected
 const defaults={...base,...PRESETS[selected].v}
 const modified=fields.some(([k])=>state[k]!==defaults[k])
 $('#reset').textContent=modified?'Reset *':'Reset'
 const canComb=state.cable==='composite'&&!state.pal&&Math.abs(frac(SYSTEMS[state.system].cpl.ntsc)-.5)<.05
 if(!canComb)state.decoder='notch'
 for(const [k,,min,,step] of fields){
  const {input,out}=controls[k]
  input.value=String(state[k])
  if(step)out.value=state[k].toFixed((String(step).split('.')[1]||'').length)
  input.disabled=!!({decoder:!canComb,tint:state.pal||state.cable==='rgb',noise:state.cable!=='rf',sharp:state.cable==='rgb',maskPitch:state.maskType==='none',maskStr:state.maskType==='none'})[k]
 }
}
function settings(){
 return {format:'PoliView-Lola',version:1,preset:selected,parameters:Object.fromEntries(fields.map(([k])=>[k,state[k]])),
  source:image?[image.naturalWidth,image.naturalHeight]:null,raster:scenes.upload?[scenes.upload.w,scenes.upload.h]:null,output:[canvas.width,canvas.height],fullscreenOutput:lastView}
}
function parseSettings(text){
 const data=JSON.parse(text)
 if(data?.format!=='PoliView-Lola'||data.version!==1||!Object.hasOwn(names,data.preset)||!data.parameters)throw Error('Choose a PoliView Lola settings file.')
 const values={}
 for(const [k,label,min,max,step] of fields){
  const v=data.parameters[k]
  if(Array.isArray(min)?!min.some(([id])=>id===v):(!Number.isFinite(v)||v<min||v>max||Math.abs((v-min)/step-Math.round((v-min)/step))>1e-5))throw Error('Invalid or missing value for '+label)
  values[k]=v
 }
 return {preset:data.preset,values}
}
function changed(k){
 sync()
 if(!k||['system','pal','lines'].includes(k))pipeDirty=true
 if(!k||['cable','sharp','decoder'].includes(k))kernDirty=true
 dirty=true;clearAccum()
 try{localStorage.setItem(key,JSON.stringify(settings()))}catch{}
}
function preset(id,values){
 selected=id
 Object.assign(state,base,PRESETS[id].v,values,{preset:id})
 compare(false);prepare();changed()
}
$('#preset').onchange=e=>preset(e.target.value)
$('#reset').onclick=()=>{preset(selected);say('Restored '+names[selected])}
function prepare(){
 if(!image)return
 const iw=image.naturalWidth,ih=image.naturalHeight
 const limit=Math.min(1920,Math.floor(gl.getParameter(gl.MAX_TEXTURE_SIZE)/2))
 const ratio=Math.min(limit/iw,1080/ih,(state.lines||ih)/ih,1)
 const w=Math.max(1,Math.round(iw*ratio)),h=Math.max(1,Math.round(ih*ratio))
 const tmp=document.createElement('canvas');tmp.width=w;tmp.height=h
 const ctx=tmp.getContext('2d',{alpha:false});ctx.imageSmoothingQuality='high';ctx.drawImage(image,0,0,w,h)
 const bytes=new Uint8Array(ctx.getImageData(0,0,w,h).data.buffer)
 const pb={w,h,bytes:()=>bytes}
 scenes.upload={w,h,static:true,draw:()=>pb};pipeDirty=dirty=true
 fit()
}
function fit(){
 if(!image)return
 const ratio=Math.min(stage.clientWidth/image.naturalWidth,stage.clientHeight/image.naturalHeight)
 canvas.style.width=image.naturalWidth*ratio+'px';canvas.style.height=image.naturalHeight*ratio+'px'
 resize()
 const sc=scenes.upload
 if(framed)lastView=[canvas.width,canvas.height]
 $('#sizes').textContent='RASTER '+sc.w+'×'+sc.h+'  /  OUT '+canvas.width+'×'+canvas.height
}
new ResizeObserver(fit).observe(stage)
window.addEventListener('resize',fit)
async function openImage(file){
 if(file&&!/^image\/(png|jpeg|webp|avif|bmp)$/.test(file.type))return say('Choose a PNG, JPEG, WebP, AVIF or BMP image.')
 const token=++serial,url=file?URL.createObjectURL(file):'sample.png',img=new Image()
 try{
  img.src=url;await img.decode()
  if(token!==serial)return
  if(sourceURL)URL.revokeObjectURL(sourceURL)
  sourceURL=file?url:null;image=img;raw.src=url;lastView=null
  $('#name').textContent=file?file.name:'PoliView sample'
  prepare();compare(false);clearAccum();$('#notice').hidden=true
  if(file)say('Image loaded locally. Settings never include the image.')
 }catch{if(token===serial)say('Could not read that image. Try a PNG or JPEG.')}
 finally{if(file&&sourceURL!==url)URL.revokeObjectURL(url)}
}
$('#sample').onclick=()=>openImage()
$('#open').onclick=()=>$('#file').click()
$('#file').onchange=e=>{if(e.target.files[0])openImage(e.target.files[0]);e.target.value=''}
window.addEventListener('dragover',e=>{e.preventDefault();stage.classList.add('over')})
window.addEventListener('dragleave',e=>{if(!e.relatedTarget)stage.classList.remove('over')})
window.addEventListener('drop',e=>{e.preventDefault();stage.classList.remove('over');if(e.dataTransfer.files[0])openImage(e.dataTransfer.files[0])})
window.addEventListener('paste',e=>{if(!dialog.open&&e.clipboardData.files[0])openImage(e.clipboardData.files[0])})
function compare(split,showRaw=false){
 original=showRaw;raw.hidden=!original;state.compare=split
 canvas.classList.toggle('split',split);dirty=true
 $('#split').setAttribute('aria-pressed',split);$('#original').setAttribute('aria-pressed',original)
 $('#help').textContent=split?'Unfiltered raster on the left. Drag the divider to compare.':'Drop or paste an image to test it locally.'
}
$('#original').onclick=()=>compare(false,!original)
$('#split').onclick=()=>compare(!state.compare)
function slide(e){const r=canvas.getBoundingClientRect();state.split=clamp((e.clientX-r.left)/r.width,.01,.99);dirty=true}
canvas.onpointerdown=e=>{if(state.compare){canvas.setPointerCapture(e.pointerId);slide(e)}}
canvas.onpointermove=e=>{if(state.compare&&canvas.hasPointerCapture(e.pointerId))slide(e)}
let hideTimer
function awake(){stage.classList.add('awake');clearTimeout(hideTimer);hideTimer=setTimeout(()=>stage.classList.remove('awake'),2200)}
stage.addEventListener('pointermove',awake);stage.addEventListener('pointerdown',awake)
function fullscreenState(active){
 framed=active;stage.classList.toggle('max',active);document.body.style.overflow=active?'hidden':'';awake();fit()
}
async function toggleFull(){
 if(document.fullscreenElement){await document.exitFullscreen();return}
 if(framed){fullscreenState(false);return}
 try{await stage.requestFullscreen()}catch{fullscreenState(true)}
}
document.addEventListener('fullscreenchange',()=>fullscreenState(document.fullscreenElement===stage))
$('#full').onclick=$('#exit').onclick=toggleFull
window.addEventListener('keydown',e=>{
 if(dialog.open||e.repeat||e.ctrlKey||e.altKey||e.metaKey||e.target.matches('textarea,input:not([type=range])'))return
 const action={f:toggleFull,c:()=>$('#split').click(),o:()=>$('#original').click(),escape:()=>{if(framed)toggleFull()}}[e.key.toLowerCase()]
 if(action){e.preventDefault();action()}
})
function exportText(){return JSON.stringify(settings(),null,2)}
function edit(text='',message=''){
 $('#json').value=text;$('#message').textContent=message;dialog.showModal();$('#json').focus();$('#json').select()
}
$('#copy').onclick=async()=>{
 const text=exportText()
 try{await navigator.clipboard.writeText(text);say('Copied. Paste the settings into your message.')}
 catch{edit(text,'Select and copy this text to share your settings.')}
}
$('#save').onclick=()=>{
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([exportText()],{type:'application/json'}))
 a.download='poliview-'+selected+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),10000)
 say('Send the downloaded JSON file to share your settings.')
}
$('#load').onclick=()=>edit()
$('#browse').onclick=()=>$('#config').click()
$('#config').onchange=async e=>{
 const file=e.target.files[0];e.target.value=''
 if(!file)return
 if(file.size>65536){$('#message').textContent='Settings file too large.';return}
 try{$('#json').value=await file.text();$('#message').textContent='Ready to apply.'}catch{$('#message').textContent='Cannot read this file.'}
}
$('#apply').onclick=()=>{
 try{const data=parseSettings($('#json').value);preset(data.preset,data.values);dialog.close();say('Settings applied to the current image.')}
 catch(e){$('#message').textContent=e instanceof SyntaxError?'Invalid JSON. Paste the complete settings.':e.message}
}
function init(){
 try{const data=parseSettings(localStorage.getItem(key));preset(data.preset,data.values)}catch{preset('poli')}
 openImage()
}
let frames=0,since=0
function animate(now){
 if(!gl.isContextLost()&&accum[0]&&image&&!original){
  const tick=Math.floor(now*.001*fieldRate())
  if(tick!==lastTick||dirty){
   lastTick=tick;fieldCount++;dirty=false
   renderFrame();frames++
  }
 }
 if(now-since>=1000){$('#fps').textContent=original?'ORIGINAL':Math.round(frames*1000/(now-since))+' FPS';since=now;frames=0}
 requestAnimationFrame(animate)
}
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();$('#notice').hidden=false;$('#notice').textContent='Graphics context lost. Reload to restart.'})
init();requestAnimationFrame(animate)
