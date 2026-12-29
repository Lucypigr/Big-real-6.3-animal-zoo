"""Producer-only traits for the two-dorsal percid rig."""
from pathlib import Path
import json

def profiles():
    manifest=json.loads(Path("src/percids.json").read_text())
    shapes=json.loads(Path("tools/percids.json").read_text())
    if manifest["version"]!=1 or {p["asset"] for p in manifest["species"].values()}!=set(shapes):
        raise ValueError("Unmatched percid profile")
    return {name:{**p,**shapes[p["asset"]]} for name,p in manifest["species"].items()}

def bars(x,z,p,sin,cos,clip):
    # Rest-space vertical saddles taper below the lateral line. Shared with
    # the far vertex bake to avoid assigning a different pattern at distance.
    t=(x+.258)/.476
    phase=t*p["split"]["bars"]+.11*sin(17*t+z*1.3)+.068*cos(28*t-2*z)
    extent=clip((.51+z+.17*sin(34*t))*2.6)*clip((.217-x)*43)*clip((x+.274)*64)
    ink=clip((cos(6.283185*phase)-.38+.47*z+.11*sin(t*41))*2.9)
    if p["asset"]=="walleye":
        ink=.43*ink+.34*clip(sin(210*x+8*z)*cos(33*z+10*t)+.24)
    return extent*ink
