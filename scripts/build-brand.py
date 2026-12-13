"""Build original editable vector identity; optional PNG export with PyMuPDF.
Requires fonttools; rendering additionally requires pymupdf. No network calls.
"""
from pathlib import Path
import json
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'public' / 'brand'
OUT.mkdir(parents=True, exist_ok=True)
DOC = ROOT / 'docs' / 'brand'
INK = '#18181b'
# Turtle seen from above. Separate shell plates leave true transparent seams.
# No masks, strokes or raster images: the silhouette also exports reliably to PNG.
MARK = ('<path d="M36 15V9a8 8 0 0 1 16 0v6Z M24 22 13 15q-5-3-5 3v4l14 10Z M64 22l11-7q5-3 5 3v4L66 32Z M24 48 13 57q-4 3-1 7l2 2 15-9Z M64 48l11 9q4 3 1 7l-2 2-15-9Z M39 59l5 12 5-12Z"/>'
 '<path d="M45.5 12c8 .4 15 4 19 10l-10 6-9-6Z M67 25c2 4 3 9 2 15-.2 5-1 9-3 13l-9-8V31Z M64 56c-4 5-10 8-18.5 8v-9l9-6Z M42.5 64c-8.5 0-14.5-3-18.5-8l9.5-7 9 6Z M22 53c-2-4-2.8-8-3-13-1-6 0-11 2-15l10 6v14Z M23.5 22c4-6 11-9.6 19-10v10l-9 6Z M44 26l9 5.5v13L44 50l-9-5.5v-13Z"/>')
FONTS = {}
for weight, name in [('regular','PT_Sans-Web-Regular.ttf'),('bold','PT_Sans-Web-Bold.ttf')]:
    font=TTFont(ROOT/'public'/'fonts'/name)
    FONTS[weight]=(font,font.getGlyphSet(),font.getBestCmap())

def label(text,x,y,size=18,color=INK,weight='regular'):
    font,glyphs,cmap=FONTS[weight]
    scale=size/font['head'].unitsPerEm
    cursor=0; paths=[]; previous=None
    kern={}
    if 'kern' in font:
        for table in font['kern'].kernTables:
            kern.update(table.kernTable)
    for ch in text:
        name=cmap.get(ord(ch))
        if name is None: raise ValueError(f'Missing glyph: {ch}')
        cursor+=kern.get((previous,name),0)
        pen=SVGPathPen(glyphs); glyphs[name].draw(pen)
        path=pen.getCommands()
        if path:paths.append(f'<path transform="translate({cursor} 0)" d="{path}"/>')
        cursor+=font['hmtx'].metrics[name][0]
        previous=name
    return f'<g aria-label="{text}" fill="{color}" transform="translate({x} {y}) scale({scale} {-scale})">'+''.join(paths)+'</g>'

def mark(x,y,size,color=INK):
    return f'<g fill="{color}" transform="translate({x} {y}) scale({size/88})">{MARK}</g>'

def svg(body,width,height,title):
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {width} {height}" role="img" aria-labelledby="title"><title id="title">{title}</title>{body}</svg>\n'

for name,color in [('mark.svg',INK),('mark-inverse.svg','#ffffff')]:
    (OUT/name).write_text(svg(mark(0,0,88,color),88,72,'DevOps Practice — turtle mark'))
for language,tagline in [('en','Learn. Build. Interview.'),('ru','Обучение, практика и подготовка к интервью.')]:
    for inverse in [False,True]:
        color='#ffffff' if inverse else INK
        body=mark(24,28,136,color)+label('DevOps Practice',196,91,76,color,'bold')+label(tagline,199,139,25 if language=='en' else 23,color)
        name=f'wordmark-{language}'+('-inverse' if inverse else '')+'.svg'
        (OUT/name).write_text(svg(body,790,180,'DevOps Practice — '+tagline))

(ROOT/'public/icon.svg').write_text(svg(f'<rect width="88" height="88" rx="16" fill="{INK}"/>'+mark(8,15,72,'#ffffff'),88,88,'DevOps Practice'))
body='<rect width="1440" height="1020" fill="#ffffff"/>'
body+=label('DEVOPS PRACTICE / IDENTITY',80,68,15,'#71717a','bold')
body+=label('01',1320,68,15,'#71717a')
body+='<path d="M80 96H1360" stroke="#e4e4e7"/>'
body+=mark(80,164,148)+label('DevOps Practice',270,230,88,INK,'bold')
body+=label('Learn. Build. Interview.',273,287,32)
body+=label('Обучение, практика и подготовка к интервью.',273,335,25,'#626268')
body+=f'<rect x="80" y="416" width="1280" height="250" rx="8" fill="{INK}"/>'
body+=mark(124,478,130,'#ffffff')+label('DevOps Practice',298,542,72,'#ffffff','bold')+label('Learn. Build. Interview.',301,591,27,'#ffffff')
body+=label('ЗНАК / РЕАЛЬНЫЙ РАЗМЕР',80,733,14,'#71717a','bold')
for x,size in [(84,16),(210,24),(354,32),(530,48),(740,72)]:
    body+=mark(x,782,size)+label(f'{size} px',x,891,15,'#626268')
body+=label('ЧЕРЕПАХА',1010,809,31,INK,'bold')+label('устойчивый прогресс',1013,851,18,'#626268')
body+='<path d="M80 936H1360" stroke="#e4e4e7"/>'
body+=label('PT Sans · кириллица + Latin · SIL Open Font License 1.1',80,976,16,'#626268')
body+=label('Чёрный. Белый. Практика.',1050,976,16,'#626268')
board=DOC/'identity-board.svg';board.write_text(svg(body,1440,1020,'DevOps Practice — знак, надпись RU / EN, инверсия и малые размеры'))
manifest={"name":"DevOps Practice","symbol":"turtle — steady progress; personal choice of project creator","tagline_en":"Learn. Build. Interview.","tagline_ru":"Обучение, практика и подготовка к интервью.","mark_viewbox":[88,72],"minimum_symbol_pixels":16,"minimum_wordmark_width":{"en":320,"ru":400},"clear_space":"at least 12/88 of symbol width","font":"PT Sans","font_license":"SIL OFL 1.1","colors":{"ink":INK,"white":"#ffffff","neutral":"#71717a"},"production":"hand-authored vector paths and outlined licensed font glyphs; no embedded raster","localization_status":"RU/EN course and library content implemented in 1.6.0; editorial review remains independent"}
(OUT/'identity.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+'\n')
try:
    import fitz
    files=[board,*OUT.glob('wordmark-*.svg'),OUT/'mark.svg',OUT/'mark-inverse.svg']
    for f in files:
        doc=fitz.open(stream=f.read_bytes(),filetype='svg')
        pdf=fitz.open('pdf',doc.convert_to_pdf())
        pdf[0].get_pixmap(matrix=fitz.Matrix(1,1),alpha=True).save(f.with_suffix('.png'))
        pdf.close();doc.close()
    for size in [16,24,32,48,64,180]:
        d=fitz.open(stream=(ROOT/'public/icon.svg').read_bytes(),filetype='svg')
        pdf=fitz.open('pdf',d.convert_to_pdf())
        pdf[0].get_pixmap(matrix=fitz.Matrix(size/88,size/88),alpha=True).save(OUT/f'favicon-{size}.png')
        pdf.close();d.close()
except ImportError:
    print('Vector files ready. Install pymupdf to export PNG previews.')
print('Brand assets ready:',OUT)
