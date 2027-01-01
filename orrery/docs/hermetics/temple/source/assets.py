# sculpts (SDF -> mesh) and carved glyph height maps
import numpy as np
from skimage.measure import marching_cubes
from scipy.ndimage import distance_transform_edt as edt, gaussian_filter as gf
from PIL import Image,ImageDraw,ImageFont
from fontTools.ttLib import TTFont
F="node_modules/@fontsource/noto-sans-egyptian-hieroglyphs/files/noto-sans-egyptian-hieroglyphs-egyptian-hieroglyphs-400-normal.woff2"
t=TTFont(F); cm=t.getBestCmap()
import sys
ONLY=sys.argv[1]
def sdf(name,lo,hi,h,fn):
    ax=[np.arange(a,b,h,dtype=np.float32) for a,b in zip(lo,hi)]
    P=np.stack(np.meshgrid(*ax,indexing='ij'),-1); d=fn(P); v,f,_,_=marching_cubes(d,0,spacing=(h,)*3); v+=np.array(lo)
    np.savez(name,v=v.astype(np.float32),f=f[:,::-1].astype(np.int32)); print(name,len(v))
L=lambda p:np.sqrt((p*p).sum(-1))
def ell(p,c,r): r=np.array(r,np.float32); q=(p-np.array(c,np.float32)); k=L(q/r); return k*(k-1)/np.maximum(L(q/(r*r)),1e-4)
def box(p,c,b,r=.1): q=np.abs(p-np.array(c,np.float32))-np.array(b,np.float32)+r; return L(np.maximum(q,0))+np.minimum(q.max(-1),0)-r
def cap(p,a,b,ra,rb=None):
    rb=ra if rb is None else rb; a=np.array(a,np.float32);b=np.array(b,np.float32); ba=b-a; h=np.clip(((p-a)@ba)/(ba@ba),0,1); return L(p-a-h[...,None]*ba)-(ra+(rb-ra)*h)
def U(a,b,k=.1): h=np.clip(.5+.5*(b-a)/k,0,1); return b+(a-b)*h-k*h*(1-h)
def thoth(p):
    q=p.copy(); q[...,0]=np.abs(q[...,0])
    body=ell(q,(0,.9,4.1),(.86,.62,.9)); body=U(body,ell(q,(0,.85,5.55),(1.18,.68,1.0)),.35)
    body=U(body,ell(q,(.52,.38,5.75),(.5,.32,.38)),.18)
    body=U(body,cap(q,(0,.85,6.2),(1.28,.85,6.15),.4),.25)
    arm=U(cap(q,(1.42,.85,6.05),(1.42,.75,4.55),.36,.29),cap(q,(1.42,.75,4.5),(.78,-1.15,4.05),.28,.2),.14)
    arm=U(arm,box(q,(.72,-1.45,3.98),(.22,.42,.1),.09),.1)
    leg=U(cap(q,(.62,1.,3.35),(.62,-1.45,3.3),.55,.48),cap(q,(.62,-1.5,3.15),(.62,-1.4,.5),.44,.29),.12)
    leg=U(leg,ell(q,(.62,-1.15,2.1),(.34,.42,.8)),.15); leg=U(leg,box(q,(.62,-1.95,.24),(.3,.8,.2),.18),.14)
    kilt=box(q,(0,-.1,3.4),(1.1,1.35,.5),.22)
    # pleats of the kilt
    kilt=kilt+.022*np.cos(q[...,0]*26)*(q[...,2]>3.3)
    d=U(body,kilt,.12); d=U(d,leg,.08); d=U(d,arm,.07)
    d=U(d,cap(q,(0,.8,6.2),(0,.6,7.3),.42),.12)
    head=ell(q,(0,.4,7.62),(.5,.66,.47))
    pts=[(0,-.1,7.6),(0,-.62,7.58),(0,-1.08,7.38),(0,-1.42,7.02),(0,-1.6,6.55),(0,-1.64,6.1)]; rr=[.27,.215,.17,.14,.11,.06]
    for i in range(5): head=U(head,cap(q,pts[i],pts[i+1],rr[i],rr[i+1]),.05)
    head=U(head,ell(q,(.43,.12,7.7),(.1,.14,.1)),.03)          # eye
    wig=ell(q,(0,.78,7.72),(.78,.72,.64)); wig=U(wig,box(q,(.54,.2,6.5),(.24,.2,.95),.12),.18); wig=U(wig,box(q,(0,1.3,6.6),(.72,.25,1.1),.15),.25)
    wig=wig+.02*np.cos(q[...,2]*34)
    d=np.minimum(d,head); d=np.minimum(d,wig)
    # broad collar
    col=np.abs(L((q-np.array([0,.6,6.45],np.float32))*np.array([1,1.2,1.25],np.float32))-1.0)-.33
    d=d-np.clip(-col*3,0,1)*.035*(q[...,2]>5.35)*(q[...,1]<.9)*(1+.4*np.cos(L(q-np.array([0,.6,6.45],np.float32))*42))
    throne=box(q,(0,.75,1.45),(1.42,1.55,1.45),.05); inner=box(q,(1.5,.75,1.45),(.14,1.3,1.2),.02); throne=np.maximum(throne,-inner)
    back=box(q,(0,1.95,3.6),(.95,.38,3.6),.05); d=np.minimum(d,throne); d=np.minimum(d,back)
    d=np.minimum(d,box(q,(0,-.2,-.3),(1.75,2.9,.35),.04))
    return d
def moon(p):
    q=p; r=np.sqrt(q[...,0]**2+(q[...,2]-9.05)**2); disc=np.maximum(r-.56,np.abs(q[...,1]-.5)-.07)
    r2=np.sqrt(q[...,0]**2+(q[...,2]-9.3)**2); cr=np.maximum(np.maximum(r-.84,-(r2-.72)),np.abs(q[...,1]-.5)-.1)
    return np.minimum(np.minimum(disc,cr),cap(q,(0,.5,8.1),(0,.5,8.35),.24,.16))
def adept(p):
    q=p.copy(); z=q[...,2]; a=np.arctan2(q[...,1],q[...,0]); r=np.sqrt(q[...,0]**2+(q[...,1]*1.25)**2)
    w=np.interp(z,[0,.3,.9,1.3,1.46,1.58],[.37,.33,.25,.24,.2,.09]); fold=.018*np.sin(a*9+z*2)*np.clip(1.3-z,0,1)+.01*np.sin(a*17-z*3)*np.clip(1.2-z,0,1)
    d=np.maximum((r-w-fold)*.8,-z); d=np.maximum(d,z-1.58)
    hood=ell(q,(0,.0,1.66),(.145,.175,.19)); hood=U(hood,cap(q,(0,.1,1.74),(0,.2,1.62),.09,.04),.08); d=U(d,hood,.08)
    d=U(d,cap(q,(.2,0,1.36),(.34,-.16,1.1),.085,.075),.05); d=U(d,cap(q,(.34,-.16,1.1),(.42,-.36,1.14),.085,.05),.05)
    return d
def ibis(p):
    q=p; d=ell(q,(0,.1,1.55),(.3,.62,.34)); d=U(d,ell(q,(0,.62,1.42),(.2,.4,.18)),.15)
    n=[(0,-.4,1.68),(0,-.66,1.95),(0,-.62,2.3),(0,-.72,2.52)]; 
    for i,(a,b) in enumerate([(.2,.13),(.13,.1),(.1,.12)]): d=U(d,cap(q,n[i],n[i+1],a,b),.1)
    d=U(d,ell(q,(0,-.76,2.55),(.12,.18,.12)),.05); b=[(0,-.9,2.54),(0,-1.12,2.48),(0,-1.28,2.32),(0,-1.36,2.1),(0,-1.38,1.92)]
    for i,(x,y) in enumerate([(.06,.05),(.05,.04),(.04,.03),(.03,.018)]): d=U(d,cap(q,b[i],b[i+1],x,y),.02)
    s=q.copy(); s[...,0]=np.abs(s[...,0]); d=U(d,cap(s,(.13,.1,1.3),(.13,.18,.72),.07,.04),.05); d=U(d,cap(s,(.13,.18,.72),(.13,.0,.02),.045,.04),.03); d=U(d,cap(s,(.13,.05,.03),(.13,-.28,.02),.04,.03),.03)
    return np.minimum(d,box(q,(0,.05,-.08),(.36,.7,.1),.02))
if ONLY=="sdf": sdf("thoth.npz",(-1.95,-3.25,-.75),(1.95,2.55,8.5),.026,thoth); sdf("moon.npz",(-1,.2,8.),(1,.8,10.2),.012,moon)
if ONLY=="sdf": sdf("adept.npz",(-.6,-.6,-.03),(.6,.6,2.),.008,adept); sdf("ibis.npz",(-.5,-1.5,-.22),(.5,1.1,2.8),.011,ibis)
# ---- glyph panels: 8-bit height (1 = surface, 0 = deepest), with the figures rounded inside
S=lambda s:[c for c in s if ord(c) in cm]
W=["𓅝𓏏𓏭𓀭","𓎟𓊹𓌃𓌃𓌃","𓋹𓍑𓋴","𓇳𓏤","𓁹𓂋","𓆣𓂋𓇋","𓅃","𓊽𓊽","𓎛𓂓𓄿","𓈖𓈖𓈖","𓇯","𓂀","𓊵𓏏𓊪","𓆑","𓅓𓂝","𓉐𓏤","𓇼","𓆓𓂧","𓌀𓋴","𓃭","𓄤𓆑𓂋","𓅱","𓎡","𓁟"]
def glyph(D,ch,cx,cy,w,h,img):
    f=ImageFont.truetype("h.ttf",400); b=f.getbbox(ch); gw,gh=b[2]-b[0],b[3]-b[1]; s=min(w/gw,h/gh); f=ImageFont.truetype("h.ttf",max(8,int(400*s))); b=f.getbbox(ch)
    D.text((cx-(b[0]+b[2])/2,cy-(b[1]+b[3])/2),ch,font=f,fill=255); return (b[3]-b[1])
def carve(mask,depth=7.,soft=1.0):
    m=mask>127; i=edt(m); ih=np.clip(i/depth,0,1); round_=1-.62*np.sqrt(1-(1-np.clip((i-2)/(depth*1.3),0,1))**2)  # sunk edge, swelling figure
    h=np.where(m,np.where(i<2.2,.0,.12+.55*(1-round_)/.62*0+.5*np.clip((i-2.2)/depth,0,1)),1.); return gf(h,soft)
def columns(name,w,h,nc,seed,big=None,ring=False):
    r=np.random.default_rng(seed); im=Image.new("L",(w,h)); D=ImageDraw.Draw(im); cw=w/nc; lw=max(3,int(cw*.03))
    for c in range(nc+1): D.rectangle([c*cw-lw/2,0,c*cw+lw/2,h],fill=255)
    for c in range(nc):
        y=cw*.25
        while y<h-cw*.5:
            word=S(W[r.integers(len(W))]); small=[x for x in word]
            i=0
            while i<len(small) and y<h-cw*.5:
                if i+1<len(small) and r.random()<.55:
                    hh=cw*.42; glyph(D,small[i],c*cw+cw*.29,y+hh/2,cw*.34,hh,im); glyph(D,small[i+1],c*cw+cw*.71,y+hh/2,cw*.34,hh,im); i+=2
                else:
                    hh=cw*r.uniform(.5,.68); glyph(D,small[i],c*cw+cw/2,y+hh/2,cw*.72,hh,im); i+=1
                y+=hh+cw*.13
    a=np.array(im); np.save(name+"_h.npy",carve(a,w/nc*.07).astype(np.float32)); Image.fromarray(a).save(name+"_m.png"); print(name)
if ONLY=="shaft": columns("shaft",1536,2304,8,3)
if ONLY=="wall": columns("wall",3072,2048,14,5)
if ONLY=="jamb": columns("jamb",512,3072,2,9)
def figure(name,rows,w,h):   # big relief scene
    im=Image.new("L",(w,h)); D=ImageDraw.Draw(im)
    for ch,cx,cy,gw,gh in rows: glyph(D,ch,cx*w,cy*h,gw*w,gh*h,im)
    a=np.array(im); np.save(name+"_h.npy",carve(a,26,1.6).astype(np.float32)); Image.fromarray(a).save(name+"_m.png")
if ONLY=="pylon": figure("pylon",[("𓁟",.5,.44,.72,.5),("𓇳",.5,.1,.16,.1),("𓋹",.14,.42,.14,.2),("𓊹",.87,.42,.1,.2)]+[(c,.1+.8*i/8,.8,.08,.09) for i,c in enumerate("𓎟𓊹𓌃𓅝𓏏𓋹𓍑𓋴𓇳")]+[(c,.1+.8*i/8,.92,.08,.09) for i,c in enumerate("𓂀𓆣𓊽𓌀𓅃𓁹𓊵𓎛𓇼")],1536,2048)
