"""
Makes assets/paper/grain.png: one sheet of paper that repeats without a seam. Pale fibres show on dark colours and dark
ones on pale, as in the cat artwork.

Needed only to change the paper:
  pip install numpy opencv-python-headless pillow
  for s in "160 grain" "320 grain@2x" "480 grain@3x"; do set -- $s; python3 scripts/make-grain.py assets/paper/$2.png $1; done
"""
import numpy as np, cv2, sys
from PIL import Image
S=int(sys.argv[2]) if len(sys.argv)>2 else 384; Q=4; rng=np.random.default_rng(7)
def fibres(n,lo,hi,length,width):
    im=np.zeros((S*Q,S*Q),np.float32)
    for _ in range(n):
        x,y=rng.random(2)*S*Q; a=rng.random()*2*np.pi; k=(rng.random()-.5)*.5; L=rng.uniform(*length)*Q; m=max(2,int(L/Q)); p=[(x,y)]
        for _ in range(m): a+=k; x+=np.cos(a)*L/m; y+=np.sin(a)*L/m; p.append((x,y))
        p=np.array(p); v=float(rng.uniform(lo,hi)); w=max(1,int(round(rng.uniform(*width)*Q)))
        for dx in (-S*Q,0,S*Q):
            for dy in (-S*Q,0,S*Q):
                q=p+[dx,dy]
                if q[:,0].max()<-9 or q[:,1].max()<-9 or q[:,0].min()>S*Q+9 or q[:,1].min()>S*Q+9: continue
                t=np.zeros_like(im) if False else None
                cv2.polylines(im,[np.round(q*8).astype(np.int32)],False,v,w,cv2.LINE_AA,3)
    return cv2.resize(im,(S,S),interpolation=cv2.INTER_AREA)
def speck(sig,cut,gain):
    n=rng.standard_normal((S,S)).astype(np.float32); f=np.fft.fft2(n); k=np.fft.fftfreq(S); g=np.exp(-2*(np.pi*sig)**2*(k[:,None]**2+k[None]**2)); n=np.real(np.fft.ifft2(f*g)); n/=n.std(); return np.clip(n-cut,0,None)*gain
k=(S/384)**2
light=np.clip(fibres(int(5200*k),.02,.115,(1.2,4.6),(.6,1.05))+speck(.6,.45,.05),0,.26)
dark=np.clip(fibres(int(1500*k),.015,.05,(1.2,4),(.6,1.05))+speck(.65,.6,.026),0,.12)
L=8; idx=np.zeros((S,S),np.uint8); li=np.round(light/.26*L).astype(int); di=np.round(dark/.12*L).astype(int)
use=light>dark*1.25; idx[use]=li[use]; idx[~use]=np.where(di[~use]>0,di[~use]+L,0)
pal=[(255,252,240)]*(L+1)+[(52,30,10)]*L; al=[0]+[int(round(255*.26*i/L)) for i in range(1,L+1)]+[int(round(255*.12*i/L)) for i in range(1,L+1)]
im=Image.fromarray(idx,'P'); im.putpalette([v for c in pal for v in c]+[0]*(3*(256-len(pal)))); im.save(sys.argv[1],transparency=bytes(al),optimize=True,bits=5)
import os; print(os.path.getsize(sys.argv[1]),'bytes; light share',round(float((idx>0)[...].mean()),2))
