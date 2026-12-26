"""Generate the Home shell from the sibling Amber demo, sharing fonts, art and player."""
from pathlib import Path
s=Path('docs/index.html').read_text()
def replace_block(start,end,code=''):
 global s
 a=s.index(start)
 s=s[:a]+code+'\n'+s[s.index(end,a):]
s=s.replace('Amber 12','Home v1').replace('src="stills.js"','src="../stills.js"')
s=s.replace('Press Back in a list to navigate the top menu with Left and Right.', 'Back selects the parent folder.').replace('Previous tab','Left').replace('Next tab','Right')
replace_block('const state=','function hit(', 'let branch=-1,exitFocus=false')
replace_block('function tree(){','const hero=')
replace_block('function paragraph(', 'const images=new Map()')
replace_block('function gallery(){','function draw(){',Path('docs/v1/tree.js').read_text())
replace_block(' if(browsing())return gallery()', 'let digits=', ' gallery()\n}')
replace_block(' if(browsing())return selectEpisode', 'function number(k)', ''' if(play)return
 const node=panel().children[id-1]
 if(node){reveal(node);if(confirm)return activate()}
 draw()
}''')
s=s.replace('browsing()?media().length:items().length-1','panel().children.length').replace("state().id==='setup'&&[5,6].includes(state().i)",'[5,6].includes(cursor.setting)')
s=s.replace("play.seen=true;play.pos=0;play=null","play.seen=true;play.pos=0;play=null;syncRecent()")
s=s.replace('target(e)?.fn()', 'target(e)?.fn(e)')
Path('docs/v1/index.html').write_text(s)
