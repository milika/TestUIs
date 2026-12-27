// Exercise the WebGL animation scheduler without a browser or GPU.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm')
let id=0,uploads=0,passes=0,clock
const queue=new Map()
const gl=new Proxy({
 getShaderParameter:()=>true,getProgramParameter:()=>true,getUniformLocation:(_,name)=>name,
 getExtension:()=>true,checkFramebufferStatus:()=>1,FRAMEBUFFER_COMPLETE:1,
 texImage2D(...args){if(args.length===6)uploads++},
 drawArrays(){passes++},uniform1f(k,v){if(k==='frameClock')clock=v}
},{get:(target,k)=>target[k]??(()=>({}))})
const output={style:{},getContext:()=>gl,setAttribute(){},addEventListener(){}}
const context={console,document:{createElement:()=>output},
 requestAnimationFrame:fn=>{queue.set(++id,fn);return id},cancelAnimationFrame:i=>queue.delete(i)}
vm.runInNewContext(fs.readFileSync('docs/v2/crt-trinity.js','utf8'),context)
const crt=context.createTrinity({width:1920,height:1080},{appendChild(){}})
function step(t){
 assert.equal(queue.size,1)
 const [i,fn]=queue.entries().next().value
 queue.delete(i);fn(t)
}
crt.render(1);step(0);assert.equal(output.style.opacity,'0.5')
assert.equal(passes,5);assert.equal(uploads,1)
for(let i=1;i<=60;i++)step(i*1000/60)
assert.equal(crt.fps,60);assert.equal(clock,60)
assert.equal(passes,65);assert.equal(uploads,1)
crt.render(2);crt.render(2);step(1020)
assert.equal(uploads,2);assert.equal(output.style.opacity,'1')
crt.render(0);assert.equal(queue.size,0);assert.equal(output.style.display,'none')
console.log('CRT animation, cached passes, FPS, blending and Off passed')
