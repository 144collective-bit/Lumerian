# The plain wall: a CC0 photograph of sandstone blocks (Poly Haven, sandstone_blocks_04, from dl.py), lit by one lamp just above the
# picture. The light is worked out from the stone's own height map, with the shadows its edges throw. Run: python3 wall.py <texture folder> <output folder>, which writes wall.png
import sys, numpy as np
from PIL import Image
T=sys.argv[1]; W,H=2048,1152; Y0=420
L=lambda f:np.roll(np.asarray(Image.open(f"{T}/sandstone_blocks_04_{f}.jpg").convert('RGB' if f=='d' else 'L').resize((2048,2048)),np.float32)/255,300,1)[Y0:Y0+H]
def blur(a,r):
    p=int(r*3)+2; b=np.pad(a,p,mode='reflect'); f=lambda n:np.exp(-2*(np.pi*r*np.fft.fftfreq(n))**2)
    return np.fft.ifft2(np.fft.fft2(b)*f(b.shape[0])[:,None]*f(b.shape[1])).real[p:-p,p:-p].astype(np.float32)
col=np.maximum(L('d')**2.2,.06); col=.8*col+.2*col.mean(-1,keepdims=True); h=L('h'); r=L('r')
lum=col@np.array([.2126,.7152,.0722],np.float32); fine=lum-blur(lum,5)          # the photograph knows the grain that the height map is too soft for
h=blur(h,1.3); z=(h-blur(h,90))*44+(h-blur(h,10))*16+blur(fine,.8)*13
gy,gx=np.gradient(blur(z,.7)); n=np.stack([-gx,-gy,np.ones_like(z)],-1); n/=np.linalg.norm(n,axis=-1,keepdims=True)
y,x=np.mgrid[0:H,0:W].astype(np.float32); P=np.array([.58*W,-.16*H,.26*W])
l=np.stack([P[0]-x,P[1]-y,P[2]-z],-1); d=np.linalg.norm(l,axis=-1); u=l/d[...,None]
sh=np.ones_like(z)
for s in np.linspace(2,46,24):                                                    # walk towards the lamp; anything standing higher throws shade
    sx=np.clip(x+u[...,0]*s,0,W-1).astype(int); sy=np.clip(y+u[...,1]*s,0,H-1).astype(int)
    sh=np.minimum(sh,1-np.clip((z[sy,sx]-(z+u[...,2]*s))*.22,0,.85))
sh=blur(sh.astype(np.float32),1.1)
nl=np.clip((n*u).sum(-1),0,1); fall=((.36*W)**2/(d**2+(.05*W)**2))**1.35
hv=u+np.array([0,0,1.]); hv/=np.linalg.norm(hv,axis=-1,keepdims=True); spec=np.clip((n*hv).sum(-1),0,1)**24*(1-r)*.10
cav=np.clip(1+(h-blur(h,22))*2.2,.45,1.15)
warm=np.array([1.,.55,.33]); cool=np.array([.20,.25,.36])
c=col*(warm*(nl*sh*fall*2.1)[...,None]+cool*.045*cav[...,None]+warm*.035*cav[...,None])*cav[...,None]+warm*(spec*sh*fall)[...,None]
c*=.5; c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14)                                   # film curve
v=1-.5*np.clip(np.hypot((x/W-.58)/.75,(y/H-.42)/.9),0,1)**2.2; c=np.clip(c*v[...,None],0,1)**(1/2.2)
im=Image.fromarray((c*255+np.random.default_rng(1).normal(0,1.1,c.shape)).clip(0,255).astype(np.uint8)).resize((1600,900),Image.LANCZOS)
im.save(sys.argv[2]+'/wall.png')
