import numpy as np
from PIL import Image
from scipy.ndimage import binary_fill_holes as fh,distance_transform_edt as edt,gaussian_filter as gf
for n,d,s in(("pylon2",70,1.6),):
    m=np.array(Image.open(n+"_m.png"))>127; f=fh(m); i=edt(f); b=np.clip(i/d,0,1); bulge=.25+.6*np.sqrt(1-(1-b)**2)
    h=np.where(f,bulge,1.); h=np.where(m,np.minimum(h,.12),h); np.save(n+"_h.npy",gf(h,s).astype(np.float32))
    g=m.copy()
    if n=="shaft":
        w=m.shape[1]//8; g[:]=0
        for c in(1,5): g[:,c*w+7:(c+1)*w-7]=m[:,c*w+7:(c+1)*w-7]
    if n=="pylon2": e=edt(m); g=e>4.2; g[int(m.shape[0]*.74):]=0
    Image.fromarray((gf(g.astype(np.float32),.6)*255).clip(0,255).astype(np.uint8)).save(n+"_g.png")

a=np.array(Image.open("pylon2_g.png")); b=np.array(Image.open("pylon_g.png")); k=int(a.shape[0]*.16); a[:k]=b[:k]; Image.fromarray(a).save("pylon2_g.png")
