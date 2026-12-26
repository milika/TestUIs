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
s=s.replace('const defaults=',"pages.setup[2].push({name:'Safe margins',opts:['2%','5%','7%']})\nconst defaults=")
s=s.replace('img=new Image();images.set(v.src,img);', 'if(images.size>=36)images.delete(images.keys().next().value)\n  img=new Image();images.set(v.src,img);')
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
Path('docs/v2/index.html').write_text(s)
