"""Rebuild paired hands from one master per pose; no external services."""
from pathlib import Path
import json,io
from PIL import Image, ImageOps, ImageChops
import cairosvg
root=Path(__file__).resolve().parent
source=root.parent.parent/'production-v346'/'art'
m=json.loads((source/'manifest.json').read_text())
report={}
for style,spec in m.items():
    atlas=Image.open(source/(style+'.png')).convert('RGBA');p=spec['parts'];glove=style=='advanced-stickman'
    spec['handAxisLength']=80 if glove else 70
    w,h=p['handL_open']['rect'][2:]
    # relaxed palm: bent fingers, same wrist, ink, fill and cuff as open palm.
    skin='#fffaf0' if glove else '#e9a478';shadow='#dedbd0' if glove else '#b76b49';ink='#171719' if glove else '#412b24';stroke=3.4 if glove else 2.7
    outline='M30 119 L30 100 Q23 92 22 79 L18 58 Q17 50 23 49 Q29 49 31 57 L35 68 L32 39 Q31 31 38 30 Q45 30 46 38 L49 63 L48 29 Q48 21 55 21 Q62 21 63 29 L63 62 L66 40 Q67 32 74 34 Q81 35 80 43 L77 77 L84 64 Q89 57 95 62 Q100 68 94 75 L81 94 Q76 103 67 106 L67 119 Z'
    details='M35 70 Q47 64 62 72 M48 64 L49 71 M63 63 L63 70 M63 92 Q65 82 74 77'
    svg=f'''<svg xmlns="http://www.w3.org/2000/svg" width="100" height="128" viewBox="0 0 100 128"><defs><clipPath id="h"><path d="{outline}"/></clipPath></defs><g stroke="{ink}" stroke-linejoin="round" stroke-linecap="round"><path d="{outline}" fill="{skin}" stroke-width="{stroke}"/><g clip-path="url(#h)"><path d="M16 23 Q31 76 38 94 Q51 107 78 99 L77 124 L18 124Z" fill="{shadow}" stroke="none" opacity=".60"/></g><path d="{details}" fill="none" stroke-width="{stroke*.65}"/><path d="{outline}" fill="none" stroke-width="{stroke}"/>{'<path d="M27 104 Q47 108 71 103 L71 119 Q49 125 27 119Z" fill="#fffaf0" stroke-width="3"/>' if glove else ''}</g></svg>'''
    relaxed=Image.open(io.BytesIO(cairosvg.svg2png(bytestring=svg.encode(),output_width=w*3,output_height=h*3))).convert('RGBA').resize((w,h),Image.Resampling.LANCZOS)
    # Free unused strip beneath previous hand poses? use last atlas row at x=2,122 y=930 is too short. Old relaxed rect slots differ, so use free row x=482/602 y=650? occupied. Expand atlas vertically to 1152, retain all existing UV by regenerating manifest at load.
    new=Image.new('RGBA',(1024,1152));new.paste(atlas,(0,0));atlas=new;spec['atlasSize']=[1024,1152]
    poses=['relaxed','open','fist','point','thumbs-up','grip','handshake','flat','pinch']
    for pose in poses:
        suffix='' if pose=='relaxed' else '_'+pose
        l,r='handL'+suffix,'handR'+suffix
        if pose=='relaxed':
            master=relaxed;xyL=[2,1026];xyR=[122,1026]
        else:
            x,y,ww,hh=p[l]['rect'];master=atlas.crop((x,y,x+ww,y+hh));xyL=p[l]['rect'][:2];xyR=p[r]['rect'][:2]
        a=[46*w/100,112*h/128];b=[46*w/100,12*h/128]
        for name,xy,im,aa,bb,side in [(l,xyL,master,a,b,'L'),(r,xyR,ImageOps.mirror(master),[w-1-a[0],a[1]],[w-1-b[0],b[1]],'R')]:
            atlas.paste(im,tuple(xy));p[name]={'rect':[*xy,w,h],'sourceRect':[0,0,w,h],'a':aa,'b':bb,'pose':pose,'side':side}
        left=atlas.crop((*xyL,xyL[0]+w,xyL[1]+h));right=atlas.crop((*xyR,xyR[0]+w,xyR[1]+h))
        assert ImageChops.difference(left,ImageOps.mirror(right)).getbbox() is None
        assert left.tobytes()==ImageOps.mirror(right).tobytes()
        assert abs(p[l]['a'][0]+p[r]['a'][0]-(w-1))<1e-9
    atlas.save(root/(style+'.png'));report[style]={'mirroredPairs':len(poses),'atlasSize':spec['atlasSize'],'axisLength':spec['handAxisLength']}
(root/'manifest.json').write_text(json.dumps(m,indent=2));print(json.dumps(report,indent=2))
