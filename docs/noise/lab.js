'use strict'
if(!gl)throw Error('WebGL 2 is required. Enable hardware acceleration and reload.')
const stage=$('#screen'),raw=$('#raw'),dialog=$('dialog'),statusLine=$('#status')
const names={fine:'Fine · 35 mm',classic:'Classic · 35 mm',rough:'Coarse · 16 mm',mono:'Black & white grain',color:'Color negative'}
const base={strength:.32,grainSize:1.3,textureScale:2.5,chroma:.15,shadows:.7,midtones:1,highlights:.35,blendMode:0,seed:1,rate:24}
const PRESETS={fine:{v:{grainSize:1,strength:.18}},classic:{v:{}},rough:{v:{grainSize:2.35,strength:.46,textureScale:3.8}},mono:{v:{grainSize:1.55,chroma:0,strength:.37,blendMode:1}},color:{v:{chroma:.55,grainSize:1.6,strength:.35,textureScale:2}}}
const state={...base,compare:false,split:.5}
const clamp=(x,min,max)=>Math.max(min,Math.min(x,max))
const films=[['679','Aliens'],['280','Terminator 2'],['106','Predator'],['2756','The Abyss'],['36955','True Lies'],
 ['438631','Dune'],['414906','The Batman'],['872585','Oppenheimer'],['346698','Barbie']]
const groups={
 'Grain':[['strength','Amount',0,1,.01],['grainSize','Size (px)',.5,6,.05],['textureScale','Texture scale',.5,8,.1],['chroma','Color variation',0,1,.01],['blendMode','Blend',[[0,'Soft light'],[1,'Overlay'],[2,'Additive']]]],
 'Tonal response':[['shadows','Shadows',0,1.5,.01],['midtones','Midtones',0,1.5,.01],['highlights','Highlights',0,1.5,.01]],
 'Motion':[['rate','Frame rate',[1,8,12,18,24,30,60,90,120].map(rate=>[rate,rate+' fps'])],['seed','Seed',0,999,1]]
}
let dirty=true,lastTick=-1,frame=0,frozen=false,sampleId=null
const fields=Object.values(groups).flat(),controls={},key='poliview.grain.v1'
let image,sourceURL,serial=0,selected='classic',original=false,framed=false,lastView=null
const say=t=>statusLine.textContent=t
for(const [id,title] of Object.entries(names))$('#preset').add(new Option(title,id))
for(const [title,entries] of Object.entries(groups)){
 const section=document.createElement('details'),head=document.createElement('summary')
 head.textContent=title;section.append(head);section.open=title!=='Motion';$('#groups').append(section)
 for(const [k,text,min,max,step] of entries){
  const label=document.createElement('label'),pick=Array.isArray(min),input=document.createElement(pick?'select':'input'),out=document.createElement('output')
  label.append(text);input.id='s-'+k;input.setAttribute('aria-label',text)
  if(pick)for(const [id,name] of min)input.add(new Option(name,String(id)))
  else{Object.assign(input,{type:'range',min,max,step});label.append(out)}
  label.append(input);section.append(label);controls[k]={input,out}
  input.oninput=()=>{
   state[k]=pick?min.find(o=>String(o[0])===input.value)[0]:Number(input.value)
   if(k==='rate'){lastTick=-1;lastDraw=-1;frames=0;since=performance.now()}
   changed(k)
  }
 }
}
function sync(){
 $('#preset').value=selected
 const defaults={...base,...PRESETS[selected].v}
 const modified=fields.some(([k])=>state[k]!==defaults[k])
 $('#reset').textContent=modified?'Reset *':'Reset'
 for(const [k,,min,,step] of fields){
  const {input,out}=controls[k]
  input.value=String(state[k])
  if(step)out.value=state[k].toFixed((String(step).split('.')[1]||'').length)

 }
}
function settings(){
 return {format:'PoliView-Grain',version:1,preset:selected,parameters:Object.fromEntries(fields.map(([k])=>[k,state[k]])),
  source:image?[image.naturalWidth,image.naturalHeight]:null,sample:sampleId,frozen,frame,output:[canvas.width,canvas.height],fullscreenOutput:lastView}
}
function parseSettings(text){
 const data=JSON.parse(text)
 if(data?.format!=='PoliView-Grain'||data.version!==1||typeof data.preset!=='string'||!Object.hasOwn(names,data.preset)||!data.parameters)throw Error('Choose a PoliView Grain settings file.')
 const values={}
 for(const [k,label,min,max,step] of fields){
  const v=data.parameters[k]
  if(Array.isArray(min)?!min.some(([id])=>id===v):(!Number.isFinite(v)||v<min||v>max||Math.abs((v-min)/step-Math.round((v-min)/step))>1e-5))throw Error('Invalid or missing value for '+label)
  values[k]=v
 }
 return {preset:data.preset,values,frozen:data.frozen===true,frame:Number.isSafeInteger(data.frame)&&data.frame>=0?data.frame:0}
}
function changed(k){
 sync()
 dirty=true
 try{localStorage.setItem(key,JSON.stringify(settings()))}catch{}
}
function preset(id,values,paused=false,index=0){
 selected=id
 Object.assign(state,base,PRESETS[id].v,values,{preset:id})
 frame=index;lastTick=-1
 compare(false);freeze(paused)

}
function freeze(value){
 frozen=value
 $('#pause').innerHTML=(value?'Resume':'Freeze')+' <kbd>P</kbd>'
 $('#pause').setAttribute('aria-pressed',value)
 changed()
}
$('#pause').onclick=()=>freeze(!frozen)
$('#preset').onchange=e=>preset(e.target.value)
$('#reset').onclick=()=>{preset(selected);say('Restored '+names[selected])}
function resize(){
 const rect=canvas.getBoundingClientRect()
 const scale=Math.min(window.devicePixelRatio||1,Math.sqrt(8294400/Math.max(1,rect.width*rect.height)),gl.getParameter(gl.MAX_TEXTURE_SIZE)/Math.max(1,rect.width,rect.height))
 const w=Math.max(1,Math.round(rect.width*scale)),h=Math.max(1,Math.round(rect.height*scale))
 if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;dirty=true}
}
function fit(){
 if(!image)return
 const ratio=Math.min(stage.clientWidth/image.naturalWidth,stage.clientHeight/image.naturalHeight)
 canvas.style.width=image.naturalWidth*ratio+'px';canvas.style.height=image.naturalHeight*ratio+'px'
 resize()
 const sc={w:image.naturalWidth,h:image.naturalHeight}
 if(framed)lastView=[canvas.width,canvas.height]
 $('#sizes').textContent='SOURCE '+sc.w+'×'+sc.h+'  /  OUT '+canvas.width+'×'+canvas.height
}
new ResizeObserver(fit).observe(stage)
window.addEventListener('resize',fit)
async function openImage(file,id=films[0][0]){
 if(file&&!/^image\/(png|jpeg|webp|avif|bmp)$/.test(file.type))return say('Choose a PNG, JPEG, WebP, AVIF or BMP image.')
 const token=++serial,url=file?URL.createObjectURL(file):id+'.jpg',img=new Image()
 try{
  img.src=url;await img.decode()
  if(token!==serial)return
  const limit=gl.getParameter(gl.MAX_TEXTURE_SIZE)
  if(Math.max(img.naturalWidth,img.naturalHeight)>limit)return say('Image exceeds the GPU limit of '+limit+' pixels per side.')
  upload(img)
  if(sourceURL)URL.revokeObjectURL(sourceURL)
  sourceURL=file?url:null;image=img;raw.src=url;lastView=null
  $('#name').textContent=file?file.name:films.find(f=>f[0]===id)[1]
  sampleId=file?null:id
  for(const button of $('#films').children)button.setAttribute('aria-pressed',button.dataset.film===sampleId)
  fit();compare(false);$('#notice').hidden=true
  if(file)say('Image loaded locally. Settings never include the image.')
 }catch{if(token===serial)say('Could not read that image. Try a PNG or JPEG.')}
 finally{if(file&&sourceURL!==url)URL.revokeObjectURL(url)}
}
function filmGroup(modern){
 $('#classic').setAttribute('aria-pressed',!modern)
 $('#modern').setAttribute('aria-pressed',modern)
 for(const button of $('#films').children)button.hidden=(button.dataset.era==='modern')!==modern
 $('#films').style.gridTemplateColumns='repeat('+(modern?4:5)+',minmax(0,1fr))'
}
$('#classic').onclick=()=>filmGroup(false)
$('#modern').onclick=()=>filmGroup(true)
for(const [id,title] of films){
 const button=document.createElement('button'),thumb=document.createElement('img')
 button.dataset.era=Number(id)>100000?'modern':'classic'
 thumb.alt='';thumb.loading='lazy';thumb.src=id+'.jpg';button.dataset.film=id
 button.append(thumb,title);button.onclick=()=>openImage(null,id);$('#films').append(button)
}
filmGroup(false)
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
 $('#help').textContent=split?'Original on the left. Drag the divider to compare.':'Drop or paste an image to test it locally.'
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
 const action={p:()=>$('#pause').click(),f:toggleFull,c:()=>$('#split').click(),o:()=>$('#original').click(),escape:()=>{if(framed)toggleFull()}}[e.key.toLowerCase()]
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
 a.download='poliview-grain-'+selected+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),10000)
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
 try{const data=parseSettings($('#json').value);preset(data.preset,data.values,data.frozen,data.frame);dialog.close();say('Settings applied to the current image.')}
 catch(e){$('#message').textContent=e instanceof SyntaxError?'Invalid JSON. Paste the complete settings.':e.message}
}
function init(){
 try{const data=parseSettings(localStorage.getItem(key));preset(data.preset,data.values,data.frozen,data.frame)}catch{preset('classic')}
 openImage()
}
// Throttle the grain clock to the selected rate. Keep slow-rate controls responsive.
// Drop missed frames rather than issuing catch-up draws.
let frames=0,since=0,lastDraw=-1
function animate(now){
 const slot=Math.floor(now*Math.max(24,state.rate)/1000+1e-7)
 const tick=Math.floor(now*state.rate/1000+1e-7)
 if(image&&!original&&!gl.isContextLost()&&slot!==lastDraw&&(dirty||(!frozen&&tick!==lastTick))){
  if(!frozen&&lastTick!==-1&&tick!==lastTick)frame++
  lastTick=tick;lastDraw=slot;dirty=false
  renderFrame(frame);frames++
 }
 if(now-since>=1000){
  $('#fps').textContent=original?'ORIGINAL':frozen?'FROZEN':Math.round(frames*1000/(now-since))+' / '+state.rate+' FPS'
  since=now;frames=0
 }
 requestAnimationFrame(animate)
}
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();$('#notice').hidden=false;$('#notice').textContent='Graphics context lost. Reload to restart.'})
init();requestAnimationFrame(animate)
