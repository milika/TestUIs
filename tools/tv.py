"""Build the standalone TV variant using the v1 rendering shell and shared stills."""
from pathlib import Path
from base64 import b64encode
s=Path('docs/v1/index.html').read_text()
def block(start,end,replacement):
 global s
 a=s.index(start)
 s=s[:a]+replacement+'\n'+s[s.index(end,a):]
s=s.replace('Home v1','TV v2').replace('poliview.cinematic.font','poliview.tv.font')
s=s.replace('<main>', '<div id="announcement" role="status" style="position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)"></div><main>')
s=s.replace('Text size','Layout').replace("'Normal','Large'","'Standard','Large'").replace('[0,2,1,0,1,9,0,0]','[1,2,1,0,1,9,0,0,1]')
s=s.replace("'Phosphor','Scanlines','Glow'","'Phosphor','CRT','Glow'")
s=s.replace('img=new Image();images.set(v.src,img);', 'if(images.size>=Math.max(48,visibleTileCount))images.delete(images.keys().next().value)\n  img=new Image();images.set(v.src,img);')
s=s.replace(' if(!img.naturalWidth)return\n const scale=', ' images.delete(v.src);images.set(v.src,img)\n if(!img.naturalWidth)return\n const scale=')
block('// Branch nodes own','function draw(){',Path('tools/tv.js').read_text())
block(' const shade=c.createLinearGradient(0,H-310',' gallery()',' playerOverlay();return\n }')
block("addEventListener('keydown',e=>", 'function target(e)', "addEventListener('keydown',remoteKey)")
s=s.replace(" if(i===2){exitFocus=false;return activate()}"," if(i===2)return activate()")
s=s.replace('const repeat=()=>{held=true;tap(i);repeatTimer=setTimeout(repeat,120)}','const started=performance.now();const repeat=()=>{held=true;tap(i);repeatTimer=setTimeout(repeat,repeatDelay(performance.now()-started))}')
s=s.replace("setInterval(()=>{if(play&&!paused&&++play.pos>=play.min*60){play.seen=true;play.pos=0;play=null;syncRecent()}draw()},1000)",'setInterval(tick,1000)')
s=s.replace('const names=play?', "if(trackMenu&&play){labels[1]='↑';labels[2]='OK';labels[3]='↓'}\n const names=trackMenu&&play?['Back','Up','OK','Down','Fullscreen']:play?")
s=s.replace(' if(i===1||i===3)return move',' if(trackMenu&&(i===1||i===3))return move(i===1?-1:1)\n if(i===1||i===3)return move')
s=s.replace('digits.length===2','digits.length>=String(count).length').replace("['Back','Left','Up','OK','Down','Right']", "['Back','Left, back','Up','OK','Down','Right, enter']")
font=b64encode(Path('fonts/vcr-hd-vector.otf').read_bytes()).decode('ascii')
license_text=Path('fonts/LICENSE-vcr-hd-vector.txt').read_text(encoding='utf-8-sig')
s=s.replace('</style>', '/* '+license_text+' */\n@font-face{font-family:PV12;font-weight:400;src:url(data:font/otf;base64,'+font+') format("opentype")}\n</style>',1)
s=s.replace("'Vector Waves','Custom font'", "'Vector Waves','VCR HD Vector','Custom font'")
s=s.replace('const loaded=fontNames.map', 'weights.push(400)\nconst loaded=fontNames.map')
# Fixed palette and shared, width-proportional spacing. CRT is rendered by a WebGL layer.
block('html,body{','/* Copyright',"""html,body{margin:0;background:#181212;height:100%;overflow:hidden}
body{height:100dvh;display:flex;flex-flow:column;box-sizing:border-box;padding:env(safe-area-inset-top) env(safe-area-inset-right) 0 env(safe-area-inset-left);--space:1.25vw}
main{position:relative;flex:1;min-height:0;touch-action:none}
nav{display:none}
@media (any-pointer:coarse),(max-width:700px){
 nav{display:grid;flex:none;grid-template-columns:1.1fr 1fr 1fr 1.2fr 1fr 1fr;gap:var(--space);background:#181212;border-top:1px solid #D36123;padding:var(--space) var(--space) calc(var(--space) + env(safe-area-inset-bottom));color:#FFBF00}
 nav.playing{grid-template-columns:1fr 1fr 1.25fr 1fr 1fr}
 button{color:inherit;background:#181212;border:1px solid #D36123;border-radius:0;font:600 clamp(12px,3.4vw,16px) monospace;min-width:0;padding:0;height:clamp(44px,7dvh,64px);touch-action:manipulation;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;-webkit-tap-highlight-color:transparent}
 button.primary,button:active{color:#181212;background:#FFFF30}
 button.arrow{font-size:26px}
 button:focus-visible{outline:2px solid #FFFF30}
}
@media (orientation:landscape) and (max-height:510px){button{height:44px}}
canvas{width:100%;height:100%;display:block}""")
s=s.replace("ink='#040d0e',amber='#ffb442'","ink='#181212',amber='#FFFF30'")
block('function draw(){','let digits=',"""function draw(){
 buttons=[];fg='#FFBF00';dim=fg;line='#D36123';
 updateRemote();c.shadowBlur=0;
 if(play){
  frame(play,0,0,W,H)
  playerOverlay()
 }else gallery()
 updateCRT()
}""")
s=s.replace('<script src="../stills.js"></script>','<script src="../stills.js"></script>\n<script src="crt-trinity.js?v=live1"></script>')
import json
logos={p.stem:'data:image/svg+xml;base64,'+b64encode(p.read_bytes()).decode('ascii') for p in Path('docs/v2/assets').glob('*.svg')}
s=s.replace('resize()\nsetInterval(tick,1000)','initLogos('+json.dumps(logos)+')\nresize()\nsetInterval(tick,1000)')
Path('docs/v2/index.html').write_text(s)
