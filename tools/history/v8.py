from pathlib import Path
s=Path('archive/PoliView-Tree-v7.html').read_text()
def rep(a,b):
 global s
 assert a in s,a
 s=s.replace(a,b)
rep('Tree 07','Tree 08')
rep('Vector by AE Type','Custom font')
rep("'.ttf,.otf,.woff,.woff2'","'.ttf,.otf'")
s=s[:s.index('let localError')]+"""let localError=false,customFace=null,customName='',fontStatus='',generation=0
function fontStore(record){
 return new Promise((resolve,reject)=>{
  const req=indexedDB.open('PoliViewTV.fonts',1)
  req.onupgradeneeded=()=>req.result.createObjectStore('fonts')
  req.onerror=req.onblocked=()=>reject()
  req.onsuccess=()=>{
   const db=req.result,tx=db.transaction('fonts',record?'readwrite':'readonly'),store=tx.objectStore('fonts')
   const op=record?store.put(record,'custom'):store.get('custom')
   tx.oncomplete=()=>{db.close();resolve(op.result)}
   tx.onabort=()=>{db.close();reject()}
  }
 })
}
async function install(record,token){
 const face=await new FontFace('PV'+localId,record.bytes).load()
 if(token!==generation)return false
 if(customFace)document.fonts.delete(customFace)
 document.fonts.add(face);customFace=face;customName=record.name
 loaded[localId]=true;localError=false
 return true
}
picker.onchange=async()=>{
 const file=picker.files[0];if(!file)return
 picker.value=''
 const token=++generation
 try{
  if(!/\\.(ttf|otf)$/i.test(file.name))throw Error()
  const record={name:file.name,bytes:await file.arrayBuffer()}
  if(!await install(record,token))return
  prefs[5]=localId;branch=-1;fontStatus='';draw()
  try{await fontStore(record);saveFont();fontStatus='Saved in this browser'}
  catch{fontStatus='Session only'}
 }catch{localError=true;fontStatus='Invalid font. Try another file.'}
 draw()
}
"""+s[s.index('function loadLocal()'):]
rep('if(i!==localId)saveFont()','saveFont()')
rep("'Font','Reset defaults'","'Font','Custom font','Reset defaults'")
rep("fontNames,['Reset']","fontNames,['Load'],['Reset']")
rep('defaults=[0,0,1,1,1,0,0]','defaults=[0,0,1,1,1,11,0,0]')
rep('function saveFont(){',"""fontStore().then(async r=>{
 if(generation)return
 if(r)await install(r,0)
 if(!loaded[localId]&&prefs[5]===localId)prefs[5]=11
 draw()
}).catch(()=>{if(!loaded[localId]&&prefs[5]===localId)prefs[5]=11;draw()})
function saveFont(){""")
rep('if(face===5){','if(face===5||face===11){')
rep('c.lineWidth=h*.071','c.lineWidth=h*(face===11?.037:.071)')
rep("actualBoundingBoxAscent||70","actualBoundingBoxAscent||70")
rep('if(s.i===5){\n  const start',"""if(s.i===6){
  txt('OTF / TTF',x,base+50,14,dim)
  txt(customName.toUpperCase().replace(/[^A-Z0-9 .-]/g,'-').slice(0,30)||'No file selected',x,base+90,12,fg,1.08,.13,0)
  if(customFace){
   txt('POLIVIEW',x,base+139,26,fg,1.1,.14,localId)
   txt('01  THE SIGNAL',x,base+189,16,fg,1.1,.14,localId)
  }
  txt(fontStatus,x,base+237,11,localError?amber:dim,1.08,.13,0)
  txt(customFace?'OK  Replace font':'OK  Choose file',x,base+287,14,amber,1.1,.13,0)
  hit(x-8,base+265,400,65,loadLocal)
 }else if(s.i===5){
  const start""")
rep('L  Load AE Vector','L  Load OTF / TTF')
rep("'Press OK to cycle through fonts.','Restore","'Press OK to cycle through fonts.','','Restore")
rep('if(i===6)prefs=defaults.slice();else prefs[i]=(prefs[i]+1)%v.opts.length;if(i===5||i===6)saveFont()', 'if(i===6)return loadLocal();if(i===7){prefs=defaults.slice();saveFont()}else prefs[i]=(prefs[i]+1)%v.opts.length')
rep("setting?'Change'","setting?(s.i===6?'Load':'Change')")
rep("state().i===5&&e.key.toLowerCase()", "[5,6].includes(state().i)&&e.key.toLowerCase()")
rep("if(localError", "if(localError") if 'if(localError' in s else None
rep("txt('OK  Cycle     L  Load OTF / TTF',x,605,11,dim)", "txt(localError?fontStatus:'OK  Cycle     L  Load OTF / TTF',x,605,11,localError?amber:dim)")
rep("picker.type='file';","picker.hidden=true;document.body.appendChild(picker);picker.type='file';")
Path('archive/PoliView-Tree-v8.html').write_text(s)
