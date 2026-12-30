const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict')
const els={},shaders=[],phases=[]
let draws=0
const gl=new Proxy({
 getExtension:()=>true,getParameter:()=>8192,getShaderParameter:()=>true,getProgramParameter:()=>true,
 isContextLost:()=>false,checkFramebufferStatus:()=>1,FRAMEBUFFER_COMPLETE:1,createProgram:()=>({}),
 getUniformLocation:(_,key)=>key,uniform1f(key,v){if(key==='phase')phases.push(v)},
 shaderSource:(_,s)=>shaders.push(s),drawArrays:()=>draws++
},{get:(obj,k)=>obj[k]??(()=>({}))})
class Element{
 constructor(){Object.assign(this,{clientWidth:960,clientHeight:540,style:{},classList:{toggle(){},add(){},remove(){}}})}
 children=[];dataset={};append(...items){this.children.push(...items)}add(){}addEventListener(){}setAttribute(){}getBoundingClientRect(){return {width:960,height:540}}
 getContext(k){return k==='webgl2'?gl:{drawImage(){},getImageData(){return {data:new Uint8Array(4)}}}}
}
let next
const box={console,assert,document:{body:new Element(),querySelector:k=>els[k]??=new Element(),createElement:()=>new Element(),addEventListener(){}},
 window:{addEventListener(){},devicePixelRatio:1},localStorage:{setItem(){},getItem(){return null}},
 requestAnimationFrame:f=>next=f,Image:class{naturalWidth=1920;naturalHeight=1080;async decode(){}},ResizeObserver:class{observe(){}},Option:class{},setTimeout(){},clearTimeout(){}}
vm.createContext(box)
for(const file of ['grain.js','lab.js'])vm.runInContext(fs.readFileSync('docs/noise/'+file,'utf8'),box)
setImmediate(()=>{
 for(let t=0;t<1000;t+=4)next(t)
 assert.equal(draws,24)
 assert.equal(new Set(phases).size,24)
 vm.runInContext(`
 assert.equal($('#films').children.length,9)
 assert.equal(sampleId,'679')
 filmGroup(true)
 assert.equal($('#films').children.filter(e=>!e.hidden).length,4)
 filmGroup(false)
 assert.equal($('#films').children.filter(e=>!e.hidden).length,5)
 for(const id of Object.keys(names)){
  preset(id);freeze(true)
  const saved=exportText(),parsed=parseSettings(saved)
  preset(parsed.preset,parsed.values,parsed.frozen,parsed.frame)
  assert.equal(exportText(),saved)
 }
 const bad=settings();bad.parameters.rate=121
 assert.throws(()=>parseSettings(JSON.stringify(bad)))
 assert.throws(()=>parseSettings('{}'))
 compare(true);assert(state.compare)
 compare(false,true);assert(!raw.hidden)
 compare(false);assert(raw.hidden)
 `,box)
 next(1000)
 const frozenPhase=phases.at(-1)
 vm.runInContext('dirty=true',box)
 next(1050)
 assert.equal(phases.at(-1),frozenPhase)
 const paused=draws
 for(let t=1054;t<2000;t+=4)next(t)
 assert.equal(draws,paused)
 for(const rate of [1,8,12,18,24,30,60,90,120]){
  vm.runInContext('preset("classic",{rate:'+rate+'});assert.equal(parseSettings(exportText()).values.rate,'+rate+')',box)
  const start=draws
  for(let i=0;i<240;i++)next(3000+i*1000/240)
  assert.equal(draws-start,rate)
 }
 vm.runInContext('preset("classic",{rate:120})',box)
 const before=draws
 for(let i=0;i<60;i++)next(5000+i*1000/60)
 assert.equal(draws-before,60)
 assert.equal(shaders.length,2)
 if(process.env.DUMP)shaders.forEach((s,i)=>fs.writeFileSync('/tmp/grain-'+i,s))
 console.log('Nine samples, presets, freeze, imports, comparisons and 1–120 fps timing passed')
})
