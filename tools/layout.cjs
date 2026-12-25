const {createCanvas,Image,Path2D,GlobalFonts}=require('@napi-rs/canvas'), fs=require('fs'),assert=require('assert')
let canvas=createCanvas(1,1),vw=1440,vh=1080
canvas.getBoundingClientRect=()=>({width:vw,height:vh,left:0,top:0})
const style={setProperty(){}},nav={style,classList:{toggle(){}},children:Array.from({length:6},()=>({setAttribute(){},classList:{toggle(){}},addEventListener(){},blur(){}})),offsetHeight:0}
canvas.style=style
const document={querySelector:k=>k==='nav'?nav:canvas,createElement:()=>({}),body:{appendChild(){}},fonts:{load:async()=>[1]}}
const window={devicePixelRatio:1,addEventListener(){}},addEventListener=()=>{},setInterval=()=>{},ResizeObserver=class{observe(){}}
GlobalFonts.registerFromPath('fonts/VCR_OSD_MONO_1.001.ttf','PV9')
GlobalFonts.registerFromPath('fonts/orbitron.ttf','PV6')
const script=fs.readFileSync('docs/index.html','utf8').split('<script>')[1].split('</script>')[0]
eval(fs.readFileSync('docs/stills.js','utf8')+script+`
setTimeout(()=>{
 for(let [a,b,m] of [[1440,1080,0],[390,780,1],[844,338,1],[360,568,1],[1024,768,0],[1920,1080,0],[2560,1080,0],[768,950,1]]){
 vw=a;vh=b;canvas.clientHeight=b;nav.offsetHeight=m*64;resize()
 assert.equal(canvas.width,a);assert.equal(canvas.height,b)
 const check=()=>{for(let v of buttons)assert(v.x>=0&&v.y>=0&&v.y+v.h<=H+1&&v.x+v.w<=W+1,JSON.stringify([a,b,W,H,v]))}
 check()
 if(m)assert.deepStrictEqual(pads.map(p=>p.textContent),['BACK','←','↑','OK','↓','→'])
 if(a===1440)assert.equal([...images.values()].filter(im=>im.naturalWidth).length,12)
 if(process.env.SNAP)fs.writeFileSync('../amber'+a+'.png',canvas.toBuffer('image/png'))
 tap(2);assert.equal(selected,22);tap(4);assert.equal(selected,23)
 tap(1);tap(5);keys[' ']();assert(!play);assert.equal(focus,'e23')
 buttons.at(-1).fn();buttons.at(-1).fn();assert(!play)
 rowsFor(media()).find(r=>r.id==='e23').fn();assert(!play)
 tap(0);assert.equal(menuFocus,'Shows')
 tap(1);assert.equal(menuFocus,'Settings');tap(5);tap(5);assert.equal(menuFocus,'Movies')
 assert(tv());tap(4);assert.equal(category,'Movies');assert(!menuFocus)
 tap(5);assert(!play);tap(0);tap(1);tap(3);assert(tv())
 number('2');number('4');assert(!play);assert.equal(selected,23)
 tap(3);assert(play);assert.equal(play.ep,24);check();tap(2);assert(paused)
 const start=play.pos;tap(3);assert.equal(play.pos,start+10);tap(1);assert.equal(play.pos,start)
 keys.ArrowLeft();assert.equal(play.pos,start)
 tap(0);assert(!play);assert(!menuFocus)
 tap(4);assert.equal(focus,'t1');tap(5);assert.equal(focus,'t1');tap(3);assert.equal(media().length,8)
 selectSeason(0);number('2');commitNumber(true);assert.equal(play.ep,2);tap(0)
 keys.End();tap(3);assert.equal(menuFocus,'Shows');tap(0);assert(!menuFocus)
 settings();state().i=5;draw();check();tap(0)
 for(let t of ['Movies','Home','YouTube','Shows']){selectTab(t);check()}
 selectEpisode(23,false)
 console.log('passed',a,b)
 }
},600)`)
