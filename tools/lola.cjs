const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict')
const els={},shaders=[]
let draws=0
const gl=new Proxy({
 getExtension:()=>true,getParameter:()=>8192,getShaderParameter:()=>true,getProgramParameter:()=>true,
 isContextLost:()=>false,checkFramebufferStatus:()=>1,FRAMEBUFFER_COMPLETE:1,createProgram:()=>({}),
 shaderSource:(_,s)=>shaders.push(s),drawArrays:()=>draws++
},{get:(obj,k)=>obj[k]??(()=>({}))})
class Element{
 constructor(){Object.assign(this,{clientWidth:960,clientHeight:540,style:{},classList:{toggle(){},add(){},remove(){}}})}
 append(){}add(){}addEventListener(){}setAttribute(){}getBoundingClientRect(){return {width:960,height:540}}
 getContext(k){return k==='webgl2'?gl:{drawImage(){},getImageData(){return {data:new Uint8Array(4)}}}}
}
let next
const box={console,assert,document:{body:new Element(),querySelector:k=>els[k]??=new Element(),createElement:()=>new Element(),addEventListener(){}},
 window:{addEventListener(){},devicePixelRatio:1},localStorage:{setItem(){},getItem(){return null}},
 requestAnimationFrame:f=>next=f,Image:class{naturalWidth=1920;naturalHeight=1080;async decode(){}},ResizeObserver:class{observe(){}},Option:class{},setTimeout(){},clearTimeout(){}}
vm.createContext(box)
for(const file of ['lola.js','lab.js'])vm.runInContext(fs.readFileSync('docs/crt/'+file,'utf8'),box)
setImmediate(()=>{
 next(10);assert(draws>0)
 vm.runInContext(`
 for(const id of Object.keys(names)){
  preset(id);renderFrame()
  const saved=exportText(),parsed=parseSettings(saved)
  preset(parsed.preset,parsed.values)
  assert.equal(exportText(),saved)
 }
 const bad=settings();bad.parameters.glow=3
 assert.throws(()=>parseSettings(JSON.stringify(bad)))
 assert.throws(()=>parseSettings('{}'))
 compare(true);renderFrame();assert(state.compare)
 compare(false,true);assert(!raw.hidden)
 compare(false);assert(raw.hidden)
 assert.equal(currentScene().w,960)
 assert.equal(currentScene().h,540)
 `,box)
 assert.equal(shaders.length,12)
 if(process.env.DUMP)shaders.forEach((s,i)=>fs.writeFileSync('/tmp/lola-'+i,s))
 console.log('8 presets, invalid imports, preview states and render calls passed')
})
