# Hermes put together: body, draped cloth, a carved marble head (Poly Haven "Marble Bust 01", CC0), winged hat and sandals
from lib import *
def _npz(n,mat,thick=0,sub=0):
    d=np.load(HERE+n+".npz"); v=d["v"].copy()
    if n=="cloak":   # folds carved across the chest, gathered at the brooch
        x,y,z=v.T; dx,dz=x+.62,6.32-z; r=np.hypot(dx,dz); a=np.arctan2(dz,dx); fr=np.clip((.75-y)/.5,0,1)*np.clip((r-.12)/.5,0,1)*np.clip((3.4-r)/1.2,0,1); w=np.cos(a*8+.9*np.sin(r*1.1)+.5*np.sin(a*3)); v[:,1]-=fr*(.10*(np.abs(w)**.7*np.sign(w)*.5+.5)*np.clip(r/1.1,.35,1)+.02)
    F=d["f"]
    if n=="hbody": c=v[F].mean(1); F=F[(c[:,2]<4.38)|(c[:,2]>6.75)]   # the cloak hides the rest
    o=mesh(n,v,F,mat)
    if thick: m=o.modifiers.new("t","SOLIDIFY"); m.thickness=thick; m.offset=0
    if sub: m=o.modifiers.new("s","SUBSURF"); m.levels=m.render_levels=sub
    return o
def feather(L,w,curve,mat):   # one carved feather: a long leaf with a raised shaft and fine barbs
    t=np.linspace(0,1,34); u=np.linspace(-1,1,17); T,Q=np.meshgrid(t,u,indexing='ij'); wd=w*np.sqrt(np.clip(1-(2*T**1.35-1)**4,0,1))*(1-.25*T)+.001
    X=T*L; Y=Q*wd+curve*T**2*L; Z=.035*w/.1*(1-np.abs(Q)**1.5)+.02*np.exp(-(Q/.1)**2)+.006*np.sin((T*L*1.3-np.abs(Q)*wd*1.1)*150)*(np.abs(Q)>.12); return grid("fe",np.stack([X,Y,Z],-1),mat)
def wing(mat,L=1.,loc=(0,0,0),rot=(0,0,0),parent=None,side=1):
    e=bpy.data.objects.new("wing",None); C.objects.link(e); e.location=loc; e.rotation_euler=rot; e.scale=(L,L,L*side)
    for row,(n,ln,wd,a0,a1,z,x0) in enumerate(((8,1.,.085,-.16,.72,0,.05),(7,.66,.08,-.1,.72,.035,.03),(6,.4,.07,-.05,.72,.07,.0))):
        for i in range(n):
            k=i/(n-1); o=feather(ln*(1-.42*k**1.3),wd,.16,mat); o.parent=e; o.location=(x0+.05*k,.05+.22*k,z+.006*i); o.rotation_euler=(0,0,a0+(a1-a0)*k)
    a=sculptless([((0,.0,.05),.075),((.06,.14,.07),.085),((.1,.28,.06),.065),((.3,.33,.05),.04)],mat); a.parent=e
    if parent: e.parent=parent
    return e
def sculptless(pts,mat):   # the leading edge, a smooth rod through points
    c=bpy.data.curves.new("rod","CURVE"); c.dimensions="3D"; c.bevel_depth=1; c.bevel_resolution=5; c.use_fill_caps=True; s=c.splines.new("NURBS"); s.points.add(len(pts)-1); s.use_endpoint_u=True; s.order_u=3
    for p,(q,r) in zip(s.points,pts): p.co=(*q,1); p.radius=r
    c.materials.append(mat); return inst(c)
def hermes(mat,gold,loc=(0,0,0),rz=0,sc=1,seat=None,bustmat=None):
    root=bpy.data.objects.new("hermes",None); C.objects.link(root); before=set(C.objects)
    _npz("hbody",mat); _npz("cloak",mat,.05,1); _npz("lap",mat,.05,1)
    bpy.ops.import_scene.gltf(filepath=HERE+"../ph/bust/b.gltf"); b=[o for o in C.objects if o not in before and o.type=="MESH" and o.name.startswith("marble_bust")][0]
    for x in bpy.data.objects:
        if x.name not in C.objects and x.type=="MESH": C.objects.link(x)
    bm_=mat.copy(); t=bm_.node_tree; p=next(q for q in t.nodes if q.type=="BSDF_PRINCIPLED"); im=N(t,"ShaderNodeTexImage",image=img("../ph/bust/textures/marble_bust_01_nor_gl_2k.jpg")); nm=N(t,"ShaderNodeNormalMap"); t.links.new(im.outputs[0],nm.inputs["Color"]); 
    for l in list(p.inputs["Normal"].links): t.links.remove(l)
    t.links.new(nm.outputs[0],p.inputs["Normal"]); b.data.materials[0]=bm_
    import bmesh; q=bmesh.new(); q.from_mesh(b.data); M=b.matrix_world.copy(); q.transform(M); bmesh.ops.delete(q,geom=[v for v in q.verts if v.co.z<.203],context="VERTS"); q.to_mesh(b.data); q.free(); b.parent=None; b.matrix_world=__import__("mathutils").Matrix.Identity(4)
    K=6.5; hd=bpy.data.objects.new("head",None); C.objects.link(hd); b.parent=hd; hd.scale=(K,)*3; hd.location=(-.02,.72,6.50-.233*K); hd.rotation_euler=(.06,0,.22)
    # the hat, in the bust's own metres: a low dome, a broad brim that dips at the front and back
    a=np.linspace(0,2*np.pi,129); r=np.concatenate([np.linspace(0,.083,22),np.linspace(.086,.168,20),[.170,.168],np.linspace(.160,.08,10)]); P=[]
    dome=lambda r:.088*np.sqrt(np.clip(1-(r/.0975)**2,0,1))+.004*np.exp(-(r/.016)**2)
    for i,R in enumerate(r):
        z=dome(R) if i<22 else (.0265*max(0,(.092-R)/.006) if i<42 and R<.092 else 0); z+=-.006+(-.0045 if i>=43 else .004)
        k=max(0,(R-.085)/.085); P.append(np.stack([R*.97*np.cos(a),R*1.1*np.sin(a),z+k*(.016*np.cos(2*a)-.012)],-1))
    hat=grid("hat",np.stack(P),mat); hat.parent=hd; hat.location=(.012,.018,.466); hat.scale=(1.16,1.16,1.05); hat.rotation_euler=(-.20,0,0); 
    m=hat.modifiers.new("s","SUBSURF"); m.levels=m.render_levels=1
    rb=mesh("rb",*torus(.0955,.0045,1.0,1.13),gold); rb.parent=hat; rb.location=(0,0,.008)
    for s in(-1,1): wing(gold,.20,(s*.088,-.012,.03),(math.pi/2-.10*1,-.0,0) if s>0 else (math.pi/2-.10,0,math.pi),hat,1 if s>0 else -1).rotation_euler=((math.pi/2,-.38,.42) if s>0 else (math.pi/2,-.38,math.pi-.42))
    c=sculptless([((.72*math.cos(t),.74+.70*math.sin(t),6.475+.10*math.sin(t)+.02*math.sin(5*t)),.10+.02*math.sin(3*t)) for t in np.linspace(0,2*np.pi,40)],mat)
    # brooch on the right shoulder, sandals with wings
    lathe([(0,.07),(.06,.075),(.13,.05),(.17,.055),(.2,.02),(.2,-.03)][::-1],gold,loc=(-.62,.02,6.27),rot=(1.15,0,-.25),n=48)
    for s,fy,fx in((-1,-1.75,.72/1),(1,-1.0,.66)):
        for w in(-1,1): wing(gold,.62,(s*fx+w*.2,fy+.36,.56),(math.pi/2,-.45,math.pi/2+w*-.22),None,w)
        o=box((s*fx,fy-.13,.05),(.29,.80,.05),gold,.03); 
        for yy,zz,rx,hh in((-.42,.16,.275,.165),(-.12,.22,.235,.24),):   # two straps over the foot
            c=sculptless([((s*fx-rx,fy+yy+.04,.05),.035),((s*fx-rx*.95,fy+yy,zz*.9),.035),((s*fx,fy+yy-.03,hh+.13),.035),((s*fx+rx*.95,fy+yy,zz*.9),.035),((s*fx+rx,fy+yy+.04,.05),.035)],gold)
        an=mesh("an",*torus(.235,.035,1,1.1),gold,loc=(s*fx,fy+.30,.60))
    st=seat or mat; box((0,.95,1.30),(1.42,1.45,1.22),st,.05); box((0,.95,2.52),(1.52,1.55,.11),st,.05); box((0,.95,.13),(1.52,1.55,.13),st,.05); box((0,-.35,-.14),(1.75,2.95,.14),st,.04)
    for o in list(C.objects):
        if o not in before and o.parent is None and o is not root: o.parent=root
    root.location=loc; root.rotation_euler=(0,0,rz); root.scale=(sc,)*3; return root
def torus(R,r,sx=1,sy=1,n=96,k=14):
    a=np.linspace(0,2*np.pi,n,endpoint=False); b=np.linspace(0,2*np.pi,k,endpoint=False); A,B=np.meshgrid(a,b,indexing='ij'); v=np.stack([(R+r*np.cos(B))*np.cos(A)*sx,(R+r*np.cos(B))*np.sin(A)*sy,r*np.sin(B)],-1).reshape(-1,3); i=np.arange(n*k).reshape(n,k); f=np.stack([i,np.roll(i,-1,0),np.roll(np.roll(i,-1,0),-1,1),np.roll(i,-1,1)],-1).reshape(-1,4); return v,f

def marble(name="marble",tint=(.74,.69,.61)):
    m=plain(name,tint,.42); t=m.node_tree; b=next(q for q in t.nodes if q.type=="BSDF_PRINCIPLED"); l=t.links.new; tc=N(t,"ShaderNodeTexCoord")
    n=N(t,"ShaderNodeTexNoise"); n.inputs["Scale"].default_value=.55; n.inputs["Detail"].default_value=9; n.inputs["Distortion"].default_value=1.6; l(tc.outputs["Object"],n.inputs["Vector"])
    cr=N(t,"ShaderNodeValToRGB"); e=cr.color_ramp.elements; e[0].position=.36; e[0].color=(tint[0]*.62,tint[1]*.58,tint[2]*.54,1); e[1].position=.60; e[1].color=(*tint,1); x=e.new(.475); x.color=(tint[0]*.93,tint[1]*.92,tint[2]*.9,1); y=e.new(.49); y.color=(tint[0]*.74,tint[1]*.72,tint[2]*.72,1); w=e.new(.505); w.color=(tint[0]*.96,tint[1]*.95,tint[2]*.94,1); l(n.outputs[0],cr.inputs[0])
    ao=N(t,"ShaderNodeAmbientOcclusion",samples=4); ao.inputs["Distance"].default_value=.3; l(cr.outputs[0],ao.inputs["Color"]); mx=N(t,"ShaderNodeMix",data_type="RGBA",blend_type="MULTIPLY"); mx.inputs[0].default_value=.85; l(cr.outputs[0],mx.inputs[6]); l(ao.outputs["AO"],mx.inputs[7]); l(mx.outputs[2],b.inputs["Base Color"])
    f=N(t,"ShaderNodeTexNoise"); f.inputs["Scale"].default_value=9; f.inputs["Detail"].default_value=9; l(tc.outputs["Object"],f.inputs["Vector"]); bu=N(t,"ShaderNodeBump"); bu.inputs["Distance"].default_value=.012; l(f.outputs[0],bu.inputs["Height"]); l(bu.outputs[0],b.inputs["Normal"]); return m
