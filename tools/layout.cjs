const {createCanvas,Image,Path2D,GlobalFonts}=require('@napi-rs/canvas'), fs=require('fs'),assert=require('assert')
let canvas=createCanvas(1,1),vw=1280,vh=720
canvas.getBoundingClientRect=()=>({width:vw,height:vh,left:0,top:0})
const style={setProperty(){}},nav={style,classList:{toggle(){}},children:Array.from({length:6},()=>({setAttribute(){},classList:{toggle(){}},addEventListener(){},blur(){}})),offsetHeight:0}
canvas.style=style
const document={querySelector:k=>k==='nav'?nav:canvas,createElement:()=>({}),body:{appendChild(){}},fonts:{load:async()=>[1]}}
const window={devicePixelRatio:1,addEventListener(){}},addEventListener=()=>{},setInterval=()=>{},ResizeObserver=class{observe(){}}
GlobalFonts.registerFromPath('fonts/VCR_OSD_MONO_1.001.ttf','PV9')
GlobalFonts.registerFromPath('fonts/orbitron.ttf','PV6')
const script=fs.readFileSync('docs/index.html','utf8').split('<script>')[1].split('</script>')[0]
eval(script+`
setTimeout(()=>{
 for(let [a,b,m] of [[390,780,1],[844,338,1],[360,568,1],[1024,768,0],[1920,1080,0],[2560,1080,0],[768,950,1]]){
 vw=a;vh=b;canvas.clientHeight=b;nav.offsetHeight=m*64;resize()
 assert.equal(canvas.width,a);assert.equal(canvas.height,b)
 const check=()=>{for(let v of buttons)assert(v.x>=0&&v.y>=0&&v.y+v.h<=H+1&&v.x+v.w<=W+1,JSON.stringify([a,b,W,H,v]))}
 check()
 if(m)assert.deepStrictEqual(pads.map(p=>p.textContent),['BACK','←','↑','OK','↓','→'])
 tap(4);assert.equal(item().ep,4);tap(2);assert.equal(item().ep,3)
 tap(1);assert.equal(state().id,'seasons');tap(5);assert.equal(item().ep,3)
 tap(5);assert(play);check();tap(2);assert(paused)
 const start=play.pos;tap(3);assert.equal(play.pos,start+10);tap(1);assert.equal(play.pos,start)
 tap(0);assert(!play);tap(3);assert(play);tap(0)
 assert(!('i' in keys));settings();state().i=5;draw();check();tap(0)
 console.log('passed',a,b)
 }
},400)`)
