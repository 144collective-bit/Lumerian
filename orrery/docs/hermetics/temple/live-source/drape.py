# cloth over a solid: points held at set distances, pushed out of the shape, pulled down
import sys,time,numpy as np; from hbody import *; from scipy.ndimage import map_coordinates as mc, gaussian_filter1d as g1
which=sys.argv[1]; t0=time.time(); H=.04; lo=V(-3.4,-3.6,-.3); hi=V(3.4,3.9,7.4); ax=[np.arange(a,b,H,dtype=f32) for a,b in zip(lo,hi)]
P=np.stack(np.meshgrid(*ax,indexing='ij'),-1); D=body(P,which=="cloak"); D=np.minimum(D,box(P,(0,.95,1.32),(1.50,1.53,1.32),.06))
if which=="cloak": D=np.minimum(D,box(P,(0,-.1,3.1),(1.2,1.5,.7),.3))
G=np.stack(np.gradient(D,H),-1).astype(f32); del P
def look(A,p): return mc(A,((p-lo)/H).T,order=1,mode='nearest')
st=.05; r=np.random.default_rng(5 if which=="cloak" else 9)
if which=="cloak": x0,x1,y0,y1,z0,full=-2.5,2.9,-2.55,3.0,6.95,1.32
else: x0,x1,y0,y1,z0,full=-2.0,2.0,-3.35,.62,4.35,1.35
nx,ny=int((x1-x0)*full/st),int((y1-y0)*(1.12 if which=="cloak" else 1.05)/st); X,Y=np.meshgrid(np.linspace(x0,x1,nx),np.linspace(y0,y1,ny),indexing='ij')
w=g1(r.standard_normal((nx,ny)),3.,axis=0); w=g1(w,14,axis=1); w/=w.std(); p=np.stack([X,Y,z0+.07*w],-1).astype(f32); rest=st
on=np.ones((nx,ny),bool)
if which=="cloak":
    cx,cy=0.,.74; on&=np.hypot((X-cx)/.70,(Y-cy)/.66)>1; on&=((X-.25)/2.75)**4+((Y-.28)/2.82)**4<1; rr=np.hypot(X-cx,Y-cy); p[...,2]+=np.clip(.25-.25*(rr-.6),-.9,.3)-.1
else: on&=~((np.abs(X)>1.55)&(Y<-2.6))
zz=ax[2]; top=np.array(D>.05)   # lie the sheet on the shape first, no steeper than cloth would hang
col=np.cumsum(~top[:,:,::-1],2)[:,:,::-1]>0; hgt=lo[2]+H*col.sum(2)
hz=mc(hgt.astype(f32),np.stack([(p[...,0]-lo[0])/H,(p[...,1]-lo[1])/H]),order=1,mode='nearest')
from scipy.ndimage import grey_dilation,gaussian_filter
fl=5.0 if which=="cloak" else 3.3; p[...,2]=np.maximum(gaussian_filter(grey_dilation(np.maximum(hz,fl),9),3),hz)+.05+.05*w
inv=on.astype(f32)[...,None]
if which=="cloak": inv[(rr>0)&(np.hypot((X-cx)/.70,(Y-cy)/.66)<1.09)]=0; p[...,2]=np.minimum(p[...,2],6.46+.05*w)
else: inv[:,-2:][np.abs(X[:,-2:])<1.0]=0; p[:,-2:,2]=4.3
q=p.copy()
def pair(a,b,ia,ib,L,k):   # both ends move equally
    d=b-a; n=np.sqrt((d*d).sum(-1,keepdims=True))+1e-6; w=ia*ib; c=.5*k*(n-L)/n*d*w; a+=c; b-=c
def cons():
    for ax_,N in((0,nx),(1,ny)):
        for o in(0,1):
            a=[slice(None)]*2; b=[slice(None)]*2; m=(N-o)//2; a[ax_]=slice(o,o+2*m,2); b[ax_]=slice(o+1,o+1+2*m,2); pair(p[tuple(a)],p[tuple(b)],inv[tuple(a)],inv[tuple(b)],rest,1.)
    for o in(0,1):
        for s in(1,-1):
            A=p[o:-1:2,:-1] if s>0 else p[o:-1:2,1:]; B=p[o+1::2,1:] if s>0 else p[o+1::2,:-1]; n=min(len(A),len(B)); IA=inv[o:-1:2,:-1] if s>0 else inv[o:-1:2,1:]; IB=inv[o+1::2,1:] if s>0 else inv[o+1::2,:-1]; pair(A[:n],B[:n],IA[:n],IB[:n],rest*1.414,.12)
    for ax_,N in((0,nx),(1,ny)):   # a little stiffness, so folds stay round
        a=[slice(None)]*2; b=[slice(None)]*2; a[ax_]=slice(0,N-3); b[ax_]=slice(3,N); A=p[tuple(a)];B=p[tuple(b)]; d=B-A; n=np.sqrt((d*d).sum(-1,keepdims=True))+1e-6; c=.5*.10*np.minimum(n-2.55*rest,0)/n*d*inv[tuple(a)]*inv[tuple(b)]; A+=c; B-=c
def push(fr):
    f=p.reshape(-1,3); d=look(D,f)-.045; i=np.flatnonzero((d<0)&on.ravel())
    if len(i): n=np.stack([look(G[...,k],f[i]) for k in range(3)],-1); n/=np.linalg.norm(n,axis=1,keepdims=True)+1e-6; f[i]-=n*d[i,None]; qq=q.reshape(-1,3); v=f[i]-qq[i]; vt=v-(v*n).sum(1,keepdims=True)*n; f[i]-=vt*fr
N=int(sys.argv[2]) if len(sys.argv)>2 else 300
for it in range(N):
    v=(p-q)*.965; l=np.sqrt((v*v).sum(-1,keepdims=True)); v*=np.minimum(1,.09/(l+1e-6)); q=p.copy(); p=p+v*inv; p[...,2]-=.0016*inv[...,0]; p[...,2]=np.maximum(p[...,2],.05)
    for k in range(14): cons()
    push(.85)
    if it%100==0: print(which,it,round(time.time()-t0),p[on].min(0).round(2),p[on].max(0).round(2),flush=True)
i=np.arange(nx*ny).reshape(nx,ny); Q=np.stack([i[:-1,:-1],i[1:,:-1],i[1:,1:],i[:-1,1:]],-1).reshape(-1,4); Q=Q[on.ravel()[Q].all(1)]; u,ix=np.unique(Q,return_inverse=True); np.savez(which+".npz",v=p.reshape(-1,3)[u],f=ix.reshape(-1,4)); print("done",which,round(time.time()-t0))
