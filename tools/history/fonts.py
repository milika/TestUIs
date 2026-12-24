from pathlib import Path
from base64 import b64encode
s=Path('archive/PoliView-Tree-v4.html').read_text()
def rep(a,b):
 global s
 assert a in s,a
 s=s.replace(a,b)
css=''
for i,name in enumerate(['sharetechmono','chakrapetch','oxanium','ibmplexmono'],1):
 f=Path('fonts/'+name)
 weight=['','400','600','200 800','500'][i]
 css+='/* '+f.with_suffix('.txt').read_text()+' */\n@font-face{font-family:PV'+str(i)+';font-weight:'+weight+';src:url(data:font/ttf;base64,'+b64encode(f.with_suffix('.ttf').read_bytes()).decode()+') format("truetype")}\n'
rep('</style>',css+'</style>')
rep('Tree 04','Tree 05')
rep('function txt(str,x,y,h=16,col=fg,space=1.13,bold=.135){',"""const fontNames=['Original vector','Share Tech Mono','Chakra Petch','Oxanium','IBM Plex Mono']
const weights=[0,400,600,600,500]
const loaded=[true,false,false,false,false]
function txt(str,x,y,h=16,col=fg,space=1.13,bold=.135,face=prefs[5]){
 if(face&&loaded[face]&&str!=='[  ]'){
  const text=String(str).toUpperCase()
  c.save()
  c.font=weights[face]+' 100px PV'+face
  const height=c.measureText('H').actualBoundingBoxAscent
  const size=(h+1)*100/height
  c.font=weights[face]+' '+size+'px PV'+face
  c.textBaseline='alphabetic'
  c.letterSpacing=Math.max(0,h*(space-1.01))+'px'
  c.fillStyle=col
  c.fillText(text,x,y+h,Math.max(1,h*space*text.length))
  c.restore()
  return
 }
""")
rep("'Wrap list','Reset defaults'","'Wrap list','Font','Reset defaults'")
rep("['Off','On'],['Reset']","['Off','On'],fontNames,['Reset']")
rep('defaults=[0,0,1,1,1,0]','defaults=[0,0,1,1,1,0,0]')
rep('const state=()=>',"""const fontKey='poliview.terminal.font'
try{prefs[5]=Math.max(0,fontNames.indexOf(localStorage.getItem(fontKey)))}catch{}
function saveFont(){try{localStorage.setItem(fontKey,fontNames[prefs[5]])}catch{}}
const state=()=>""")
rep("if(i===5)prefs=defaults.slice();else prefs[i]=(prefs[i]+1)%v.opts.length","if(i===6)prefs=defaults.slice();else prefs[i]=(prefs[i]+1)%v.opts.length;if(i===5||i===6)saveFont()")
rep("if(sel){c.lineWidth=2;c.strokeStyle=ink;c.stroke()}","")
rep("it.opts.forEach((v,i)=>{if(i===prefs[s.i])tri(x,base+81+42*i);txt(v,x+30,base+74+42*i,15,i===prefs[s.i]?fg:dim)})","""it.opts.forEach((v,i)=>{
 const yy=base+57+40*i
 if(i===prefs[s.i])tri(x,yy+7)
 txt(v,x+30,yy,15,i===prefs[s.i]?fg:dim,1.13,.135,s.i===5?i:prefs[5])
 if(s.i===5)hit(x-5,yy-10,435,37,()=>{branch=-1;prefs[5]=i;saveFont();draw()})
 })""")
rep("'Restore the original settings.'","'Press OK to cycle through fonts.','Restore the original settings.'")
rep('art.onload=draw;',"""fontNames.slice(1).forEach((name,i)=>{
 const id=i+1
 document.fonts.load(weights[id]+' 24px PV'+id).then(faces=>{loaded[id]=faces.length>0;draw()})
})
art.onload=draw;""")
Path('archive/PoliView-Tree-v5.html').write_text(s)
