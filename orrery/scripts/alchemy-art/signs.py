"""The signs of the five elements, the seven metals and the three principles as cut stones: python signs.py out.png kind [size samples] [frame frames]

Each is the app's own sign (signs.json, traced from src/deck/sigils.ts by its strokes) cut from one great jewel, with a hint of the
thing it names alive inside it, held in polished metal and ringed with diamonds. Needs Blender's Python module and scikit-image.
"""
import sys,os,json
import numpy as np
from scipy.spatial import cKDTree
from scipy.ndimage import zoom
from skimage.measure import marching_cubes,find_contours
from skimage.draw import polygon2mask
out,KIND=sys.argv[1:3]; PXL,SP=[int(x) for x in (sys.argv[3:5] or (440,40))]; FRM=sys.argv[5:7]
here=os.path.dirname(os.path.abspath(__file__)); TOOLS=next(p for p in (here+'/bottles.py',here+'/relic.py') if os.path.exists(p))
METALS=('lead','tin','iron','copper','quicksilver','silver','gold')
sys.argv=['x',out,KIND if KIND in METALS else 'quicksilver' if KIND=='mercury' else 'gold',str(PXL),str(PXL),str(SP),*FRM]; t=open(TOOLS).read()
def cut(a,b): i=t.index(a); return t[i:t.index(b,i)]
exec(cut('import bpy','EGG=EL in')); IN=.91; boost=1.7; random.seed(4)

# ---- the plan of a sign: how far every place is from its strokes, and how far along them ----
K=.0262; STEP=.0075
WIDE={'aether':.055,'silver':.06,'earth':.165,'air':.165,'sulphur':.165,'copper':.175,'quicksilver':.165,'mercury':.165,'lead':.18,'tin':.18,'iron':.175}.get(KIND,.20)
SET=.080; CUT=.17 if KIND=='aether' else .29  # the diamond band, and the length of one facet
strokes=[np.array(s,float) for s in json.load(open(here+'/signs.json'))[KIND]]
def dense(s):
    a,b=s[:-1],s[1:]; u=np.linspace(0,1,6,endpoint=False)[:,None,None]; return np.concatenate([(a+(b-a)*u).swapaxes(0,1).reshape(-1,2),s[-1:]])

D=[dense(s) for s in strokes]; run=[]; far=0
for s in D: r_=np.concatenate([[0],np.cumsum(np.hypot(*np.diff(s,axis=0).T))])*K; n_=max(2,round(r_[-1]/CUT)); run.append(far+r_*n_*CUT/max(r_[-1],1e-6)); far+=n_*CUT
L=[(np.stack([(s[:,0]-50)*K,(50-s[:,1])*K],-1),u) for s,u in zip(D,run)]
ax=np.arange(-1.62,1.62,STEP); ay=np.arange(-.30,.24,STEP); X,Z=np.meshgrid(ax,ax,indexing='ij'); grid=np.stack([X,Z],-1).reshape(-1,2)
def dist(lines):  # to the nearest stroke exactly, and exactly how far along it, so that a facet is a true plane
    A=np.concatenate([s[:-1] for s,_ in lines]); B=np.concatenate([s[1:] for s,_ in lines]); U=np.concatenate([u[:-1] for _,u in lines]); V=np.concatenate([u[1:] for _,u in lines]); best=np.full(len(grid),9.); run_=np.zeros(len(grid)); near=cKDTree((A+B)/2).query(grid,k=6)[1]
    for c in range(6):
        a,b=A[near[:,c]],B[near[:,c]]; q=b-a; h=np.clip(((grid-a)*q).sum(1)/np.maximum((q*q).sum(1),1e-12),0,1); d=np.hypot(*(grid-a-q*h[:,None]).T); w=d<best-1e-9; best[w]=d[w]; run_[w]=(U[near[:,c]]+h*(V[near[:,c]]-U[near[:,c]]))[w]
    return best.reshape(X.shape),run_.reshape(X.shape)
def inside(s): return polygon2mask(X.shape,np.stack([((s[:,0]-50)*K-ax[0])/STEP,((50-s[:,1])*K-ax[0])/STEP],-1))
d2,along=dist(L)
if KIND=='silver': d2=np.where(inside(strokes[0]),-d2,d2)
if KIND=='aether':  # the star is one stone, with a great diamond where its ring is
    s_,i_=dist(L[:1]); s_=np.where(inside(strokes[0]),-s_,s_); r_,j_=dist(L[2:]); r_-=.045; along=np.where(s_<r_,i_,j_); d2=np.maximum(np.minimum(s_,r_),.36-np.hypot(X,Z))
f=np.clip(WIDE-d2,0,None); tri=lambda ph=0,p=CUT: 2*np.abs((along/p+ph)%1-.5)
def cutmesh(sd):  # corners fall exactly on the planes they belong to, so that every facet comes out flat
    V,F,_,_=marching_cubes(sd.astype(np.float32),0); return V*STEP+np.array([ax[0],ay[0],ax[0]]),F
def solid(sd,m,facets=0):
    V,F=cutmesh(sd); me=bpy.data.meshes.new('s'); me.vertices.add(len(V)); me.vertices.foreach_set('co',V.astype(np.float32).ravel()); me.loops.add(len(F)*3); me.loops.foreach_set('vertex_index',F.astype(np.int32).ravel()); me.polygons.add(len(F)); me.polygons.foreach_set('loop_start',np.arange(0,len(F)*3,3,dtype=np.int32)); me.update(calc_edges=True); me.polygons.foreach_set('use_smooth',[not facets]*len(F)); me.materials.append(m); me.validate(); o=own(link(bpy.data.objects.new('s',me)))
    return o
ROOT=link(bpy.data.objects.new('root',None)); go=(math.cos(PH),math.sin(PH)); own=lambda o:(setattr(o,'parent',ROOT),o)[1]
def slab(w,front,back):  # an outline w wide, its face and its back as high as they are told
    y=ay[None,:,None]; fr_,bk=[np.broadcast_to(v,d2.shape)[:,None,:] for v in (front,back)]; return np.maximum((d2-w)[:,None,:],np.maximum(-y-fr_,y-bk)*.9)
def rim(w0,w1,y0,y1,r=.011):
    a=np.maximum(w0-d2,d2-w1)[:,None,:]; b=np.maximum(ay-y1,y0-ay)[None,:,None]; a,b=np.broadcast_arrays(a+r,b+r); return np.minimum(np.maximum(a,b),0)+np.hypot(np.maximum(a,0),np.maximum(b,0))-r
def round_(w,gap):  # evenly spaced places all round the outline at w
    for c in find_contours(d2,w):
        c=c*STEP+ax[0]; s=np.concatenate([[0],np.cumsum(np.hypot(*np.diff(c,axis=0).T))])
        if s[-1]<.2: continue
        n=max(4,round(s[-1]/gap)); u=np.linspace(0,s[-1],n,endpoint=False); yield from zip(np.interp(u,s,c[:,0]),np.interp(u,s,c[:,1]))
def bead(x,y,z,r,m):
    bm=bmesh.new(); bmesh.ops.create_icosphere(bm,subdivisions=3,radius=r); me=bpy.data.meshes.new('bd'); bm.to_mesh(me); bm.free(); [setattr(p,'use_smooth',True) for p in me.polygons]; me.materials.append(m); o=own(link(bpy.data.objects.new('bd',me))); o.location=(x,y,z)
def stone_(x,y,z,r,m):  # a brilliant: table, crown, girdle and point
    q=8; V=[(r*.56*math.cos((i+.5)*math.tau/q),-r*.42,r*.56*math.sin((i+.5)*math.tau/q)) for i in range(q)]+[(r*math.cos(i*math.tau/q),0,r*math.sin(i*math.tau/q)) for i in range(q)]+[(0,r*.8,0)]; F=[tuple(range(q))]
    for i in range(q): j=(i+1)%q; F+=[(i,q+i,q+j),(i,q+j,j),(q+i,2*q,q+j)]
    bm=bmesh.new(); vs=[bm.verts.new(v) for v in V]; [bm.faces.new([vs[i] for i in f]) for f in F]; bmesh.ops.recalc_face_normals(bm,faces=bm.faces); me=bpy.data.meshes.new('st'); bm.to_mesh(me); bm.free(); me.materials.append(m); o=own(link(bpy.data.objects.new('st',me))); o.location=(x,y,z)
def box(loc,sx,sy,e,col=(1,1,1)):
    """A softbox: seen only in what it is reflected by, so every edge has something bright and clean to catch."""
    m,nt,mo=mat('bx'); em=N(nt,'ShaderNodeEmission',Strength=e); em.inputs[0].default_value=(*col,1); nt.links.new(em.outputs[0],mo.inputs[0]); me=bpy.data.meshes.new('b'); me.from_pydata([(-sx/2,-sy/2,0),(sx/2,-sy/2,0),(sx/2,sy/2,0),(-sx/2,sy/2,0)],[],[(0,1,2,3)]); me.materials.append(m); o=link(bpy.data.objects.new('b',me)); o.location=loc; o.rotation_euler=(-Vector(loc)).to_track_quat('Z','Y').to_euler(); o.visible_camera=False
def pmetal(n,a,b,rough=.12,scr=.12,bs=30,old=.36,glow=0,tint=(1,1,1)):
    """Polished metal: bright where it is touched, darker in the grain, with fine hair scratches."""
    m,nt,mo=mat(n); p=N(nt,'ShaderNodeBsdfPrincipled',Metallic=1); p.inputs['Emission Color'].default_value=(*tint,1); p.inputs['Emission Strength'].default_value=glow; c=ramp(nt,[(old-.12,a),(old+.10,b)],noiseT(nt,3.2,10,.72,dist=.8)); nt.links.new(c.outputs[0],p.inputs[0]); rr=ramp(nt,[(.35,(rough*2.6,)*3),(.62,(rough,)*3)],noiseT(nt,6,9,.7)); nt.links.new(rr.outputs[0],p.inputs['Roughness']); b_=N(nt,'ShaderNodeBump',Strength=scr,Distance=.012); nt.links.new(noiseT(nt,bs,8,.7),b_.inputs['Height']); nt.links.new(b_.outputs[0],p.inputs['Normal']); nt.links.new(p.outputs[0],mo.inputs[0]); return m

def life(stops,scale,emis,dist=2.2,det=9):
    """What shows from inside the stone: a sheet behind it that glows and slowly turns over, broken up by every facet."""
    m,nt,mo=mat('life'); p=N(nt,'ShaderNodeBsdfPrincipled',Roughness=.12,Metallic=.55); c=ramp(nt,stops,noiseT(nt,scale,det,.66,(go[0]*.16,go[1]*.16,.4),dist)); nt.links.new(c.outputs[0],p.inputs[0]); nt.links.new(c.outputs[0],p.inputs['Emission Color']); p.inputs['Emission Strength'].default_value=emis; nt.links.new(p.outputs[0],mo.inputs[0]); return m
def jewel(col,ior=1.77,rough=0,milk=0):
    m,nt,mo=mat('jw'); p=N(nt,'ShaderNodeBsdfPrincipled',Roughness=rough,IOR=ior); p.inputs['Transmission Weight'].default_value=1-milk; p.inputs['Subsurface Weight'].default_value=milk; p.inputs['Subsurface Scale'].default_value=.15; p.inputs[0].default_value=(*col,1); nt.links.new(p.outputs[0],mo.inputs[0]); return m
gold=lambda: pmetal('gold',(.70,.36,.08),(1,.75,.29),.07,.05)
# the stone, what lives inside it, and for a metal the metal that holds it
W1=(1,1,1); bright=lambda g=.10: pmetal('mirror',(.75,.76,.8),W1,.04,.01,glow=g)
KINDS={
 'fire':((1,.10,.06),lambda:life([(.40,(.10,.0,.0)),(.50,(.75,.03,.0)),(.60,(1,.22,.01)),(.72,(1,.62,.12))],2.0,.62+.08*go[0])),
 'water':((.12,.40,1),lambda:life([(.36,(.0,.03,.30)),(.50,(.0,.16,.75)),(.62,(.05,.55,.95)),(.74,(.75,.97,1))],1.9,.34,3)),
 'air':((.80,.93,1),lambda:life([(.38,(.07,.17,.38)),(.50,(.36,.58,.88)),(.64,(.95,.98,1))],1.7,.72,1.4)),
 'earth':((.10,.85,.28),lambda:life([(.36,(.0,.07,.02)),(.50,(.02,.35,.08)),(.62,(.20,.75,.16)),(.74,(.80,.95,.35))],2.2,.20,1.6)),
 'aether':((.62,.36,1),lambda:life([(.38,(.05,.01,.20)),(.50,(.30,.08,.85)),(.62,(.45,.35,1)),(.74,(1,.85,1))],2.0,.42,2.4)),
 'sulphur':((1,.95,.10),lambda:life([(.38,(.50,.20,.0)),(.52,(1,.60,.02)),(.68,(1,.92,.30))],2.0,.55)),
 'mercury':((.62,.95,.93),lambda:life([(.36,(.10,.16,.45)),(.47,(.10,.60,.70)),(.56,(.75,.95,.95)),(.66,(.62,.35,.85)),(.78,(1,.75,.85))],1.6,.30,3)),
 'salt':((.97,.98,1),lambda:life([(.38,(.16,.19,.26)),(.50,(.72,.77,.86)),(.66,W1)],2.2,.52,1)),
 'lead':((.16,.15,.24),bright,lambda:pmetal('pb',(.10,.11,.15),(.42,.44,.52),.16,.10)),'tin':((.36,.62,1),bright,lambda:pmetal('sn',(.55,.57,.62),(.92,.94,.97),.09,.05)),
 'iron':((.62,.03,.07),bright,lambda:pmetal('fe',(.16,.12,.11),(.50,.47,.46),.16,.10)),'copper':((1,.42,.24),bright,lambda:pmetal('cu',(.50,.16,.07),(1,.50,.32),.08,.05)),
 'gold':((1,.74,.14),lambda:bright(.20),gold),'quicksilver':((.84,.88,.96),lambda:bright(.22),lambda:pmetal('hg',(.70,.73,.80),W1,.02,.02)),'silver':((.86,.92,1),lambda:life([(.34,(.10,.20,.48)),(.50,(.50,.66,.95)),(.64,(.96,.98,1))],1.1,.55,.8),lambda:pmetal('ag',(.62,.64,.70),W1,.07,.05))}
col,back_,*held=KINDS[KIND]; METAL=bool(held); trim=gold(); bezel=held[0]() if METAL else trim
# the cut: a steep girdle, long kite-shaped facets that meet in points along the stroke, and a flat table on top
top=min(.175,WIDE*.95); G_=WIDE-.028; g=np.clip(G_-d2,0,None); deep=float(g.max())
crown=np.minimum(np.minimum(.045+g*2.2,.062+g*.80+.050*tri()),np.minimum(.088+g*.40+.060*tri(.5),.150))
pav=np.minimum(.004+g*.50+.055*tri(.5),.080)
if KIND=='silver':
    u,v=(X*.8+Z*.6)/.25,(Z*.8-X*.6)/.25; q_=lambda w,h=0: 2*np.abs((w+h)%1-.5); crown=np.minimum(.045+g*1.3,.115+.042*(q_(u)+q_(v))); pav=np.minimum(.012+g*.6,.030+.030*(q_(u,.5)+q_(v,.5)))
solid(slab(G_,crown,pav),jewel(col),1)
solid(slab(WIDE-.008,-.082,.135),back_())
solid(rim(WIDE-.034,WIDE+.002,-.082,.15),bezel); solid(rim(WIDE,WIDE+SET,-.034,.13),trim); solid(rim(WIDE+.010,WIDE+SET-.010,-.041,.0,.004),pmetal('pt',(.80,.81,.84),W1,.10,.02,glow=.22)); solid(rim(WIDE+SET-.008,WIDE+SET+.012,-.052,.135),trim)
DIA=jewel((1,1,1),2.2); V=[];F=[]; C=[]
def brilliant(x,y,z,r,q=8,sp=None):  # table, crown, girdle and point
    sp=random.random() if sp is None else sp; j=len(V); an=[(i+sp)*math.tau/q for i in range(q)]
    V.extend([(x+r*.55*math.cos(a+math.pi/q),y-r*.40,z+r*.55*math.sin(a+math.pi/q)) for a in an]+[(x+r*math.cos(a),y,z+r*math.sin(a)) for a in an]+[(x,y+r*.8,z)]); F.append(tuple(j+i for i in range(q)))
    for i in range(q): k=(i+1)%q; F.extend([(j+i,j+q+i,j+q+k),(j+i,j+q+k,j+k),(j+q+i,j+2*q,j+q+k)])
def mesh(name,V,F,m,smooth=False):
    bm=bmesh.new(); vs=[bm.verts.new(v) for v in V]; [bm.faces.new([vs[i] for i in q]) for q in F]; bmesh.ops.recalc_face_normals(bm,faces=bm.faces); me=bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); me.materials.append(m); own(link(bpy.data.objects.new(name,me)))
def bead(x,y,z,r,m):
    bm=bmesh.new(); bmesh.ops.create_icosphere(bm,subdivisions=2,radius=r); me=bpy.data.meshes.new('bd'); bm.to_mesh(me); bm.free(); [setattr(p,'use_smooth',True) for p in me.polygons]; me.materials.append(m); o=own(link(bpy.data.objects.new('bd',me))); o.location=(x,y,z)
gap=.078; pts=list(round_(WIDE+SET/2-.001,gap))
for x,z in pts: brilliant(x,-.058,z,.0345)
for x,z in round_(WIDE+SET-.006+.008,gap/2): bead(x,-.054,z,.0165,trim)
if KIND=='aether':
    solid(np.maximum(np.maximum(np.hypot(X,Z)-.315,.255-np.hypot(X,Z))[:,None,:],np.abs(ay+.02)[None,:,None]-.10),trim); solid(np.maximum(np.hypot(X,Z)[:,None,:]-.27,np.abs(ay-.135)[None,:,None]-.01),pmetal('bright',(.95,.95,.97),W1,.25,.0,glow=.55)); brilliant(0,-.09,0,.262,8,.0)
    for a in np.arange(24)*math.tau/24: bead(.287*math.cos(a),-.122,.287*math.sin(a),.021,trim)
mesh('dia',V,F,DIA)
# a jeweller's lights: large soft windows for the metal, and small hard points for the stones; they drift a little, and so the facets wink
sw=go[1]
box((-4.5+.5*sw,-3.2,3.6),2.4,3.4,9,(1,.92,.80)); box((4.8,-2.2,1.2+.5*sw),1.0,5,8,(.80,.88,1)); box((0,-5.5,5.2),4.5,1.2,8); box((-3.2,-5.5,-2.6),2.2,.8,4,(1,.80,.58)); box((1.8+.5*sw,-7.5,.4),.5,3,5); box((0,3.5,4),4,1.5,9); box((5.2,5.6,-.3),5,5,1.7,(1,.90,.74)); box((-6,1.2,.5),2,4,4,(1,.93,.82))
for i in range(14): a=i*2.4; box((3.2*math.cos(a)+.3*sw,-6.5+.6*math.sin(i*1.3),2.6*math.sin(a)+.3*go[0]),.22,.22,60)
def light(loc,s,pw,c): l=bpy.data.lights.new('a','AREA'); l.size=s; l.energy=pw; l.color=c; o=link(bpy.data.objects.new('a',l)); o.location=loc; o.rotation_euler=(-Vector(loc)).to_track_quat('-Z','Y').to_euler(); o.visible_camera=False
light((-3,-5,4),.5,260,(1,.95,.87)); light((3.5,-3,-1),.6,110,(.78,.87,1))
W=H=PXL; ROOT.rotation_euler=(0,0,math.radians(-21+5*sw)); exec(cut("w=bpy.data.worlds.new('w')","if EL in ('quicksilver'")); bg.inputs[0].default_value=(.085,.078,.085,1); bg.inputs[1].default_value=1
cam=bpy.data.cameras.new('c'); cam.lens=36*9.4/{'silver':2.6,'aether':3.0,'iron':2.7,'copper':2.75,'quicksilver':2.85,'mercury':2.85,'sulphur':2.85,'lead':2.9,'tin':2.95,'gold':2.62,'salt':2.7}.get(KIND,2.85); co=link(bpy.data.objects.new('c',cam)); co.location=(0,-9.2,1.6); co.rotation_euler=(Vector((0,0,0))-co.location).to_track_quat('-Z','Y').to_euler(); sc.camera=co
exec(t[t.index('r=sc.render; r.engine'):].replace("film_transparent_glass=True","film_transparent_glass=False"))
