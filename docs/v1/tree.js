// Branch nodes own expansion state. Different branches can share a media record.
const leaf=v=>({name:v.name,v})
function folder(name,children,cover){
 const node={name,children,cover,open:false}
 for(const child of children)child.parent=node
 return node
}
const collection=(name,items)=>folder(name,items.map(leaf))
const catalogue=new Map()
for(const s of series){
 const label=s.name+' '+s.year
 if(!catalogue.has(label))catalogue.set(label,[])
 for(const v of s.eps)v.show=s.name+' S'+pad(s.season)
 const season=collection('Season '+s.season,s.eps)
 season.children.forEach(n=>n.name='Episode '+pad(n.v.ep))
 catalogue.get(label).push(season)
}
const shows=folder('Shows',Array.from(catalogue,([name,seasons])=>folder(name,seasons,seasons[0].children[0].v)))
const yt=new Set([...shorts,...videos])
const all=[...series.flatMap(s=>s.eps),...movies,...videos,...shorts]
const picks=[series[0].eps[23],videos[1],series[2].eps[3],videos[3],series[3].eps[2],shorts[1],movies[2],videos[2],series[4].eps[6],shorts[0],series[5].eps[3],videos[0]]
// Simulated progress for the initial Home screen.
const resume=[series[0].eps[12],videos[0],series[2].eps[4],series[4].eps[0],movies[0],series[5].eps[2],videos[2],series[3].eps[0],series[1].eps[1],movies[3],series[0].eps[21],shorts[1]]
resume.forEach((v,i)=>v.pos||=Math.floor(v.min*60*[.43,.2,.72,.15,.35,.59,.1,.81,.28,.63,.19,.53][i]))
const recent=collection('Continue Watching',resume)
const settingsNode=folder('Settings',pages.setup[2].map(({name},setting)=>({name,setting})))
const root=folder('Home',[recent,collection('Recommended',picks),shows,collection('Movies',movies),
 collection('YT Shorts',shorts),collection('YT Subscriptions',pages.subs[2]),
 folder('YT Playlists',[collection('Space science',videos),collection('Lunar missions',[videos[0],shorts[0],videos[1],shorts[2]])]),settingsNode])
let cursor=recent,first=0
// Closed nested folders stay highlighted among their siblings until opened.
const panel=()=>cursor.parent===root||cursor.open?cursor:cursor.parent
function syncRecent(){
 const keep=recent.children.filter(n=>n.v.pos&&!n.v.seen)
 for(const v of all)if(v.pos&&!v.seen&&!keep.some(n=>n.v===v))keep.push({...leaf(v),parent:recent})
 if(cursor.parent===recent&&!keep.includes(cursor))cursor=recent
 recent.children=keep
}
function rowsFor(parent=root,level=0,rows=[]){
 for(const node of parent.children){
  rows.push({node,level})
  if(node.open)rowsFor(node,level+1,rows)
 }
 return rows
}
function reveal(node){
 cursor=node
 for(let p=node.parent;p&&p!==root;p=p.parent)p.open=true
}
function changeSetting(i){
 const opts=pages.setup[2][i].opts
 if(i===5)return choose((prefs[5]+1)%(loaded[localId]?fontNames.length:localId))
 if(i===6)return loadLocal()
 if(i===7){prefs=defaults.slice();saveFont()}
 else prefs[i]=(prefs[i]+1)%opts.length
 draw()
}
function activate(){
 if(play){if(exitFocus)return back();paused=!paused}
 else if(cursor.children)cursor.open=!cursor.open
 else if(cursor.setting!==undefined)return changeSetting(cursor.setting)
 else{play=cursor.v;play.pos||=0;play.seen=false;paused=exitFocus=false}
 draw()
}
function back(){
 if(play){play=null;syncRecent()}
 else if(cursor.open)cursor.open=false
 else if(cursor.parent!==root)cursor=cursor.parent
 else cursor=recent
 draw()
}
function move(d,seek=false){
 if(play){
  if(seek)play.pos=Math.min(play.min*60-1,Math.max(0,play.pos+10*d))
  else exitFocus=!exitFocus
 }else{
  const rows=rowsFor(),i=rows.findIndex(r=>r.node===cursor)+d,n=rows.length
  cursor=rows[prefs[4]?(i+n)%n:Math.max(0,Math.min(n-1,i))].node
 }
 draw()
}
const keys={ArrowUp:()=>move(-1),ArrowDown:()=>move(1),ArrowLeft:()=>{},ArrowRight:()=>{},
 Enter:activate,' ':()=>{if(play)activate()},Escape:back,Backspace:back,
 Home:()=>{if(!play){cursor=recent;draw()}},End:()=>{if(!play){cursor=rowsFor().at(-1).node;draw()}},
 F2:()=>{if(!play){cursor=settingsNode;cursor.open=true;draw()}},
 f:()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen?.()}
function settingValue(i){
 if(i===6)return fontStatus||customName||'Load'
 if(i===7)return 'Reset'
 return pages.setup[2][i].opts[prefs[i]]
}
let gridGroup,firstRow=0,lastTile,lastClick=0
function clickTile(node,event){
 const now=performance.now()
 const again=lastTile===node&&cursor===node&&
  (event?.detail===2||(event?.pointerType==='touch'&&now-lastClick<400))
 lastClick=now;lastTile=again?null:node
 reveal(node)
 if(again)activate()
 else draw()
}
function gridStart(group,selected,cols,lines){
 if(group!==gridGroup){gridGroup=group;firstRow=0}
 const row=Math.floor(selected/cols)
 const end=Math.max(0,Math.ceil(group.children.length/cols)-lines)
 firstRow=Math.max(0,Math.min(end,row,Math.max(firstRow,row-lines+1)))
 return firstRow*cols
}
let marqueeNode,marqueeStart,framePending=false
function marqueeOffset(distance,elapsed){
 const travel=distance/0.045,half=travel+900
 const t=elapsed%(2*half)
 return Math.min(distance,Math.max(0,(Math.min(t,2*half-t)-450)*.045))
}
function gallery(){
 const now=performance.now()
 if(marqueeNode!==cursor){marqueeNode=cursor;marqueeStart=now}
 function titleLabel(text,a,b,size,color,width,active){
  const face=prefs[5]
  c.save()
  if(face)c.font=weights[face]+' '+size+'px PV'+face+',monospace'
  const measure=t=>face?c.measureText(t).width:t.length*size*.72*1.06
  const full=measure(text)
  if(full>width&&active){
   c.beginPath();c.rect(a,b-size*.62,width,size*1.24);c.clip()
   label(text,a-marqueeOffset(full-width,now-marqueeStart),b,size,color,full)
   if(!framePending&&typeof requestAnimationFrame==='function'){
    framePending=true
    requestAnimationFrame(()=>{framePending=false;if(!play)draw()})
   }
  }else{
   if(full>width){
    let n=Math.min(text.length,Math.ceil(text.length*width/full)+3)
    while(n&&measure(text.slice(0,n)+'...')>width)n--
    text=text.slice(0,n)+'...'
   }
   label(text,a,b,size,color,width)
  }
  c.restore()
 }
 const bg='#181213',gold=fg,orange=prefs[1]===2?'#cd723c':fg+'ab',hot=prefs[1]===2?'#fff440':fg
 const narrow=W<1020,p=narrow?14:32,bar=narrow?49:86,top=narrow?66:111
 const bottom=H-(narrow?15:54),side=narrow?Math.min(305,W*.42):Math.min(410,W*.27)
 const x=p+side+(narrow?12:32),width=W-p-x
 const fontScale=1+prefs[0]*.09
 function label(str,a,b,size,col,max,align='left'){
  str=String(str)
  const face=prefs[5]
  if(face===0){
   const h=Math.min(size*.72,max/(str.length*1.06))
   txt(str,a-(align==='center'?.5:align==='right'?1:0)*h*1.06*str.length,b-h/2,h,col,1.06)
   return
  }
  c.save();c.font=weights[face]+' '+size+'px PV'+face+',monospace'
  c.textBaseline='alphabetic';c.textAlign=align;c.fillStyle=col
  const metrics=c.measureText(str)
  b+=(metrics.actualBoundingBoxAscent-metrics.actualBoundingBoxDescent)/2
  c.fillText(str,a,b,Math.max(1,max));c.restore()
 }
 function box(a,b,w,h,color,l=2.5){c.lineWidth=l;c.strokeStyle=color;c.strokeRect(a,b,w,h)}
 rect(0,0,W,H,bg)
 label('POLIVIEWTV 2.2.0  © 2026 UNDEAD PIXEL',p,bar*.49,narrow?22:32,orange,W-2*p)
 stroke(p,bar,W-p,bar,orange,2.5)
 box(p,top,side,bottom-top,gold);box(x,top,width,bottom-top,gold)
 const rows=rowsFor(),index=rows.findIndex(r=>r.node===cursor)
 const rh=(narrow?34:31)*fontScale,indent=narrow?15:21
 const visible=Math.floor((bottom-top-20)/rh)
 // Keep the cursor in the middle 60% without recentering on every key.
 const edge=Math.ceil(visible*.2-.5)
 first=Math.min(first,index-edge)
 first=Math.max(first,index-visible+edge+1)
 first=Math.max(0,Math.min(first,rows.length-visible))
 const shown=rows.slice(first,first+visible)
 shown.forEach(({node,level},i)=>{
  const y=top+10+rh*(i+.5),a=p+9+indent*level,on=node===cursor
  const start=a+(narrow?17:20),right=p+side-10
  if(node.children){
   c.save();c.translate(a+7,y);if(node.open)c.rotate(Math.PI/2);tri(-6,0,gold);c.restore()
  }else{
   stroke(a,y-rh/2,a,y+(shown[i+1]?.level===level?rh/2:0),orange)
   stroke(a,y,start-1,y,orange)
  }
  if(on)rect(start-1,y-rh/2,right-start+1,rh,hot)
  const color=on?bg:gold,mark=node.v?.pos||node.v?.seen
  if(mark){c.fillStyle=color;c.beginPath();c.arc(right-10,y,4,0,Math.PI*2);c.fill()}
  const size=(narrow?21:25)*fontScale,avail=right-start-8-(mark?16:0)
  titleLabel(node.name.toUpperCase(),start+4,y,size,color,avail,on)
  hit(p+2,y-rh/2,side-4,rh,()=>{cursor=node;node.v?draw():activate()})
 })
 const group=panel(),list=group.children,selected=list.indexOf(cursor)
 const title=group.parent===root?group.name:group.parent.name+' / '+group.name
 const margin=narrow?12:29,gy=top+(narrow?50:60),gw=width-margin*2
 label(title.toUpperCase(),x+margin,top+(narrow?25:30),narrow?25:37,gold,gw-(digits?50:0))
 if(digits)label(digits,W-p-margin,top+26,25,hot,50,'right')
 if(!list.length)return label('NO ITEMS',x+margin,gy+24,21,orange,gw)
 const cols=Math.max(1,Math.round(gw/(narrow?330:318))),gap=narrow?14:20
 const cw=(gw-gap*(cols-1))/cols,area=bottom-gy-6
 const lines=Math.max(1,Math.floor(area/(cw*.49+36)))
 const pitch=Math.min(area/lines,cw*9/16+40),ch=pitch-36
 const page=gridStart(group,selected,cols,lines)
 list.slice(page,page+cols*lines).forEach((node,j)=>{
  const i=page+j,a=x+margin+j%cols*(cw+gap),b=gy+Math.floor(j/cols)*pitch
  const v=node.v||node.cover,setting=node.setting!==undefined
  if(v){
   frame(v,a,b,cw,ch)
   const fade=c.createLinearGradient(0,b+ch*.45,0,b+ch)
   fade.addColorStop(0,'#0000');fade.addColorStop(1,'#050202ef')
   rect(a,b+ch*.45,cw,ch*.55,fade)
   let overlay=node.children?node.name:v.ep?(group===recent||group===root.children[1]?v.show+' E'+pad(v.ep):'Episode '+pad(v.ep)):yt.has(v)?'YouTube':'Jellyfin'
   label(overlay.toUpperCase(),a+cw/2,b+ch-23,Math.min(26,cw*.093),gold,cw-16,'center')
   if(node.v&&v.pos){rect(a,b+ch-4,cw,4,'#41251b');rect(a,b+ch-4,cw*v.pos/(60*v.min),4,hot)}
  }else{
   rect(a,b,cw,ch,'#211813');box(a+1,b+1,cw-2,ch-2,orange,1.6)
   if(!setting){
    c.save();c.translate(a+cw/2,b+ch*.42);c.scale(ch/160,ch/160)
    c.lineWidth=4;c.strokeStyle=gold;c.beginPath()
    c.moveTo(-45,32);c.lineTo(-45,-32);c.lineTo(-12,-32);c.lineTo(-2,-21);c.lineTo(45,-21);c.lineTo(45,32);c.closePath();c.stroke()
    stroke(-45,-11,45,-11,gold,4);c.restore()
   }
   label((setting?settingValue(node.setting):node.name).toUpperCase(),a+cw/2,b+(setting?ch/2:ch-24),26,gold,cw-16,'center')
  }
  const caption=pad(i+1)+'. '+(node.v?.name||node.name),cap=Math.min(20,cw/14.5)
  const info=node.children?node.children.length+' items':node.v?node.v.min+'m':''
  const reserve=info.length*cap*.62+9
  titleLabel(caption,a,b+ch+16,cap,gold,cw-reserve,i===selected)
  label(info,a+cw,b+ch+16,cap,orange,reserve,'right')
  if(i===selected)box(a-2,b-2,cw+4,ch+4,hot,6)
  hit(a,b,cw,ch+26,event=>clickTile(node,event))
 })
}
