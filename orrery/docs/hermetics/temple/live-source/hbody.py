# Hermes: a seated body, worked out as solid shapes, for the cloth to fall on
import numpy as np
from skimage.measure import marching_cubes
src=open('assets.py').read(); exec(src[src.index('L=lambda p'):src.index('def thoth(p)')]); f32=np.float32
def V(*a): return np.array(a,f32)
def body(p,arms=True):
    q=p; m=p.copy(); m[...,0]=np.abs(m[...,0])*1.1; x,y,z=m[...,0],m[...,1],m[...,2]
    b=ell(m,(0,.85,4.15),(.86,.56,1.0)); b=U(b,ell(m,(0,.8,5.45),(1.12,.64,1.0)),.35); b=U(b,ell(m,(.48,.36,5.7),(.48,.27,.34)),.16)
    b=U(b,cap(m,(0,.85,6.2),(1.2,.85,6.02),.36),.25); b=U(b,ell(m,(1.34,.85,5.92),(.42,.42,.46)),.14); b=U(b,cap(m,(0,.85,6.2),(0,.7,6.9),.42),.15)
    b=b+.03*np.exp(-(x/.05)**2)*((z>4.1)&(z<5.6)&(y<.6)); d=U(b,ell(m,(0,.6,3.35),(1.02,.9,.62)),.25)
    out=[]
    for s,ky,fy,fx in((-1,-1.55,-1.75,.72),(1,-1.5,-1.0,.66)):          # his right foot forward, his left drawn back
        n=q.copy(); n[...,0]*=s; hx=.52; kx=.74
        l=cap(n,(hx,.7,3.3),(kx,ky,3.3),.56,.42); k=(kx,ky-.02,3.18); a=(fx,fy+.28,.5)
        l=U(l,cap(n,k,a,.36,.2),.12); mid=[(k[i]*.62+a[i]*.38) for i in range(3)]; l=U(l,ell(n,(mid[0],mid[1]+.2,mid[2]),(.3,.34,.8)),.16); l=U(l,ell(n,(kx,ky-.3,3.26),(.25,.15,.28)),.12)
        ft=U(cap(n,(fx,fy+.34,.42),(fx,fy-.5,.19),.2,.13),ell(n,(fx,fy+.42,.24),(.18,.2,.2)),.14); ft=U(ft,ell(n,(fx,fy-.42,.17),(.25,.3,.12)),.1)
        for i in range(5): tx=fx-.19+.095*i; ty=fy-.8+.055*i*(1 if i else 0); ft=U(ft,cap(n,(tx,fy-.5,.13),(tx,ty,.1),.06,.062-.005*i if i else .07),.025)
        l=U(l,ell(n,(fx+.2,fy+.3,.5),(.08,.1,.1)),.05); l=U(l,ft,.1)
        arm=U(cap(n,(1.3,.85,5.9),(1.38,.72,4.55),.34,.26),ell(n,(1.34,.7,5.3),(.33,.33,.5)),.12); arm=U(arm,cap(n,(1.38,.72,4.5),(.86,ky+.52,4.06),.27,.155),.12)
        hd=box(n,(.80,ky+.24,3.95),(.19,.24,.08),.07)
        for i in range(4): fxx=.66+.1*i; ln=[.5,.56,.54,.42][i]; fg=cap(n,(fxx,ky+.1,3.96),(fxx-.01,ky+.1-ln*.55,3.93),.056,.052); fg=U(fg,cap(n,(fxx-.01,ky+.1-ln*.55,3.93),(fxx-.015,ky+.1-ln,3.79),.052,.042),.02); hd=U(hd,fg,.022)
        hd=U(hd,cap(n,(.62,ky+.36,3.94),(.5,ky+.02,3.89),.07,.05),.05); arm=U(arm,hd,.07); out.append(U(l,arm,.03) if arms else l)
        # the sandal: a sole and its straps
        sole=box(n,(fx,fy-.12,.045),(.27,.76,.045),.04); sole=np.maximum(sole,-(.29-np.hypot((n[...,0]-fx)*.95,0*x))*0-1); out.append(sole)
    for o in out: d=U(d,o,.05)
    return d
if __name__=="__main__":
    h=.021; lo=(-1.95,-2.85,-.02); hi=(1.95,1.75,7.05); from concurrent.futures import ProcessPoolExecutor
    ax=[np.arange(a,b,h,dtype=f32) for a,b in zip(lo,hi)]; Zs=np.array_split(ax[2],12)
    global job
    def job(zs): return body(np.stack(np.meshgrid(ax[0],ax[1],zs,indexing='ij'),-1)).astype(f32)
    with ProcessPoolExecutor(4) as P: D=np.concatenate(list(P.map(job,Zs)),2)
    D=np.pad(D,1,constant_values=1); v,f,_,_=marching_cubes(D,0,spacing=(h,)*3); v+=np.array(lo)-h; np.savez("hbody.npz",v=v.astype(f32),f=f[:,::-1].astype(np.int32)); print(len(v))
