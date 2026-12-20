"""Build local pose-specific transparent hand sprites. Existing character art is unchanged."""
import json,io
from pathlib import Path
from PIL import Image
import cairosvg
root=Path(__file__).resolve().parent
source=root.parent.parent/'production-v341'/'art'
manifest=json.loads((source/'manifest.json').read_text())
# Upright palm: anatomical right, thumb toward viewer right. Mirror for left.
# Coordinates in viewBox 100 x 128, wrist at 46,112. Finger tips point upwards.
shapes={
 'open':('M30 119 L30 99 C25 90 20 81 19 73 L15 45 Q14 38 20 36 Q26 35 28 43 L33 64 L30 22 Q30 14 37 14 Q44 14 44 22 L46 59 L47 14 Q47 6 54 6 Q61 6 61 14 L61 59 L64 24 Q65 17 71 18 Q77 19 77 27 L74 76 L83 62 Q89 55 94 60 Q99 65 94 73 L81 93 Q76 101 67 105 L67 119 Z','M34 76 Q46 70 61 76 M62 92 Q64 82 73 77 M45 61 L45 67 M60 60 L60 67'),
 'fist':('M30 119 L30 102 Q19 95 18 81 L18 52 Q18 42 29 41 Q29 29 40 30 Q47 23 55 30 Q65 25 72 33 Q84 32 86 45 L86 70 Q94 75 88 86 L70 105 L70 119 Z','M30 44 L31 61 M45 34 L45 57 M59 34 L59 55 M73 40 L72 58 M27 69 Q46 55 67 64 Q78 68 72 78 L51 90 M36 91 Q45 98 56 98'),
 'point':('M30 119 L30 101 Q20 91 20 78 L21 58 Q22 48 32 49 L34 17 Q34 9 42 9 Q50 9 50 18 L51 56 Q58 46 65 52 Q75 48 79 58 Q88 57 91 69 L90 84 Q84 99 68 106 L68 119 Z','M51 58 L50 74 M65 57 L64 76 M78 62 L76 78 M29 83 Q45 72 58 82 M48 96 Q58 97 65 91'),
 'thumbs-up':('M30 119 L30 100 Q17 91 19 70 L24 49 Q28 42 36 45 L44 45 L53 35 Q59 26 59 11 Q60 4 68 5 Q77 6 77 17 L75 44 Q90 44 91 57 L88 84 Q83 98 68 106 L68 119 Z','M42 46 Q48 54 46 66 M50 63 L85 63 M50 75 L86 76 M51 87 L78 88 M31 92 Q43 100 57 98'),
 'grip':('M31 119 L31 103 Q19 93 19 80 L19 53 Q20 42 29 42 Q34 31 43 36 Q53 27 61 36 Q72 30 78 41 Q89 38 91 53 L88 72 Q87 79 80 83 L71 104 L70 119 Z','M30 45 Q37 51 36 65 L36 75 M44 39 Q51 49 49 62 L49 71 M60 40 Q66 47 64 62 L64 68 M77 44 L76 62 M27 82 Q47 69 63 76 Q73 83 60 91 L44 97'),
 'handshake':('M30 119 L30 101 Q16 94 17 79 L24 54 Q28 45 39 47 L51 37 Q57 31 64 37 L81 51 Q87 56 83 65 L91 74 Q95 82 86 89 L70 105 L68 119 Z','M39 47 Q46 53 52 61 L65 53 Q72 50 79 58 M77 67 L85 76 M70 78 L80 86 M60 89 L69 97 M27 78 Q42 70 54 80'),
 'flat':('M30 119 L30 100 Q24 90 20 72 L18 33 Q18 25 24 25 Q30 25 30 33 L34 57 L33 17 Q33 9 40 9 Q47 9 47 17 L48 56 L49 12 Q49 5 56 5 Q63 5 63 13 L63 56 L65 22 Q65 15 72 15 Q79 16 79 24 L78 75 L85 58 Q89 52 95 57 Q100 63 94 73 L80 94 Q76 103 68 106 L68 119 Z','M34 75 Q47 69 63 75 M62 91 Q65 80 75 76 M47 57 L47 65 M63 57 L63 65'),
 'pinch':('M30 119 L30 100 Q19 92 18 77 L18 52 Q19 45 26 45 Q33 46 33 53 L34 68 L38 30 Q39 22 46 23 Q54 23 54 31 L50 61 L61 46 Q68 38 77 43 Q86 48 83 57 L75 69 Q72 74 66 69 Q61 65 65 59 L68 54 L58 70 Q53 78 60 84 Q68 89 76 79 L83 69 Q89 62 95 67 Q100 73 95 81 L81 99 Q76 105 68 108 L68 119 Z','M35 78 Q46 75 53 83 M55 93 Q64 98 75 94 M35 68 L34 72'),
}
for style,spec in manifest.items():
 atlas=Image.open(source/(style+'.png')).convert('RGBA');poses={}
 glove=style=='advanced-stickman';skin='#fffaf0' if glove else '#e9a478';shadow='#dedbd0' if glove else '#b76b49';ink='#171719' if glove else '#412b24';stroke=3.4 if glove else 2.7
 for i,(pose,(outline,details)) in enumerate(shapes.items()):
  for j,side in enumerate(('L','R')):
   trans='' if side=='L' else 'translate(100 0) scale(-1 1)'
   svg=f'''<svg xmlns="http://www.w3.org/2000/svg" width="100" height="128" viewBox="0 0 100 128"><defs><clipPath id="h"><path d="{outline}"/></clipPath></defs><g transform="{trans}" stroke="{ink}" stroke-linejoin="round" stroke-linecap="round"><path d="{outline}" fill="{skin}" stroke-width="{stroke}"/><g clip-path="url(#h)"><path d="M16 23 Q31 76 38 94 Q51 107 78 99 L77 124 L18 124Z" fill="{shadow}" stroke="none" opacity=".60"/><path d="M52 19 L52 46 M69 30 L68 48" stroke="#fff" opacity=".25" stroke-width="3" fill="none"/></g><path d="{details}" fill="none" stroke-width="{stroke*.65}"/><path d="{outline}" fill="none" stroke-width="{stroke}"/>{'<path d="M27 104 Q47 108 71 103 L71 119 Q49 125 27 119Z" fill="#fffaf0" stroke-width="3"/>' if glove else ''}</g></svg>'''
   # Resample to atlas pixel coordinates; preserve intended anatomy and make it proportional to old art.
   size=(78,100) if not glove else (92,118)
   im=Image.open(io.BytesIO(cairosvg.svg2png(bytestring=svg.encode(),output_width=size[0]*3,output_height=size[1]*3))).convert('RGBA').resize(size,Image.Resampling.LANCZOS)
   x=2+((i%4)*2+j)*120;y=650+(i//4)*140;atlas.paste(im,(x,y));a=[(46 if side=='L' else 54)*size[0]/100,112*size[1]/128];b=[(46 if side=='L' else 54)*size[0]/100,12*size[1]/128]
   poses['hand'+side+'_'+pose]={'rect':[x,y,*size],'sourceRect':[0,0,*size],'a':a,'b':b,'pose':pose,'side':side}
 spec['parts'].update(poses);atlas.save(root/(style+'.png'))
(root/'manifest.json').write_text(json.dumps(manifest,indent=2))
