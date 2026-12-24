from pathlib import Path
s=Path('archive/PoliView-Tree.html').read_text()
def sub(a,b):
 global s
 assert a in s,a
 s=s.replace(a,b)
sub('Tree 03','Tree 04')
sub('const group=',"""videos[0].pos=213
videos[2].pos=64
const shorts=['Lunar sunset','Inside the airlock','Antenna alignment'].map((name,i)=>({name,img:[8,1,5][i],min:1,desc:'YouTube Shorts'}))
const group=""")
sub("youtube:['YouTube','Subscriptions',videos]", """youtube:['YouTube','Browse',[
 group('Continue watching','ytresume',4,'Resume unfinished YouTube videos.'),
 group('Recommended','recommended',0,'Suggested videos for you.'),
 group('Shorts','shorts',8,'Short videos.'),
 group('Subscriptions','subs',5,'Latest videos from your subscriptions.')]],
 ytresume:['Continue watching','YouTube',[]],
 recommended:['Recommended','YouTube',[videos[3],videos[0],videos[1],videos[2]]],
 shorts:['Shorts','YouTube',shorts],
 subs:['Subscriptions','YouTube',[videos[2],videos[1],videos[0]]]""")
sub('pages.recent[2]=[...episodes,...movies,...videos]', '''pages.ytresume[2]=[...videos,...shorts].filter(v=>v.pos&&!v.seen)
 pages.recent[2]=[...episodes,...movies,...videos,...shorts]''')
sub('rule(sep);stroke(46,sep+6,1234,sep+6,dim,1.5)','stroke(60,sep+2,1219,sep+2,line,1)')
sub('for(let x of [26,1254])for(let y of [24,696])plus(x,y)','')
sub('for(let xx of [x-6,x+w+6])plus(xx,yy)','')
sub("txt('Demo',1150,565,14,amber)", "txt('Demo',990,568,12,dim);txt(new Date().toTimeString().slice(0,5),1125,565,18)")
sub('else if(r.pos&&!sel)rect(74,mid-3,7,7,amber)', '''else if(r.pos){
 c.beginPath();c.arc(78,mid,5,0,Math.PI*2);c.fillStyle=amber;c.fill()
 if(sel){c.lineWidth=2;c.strokeStyle=ink;c.stroke()}
 }''')
sub('pad(r.ep||j+1)','pad(j+1)')
sub('for(let xx of [330,614,889,1065])','for(let xx of [330,1065])')
sub("[361,'OK',action,activate],[646,'','',home],[914,'F2','Setup',settings]","[374,'OK',action,activate]")
sub("if(x===646){txt('Home',700,656,13);hit(616,640,270,46,home);continue} ","")
sub("txt(branch>=0?'Level '","if(digits)txt('Select  '+digits+'-',823,656,13,amber);txt(branch>=0?'Level '")
sub("addEventListener('keydown',e=>{if(!Object.hasOwn(keys,e.key)||e.ctrlKey||e.altKey)return;e.preventDefault();if(!e.repeat||e.key.startsWith('Arrow'))keys[e.key]()})", """let digits='',timer
function cancelNumber(){clearTimeout(timer);digits=''}
function commitNumber(){
 const id=Number(digits)
 cancelNumber()
 if(play||id<1||id>=items().length){draw();return}
 branch=-1
 state().i=id-1
 state().last=id-1
 activate()
}
function number(k){
 clearTimeout(timer)
 digits+=k
 const count=items().length-1
 if(digits.length===2||Number(digits)*10>count)return commitNumber()
 timer=setTimeout(commitNumber,750)
 draw()
}
addEventListener('keydown',e=>{
 if(e.ctrlKey||e.altKey||e.metaKey)return
 if(!play&&/^[0-9]$/.test(e.key)){
  e.preventDefault();if(!e.repeat)number(e.key);return
 }
 if(!Object.hasOwn(keys,e.key))return
 e.preventDefault()
 if(digits&&e.key==='Enter')return commitNumber()
 cancelNumber()
 if(!e.repeat||e.key.startsWith('Arrow'))keys[e.key]()
})""")
sub('screenEl.onclick=e=>target(e)?.fn()', 'screenEl.onclick=e=>{cancelNumber();target(e)?.fn()}')
sub('screenEl.onwheel=e=>{wheel','screenEl.onwheel=e=>{cancelNumber();wheel')
sub('F2 settings.', 'Type a menu number to open it.')
Path('archive/PoliView-Tree-v4.html').write_text(s)
