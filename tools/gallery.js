// One cursor drives both the tree and the contact sheet.
let section='Jellyfin', category='Shows', season=0, expanded=true, opened=true
let selected=23, focus='e23', feed=0
const shows=series.filter((s,i)=>series.findIndex(t=>t.name===s.name)===i)
const feeds=['Continue watching','Recommended','Shorts','Subscriptions']
const tabs=['Home','Jellyfin','YouTube','Settings']
const topTabs=['Shows','Movies',...tabs]
let menuFocus=null
function horizontal(d){
 if(!browsing()||!menuFocus)return
 const i=topTabs.indexOf(menuFocus)+d,n=topTabs.length
 menuFocus=topTabs[prefs[4]?(i+n)%n:Math.max(0,Math.min(n-1,i))]
 draw()
}
function confirmGallery(){
 if(menuFocus){
  if(menuFocus===section||(section==='Jellyfin'&&menuFocus===category)){
   menuFocus=null;return draw()
  }
  return selectTab(menuFocus)
 }
 const row=rowsFor(media()).find(r=>r.id===focus)
 if(row?.v)return selectEpisode(selected,true)
 row?.fn()
}
const browsing=()=>!play&&state().id!=='setup'
const tv=()=>section==='Jellyfin'&&category==='Shows'
const media=()=>tv()?series[season].eps:section==='YouTube'?
 [[...videos,...shorts].filter(v=>v.pos&&!v.seen),pages.recommended[2],shorts,pages.subs[2]][feed]:
 section==='Home'?[...series.flatMap(s=>s.eps),...movies,...videos,...shorts].filter(v=>v.pos&&!v.seen):movies
function selectTab(tab){
 menuFocus=null
 if(tab==='Settings')return settings()
 if(tab==='Shows'||tab==='Movies'){category=tab;tab='Jellyfin'}
 section=tab
 opened=expanded=true
 selected=0;focus=section==='Home'?'Shows':media().length?'e0':'back'
 draw()
}
function selectSeason(i){
 season=i;opened=expanded=true;selected=0;focus='e0';draw()
}
function selectEpisode(i,start=false){
 const v=media()[i];if(!v)return
 menuFocus=null;selected=i;focus='e'+i;opened=expanded=true
 if(start){play=v;paused=exitFocus=false;play.pos||=0;play.seen=false}
 draw()
}
function rowsFor(list){
 const rows=[]
 function add(id,label,fn,level=0,open=null,v=null){rows.push({id,label,fn,level,open,v})}
 function entries(level){
  list.forEach((v,i)=>add('e'+i,tv()?'EPISODE '+pad(v.ep):v.name,()=>selectEpisode(i),level,null,v))
 }
 if(tv()){
  const current=series[season]
  shows.forEach((show,j)=>{
   const active=show.name===current.name&&expanded
   add('s'+j,show.name+' '+show.year,()=>{
    if(!active)return selectSeason(series.indexOf(show))
    expanded=false;focus='s'+j;draw()
   },0,active)
   if(!active)return
   series.forEach((s,k)=>{
    if(s.name!==show.name)return
    const visible=k===season&&opened
    add('t'+k,'Season '+s.season,()=>{
     if(!visible)return selectSeason(k)
     opened=false;focus='t'+k;draw()
    },1,visible)
    if(visible)entries(2)
   })
  })
 }else if(section==='YouTube'){
  feeds.forEach((name,i)=>{
   add('f'+i,name,()=>{feed=i;selected=0;focus=media().length?'e0':'f'+i;draw()},0,i===feed)
   if(i===feed)entries(1)
  })
 }else if(section==='Home'){
  for(const name of ['Shows','Movies','YouTube','Settings'])add(name,name,()=>selectTab(name),0,false)
  entries(1)
 }else entries(0)
 add('back','Go back',galleryBack)
 return rows
}
function galleryBack(){
 menuFocus=menuFocus?null:section==='Jellyfin'?category:section
 draw()
}
function navigate(d){
 if(menuFocus){
  if(d>0)return confirmGallery()
  return
 }
 const rows=rowsFor(media()),n=rows.length
 let i=rows.findIndex(r=>r.id===focus)+d
 i=prefs[4]?(i+n)%n:Math.max(0,Math.min(i,n-1))
 focus=rows[i].id
 if(rows[i].v)selected=+focus.slice(1)
 draw()
}
const images=new Map()
function frame(v,x,y,w,h){
 if(!v.still)return photo(v.img,x,y,w,h)
 let img=images.get(v.src)
 if(!img){
  img=new Image();images.set(v.src,img);img.onload=draw;img.src=v.still
 }
 if(!img.naturalWidth)return
 const scale=Math.max(w/img.width,h/img.height),sw=w/scale,sh=h/scale
 c.save();c.shadowBlur=0
 c.drawImage(img,(img.width-sw)/2,(img.height-sh)/2,sw,sh,x,y,w,h);c.restore()
}
function gallery(){
 const bg='#181213',gold=fg,orange=prefs[1]===2?'#cd723c':fg+'ab',hot=prefs[1]===2?'#fff440':fg
 const narrow=W<1020,p=narrow?14:32,bar=narrow?49:86,top=narrow?118:167
 const bottom=H-(narrow?15:54),side=narrow?Math.min(288,W*.39):Math.min(375,W*.246)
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
  c.textBaseline='middle';c.textAlign=align;c.fillStyle=col
  c.fillText(str,a,b,Math.max(1,max));c.restore()
 }
 function box(a,b,w,h,color,l=2.5){c.lineWidth=l;c.strokeStyle=color;c.strokeRect(a,b,w,h)}
 rect(0,0,W,H,bg)
 label('POLIVIEWTV 2.2.0  © 2026 UNDEAD PIXEL',p,bar*.49,narrow?22:32,orange,W-2*p)
 stroke(p,bar,W-p,bar,orange,2.5)
 function tabRow(names,a,y,w,h,active){
  let pos=a
  const total=names.reduce((sum,s)=>sum+s.length+2,0)
  for(const name of names){
   const tw=w*(name.length+2)/total,col=name===active?hot:orange
   box(pos,y,tw,h,col)
   if(name===menuFocus)rect(pos+1,y+1,tw-2,h-2,hot)
   label(name.toUpperCase(),pos+tw/2,y+h/2,narrow?24:37,name===menuFocus?bg:col,tw-16,'center')
   hit(pos,y,tw,h,()=>selectTab(name));pos+=tw
  }
  if(names.includes(active)){
   const i=names.indexOf(active)
   box(a+w*names.slice(0,i).reduce((sum,s)=>sum+s.length+2,0)/total,y,w*(active.length+2)/total,h,hot)
  }
 }
 tabRow(['Shows','Movies'],p,narrow?78:111,side,narrow?40:56,section==='Jellyfin'?category:'')
 tabRow(tabs,W-p-Math.min(width,804),narrow?78:111,Math.min(width,804),narrow?40:56,section)
 box(p,top,side,bottom-top,gold);box(x,top,width,bottom-top,gold)
 const list=media(),rows=rowsFor(list)
 selected=Math.max(0,Math.min(selected,list.length-1))
 if(!rows.some(r=>r.id===focus))focus=list.length?'e'+selected:'back'
 const rh=(narrow?30:24.4)*fontScale,indent=narrow?17:21
 const visible=Math.floor((bottom-top-20)/rh),index=rows.findIndex(r=>r.id===focus)
 let first=Math.max(0,Math.min(index-Math.floor(visible*.55),rows.length-visible))
 const path=[]
 if(tv()&&expanded&&first>0){
  const parent=rows.findIndex(r=>r.id==='s'+shows.findIndex(s=>s.name===series[season].name))
  const child=rows.findIndex(r=>r.id==='t'+season)
  if(parent<first&&index>=parent)path.push(rows[parent])
  if(opened&&child<first&&index>=child)path.push(rows[child])
 }
 first=Math.max(first,index-visible+path.length+1)
 const shown=path.concat(rows.slice(first,first+visible-path.length))
 shown.forEach((r,i)=>{
  const y=top+13+rh*(i+.5),a=p+8+indent*r.level,on=!menuFocus&&r.id===focus
  const start=a+(r.open===null&&!r.level?0:narrow?16:18),right=p+side-11
  if(r.open!==null){
   c.save();c.translate(a+7,y);if(r.open)c.rotate(Math.PI/2);tri(-6,0,gold);c.restore()
  }else if(r.level){
   stroke(a,y-rh/2,a,y+(shown[i+1]?.level===r.level?rh/2:0),orange)
   stroke(a,y,start-1,y,orange)
  }
  if(on)rect(start-1,y-rh/2,right-start+1,rh,hot)
  const color=on?bg:gold,mark=r.v?.pos||r.v?.seen
  if(mark){c.fillStyle=color;c.beginPath();c.arc(right-10,y,4,0,Math.PI*2);c.fill()}
  const size=(narrow?21:25)*fontScale,avail=right-start-8-(mark?16:0)
  let title=r.label.toUpperCase(),limit=Math.floor(avail/(size*.596))
  if(title.length>limit)title=title.slice(0,limit-3)+'...'
  label(title,start+4,y,size,color,avail)
  hit(p+2,y-rh/2,side-4,rh,()=>{menuFocus=null;r.fn()})
 })
 const s=series[season],title=tv()?s.name+' '+s.year+' / SEASON '+s.season:section==='Home'?'Continue watching':section==='YouTube'?feeds[feed]:'Movies'
 const margin=narrow?12:29,gy=top+(narrow?50:58),gw=width-margin*2
 label(title.toUpperCase(),x+margin,top+(narrow?25:29),narrow?25:37,gold,gw-(digits?50:0))
 if(digits)label(digits,W-p-margin,top+26,25,hot,50,'right')
 if(!list.length)return label('NO ITEMS',x+margin,gy+24,21,orange,gw)
 const cols=Math.max(1,Math.round(gw/(narrow?330:318))),gap=narrow?14:20
 const cw=(gw-gap*(cols-1))/cols,area=bottom-gy-6
 const lines=Math.max(1,Math.round(area/(cw*9/16+34)))
 const pitch=Math.min(area/lines,cw*9/16+42),ch=pitch-34
 const page=Math.min(Math.floor(selected/(cols*lines))*cols*lines,Math.max(0,Math.ceil(list.length/cols)-lines)*cols)
 list.slice(page,page+cols*lines).forEach((v,j)=>{
  const i=page+j,a=x+margin+j%cols*(cw+gap),b=gy+Math.floor(j/cols)*pitch
  frame(v,a,b,cw,ch)
  const fade=c.createLinearGradient(0,b+ch*.58,0,b+ch)
  fade.addColorStop(0,'#0000');fade.addColorStop(1,'#050202ea')
  rect(a,b+ch*.58,cw,ch*.42,fade)
  if(v.ep)label('EPISODE '+pad(v.ep),a+cw/2,b+ch-19,Math.min(31,cw*.108),gold,cw-10,'center')
  const caption=pad(i+1)+'. '+v.name,cap=Math.min(20,cw/14.5),len=Math.floor((cw-50)/(cap*.61))
  label(caption.length>len?caption.slice(0,len-3)+'...':caption,a,b+ch+14,cap,gold,cw-49)
  label(v.min+'m',a+cw,b+ch+14,cap,orange,46,'right')
  if(!menuFocus&&i===selected&&focus==='e'+i)box(a-2,b-2,cw+4,ch+4,hot,6)
  hit(a,b,cw,ch+26,()=>selectEpisode(i))
 })
}
