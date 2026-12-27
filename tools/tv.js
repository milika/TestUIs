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
// Channel names for the sample catalogue.
const channels=['Lunar Workshop','Field Notes','Deep Sky Lab','Orbital Science','Field Notes','Lunar Workshop','Deep Sky Lab']
;[...videos,...shorts].forEach((v,i)=>v.channel=channels[i])
// Append the fourth preset to keep saved layout indices stable.
pages.setup[2][0].opts.push('Ultra Compact')
const all=[...series.flatMap(s=>s.eps),...movies,...videos,...shorts]
const picks=[series[0].eps[23],videos[1],series[2].eps[3],videos[3],series[3].eps[2],shorts[1],movies[2],videos[2],series[4].eps[6],shorts[0],series[5].eps[3],videos[0]]
// Simulated progress for the initial Home screen.
const resume=[series[0].eps[12],videos[0],series[2].eps[4],series[4].eps[0],movies[0],series[5].eps[2],videos[2],series[3].eps[0],series[1].eps[1],movies[3],series[0].eps[21],shorts[1]]
resume.forEach((v,i)=>v.pos||=Math.floor(v.min*60*[.43,.2,.72,.15,.35,.59,.1,.81,.28,.63,.19,.53][i]))
const recent=collection('Continue Watching',resume)
const settingsNode=folder('Settings',[0,2,4,5,6,7].map(setting=>({name:pages.setup[2][setting].name,setting})))
const root=folder('Home',[recent,collection('Recommended',picks),shows,collection('Movies',movies),
 collection('YT Shorts',shorts),collection('YT Subscriptions',pages.subs[2]),
 folder('YT Playlists',[collection('Space science',videos),collection('Lunar missions',[videos[0],shorts[0],videos[1],shorts[2]])]),settingsNode])
const recommended=root.children[1],batchSize=24
const extras=series.flatMap(s=>s.eps).filter(v=>!resume.includes(v))
const mixed=extras.flatMap((v,i)=>[v,[...videos,...shorts][i%yt.size]])
function appendBatch(group){
 const more=group.children.pop()
 const pool=group===recent?extras:mixed
 const added=Array.from({length:batchSize},(_,i)=>{
  const index=group.batches*batchSize+i
  const source=pool[index%pool.length]
  const v=group===recent?{...source,seen:false,pos:Math.floor(source.min*60*(.1+(index*17%80)/100))}:source
  return {...leaf(v),parent:group,sample:index}
 })
 group.batches++
 group.children.push(...added,more)
 return added[0]
}
for(const group of [recent,recommended]){
 group.batches=0
 group.children.push({name:'Load More',more:true,parent:group})
 appendBatch(group)
}
let cursor=recent,first=0
// Only ancestors of the focused row are expanded. Folder memory survives closing.
const panel=()=>cursor.parent===root?cursor:cursor.parent
function enterFolder(node){
 if(!node.children.length)return
 reveal(node.children.includes(node.last)?node.last:node.children[0])
}
function syncRecent(){
 const more=recent.children.at(-1)
 const keep=recent.children.filter(n=>n.v?.pos&&!n.v.seen)
 for(const v of all)if(v.pos&&!v.seen&&!keep.some(n=>n.v===v))keep.push({...leaf(v),parent:recent})
 if(cursor.parent===recent&&cursor!==more&&!keep.includes(cursor))reveal(recent)
 keep.push(more)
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
 const changedLevel=cursor.parent!==node.parent
 if(changedLevel){
  for(let p=cursor.parent;p!==root;p=p.parent)p.open=false
 }
 cursor=node
 for(let n=node;n.parent&&n.parent!==root;n=n.parent){
  n.parent.open=true
  n.parent.last=n
 }
 if(changedLevel){
  const i=rowsFor().findIndex(r=>r.node===node)
  first=Math.max(0,i-(node.parent.slot??Math.floor(scrollCapacity*.35)))
 }
}
function changeSetting(i){
 const opts=pages.setup[2][i].opts
 if(i===5)return choose((prefs[5]+1)%(loaded[localId]?fontNames.length:localId))
 if(i===6)return loadLocal()
 if(i===7){prefs=defaults.slice();saveFont()}
 else prefs[i]=(prefs[i]+1)%opts.length
 draw()
}
let controlsUntil=0,trackMenu=false,trackIndex=0,subtitles=false,audioDescription=false
const isBack=k=>['Escape','Backspace','BrowserBack','GoBack','Back'].includes(k)
// One spacing unit: 24 physical CSS pixels on a 1920-pixel-wide canvas.
const gapUnit=()=>W/80
const safe=()=>1/80
const showControls=()=>{controlsUntil=performance.now()+4000}
function activate(){
 wake()
 if(play){
  if(trackMenu){
   if(trackIndex)subtitles=!subtitles
   else audioDescription=!audioDescription
  }else{paused=!paused;showControls()}
 }else if(cursor.more)reveal(appendBatch(cursor.parent))
 else if(cursor.children)enterFolder(cursor)
 else if(cursor.setting!==undefined)return changeSetting(cursor.setting)
 else{play=cursor.v;play.pos||=0;play.seen=false;paused=trackMenu=false;showControls()}
 draw()
}
function back(){
 if(play){
  if(trackMenu){trackMenu=false;showControls()}
  else if(controlsUntil>performance.now())controlsUntil=0
  else{play=null;syncRecent()}
 }else if(cursor.parent!==root)reveal(cursor.parent)
 else if(cursor!==recent)reveal(recent)
 else return false
 draw();return true
}
function move(d,seek=false,step=1){
 if(play){
  if(trackMenu)trackIndex=1-trackIndex
  else if(seek){play.pos=Math.min(play.min*60-1,Math.max(0,play.pos+10*d*step));showControls()}
  else if(d>0){trackIndex=0;trackMenu=true}
  else showControls()
 }else{
  if(seek)return
  const rows=cursor.parent.children,i=rows.indexOf(cursor)+d,n=rows.length
  reveal(rows[prefs[4]?(i+n)%n:Math.max(0,Math.min(n-1,i))])
 }
 draw()
}
function home(){play=null;trackMenu=false;syncRecent();reveal(recent);draw()}
const keys={ArrowUp:()=>move(-1),ArrowDown:()=>move(1),ArrowLeft:()=>play?move(-1,true):back(),ArrowRight:()=>play?move(1,true):activate(),
 Enter:activate,' ':()=>{if(play)activate()},Escape:back,Backspace:back,Home:home,
 End:()=>{if(!play){reveal(cursor.parent.children.at(-1));draw()}},
 F2:()=>{if(!play){enterFolder(settingsNode);draw()}},
 f:()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen?.()}
const repeatDelay=ms=>ms>1900?55:ms>900?95:160
let pressed='',repeatId,pressedAt=0
function release(){clearTimeout(repeatId);pressed=''}
addEventListener('keyup',e=>{if(e.key===pressed||isBack(e.key))release()})
window.addEventListener('blur',release)
function remoteKey(e){
 if(e.ctrlKey||e.altKey||e.metaKey)return
 const k=e.key
 if(!play&&[5,6].includes(cursor.setting)&&k.toLowerCase()==='l'&&!e.repeat){loadLocal();return}
 if(!play&&/^[0-9]$/.test(k)){e.preventDefault();if(!e.repeat)number(k);return}
 if(isBack(k)||(!play&&k==='ArrowLeft')){
  if(!e.repeat){
   release();cancelNumber()
   if(!back())return
   pressed=k;repeatId=setTimeout(home,800)
  }
  e.preventDefault();return
 }
 const key=({Select:'Enter',Accept:'Enter',MediaRewind:'ArrowLeft',MediaFastForward:'ArrowRight'})[k]||k
 if(play&&['MediaPlayPause','MediaPause','MediaPlay','MediaStop'].includes(k)){
  e.preventDefault();if(e.repeat)return
  if(k==='MediaStop'){controlsUntil=0;trackMenu=false;return back()}
  trackMenu=false;paused=k==='MediaPlayPause'?!paused:k==='MediaPause';showControls();draw();return
 }
 if(!Object.hasOwn(keys,key))return
 e.preventDefault();if(e.repeat)return
 release()
 if(!play&&key==='ArrowRight')return digits?commitNumber(true):activate()
 if(digits&&key==='Enter')return commitNumber(true)
 cancelNumber();keys[key]()
 if(!key.startsWith('Arrow')||trackMenu||(play&&key==='ArrowUp')||(!play&&['ArrowLeft','ArrowRight'].includes(key)))return
 pressed=k;pressedAt=performance.now()
 const seeking=play&&(key==='ArrowLeft'||key==='ArrowRight')
 const repeat=()=>{
  if(pressed!==k||trackMenu)return
  const ms=performance.now()-pressedAt
  if(seeking){if(!play)return;move(key==='ArrowLeft'?-1:1,true,ms>2000?6:ms>1000?3:1)}
  else keys[key]()
  repeatId=setTimeout(repeat,seeking?220:repeatDelay(ms))
 }
 repeatId=setTimeout(repeat,420)
}
function playerOverlay(){
 lastMinute=-1
 const inset=Math.ceil(W*safe()),base=H-H*safe()-60
 hit(0,0,W,H,activate)
 if(!trackMenu&&performance.now()>=controlsUntil)return
 rect(0,0,W,H,'#18121266')
 rect(inset,base-72,W-2*inset,130,'#181212f0')
 txt(new Date().toTimeString().slice(0,5),W-inset-119,H*safe()+8,19)
 txt(paused?'Paused':'Playing',inset,H*safe()+8,18)
 txt(play.name,inset+18,base-51,Math.min(22,(W-2*inset-42)/play.name.length/1.16),fg)
 scale(inset+18,base,W-2*inset-36,play)
 if(trackMenu){
  const x=W/2-245,y=H/2-90
  rect(x,y,490,178,'#181212')
  txt('Audio / subtitles   Demo',x+16,y+16,16)
  ;['Audio   '+(audioDescription?'Description':'Original'),'Subtitles   '+(subtitles?'English':'Off')].forEach((t,i)=>{
   const b=y+53+i*54
   if(i===trackIndex)rect(x+10,b,470,46,fg)
   txt(t,x+20,b+13,18,i===trackIndex?ink:fg)
   hit(x+10,b,470,46,()=>{trackIndex=i;activate()})
  })
  buttons.push(buttons.shift())
 }
}
let lastMinute=-1,lastInput=performance.now(),dimmed=false
function wake(){
 lastInput=performance.now()
 if(dimmed){document.querySelector('main').style.opacity='1';dimmed=false;draw()}
}
for(const type of ['keydown','pointerdown','wheel','focus'])window.addEventListener(type,wake)

function tick(){
 if((!play||paused)&&!dimmed&&performance.now()-lastInput>180000){
  dimmed=true;document.querySelector('main').style.opacity='.42'
 }
 if(play&&!paused)wake()
 if(play){
  if(!paused&&++play.pos>=play.min*60){play.seen=true;play.pos=0;play=null;trackMenu=false;syncRecent();draw()}
  else if(trackMenu||performance.now()<controlsUntil+1100)draw()
 }else if(lastMinute!==new Date().getMinutes()||(!dimmed&&panel()===settingsNode&&prefs[2]))draw()
}
const tvKey='poliview.tv.v2'
function storeTV(){
 try{
  const levels=[],paths=new Map()
  function visit(n,path){
   paths.set(n,path)
   if(n.children)levels.push([path,n.children.indexOf(n.last),n.gridRow||0,n.slot])
   n.children?.forEach((child,i)=>visit(child,[...path,i]))
  }
  visit(root,[])
  localStorage.setItem(tvKey,JSON.stringify({layoutVersion:2,prefs,levels,batches:[recent.batches,recommended.batches],samples:recent.children.filter(n=>n.sample!==undefined).map(n=>[n.sample,n.v.pos]),focus:paths.get(cursor),progress:all.map(v=>[v.pos||0,!!v.seen])}))
 }catch{}
}
function restoreTV(){
 try{
  const data=JSON.parse(localStorage.getItem(tvKey))
  if(!data)return
  const get=path=>path.reduce((n,i)=>n?.children?.[i],root)
  data.progress.forEach(([pos,seen],i)=>Object.assign(all[i],{pos,seen}))
  ;[recent,recommended].forEach((group,i)=>{
   const count=data.batches?.[i]||1
   while(group.batches<count)appendBatch(group)
  })
  if(data.samples){
   const progress=new Map(data.samples)
   for(const n of recent.children)if(n.sample!==undefined)n.v.pos=progress.get(n.sample)||0
  }
  syncRecent()
  for(const [path,index,row,slot] of data.levels||[]){
   const folder=get(path)
   if(folder?.children)Object.assign(folder,{last:folder.children[index],gridRow:row,slot})
  }
  const focus=(data.layoutVersion!==2&&data.focus?.[0]===root.children.indexOf(settingsNode)?settingsNode:get(data.focus))||recent
  reveal(focus)
  prefs=prefs.map((v,i)=>i===5?v:data.prefs[i]??v)
 }catch{}
}
window.addEventListener('pagehide',storeTV)
let announced='',visibleRows=[],scrollCapacity=0
restoreTV()
function treeWindow(rows,count){
 const index=rows.findIndex(r=>r.node===cursor)
 const edge=Math.ceil(count*.2-.5)
 // Pin the path of the first visible row, including a previous expanded
 // sibling when the viewport starts partway through its children.
 const pinned=i=>{
  const path=[]
  for(let n=rows[i].node.parent;n!==root;n=n.parent)path.unshift(rows.findIndex(r=>r.node===n))
  return path
 }
 first=Math.max(0,Math.min(first,index-edge))
 while(first<index&&index-first+pinned(first).length>=count-edge)first++
 while(first>0&&rows.length-first+pinned(first).length<count)first--
 const path=pinned(first).map(k=>rows[k])
 visibleRows=path.concat(rows.slice(first,first+count-path.length))
 cursor.parent.slot=index-first
 scrollCapacity=count
 return visibleRows
}
const descriptions=[
 'A naval investigative team in Washington follows cases involving the U.S. Navy and Marine Corps.',
 'An undercover unit tackles high-risk operations across Los Angeles.',
 'A new team takes on naval investigations in New York City.',
 'A young Leroy Jethro Gibbs joins a field office at Camp Pendleton in 1991.',
 'American and Australian investigators work together on naval cases in Sydney.'
]
let moving=[],lastPaint=0
function animateLabels(t){
 framePending=false
 if(play||!moving.length||dimmed)return
 if(t-lastPaint>32){lastPaint=t;moving.forEach(paint=>paint(t));updateCRT()}
 framePending=true;requestAnimationFrame(animateLabels)
}
function settingValue(i){
 if(i===6)return fontStatus||customName||'Load'
 if(i===7)return 'Reset'
 return pages.setup[2][i].opts[prefs[i]]
}
let visibleTileCount=0,firstRow=0,lastTile,lastClick=0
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
 firstRow=group.gridRow||0
 const row=Math.floor(selected/cols)
 const end=Math.max(0,Math.ceil(group.children.length/cols)-lines)
 firstRow=Math.min(firstRow,end)
 if(selected>=0){
  firstRow=Math.max(0,Math.min(end,row,Math.max(firstRow,row-lines+1)))
  group.gridRow=firstRow
 }
 return firstRow*cols
}
let marqueeNode,marqueeStart,framePending=false
function marqueeOffset(distance,elapsed){
 const travel=distance/0.045,half=travel+900
 const t=elapsed%(2*half)
 return Math.min(distance,Math.max(0,(Math.min(t,2*half-t)-450)*.045))
}
// Match the taller VCR HD capitals to the existing TV row height.
function galleryFont(face,size){
 const px=fontNames[face]==='VCR HD Vector'?size*.79:size
 return weights[face]+' '+px+'px PV'+face+',monospace'
}
// SVGs are embedded in the generated page to work offline as well as on Pages.
const logos={}
function initLogos(sources){
 for(const [name,src] of Object.entries(sources)){
  const img=logos[name]=new Image()
  img.onload=draw;img.src=src
 }
}
function drawLogo(name,x,y,w,h){
 const img=logos[name]
 if(!img?.naturalWidth)return
 const k=Math.min(w/img.width,h/img.height),iw=img.width*k,ih=img.height*k
 c.drawImage(img,x+(w-iw)/2,y+(h-ih)/2,iw,ih)
}
function sourceMark(a,b,size,youtube,g){
 const width=size*(youtube?1.45:1)
 drawLogo(youtube?'youtube':'jellyfin',a,b,width,size)
}
let crt
function updateCRT(){
 if(typeof createTrinity!=='function')return
 if(prefs[2]&&!crt)crt=createTrinity(screenEl,document.querySelector('main'))
 crt?.render(prefs[2])
}
// Canvas backing pixels exclude the separate touch remote. The pane also excludes the tree.
function displayInfo(w,h){
 const pct=n=>Number((100*n).toFixed(1))+'%'
 const aspect=(w/h)/(16/9)
 return [w+' x '+h+' PX', 'SCALE '+pct(Math.min(w/1920,h/1080))+' OF 1080P', 'ASPECT '+pct(aspect)+' OF 16:9']
}
function gallery(){
 moving=[]
 const now=performance.now()
 if(marqueeNode!==cursor){marqueeNode=cursor;marqueeStart=now}
 function titleLabel(text,a,b,size,color,width,active,restore=null){
  const face=prefs[5]
  c.save()
  if(face)c.font=galleryFont(face,size)
  const measure=t=>face?c.measureText(t).width:t.length*size*.72*1.06
  const full=measure(text)
  if(full>width&&active){
   const paint=t=>{
    c.save();c.beginPath();c.rect(a,b-size*.55,width,size*1.1);c.clip()
    if(restore)restore()
    else rect(a,b-size*.56,width,size*1.12,color===bg?hot:bg)
    label(text,a-marqueeOffset(full-width,t-marqueeStart),b,size,color,Infinity)
    c.restore()
   }
   moving.push(paint);paint(now)
   if(!framePending&&typeof requestAnimationFrame==='function'){
    framePending=true;requestAnimationFrame(animateLabels)
   }
  }else{
   if(full>width){
    let n=Math.min(text.length,Math.ceil(text.length*width/full)+3)
    const dots=face?'…':'...'
    while(n&&measure(text.slice(0,n)+dots)>width)n--
    text=text.slice(0,n).trimEnd()+dots
   }
   const offset=restore?(width-measure(text))/2:0
   label(text,a+offset,b,size,color,restore?Infinity:width)
  }
  c.restore()
 }
 const bg='#181212',gold=fg,orange='#D36123',hot='#FFFF30'
 const narrow=W<1020,g=gapUnit(),p=g
 const fontScale=[.86,1,1.16,.72][prefs[0]]
 const headerSize=narrow?23:30
 const headerH=Math.max(2*g,headerSize*1.2),bar=p+headerH+g,top=bar+g
 const bottom=H-g,side=(W-3*g)*(narrow?.41:.27)
 const x=p+side+g,width=W-p-x
 const group=panel(),list=group.children,selected=list.indexOf(cursor)
 const title=group.parent===root?(selected>=0?group.name:'Home'):group.parent.name+' / '+group.name
 const clock=new Date().toTimeString().slice(0,5)
 lastMinute=new Date().getMinutes()
 const status=play?play.name:cursor.name+(cursor.children?(cursor.open?', expanded':', collapsed'):cursor.setting!==undefined?', '+settingValue(cursor.setting):cursor.more?'':', '+cursor.v.name)
 if(announced!==status){announced=status;const el=document.querySelector('#announcement');if(el)el.textContent=status}
 function label(str,a,b,size,col,max,align='left'){
  str=String(str)
  const face=prefs[5]
  if(face===0){
   const h=Math.min(size*.72,max/(str.length*1.06))
   txt(str,a-(align==='center'?.5:align==='right'?1:0)*h*1.06*str.length,b-h/2,h,col,1.06)
   return
  }
  c.save();c.font=galleryFont(face,size)
  c.textBaseline='alphabetic';c.textAlign=align;c.fillStyle=col
  const metrics=c.measureText(str)
  b+=(metrics.actualBoundingBoxAscent-metrics.actualBoundingBoxDescent)/2
  if(Number.isFinite(max))c.fillText(str,a,b,Math.max(1,max))
  else c.fillText(str,a,b)
  c.restore()
 }
 function box(a,b,w,h,color,l=2.5){c.lineWidth=l;c.strokeStyle=color;c.strokeRect(a,b,w,h)}
 rect(0,0,W,H,bg)
 const hy=p+headerH/2
 const logoW=headerH*20.81/34.76,brandW=narrow?114:154
 drawLogo('poliview',p,p,logoW,headerH)
 const brandX=p+logoW+g
 label('POLIVIEW',brandX,hy,headerSize,hot,brandW)
 const titleX=brandX+brandW+g,clockW=narrow?81:116
 label('//  '+title.toUpperCase(),titleX,hy,(narrow?20:26)*fontScale,orange,Math.max(1,W-p-clockW-g-titleX))
 label(clock,W-p,hy,headerSize,gold,clockW,'right')
 stroke(p,bar,W-p,bar,orange,2)
 box(p,top,side,bottom-top,gold);box(x,top,width,bottom-top,gold)
 const rh=(narrow?35:39)*fontScale,indent=Math.max(g,narrow?12:g)
 const visible=Math.max(1,Math.floor((bottom-top-2*g)/rh))
 function scrollbar(cx,y,h,start,capacity,total){
  if(total<=capacity||capacity<=0)return
  const length=Math.max(g,h*capacity/total)
  const offset=(h-length)*Math.min(1,start/(total-capacity))
  stroke(cx,y,cx,y+h,orange,2)
  stroke(cx,y+offset,cx,y+offset+length,hot,3)
 }
 const tree=rowsFor(),shown=treeWindow(tree,visible)
 const pins=shown.indexOf(tree[first])
 scrollbar(p+side-g/2,top+g,bottom-top-2*g,first,visible-pins,tree.length)
 const ancestors=new Set()
 for(let n=cursor.parent;n!==root;n=n.parent)ancestors.add(n)
 const pathColor=hot
 const chosen=shown.findIndex(r=>r.node===cursor)
 shown.forEach(({node,level},i)=>{
  const y=top+g+rh*(i+.5),a=p+g+indent*level,on=node===cursor
  const start=a+Math.max(g,narrow?15:18),right=p+side-g
  const active=node.parent===cursor.parent
  const tint=active?gold:ancestors.has(node)?pathColor:orange
  if(node.children){
   c.save();c.translate(a+7,y);if(node.open)c.rotate(Math.PI/2);tri(-6,0,tint);c.restore()
  }else{
   // Trace only the existing list stem, ending at the selected elbow.
   const lit=active&&i<=chosen
   stroke(a,y-rh/2,a,y,lit?pathColor:orange,lit?2:1.4)
   if(shown[i+1]?.node.parent===node.parent){
    stroke(a,y,a,y+rh/2,lit&&!on?pathColor:orange,lit&&!on?2:1.4)
   }
   stroke(a,y,start-1,y,on?pathColor:orange,on?2:1.4)
  }
  if(on)rect(start-1,y-rh/2,right-start+1,rh,hot)
  const color=on?bg:tint,mark=node.v?.pos||node.v?.seen
  if(mark){c.fillStyle=on?bg:gold;c.beginPath();c.arc(right-10,y,4,0,Math.PI*2);c.fill()}
  const size=(narrow?22:29)*fontScale,avail=Math.max(1,right-start-8-(mark?16:0))
  titleLabel(node.name.toUpperCase(),start+4,y,size,color,avail,on)
  hit(p+2,y-rh/2,side-4,rh,()=>{
   const close=node.open
   reveal(node)
   if(close||node.v)draw()
   else activate()
  })
 })
 const margin=g,headingSize=(narrow?23:32)*fontScale,gw=width-2*g
 let gy=top+g+headingSize*1.2+g
 const heading=selected<0?group.name:cursor.v?.name||cursor.name
 const total=list.length-(list.at(-1)?.more?1:0)
 const counter=digits||((selected<0||cursor.more?'':pad(selected+1)+' / ')+pad(total))
 const counterWidth=selected<0?(narrow?42:75):(narrow?86:118)
 titleLabel(heading.toUpperCase(),x+margin,top+g+headingSize*.6,headingSize,gold,gw-counterWidth-g,true)
 label(counter,W-p-margin,top+g+headingSize*.6,(narrow?20:25)*fontScale,hot,counterWidth,'right')
 if(!list.length)return label('NO ITEMS',x+margin,gy+g,21,orange,gw)
 if(group===settingsNode){
  const w=screenEl.width,h=screenEl.height
  const [resolution,scaleInfo,aspectInfo]=displayInfo(w,h)
  const pane=Math.round(width*w/W)+' x '+Math.round((bottom-top)*h/H)+' PX'
  // Keep the resolution visible in the preview and while navigating every setting.
  const size=narrow?22:29,step=size*1.35
  const info=narrow?['RESOLUTION',resolution,'CONTENT PANE',pane,scaleInfo,aspectInfo]:
   ['RESOLUTION  '+resolution,'CONTENT PANE  '+pane,scaleInfo,aspectInfo]
  const rate=!prefs[2]?'OFF':crt?.fps??'UNAVAILABLE'
  info.push('CRT FPS  '+rate)
  const height=2*g+step*(narrow?info.length:Math.ceil(info.length/2))
  box(x+margin,gy,gw,height,orange,2)
  info.forEach((row,i)=>{
   const col=narrow?0:i%2,line=narrow?i:Math.floor(i/2)
   const cell=narrow?gw:gw/2
   label(row,x+margin+g+col*cell,gy+g+step*(line+.5),size,i===0||(narrow&&i===1)?hot:gold,cell-2*g)
  })
  gy+=height+g
 }
 // Use the same margin and inter-card gap in both directions.
 const gap=g
 // Standard uses the four-column reference at 16:9.
 const cols=narrow?1:Math.max(2,Math.round([5,4,3,6][prefs[0]]*(W/H)/(16/9)))
 const cw=(gw-gap*(cols-1))/cols,area=Math.max(1,bottom-gy-g)
 const cap=Math.min(24*fontScale,cw/9.5)
 const captionH=Math.ceil(cap*2.12)
 // The width determines the still height. Only complete rows enter the scroll window.
 const naturalPitch=cw*9/16+captionH+gap
 const lines=Math.max(1,Math.floor((area+gap)/naturalPitch))
 const pitch=Math.min(area+gap,naturalPitch),ch=Math.max(1,pitch-captionH-gap)
 // Preserve show information when the season directory leaves room below it.
 const showIndex=shows.children.indexOf(group),used=Math.ceil(list.length/cols)*pitch
 if(showIndex>=0&&area-used>g*3+cap*4){
  const y=gy+used,h=area-used,w=narrow?gw:Math.min(gw*.45,h*1.78)
  const photoH=Math.min(w*.64,h*(narrow?.4:1))
  frame(group.cover,x+margin,y,w,photoH)
  const left=x+margin+(narrow?0:w+g),room=narrow?gw:gw-w-g,infoTop=y+(narrow?photoH+g:0)
  label('JELLYFIN  /  '+list.reduce((sum,n)=>sum+n.children.length,0)+' EPISODES',left,infoTop+cap*.6,cap,orange,room)
  const textSize=Math.min(23*fontScale,room/10)
  const words=descriptions[showIndex].split(' ')
  let row='',lineY=infoTop+cap*1.2+g
  for(const word of [...words,'']){
   if(!word||(row+' '+word).length*textSize*.61>room){
    if(lineY<y+h-textSize*.6)label(row,left,lineY,textSize,gold,room)
    row='';lineY+=textSize*1.22
   }
   row+=(row?' ':'')+word
  }
 }
 function captionLines(text,a,b,selected){
  c.save()
  const face=prefs[5]
  if(face)c.font=galleryFont(face,cap)
  const fits=t=>(face?c.measureText(t).width:t.length*cap*.72*1.06)<=cw
  let split=text.length
  if(!fits(text)){
   while(split>1&&!fits(text.slice(0,split)))split--
   const space=text.lastIndexOf(' ',split)
   if(space>0)split=space
  }
  c.restore()
  label(text.slice(0,split),a,b+cap*.77,cap,gold,cw)
  const rest=text.slice(split).trim()
  if(rest)titleLabel(rest,a,b+cap*1.77,cap,gold,cw,selected)
 }
 visibleTileCount=cols*lines+cols+1
 const page=gridStart(group,selected,cols,lines)
 scrollbar(x+width-g/2,gy,bottom-gy-g,firstRow,lines,Math.ceil(list.length/cols))
 list.slice(page,page+cols*lines).forEach((node,j)=>{
  const i=page+j,a=x+margin+j%cols*(cw+gap),b=gy+Math.floor(j/cols)*pitch
  const v=node.v||node.cover,setting=node.setting!==undefined
  if(node.more){
   rect(a,b,cw,ch,bg);box(a+1,b+1,cw-2,ch-2,orange,1.6)
   label('LOAD MORE',a+cw/2,b+ch/2,26*fontScale,gold,cw-2*g,'center')
  }else if(v){
   frame(v,a,b,cw,ch)
   const mark=Math.min(32*fontScale,cw*.16,ch*.29),inset=Math.min(g/2,ch*.10)
   sourceMark(a+inset,b+inset,mark,!!v.channel,g)
   if(node.v){
    const meta=v.ep?'E'+pad(v.ep):v.min+'m'
    const tx=a+cw-inset,ty=b+inset+mark/2,sz=mark*.76
    if(prefs[5]){
     c.save();c.font=galleryFont(prefs[5],sz);c.textAlign='right';c.textBaseline='alphabetic'
     const m=c.measureText(meta),baseline=ty+(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2
     c.strokeStyle=bg;c.lineWidth=sz*.18;c.lineJoin='round';c.strokeText(meta,tx,baseline)
     c.fillStyle=gold;c.fillText(meta,tx,baseline);c.restore()
    }else{
     for(let k=0;k<8;k++)label(meta,tx+sz*.085*Math.cos(k*Math.PI/4),ty+sz*.085*Math.sin(k*Math.PI/4),sz,bg,cw,'right')
     label(meta,tx,ty,sz,gold,cw,'right')
    }
   }
   const overlay=node.children?null:v.channel||((group===recent||group===recommended)?v.show:null)
   if(overlay){
    const fade=c.createLinearGradient(0,b+ch*.52,0,b+ch)
    fade.addColorStop(0,'#18121200');fade.addColorStop(1,'#181212')
    rect(a,b+ch*.52,cw,ch*.48,fade)
    const size=Math.min(26.4*fontScale,cw*.11,ch*.24)
    titleLabel(overlay.toUpperCase(),a+inset,b+ch-5-size*.6,size,gold,cw-2*inset,i===selected,()=>{
     frame(v,a,b,cw,ch)
     rect(a,b+ch*.52,cw,ch*.48,fade)
    })
   }
   if(node.v&&v.pos){rect(a,b+ch-4,cw,4,orange);rect(a,b+ch-4,cw*v.pos/(60*v.min),4,hot)}
  }else{
   rect(a,b,cw,ch,bg);box(a+1,b+1,cw-2,ch-2,orange,1.6)
   if(!setting){
    c.save();c.translate(a+cw/2,b+ch*.42);c.scale(ch/160,ch/160)
    c.lineWidth=4;c.strokeStyle=gold;c.beginPath()
    c.moveTo(-45,32);c.lineTo(-45,-32);c.lineTo(-12,-32);c.lineTo(-2,-21);c.lineTo(45,-21);c.lineTo(45,32);c.closePath();c.stroke()
    stroke(-45,-11,45,-11,gold,4);c.restore()
   }
   label((setting?settingValue(node.setting):node.name).toUpperCase(),a+cw/2,b+(setting?ch/2:ch-g),26,gold,cw-2*g,'center')
  }
  const caption=node.more?batchSize+' more items':node.children&&!node.cover?node.children.length+(group.parent===shows?' episodes':' videos'):node.v?.name||node.name
  captionLines(caption,a,b+ch,i===selected)
  if(i===selected)box(a-2,b-2,cw+4,ch+4,hot,6)
  hit(a,b,cw,ch+captionH,event=>clickTile(node,event))
 })
}
