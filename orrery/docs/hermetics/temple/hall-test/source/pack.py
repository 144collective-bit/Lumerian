import numpy as np,json,os,sys,ctypes,glob
from PIL import Image
from scipy.ndimage import distance_transform_edt as edt,gaussian_filter as gf
O='site/'; G,Rg=3.0,3.0
DRAFT='draft' in sys.argv; _load=np.load
def NL(p):
    if DRAFT and p.startswith('bk/') and p.endswith('.npy') and not os.path.exists(p): return np.full((75028,3) if 'statue' in p else (256,256,3),.08,np.float32)
    return _load(p)
np.load=NL
def den(a):
    import pyoidn
    d=pyoidn.Device(); d.commit(); a=np.ascontiguousarray(a.astype(np.float32)); o=np.zeros_like(a); f=pyoidn.Filter(d,pyoidn.OIDN_FILTER_TYPE_RT); f.set_image(pyoidn.OIDN_IMAGE_COLOR,a,pyoidn.OIDN_FORMAT_FLOAT3,a.shape[1],a.shape[0]); f.set_image(pyoidn.OIDN_IMAGE_OUTPUT,o,pyoidn.OIDN_FORMAT_FLOAT3,a.shape[1],a.shape[0]); f.set_bool("hdr",True); f.commit(); f.execute(); return o
def enc(a): return Image.fromarray((np.clip(a/Rg,0,1)**(1/G)*255+.5).astype(np.uint8)[::-1])
def save(a,n,q=88): enc(a).save(O+n+'.webp',quality=q,method=6); print(n,a.shape,os.path.getsize(O+n+'.webp')//1024,'KB')
def dilate(a,it=10):
    m=a.sum(-1)>0
    i=edt(~m,return_distances=False,return_indices=True); return a[i[0],i[1]]
if DRAFT and not os.path.exists('bk/far_geo.npz'): import shutil; shutil.copy('bk/near_geo.npz','bk/far_geo.npz')
for n in ('near','far','floor'): a=np.load(f'bk/{n}.npy').astype(np.float32); save(dilate(den(a)),n)
for i in range(8): save(den(np.load(f'bk/c{i}.npy').astype(np.float32)),f'c{i}')
save(np.concatenate([np.concatenate([den(np.load(f'bk/c{8+r*4+k}.npy').astype(np.float32)) for k in range(4)],1) for r in range(2)],0),'cout')
for i in range(7): save(den(np.load(f'bk/w{i}.npy').astype(np.float32)),f'w{i}')
bins={}
def put(name,/,**k):
    off=0; meta={}
    with open(O+name+'.bin','wb') as f:
        for a,v in k.items():
            v=np.ascontiguousarray(v); b=v.tobytes(); meta[a]=dict(o=off,n=v.size,t=v.dtype.name); f.write(b); p=(-len(b))%4; f.write(b'\0'*p); off+=len(b)+p
    bins[name]=meta; print(name,off//1024,'KB')
for n in('near','far'): g=np.load(f'bk/{n}_geo.npz'); put(n,p=g['p'].astype(np.float32),uv=(g['uv'].clip(0,1)*65535).round().astype(np.uint16),i=g['i'])
def normals(v,f):
    n=np.zeros_like(v); c=np.cross(v[f[:,1]]-v[f[:,0]],v[f[:,2]]-v[f[:,0]]); [np.add.at(n,f[:,k],c) for k in range(3)]; return n/np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-9)
def out(v,f):  # make every surface face outwards
    a,b,c=v[f[:,0]].astype(float),v[f[:,1]].astype(float),v[f[:,2]].astype(float); return f if (a*np.cross(b,c)).sum()>0 else f[:,::-1]
d=np.load('thoth_lo.npz'); v,g=d['v'],d['g']; f=out(v,d['f']); hi=np.load('thoth.npz')
from scipy.spatial import cKDTree
n=normals(hi['v'],out(hi['v'],hi['f']))[cKDTree(hi['v']).query(v)[1]]; n2=normals(v,f); n=np.where((n*n2).sum(1,keepdims=True)>.5,n,n2)   # fine carving kept in the normals
k=g[f]; c=np.where((k==2).sum(1)>=2,2,np.where((k==1).sum(1)>=2,1,0)); o=np.argsort(c,kind='stable'); L=np.load('bk/statue.npy')
put('thoth',p=v.astype(np.float32),n=(n*127).round().astype(np.int8),l=(np.clip(L/Rg,0,1)**(1/G)*255).round().astype(np.uint8),i=f[o].astype(np.uint32)); groups=[int((c==j).sum()) for j in range(3)]
import fast_simplification as fs
m=np.load('moon.npz'); a,b=fs.simplify(m['v'],m['f'],target_count=12000); b=out(a,b); put('moon',p=a.astype(np.float32),n=(normals(a,b)*127).round().astype(np.int8),i=b.astype(np.uint32))
# the glowing signs: a distance field stays razor sharp at any size
if not os.path.exists('sh2.png'):
    sys.argv=['x','none']; s=open('assets.py').read(); s=s.replace('np.save(name+"_h.npy",carve(a,w/nc*.07).astype(np.float32)); Image.fromarray(a).save(name+"_m.png")','Image.fromarray(a).save("sh2.png")'); exec(s+'\ncolumns("x",3072,4608,8,3)')
m=np.array(Image.open('sh2.png')); n=int(4608*10.5/(2*np.pi*1.4*1.5)); w=384; out=[]
for c in(1,5):
    a=m[:n,c*w:(c+1)*w].copy()>127; a[:,:14]=0; a[:,-14:]=0; s=edt(~a)-edt(a); sd=np.clip(.5-s/32,0,1); gl=gf(a.astype(np.float32),13)+.6*gf(a.astype(np.float32),34); out.append(np.stack([sd,np.clip(gl*2.2,0,1)**.5,0*sd],-1))
im=Image.fromarray((np.concatenate(out,1)*255).astype(np.uint8)); im=im.resize((512,int(n*512/768)),Image.LANCZOS); im.save(O+'signs.webp',quality=92,method=6); print('signs',im.size,os.path.getsize(O+'signs.webp')//1024)
# stone grain and granite
a=np.array(Image.open('tex/sandstone_cracks_d.jpg').convert('L').resize((1024,1024))).astype(np.float32); r=a/gf(a,24,mode='wrap'); Image.fromarray((np.clip(r*.5,0,1)*255).astype(np.uint8)).save(O+'grain.webp',quality=85)
Image.open('tex/granite_tile_03_d.jpg').resize((1024,1024)).save(O+'granite.webp',quality=86)
import bpy
for n in('pend','stat'):
    if DRAFT and not os.path.exists(f'bk/probe_{n}.exr'): a=np.full((128,256,4),.25,np.float16); a[40:60,60:80]=6; a.tofile(O+f'env_{n}.bin'); continue
    i=bpy.data.images.load(os.path.abspath(f'bk/probe_{n}.exr')); w,h=i.size; a=np.empty(w*h*4,np.float32); i.pixels.foreach_get(a); a=np.roll(a.reshape(h,w,4),-w//4,1); a=a.reshape(h//2,2,w//2,2,4).mean((1,3)); lo=a[:h//4]; lo[...,:3]=.8*np.tanh(lo[...,:3]/.8)*[1,.74,.46]; a[...,3]=1; np.clip(a,0,60).astype(np.float16).tofile(O+f'env_{n}.bin'); print(n,a.shape)
json.dump(dict(bins=bins,groups=groups,scene=json.load(open('bk/scene.json'))),open(O+'hall.json','w'))
# moon crown: soft ball shading and seas on the disc, a plain bright crescent
y,x=np.mgrid[0:512,0:512]/511.; X=(x-.5)*1.8; Z=8+y*1.8; r=np.hypot(X,Z-9.0)/.52
b=np.array(Image.open('tex/rock_face_03_h.jpg' if os.path.exists('tex/rock_face_03_h.jpg') else 'tex/dark_rock_02_d.jpg').convert('L').resize((512,512))).astype(float); b=gf(b,3); b=(b-b.min())/(b.max()-b.min())
ball=np.sqrt(np.clip(1-(r*.93)**2,0,1)); k=np.where(r<1,(.25+.75*ball)*(.35+.9*b),.62*(.85+.3*b)); k=gf(k,1)
Image.fromarray((np.clip(k,0,1)*255).astype(np.uint8)[::-1]).convert('RGB').save(O+'moon.webp',quality=90)
