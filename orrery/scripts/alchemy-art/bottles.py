"""The Alchemy pictures, modelled and lit in Blender: python bottles.py out.png kind [w h samples] [frame frames]

A kind is an element, a principle or a stage (a bottle bound in iron), 'empty', a metal, or 'stone-' and a stage.
A frame of a loop is given as its number and how many there are: everything that moves goes round once.
"""
import bpy, bmesh, math, random, sys
from mathutils import Vector, noise
out,EL=sys.argv[1:3]; W,H,SPP=[int(x) for x in (sys.argv[3:6] or (360,440,80))]
FR,NF=[int(x) for x in (sys.argv[6:8] or (0,1))]; PH=FR/NF*math.tau
random.seed(7)
bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene
def link(o): sc.collection.objects.link(o); return o
def mat(name):
    m=bpy.data.materials.new(name); m.use_nodes=True; nt=m.node_tree; nt.nodes.clear(); o=nt.nodes.new('ShaderNodeOutputMaterial'); return m,nt,o
def N(nt,t,**k):
    n=nt.nodes.new(t)
    for a,b in k.items():
        if a[0]=='_': setattr(n,a[1:],b)
        else: n.inputs[a.replace('__',' ')].default_value=b
    return n
def ramp(nt,stops,fac):
    r=nt.nodes.new('ShaderNodeValToRGB'); e=r.color_ramp.elements
    while len(e)>1: e.remove(e[0])
    e[0].position,e[0].color=stops[0][0],(*stops[0][1],1)
    for p,c in stops[1:]: x=e.new(p); x.color=(*c,1)
    nt.links.new(fac,r.inputs[0]); return r
def coord(nt): return nt.nodes.new('ShaderNodeTexCoord').outputs['Object']
def noiseT(nt,scale,detail=6,rough=.6,off=None,dist=0):
    n=N(nt,'ShaderNodeTexNoise',Scale=scale,Detail=detail,Roughness=rough,Distortion=dist); v=coord(nt)
    if off is not None:
        mp=N(nt,'ShaderNodeMapping'); mp.inputs['Location'].default_value=off; nt.links.new(v,mp.inputs[0]); v=mp.outputs[0]
    nt.links.new(v,n.inputs['Vector']); return n.outputs[0]
def surf(name,stops,scale=6,rough=.7,metal=0,bump=.5,bscale=18,spec=.5,emis=None):
    m,nt,o=mat(name); p=N(nt,'ShaderNodeBsdfPrincipled',Roughness=rough,Metallic=metal); r=ramp(nt,stops,noiseT(nt,scale)); nt.links.new(r.outputs[0],p.inputs['Base Color'])
    b=N(nt,'ShaderNodeBump',Strength=bump,Distance=.04); nt.links.new(noiseT(nt,bscale,10,.7),b.inputs['Height']); nt.links.new(b.outputs[0],p.inputs['Normal'])
    rr=N(nt,'ShaderNodeMapRange'); rr.inputs[3].default_value=max(.05,rough-.2); rr.inputs[4].default_value=min(1,rough+.25); nt.links.new(noiseT(nt,9),rr.inputs[0]); nt.links.new(rr.outputs[0],p.inputs['Roughness'])
    if emis:
        e=ramp(nt,emis[0],noiseT(nt,emis[1],8,.65,(0,0,PH*0),.6)); nt.links.new(e.outputs[0],p.inputs['Emission Color']); p.inputs['Emission Strength'].default_value=emis[2]*(1+.18*math.sin(PH))
    nt.links.new(p.outputs[0],o.inputs[0]); return m
def lathe(name,prof,seg=96,m=None,wob=0):
    bm=bmesh.new(); rings=[]
    for r,z in prof:
        if r<1e-4: rings.append([bm.verts.new((0,0,z))]); continue
        rings.append([bm.verts.new((r*math.cos(a),r*math.sin(a),z)) for a in [k*math.tau/seg for k in range(seg)]])
    for A,B in zip(rings,rings[1:]):
        for k in range(seg):
            j=(k+1)%seg
            if len(A)==1: bm.faces.new((A[0],B[j],B[k])) if len(B)>1 else 0
            elif len(B)==1: bm.faces.new((A[k],A[j],B[0]))
            else: bm.faces.new((A[k],A[j],B[j],B[k]))
    if wob:
        for v in bm.verts: v.co+=noise.noise_vector(v.co*1.3)*wob
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces); me=bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    for p in me.polygons: p.use_smooth=True
    o=link(bpy.data.objects.new(name,me)); 
    if m: me.materials.append(m)
    return o
def blob(name,loc,r,m,sub=3,amt=.35,freq=1.6,scale=(1,1,1),flat=False):
    bm=bmesh.new(); bmesh.ops.create_icosphere(bm,subdivisions=sub,radius=1); s=Vector([random.random()*50 for _ in range(3)])
    for v in bm.verts:
        n=v.co.normalized(); d=1+amt*noise.fractal(n*freq+s,1,2,5)+(amt*.5*(noise.cell(n*2.2+s)-.5) if flat else 0); v.co=Vector((n.x*scale[0],n.y*scale[1],n.z*scale[2]))*d*r
    me=bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); 
    for p in me.polygons: p.use_smooth=not flat
    me.materials.append(m); o=link(bpy.data.objects.new(name,me)); o.location=loc; o.rotation_euler=[random.random()*6 for _ in range(3)]; return o
def tube(name,pts,r,m,cyc=False):
    c=bpy.data.curves.new(name,'CURVE'); c.dimensions='3D'; c.bevel_depth=r; c.bevel_resolution=5; s=c.splines.new('POLY'); s.points.add(len(pts)-1)
    for p,q in zip(s.points,pts): p.co=(*q,1)
    s.use_cyclic_u=cyc; c.materials.append(m); return link(bpy.data.objects.new(name,c))
ring=lambda r,z,n=72:[(r*math.cos(k*math.tau/n),r*math.sin(k*math.tau/n),z) for k in range(n)]

EGG=EL in ('black','white','yellow','red','raw'); METAL=EL in ('lead','tin','iron','copper','quicksilver','silver','gold'); STONE=EL.startswith('stone-'); BARE=METAL or STONE
UP=.62 if EGG else 0
# ---- the glass: a round flask, blown, with a lip
R=1.0; NECK=.27; TOP=2.62+(.62 if EL in ('black','white','yellow','red','raw') else 0)
def body(r,nk,top,z0=0,lip=0):
    a0=math.asin(nk/r); pr=[(r*math.sin(a),1-r*math.cos(a)) for a in [k/60*(math.pi-a0-.22) for k in range(61)]]
    x,z=pr[-1]; zN=1+r*math.cos(a0)+.22
    for k in range(1,13):
        t=k/12; pr.append((x*(1-t)**2+2*(1-t)*t*(nk+.0)+nk*t*t, z*(1-t)**2+2*(1-t)*t*(zN-.16)+zN*t*t))
    pr+= [(nk,zN+(top-zN)*k/8) for k in range(1,9)]
    if lip: pr+= [(nk+.07,top+.02),(nk+.1,top+.07),(nk+.07,top+.12),(nk,top+.13)]
    return pr
T=.07
o_,i_=body(R,NECK,TOP,lip=1),body(R-T,NECK-T*.8,TOP+.13)
gm,nt,mo=mat('glass')
tint=(.86,.9,.95)
g=N(nt,'ShaderNodeBsdfPrincipled',Roughness=.02,IOR=1.45); g.inputs['Transmission Weight'].default_value=1; g.inputs['Base Color'].default_value=(*tint,1)
if 1:
    b=N(nt,'ShaderNodeBump',Strength=.2,Distance=.05); nt.links.new(noiseT(nt,2.6,3,.5),b.inputs['Height']); nt.links.new(b.outputs[0],g.inputs['Normal'])
sh=g.outputs[0]
if 1:  # soot and dust, thick low down and at the neck, broken up by scratches
    geo=nt.nodes.new('ShaderNodeSeparateXYZ'); nt.links.new(coord(nt),geo.inputs[0])
    lo=N(nt,'ShaderNodeMapRange'); 
    for k,v in zip((1,2,3,4),(.0,.75,.62,.0)): lo.inputs[k].default_value=v
    nt.links.new(geo.outputs[2],lo.inputs[0])
    hi=N(nt,'ShaderNodeMapRange')
    for k,v in zip((1,2,3,4),(1.75,2.6,0,.34)): hi.inputs[k].default_value=v
    nt.links.new(geo.outputs[2],hi.inputs[0])
    ad=N(nt,'ShaderNodeMath',_operation='ADD'); nt.links.new(lo.outputs[0],ad.inputs[0]); nt.links.new(hi.outputs[0],ad.inputs[1])
    spots=ramp(nt,[(.44,(0,0,0)),(.72,(1,1,1))],noiseT(nt,3.4,12,.72)); a2=N(nt,'ShaderNodeMath',_operation='ADD'); a2.inputs[1].default_value=.13; nt.links.new(ad.outputs[0],a2.inputs[0])
    mu=N(nt,'ShaderNodeMath',_operation='MULTIPLY'); nt.links.new(a2.outputs[0],mu.inputs[0]); nt.links.new(spots.outputs[0],mu.inputs[1])
    d=N(nt,'ShaderNodeBsdfPrincipled',Roughness=.95); d.inputs['Base Color'].default_value=(.05,.045,.05,1)
    mx=nt.nodes.new('ShaderNodeMixShader'); nt.links.new(mu.outputs[0],mx.inputs[0]); nt.links.new(sh,mx.inputs[1]); nt.links.new(d.outputs[0],mx.inputs[2]); sh=mx.outputs[0]
lp=nt.nodes.new('ShaderNodeLightPath'); tr=N(nt,'ShaderNodeBsdfTransparent'); tr.inputs[0].default_value=(*[c*.93 for c in tint],1); m2=nt.nodes.new('ShaderNodeMixShader')
nt.links.new(lp.outputs['Is Shadow Ray'],m2.inputs[0]); nt.links.new(sh,m2.inputs[1]); nt.links.new(tr.outputs[0],m2.inputs[2]); nt.links.new(m2.outputs[0],mo.inputs[0])
if not BARE: lathe('glass',o_+i_[::-1],128,gm,.012)

# ---- what is in it
IN=R-T-.02
def bowl(level,wave=.0,freq=2.0,chop=0,rr=IN,seg=128,rings=26,m=None,name='fill'):
    a1=math.acos((1-level)/rr) if abs(1-level)<rr else 2; pr=[(rr*math.sin(a),1-rr*math.cos(a)) for a in [k/40*a1 for k in range(41)]]; rl=pr[-1][0]; pr+= [(rl*(1-k/rings),level) for k in range(1,rings+1)]
    pr[-1]=(0,level); o=lathe(name,pr,seg,m); 
    for v in o.data.vertices:
        if v.co.z>level-1e-3:
            e=min(1,(rl-math.hypot(v.co.x,v.co.y))/.12); p=v.co*freq+Vector((math.cos(PH)*.35,math.sin(PH)*.35,3)); v.co.z+=(noise.fractal(p,1,2,4)*wave)*(.35+.65*e)+chop*math.sin(v.co.x*7+PH)*e
    return o
def vol(name,dims,loc,build):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=48,ring_count=24,radius=1,location=loc); o=bpy.context.object; o.scale=dims; m,nt,mo=mat(name); build(nt,mo); o.data.materials.append(m); return o
glow={'fire':(1,.32,.08),'water':(.12,.45,1),'earth':(.95,.95,.7),'air':(.6,.8,1),'spirit':(.75,.68,1),'sulphur':(1,.22,.06),'mercury':(.75,.85,1),'salt':(.8,.95,1),'black':(.6,.5,.85),'white':(.9,.95,1),'yellow':(1,.72,.2),'red':(1,.12,.1),'raw':(.8,.95,.85)}.get(EL,(1,1,1))
boost=1.7
LIQ={'water':((.34,.72,1),(.06,.34,.85),(.01,.16,.8),1.12),'yellow':((1,.86,.42),(.95,.6,.1),(.9,.42,.02),1.0),'red':((1,.10,.10),(.62,.012,.018),(.45,.004,.006),1.06)}
if EL in LIQ:
    tc,vc,ec,LV=LIQ[EL]
    m,nt,mo=mat('sea'); p=N(nt,'ShaderNodeBsdfPrincipled',Roughness=.03,IOR=1.33); p.inputs['Transmission Weight'].default_value=1; p.inputs['Base Color'].default_value=(*tc,1)
    b=N(nt,'ShaderNodeBump',Strength=.3,Distance=.05); nt.links.new(noiseT(nt,7,5,.55,(math.cos(PH)*.1,math.sin(PH)*.1,0)),b.inputs['Height']); nt.links.new(b.outputs[0],p.inputs['Normal'])
    lp=nt.nodes.new('ShaderNodeLightPath'); tr=N(nt,'ShaderNodeBsdfTransparent'); tr.inputs[0].default_value=(*[.3+.7*c for c in tc],1); mx=nt.nodes.new('ShaderNodeMixShader'); nt.links.new(lp.outputs['Is Shadow Ray'],mx.inputs[0]); nt.links.new(p.outputs[0],mx.inputs[1]); nt.links.new(tr.outputs[0],mx.inputs[2]); nt.links.new(mx.outputs[0],mo.inputs[0])
    v=N(nt,'ShaderNodeVolumePrincipled',Density=.55 if EL=='water' else 1.0,Anisotropy=.3); v.inputs['Color'].default_value=(*vc,1); v.inputs['Absorption Color'].default_value=(*vc,1); v.inputs['Emission Strength'].default_value={'water':.27,'red':.10,'yellow':.20}[EL]; v.inputs['Emission Color'].default_value=(*ec,1); cu=noiseT(nt,1.9,5,.6,(math.cos(PH)*.22,math.sin(PH)*.22,math.sin(PH)*.15),1.4); mr=N(nt,'ShaderNodeMapRange')
    for k_,q_ in zip((1,2,3,4),(.36,.62,.25,3.2 if EL!='water' else 1.7)): mr.inputs[k_].default_value=q_
    nt.links.new(cu,mr.inputs[0]); nt.links.new(mr.outputs[0],v.inputs['Density'])
    hot={'water':(.02,.55,1),'red':(1,.05,.02),'yellow':(1,.62,.08)}[EL]; er=ramp(nt,[(.40,hot),(.52,tuple(c*.25 for c in ec))],cu); nt.links.new(er.outputs[0],v.inputs['Emission Color'])
    v.inputs['Color'].default_value=(*[c*{'red':.42,'yellow':.75,'water':.8}[EL] for c in vc],1); nt.links.new(v.outputs[0],mo.inputs[1])
    bowl(LV,.30 if EL=='water' else .14,1.9,.03 if EL=='water' else .012,m=m)
    bub=surf('bub',[(0,tuple(.45+.55*c for c in tc)),(1,(1,1,1))],rough=.08,bump=0); 
    for k in range(46):
        a=random.random()*6.28; r=random.random()**.6*.62; z=.28+((random.random()+FR/NF)%1)*.72; blob('b',(r*math.cos(a),r*math.sin(a),z),random.uniform(.008,.03),bub,2,0)
    foam=surf('foam',[(0,(.75,.88,1)),(1,(1,1,1))],rough=.6)
    for k in range(150 if EL=='water' else 0):
        a=k*2.4+random.random(); r=IN*.955*math.sin(math.acos(max(-1,min(1,(1-LV)/IN))))-abs(random.gauss(0,.05)); blob('f',(r*math.cos(a),r*math.sin(a),1.13+random.uniform(-.03,.05)+.05*math.sin(a*3+PH)),random.uniform(.012,.034),foam,1,.1)
if EL=='fire':
    coal=surf('coal',[(.3,(.008,.007,.007)),(.7,(.06,.05,.045))],5,.85,bump=.9,emis=([(.46,(0,0,0)),(.55,(.45,.012,.0)),(.63,(1,.09,.004)),(.74,(1,.34,.03))],3.2,1.5))
    for k in range(70):
        a=random.random()*6.28; r=random.random()**.5*.66; z=.2+random.random()*.34+.18*(1-r); 
        if math.dist((r,z),(0,1))<.8: blob('c',(r*math.cos(a),r*math.sin(a),z),random.uniform(.1,.19),coal,3,.4,1.7,flat=True)
    def fl(nt,mo):
        tc=nt.nodes.new('ShaderNodeTexCoord').outputs['Object']; sx=nt.nodes.new('ShaderNodeSeparateXYZ')
        n=N(nt,'ShaderNodeTexNoise',Scale=2.4,Detail=5,Roughness=.55,Distortion=.5); mp=N(nt,'ShaderNodeMapping'); mp.inputs['Scale'].default_value=(1.5,1.5,.5); mp.inputs['Location'].default_value=(math.cos(PH)*.3,math.sin(PH)*.3,-FR/NF*0+math.sin(PH)*.25); nt.links.new(tc,mp.inputs[0]); nt.links.new(mp.outputs[0],n.inputs['Vector']); nt.links.new(tc,sx.inputs[0])
        rad=N(nt,'ShaderNodeVectorMath',_operation='LENGTH'); fl2=N(nt,'ShaderNodeMapping'); fl2.inputs['Scale'].default_value=(1.15,1.15,.0); nt.links.new(tc,fl2.inputs[0]); nt.links.new(fl2.outputs[0],rad.inputs[0])
        # flame = noise - height - distance from the middle
        h=N(nt,'ShaderNodeMapRange'); 
        for k,v in zip((1,2,3,4),(-.8,1.0,.66,-.5)): h.inputs[k].default_value=v
        nt.links.new(sx.outputs[2],h.inputs[0]); s1=N(nt,'ShaderNodeMath',_operation='MULTIPLY_ADD'); s1.inputs[1].default_value=3.6; s1.inputs[2].default_value=-1.78; nt.links.new(n.outputs[0],s1.inputs[0])
        s2=N(nt,'ShaderNodeMath',_operation='ADD'); nt.links.new(s1.outputs[0],s2.inputs[0]); nt.links.new(h.outputs[0],s2.inputs[1])
        rq=N(nt,'ShaderNodeMath',_operation='POWER'); rq.inputs[1].default_value=2; nt.links.new(rad.outputs[1],rq.inputs[0]); s3=N(nt,'ShaderNodeMath',_operation='MULTIPLY_ADD'); s3.inputs[1].default_value=-.85; nt.links.new(rq.outputs[0],s3.inputs[0]); nt.links.new(s2.outputs[0],s3.inputs[2])
        col=ramp(nt,[(.02,(.5,.01,0)),(.18,(1,.05,.002)),(.4,(1,.17,.008)),(.75,(1,.5,.08))],s3.outputs[0]); st=N(nt,'ShaderNodeMapRange'); 
        for k,v in zip((1,2,3,4),(.0,.42,0,7.5)): st.inputs[k].default_value=v
        nt.links.new(s3.outputs[0],st.inputs[0]); e=nt.nodes.new('ShaderNodeEmission'); nt.links.new(col.outputs[0],e.inputs[0]); e2=N(nt,'ShaderNodeMath',_operation='MULTIPLY'); e2.inputs[1].default_value=1.9; nt.links.new(st.outputs[0],e2.inputs[0]); nt.links.new(e2.outputs[0],e.inputs[1])
        ab=nt.nodes.new('ShaderNodeVolumeAbsorption'); ab.inputs[0].default_value=(0,0,0,1); nt.links.new(st.outputs[0],ab.inputs['Density']); av=nt.nodes.new('ShaderNodeAddShader'); nt.links.new(e.outputs[0],av.inputs[0]); nt.links.new(ab.outputs[0],av.inputs[1]); nt.links.new(av.outputs[0],mo.inputs[1])
    vol('flame',(.86,.86,.88),(0,0,1.02),fl)
    sp=surf('spark',[(0,(1,.5,.1)),(1,(1,.5,.1))],emis=([(0,(1,.45,.08)),(1,(1,.6,.2))],1,40))
    for k in range(26):
        a=random.random()*6.28; z=.8+((random.random()+FR/NF)%1)*1.3; r=random.random()*(.6 if z<1.5 else .18); blob('s',(r*math.cos(a),r*math.sin(a),z),random.uniform(.006,.013),sp,1,0)
if EL=='earth':
    soil=surf('soil',[(.3,(.028,.016,.009)),(.55,(.10,.058,.03)),(.75,(.20,.125,.07))],7,.95,bump=1,bscale=26); clay=surf('clay',[(.3,(.16,.07,.035)),(.7,(.30,.16,.085))],9,.95,bump=1,bscale=22); rock=surf('rock',[(.3,(.09,.09,.085)),(.7,(.32,.31,.28))],5,.85,bump=.9,bscale=14); moss=surf('moss',[(.3,(.03,.075,.012)),(.7,(.17,.29,.05))],14,.9,bump=.6)
    bowl(.66,.05,3,m=clay,name='clay'); 
    a1=bowl(1.0,.30,1.7,m=soil,rr=IN-.004,name='soil')
    for k in range(90):  # stones pressed against the glass and lying in the soil
        a=random.random()*6.28; z=random.uniform(.22,1.0); r=math.sqrt(max(0,(IN-.05)**2-(1-z)**2)); blob('st',(r*math.cos(a),r*math.sin(a),z),random.uniform(.025,.085),random.choice([rock,rock,clay]),3,.4,flat=True)
    blob('peak',(.18,.12,1.12),.38,rock,5,.55,1.5,(1,1,1.05),True); blob('peak2',(-.34,.1,1.05),.24,rock,4,.5,1.7,flat=True)
    me=a1.data; tops=[v.co for v in me.vertices if v.co.z>.86 and math.hypot(v.co.x,v.co.y)<.86]
    bm=bmesh.new()
    for k in range(9000):
        p=random.choice(tops)+Vector((random.gauss(0,.03),random.gauss(0,.03),-.01)); 
        if noise.noise(p*2.4+Vector((4,0,0)))<-.18: continue
        h=random.uniform(.03,.10); l=Vector((random.gauss(0,.03)+.012*math.sin(PH+p.x*3),random.gauss(0,.03),h)); w=Vector((random.uniform(-1,1),random.uniform(-1,1),0)).normalized()*.006
        bm.faces.new([bm.verts.new(p-w),bm.verts.new(p+w),bm.verts.new(p+l)])
    gme=bpy.data.meshes.new('grass'); bm.to_mesh(gme); bm.free(); gme.materials.append(moss); link(bpy.data.objects.new('grass',gme))
    bark=surf('bark',[(.3,(.05,.03,.02)),(.7,(.16,.10,.06))],10,.9,bump=1); leaf=surf('leaf',[(.3,(.05,.13,.02)),(.7,(.25,.38,.07))],8,.7,bump=.2)
    tips=[]
    def br(p,d,L,r,n):
        q=p+d*L; tube('br',[p,(p+q)/2+Vector((random.gauss(0,.02),random.gauss(0,.02),0)),q],r,bark)
        if n==0: tips.append(q); return
        for _ in range(3): br(q,(d+Vector((random.gauss(0,.55),random.gauss(0,.45),random.gauss(.12,.2)))).normalized(),L*.72,r*.6,n-1)
    br(Vector((-.16,-.25,1.0)),Vector((.1,0,1)).normalized(),.26,.035,3)
    bm=bmesh.new()
    for t in tips:
        for _ in range(26):
            c=t+Vector([random.gauss(0,.045) for _ in range(3)]); u=Vector([random.gauss(0,1) for _ in range(3)]).normalized(); v=u.orthogonal().normalized(); s=.02; bm.faces.new([bm.verts.new(c+u*s),bm.verts.new(c+v*s*.6),bm.verts.new(c-u*s),bm.verts.new(c-v*s*.6)])
    lme=bpy.data.meshes.new('lv'); bm.to_mesh(lme); bm.free(); lme.materials.append(leaf); link(bpy.data.objects.new('lv',lme))


def wisps(name,col,dens,bright,scale=(1.3,1.3,.7),bias=1.6,top=(.5,-.6),rad=.8,sc=2.4,spin=0,twist=0,cone=0,dims=(.86,.86,.88),loc=(0,0,1.02)):
    """Smoke, cloud or glow: body enough to be seen on any ground, and round in a loop."""
    def b(nt,mo):
        tc=nt.nodes.new('ShaderNodeTexCoord').outputs['Object']; sx=nt.nodes.new('ShaderNodeSeparateXYZ'); nt.links.new(tc,sx.inputs[0]); src=tc
        if spin or twist:
            vr=N(nt,'ShaderNodeVectorRotate'); vr.rotation_type='Z_AXIS'; an=N(nt,'ShaderNodeMath',_operation='MULTIPLY_ADD'); an.inputs[1].default_value=twist; an.inputs[2].default_value=PH*spin; nt.links.new(sx.outputs[2],an.inputs[0]); nt.links.new(tc,vr.inputs['Vector']); nt.links.new(an.outputs[0],vr.inputs['Angle']); src=vr.outputs[0]
        n=N(nt,'ShaderNodeTexNoise',Scale=sc,Detail=6,Roughness=.6,Distortion=.4); mp=N(nt,'ShaderNodeMapping'); mp.inputs['Scale'].default_value=scale
        if not spin: mp.inputs['Location'].default_value=(math.cos(PH)*.25,math.sin(PH)*.25,math.sin(PH)*.18)
        nt.links.new(src,mp.inputs[0]); nt.links.new(mp.outputs[0],n.inputs['Vector'])
        fl=N(nt,'ShaderNodeMapping'); fl.inputs['Scale'].default_value=(1,1,0); nt.links.new(tc,fl.inputs[0]); ln=N(nt,'ShaderNodeVectorMath',_operation='LENGTH'); nt.links.new(fl.outputs[0],ln.inputs[0])
        h=N(nt,'ShaderNodeMapRange')
        for k,v in zip((1,2,3,4),(-.9,.95,*top)): h.inputs[k].default_value=v
        nt.links.new(sx.outputs[2],h.inputs[0]); s1=N(nt,'ShaderNodeMath',_operation='MULTIPLY_ADD'); s1.inputs[1].default_value=4; s1.inputs[2].default_value=-bias; nt.links.new(n.outputs[0],s1.inputs[0]); s2=N(nt,'ShaderNodeMath',_operation='ADD'); nt.links.new(s1.outputs[0],s2.inputs[0]); nt.links.new(h.outputs[0],s2.inputs[1])
        rq=N(nt,'ShaderNodeMath',_operation='POWER'); rq.inputs[1].default_value=2; cn=N(nt,'ShaderNodeMath',_operation='MULTIPLY_ADD'); cn.inputs[1].default_value=-cone; cn.inputs[2].default_value=1+cone*.55; nt.links.new(sx.outputs[2],cn.inputs[0]); cm=N(nt,'ShaderNodeMath',_operation='MULTIPLY'); nt.links.new(cn.outputs[0],cm.inputs[0]); nt.links.new(ln.outputs[1],cm.inputs[1]); nt.links.new(cm.outputs[0],rq.inputs[0]); s3=N(nt,'ShaderNodeMath',_operation='MULTIPLY_ADD'); s3.inputs[1].default_value=-rad; nt.links.new(rq.outputs[0],s3.inputs[0]); nt.links.new(s2.outputs[0],s3.inputs[2])
        st=N(nt,'ShaderNodeMapRange')
        for k,v in zip((1,2,3,4),(0,.8,0,dens)): st.inputs[k].default_value=v
        nt.links.new(s3.outputs[0],st.inputs[0]); cr=ramp(nt,[(.0,tuple(c*.55 for c in col)),(.7,col)],s3.outputs[0]); e=nt.nodes.new('ShaderNodeEmission'); e2=N(nt,'ShaderNodeMath',_operation='MULTIPLY'); e2.inputs[1].default_value=bright; nt.links.new(st.outputs[0],e2.inputs[0]); nt.links.new(e2.outputs[0],e.inputs[1]); nt.links.new(cr.outputs[0],e.inputs[0])
        ab=nt.nodes.new('ShaderNodeVolumeAbsorption'); ab.inputs[0].default_value=(0,0,0,1); nt.links.new(st.outputs[0],ab.inputs['Density']); av=nt.nodes.new('ShaderNodeAddShader'); nt.links.new(e.outputs[0],av.inputs[0]); nt.links.new(ab.outputs[0],av.inputs[1]); nt.links.new(av.outputs[0],mo.inputs[1])
    return vol(name,dims,loc,b)
def rnd(rm,z0,z1):
    while True:
        a=random.random()*math.tau; r=random.random()**.5*rm; z=random.uniform(z0,z1)
        if math.hypot(r,z-1)<IN-.06: return Vector((r*math.cos(a),r*math.sin(a),z))
def heap(z0,z1,n,rmin,rmax,m,amt=.4,sub=3,edge=.12):
    """Lumps piled up, higher in the middle."""
    for k in range(n):
        a=random.random()*math.tau; r=random.random()**.5*.86; z=z0+(z1+edge*(1-r)-z0)*random.random()
        s=random.uniform(rmin,rmax)
        if math.hypot(r,z-1)<IN-s*.9: blob('h',(r*math.cos(a),r*math.sin(a),z),s,m,sub,amt,1.7,flat=True)
def prism(p,d,L,w,m,k=6):
    """One crystal: a six-sided shaft with a point."""
    d=d.normalized(); u=d.orthogonal().normalized(); v=d.cross(u); bm=bmesh.new(); q=random.random(); ring_=lambda c,s:[bm.verts.new(c+(u*math.cos(i*math.tau/k+q)+v*math.sin(i*math.tau/k+q))*s*(1+.18*math.sin(i*2.3+q*9))) for i in range(k)]
    A,B=ring_(p,w),ring_(p+d*L*.78,w*.92); t_=bm.verts.new(p+d*L+u*w*.2)
    for i in range(k): j=(i+1)%k; bm.faces.new((A[i],A[j],B[j],B[i])); bm.faces.new((B[i],B[j],t_))
    bm.faces.new(A[::-1]); bmesh.ops.recalc_face_normals(bm,faces=bm.faces); me=bpy.data.meshes.new('pr'); bm.to_mesh(me); bm.free(); me.materials.append(m); o=link(bpy.data.objects.new('pr',me)); bv=o.modifiers.new('b','BEVEL'); bv.width=w*.06; return o
def gem(name,col,dens,rough=.06,glow_=0):
    """Clear stone with flaws in it: coloured glass that darkens with depth."""
    m,nt,mo=mat(name); p=N(nt,'ShaderNodeBsdfPrincipled',Roughness=rough,IOR=1.5); p.inputs['Transmission Weight'].default_value=1; p.inputs['Base Color'].default_value=(*[.4+.6*c for c in col],1); b=N(nt,'ShaderNodeBump',Strength=.35,Distance=.03); nt.links.new(noiseT(nt,6,8,.7),b.inputs['Height']); nt.links.new(b.outputs[0],p.inputs['Normal'])
    rr=ramp(nt,[(.42,(rough,)*3),(.7,(.55,)*3)],noiseT(nt,4.5,10,.72)); nt.links.new(rr.outputs[0],p.inputs['Roughness'])
    lp=nt.nodes.new('ShaderNodeLightPath'); tr=N(nt,'ShaderNodeBsdfTransparent'); tr.inputs[0].default_value=(*[.4+.6*c for c in col],1); mx=nt.nodes.new('ShaderNodeMixShader'); nt.links.new(lp.outputs['Is Shadow Ray'],mx.inputs[0]); nt.links.new(p.outputs[0],mx.inputs[1]); nt.links.new(tr.outputs[0],mx.inputs[2]); nt.links.new(mx.outputs[0],mo.inputs[0])
    v=N(nt,'ShaderNodeVolumePrincipled',Density=dens); v.inputs['Color'].default_value=(*col,1); v.inputs['Emission Strength'].default_value=glow_; v.inputs['Emission Color'].default_value=(*col,1); nt.links.new(v.outputs[0],mo.inputs[1]); return m
white=lambda n='wh',e=0:surf(n,[(.3,(.42,.45,.5)),(.65,(.86,.88,.92))],7,.75,bump=.7,bscale=22)
if EL=='air':
    wisps('wind',(.26,.55,1),9,1.1,scale=(1.9,1.9,1.1),bias=1.38,top=(.0,.0),rad=.95,sc=1.7,spin=1,twist=-3.4,cone=1.15)
    wisps('core',(.80,.91,1),10,1.15,scale=(2.8,2.8,1.0),bias=1.5,top=(.3,-.1),rad=2.6,sc=1.9,spin=1,twist=-5.2,cone=1.35)
    mote=surf('mote',[(0,(.8,.92,1)),(1,(1,1,1))],emis=([(0,(.7,.85,1)),(1,(1,1,1))],1,3))
    for k in range(34):
        z=random.uniform(.35,1.7); rr=(.10+.62*(z-.3)/1.4)*random.uniform(.7,1.25); a=random.random()*math.tau-PH; blob('m',(rr*math.cos(a),rr*math.sin(a),z),random.uniform(.007,.016),mote,1,0)
if EL=='spirit':
    s=surf('star',[(0,(1,1,1)),(1,(1,1,1))],emis=([(0,(.80,.80,1)),(1,(1,1,1))],1,11)); blob('star',(0,0,1.05),.12*(1+.06*math.sin(PH)),s,3,0)
    wisps('halo',(.80,.80,1),7,1.5,bias=1.05,top=(0,0),rad=5.5,sc=2)
    wisps('neb',(.42,.26,1),4.2,1.15,bias=1.75,top=(.1,.1),rad=.55,sc=1.9); wisps('neb2',(.16,.55,1),3.6,1.05,scale=(1.2,1.2,1.5),bias=1.95,top=(.35,-.3),rad=.3,sc=2.3)
    for k in range(80): p=rnd(.82,.25,1.8); blob('s',p,random.uniform(.005,.014)*(1+.45*math.sin(PH+k*2)),s,1,0)
if EL=='sulphur':
    lava=surf('lava',[(.3,(.015,.005,.004)),(.7,(.09,.02,.015))],5,.7,bump=1,bscale=11,emis=([(.42,(0,0,0)),(.5,(.4,.006,.0)),(.58,(1,.05,.004)),(.72,(1,.26,.03))],2.8,.9)); bowl(.74,.22,2.2,m=lava)
    cr=surf('cr',[(.3,(.55,.30,.012)),(.7,(.95,.70,.05))],5,.35,bump=.45,bscale=12)
    for k in range(34): a=random.random()*math.tau; q=random.random()**.6*.52; prism(Vector((q*math.cos(a),q*math.sin(a),.62)),Vector((math.cos(a)*q*1.1+random.gauss(0,.16),math.sin(a)*q*1.1+random.gauss(0,.16),1)),random.uniform(.45,.95)*(1.15-q*.8),random.uniform(.07,.15),cr)
    wisps('fume',(1,.13,.05),2.6,1.2,scale=(1.7,1.7,.7),bias=1.75,top=(.45,-.75),rad=.6)
if EL=='mercury':
    # quicksilver mirrors a lit room that is not there: dark floor, bright horizon, a window above
    hg,nt,mo=mat('hg'); tc_=nt.nodes.new('ShaderNodeTexCoord'); sx_=nt.nodes.new('ShaderNodeSeparateXYZ'); nt.links.new(tc_.outputs['Reflection'],sx_.inputs[0]); mr_=N(nt,'ShaderNodeMapRange')
    for k_,q_ in zip((1,2,3,4),(-1,1,0,1)): mr_.inputs[k_].default_value=q_
    ad=N(nt,'ShaderNodeMath',_operation='MULTIPLY_ADD'); ad.inputs[1].default_value=.16; nt.links.new(sx_.outputs[0],ad.inputs[0]); nt.links.new(sx_.outputs[2],ad.inputs[2]); nt.links.new(ad.outputs[0],mr_.inputs[0])
    rr=ramp(nt,[(0,(.50,.57,.68)),(.12,(.24,.29,.38)),(.24,(.05,.07,.11)),(.33,(.30,.36,.46)),(.38,(.03,.04,.065)),(.46,(.16,.2,.28)),(.52,(.85,.92,1)),(.60,(.30,.36,.47)),(.74,(.10,.13,.19)),(.84,(.95,.98,1)),(1,(.45,.52,.64))],mr_.outputs[0]); em=nt.nodes.new('ShaderNodeEmission'); em.inputs[1].default_value=1.0; nt.links.new(rr.outputs[0],em.inputs[0]); nt.links.new(em.outputs[0],mo.inputs[0]); bowl(.86,.20,1.7,.045,m=hg)
    for k in range(13): p=rnd(.62,1.12,1.78); blob('b',p+Vector((0,0,.05*math.sin(PH+k*1.7))),random.choice([.05,.07,.10,.13,.17]),hg,4,.03)
    wisps('vap',(.62,.74,.95),1.3,.9,bias=2.1,top=(.3,-.2),rad=.4)
if EL=='salt':
    w1=white(); clear=gem('cl',(.72,.90,.95),.5,.12,.10); bowl(.55,.12,3,m=w1); heap(.45,.72,60,.05,.12,w1)
    for k in range(60):
        p=rnd(.72,.55,.86); bpy.ops.mesh.primitive_cube_add(size=random.uniform(.06,.17),location=p,rotation=[random.random()*3 for _ in range(3)]); o=bpy.context.object; o.modifiers.new('b','BEVEL').width=.008; o.data.materials.append(random.choice([w1,clear]))
    for k in range(15): a=random.random()*math.tau; q=random.random()*.34; prism(Vector((q*math.cos(a),q*math.sin(a),.55)),Vector((math.cos(a)*q*1.5,math.sin(a)*q*1.5,1)),random.uniform(.55,1.05)*(1.1-q),random.uniform(.07,.13),clear if k%3 else w1)
    sp=surf('gl',[(0,(1,1,1)),(1,(1,1,1))],emis=([(0,(.85,1,1)),(1,(1,1,1))],1,6))
    for k in range(26): blob('g',rnd(.75,.7,1.75),max(.001,.013*math.sin(PH+k*2.4)),sp,1,0)
if EL=='black':
    char=surf('char',[(.3,(.006,.006,.008)),(.7,(.10,.095,.115))],5,.32,bump=1,bscale=13,emis=([(.56,(0,0,0)),(.63,(.35,.02,.004)),(.74,(1,.12,.01))],2.6,1.7)); tar=surf('tar',[(0,(.004,.004,.006)),(1,(.05,.046,.06))],4,.22,bump=.5,bscale=6); bowl(.72,.16,2.4,m=tar); heap(.35,.98,75,.08,.19,char)
    wisps('smoke',(.44,.38,.58),3.8,.95,scale=(1.5,1.5,.7),bias=1.75,top=(.45,-.45),rad=.55)
if EL=='white':
    w1=white(); bowl(.86,.24,2.0,m=w1); heap(.5,.98,55,.05,.13,w1)
    fl=surf('fl',[(0,(1,1,1)),(1,(1,1,1))],emis=([(0,(.8,.9,1)),(1,(1,1,1))],1,1.6))
    for k in range(60): p=rnd(.7,.9,1.8); z=.9+((p.z-.9-.9*FR/NF)%.9); q=math.sqrt(max(0,(IN-.1)**2-(1-z)**2)); s=min(1,q/max(.01,math.hypot(p.x,p.y))); blob('f',(p.x*s+.03*math.sin(PH+k),p.y*s,z),random.uniform(.008,.02),fl,1,.2)
    wisps('mist',(.75,.85,1),1.7,.95,bias=2.0,top=(.35,-.3),rad=.4)
if EL=='yellow':
    s=surf('mo',[(0,(1,.8,.4)),(1,(1,.8,.4))],emis=([(0,(1,.62,.12)),(1,(1,.8,.35))],1,7))
    for k in range(44): p=rnd(.6,.95,1.8); z=.95+((p.z-.95+.85*FR/NF)%.85); q=math.sqrt(max(0,(IN-.1)**2-(1-z)**2)); s_=min(1,q/max(.01,math.hypot(p.x,p.y))); blob('m',(p.x*s_,p.y*s_,z),random.uniform(.006,.015),s,1,0)
    wisps('dawn',(1,.62,.14),3.4,1.25,bias=1.85,top=(.55,-.6),rad=.5)
if EL=='red':
    wisps('heat',(1,.07,.04),3.6,1.2,scale=(1.6,1.6,.7),bias=1.85,top=(.55,-.55),rad=.5)
    s=surf('mo',[(0,(1,.3,.2)),(1,(1,.3,.2))],emis=([(0,(1,.16,.06)),(1,(1,.4,.15))],1,7))
    for k in range(34): p=rnd(.6,1.0,1.8); z=1.0+((p.z-1+.8*FR/NF)%.8); q=math.sqrt(max(0,(IN-.1)**2-(1-z)**2)); s_=min(1,q/max(.01,math.hypot(p.x,p.y))); blob('m',(p.x*s_,p.y*s_,z),random.uniform(.006,.014),s,1,0)
if EL=='raw':
    r1=surf('r1',[(.3,(.05,.06,.055)),(.7,(.26,.29,.25))],5,.85,bump=1,bscale=13); r2=surf('r2',[(.35,(.10,.05,.03)),(.7,(.30,.19,.11))],6,.8,bump=1,bscale=15); r3=surf('r3',[(.3,(.25,.22,.12)),(.7,(.62,.52,.28))],7,.35,1,bump=.6); bowl(.6,.1,2.4,m=r1); heap(.35,.95,50,.08,.2,r1,.45); heap(.4,.98,16,.07,.15,r2,.45); heap(.6,1.0,12,.03,.08,r3,.45)
# ---- the metals, each as it might come off the bench: struck, scratched and handled
def metal(n,dark,mid,lit,rough,bump,bs,grime=.42):
    m=surf(n,[(grime-.16,dark),(grime,mid),(grime+.22,lit)],3.0,rough,1,bump=bump,bscale=bs); return m
def ingot(loc,rot,L,wd,ht,m):
    bm=bmesh.new(); bmesh.ops.create_cube(bm,size=1)
    for v in bm.verts: k=.74 if v.co.z>0 else 1; v.co=Vector((v.co.x*L*(1 if k==1 else .86),v.co.y*wd*k,v.co.z*ht))
    bmesh.ops.bevel(bm,geom=list(bm.edges),offset=.05,segments=3,affect='EDGES'); bmesh.ops.subdivide_edges(bm,edges=list(bm.edges),cuts=5,use_grid_fill=True); s=Vector([random.random()*30 for _ in range(3)])
    for v in bm.verts: v.co+=noise.noise_vector(v.co*2.4+s)*.028+noise.noise_vector(v.co*9+s)*.010
    me=bpy.data.meshes.new('in'); bm.to_mesh(me); bm.free(); [setattr(p,'use_smooth',True) for p in me.polygons]; me.materials.append(m); o=link(bpy.data.objects.new('in',me)); o.location=loc; o.rotation_euler=rot; return o
if EL=='lead': m=metal('pb',(.012,.013,.02),(.10,.11,.15),(.34,.37,.46),.45,.75,9); ingot((0,0,1.35),(.42,0,.52),2.35,1.15,.85,m)
if EL=='tin':
    m=metal('sn',(.05,.055,.065),(.42,.45,.5),(.85,.88,.92),.28,.5,8)
    for x,y,z,a in [(-.62,-.1,1.0,.32),(.62,.05,1.0,.24),(0,0,1.62,.42)]: ingot((x,y,z),(.30,0,a),1.22,.85,.55,m)
if EL=='iron':
    m,nt,mo=mat('fe'); fe=N(nt,'ShaderNodeBsdfPrincipled',Metallic=1,Roughness=.45); c1=ramp(nt,[(.3,(.03,.032,.038)),(.7,(.30,.31,.34))],noiseT(nt,5)); nt.links.new(c1.outputs[0],fe.inputs[0]); ru=N(nt,'ShaderNodeBsdfPrincipled',Roughness=.95); c2=ramp(nt,[(.3,(.10,.022,.006)),(.55,(.38,.10,.02)),(.75,(.62,.22,.05))],noiseT(nt,9,10,.7)); nt.links.new(c2.outputs[0],ru.inputs[0]); mk=ramp(nt,[(.47,(0,0,0)),(.56,(1,1,1))],noiseT(nt,1.9,12,.68)); mx=nt.nodes.new('ShaderNodeMixShader'); nt.links.new(mk.outputs[0],mx.inputs[0]); nt.links.new(fe.outputs[0],mx.inputs[1]); nt.links.new(ru.outputs[0],mx.inputs[2]); b=N(nt,'ShaderNodeBump',Strength=.9,Distance=.05); nt.links.new(noiseT(nt,10,10,.7),b.inputs['Height']); nt.links.new(b.outputs[0],fe.inputs['Normal']); nt.links.new(b.outputs[0],ru.inputs['Normal']); nt.links.new(mx.outputs[0],mo.inputs[0])
    blob('fe',(-.08,0,1.30),.90,m,6,.46,1.25,(1.05,1,.94))
NUG=[(0,0,1.25,.78),(-.62,-.1,.95,.5),(.62,-.05,.92,.52),(.1,-.45,.8,.45),(.32,.1,1.72,.42),(-.35,.1,1.62,.36)]
if EL in ('gold','copper'):
    if EL=='gold': m=metal('au',(.035,.017,.005),(.30,.165,.034),(.98,.62,.17),.3,.8,6,.45)
    else:
        m,nt,mo=mat('cu'); cu=N(nt,'ShaderNodeBsdfPrincipled',Metallic=1,Roughness=.32); c1=ramp(nt,[(.3,(.05,.016,.010)),(.46,(.42,.13,.065)),(.66,(.95,.42,.25))],noiseT(nt,2.6)); nt.links.new(c1.outputs[0],cu.inputs[0]); vg=N(nt,'ShaderNodeBsdfPrincipled',Roughness=.9); c2=ramp(nt,[(.3,(.01,.10,.085)),(.7,(.12,.46,.36))],noiseT(nt,8,9,.7)); nt.links.new(c2.outputs[0],vg.inputs[0]); mk=ramp(nt,[(.54,(0,0,0)),(.61,(1,1,1))],noiseT(nt,1.7,11,.68)); mx=nt.nodes.new('ShaderNodeMixShader'); nt.links.new(mk.outputs[0],mx.inputs[0]); nt.links.new(cu.outputs[0],mx.inputs[1]); nt.links.new(vg.outputs[0],mx.inputs[2]); b=N(nt,'ShaderNodeBump',Strength=.8,Distance=.04); nt.links.new(noiseT(nt,7,10,.7),b.inputs['Height']); nt.links.new(b.outputs[0],cu.inputs['Normal']); nt.links.new(b.outputs[0],vg.inputs['Normal']); nt.links.new(mx.outputs[0],mo.inputs[0]); random.seed(19)
    for k,(x,y,z,s) in enumerate(NUG): blob('g',(x if EL=='gold' else -x,y,z),s,m,6,.36,1.25)
if EL=='silver':
    m=metal('ag',(.05,.055,.07),(.55,.58,.64),(.93,.95,.98),.2,.35,5,.36); o=lathe('coin',[(0,.0),(1.0,0),(1.12,.04),(1.16,.12),(1.12,.2),(1.02,.22),(.97,.16),(.93,.13),(.90,.16),(.86,.14),(.5,.12),(0,.12)],160,m,.015); o.rotation_euler=(1.02,.16,0); o.location=(0,.1,1.2)
    for v in o.data.vertices: v.co+=noise.noise_vector(v.co*3.3)*.022*(v.co.z>.05)
if EL=='quicksilver':
    m=metal('hg',(.16,.18,.22),(.72,.75,.8),(.96,.97,.99),.05,.05,3,.3); mb=bpy.data.metaballs.new('mb'); mb.resolution=.035; mb.render_resolution=.035
    for x,y,z,s in [(0,0,.85,.95),(-.75,-.1,.78,.6),(.72,-.05,.78,.64),(.25,-.35,.78,.6),(-.35,.2,.8,.7),(-.1,0,1.15,.42),(1.12,-.1,.74,.36),(-1.12,0,.74,.34)]: e=mb.elements.new(); e.co=(x,y,(z-.72)*2.6); e.radius=s*1.15
    o=link(bpy.data.objects.new('mb',mb)); o.scale=(1,1,.42); o.location=(0,0,.78); mb.materials.append(m)
    for x,y,z,s in [(-.15,0,1.75,.17),(.42,-.1,1.98,.24),(.72,0,1.55,.10),(-.55,0,1.5,.12),(-.5,.1,2.12,.08)]: blob('b',(x,y,z),s,m,4,.05)
if STONE:
    k=EL[6:]; col,d,g_={'black':((.10,.09,.15),3.2,0),'white':((.80,.88,1),.35,.10),'yellow':((1,.70,.12),1.0,.08),'red':((.75,.008,.02),1.3,.05),'raw':((.16,.42,.34),1.6,.05)}[k]; m=gem('gem',col,d,.05,g_); rk=surf('rk',[(.3,(.02,.02,.024)),(.7,(.17,.16,.16))],6,.9,bump=1,bscale=13); random.seed(5)
    for x,y,z,L,w_,dx,dy in [(0,0,.55,1.85,.40,.06,-.05),(-.42,.05,.5,1.25,.28,-.42,0),(.45,.02,.5,1.35,.30,.44,.05),(.16,-.32,.45,.95,.24,.24,-.35),(-.22,-.34,.45,.8,.21,-.22,-.4),(-.72,-.05,.42,.7,.17,-.8,-.1),(.78,-.1,.42,.72,.18,.85,-.12)]: prism(Vector((x,y,z)),Vector((dx,dy,1)),L,w_,m)
    for x,y,z,s in [(0,0,.42,.5),(-.55,-.05,.38,.36),(.58,-.02,.38,.38),(.15,-.42,.36,.3),(-.25,-.4,.34,.28)]: blob('rk',(x,y,z),s,rk,4,.45,1.6,flat=True)
# ---- how it is dressed
if not BARE:
    iron=surf('iron',[(.3,(.018,.016,.017)),(.6,(.07,.06,.055)),(.8,(.17,.085,.04))],7,.55,1,bump=.8,bscale=16); brass=surf('brass',[(.3,(.10,.05,.015)),(.6,(.45,.27,.09)),(.8,(.75,.46,.14))],6,.28,1,bump=.3,bscale=14)
    for k in range(4):
        a=math.pi/4*.62+k*math.pi/2; pts=[]
        for t in range(41):
            th=-.0+t/40*(math.pi-.42); r=1.06*math.sin(th); pts.append((r*math.cos(a),r*math.sin(a),1-1.06*math.cos(th)))
        tube('rib',pts,.048,iron)
        for z in (1.0,1.72): 
            r=1.09*math.sqrt(max(0,1-(1-z)**2)); blob('rv',(r*math.cos(a),r*math.sin(a),z),.075,brass,3,.05)
    tube('belt',ring(1.07,1.0),.055,iron,True); lathe('foot',[(0,-.12),(.52,-.12),(.62,-.08),(.6,.0),(.44,.1),(.38,.12)],64,iron,.02)
    lathe('collar',[(.29,2.02),(.38,2.0),(.42,2.08),(.36,2.16),(.33,2.3),(.36,2.4),(.40,2.46),(.37,2.53),(.29,2.55)],64,brass,.01)
    if EGG: lathe('ring',[(.29,2.93),(.36,2.95),(.40,3.02),(.35,3.08),(.38,3.14),(.29,3.17)],64,brass,.008)
    lathe('cap',[(r,z-.05+UP) for r,z in [(0,3.12),(.05,3.1),(.09,3.03),(.05,2.97),(.2,2.93),(.33,2.84),(.37,2.76),(.37,2.6),(.3,2.58)]],64,iron,.01)

# ---- light, camera, action
def area(loc,size,power,col):
    l=bpy.data.lights.new('a','AREA'); l.shape='RECTANGLE'; l.size=size*.55; l.size_y=size*2.2; l.energy=power; l.color=col; o=link(bpy.data.objects.new('a',l)); o.location=loc; o.rotation_euler=(Vector((0,0,1.2))-Vector(loc)).to_track_quat('-Z','Y').to_euler(); o.visible_transmission=False; o.visible_camera=False; return o
area((-3.6,1.4,3.6),1.0,420,(1,.72,.45)); area((3.6,1.4,2.2),1.0,420,(.45,.62,1)); area((-1.5,-4.5,4.5),1.6,170,(1,.9,.8)); area((.6,-6,.3),2.6,{'black':150,'white':210,'raw':190,'mercury':210,'salt':170,'earth':190,'red':14,'yellow':30,'sulphur':110}.get(EL,0),(1,.95,.9)).visible_glossy=EL=='mercury'
pl=bpy.data.lights.new('p','POINT'); pl.energy={'fire':22,'water':16,'earth':34,'air':14,'spirit':18,'sulphur':16,'mercury':26,'salt':22,'black':30,'white':16,'yellow':16,'red':16,'raw':34}.get(EL,0)*boost*(1+.15*math.sin(PH*2)*(EL=='fire')); pl.color=glow; pl.shadow_soft_size=.15; o=link(bpy.data.objects.new('p',pl)); o.location=(0,-.25,1.55 if EL!='fire' else 1.0); o.visible_transmission=False; o.visible_glossy=False; o.visible_camera=False
w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; bg=next(n for n in w.node_tree.nodes if n.type=='BACKGROUND')
if EL in ('quicksilver','silver','tin'):
    wt=w.node_tree; g_=wt.nodes.new('ShaderNodeTexCoord'); z_=wt.nodes.new('ShaderNodeSeparateXYZ'); wt.links.new(g_.outputs['Generated'],z_.inputs[0]); rr=ramp(wt,[(0,(.01,.012,.02)),(.42,(.05,.06,.09)),(.5,(.9,.95,1.1)),(.58,(.25,.3,.4)),(.8,(1.3,1.35,1.5)),(1,(.4,.45,.55))],z_.outputs[2]); wt.links.new(rr.outputs[0],bg.inputs[0])
if 1: bg.inputs[0].default_value=(.10,.11,.13,1); bg.inputs[1].default_value=.5 if EL!='quicksilver' else 1.0
cam=bpy.data.cameras.new('c'); VH,CZ=(4.02,1.75) if EGG else (2.86,1.28) if METAL else (2.86,1.27) if STONE else (3.46,1.49); cam.lens=36*10.25/VH; co=link(bpy.data.objects.new('c',cam)); co.location=(0,-10.2,2.35); co.rotation_euler=(Vector((0,0,CZ))-co.location).to_track_quat('-Z','Y').to_euler(); sc.camera=co
r=sc.render; r.engine='CYCLES'; r.resolution_x,r.resolution_y=W,H; r.film_transparent=True; r.image_settings.file_format='PNG'; r.image_settings.color_mode='RGBA'; r.filepath=out; r.threads_mode='FIXED'; r.threads=int(__import__("os").environ.get("TH","4"))
c=sc.cycles; c.device='CPU'; c.samples=SPP; c.use_denoising=True; c.film_transparent_glass=True; c.film_transparent_roughness=.2; c.max_bounces=12; c.transmission_bounces=10; c.transparent_max_bounces=16; c.volume_bounces=0; c.caustics_refractive=False; c.caustics_reflective=False; c.sample_clamp_indirect=6
try: c.volume_step_rate=2
except Exception: pass
sc.view_settings.view_transform='AgX'; 
try: sc.view_settings.look='AgX - Medium High Contrast'
except Exception as e: print(e)
bpy.ops.render.render(write_still=True)
