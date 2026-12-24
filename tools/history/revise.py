from pathlib import Path
s=Path('archive/PoliView-Terminal.html').read_text().replace("Terminal 02","Tree 03")
def change(a,b,t):
 global s
 i=s.index(a); j=s.index(b,i); s=s[:i]+t+s[j:]
change('function hit','function photo',"""let branch=-1
const memory=new Map()
function remember(){
 stack.forEach((v,i)=>memory.set(stack.slice(0,i+1).map(o=>o.id).join('/'),{...v}))
}
function jump(i){
 remember();stack.length=i+1;branch=-1;draw()
}
function hit(x,y,w,h,fn){buttons.push({x,y,w,h,fn})}
function tree(){
 const green=prefs[1]===0?'#8bfba6':fg
 const names={home:'PoliView',eps:'Season 01',seasons:'Beyond the reach'}
 const info={jelly:'Demo server',eps:episodes.length+' episodes   /   2024',shows:'',movies:movies.length+' titles'}
 stack.forEach(({id},i)=>{
  const name=names[id]||pages[id][0],y=50+32*i,x=61+i*46,on=branch===i
  const h=i?16:21, left=i?x+4:x+59, end=left+name.length*h*1.14
  if(i){
   stroke(x-33,y-19,x-33,y,fg,2.4);stroke(x-33,y,x-7,y,fg,2.4)
  }
  if(on){rect(left-7,y-14,end-left+15,28,green);tri(i?x-54:x-22,y)}
  c.save();if(on)c.shadowBlur=0
  txt(name,left,y-h/2,h,on?ink:green,1.14,i?.157:.19)
  c.restore()
  if(!i){
   txt('[  ]',x,y-9,18,green,.74)
   for(let dx of [22,33])rect(x+dx-3,y-3,6,6,green)
  }
  if(info[id])txt(info[id],end+19,y-6,12,fg)
  hit(x-6,y-15,Math.max(440,end-x+60),30,()=>jump(i))
 })
 txt(new Date().toTimeString().slice(0,5),1107,42,18)
 const sep=82+32*(stack.length-1)
 rule(sep);stroke(46,sep+6,1234,sep+6,dim,1.5)
 return sep+28
}
""")
change(' rule(32)',' s.start=Math',""" rule(636);rule(689)
 const top=tree(),rh=[36,43,50][prefs[0]],h=[14,16,19][prefs[0]],cap=Math.floor((626-top)/rh)
""")
s=s.replace('y=207+(j-s.start)*rh','y=top+(j-s.start)*rh').replace('sel=j===s.i','sel=branch<0&&j===s.i').replace('if(j===s.i)open();else{s.i=j;draw()}','if(branch<0&&j===s.i)open();else{branch=-1;s.i=j;draw()}')
s=s.replace("65,230,14","65,top+10,14").replace("let x=708,y=152,w=510,b=287","let x=708,y=Math.max(150,top+10),w=510,b=287").replace("txt(it.name,x,126,19)","let base=Math.max(126,top+6);txt(it.name,x,base,19)").replace('207+42*i','base+81+42*i').replace('200+42*i','base+74+42*i').replace('s.i],x,425','s.i],x,base+280')
change(" txt(it.ep?'Episode", " photo(it.img", """ if(top<120)txt(it.ep?'Episode '+pad(it.ep):it.min?'Preview':'Directory',x,116,12,dim)
""")
s=s.replace('scale(x,481,w,it)','scale(x,y+b+36,w,it)').replace('txt(it.name,x,475,17)','txt(it.name,x,y+b+30,17)').replace('x,538)','x,y+b+(hasTime?89:70),42)').replace('let action=setting','let action=branch>=0?"Open":setting')
change(' let s=state(),n=items().length','function open()',""" let s=state(),n=items().length,depth=stack.length
 let idx=(branch<0?depth+s.i:branch)+d
 if(prefs[4])idx=(idx+n+depth)%(n+depth)
 idx=Math.max(0,Math.min(depth+n-1,idx))
 branch=idx<depth?idx:-1
 if(branch<0)s.i=idx-depth
 draw()
}
function enter(id){
 remember()
 const key=stack.map(o=>o.id).concat(id).join('/')
 stack.push({...memory.get(key)||{id,i:id==='eps'?Math.max(0,episodes.findIndex(e=>!e.seen)):0,start:0}})
 branch=-1;draw()
}
""")
s=s.replace(' let v=item(),i=state().i',' if(branch>=0)return jump(branch)\n let v=item(),i=state().i')
change('function home()', 'function settings()',"""function home(){play=null;jump(0)}
function back(){
 if(play){play=null;draw()}
 else if(branch>=0){branch=-1;draw()}
 else if(stack.length>1)jump(stack.length-2)
 else{state().i=0;draw()}
}
""")
s=s.replace("End:()=>move(items().length-state().i-1)","End:()=>{if(!play&&items().length){branch=-1;state().i=items().length-1;draw()}}")
s=s.replace('if(!n)txt','if(!n)txt').replace('draw()\n}\nfunction enter', 'draw()\n}\nfunction enter')
s=s.replace('function open()', 'function activate()').replace('open()', 'activate()').replace('action,open]', 'action,activate]').replace('720,open)','720,activate)').replace('Enter:open,','Enter:activate,').replace("' ':open,","' ':activate,")
Path('archive/PoliView-Tree.html').write_text(s)
s=s.replace('defaults=[0,0,1,1,0,0]','defaults=[0,0,1,1,1,0]').replace('let branch=-1','let branch=-1,lastRoute=stack.map(v=>({...v})),exitFocus=false,prior=2')
s=s.replace('remember();stack.length=i+1;','if(i===0&&stack.length>1)lastRoute=stack.map(v=>({...v}));remember();stack.length=i+1;')
s=s.replace('x+59','x+70').replace('x-33','x-25')
s=s.replace('items=()=>pages[state().id][2]','items=()=>[...pages[state().id][2],{name:"Go back",up:true}]')
s=s.replace('let s=state(),[title,subtitle,rows]=pages[s.id],n=rows.length','let s=state(),rows=items(),n=rows.length-1').replace('s.i=Math.min(s.i,Math.max(0,n-1))','s.i=Math.min(s.i,n);if(s.i<n)s.last=s.i')
s=s.replace('cap=Math.floor((626-top)/rh)','cap=Math.floor((626-top)/rh)-1')
change(' s.start=Math',' if(sel){rect',""" const anchor=s.i<n?s.i:(s.last||0)
 s.start=Math.max(0,Math.min(s.start,n-cap,anchor));if(anchor>=s.start+cap)s.start=anchor-cap+1
 const visible=rows.map((v,j)=>j).filter(j=>j===n||(j>=s.start&&j<s.start+cap))
 for(let j of visible){
 let r=rows[j],y=r.up?620-rh:top+(j-s.start)*rh,mid=y+rh/2,sel=branch<0&&j===s.i,col=sel?ink:r.up?dim:fg
 if(r.up)stroke(60,y-3,646,y-3,line)
""")
s=s.replace("txt(pad(r.ep||j+1)","txt(r.up?'<':pad(r.ep||j+1)").replace('let meta=r.opts','let meta=r.up?"":r.opts')
s=s.replace('if(it){\n let x=708,y=Math.max(150,top+10),w=510,b=287','''if(it?.up&&branch<0){
 txt('Return to',721,top+33,13,dim)
 const dest=stack.length>1?stack.at(-2):lastRoute.at(-1)
 txt(dest.id==='eps'?'Season 01':pages[dest.id][0],721,top+72,18)
 }else if(it&&!it.up){
 let y=Math.max(150,top+10),b=Math.min(287,478-y),w=Math.round(b*16/9),x=963-w/2''')
s=s.replace('x+i*17','x+i*w/30').replace('x,y+b+(hasTime?89:70),42','708,y+b+(hasTime?80:66),41')
s=s.replace('let action=branch>=0?"Open":setting','let action=branch>=0?"Open":it.up?"Go back":setting')
s=s.replace("txt(pad(n?s.i+1:0)+' / '+pad(n),1100,656,13)","txt(branch>=0?'Level '+pad(branch):it.up?'Return':pad(s.i+1)+' / '+pad(n),1100,656,13)")
s=s.replace("[330,614,889,1065]","[330,614,889,1065]").replace("[646,'Esc',stack.length===1?'Home':'Back',back]","[646,'','',home]").replace("if(!key){for","if(x===646){txt('Home',700,656,13);hit(616,640,270,46,home);continue} if(!key){for")
s=s.replace("if(!v)return back()", """if(!v||v.up){
 state().i=state().last||0
 if(stack.length===1){stack=lastRoute.map(o=>({...o}));branch=-1;draw()}
 else back()
 return
 }""")
s=s.replace('function back(){','function back(){\n if(!play&&state().i===items().length-1)state().i=state().last||0')
s=s.replace("txt(paused?'OK  Play':'OK  Pause',535,672,13);txt('Esc  Back',1090,672,13)","""if(exitFocus)rect(1052,662,165,34,fg);else rect(503,662,170,34,fg)
 txt(paused?'OK  Play':'OK  Pause',520,672,13,exitFocus?fg:ink);txt('Go Back',1085,672,13,exitFocus?ink:fg)""")
s=s.replace('if(play){paused=!paused;draw();return}', 'if(play){if(exitFocus)return back();paused=!paused;draw();return}').replace('else{play=v;', 'else{exitFocus=false;play=v;')
s=s.replace('function move(d){\n if(play){play.pos=', 'function move(d,seek=false){\n if(play&&!seek){exitFocus=!exitFocus;draw();return}\n if(play){play.pos=').replace('play?move(-1):back()', 'play?move(-1,true):back()').replace('play?move(1):activate()', 'play?move(1,true):activate()')
s=s.replace('hit(0,0,1280,720,activate)','hit(0,0,1280,720,()=>{exitFocus=false;activate()})')
s=s.replace('let base=Math.max(126,top+6)','let base=Math.max(126,top+6)').replace('base+280','base+255')
s=s.replace('if(branch>=0)return jump(branch)','if(branch>=0){if(item()?.up)state().i=state().last||0;return jump(branch)}')
s=s.replace("if(branch<0&&j===s.i)activate()","if(r.up){branch=-1;s.i=j;activate()}else if(branch<0&&j===s.i)activate()")
s=s.replace('if(!n)txt','if(!n)txt').replace('exitFocus=false,prior=2','exitFocus=false')
Path('archive/PoliView-Tree.html').write_text(s)
