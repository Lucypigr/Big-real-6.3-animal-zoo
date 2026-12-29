"""Rest-space coat fields. Sample the same atlas in all three LODs."""
import json, sys
import numpy as np
from PIL import Image
from pathlib import Path
out=Path("generated")
profiles=json.loads(Path("tools/equid/zebras.json").read_text())
def ramp(x): return np.clip(x,0,1)
def coat(key,n):
    row,col=np.indices((512,1024))
    u=(col+.5)*2.9/1024-1.13
    z=(511.5-row)*2.32/512
    # Forks at the barrel, radiating chevrons at the hip, rings below the knee.
    w=u+.023*np.sin(11*z+4*u)+.012*np.cos(21*u-7*z)+.003*np.sin(47*z+9*u)
    h=z+.013*np.sin(15*u+6*z)+.004*np.sin(43*u-8*z)
    flank=n*(w+.29*(h-1.27)**2-.13*h)+.21*np.sin(17*w+6*h)
    fork=np.arctan2(h-1.18,w-.11)-np.arctan2(h-1.29,w+.18)
    phase=flank+fork/(2*np.pi)
    rump=np.hypot((w+.2)*.69,h-.81)
    hip=w<-.32-.48*(h-1.21)
    phase=np.where(hip,rump*n*(.74 if key!='grevy' else 1.04)+.18*np.cos(12*w),phase)
    if key=='mountain':
        phase=np.where(hip & (h>1.285-.24*(w+.55)),w*14+.16*np.sin(23*h),phase)
    phase=np.where(w>.52-.42*(h-1.3),n*(w+.61*(h-1.55))*.94,phase)
    face=w>1.097+.12*(h-1.64)
    phase=np.where(face,(h+.85*w+.05*np.sin(12*w+3*h))*14,phase)
    phase=np.where(h<.795-.31*np.abs(w+.53),h*(11+n*.48)+.42*np.sin(w*13),phase)
    phase=np.where((w>.36)&(h<.87),h*(12+n*.4)-.51*np.cos(w*12),phase)
    stripe=ramp(.5+5*(np.cos(phase*2*np.pi)+.17*np.sin(w*18+h*12)))
    if key=='plains':
        stripe*=.22+.78*ramp((h-.24)/.36)
        stripe+=.2*(1-stripe)*ramp(-w*2)*np.cos(phase*np.pi*2)**6
    else:
        stripe*=1-ramp((.98-h-.33*w*w)*29)*ramp((.5-abs(w))*13)
    stripe=np.maximum(stripe*ramp((1.45-u)*32),ramp((u-1.464+.36*(1.5-z))*35)*.93)
    stripe=np.maximum(stripe,.94*np.exp(-((u-1.28)/.065)**2-((z-1.75)/.041)**2))
    light=np.array([244,236,218]) if key=='plains' else np.array([247,244,234])
    dark=np.array([45,39,36]) if key!='grevy' else np.array([51,45,42])
    rgb=light+(dark-light)*stripe[:,:,None]
    rgb[:,:74]=255
    return rgb
for key in sys.argv[1:]:
    hair=np.asarray(Image.open(out/'dun-color.png'))
    img=Image.fromarray(np.uint8(coat(key,profiles[key]['bands'])*hair/255))
    img.save(out/f'{key}-color.png')
    img.resize((256,128),Image.Resampling.LANCZOS).save(out/f'{key}-mid-color.png')
