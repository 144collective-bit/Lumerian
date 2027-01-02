import sys; sys.path.insert(0,__file__.rsplit("/",1)[0]); from hermes import *
which,w,h,spp,out=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]),int(sys.argv[4]),sys.argv[5]
import os.path
if not os.path.exists(HERE+"pylon_g.png"): outline_masks()
EM=(.03,1,.42); VI=(.42,.14,1); GO=(1,.5,.1); CINZEL=None
coal=[emit("c1",(1,.22,.03),9),emit("c2",(1,.1,.01),3),plain("c3",(.02,.018,.016))]; bronze=metal("bronze",(.3,.17,.08),.4); gold=metal("gold",(1,.66,.26),.17)
GOLD[0]=gold; robe=plain("robe",(.035,.03,.032),.95)
def adept(loc,rz=0,sc=1.12):
    sculpt("adept",robe,loc=loc,rot=(0,0,rz),sc=sc); c,s=math.cos(rz),math.sin(rz); x,y=.44*sc,-.4*sc
    px,py=loc[0]+x*c-y*s,loc[1]+x*s+y*c; lathe([(0,0),(.016,0),(.018,1.9),(0,1.92)],bronze,n=12,loc=(px,py,loc[2])); return px,py
def capital(mat,loc,r=1.26):
    a=np.linspace(0,2*np.pi,257); z=np.linspace(0,1,40)
    R=r*(1+.62*z**2.6)[:,None]*(1+.018*np.cos(a*24)*(1-z[:,None])**.5); P=np.stack([R*np.cos(a),R*np.sin(a),np.repeat((z*2.1)[:,None],257,1)],-1)
    o=grid("cap",P,mat,loc=loc); lathe([(r*1.62,2.1),(r*1.63,2.16),(r*1.5,2.22),(0,2.22)],mat,loc=loc); return o
def build_columns(mat,plain_,spots,hh=10.5,r=1.4):
    o0=None
    for i,(x,y,rz) in enumerate(spots):
        if o0 is None: o0=column(mat,r,hh); o0.location=(x,y,.55); o0.rotation_euler=(0,0,rz)
        else: inst(o0.data,(x,y,.55),(0,0,rz))
        lathe([(0,0),(r*1.42,0),(r*1.45,.1),(r*1.42,.42),(r*1.3,.55),(0,.56)],plain_,loc=(x,y,0)); capital(plain_,(x,y,.55+hh))
        for k in range(4): z=.55+hh-.12-.17*k; lathe([(r*.9,z-.06),(r*.935,z-.05),(r*.95,z),(r*.935,z+.05),(r*.9,z+.06)],plain_,loc=(x,y,0))
        box((x,y,.55+hh+2.22+.45),(1.35,1.35,.45),plain_)
def star7(R): return [[(R*math.sin(2*math.pi*i*3/7),R*math.cos(2*math.pi*i*3/7)) for i in range(7)]]
def hall(portrait=False):
    portrait=which=='phone'
    sand=stone("sand","sandstone_blocks_04",.16,(1,.84,.66),.8,.95,.02); glow=stone("glow","sandstone_cracks",.3,(1,.86,.7),.62,.75,.02,glow=("shaft_g.png",EM,3.2)); pl=stone("pl","sandstone_cracks",.3,(1,.86,.7),.62,.75,.02)
    flo=stone("floor","granite_tile_03",.14,(.5,.47,.44),.42,.5,.004,(.07,.42),.5,wet=True); blk=stone("blk","dark_rock_02",.3,(.8,.85,.95),.55,.35,.008,(.22,.45),.5)
    grid("floor",np.stack([*np.meshgrid(np.linspace(-26,26,2),np.linspace(-20,46,2)),np.zeros((2,2))],-1),flo)
    ys=[-1,6.6,17.4,25]; build_columns(glow,pl,[(s*5.9,y,.3+i*.7+(s>0)*1.5) for i,y in enumerate(ys) for s in(-1,1)]+[(s*12.4,y,i*1.1+s) for i,y in enumerate([-1,6.6,17.4,25]) for s in(-1,1)])
    T=.55+10.5+2.22+.9
    for s in(-1,1):
        for x in(5.9,12.4): box((s*x,14,T+.75),(1.3,34,.75),sand)
        box((s*13,14,T+2),(8.2,34,.5),sand)
    for a,b in((-20,7.6),(16.4,46)): box((0,(a+b)/2,T+2),(4.95,(b-a)/2,.5),sand)
    for s in(-1,1): relief("wall",21,14,.06,sand,(s*18.5,14,0),(0,0,-s*math.pi/2),step=2); box((s*19.4,14,8),(.8,34,9),sand)
    relief("wall",24,16,.06,sand,(0,36.6,0),step=2); box((0,38,8),(20,1,10),sand)
    sculpt("thoth",blk,loc=(0,31,1.6),sc=1.2); sculpt("moon",gold,loc=(0,31,1.6),sc=1.2); box((0,31.2,.45),(3,4.2,.45),blk,.05); box((0,31,.95),(2.5,3.9,.3),blk,.04)
    en=emit("en",EM,7); enl=emit("enl",EM,3.2); cy=12
    neon(star7(3),en,.017,(0,cy,.012)); neon([ring(3.0),ring(3.55)],enl,.012,(0,cy,.012)); neon([ring(3.45)],enl,.006,(0,cy,.012))
    for i in range(7):   # seven small discs on the star's points
        a=2*math.pi*i/7; neon([ring(.16,40)],en,.011,(3.275*math.sin(a),cy+3.275*math.cos(a),.012))
    # the pendulum
    Lc=11.4; an=.13; top=(0,cy,T+1.5-.2); L=top[2]-1.75; bx,bz=L*math.sin(an),top[2]-L*math.cos(an)
    d=(Vector((bx,cy,bz))-Vector(top)); q=d.to_track_quat("-Z","Y").to_euler()
    lathe([(0,0),(.032,0),(.032,-L),(0,-L)],bronze,n=12,loc=top,rot=q,flip=True)
    lathe([(0,-.98),(.02,-.95),(.1,-.72),(.3,-.55),(.48,-.32),(.55,0),(.48,.3),(.3,.5),(.13,.58),(.1,.7),(.14,.74),(.14,.8),(.05,.86),(0,.87)],gold,loc=(bx,cy,bz),rot=q,sc=1.35)
    lathe([(.553,-.05),(.575,-.03),(.575,.03),(.553,.05)],bronze,loc=(bx,cy,bz),rot=q,sc=1.35)
    arc=[(L*1.085*math.sin(t),0,top[2]-cy*0-L*1.085*math.cos(t)) for t in np.linspace(-an,an,60)]; neon([(arc,False)],emit("ar",EM,2.2),.006,(0,cy,0))
    box((0,cy,T+1.45),(5,.32,.3),bronze)
    for s in(-1,1):
        for y in(.6,27.4): brazier((s*4.2,y,0),bronze,coal,210)
    light("SPOT",(2.2,15.5,T+14),60000,(.72,.84,1),.7,at=(0,12,0),spot=.46); light("AREA",(0,26.5,13),900,(1,.72,.45),3,at=(0,31,7)); light("POINT",(0,27.5,1.2),160,(.2,1,.55),.5)
    light("AREA",(-3.5,6,6),420,(1,.72,.42),1.5,at=(1.8,12,2)); light("SPOT",(-4.5,24,10),2200,(1,.82,.6),.6,at=(0,31,9.5),spot=.6); light("AREA",(0,-12,9),500,(.55,.68,1),9,at=(0,8,4))
    sky(s=.02,col=(.3,.45,1)); fog((0,13,6.4),(19,34,6.9),.011,(.9,.94,1),.5)
    from things import things; things(globals(),sand,pl,blk,bronze,gold,coal,EM)
    V={"hall":((.9,-8.6,1.9),(.1,14,4.7),24,0),"phone":((.45,-5.6,1.75),(.15,14,4.3),22,-.085),"wall":((-2.35,18.9,1.8),(-3.95,23.0,1.95),30,0),"pool":((-10.0,11.6,1.75),(-5.0,12.0,2.55),16,0),"bowl":((-1.5,4.1,1.95),(-2.55,5.55,.98),30,0),"bar":((.5,20.4,1.75),(0,24.6,1.25),26,0),"stones":((2.9,7.9,1.9),(6.6,13.0,1.15),22,0),"lamp":((2.0,3.5,1.75),(2.85,5.6,1.42),34,0),"rhythm":((-1.5,4.7,1.7),(.4,12,2.6),24,0)}
    global VIEWS; VIEWS=V; v=V[which.split(",")[0]]; cam(v[0],v[1],v[2]); S.camera.data.shift_y=v[3]
    return dict(bloom=.07,exp=.55)
def gate(portrait=False):
    sand=stone("sand","sandstone_blocks_04",.13,(1,.82,.62),.85,1,.03); rel=stone("rel","sandstone_cracks",.22,(1,.83,.64),.7,.9,.025,glow=("pylon_g.png",EM,1.9)); rel2=stone("rel2","sandstone_cracks",.22,(1,.83,.64),.7,.9,.025,glow=("pylon2_g.png",EM,1.9)); mar=marble(); blk=stone("blk","dark_rock_02",.3,(.85,.88,1),.7,.4,.01,(.25,.5),.5); ibm=stone("ibm","rock_face_03",.45,(1,.9,.8),.6,.5,.02,(.4,.8),.4); gr=stone("gr","granite_tile_03",.5,(.9,.62,.5),.7,.9,.003,(.25,.5),.5); dune=stone("dune","dense_sand",.3,(1,.8,.58),.95,1,.012); way=stone("way","sandstone_blocks_08",.16,(.85,.75,.62),.6,.8,.012,(.12,.6),.5,wet=True)
    W,Hh,D,gx=15,18,5,3.1
    for s in(-1,1):
        cx=s*(gx+W/2+.4); b=.10
        relief("pylon" if s<0 else "pylon2",W,Hh,.13,rel if s<0 else rel2,(cx,0,0),batter=b,step=2,mirror=s<0)
        t=W/2; k=(1-b); dy=b*W/2*.35; V=[(-t,0,0),(t,0,0),(t,D,0),(-t,D,0),(-t*k,dy,Hh),(t*k,dy,Hh),(t*k,D-dy,Hh),(-t*k,D-dy,Hh)]; V=[(x,y+(.14 if y<1 else 0),z) for x,y,z in V]
        mesh("py",V,[(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7),(4,5,6,7)],sand,smooth=False,loc=(cx,0,0))
        # corner rolls and the curved cornice
        for e in(-1,1): neon([([(e*t,0.05,0),(e*t*k,dy+.05,Hh)],False)],sand,.2,(cx,0,0))
        neon([([(-t*k-.1,dy,Hh),(t*k+.1,dy,Hh)],False)],sand,.22,(cx,0,0))
        q=np.linspace(0,1,24); pr=np.concatenate([[(-.0,0)],np.stack([-.95*q**2.6,.2+1.5*q],-1),[(-.98,1.95),(1.,1.95)]]); xs=np.linspace(-t*k-.1,t*k+.1,241); fl=.035*np.abs(np.sin(xs*np.pi*1.25)); P=np.stack([np.repeat(xs[None],len(pr),0),pr[:,0:1]+fl*(pr[:,1:2]<1.8)+dy,np.repeat(pr[:,1:2],241,1)+Hh],-1); grid("corn",P,sand,loc=(cx,0,0),smooth=True); box((cx,D/2+.3,Hh+1),(t*k+.1,D/2-.1,.95),sand)
        box((s*6.3,-4.9,.5),(2.35,3.75,.5),gr,.05)
        if s<0: sculpt("thoth",blk,loc=(-6.3,-4.7,1.7),sc=1.12); sculpt("moon",gold,loc=(-6.3,-4.7,1.7),sc=1.12)
        else: hermes(mar,gold,loc=(6.3,-5.1,1.32),rz=-.14,sc=1.05)
        ob=(s*11.8,-9,1.3); hh=15.5; c0,c1=.85,.56; V=[(-c0,-c0,0),(c0,-c0,0),(c0,c0,0),(-c0,c0,0),(-c1,-c1,hh),(c1,-c1,hh),(c1,c1,hh),(-c1,c1,hh)]; mesh("ob",V,[(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)],gr,smooth=False,loc=ob); mesh("pyr",[*V[4:],(0,0,hh+1.35)],[(0,1,4),(1,2,4),(2,3,4),(3,0,4)],gold,smooth=False,loc=ob); box((ob[0],ob[1],.55),(1.5,1.5,.75),gr,.05)
        relief("jamb",1.15,hh*.93,.035,gr,(ob[0],ob[1]-c0-.02+.0,1.5),(-math.atan((c0-c1)/hh),0,0),step=2,batter=0).scale=(.95,1,1)
        for y in(-15.5,-21): box((s*5.9,y,.4),(.55,.85,.5),gr,.04); sculpt("ibis",ibm,loc=(s*5.9,y,1.05),sc=.78,rot=(0,0,-s*math.pi/2*-1 if False else s*-.0))
        brazier((s*2.75,-9.2,.06),bronze,coal,420,1.3); brazier((s*2.75,-21,.06),bronze,coal,260,1.1)
    # gateway
    for s in(-1,1): box((s*(gx+.1),1.9,5.4),(.75,2.3,5.4),sand); relief("jamb",1.3,10.5,.07,sand,(s*(gx+.1),-.42,0),step=2)
    box((0,1.9,11.6),(gx+.85,2.3,1.0),sand); q=np.linspace(0,1,24); pr=np.concatenate([[(0,0)],np.stack([-.9*q**2.6,.15+1.1*q],-1),[(-.92,1.45),(1,1.45)]]); xs=np.linspace(-gx-.85,gx+.85,161); P=np.stack([np.repeat(xs[None],len(pr),0),pr[:,0:1]+.03*np.abs(np.sin(xs*np.pi*1.5))*(pr[:,1:2]<1.3)-.4,np.repeat(pr[:,1:2],161,1)+12.5],-1); grid("c2",P,sand); box((0,2,13.2),(gx+.85,2.2,.72),sand)
    en=emit("en",EM,3.6); es=emit("es",EM,2.2); neon([([(-2.3,0),(-2.3,10.5),(2.3,10.5),(2.3,0)],False)],en,.03,(0,-.47,.1),(math.pi/2,0,0)); neon([([(-2.12,0),(-2.12,10.3),(2.12,10.3),(2.12,0)],False)],es,.012,(0,-.47,.1),(math.pi/2,0,0))
    # winged disc over the door
    wing=[ring(.42,70),ring(.55,70)]; L=[]
    for s in(-1,1):
        for j in range(6): L.append(([(s*(.62+.02*j),.24-.1*j),(s*(1.5),.34-.13*j),(s*(3.05-.3*j),.2-.15*j)],False))
        L.append(([(s*.62,.24),(s*1.5,.34),(s*3.05,.2),(s*2.3,-.35),(s*1.3,-.52),(s*.62,-.3)],True))
    neon(wing+L,en,.018,(0,-.55,11.62),(math.pi/2,0,0))
    # inside the door: a lit court beyond
    for i in range(3):
        for s in(-1,1): box((s*3.3,9+i*5,5),(.9,.9,5),sand,.1)
    box((0,25,8),(9,.5,9),sand); light("AREA",(0,20,7),2600,(1,.55,.25),4,at=(0,8,0)); neon([ring(1.7),ring(1.5)],en,.03,(0,24.3,5.2),(math.pi/2,0,0)); neon(star7(1.5),en,.022,(0,24.3,5.2),(math.pi/2,0,0))
    # paving and desert
    grid("way",np.stack([*np.meshgrid(np.linspace(-3.1,3.1,2),np.linspace(-60,26,2)),np.full((2,2),.06)],-1),way); box((0,-17,-.1),(3.25,45,.15),way,.02)
    g=900; X,Y=np.meshgrid(np.linspace(-130,130,g),np.linspace(-60,170,g)); from scipy.ndimage import gaussian_filter as gf; r=np.random.default_rng(4); big=gf(r.standard_normal((g,g)),38); big/=big.std(); sm=gf(r.standard_normal((g,g)),(6,11)); sm/=sm.std(); far=np.clip((np.hypot(X,Y*.9)-28)/60,0,1); Z=.06*sm*np.clip((np.abs(X)-3)/2,0,1)-.02+far*(3.2*big+3)+np.where(np.abs(X)<3.3,-.2,0); grid("dune",np.stack([X,Y,Z],-1),dune)
    tablet((-1.95,-13.6,.06),gr,EM)
    light("SPOT",(.6,-11.5,3.2),620,(1,.66,.40),.25,at=(6.3,-5,7.0),spot=.9); light("SPOT",(-.6,-12.5,2.4),2300,(1,.62,.34),.8,at=(-6.3,-5,6.5),spot=.8)
    if portrait: cam((.35,-27.5,1.7),(.1,0,5.0),21.5); S.camera.data.shift_y=-.085
    else: cam((.55,-32.5,1.7),(.05,0,7.9),27)
    sky("tex/belfast_sunset_puresky.hdr",.17,math.radians(208)); light("AREA",(-16,-42,16),2600,(.6,.68,1),16,at=(0,0,7)); fog((0,0,12),(70,60,14),.0022,(1,.86,.78),.5)
    return dict(bloom=.07,exp=.35)
def tablet(loc,base,EM):
    import bmesh; x,y,z=loc; box((x,y,z+.28),(.72,.42,.28),base,.03); box((x,y,z+.62),(.58,.32,.07),base,.02)
    out=[(-.44,0),(.44,0),(.44,1.05)]+[(.44*math.cos(a),1.05+.44*math.sin(a)) for a in np.linspace(.08,math.pi-.08,28)]+[(-.44,1.05)]
    bm=bmesh.new(); f=bm.faces.new([bm.verts.new((a,-.065,b)) for a,b in out]); r=bmesh.ops.extrude_face_region(bm,geom=[f]); bmesh.ops.translate(bm,vec=(0,.13,0),verts=[v for v in r["geom"] if isinstance(v,bmesh.types.BMVert)]); bmesh.ops.recalc_face_normals(bm,faces=bm.faces); bmesh.ops.bevel(bm,geom=[e for e in bm.edges if abs(e.calc_face_angle(0))>.5],offset=.014,segments=2,affect="EDGES"); m=bpy.data.meshes.new("tab"); bm.to_mesh(m); bm.free()
    em=plain("emer",(.004,.16,.075),.12); p=next(q for q in em.node_tree.nodes if q.type=="BSDF_PRINCIPLED"); p.inputs["Emission Color"].default_value=(.01,.5,.2,1); p.inputs["Emission Strength"].default_value=.05; m.materials.append(em); T=(x,y,z+.69); R=(-.10,0,0); inst(m,T,R)
    fr=[(a*.9,-.071,.05+b*.935) for a,b in out]; neon([fr],emit("te",EM,3.4),.008,T,R); r=np.random.default_rng(3); L=[]
    for i in range(11):   # rows of cut writing, too small to read and not pretending to be a text
        zz=1.16-.095*i; u=-.31
        while u<.30: w=r.uniform(.012,.035); k=r.integers(3); L.append(([(u,-.07,zz),(u+(w if k else 0),-.07,zz+(.034 if k!=1 else 0))],False)); L.append(([(u+w*.5,-.07,zz),(u+w*.5,-.07,zz+.036)],False)); u+=w+.022
    neon(L,emit("tw",EM,1.5),.0032,T,R); light("POINT",(x,y-.7,z+1.7),3,(.15,1,.5),.25)
def nigredo():
    rock=stone("rock","rock_face_03",.13,(.85,.8,.85),.75,.35,.06,(.35,.8),.5); blk=stone("blk","dark_rock_02",.22,(.8,.82,1),.6,.3,.015,(.12,.5),.5,wet=True); car=stone("car","dark_rock_02",.3,(.85,.85,1),.75,.3,.01,(.3,.6),.5)
    from scipy.ndimage import gaussian_filter as gf; r=np.random.default_rng(8); nu,nv=900,420
    def ns(s): a=gf(r.standard_normal((nv,nu)),s,mode="wrap"); return a/a.std()
    th=np.linspace(0,2*np.pi,nu); z=np.linspace(0,1,nv); n=.75*ns(34)+.3*ns(13)+.11*ns(5)+.03*ns(1.6); n[:,-1]=n[:,0]; n=n*np.clip(.3+z[:,None]*1.6,0,1); R=15.5*np.sqrt(np.clip(1-(z*.985)**3.2,0,1))[:,None]+n*.9; R=np.maximum(R,1.7); P=np.stack([R*np.cos(th),R*np.sin(th)+6,np.repeat((z*19-2.6)[:,None],nu,1)+n*.3],-1); grid("cave",P,rock,flip=True)
    # floor with rings of steps going down to black water
    pr=[(13.5,0)]; 
    for i in range(4): a=6.4-i*.75; pr+=[(a+.03,-.42*i),(a,-.42*i-.03),(a,-.42*(i+1))]
    pr+=[(0,-1.68)]; lathe(pr[::-1],blk,n=256,loc=(0,6,0),smooth=False)
    wat=plain("wat",(.002,.002,.004),.03); t=wat.node_tree; b=next(n for n in t.nodes if n.type=="BSDF_PRINCIPLED"); no=N(t,"ShaderNodeTexNoise"); no.inputs["Scale"].default_value=14; bu=N(t,"ShaderNodeBump"); bu.inputs["Distance"].default_value=.0025; t.links.new(no.outputs[0],bu.inputs["Height"]); t.links.new(bu.outputs[0],b.inputs["Normal"]); lathe([(0,0),(4.6,0)],wat,n=128,loc=(0,6,-1.3),flip=True)
    vi=emit("vi",VI,8); vs=emit("vs",VI,4)
    # motto cut in the top step, letter by letter, V I T R I O L brighter
    M="VISITA · INTERIORA · TERRAE · RECTIFICANDO · INVENIES · OCCULTUM · LAPIDEM · "; f=HERE and "cinzel.ttf"; hot=emit("hot",(1,.55,.12),9); first=True
    for i,ch in enumerate(M):
        a=-math.pi/2-.62+2*math.pi*i/len(M); ini=i==0 or M[i-1]==" "
        if ch!=" ": text(ch,hot if ini and ch!="·" else vs,.52,(7.25*math.cos(a),6+7.25*math.sin(a),.012),(0,0,a+math.pi/2),f)
    neon([ring(6.72,256),ring(7.8,256)],vs,.012,(0,6,.01)); neon([ring(6.42,256)],vi,.018,(0,6,-.02))
    # the hidden stone on its plinth
    lathe([(0,-1.7),(.9,-1.7),(.85,-1.1),(.62,-.95),(.55,-.1),(.72,.05),(.72,.2),(0,.2)][::-1],car,n=8,loc=(0,6,0),smooth=False,flip=True)
    import bmesh; bm=bmesh.new(); bmesh.ops.create_icosphere(bm,subdivisions=2,radius=.68); q=np.random.default_rng(2)
    for v in bm.verts: v.co*=q.uniform(.84,1.1); v.co.z*=1.25
    m=bpy.data.meshes.new("st"); bm.to_mesh(m); bm.free(); ob=plain("obs",(.012,.01,.018),.08); m.materials.append(ob); inst(m,(0,6,.95),(0,.2,.4))
    bm=bmesh.new(); bm.from_mesh(m); sm=[e for i,e in enumerate(bm.edges) if (i*7)%8==0]; L=[([tuple(v.co*1.003) for v in e.verts],False) for e in sm]; bm.free(); neon(L,emit("seam",(1,.5,.1),7),.0045,(0,6,.95),(0,.2,.4)); light("POINT",(0,5.2,.6),30,(1,.55,.15),.2)
    # black sun on the far wall
    a=np.linspace(0,2*np.pi,2); lathe([(0,.25),(2.35,.25),(2.5,.1),(2.5,-.6)],car,n=128,loc=(0,15.3,6.6),rot=(math.pi/2,0,0)); lathe([(0,.3),(1.55,.3),(1.62,.24)],plain("sol",(.0015,.001,.002),1),n=128,loc=(0,15.3,6.6),rot=(math.pi/2,0,0))
    neon([ring(1.68,160)],vi,.03,(0,14.98,6.6),(math.pi/2,0,0)); neon([ring(2.42,160)],vs,.012,(0,14.98,6.6),(math.pi/2,0,0)); rays=[]
    for i in range(24): an=2*math.pi*i/24; L=2.3 if i%2==0 else 2.02; rays.append(([(1.8*math.cos(an),1.8*math.sin(an)),(L*math.cos(an),L*math.sin(an))],False))
    neon(rays,vs,.014,(0,14.98,6.6),(math.pi/2,0,0))
    for s in(-1,1):
        relief("jamb",1.7,10.2,.07,car,(s*4.1,14.6,0),(0,0,-s*.22),step=1); box((s*4.15,15.3,5.1),(.95,.62,5.2),car,.05,(0,0,-s*.22)); sculpt("ibis",car,loc=(s*8.2,10.6,1.1),sc=1.5,rot=(0,0,-s*.75)); box((s*8.2,10.6,.35),(.8,1.25,.5),car,.04,(0,0,-s*.75)); brazier((s*5.9,13.1,0),bronze,coal,520,1.15); brazier((s*10.2,2.5,0),bronze,coal,420,1.15)
    adept((-4.6,-1.9,0),math.pi-.55); cam((.7,-9.2,4.5),(.05,8.5,2.2),23)
    light("SPOT",(-1.5,4,21),60000,(.8,.8,1),.3,at=(0,6,.6),spot=.17); light("SPOT",(3.5,1.5,4.5),900,(1,.66,.36),.2,at=(0,6,.7),spot=.35); light("AREA",(0,9,10),60,(.5,.35,1),4,at=(0,15,6)); light("AREA",(3,-4.5,8),420,(.5,.5,1),5,at=(0,6,0)); light("POINT",(0,13.6,6.6),110,VI,.6)
    sky(s=.01,col=(.4,.4,1)); fog((0,6,6),(13,13,9),.008,(.9,.88,1),.45)
    return dict(bloom=.08,exp=.75)
k={"gate":gate,"gphone":lambda:gate(True),"nigredo":nigredo}.get(which,hall)(); k["exp"]+=float(sys.argv[6]) if len(sys.argv)>6 else 0; 
names=which.split(",")
if len(names)>1:
    for n in names: v=VIEWS[n]; cam(v[0],v[1],v[2]); S.camera.data.shift_y=v[3]; render(out+n,w,h,spp,**k)
else: render(out,w,h,spp,**k)
