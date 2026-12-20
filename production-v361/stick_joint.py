"""Stick Motion MIT solveLegIK/chain2 port; no camera or world-physics changes.
Original: https://github.com/cafermutluozkan/stick-motion
License: ../production-reuse-candidate/vendor/stick-motion/LICENSE
"""
import math
import numpy as np

def plane_joint(A,B,l1,l2,pole):
    D=B-A;d=float(np.linalg.norm(D));u=D/d
    # Preserve legacy reach tolerance at the strict near-singular boundary.
    if not abs(l1-l2)+.0005 <= d <= l1+l2-.00001:
        return None
    p=pole-u*np.dot(pole,u)
    if np.linalg.norm(p)<1e-8:
        ref=np.eye(3)[np.argmin(abs(u))];p=ref-u*np.dot(ref,u)
    p/=np.linalg.norm(p)
    # Stick Motion down-reference: root=(0,0), target=(0,d), kneeSign=+1.
    # Plane horizontal axis is -p, so thighAngle=-B gives +p.
    Bangle=math.acos(max(-1,min(1,(l1*l1+d*d-l2*l2)/(2*l1*d))))
    Cangle=math.acos(max(-1,min(1,(l1*l1+l2*l2-d*d)/(2*l1*l2))))
    thigh=-Bangle;bend=math.pi-Cangle
    x=l1*math.sin(thigh);y=l1*math.cos(thigh)
    ex=x+l2*math.sin(thigh+bend);ey=y+l2*math.cos(thigh+bend)
    if math.hypot(ex,ey-d)>1e-8:raise ValueError('Stick Motion FK endpoint error')
    return A+y*u,p,u,-x
