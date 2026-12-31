"""The signs of the five elements, the seven metals and the three principles as solid things: python signs.py out.png kind [size samples] [frame frames]

Each is the app's own sign (signs.json, traced from src/deck/sigils.ts by its strokes) given a body: an element's is made of the
element, and a metal's planet is cast in the metal. Needs Blender's Python module and scikit-image.
"""
import sys,os,json
import numpy as np
from scipy.spatial import cKDTree
from scipy.ndimage import zoom
from skimage.measure import marching_cubes
out,KIND=sys.argv[1:3]; PXL,SP=[int(x) for x in (sys.argv[3:5] or (440,40))]; FRM=sys.argv[5:7]
here=os.path.dirname(os.path.abspath(__file__)); TOOLS=next(p for p in (here+'/bottles.py',here+'/relic.py') if os.path.exists(p))
METALS=('lead','tin','iron','copper','quicksilver','silver','gold')
sys.argv=['x',out,KIND if KIND in METALS else 'quicksilver' if KIND=='mercury' else 'gold',str(PXL),str(PXL),str(SP),*FRM]; t=open(TOOLS).read()
def cut(a,b): i=t.index(a); return t[i:t.index(b,i)]
exec(cut('import bpy','EGG=EL in')); IN=.91; boost=1.7; random.seed(4)
exec(cut('def vol(name',"glow={'fire'")); exec(cut('def wisps(',"if EL=='air'")); exec(cut('def metal(n','def ingot'))
exec('\n'.join(l[4:] for l in cut('    def fl(nt,mo):',"    vol('flame'").splitlines()))
fr=lambda p,s=1,o=5: noise.fractal(Vector(p)*s,1,2,o)
# ---- the body of a sign: a field of distances, cut into a surface ----
K=.024 if KIND in METALS else .0275; STEP=.0125 if PXL>300 else .02
strokes=[np.array(s,float) for s in json.load(open(here+'/signs.json'))[KIND]]
def dense(s):
    a,b=s[:-1],s[1:]; u=np.linspace(0,1,6,endpoint=False)[:,None,None]; return np.concatenate([(a+(b-a)*u).reshape(-1,2),s[-1:]])
P2=np.concatenate([dense(s) for s in strokes]); P2=np.stack([(P2[:,0]-50)*K,(50-P2[:,1])*K],-1)
if KIND in ('aether',): P2*=.98
ax=np.arange(-1.7,1.7,STEP); ay=np.arange(-.46,.46,STEP); X,Z=np.meshgrid(ax,ax,indexing='ij')
def field(seed,cells,oct_=4,rough=.55):
    g=np.random.default_rng(seed); f=np.zeros((len(ax),len(ay),len(ax)),np.float32); amp=1
    for o in range(oct_):
        n_=[max(3,int(cells*2**o*len(a_)/len(ax))+3) for a_ in (ax,ay,ax)]; z=zoom(g.normal(size=n_).astype(np.float32),[l/(m-1.0001) for l,m in zip(f.shape,n_)],order=3 if o<2 else 1,mode='nearest'); z=z[:f.shape[0],:f.shape[1],:f.shape[2]]; z=np.pad(z,[(0,a_-b_) for a_,b_ in zip(f.shape,z.shape)],mode='edge'); f+=amp*z; amp*=rough
    return f/f.std()
d2=cKDTree(P2).query(np.stack([X,Z],-1).reshape(-1,2))[0].reshape(X.shape)
if KIND=='silver':  # the Moon is a whole crescent, not its outline
    from skimage.draw import polygon2mask
    s=strokes[0]; poly=np.stack([((s[:,0]-50)*K-ax[0])/STEP,((50-s[:,1])*K-ax[0])/STEP],-1); d2=np.where(polygon2mask(d2.shape,poly),-d2,d2)
def body(w_,th,rd,chamfer=0):
    a=(d2[:,None,:]-w_+rd).astype(np.float32); b=(np.abs(ay)[None,:,None]-th+rd).astype(np.float32); a,b=np.broadcast_arrays(a,b); s=np.minimum(np.maximum(a,b),0)+np.hypot(np.maximum(a,0),np.maximum(b,0))-rd
    return np.maximum(s,(a+b)*.7071-rd-chamfer) if chamfer else s
def solid(sd,m,name='sign'):
    V,F,_,_=marching_cubes(sd,0); V=V*STEP+np.array([ax[0],ay[0],ax[0]]); me=bpy.data.meshes.new(name); me.vertices.add(len(V)); me.vertices.foreach_set('co',V.astype(np.float32).ravel()); me.loops.add(len(F)*3); me.loops.foreach_set('vertex_index',F.astype(np.int32).ravel()); me.polygons.add(len(F)); me.polygons.foreach_set('loop_start',np.arange(0,len(F)*3,3,dtype=np.int32)); me.update(calc_edges=True); me.polygons.foreach_set('use_smooth',[True]*len(F)); me.materials.append(m); me.validate(); o=link(bpy.data.objects.new(name,me)); o.parent=ROOT; return o
ROOT=link(bpy.data.objects.new('root',None)); go=(math.cos(PH),math.sin(PH))
def light(loc,sz,sy,pw,col,glossy=True):
    l=bpy.data.lights.new('a','AREA'); l.shape='RECTANGLE'; l.size=sz; l.size_y=sy; l.energy=pw; l.color=col; o=link(bpy.data.objects.new('a',l)); o.location=loc; o.rotation_euler=(-Vector(loc)).to_track_quat('-Z','Y').to_euler(); o.visible_camera=False; o.visible_glossy=glossy; return o
def point(loc,pw,col,sz=.2):
    l=bpy.data.lights.new('p','POINT'); l.energy=pw; l.color=col; l.shadow_soft_size=sz; o=link(bpy.data.objects.new('p',l)); o.location=loc; o.parent=ROOT; o.visible_camera=False; o.visible_glossy=False
own=lambda o: (setattr(o,'parent',ROOT),o)[1]
def soup(name,V,F,m): me=bpy.data.meshes.new(name); me.from_pydata(V,[],F); me.materials.append(m); return own(link(bpy.data.objects.new(name,me)))
along=lambda: random.choice(P2)
YAW=-24
if KIND=='fire':
    coal=surf('coal',[(.3,(.008,.007,.007)),(.7,(.07,.05,.042))],5,.85,bump=.9,emis=([(.52,(0,0,0)),(.57,(.30,.004,.0)),(.62,(1,.075,.0)),(.70,(1,.34,.01))],3.1,1.7+.25*go[0]))
    lump=np.abs(field(2,9,3)); solid(body(.165,.18,.05)+.030*field(1,6,4)+.030*np.round(lump*1.7)/1.7-.03,coal)
    for k,(x,z,s) in enumerate([(-1.0,-.62,.34),(-.62,-.72,.30),(-.2,-.70,.33),(.22,-.72,.30),(.64,-.70,.33),(1.0,-.62,.32),(-.78,-.12,.30),(-.55,.28,.28),(-.32,.68,.30),(.78,-.12,.30),(.55,.28,.28),(.32,.68,.30),(0,1.12,.40)]): o=vol('fl',(s*(.86+.16*math.sin(k*1.9)),s*.62,s*(1.42+.34*math.sin(k*2.7))),(x+.05*math.sin(k*2.1),.02+.05*math.cos(k*1.7),z+.24+.05*math.sin(k*3.3)),fl); own(o); o.rotation_euler=(0,0,k*2.4); [setattr(n_.inputs[4],'default_value',21) for n_ in o.data.materials[0].node_tree.nodes if n_.type=='MAP_RANGE' and abs(n_.inputs[4].default_value-7.5)<.01]
    sp=surf('sp',[(0,(1,.4,.06)),(1,(1,.5,.12))],emis=([(0,(1,.40,.06)),(1,(1,.5,.12))],1,16))
    for k in range(46): p=along(); f=(random.random()+FR/NF)%1; own(blob('s',(p[0]*.97+.05*math.sin(PH+k),random.gauss(0,.18),p[1]*.8+f*1.0),.013*math.sin(math.pi*f)+.0005,sp,1,0))
    point((0,-.6,-.2),20,(1,.28,.05)); point((0,.1,.2),30,(1,.25,.04))
if KIND=='water':
    m,nt,mo=mat('wt'); p=N(nt,'ShaderNodeBsdfPrincipled',Roughness=.04,IOR=1.33); lw=N(nt,'ShaderNodeLayerWeight',Blend=.42); nz=noiseT(nt,2.6,7,.66,(go[0]*.22,go[1]*.22,0),2.2); ad=N(nt,'ShaderNodeMath',_operation='MULTIPLY_ADD'); ad.inputs[1].default_value=.55; nt.links.new(lw.outputs['Facing'],ad.inputs[0]); s2=N(nt,'ShaderNodeMath',_operation='MULTIPLY_ADD'); s2.inputs[1].default_value=1.9; s2.inputs[2].default_value=-.62; nt.links.new(nz,s2.inputs[0]); nt.links.new(s2.outputs[0],ad.inputs[2])
    c=ramp(nt,[(.14,(.0,.006,.05)),(.40,(.0,.035,.20)),(.62,(.003,.16,.50)),(.80,(.05,.45,.80)),(.93,(.75,.93,1))],ad.outputs[0]); nt.links.new(c.outputs[0],p.inputs[0]); nt.links.new(c.outputs[0],p.inputs['Emission Color']); p.inputs['Emission Strength'].default_value=.30
    b=N(nt,'ShaderNodeBump',Strength=.6,Distance=.06); nt.links.new(noiseT(nt,4.5,7,.6,(go[0]*.12,go[1]*.12,0),.6),b.inputs['Height']); nt.links.new(b.outputs[0],p.inputs['Normal']); nt.links.new(p.outputs[0],mo.inputs[0])
    wob=.034*field(1,4,3)+.022*(-np.abs(field(6,6,3)))+.022*(field(2,7,3)*go[0]+field(3,7,3)*go[1])+.026*(field(4,4,2)*go[1]-field(5,4,2)*go[0]); sd=body(.165,.18,.15)+wob; o=solid(sd,m)
    for k in range(90):  # drops thrown off it, each round once in a loop
        p=along(); a=math.atan2(p[1]+.1,p[0])+random.gauss(0,.5); f=(random.random()+FR/NF)%1; r=.16+.55*f; own(blob('dr',(p[0]+math.cos(a)*r*.6,random.gauss(0,.2),p[1]+math.sin(a)*r*.6+.42*f-.75*f*f),(.007+.030*random.random()**2.2)*math.sin(math.pi*min(1,f*1.05+.02))**.6+.0004,m,3,.1))
    point((0,-1.2,.2),20,(.1,.5,1))
if KIND=='air':
    G=np.random.default_rng(9); sd=body(.085,.085,.08); XX,YY,ZZ=np.meshgrid(ax,ay,ax,indexing='ij',sparse=True)
    for i in range(0,len(P2),max(1,len(P2)//210)):
        r=G.uniform(.085,.185); x,z=P2[i]+G.normal(0,.042,2); y=G.normal(0,.09); sd=np.minimum(sd,np.sqrt((XX-x)**2+(YY-y)**2+(ZZ-z)**2)-r)
    sd=sd-.030*np.abs(field(2,11,4))-.012*np.abs(field(3,26,2))+.032+.012*(field(4,5,2)*go[0]+field(5,5,2)*go[1])
    m,nt,mo=mat('cl'); p=N(nt,'ShaderNodeBsdfPrincipled',Roughness=1); p.inputs['Subsurface Weight'].default_value=.8; p.inputs['Subsurface Radius'].default_value=(.5,.6,.8); p.inputs['Subsurface Scale'].default_value=.25; p.inputs['Specular IOR Level'].default_value=0; c=ramp(nt,[(.36,(.045,.065,.11)),(.52,(.24,.31,.43)),(.68,(.80,.87,.96))],noiseT(nt,1.5,6,.62)); nt.links.new(c.outputs[0],p.inputs[0])
    lw=N(nt,'ShaderNodeLayerWeight',Blend=.35); er=ramp(nt,[(.35,(0,0,0)),(.95,(1,1,1))],lw.outputs['Facing']); tr=nt.nodes.new('ShaderNodeBsdfTransparent'); mx=nt.nodes.new('ShaderNodeMixShader'); nt.links.new(er.outputs[0],mx.inputs[0]); nt.links.new(p.outputs[0],mx.inputs[1]); nt.links.new(tr.outputs[0],mx.inputs[2]); nt.links.new(mx.outputs[0],mo.inputs[0]); solid(sd,m)
    for x,z,s in [(-1.0,-.72,.55),(1.0,-.72,.55),(.05,.95,.50),(0,-.78,.5),(-.55,.15,.42),(.55,.15,.42)]: own(wisps('w',(.62,.76,1),2.0,1.0,bias=1.75,top=(.3,-.3),rad=.5,sc=2.0,twist=1.6,dims=(s,s*.6,s*.62),loc=(x,-.05,z)))
    fl_=max(0,1-abs((FR if NF>1 else 7)-7)/3.4)**1.4
    if fl_>0:
        bolt=surf('bolt',[(0,(1,1,1)),(1,(1,1,1))],emis=([(0,(.45,.66,1)),(1,(.80,.90,1))],1,22*fl_)); random.seed(12)
        def lightning(p,q_,w_,wob,forks=2):
            p,q_=Vector(p),Vector(q_); P=[p+(q_-p)*k/9+Vector([random.gauss(0,wob)*(0<k<9) for _ in range(3)]) for k in range(10)]
            for a_,b_ in zip(P,P[1:]): own(tube('lt',[a_,b_],w_,bolt))
            for _ in range(forks): k=random.randint(3,6); lightning(P[k],P[k]+(q_-p)*.34+Vector([random.gauss(0,wob*3) for _ in range(3)]),w_*.55,wob*.6,0)
        lightning((-.12,-.30,.95),(-.80,-.36,-.70),.008,.040); lightning((.40,-.30,.40),(1.0,-.36,-1.0),.007,.040); point((-.35,-.7,0),34*fl_,(.45,.66,1)); point((.6,-.7,-.4),26*fl_,(.45,.66,1))
if KIND=='earth':
    rock=surf('rock',[(.28,(.045,.036,.028)),(.48,(.17,.13,.095)),(.72,(.36,.31,.25))],3.4,.92,bump=1,bscale=13); moss=surf('moss',[(.3,(.03,.085,.012)),(.7,(.20,.34,.05))],10,.9,bump=.6); bark=surf('bark',[(.3,(.05,.03,.02)),(.7,(.16,.10,.06))],10,.9,bump=1); leaf=surf('leaf',[(.3,(.05,.15,.02)),(.7,(.27,.42,.07))],8,.7,bump=.2)
    # rock breaks into steps
    n1=field(1,5,3); sd=body(.108,.15,.04)+.022*n1+.020*np.round(field(2,4,2)*1.6)/1.6+.010*field(3,20,2); o=solid(sd,rock); n=len(o.data.vertices); V=np.empty(n*3,np.float32); o.data.vertices.foreach_get('co',V); V=V.reshape(-1,3); N_=np.empty(n*3,np.float32); o.data.vertices.foreach_get('normal',N_); N_=N_.reshape(-1,3)
    g=np.random.default_rng(6); idx=g.integers(0,n,90000); pts=[i for i in idx if N_[i][2]>.30 or (fr(tuple(V[i]),2.1)>.12 and N_[i][2]>-.5)][:26000]; VV=[];FF=[]
    for i in pts:
        p=Vector(V[i]); u=(Vector(N_[i])*.6+Vector((0,0,.7))).normalized(); w=u.orthogonal().normalized(); a=random.random()*6.28; w=(w*math.cos(a)+u.cross(w)*math.sin(a))*.0075; j=len(VV); VV+=[p-w,p+w,p+u*random.uniform(.03,.085)+Vector((random.gauss(0,.02)+.016*math.sin(PH+p.x*2.4),random.gauss(0,.02),0))]; FF.append((j,j+1,j+2))
    soup('gr',VV,FF,moss)
    def tree(p,L,r):
        tips=[]
        def br(p,d,L,r,n):
            q=p+d*L; own(tube('br',[p,(p+q)/2+Vector((random.gauss(0,.01),random.gauss(0,.01),0)),q],r,bark))
            if n==0: tips.append(q); return
            for _ in range(3): br(q,(d+Vector([random.gauss(0,.45) for _ in range(3)])).normalized(),L*.72,r*.6,n-1)
        br(p,Vector((0,0,1)),L,r,3); V=[];F=[]
        for t_ in tips:
            for _ in range(26):
                c=t_+Vector([random.gauss(0,.18*L) for _ in range(3)]); c.x+=.05*L*math.sin(PH+c.z*3); u=Vector([random.gauss(0,1) for _ in range(3)]).normalized(); v=u.orthogonal().normalized(); s=.08*L; j=len(V); V+=[c+u*s,c+v*s*.6,c-u*s,c-v*s*.6]; F.append((j,j+1,j+2,j+3))
        soup('lv',V,F,leaf)
    for x,y,L,r in [(-.66,0,.17,.026),(-.36,.05,.11,.016),(.46,.02,.14,.020),(.78,-.04,.10,.014),(-.98,-.03,.09,.013)]:
        near=[v for v in V[::7] if abs(v[0]-x)<.05 and abs(v[1]-y)<.06]; tree(Vector((x,y,max(v[2] for v in near)-.03)),L,r)
    for k in range(44): i=random.choice(pts); own(blob('st',Vector(V[i]),random.uniform(.02,.055),rock,2,.4,flat=True))
    point((0,-1.0,.9),16,(1,.92,.7))
if KIND=='aether':
    m,nt,mo=mat('ae'); p=N(nt,'ShaderNodeBsdfPrincipled',Roughness=.10); lw=N(nt,'ShaderNodeLayerWeight',Blend=.5); nz=noiseT(nt,2.0,6,.62,(go[0]*.24,go[1]*.24,0),1.2); s2=N(nt,'ShaderNodeMath',_operation='MULTIPLY_ADD'); s2.inputs[1].default_value=2.4; s2.inputs[2].default_value=-.86; nt.links.new(nz,s2.inputs[0]); ad=N(nt,'ShaderNodeMath',_operation='MULTIPLY_ADD'); ad.inputs[1].default_value=.62; nt.links.new(lw.outputs['Facing'],ad.inputs[0]); nt.links.new(s2.outputs[0],ad.inputs[2])
    c=ramp(nt,[(.10,(.004,.002,.02)),(.32,(.05,.012,.22)),(.50,(.22,.07,.72)),(.66,(.16,.36,1)),(.90,(.95,.86,1))],ad.outputs[0]); p.inputs[0].default_value=(.022,.010,.07,1); nt.links.new(c.outputs[0],p.inputs['Emission Color']); p.inputs['Emission Strength'].default_value=1.6; b=N(nt,'ShaderNodeBump',Strength=.8,Distance=.06); nt.links.new(noiseT(nt,7,6,.6),b.inputs['Height']); nt.links.new(b.outputs[0],p.inputs['Normal']); nt.links.new(p.outputs[0],mo.inputs[0])
    solid(body(.080,.15,.012,.004)+.010*np.round(field(2,8,2)*1.4)/1.4,m)
    st=surf('st',[(0,(1,1,1)),(1,(1,1,1))],emis=([(0,(.8,.75,1)),(1,(1,.95,1))],1,16)); own(blob('core',(0,0,0),.13+.012*go[0],st,4,0))
    for k in range(80): a=random.random()*math.tau+PH*random.choice((1,-1)); r=random.uniform(.35,1.35); own(blob('s',(r*math.cos(a),r*math.sin(a)*.42,r*math.sin(a)*.55+random.gauss(0,.42)),random.uniform(.006,.017),st,1,0))
    for s,b_ in ((1.25,1.95),(.8,1.85)): own(wisps('n',(.52,.36,1),.9,1.0,bias=b_,top=(.1,-.1),rad=.5,sc=1.8,twist=2.2,dims=(s,s*.4,s),loc=(0,.25,0)))
    point((0,-.3,0),9,(.75,.62,1))
if KIND in ('sulphur','salt'):
    HOT=KIND=='sulphur'; G=np.random.default_rng(11)
    # crystals grown out of a rough vein that follows the sign: needles of sulphur, cubes of salt
    if HOT:
        vein=surf('vein',[(.3,(.10,.045,.004)),(.7,(.50,.27,.015))],5,.8,bump=1,emis=([(.56,(0,0,0)),(.64,(1,.13,.0)),(.76,(1,.40,.01))],3,1.0+.15*go[0])); ms=[]
        for c_,e in (((.98,.66,.02),.05),((.90,.50,.01),.03),((1,.80,.10),.09)):
            m,nt,mo=mat('su'); p=N(nt,'ShaderNodeBsdfPrincipled',Roughness=.16); p.inputs['Subsurface Weight'].default_value=.55; p.inputs['Subsurface Radius'].default_value=(.5,.3,.05); p.inputs['Subsurface Scale'].default_value=.16; c=ramp(nt,[(.3,tuple(x*.45 for x in c_)),(.62,c_)],noiseT(nt,4,6,.65)); nt.links.new(c.outputs[0],p.inputs[0]); nt.links.new(c.outputs[0],p.inputs['Emission Color']); p.inputs['Emission Strength'].default_value=e*2.4; b=N(nt,'ShaderNodeBump',Strength=.25,Distance=.02); nt.links.new(noiseT(nt,14,5,.6),b.inputs['Height']); nt.links.new(b.outputs[0],p.inputs['Normal']); nt.links.new(p.outputs[0],mo.inputs[0]); ms.append(m)
    else:
        vein=surf('vein',[(.3,(.10,.085,.075)),(.55,(.34,.30,.28)),(.75,(.70,.68,.66))],6,.9,bump=1); ms=[]
        for c_ in ((.93,.95,1),(.80,.86,.95),(1,.93,.88)):
            m,nt,mo=mat('na'); p=N(nt,'ShaderNodeBsdfPrincipled',Roughness=.09,IOR=1.54); p.inputs['Coat Weight'].default_value=.8; p.inputs['Subsurface Weight'].default_value=.22; p.inputs['Subsurface Radius'].default_value=(.4,.45,.5); p.inputs['Subsurface Scale'].default_value=.18; c=ramp(nt,[(.34,tuple(x*.10 for x in c_)),(.47,tuple(x*.42 for x in c_)),(.62,tuple(x*.92 for x in c_))],noiseT(nt,4.2,9,.72,dist=1.2)); lw=N(nt,'ShaderNodeLayerWeight',Blend=.45); er=ramp(nt,[(.45,(0,0,0)),(1,(.55,.78,1))],lw.outputs['Facing']); nt.links.new(er.outputs[0],p.inputs['Emission Color']); p.inputs['Emission Strength'].default_value=.22; nt.links.new(c.outputs[0],p.inputs[0]); b=N(nt,'ShaderNodeBump',Strength=.3,Distance=.02); nt.links.new(noiseT(nt,11,6,.6),b.inputs['Height']); nt.links.new(b.outputs[0],p.inputs['Normal']); nt.links.new(p.outputs[0],mo.inputs[0]); ms.append(m)
    solid(body(.075,.085,.05)+.022*field(1,8,4),vein)
    for i in range(900 if HOT else 560):
        q_=P2[int(G.integers(0,len(P2)))]; a=G.uniform(0,math.tau); o_=(math.cos(a),math.sin(a)); big=G.random()**2.6
        # each leans outward across the stroke, and toward the eye
        if HOT: own(prism(Vector((q_[0]+o_[0]*.05,-.03,q_[1]+o_[1]*.05)),Vector((o_[0]*.75,-abs(G.normal(.55,.45)),o_[1]*.75+.12)),.09+.20*big,.011+.030*big,random.choice(ms)))
        else:
            s=.018+.088*big; bm=bmesh.new(); bmesh.ops.create_cube(bm,size=2*s); me=bpy.data.meshes.new('cu'); bm.to_mesh(me); bm.free(); me.materials.append(random.choice(ms)); o=own(link(bpy.data.objects.new('cu',me))); bv=o.modifiers.new('b','BEVEL'); bv.width=s*.06; o.location=(q_[0]+o_[0]*.075*G.random(),-.10*G.random()-.03+.06*(G.random()<.3),q_[1]+o_[1]*.075*G.random()); o.scale=(random.uniform(.75,1.2),random.uniform(.8,1.1),random.uniform(.75,1.35)); o.rotation_euler=[random.gauss(0,.5) for _ in range(3)]
    if not HOT: point((0,-.2,0),3,(.75,.86,1)); point((-.9,-.7,.8),5,(1,.86,.7))
    if HOT:
        for k,(x,z,s) in enumerate([(-.50,-.02,.20),(0,-.02,.22),(.50,-.02,.20),(-.42,.42,.18),(.42,.42,.18),(0,1.00,.28)]): o=vol('fl',(s*(.9+.14*math.sin(k*1.9)),s*.66,s*1.45),(x,.12,z+.18),fl); own(o); o.rotation_euler=(0,0,k*2.4); [setattr(n_.inputs[4],'default_value',18) for n_ in o.data.materials[0].node_tree.nodes if n_.type=='MAP_RANGE' and abs(n_.inputs[4].default_value-7.5)<.01]
        point((0,-.6,.1),12,(1,.55,.12)); point((0,.3,.3),16,(1,.42,.05))
    sp=surf('sp',[(0,(1,1,1)),(1,(1,1,1))],emis=([(0,(1,.45,.06) if HOT else (.85,.92,1)),(1,(1,.6,.14) if HOT else (1,1,1))],1,14 if HOT else 5))
    for k in range(40): p=along(); f=(random.random()+FR/NF)%1; own(blob('s',(p[0]*1.05+.05*math.sin(PH+k),random.gauss(0,.2)-.1,p[1]+(.9*f if HOT else .32-.64*f)),(.012 if HOT else .010)*math.sin(math.pi*f)+.0004,sp,1,0))
if KIND in METALS or KIND=='mercury':
    YAW=-20
    if KIND in ('quicksilver','mercury'):
        i=t.index("    # quicksilver mirrors a lit room"); hg=None; exec('\n'.join(l[4:] for l in t[i:t.index('bowl(.86,.20,1.7',i)].rstrip().splitlines())); live_=KIND=='mercury'; solid(body(.125 if live_ else .135,.15,.13)+(.022*(field(3,4,2)*go[0]+field(4,4,2)*go[1])+.018*field(1,4,2) if live_ else .013*field(1,3,2)),hg)
        if live_:  # the principle is alive where the metal lies still: beads of it are thrown off and drawn back round it
            for k in range(26): a=k*math.tau/26*3+PH; rr_=.78+.34*math.sin(k*2.3); own(blob('d',(rr_*math.cos(a),rr_*math.sin(a)*.55,-.05+.95*math.sin(k*1.7)+.05*math.sin(PH+k)),.018+.050*abs(math.sin(k*3.1))**2,hg,4,.04))
        for x,z,r in [] if live_ else [(-.66,-.98,.10),(-.86,-.70,.05),(.70,-1.02,.075),(.52,.02,.05),(.80,-.25,.035)]: own(blob('d',(x,-.05,z),r,hg,5,.05))
    else:
        m={'lead':lambda:metal('pb',(.008,.009,.014),(.045,.050,.072),(.17,.19,.25),.42,.8,9,.46),'tin':lambda:metal('sn',(.07,.075,.085),(.45,.48,.53),(.88,.91,.95),.26,.45,8,.38),'iron':lambda:surf('fe',[(.27,(.035,.010,.005)),(.40,(.17,.050,.020)),(.47,(.05,.047,.047)),(.72,(.30,.29,.29))],3.6,.42,.95,bump=1,bscale=11),
           'copper':lambda:surf('cu',[(.24,(.05,.30,.23)),(.36,(.12,.36,.28)),(.42,(.20,.055,.028)),(.56,(.62,.21,.11)),(.78,(.98,.48,.30))],2.6,.33,.95,bump=.6,bscale=10),'silver':lambda:metal('ag',(.06,.06,.07),(.70,.73,.79),(.97,.98,1),.15,.28,9,.30),'gold':lambda:metal('au',(.06,.022,.004),(.85,.42,.06),(1,.66,.17),.17,.38,9,.34)}[KIND]()
        ch={'silver':.02}.get(KIND,.012); dent=field(1,6,3); pit=np.maximum(0,field(2,15,2)-1.25); solid(body(.02 if KIND=='silver' else {'iron':.108,'tin':.125,'lead':.135,'gold':.145}.get(KIND,.125),.17,.035,ch)+.009*dent+{'iron':.034,'lead':.022,'copper':.024,'gold':.014}.get(KIND,.012)*pit+{'lead':.010,'iron':.008}.get(KIND,.004)*field(3,3,2),m)
    light((-4.2,-1.5,3.6),1.4,3,520,(1,.84,.62)); light((4.4,-1.2,1.6),1.0,4,420,(.55,.70,1)); light((.5,-6,2.2),4,1.2,230,(1,.96,.92)); light((0,2.5,4.5),3,1.5,320,(1,.95,.9)); light((-1.5,-5,-3),3,1,60,(.8,.85,1))
else:
    k={'fire':.35,'aether':.8,'air':.95,'sulphur':.7,'salt':.95}.get(KIND,1); light((-4.2,-2.2,3.8),1.6,3,560*k,(1,.82,.60)); light((4.4,-1.0,2.0),1.2,4,520*k,(.52,.68,1)); light((.5,-6,2.0),4,2,(60 if KIND=='salt' else 170)*k,(1,.96,.92),glossy=KIND=='water'); light((0,2.8,4.5),3,1.5,360*k,(.9,.95,1))
ROOT.rotation_euler=(0,0,math.radians(YAW)); exec(cut("w=bpy.data.worlds.new('w')","cam=bpy"))
cam=bpy.data.cameras.new('c'); VH={'fire':3.35,'aether':2.95,'earth':3.25,'air':3.15,'water':3.1,'sulphur':3.05,'salt':2.7,'mercury':2.75}.get(KIND,2.62); CZ={'fire':.17,'earth':.13,'water':.0,'air':.02,'sulphur':.17}.get(KIND,0); cam.lens=36*9.4/VH; co=link(bpy.data.objects.new('c',cam)); co.location=(0,-9.2,1.9+CZ); co.rotation_euler=(Vector((0,0,CZ))-co.location).to_track_quat('-Z','Y').to_euler(); sc.camera=co
exec(t[t.index('r=sc.render; r.engine'):])
