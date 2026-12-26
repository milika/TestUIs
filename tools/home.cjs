const {createCanvas,Image,Path2D,GlobalFonts}=require('@napi-rs/canvas'), fs=require('fs'),assert=require('assert')
let canvas=createCanvas(1,1),vw=1440,vh=1080
canvas.getBoundingClientRect=()=>({width:vw,height:vh,left:0,top:0})
const style={setProperty(){}},nav={style,classList:{toggle(){}},children:Array.from({length:6},()=>({setAttribute(){},classList:{toggle(){}},addEventListener(){},blur(){}})),offsetHeight:0}
canvas.style=style
const document={querySelector:k=>k==='nav'?nav:canvas,createElement:()=>({}),body:{appendChild(){}},fonts:{load:async()=>[1]}}
const window={devicePixelRatio:1,addEventListener(){}},addEventListener=()=>{},setInterval=()=>{},ResizeObserver=class{observe(){}}
GlobalFonts.registerFromPath('fonts/VCR_OSD_MONO_1.001.ttf','PV9')
GlobalFonts.registerFromPath('fonts/orbitron.ttf','PV6')
const script=fs.readFileSync('docs/v1/index.html','utf8').split('<script>')[1].split('</script>')[0]
eval(fs.readFileSync('docs/stills.js','utf8')+script+`
setTimeout(async()=>{
 for(let [a,b,m] of [[2048,887,0],[1440,1080,0],[390,780,1],[844,338,1],[360,568,1],[1024,768,0],[1920,1080,0],[2560,1080,0],[768,950,1]]){
 vw=a;vh=b;canvas.clientHeight=b;nav.offsetHeight=m*64;resize()
 assert.equal(canvas.width,a);assert.equal(canvas.height,b)
 const check=()=>{for(let v of buttons)assert(v.x>=0&&v.y>=0&&v.y+v.h<=H+1&&v.x+v.w<=W+1,JSON.stringify([a,b,W,H,v]))}
 check()
 assert.equal(cursor,recent);assert.equal(panel().children.length,12)
 function snap(n){if(process.env.SNAP)fs.writeFileSync('../home'+a+n+'.png',canvas.toBuffer('image/png'))}
 if(a===2048){
  const click=(n,detail)=>{
   const tile=buttons.filter(b=>b.x>W/4)[n]
   screenEl.onclick({clientX:(tile.x+5)*a/W,clientY:(tile.y+5)*b/H,detail})
  }
  click(1,1);assert(!play);assert.equal(cursor.v,resume[1])
  click(1,2);assert.equal(play,resume[1]);back();recent.open=false
  cursor=shows;draw();click(0,1);assert.equal(panel(),shows)
  click(0,2);assert.equal(panel(),shows.children[0])
  click(0,1);click(0,2);assert.equal(panel().children.length,24)
  for(let i=0;i<12;i++)move(1)
  assert.equal(firstRow,0);move(1);assert.equal(firstRow,1)
  for(let i=0;i<4;i++)move(1)
  assert.equal(firstRow,2)
  for(let i=0;i<9;i++)move(-1)
  assert.equal(firstRow,1)
  assert.deepEqual([0,1450,2450,4350,5800].map(t=>marqueeOffset(90,t)),[0,45,90,45,0])
  for(const r of rowsFor())if(r.node.children)r.node.open=false
  keys.Home()
 }
 snap('');tap(1);tap(5);assert.equal(cursor,recent);tap(3);tap(4);assert.equal(cursor.v,resume[0])
 tap(3);assert(play);tap(0);tap(0);assert.equal(cursor,recent);assert(recent.open)
 reveal(shows);activate();move(1);activate();snap('seasons');check()
 move(1);assert.equal(panel(),shows.children[0]);assert.equal(panel().children.indexOf(cursor),0)
 activate();assert.equal(panel().children.length,24)
 if(a===2048){
  const la=shows.children[1],origins=shows.children[3]
  reveal(origins);activate();move(1);assert.equal(panel(),origins);assert.equal(cursor.name,'Season 1');snap('folder')
  activate();assert.equal(panel().children.length,18);back()
  reveal(la.children[0].children[7]);draw()
  await new Promise(done=>setTimeout(done,250));draw()
  assert.equal(buttons.filter(b=>b.x>W/4).length,12);snap('episode')
  la.open=la.children[0].open=origins.open=false
  reveal(shows.children[0].children[0]);draw()
 }
 const height=H-(W<1020?81:165)-20
 const visible=Math.floor(height/(W<1020?34:31))
 function checkScroll(){
  const rows=rowsFor(),y=(rows.findIndex(r=>r.node===cursor)-first+.5)/visible
  assert(first===0||y>=.2);assert(first+visible>=rows.length||y<=.8)
 }
 for(let i=0;i<24;i++){move(1);checkScroll()}
 for(let i=0;i<18;i++){move(-1);checkScroll()}
 for(let i=0;i<18;i++){move(1);checkScroll()}
 await new Promise(done=>setTimeout(done,120));draw();assert([...images.values()].every(im=>im.naturalWidth));snap('list');assert.equal(cursor.v.ep,24);check()
 move(1);activate();assert.equal(panel().children.length,8)
 assert(shows.children[0].children.every(s=>s.open));assert(recent.open)
 keys.End();activate();check();move(1);activate();activate();activate();assert.equal(prefs[0],0)
 for(const r of rowsFor())if(r.node.children)r.node.open=false
 keys.Home();assert.equal(first,0);console.log('passed',a,b)
 }
},900)`)
