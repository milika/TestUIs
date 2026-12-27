const {createCanvas,Image,Path2D,GlobalFonts}=require('@napi-rs/canvas'), fs=require('fs'),assert=require('assert')
const saved=new Map(),localStorage={setItem:(k,v)=>saved.set(k,v),getItem:k=>saved.get(k)}
let canvas=createCanvas(1,1),vw=1440,vh=1080
canvas.getBoundingClientRect=()=>({width:vw,height:vh,left:0,top:0})
const style={setProperty(){}},nav={style,classList:{toggle(){}},children:Array.from({length:6},()=>({setAttribute(){},classList:{toggle(){}},addEventListener(){},blur(){}})),offsetHeight:0}
canvas.style=style
const document={querySelector:k=>k==='nav'?nav:canvas,createElement:()=>({}),body:{appendChild(){}},fonts:{load:async()=>[1]}}
const window={devicePixelRatio:1,addEventListener(){}},addEventListener=()=>{},setInterval=()=>{},ResizeObserver=class{observe(){}}
GlobalFonts.registerFromPath('fonts/VCR_OSD_MONO_1.001.ttf','PV9')
GlobalFonts.registerFromPath('fonts/orbitron.ttf','PV6')
assert(GlobalFonts.registerFromPath('fonts/vcr-hd-vector.otf','PV12'))
const script=fs.readFileSync('docs/v2/index.html','utf8').split('<script>')[1].split('</script>')[0]
// The native canvas decoder accepts SVG buffers rather than SVG data URLs.
const runtime=script.replace(/"data:image\/svg\+xml;base64,([^"]+)"/g,(_,b64)=>"Buffer.from('"+b64+"','base64')")
eval(fs.readFileSync('docs/stills.js','utf8')+runtime+`
setTimeout(async()=>{
for(const [a,b] of [[1920,1080],[390,780],[1280,720],[2048,887],[844,338],[360,568],[1024,768],[2560,1080],[768,950]].filter(([w])=>!process.env.WIDTH||w===Number(process.env.WIDTH))){
 vw=a;vh=b;nav.offsetHeight=a<900?64:0;canvas.clientHeight=b
 resize()
 function snap(n){if(process.env.SNAP)fs.writeFileSync('../tv'+a+n+'.png',canvas.toBuffer('image/png'))}
 function check(){
  assert(visibleRows.some(r=>r.node===cursor))
  for(const row of visibleRows)if(row.node.parent!==root)assert(visibleRows.some(r=>r.node===row.node.parent))
  for(let v of buttons)assert(v.x>=0&&v.y>=0&&v.y+v.h<=H+1&&v.x+v.w<=W+1,JSON.stringify([a,b,W,H,v]))
 }
 check();snap('')
 const drawn=[],originalText=c.fillText
 c.fillText=function(t,...args){drawn.push(t);return originalText.call(this,t,...args)}
 reveal(settingsNode);draw();check()
 for(const state of [0,1]){
  if(state){drawn.length=0;activate();check()}
  const labels=drawn.join(' ')
  assert(labels.includes('CRT FPS')&&labels.includes('RESOLUTION')&&labels.includes(a+' x '+b+' PX')&&labels.includes('OF 16:9')&&labels.includes('OF 1080P'))
 }
 c.fillText=originalText;keys.Home()
 if(a===1920||a===1280){
  assert(Object.values(logos).every(img=>img.naturalWidth>0))
  const tiles=buttons.filter(v=>v.x>W*.29)
  assert.equal(tiles.length,12);assert.equal(new Set(tiles.map(v=>v.y)).size,3)
  assert.equal(new Set(tiles.map(v=>v.x)).size,4)
  assert.deepEqual(displayInfo(1920,1080),['1920 x 1080 PX','SCALE 100% OF 1080P','ASPECT 100% OF 16:9'])
  assert.equal(displayInfo(1280,720)[1],'SCALE 66.7% OF 1080P')
  assert.equal(displayInfo(1024,768)[2],'ASPECT 75% OF 16:9')
  const probe=createCanvas(120,120).getContext('2d')
  probe.drawImage(logos.jellyfin,0,0)
  assert.deepEqual(Array.from(probe.getImageData(60,60,1,1).data),[255,191,0,255])
  const alpha=(x,y)=>probe.getImageData(x,y,1,1).data[3]
  assert(alpha(60,60)>200&&alpha(60,36)===0&&alpha(8,8)===0)
  const exact=(actual,expected)=>assert(Math.abs(actual-expected)<.001,JSON.stringify([actual,expected]))
  exact(tiles[0].h-Math.ceil(Math.min(24,tiles[0].w/9.5)*2.12),tiles[0].w*9/16)
  exact(gapUnit()*a/W,24*a/1920)
  exact(tiles[1].x-tiles[0].x-tiles[0].w,gapUnit())
  exact(tiles[4].y-tiles[0].y-tiles[0].h,gapUnit())
  assert(!settingsNode.children.some(n=>['Phosphor','Glow','Scanlines','Safe margins'].includes(n.name)))
  assert.deepEqual(pages.setup[2][2].opts,['Off','Low','High'])
 }
 if(a===1280){
  assert.equal(localId,13);assert.equal(fontNames[12],'VCR HD Vector')
  assert.equal(weights.length,fontNames.length);assert(loaded[12])
  assert.equal(defaults[5],9);choose(11);changeSetting(5);assert.equal(prefs[5],12)
  assert.equal(localStorage.getItem(fontKey),'VCR HD Vector')
  check();snap('vector');changeSetting(5);assert.equal(prefs[5],0);choose(9)
 }
 for(const mode of [0,1,2,3]){
  prefs[0]=mode;prefs[8]=mode%3;draw();check()
  if(mode===3){await new Promise(done=>setTimeout(done,180));draw();assert.equal(settingValue(0),'Ultra Compact');snap('ultra')}
  reveal(shows.children[1].children[0].children[0]);draw()
  for(let i=0;i<24;i++){check();move(1)}
  for(let i=0;i<24;i++){move(-1);check()}
  for(const r of rowsFor())if(r.node.children){r.node.open=false;r.node.last=null;r.node.gridRow=0}
  keys.Home()
 }
 prefs[0]=prefs[8]=1;draw()
 if(a===1920){
  const longNode=recent.children[2],oldShow=longNode.v.show
  longNode.v.show='A VERY LONG SHOW NAME THAT MUST SCROLL'
  const capture=[],fill=c.fillText
  c.fillText=function(...args){capture.push(args);return fill.apply(this,args)}
  draw();assert(capture.some(args=>args[0].startsWith('A VERY')&&args[0].endsWith('…')&&args.length===3))
  reveal(longNode);draw();moving.forEach(fn=>fn(marqueeStart+1500))
  const offsets=capture.filter(args=>args[0]===longNode.v.show&&args.length===3).map(args=>args[1])
  assert(offsets.length>=2&&offsets.at(-1)<offsets[0])
  c.fillText=fill;longNode.v.show=oldShow;keys.Home()
  const click=(n,detail)=>{
   const v=buttons.filter(b=>b.x>W*.29)[n]
   screenEl.onclick({clientX:(v.x+4)*a/W,clientY:(v.y+5)*b/H,detail})
  }
  click(0,1);assert(!play);click(0,2);assert(play)
  keys.ArrowDown();snap('audio');back();back();back()
  recent.open=false;keys.Home()
  assert.equal(back(),false)
  for(const section of [recent,recommended]){
   reveal(section);keys.ArrowRight();assert.equal(panel(),section)
   assert.equal(section.children.length,37)
   for(let batch=0;batch<3;batch++){
    const before=section.children.length
    keys.End();assert(cursor.more);check()
    if(!batch)snap('more')
    keys.ArrowRight();assert.equal(section.children.length,before+24)
    assert.equal(cursor,section.children[before-1]);assert(section.children.at(-1).more)
    check()
   }
   const selected=cursor
   keys.ArrowLeft();assert.equal(cursor,section);assert(!section.open)
   tap(5);assert.equal(cursor,selected);tap(1);assert.equal(cursor,section)
  }
  storeTV();keys.Home();restoreTV();draw()
  assert.equal(recent.children.length,109);assert.equal(recommended.children.length,109)
  keys.Home()
  assert(repeatDelay(2200)<repeatDelay(1100)&&repeatDelay(1100)<repeatDelay(0))
  keys.F2();check();snap('settings');settingsNode.open=false;keys.Home()
 }
 reveal(shows.children[0]);activate();check();snap('show')
 reveal(shows.children[0].children[0].children[0]);draw()
 for(let i=0;i<23;i++){move(1);check()}
 await new Promise(done=>setTimeout(done,120));draw();snap('episode')
 const episode=cursor,season=cursor.parent,show=season.parent
 const savedRow=firstRow,savedFirst=first
 move(1);assert.equal(cursor.v.ep,1);move(-1);assert.equal(cursor,episode)
 back();assert.equal(cursor,season);assert.equal(panel(),show);assert(!season.open);assert(show.open);assert(!rowsFor().some(r=>r.node===episode))
 move(1);assert.equal(cursor,show.children[1]);assert.equal(panel(),show);check();snap('sibling')
 activate();assert.equal(panel(),show.children[1]);move(1);const other=cursor
 back();move(-1);assert.equal(cursor,season);assert.equal(panel(),show)
 activate();assert.equal(cursor,episode);assert.equal(firstRow,savedRow);assert.equal(first,savedFirst)
 back();move(1);activate();assert.equal(cursor,other);back();move(-1);activate()
 storeTV();season.last=null;season.gridRow=0;keys.Home();restoreTV();draw()
 assert.equal(cursor,episode);assert.equal(firstRow,savedRow)
 back();back();assert.equal(panel(),shows);move(1);assert.equal(cursor,shows.children[1])
 move(-1);activate();assert.equal(cursor,season);activate();assert.equal(cursor,episode)
 keys.Enter();assert(play);const position=play.pos;keys.ArrowRight();assert.equal(play.pos,position+10);keys.ArrowLeft();assert.equal(play.pos,position);keys.ArrowDown();assert(trackMenu);keys.Enter();back();back();back();assert(!play)
 for(let i=0;i<3;i++)back()
 assert.equal(cursor,shows);assert(!shows.open);assert.equal(rowsFor().length,root.children.length)
 activate();activate();activate();assert.equal(cursor,episode)
 const clickRow=node=>buttons[visibleRows.findIndex(r=>r.node===node)].fn()
 clickRow(season);assert.equal(cursor,season);assert(!season.open)
 clickRow(season);assert.equal(cursor,episode);assert(season.open)
 clickRow(shows);assert.equal(cursor,shows);assert(!shows.open&&!show.open&&!season.open)
 assert.equal(rowsFor().length,root.children.length)
 clickRow(recent);assert(recent.open);back();assert(!recent.open)
 for(const r of rowsFor())if(r.node.children){r.node.open=false;r.node.last=null;r.node.gridRow=0}
 keys.Home();assert.equal(cursor,recent);console.log('passed',a,b)
}
},800)`)
