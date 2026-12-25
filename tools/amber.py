from pathlib import Path
s=Path('archive/PoliView-Cinematic-v11.html').read_text()
def sub(a,b):
 global s
 assert a in s,a
 s=s.replace(a,b,1)
sub('Cinematic 11','Amber 12')
sub('<script>','<script src="stills.js"></script>\n<script>')
sub('Math.max(720,1240/aspect)','Math.max(800,1440/aspect)')
sub('aspect<1.33','aspect<1.22')
sub('Math.max(980,610/aspect)','Math.max(980,610/aspect)')
sub('[0,1,1,1,1,9','[0,2,1,0,1,9')
sub("[['home',2],['jelly',2],['shows',0],['seasons',0],['eps',2]]","[['home',0]]")
sub('#ffcb79','#ffcf3d')
for a,b in zip(['07100c','334136','101b16','405148','061008'],['181213','703d24','241915','97512a','181213']):sub('#'+a,'#'+b)
sub('function draw(){',Path('tools/gallery.js').read_text()+'\nfunction draw(){')
sub(' photo(play.img,0,0,W,H)',' frame(play,0,0,W,H)')
sub(' pages.ytresume[2]=',' if(browsing())return gallery()\n pages.ytresume[2]=')
s=s[:s.index(' let action=branch')]+s[s.index('\n}\nfunction move'):]
for key,body in [('move(d,seek=false)','if(browsing())return navigate(d)'),('activate()', 'if(browsing())return confirmGallery()'),('back()','if(browsing())return galleryBack()')]:
 sub('function '+key+'{','function '+key+'{\n '+body)
sub('play=null;jump(0)','play=null;stack.length=1;branch=-1;selectTab("Home")')
sub('End:()=>{','End:()=>{if(browsing()){menuFocus=null;focus="back";return draw()}')
sub('if(play||id<1','if(browsing())return selectEpisode(id-1)\n if(play||id<1')
sub('const count=items().length-1','const count=browsing()?media().length:items().length-1')
sub("ArrowLeft:()=>play?move(-1,true):back(),ArrowRight:()=>play?move(1,true):activate(),Enter:activate,' ':activate", "ArrowLeft:()=>horizontal(-1),ArrowRight:()=>horizontal(1),Enter:activate,' ':()=>{if(play)activate()}")
sub('Type a menu number to open it. Left goes back. Right opens.', 'Numbers select episodes. Press Back in a list to navigate the top menu with Left and Right.')
sub('Left, go back','Previous tab')
sub('Right, open','Next tab')
sub("if(digits&&e.key==='Enter')return commitNumber()", "if(digits&&e.key==='Enter')return commitNumber(true)")
sub('function commitNumber(){','function commitNumber(confirm=false){')
sub('if(browsing())return selectEpisode(id-1)','if(browsing())return selectEpisode(id-1,confirm)')
sub('else if(stack.length>1)jump(stack.length-2)','else if(stack.length>1){if(state().id==="setup")menuFocus="Settings";jump(stack.length-2)}')
Path('docs/index.html').write_text(s)
