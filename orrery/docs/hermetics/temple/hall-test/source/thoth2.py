import numpy as np,sys
from concurrent.futures import ProcessPoolExecutor
from skimage.measure import marching_cubes
src=open('assets.py').read(); exec(src[src.index('L=lambda p'):src.index('def thoth(p)')]); f32=np.float32
def V(*a): return np.array(a,f32)
from scipy.interpolate import CubicSpline
_c=CubicSpline(np.arange(6),[(-.2,7.58,.25),(-.68,7.56,.2),(-1.12,7.36,.16),(-1.45,7.0,.128),(-1.63,6.52,.095),(-1.67,6.05,.045)])(np.linspace(0,5,26)); BK=([(0,a,b) for a,b,_ in _c],[float(c) for *_,c in _c]); EC=V(.345,.05,7.71)
def flags(v):   # 1 gold, 2 eye
    q=np.abs(v*V(1,0,0))+v*V(0,1,1); x,y,z=q.T; g=np.zeros(len(v),np.uint8)
    rr=L((q-V(0,.6,6.5))*V(1,1.15,1.22)); lap=box(q,(.54,.2,6.5),(.23,.19,.95),.12)
    g[(rr>.63)&(rr<1.415)&(y<.78)&(z>5.2)&(z<6.72)&(lap>.03)]=1
    t=((q-V(1.42,.75,4.5))@V(-.56,-1.75,-.43))/(.56**2+1.75**2+.43**2); g[(t>.80)&(t<.93)&(z>3.7)&(z<4.5)&(x>.55)&(y<-.5)]=1
    g[(z>5.42)&(z<5.62)&(x>1.06)&(y<1.3)]=1; g[(np.abs(z-4.05-.06*(y-.9))<.1)&(y>-.15)&(y<1.5)&(x<1.02)]=1
    g[(np.abs(z-8.02-.42*(y-.4))<.06)&(z>7.7)&(x>.1)]=1; g[(y<-.36)&(z>5.9)&(z<7.9)&(x<.3)]=1
    g[ell(q,EC,(.055,.115,.085))<.006]=2; return g
def thoth(p):
    q=p.copy(); sx=np.sign(q[...,0]); q[...,0]=np.abs(q[...,0]); x,y,z=q[...,0],q[...,1],q[...,2]
    big=np.full(x.shape,9.,f32); d=big
    if z.max()>3 and z.min()<7.3:
        b=ell(q,(0,.9,4.1),(.80,.56,.95)); b=U(b,ell(q,(0,.85,5.5),(1.12,.64,1.0)),.35); b=U(b,ell(q,(.5,.36,5.72),(.5,.3,.36)),.16)
        b=U(b,cap(q,(0,.85,6.2),(1.26,.85,6.12),.38),.25); b=U(b,ell(q,(1.36,.85,6.02),(.42,.42,.46)),.14)
        b=b+.035*np.exp(-(x/.05)**2)*((z>4.1)&(z<5.6)&(y<.6))                         # line down the chest
        b=b+.05*np.exp(-((x**2+(z-4.02)**2)/.0035))*(y<.6)                             # navel
        b=U(b,cap(q,(0,.8,6.2),(0,.6,7.3),.4),.12); d=b
        arm=U(cap(q,(1.42,.85,6.0),(1.42,.75,4.6),.35,.27),ell(q,(1.44,.72,5.35),(.37,.36,.55)),.12)
        arm=U(arm,cap(q,(1.42,.75,4.5),(.86,-1.0,4.07),.285,.175),.12)
        # bracelets and armlets
        t=((q-V(1.42,.75,4.5))@V(-.56,-1.75,-.43))/(.56**2+1.75**2+.43**2); arm=arm-.028*((t>.80)&(t<.93))*(np.abs(np.sin(t*160))>.25)
        arm=arm-.03*((z>5.42)&(z<5.62)&(x>1.0))*(np.abs(np.sin(z*60))>.25)
        hand=box(q,(.74,-1.28,4.0),(.2,.24,.085),.07)
        for i in range(4):
            fx=.59+.105*i; ln=[.5,.58,.56,.44][i]; fg=cap(q,(fx,-1.45,4.01),(fx-.01,-1.45-ln*.6,4.0),.058,.054); fg=U(fg,cap(q,(fx-.01,-1.45-ln*.6,4.0),(fx-.01,-1.45-ln,3.93),.053,.042),.02); hand=U(hand,fg,.025)
        hand=U(hand,cap(q,(.55,-1.2,4.0),(.46,-1.55,3.98),.07,.05),.05); arm=U(arm,hand,.06); d=U(d,arm,.06)
    if z.min()<4.4:
        leg=U(cap(q,(.62,1.,3.35),(.62,-1.45,3.32),.55,.46),cap(q,(.62,-1.5,3.1),(.62,-1.4,.5),.40,.25),.12)
        leg=U(leg,ell(q,(.62,-1.12,2.15),(.33,.42,.85)),.15); leg=U(leg,ell(q,(.62,-1.86,3.2),(.27,.16,.3)),.1)      # calf, knee
        leg=leg-.02*np.exp(-((x-.62)/.05)**2)*((z>.7)&(z<2.8)&(y<-1.6)); leg=U(leg,ell(q,(.84,-1.35,.52),(.1,.13,.12)),.05)   # shin, ankle
        foot=U(box(q,(.62,-1.75,.2),(.26,.55,.16),.14),cap(q,(.62,-1.4,.42),(.62,-2.2,.16),.24,.14),.12)
        for i in range(5):
            tx=.42+.1*i; ty=-2.5+.045*i; foot=U(foot,cap(q,(tx,-2.2,.13),(tx,ty,.1),.06,.056-.004*i),.025)
        leg=U(leg,foot,.1)
        kilt=box(q,(0,-.1,3.38),(1.1,1.38,.5),.24); fan=np.arctan2(x,1.9-y*.6); kilt=kilt+.016*np.cos(fan*120)*(z>3.0)
        ap=box(q,(0,-.35,3.9),(.24,1.18,.06),.04)+.012*np.cos(y*34); kilt=np.minimum(kilt,ap)
        d=np.minimum(d,U(leg,kilt,.06)); 
        bl=np.abs(z-4.05-.06*(y-.9))-.1; d=d-.03*((bl<0)&(y>-.15)&(x<1.02))*(1-.35*(np.abs(np.sin(np.arctan2(x,.9-y)*26))<.3))   # belt
        thr=box(q,(0,.75,1.45),(1.42,1.55,1.45),.04); thr=np.maximum(thr,-box(q,(1.5,.75,1.45),(.14,1.3,1.2),.02))
        # feather pattern cut in the throne sides
        r=np.abs(((z*3.2)%1)-.5); thr=thr+.018*(np.abs(((y*3.2+np.floor(z*3.2)*.5)%1)-.5+0)>.44)*(x>1.3)+.018*(r>.46)*(x>1.3); d=np.minimum(d,thr)
        d=np.minimum(d,box(q,(0,-.2,-.3),(1.75,2.9,.35),.04))
    d=np.minimum(d,box(q,(0,1.95,3.6),(.95,.38,3.6),.04))
    if z.max()>5:
        # collar: five rows, the last of drop beads
        rr=L((q-V(0,.6,6.5))*V(1,1.15,1.22)); ang=np.arctan2(x,6.5-z); on=(rr>.62)&(rr<1.42)&(y<.8)&(z>5.2)&(z<6.75); k=(rr-.62)/.16; row=np.floor(k)
        bead=.018+.02*np.sqrt(np.clip(1-(2*(k%1)-1)**2,0,1))*(.62+.38*np.abs(np.cos(ang*(18+row*5)))); d=d-np.where(on,bead,0)
        h=ell(q,(0,.42,7.62),(.45,.62,.45)); h=U(h,ell(q,(0,.0,7.56),(.3,.34,.3)),.12)
        pts,rad=BK; bk=big
        for i in range(len(rad)-1): bk=np.minimum(bk,cap(q,pts[i],pts[i+1],rad[i],rad[i+1]))
        # slit between the two halves of the beak, and nostrils
        m=np.full(x.shape,9.,f32)
        for i in range(len(rad)-1): m=np.minimum(m,np.abs(np.hypot(0*x,0)+cap(q*V(0,1,1),pts[i],pts[i+1],.001)))
        bk=bk+.022*np.exp(-(m/.018)**2)*(x>.03); bk=bk+.035*np.exp(-(((x-.13)/.03)**2+((y+.55)/.09)**2+((z-7.68)/.035)**2)); h=U(h,bk,.07)
        ec=EC; e=ell(q,ec,(.055,.115,.085)); h=U(h,cap(q,(.25,-.14,7.83),(.375,.3,7.87),.05,.03),.05); h=np.minimum(h,e)     # eye, brow
        h=np.minimum(h,cap(q,(.37,.14,7.67),(.415,.46,7.63),.026,.016)); h=U(h,cap(q,(.29,-.11,7.61),(.38,.18,7.6),.022,.02),.02)
        w=ell(q,(0,.8,7.72),(.76,.70,.62)); w=U(w,box(q,(.54,.2,6.5),(.23,.19,.95),.12),.18); w=U(w,box(q,(0,1.3,6.6),(.72,.25,1.1),.15),.25)
        an=np.arctan2(z-7.5,y-.5); st=np.where(z>7.2,np.cos(np.arctan2(x,np.hypot(y-.8,z-7.2))*46),np.cos(x*72)); w=w+.014*st; w=w+.012*((z<5.95)&(np.abs(np.sin(z*40))>.9))
        w=w-.03*((np.abs(z-8.02-.42*(y-.4))<.06)&(z>7.7))                                 # head band
        d=np.minimum(d,np.minimum(h,w)); 
    return d
h=.0165; lo=(-1.95,-3.25,-.75); hi=(1.95,2.55,8.6)
def slab(k):
    z0,z1=k; ax=[np.arange(lo[0],hi[0],h,dtype=f32),np.arange(lo[1],hi[1],h,dtype=f32),lo[2]+h*np.arange(z0,z1,dtype=f32)]
    return thoth(np.stack(np.meshgrid(*ax,indexing='ij'),-1)).astype(f32)
if __name__=="__main__":
    nz=int((hi[2]-lo[2])/h); ks=[(a,min(a+24,nz)) for a in range(0,nz,24)]
    with ProcessPoolExecutor(3) as P: D=np.concatenate(list(P.map(slab,ks)),2)
    v,f,_,_=marching_cubes(D,0,spacing=(h,)*3); v+=np.array(lo); f=f[:,::-1]; print(D.shape,len(v),len(f))
    np.savez("thoth.npz",v=v.astype(f32),f=f.astype(np.int32),g=flags(v.astype(f32)))
    import fast_simplification as fs; a,b=fs.simplify(v.astype(f32),f.astype(np.int32),target_count=150000); np.savez("thoth_lo.npz",v=a,f=b,g=flags(a)); print("low",len(a),len(b))
