"""Build the responsive edition from the archived Cinematic v9 page."""
from pathlib import Path
base=Path(__file__).resolve().parents[1]
s=(base/'archive/PoliView-Cinematic-v9.html').read_text()
def rep(a,b):
 global s
 assert a in s,a
 s=s.replace(a,b)
def span(a,b,t):
 global s
 i=s.index(a);j=s.index(b,i)
 s=s[:i]+t+s[j:]
rep("Cinematic 09","Cinematic 11")
span("body{","canvas{","""html,body{margin:0;background:#010404;height:100%;overflow:hidden}
body{height:100dvh;display:flex;flex-flow:column;box-sizing:border-box;padding:env(safe-area-inset-top) env(safe-area-inset-right) 0 env(safe-area-inset-left)}
main{position:relative;flex:1;min-height:0;touch-action:none}
nav{display:none}
@media (any-pointer:coarse),(max-width:700px){
 nav{display:grid;flex:none;grid-template-columns:1.1fr 1fr 1fr 1.2fr 1fr 1fr;gap:clamp(4px,1vw,10px);background:#07100c;border-top:1px solid #334136;padding:8px 10px calc(8px + env(safe-area-inset-bottom));color:var(--key,#bdffad)}
 nav.playing{grid-template-columns:1fr 1fr 1.25fr 1fr 1fr}
 button{color:inherit;background:#101b16;border:1px solid #405148;border-radius:4px;font:600 clamp(12px,3.4vw,16px) monospace;min-width:0;padding:0;height:clamp(48px,7dvh,64px);touch-action:manipulation;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;-webkit-tap-highlight-color:transparent}
 button.primary,button:active{color:#061008;background:var(--key,#bdffad)}
 button.primary:active{filter:brightness(.72)}
 button.arrow{font-size:26px}
 button:focus-visible{outline:2px solid white}
}
@media (orientation:landscape) and (max-height:510px){nav{padding-top:4px;padding-bottom:calc(4px + env(safe-area-inset-bottom));padding-inline:12vw} button{height:44px}}
""")
rep("initial-scale=1","initial-scale=1,viewport-fit=cover")
rep('</main>',"""</main>
<nav aria-label="Touch controls">
<button>BACK</button><button class="arrow">←</button><button class="arrow">↑</button><button class="primary">OK</button><button class="arrow">↓</button><button class="arrow">→</button>
</nav>""")
rep('c.scale(2,2)',"""const remote=document.querySelector('nav'),pads=Array.from(remote.children)
let W=1280,H=720,portrait=false,touch=false
function resize(){
 const {width,height}=screenEl.getBoundingClientRect()
 if(!width||!height)return
 touch=remote.offsetHeight>0
 const aspect=width/height
 portrait=aspect<1.33
 H=portrait?Math.max(980,610/aspect):Math.max(720,1240/aspect)
 W=H*aspect
 const ratio=Math.min(window.devicePixelRatio||1,3840/width,3840/height)
 screenEl.width=Math.round(width*ratio);screenEl.height=Math.round(height*ratio)
 c.setTransform(screenEl.width/W,0,0,screenEl.height/H,0,0)
 draw()
}
function updateRemote(){
 if(!touch)return
 remote.style.setProperty('--key',fg)
 remote.classList.toggle('playing',!!play)
 const labels=play?['BACK','← 10s',paused?'PLAY':'PAUSE','10s →','FULL']:['BACK','←','↑','OK','↓','→']
 const names=play?['Back','Rewind ten seconds',labels[2],'Forward ten seconds','Fullscreen']:['Back','Left, go back','Up','OK','Down','Right, open']
 pads.forEach((b,i)=>{
  b.hidden=i>=labels.length
  if(b.hidden)return
  if(b.textContent!==labels[i])b.textContent=labels[i]
  b.classList.toggle('arrow',!play&&i!==0&&i!==3)
  b.classList.toggle('primary',i===(play?2:3))
  b.setAttribute('aria-label',names[i])
 })
}
""")
rep("const green=fg","const green=fg")
rep('1150,30,18','W-130,30,18')
span(' if(i===2&&hero','function scale',""" const big=i===2&&hero.naturalWidth,img=big?hero:art
 if(!img.naturalWidth)return
 const sw=big?img.width:img.width/3-10,sh=big?img.height:img.height/3-10
 const sx=big?0:i%3*img.width/3+5,sy=big?0:Math.floor(i/3)*img.height/3+5
 const z=Math.max(w/sw,h/sh),cw=w/z,ch=h/z
 c.save();c.shadowBlur=0
 c.drawImage(img,sx+(sw-cw)*(big?.76:.5),sy+(sh-ch)*.45,cw,ch,x,y,w,h)
 c.restore()
}
""")
rep('1280,720','W,H')
rep('0,0,850,0','0,0,portrait?W*1.6:850,0')
rep('const clean=i===2','const clean=i===2&&!portrait')
rep('0,460,0,720','0,H-270,0,H')
rep('0,460,1280,260','0,H-270,W,270')
rep("x=579,w=665","w=portrait?Math.min(W-64,800):Math.min(W-561,820),x=portrait?(W-w)/2:W-w-36")
rep("c.save();c.shadowColor='#000'", "c.save();c.translate(0,H-720+(touch?25:0));c.shadowColor='#000'")
rep('490,0,760,0','x-80,0,x+140,0')
rep("rect(490,441,790,221,shade)","rect(x-80,441,w+160,221,shade)")
rep("x,533,47","x,526,Math.floor(w/12.6)")
rep("x,626,46","x,626,Math.floor(w/12.6)")
rep("c.shadowBlur=0;rect(0,0,W,H","updateRemote();c.shadowBlur=0;rect(0,0,W,H")
rep('0,410,0,720','0,H-310,0,H')
rep('0,410,1280,310','0,H-310,W,310')
rep('0,0,1280,105','0,0,W,105')
span(' txt(play.name,55',' pages.ytresume',""" const bottom=H-(touch?65:122)
 txt(play.name,35,bottom-65,Math.min(25,(W-70)/play.name.length/1.17),'#fffaf0',1.17,.15,6)
 txt('Demo',35,30,14,dim);txt(new Date().toTimeString().slice(0,5),W-130,30,18)
 scale(35,bottom,W-70,play)
 if(!touch){
  if(exitFocus)rect(W-228,H-58,165,34,fg);else rect(W/2-95,H-58,170,34,fg)
  txt(paused?'OK  Play':'OK  Pause',W/2-78,H-48,13,exitFocus?fg:ink)
  txt('Go Back',W-195,H-48,13,exitFocus?ink:fg)
  hit(W-230,H-75,230,75,back)
 }
 hit(0,0,W,H,()=>{exitFocus=false;activate()});return
 }
""")
span(' const top=tree()', ' const anchor=',""" const top=tree(),stacked=setting&&portrait
 const rh=(portrait?[47,54,61]:[36,43,50])[prefs[0]],h=(portrait?[20,22,24]:[17,19,21])[prefs[0]]
 const limit=stacked?H-430:portrait?H-(details&&hasTime?275:184):H-138
 const cap=Math.max(1,Math.floor((limit-top)/rh)-1)
""")
rep('r.up?582-rh','r.up?limit-rh')
rep('const width=setting?612:[390,437,470][prefs[0]]','const width=setting?Math.min(W-52,612):portrait?Math.min(W-52,590):[390,437,470][prefs[0]]')
rep('let base=Math.max(126,top+6);txt(it.name,x,base,19)',"""let base=stacked?limit+24:Math.max(126,top+6)
 x=stacked?36:W-546
 txt(it.name,x,base,19)""")
rep('Math.min(32,(578-start)','Math.min(32,(H-142-start)')
rep("Vector',x,605","Vector',x,H-115") if "Vector',x,605" in s else None
rep("TTF',x,605","TTF',x,H-115")
rep(' c.save();c.translate(0,25)',""" if(touch){
  if(digits)txt('Select '+digits,30,H-22,12,amber)
  txt(branch>=0?'Level '+pad(branch):it.up?'Return':pad(s.i+1)+' / '+pad(n),W-125,H-22,12)
  return
 }
 c.save();c.translate(0,H-695)""")
rep('X-21,662','X-21,H-58')
rep('x-13,662','x-13,H-58')
rep("823,656,13","W-310,656,13")
rep("1139,656,13","W-141,656,13")
rep("document.querySelector('main').requestFullscreen?.()","document.documentElement.requestFullscreen?.()")
rep("x=(e.clientX-r.left)*1280/r.width,y=(e.clientY-r.top)*720/r.height","x=(e.clientX-r.left)*W/r.width,y=(e.clientY-r.top)*H/r.height")
rep("setInterval(()=>{if(play", """function tap(i){
 cancelNumber()
 if(!play)return keys[['Escape','ArrowLeft','ArrowUp','Enter','ArrowDown','ArrowRight'][i]]()
 if(i===0)return back()
 if(i===1||i===3)return move(i===1?-1:1,true)
 if(i===2){exitFocus=false;return activate()}
 if(i===4)return keys.f()
}
let repeatTimer,held=false
function stopRepeat(){clearTimeout(repeatTimer)}
pads.forEach((button,i)=>{
 button.addEventListener('click',e=>{if(!held||!e.detail)tap(i);held=false;button.blur()})
 button.onpointerdown=e=>{
  held=false;stopRepeat()
  if(!(play?[1,3]:[2,4]).includes(i))return
  button.setPointerCapture(e.pointerId)
  const repeat=()=>{held=true;tap(i);repeatTimer=setTimeout(repeat,120)}
  repeatTimer=setTimeout(repeat,400)
 }
 button.onpointerup=button.onpointercancel=button.onlostpointercapture=stopRepeat
})
window.addEventListener('blur',stopRepeat)
window.addEventListener('resize',resize)
new ResizeObserver(resize).observe(screenEl.parentElement)
resize()
setInterval(()=>{if(play""")
rep('Math.max(440,end-x+60)','Math.min(W-x,Math.max(440,end-x+60))')
rep('const rh=(portrait?', 'const short=touch&&!portrait&&screenEl.clientHeight<500; const rh=(short?[49,54,60]:portrait?')
rep('h=(portrait?[20,22,24]', 'h=(short?[23,25,27]:portrait?[20,22,24]')
rep(':[390,437,470][prefs[0]]',':short?Math.min(550,W*.43):[390,437,470][prefs[0]]')
rep('const h=i?17:19','const h=i?(touch&&!portrait?20:17):19')
rep('if(info[id])txt','if(info[id]&&!(touch&&!portrait&&id==="eps"))txt')
rep(' I toggles the synopsis.',' Left goes back. Right opens.')
rep('let details=false','')
span(' const y=details&&v.min?', ' const offset=x+w/2', ' const y=570\n')
rep('H-(details&&hasTime?275:184)','H-184')
rep(',hasTime=it?.min','')
rep('i:()=>{if(!play){details=!details;draw()}},','')
(base/'docs/index.html').write_text(s)
