"""Salmonid display fins in the unswept trunk's metre coordinate system."""
from math import sin, cos, pi, exp

def pennant(cfg, height, near, far, V, shape, point, strip, tube, hinge_weights, tint):
    count=cfg['rays']-1
    n=count*(5 if near else 2 if not far else 1)
    m=26 if near else 10 if not far else 4
    def surface(u,t):
        root=cfg['front']-u*cfg['base']
        _,depth,z=shape(root)
        # The last rays trail beside the adipose fin. Sweep increases
        # towards the rear so adjacent rays don't cross as the body bends.
        lip=.25+.73*(1-(1-u)**8)+.09*sin(pi*u)-.48*u**8
        h=t*height*lip
        return (root-t*cfg['sweep']*(.55+.56*u),.007*t*t*sin(7*u)+.0016*t*cos(2*pi*count*u),z+.91*depth+h)
    start=len(V)
    for j in range(m+1):
        for k in range(n+1):
            u=k/n;t=j/m
            p=surface(u,t-.013*t**3*sin(count*pi*u)**2)
            band=t*4.8+.22*sin(7*u)
            spot=exp(-12*((band%1-.5)**2+((count*u+.12*sin(20*u))%1-.5)**2))
            base=(.049,.105,.135)
            flash=(.21,.61,.62) if band<3 or u<.4 else (.63,.19,.23)
            color=tuple(b*(1-spot)+f*spot for b,f in zip(base,flash))
            if t>.955:color=(.76,.165,.076)
            point(p,tint(color,.74+.24*t+.09*cos(2*pi*count*u)),hinge_weights(u,t))
    strip(start,n+1,m+1)
    if near:
        for k in range(count+1):
            pts=[surface(k/count,j/m) for j in range(m+1)]
            tube(pts,[.00138*(1-.83*j/m) for j in range(m+1)],(.17,.24,.18),[hinge_weights(k/count,j/m) for j in range(m+1)],4)
