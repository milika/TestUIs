from pathlib import Path
import base64
s=Path('archive/PoliView-Tree-v8.html').read_text()
def r(a,b):
 global s
 assert a in s,a
 s=s.replace(a,b)
def span(a,b,t):
 global s
 i=s.index(a);j=s.index(b,i);s=s[:i]+t+s[j:]
r('Tree 08','Cinematic 09')
r('poliview.terminal.font','poliview.cinematic.font')
r('0,0,1,1,1,11,0,0','0,1,1,1,1,9,0,0')
r("||'Vector Waves'","||'VCR OSD Mono'")
r("const green=prefs[1]===0?'#8bfba6':fg","const green=fg")
r("eps:episodes.length+' episodes   /   2024'","eps:episodes.length+' episodes'")
r('y=50+32*i,x=61+i*46','y=41+32*i,x=33+i*34')
r('const h=i?16:21, left=i?x+4:x+70, end=left+name.length*h*1.14','const h=i?17:19, left=i?x+16:x+64, end=left+name.length*h*1.06')
r('x-25,y-19,x-25,y','x-12,y-17,x-12,y')
r('x-25,y,x-7,y','x-12,y,x+6,y')
r('i?x-54:x-22','i?x-34:x-20')
r("1.14,i?.157","1.06,i?.157")
r("end+19,y-6,12","end+7,y-7,14")
r("1107,42,18","1150,30,18")
span(' const sep=82',' if(!art.naturalWidth',""" return 92+32*(stack.length-1)
}
const hero=new Image()
function photo(i,x,y,w,h){
 if(i===2&&hero.naturalWidth){c.save();c.shadowBlur=0;c.drawImage(hero,x,y,w,h);c.restore();return}
""")
r('function draw(){',"""function backdrop(i,setting){
 c.save();c.shadowBlur=0
 photo(i,0,0,1280,720)
 const wash=c.createLinearGradient(0,0,850,0)
 const clean=i===2
 wash.addColorStop(0,clean?'#01090866':'#010908ed')
 wash.addColorStop(.45,clean?'#01090854':'#010908bd')
 wash.addColorStop(.84,'#01090800')
 rect(0,0,1280,720,wash)
 const floor=c.createLinearGradient(0,460,0,720)
 floor.addColorStop(0,'#03060800');floor.addColorStop(.7,'#03060880');floor.addColorStop(1,'#030608b5')
 rect(0,460,1280,260,floor)
 if(setting)rect(0,0,1280,720,'#010a0add')
 c.restore()
}
let details=false
function caption(v){
 const white='#fffaf0',x=579,w=665
 c.save();c.shadowColor='#000';c.shadowBlur=12
 const title=v.name.toUpperCase(),step=Math.min(56,(w-20)/title.length),size=Math.min(34,step*.8)
 const y=details?477:570
 if(details){
 const shade=c.createLinearGradient(490,0,760,0);shade.addColorStop(0,'#00000000');shade.addColorStop(1,'#03090ae0')
 rect(490,441,790,221,shade)
 paragraph(v.desc||'No description',x,533,47)
 }
 const offset=x+w/2-(title.length-1)*step/2
 Array.from(title).forEach((a,j)=>txt(a,offset+j*step-size*.51,y,size,white,1.05,.15,6))
 if(v.min){
 const fraction=v.seen?1:(v.pos||0)/(60*v.min)
 txt(v.seen?'Watched':v.pos?'Resume '+time(v.pos):'Play',x,625,15,white)
 txt(time(v.min*60),w+x-82,625,15,white)
 stroke(x,655,x+w,655,white,1.3)
 for(let k=0;k<38;k++){
 let left=x+k*w/38
 if(k<Math.round(38*fraction))rect(left,651,w/38-2,8,white)
 else stroke(left,651,left,659,white,1.5)
 }
 stroke(x+w,651,x+w,659,white,1.5)
 }else paragraph(v.desc||'',x,626,46)
 c.restore()
}
function draw(){""")
r("'#a0ffa1'","'#bdffad'")
r("dim=fg+'ac'","dim=fg+'dd'")
r('[0,.5,1]','[0,.32,.85]')
r(" rule(636);rule(689)"," backdrop(it.img??rows[s.last]?.img??2,setting)")
r('rh=[36,43,50]','rh=[37,43,50]')
r('h=[14,16,19]','h=[17,19,21]')
r('Math.floor((626-top)/rh)-1','Math.floor((585-top)/rh)-1')
r('y=r.up?620-rh','y=r.up?582-rh')
span(' if(r.up)stroke',' if(!n)txt',""" const width=setting?612:[390,437,470][prefs[0]]
 if(sel)rect(26,y+2,width,rh-4,fg)
 c.save();if(sel)c.shadowBlur=0
 if(r.seen){stroke(34,mid,39,mid+5,col,2.7);stroke(39,mid+5,49,mid-6,col,2.7)}
 else if(r.pos){c.beginPath();c.arc(41,mid,6,0,Math.PI*2);c.fillStyle=amber;c.fill()}
 txt(r.up?'<':pad(j+1),65,mid-h/2,h,col,1.01)
 const meta=r.opts?r.opts[prefs[j]]:''
 const avail=width-99-meta.length*12
 txt(r.name,121,mid-h/2,Math.min(h,avail/r.name.length/1.04),col,1.04,sel?.18:.14)
 if(meta)txt(meta,26+width-16-meta.length*12,mid-5.5,11,sel?ink:dim,1.09)
 c.restore()
 hit(25,y,width+5,rh,()=>{if(r.up){branch=-1;s.i=j;activate()}else if(branch<0&&j===s.i)activate();else{branch=-1;s.i=j;draw()}})
 }
""")
span(" txt('Return to'"," }else if(it&&!it.up)", """ const dest=stack.length>1?stack.at(-2):lastRoute.at(-1)
 caption({name:'Go back',desc:'Return to '+(dest.id==='eps'?'Season 01':pages[dest.id][0])})
""")
span(' if(top<120)txt',' let action=branch',""" caption(it)
 }}
""")
r(' for(let xx of [330,1065])stroke(xx,648,xx,677,dim)',' c.save();c.translate(0,25)')
r("[71,'','Select',null],[374,'OK'","[42,'','Select',null],[224,'OK'")
r('hit(X-21,637','hit(X-21,662')
r('hit(x-13,637','hit(x-13,662')
r('1100,656,13)','1139,656,13);c.restore()')
r("const keys={ArrowUp:", "const keys={i:()=>{if(!play){details=!details;draw()}},ArrowUp:")
r("art.onload=draw;", "hero.onload=draw;hero.src='data:image/png;base64,"+base64.b64encode(Path('concepts/09-cinematic-background.png').read_bytes()).decode()+"';art.onload=draw;")
Path('docs/index.html').write_text(s)
r('rh=[37,43,50]','rh=[36,43,50]')
r("[224,'OK'","[251,'OK'")
r("photo(play.img,0,0,1280,720);rect(0,540,1280,180,'#030a0be8')","""photo(play.img,0,0,1280,720)
 const shade=c.createLinearGradient(0,410,0,720)
 shade.addColorStop(0,'#02060500');shade.addColorStop(1,'#020605fa')
 rect(0,410,1280,310,shade)
 const sky=c.createLinearGradient(0,0,0,105)
 sky.addColorStop(0,'#01050892');sky.addColorStop(1,'#01050800')
 rect(0,0,1280,105,sky)""")
r("txt(play.name,55,565,18);txt('Demo',990,568,12,dim);txt(new Date().toTimeString().slice(0,5),1125,565,18);scale(55,623,1170,play)","""txt(play.name,55,535,25,'#fffaf0',1.17,.15,6)
 txt('Demo',55,30,14,dim);txt(new Date().toTimeString().slice(0,5),1150,30,18);scale(55,598,1170,play)""")
r("txt(new Date().toTimeString().slice(0,5),1150,30,18)","txt(new Date().toTimeString().slice(0,5),1150,30,18)")
r("if(details){","if(details&&v.min){")
r("const y=details?477:570","const y=details&&v.min?477:570")
r("if(top<120)", "if(top<120)") if 'if(top<120)' in s else None
r("Type a menu number to open it.","Type a menu number to open it. I toggles the synopsis.")
Path('docs/index.html').write_text(s)
