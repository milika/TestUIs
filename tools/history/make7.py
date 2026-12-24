from pathlib import Path
import base64
s=Path('archive/PoliView-Tree-v6.html').read_text()
font=base64.b64encode(Path('fonts/Vector Waves.otf').read_bytes()).decode()
s=s.replace('</style>',"/* Vector Waves Regular by Darrell Flood, 2017 */\n@font-face{font-family:PV11;font-weight:400;src:url(data:font/otf;base64,"+font+") format('opentype')}\n</style>").replace('Tree 06','Tree 07').replace("'GNU Unifont','Vector by AE Type'","'GNU Unifont','Vector Waves','Vector by AE Type'").replace('400,400,400,400,400]','400,400,400,400,400,400]').replace('(578-start)/11','(578-start)/(fontNames.length-1)').replace('Math.max(0,fontNames.indexOf(localStorage.getItem(fontKey)))',"Math.max(0,fontNames.indexOf(localStorage.getItem(fontKey)||'Vector Waves'))")
Path('archive/PoliView-Tree-v7.html').write_text(s)
