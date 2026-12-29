"""Lay down non-repeating dorsal spot rows in the rest-space atlas."""
from PIL import Image,ImageDraw,ImageFilter
from pathlib import Path
import json,random,math,sys
for key in sys.argv[1:]:
    breed=json.loads(Path("tools/cervids.json").read_text())[key]
    rng=random.Random(key)
    layer=Image.new("L",(1024,512))
    brush=ImageDraw.Draw(layer)
    for i in range(breed["spots"]):
        y=-.682+rng.uniform(-.054,.034)
        while y<.736:
            z=1.412-i*.074+rng.uniform(-.018,.018)+.042*math.sin(y*6+i*.42)
            u,v=(1.13-y)/2.9*1024,512-z/2.32*512
            r=rng.uniform(4.4,8.2)*(1.13 if i==0 else 1)
            if rng.random()>.16:brush.ellipse((u-r,v-.65*r,u+r,v+.65*r),rng.randint(203,255))
            y+=rng.uniform(.077,.127)
    img=Image.open("generated/dun-color.png")
    import numpy as np
    veil=np.array(layer.filter(ImageFilter.GaussianBlur(1.21)),dtype=float)[:,:,None]/255
    rows,cols=np.indices((512,1024))
    y,z=1.13-cols*2.9/1024,(512-rows)*2.32/512
    def ease(x):
        t=np.clip(x,0,1)
        return t*t*(3-2*t)
    mask=ease((.808-abs(y))/.12)*ease((z-.90)/.09)*ease((1.50-z)/.09)
    tint=(1+(np.array(breed["coat"])-1)*mask[:,:,None])**(1/2.2)
    pixels=np.array(img)*((1-veil)*tint+veil*[1,.973,.92])
    img=Image.fromarray(pixels.astype('uint8'))
    img.save("generated/"+key+"-color.png")
    img.resize((256,128),Image.Resampling.LANCZOS).save("generated/"+key+"-mid-color.png")
