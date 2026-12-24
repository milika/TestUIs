from pathlib import Path
import base64
s=Path('archive/PoliView-Tree-v5.html').read_text()
def rep(a,b):
 global s
 assert a in s,a
 s=s.replace(a,b)
css=''
for i,(f,lic,w) in enumerate([('Hyperspace.otf','Font License.txt','400'),('orbitron.ttf','orbitron.txt','400 900'),('michroma.ttf','michroma.txt','400'),('C64_Pro_Mono-STYLE.woff2','license.txt','400'),('VCR_OSD_MONO_1.001.ttf','LICENSE-vcr-osd-mono.txt','400'),('unifont.otf','LICENSE-unifont.txt','400')],5):
 data=base64.b64encode(Path('fonts',f).read_bytes()).decode()
 css+='/* '+f+'\n'+Path('fonts',lic).read_text()+' */\n@font-face{font-family:PV'+str(i)+';font-weight:'+w+';src:url("data:font/'+f.split('.')[-1]+';base64,'+data+'")}\n'
rep('</style>',css+'</style>')
rep('Tree 05','Tree 06')
rep("'IBM Plex Mono']","'IBM Plex Mono','Hyperspace','Orbitron','Michroma','C64 Pro Mono','VCR OSD Mono','GNU Unifont','Vector by AE Type']")
rep('weights=[0,400,600,600,500]','weights=[0,400,600,600,500,400,600,400,400,400,400,400]')
rep('const loaded=[true,false,false,false,false]',"""const loaded=fontNames.map((_,i)=>i===0)
const localId=fontNames.length-1
const picker=document.createElement('input')
picker.type='file';picker.accept='.ttf,.otf,.woff,.woff2'
let localError=false
picker.onchange=async()=>{
 const file=picker.files[0];if(!file)return
 try{
  const font=await new FontFace('PV'+localId,await file.arrayBuffer()).load()
  document.fonts.add(font);loaded[localId]=true;localError=false
  prefs[5]=localId
 }catch{localError=true}
 picker.value='';draw()
}
function loadLocal(){picker.click()}
function choose(i){
 if(i===localId&&!loaded[i])return loadLocal()
 branch=-1;prefs[5]=i;if(i!==localId)saveFont();draw()
}""")
rep('it.opts.forEach((v,i)=>{',"""if(s.i===5){
  const start=base+42,step=Math.min(32,(578-start)/11)
  it.opts.forEach((v,i)=>{
   const yy=start+step*i,selected=i===prefs[5]
   if(selected)tri(x,yy+6)
   txt(v,x+30,yy,13,selected?fg:dim,1.13,.135,i)
   if(i===localId&&!loaded[i])txt(localError?'Retry':'Load file',x+327,yy+1,10,amber)
   hit(x-6,yy-5,460,step,()=>choose(i))
  })
  txt('OK  Cycle     L  Load AE Vector',x,605,11,dim)
 }else{
 it.opts.forEach((v,i)=>{""")
rep('],x,base+255)','],x,base+255)\n }')
rep('if(v.opts){if(i===6)',"if(v.opts){if(i===5)return choose((prefs[5]+1)%(loaded[localId]?fontNames.length:localId));if(i===6)")
rep("if(!play&&/^[0-9]","if(!play&&state().id==='setup'&&state().i===5&&e.key.toLowerCase()==='l'&&!e.repeat){loadLocal();return}\n if(!play&&/^[0-9]")
rep('fontNames.slice(1).forEach','fontNames.slice(1,localId).forEach')
rep("const height=c.measureText('H').actualBoundingBoxAscent","const height=c.measureText('H').actualBoundingBoxAscent||70")
rep("const size=(h+1)*100/height","const size=(h+1)*100/height")
rep('c.fillText(text,x,y+h,Math.max(1,h*space*text.length))','''c.fillText(text,x,y+h,Math.max(1,h*space*text.length))
  if(face===5){c.strokeStyle=col;c.lineJoin='round';c.lineWidth=h*.071;c.strokeText(text,x,y+h,Math.max(1,h*space*text.length))}''')
Path('archive/PoliView-Tree-v6.html').write_text(s)
