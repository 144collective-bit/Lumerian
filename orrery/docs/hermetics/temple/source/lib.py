import bpy,math,numpy as np,os,sys
from mathutils import Vector
bpy.ops.wm.read_factory_settings(use_empty=True)
S=bpy.context.scene; C=S.collection; HERE=os.path.dirname(os.path.abspath(__file__))+"/"
def img(f,data=True):
    i=bpy.data.images.load(HERE+f,check_existing=True)
    if data: i.colorspace_settings.name="Non-Color"
    return i
def mesh(n,v,f,mat=None,uv=None,smooth=True,loc=(0,0,0),rot=(0,0,0),sc=1):
    v=np.asarray(v,np.float32); f=np.asarray(f,np.int32); k=f.shape[1]; m=bpy.data.meshes.new(n)
    m.vertices.add(len(v)); m.vertices.foreach_set("co",v.ravel()); m.loops.add(f.size); m.loops.foreach_set("vertex_index",f.ravel())
    m.polygons.add(len(f)); m.polygons.foreach_set("loop_start",np.arange(0,f.size,k,dtype=np.int32)); m.polygons.foreach_set("loop_total",np.full(len(f),k,np.int32))
    if uv is not None: m.uv_layers.new(name="UV").data.foreach_set("uv",np.asarray(uv,np.float32)[f.ravel()].ravel())
    m.update(calc_edges=True); m.polygons.foreach_set("use_smooth",np.full(len(f),smooth))
    if mat: m.materials.append(mat)
    return inst(m,loc,rot,sc)
def inst(m,loc=(0,0,0),rot=(0,0,0),sc=1):
    o=bpy.data.objects.new(m.name,m); C.objects.link(o); o.location=loc; o.rotation_euler=rot; o.scale=(sc,)*3 if np.isscalar(sc) else sc; return o
def grid(n,P,mat,uv=True,flip=False,**k):   # P: (nv,nu,3)
    b,a,_=P.shape; i=np.arange(a*b).reshape(b,a); f=np.stack([i[:-1,:-1],i[:-1,1:],i[1:,1:],i[1:,:-1]],-1).reshape(-1,4)
    if flip: f=f[:,::-1]
    U,V=np.meshgrid(np.linspace(0,1,a),np.linspace(0,1,b)); return mesh(n,P.reshape(-1,3),f,mat,np.stack([U,V],-1).reshape(-1,2),**k)
_SC={}
def sculpt(n,mat,**k):
    if (n,mat.name) in _SC: return inst(_SC[n,mat.name],**k)
    o=_sculpt(n,mat,**k); _SC[n,mat.name]=o.data; return o
GOLD=[None]
def _sculpt(n,mat,**k):
    d=np.load(HERE+n+".npz"); v,f=d["v"],d["f"]; o=mesh(n,v,f,mat,**k); c=v[f].mean(1); x,y,z=np.abs(c[:,0]),c[:,1],c[:,2]; g=None
    if n=="thoth":
        col=np.abs(np.sqrt(x**2+((y-.6)*1.2)**2+((z-6.45)*1.25)**2)-1)<.33
        g=((y<-.3)&(z>5.9)&(z<7.95)&(x<.3))|(col&(z>5.35)&(y<.35)&(z<6.3)&~((x>.28)&(x<.8)&(y<.05)&(z>5.5)))|((np.hypot(y-.12,z-7.7)<.13)&(x>.4)&(x<.56))
    if n=="ibis": g=(y<-.9)&(z>1.8)
    if g is not None and GOLD[0]: o.data.materials.append(GOLD[0]); o.data.polygons.foreach_set("material_index",g.astype(np.int32)); o.data.update()
    return o
def box(c,b,mat,bev=.03,rot=(0,0,0)):
    import bmesh; bm=bmesh.new(); bmesh.ops.create_cube(bm,size=2); bmesh.ops.scale(bm,vec=b,verts=bm.verts)
    if bev: bmesh.ops.bevel(bm,geom=bm.edges[:],offset=bev,segments=2,affect='EDGES',profile=.6)
    m=bpy.data.meshes.new("box"); bm.to_mesh(m); bm.free(); m.materials.append(mat); return inst(m,c,rot)
def lathe(prof,mat,n=96,**k):
    p=np.array(prof,np.float32); a=np.linspace(0,2*np.pi,n+1); P=np.stack([p[:,0:1]*np.cos(a),p[:,0:1]*np.sin(a),np.repeat(p[:,1:2],n+1,1)],-1); return grid("lathe",P,mat,**k)
def N(t,type,**k):
    n=t.nodes.new(type)
    for a,b in k.items(): setattr(n,a,b)
    return n
def stone(name,tex,scale=.25,tint=(1,1,1),val=1,sat=1,bump=.02,rough=(.6,.95),spec=.3,glow=None,dust=0,wet=None):
    m=bpy.data.materials.new(name); m.use_nodes=True; t=m.node_tree; b=next(n for n in t.nodes if n.type=="BSDF_PRINCIPLED"); l=t.links.new
    tc=N(t,"ShaderNodeTexCoord"); mp=N(t,"ShaderNodeMapping"); mp.inputs["Scale"].default_value=(scale,)*3; l(tc.outputs["Object"],mp.inputs[0])
    def I(s,data=True): n=N(t,"ShaderNodeTexImage",image=img(f"tex/{tex}_{s}.jpg",data),projection="BOX",projection_blend=.25); l(mp.outputs[0],n.inputs[0]); return n
    d,r,h=I("d",False),I("r"),I("h")
    hs=N(t,"ShaderNodeHueSaturation"); hs.inputs["Saturation"].default_value=sat; hs.inputs["Value"].default_value=val; l(d.outputs[0],hs.inputs["Color"])
    mx=N(t,"ShaderNodeMix",data_type="RGBA",blend_type="MULTIPLY"); mx.inputs[0].default_value=1; l(hs.outputs[0],mx.inputs[6]); mx.inputs[7].default_value=(*tint,1)
    # large soft stains so nothing looks tiled, darker in the corners and the cuts
    no=N(t,"ShaderNodeTexNoise"); no.inputs["Scale"].default_value=.35; no.inputs["Detail"].default_value=7; l(tc.outputs["Object"],no.inputs["Vector"])
    mr=N(t,"ShaderNodeMapRange"); mr.inputs[1].default_value=.3; mr.inputs[2].default_value=.7; mr.inputs[3].default_value=.62; mr.inputs[4].default_value=1.12; l(no.outputs[0],mr.inputs[0])
    m2=N(t,"ShaderNodeMix",data_type="RGBA",blend_type="MULTIPLY"); m2.inputs[0].default_value=1; l(mx.outputs[2],m2.inputs[6]); l(mr.outputs[0],m2.inputs[7])
    ao=N(t,"ShaderNodeAmbientOcclusion",samples=4); ao.inputs["Distance"].default_value=.18; l(m2.outputs[2],ao.inputs["Color"])
    m3=N(t,"ShaderNodeMix",data_type="RGBA",blend_type="MULTIPLY"); m3.inputs[0].default_value=.75; l(m2.outputs[2],m3.inputs[6]); l(ao.outputs["AO"],m3.inputs[7]); l(m3.outputs[2],b.inputs["Base Color"])
    rr=N(t,"ShaderNodeMapRange"); rr.inputs[3].default_value,rr.inputs[4].default_value=rough; l(r.outputs[0],rr.inputs[0]); l(rr.outputs[0],b.inputs["Roughness"])
    if wet: l(no.outputs[0],rr.inputs[0]); rr.inputs[1].default_value=.35; rr.inputs[2].default_value=.65
    bu=N(t,"ShaderNodeBump"); bu.inputs["Distance"].default_value=bump; bu.inputs["Strength"].default_value=.9; l(h.outputs[0],bu.inputs["Height"]); l(bu.outputs[0],b.inputs["Normal"]); b.inputs["Specular IOR Level"].default_value=spec
    if glow:
        g=N(t,"ShaderNodeTexImage",image=img(glow[0])); g.extension="REPEAT"; u=N(t,"ShaderNodeUVMap"); l(u.outputs[0],g.inputs[0]); mu=N(t,"ShaderNodeMath",operation="MULTIPLY"); mu.inputs[1].default_value=glow[2]; l(g.outputs[0],mu.inputs[0]); l(mu.outputs[0],b.inputs["Emission Strength"]); b.inputs["Emission Color"].default_value=(*glow[1],1)
    return m
def metal(name,col,rough=.25,bumpy=.004):
    m=bpy.data.materials.new(name); m.use_nodes=True; t=m.node_tree; b=next(n for n in t.nodes if n.type=="BSDF_PRINCIPLED"); b.inputs["Metallic"].default_value=1; b.inputs["Base Color"].default_value=(*col,1)
    tc=N(t,"ShaderNodeTexCoord"); no=N(t,"ShaderNodeTexNoise"); no.inputs["Scale"].default_value=5; no.inputs["Detail"].default_value=8; t.links.new(tc.outputs["Object"],no.inputs["Vector"])
    r=N(t,"ShaderNodeMapRange"); r.inputs[1].default_value=.3; r.inputs[2].default_value=.7; r.inputs[3].default_value=rough*.6; r.inputs[4].default_value=rough*1.7; t.links.new(no.outputs[0],r.inputs[0]); t.links.new(r.outputs[0],b.inputs["Roughness"])
    bu=N(t,"ShaderNodeBump"); bu.inputs["Distance"].default_value=bumpy; t.links.new(no.outputs[0],bu.inputs["Height"]); t.links.new(bu.outputs[0],b.inputs["Normal"]); return m
def plain(name,col,rough=.9):
    m=bpy.data.materials.new(name); m.use_nodes=True; b=next(n for n in m.node_tree.nodes if n.type=="BSDF_PRINCIPLED"); b.inputs["Base Color"].default_value=(*col,1); b.inputs["Roughness"].default_value=rough; return m
def emit(name,col,s):
    m=bpy.data.materials.new(name); m.use_nodes=True; t=m.node_tree; t.nodes.clear(); e=N(t,"ShaderNodeEmission"); e.inputs[0].default_value=(*col,1); e.inputs[1].default_value=s; o=N(t,"ShaderNodeOutputMaterial"); t.links.new(e.outputs[0],o.inputs[0]); return m
def neon(lines,mat,r=.02,loc=(0,0,0),rot=(0,0,0),sc=1,cyc=True):
    c=bpy.data.curves.new("neon","CURVE"); c.dimensions="3D"; c.bevel_depth=r; c.bevel_resolution=3
    for L in lines:
        cy=cyc if not isinstance(L,tuple) else L[1]; L=L if not isinstance(L,tuple) else L[0]; s=c.splines.new("POLY"); s.points.add(len(L)-1); s.use_cyclic_u=cy
        for p,q in zip(s.points,L): p.co=(*q,1) if len(q)==3 else (*q,0,1)
    c.materials.append(mat); return inst(c,loc,rot,sc)
ring=lambda r,n=160,a0=0,a1=2*math.pi:[(r*math.cos(a0+(a1-a0)*i/n),r*math.sin(a0+(a1-a0)*i/n)) for i in range(n+(0 if abs(a1-a0-2*math.pi)<1e-6 else 1))]
def text(s,mat,size,loc,rot=(0,0,0),font=None,ext=.004,align="CENTER"):
    c=bpy.data.curves.new("t","FONT"); c.body=s; c.size=size; c.extrude=ext; c.align_x=align; c.align_y="CENTER"
    if font: c.font=bpy.data.fonts.load(HERE+font,check_existing=True)
    c.materials.append(mat); return inst(c,loc,rot)
def light(kind,loc,e,col,size=.3,rot=None,at=None,spot=None):
    d=bpy.data.lights.new("l",kind); d.energy=e; d.color=col
    if kind=="AREA": d.size=size
    elif kind=="SUN": d.angle=size
    else: d.shadow_soft_size=size
    if spot: d.spot_size=spot; d.spot_blend=.35
    o=bpy.data.objects.new("l",d); C.objects.link(o); o.location=loc; o.visible_camera=False
    if at: o.rotation_euler=(Vector(at)-Vector(loc)).to_track_quat("-Z","Y").to_euler()
    return o
def fog(c,b,dens,col=(1,1,1),an=.35):
    m=bpy.data.materials.new("fog"); m.use_nodes=True; t=m.node_tree; t.nodes.clear(); v=N(t,"ShaderNodeVolumePrincipled"); v.inputs["Density"].default_value=dens; v.inputs["Color"].default_value=(*col,1); v.inputs["Anisotropy"].default_value=an; o=N(t,"ShaderNodeOutputMaterial"); t.links.new(v.outputs[0],o.inputs["Volume"]); return box(c,b,m,0)
def sky(f=None,s=1,rotz=0,col=(0,0,0)):
    w=bpy.data.worlds.new("w"); S.world=w; w.use_nodes=True; t=w.node_tree; bg=next(n for n in t.nodes if n.type=="BACKGROUND"); bg.inputs[1].default_value=s; bg.inputs[0].default_value=(*col,1)
    if f: e=N(t,"ShaderNodeTexEnvironment",image=bpy.data.images.load(HERE+f)); tc=N(t,"ShaderNodeTexCoord"); mp=N(t,"ShaderNodeMapping"); mp.inputs["Rotation"].default_value=(0,0,rotz); t.links.new(tc.outputs["Generated"],mp.inputs[0]); t.links.new(mp.outputs[0],e.inputs[0]); t.links.new(e.outputs[0],bg.inputs[0])
def cam(loc,at,mm,focus=None,f=2.8):
    d=bpy.data.cameras.new("c"); d.lens=mm; o=bpy.data.objects.new("c",d); C.objects.link(o); o.location=loc; o.rotation_euler=(Vector(at)-Vector(loc)).to_track_quat("-Z","Y").to_euler(); S.camera=o
    if focus: d.dof.use_dof=True; d.dof.focus_distance=focus; d.dof.aperture_fstop=f
H=lambda n:np.load(HERE+n+"_h.npy")
def joints(X,Z,ch=1.15,bl=2.3,w=.016,seed=1):   # big cut blocks: fine joints, each block set a hair in or out
    r=np.random.default_rng(seed); J=r.random((64,64)); row=np.floor(Z/ch).astype(int)%64; off=J[row,0]*bl; col=np.floor((X+off+60)/bl); fx=(X+off+60)-col*bl; fz=Z-np.floor(Z/ch)*ch
    e=np.minimum(np.minimum(fx,bl-fx),np.minimum(fz,ch-fz)); return .035*np.exp(-(e/w)**2)+.016*J[row,col.astype(int)%64]
def relief(n,w,h,depth,mat,loc,rot=(0,0,0),step=1,batter=0,mirror=False):  # upright carved slab facing -y, origin bottom centre
    a=H(n)[::-step,::step]; b,c=a.shape; X,Z=np.meshgrid(np.linspace(-w/2,w/2,c),np.linspace(0,h,b)); k=1-batter*Z/h; jo=joints(X,Z) if w>3 else 0*X; return grid(n,np.stack([X*k,(1-a)*depth+jo+batter*w/2*Z/h*.35,Z],-1)*np.array([-1 if mirror else 1,1,1]),mat,loc=loc,rot=rot,flip=mirror)
def column(mat,r=1.4,h=10.5,depth=.05):
    a=H("shaft")[::-1]; b,c=a.shape; n=int(b*h/(2*np.pi*r*1.5)); n=min(n,b); a=a[b-n:]; th=np.linspace(0,2*np.pi,c); z=np.linspace(0,h,n); pr=r*(1-.10*z/h)[:,None]-(1-a)*depth-.03*np.exp(-((((z+.4)%1.75)-.02)/.016)**2)[:,None]
    P=np.stack([pr*np.cos(th),pr*np.sin(th),np.repeat(z[:,None],c,1)],-1); o=grid("shaft",P,mat); m=o.data; u=np.empty(len(m.loops)*2,np.float32); m.uv_layers[0].data.foreach_get("uv",u); u[1::2]=u[1::2]*(n/b)+(1-n/b); m.uv_layers[0].data.foreach_set("uv",u); return o
def brazier(loc,stand,coal,e=120,h=1.1):
    lathe([(.0,0),(.34,0),(.34,.06),(.1,.14),(.07,h*.5),(.1,h-.1),(.34,h),(.5,h+.22),(.53,h+.24),(.47,h+.22),(.3,h+.06),(0,h+.04)],stand,loc=loc)
    r=np.random.default_rng(int(abs(loc[0]*100+loc[1]*7)))
    import bmesh
    for i in range(34):
        a,q=r.random()*6.28,r.random()**.5*.36; bm=bmesh.new(); bmesh.ops.create_icosphere(bm,subdivisions=1,radius=r.uniform(.05,.09)); 
        for v in bm.verts: v.co*=r.uniform(.75,1.2)
        m=bpy.data.meshes.new("coal"); bm.to_mesh(m); bm.free(); m.materials.append(coal[i%len(coal)]); inst(m,(loc[0]+q*math.cos(a),loc[1]+q*math.sin(a),loc[2]+h+.17+r.uniform(-.02,.08)*(1-q)))
    for i in range(7):  # flame tongues
        a,q=r.random()*6.28,r.random()*.2; hh=r.uniform(.35,.8)*(1-q*1.5); t=np.linspace(0,1,14); rad=.085*np.sin(np.pi*np.clip(t*1.05+.12,0,1))**1.2*(1-t)**.35+1e-4; th=np.linspace(0,2*np.pi,17); ph=r.random()*6
        P=np.stack([(rad[:,None]*np.cos(th)+(.07*np.sin(t*5+ph)*t)[:,None]),(rad[:,None]*np.sin(th)+(.07*np.cos(t*4+ph)*t)[:,None]),np.repeat((t*hh)[:,None],17,1)],-1); grid("fl",P,FLAME,loc=(loc[0]+q*math.cos(a),loc[1]+q*math.sin(a),loc[2]+h+.2))
    light("POINT",(loc[0],loc[1],loc[2]+h+.75),e,(1,.48,.17),.16)
def flame():
    m=bpy.data.materials.new("flame"); m.use_nodes=True; t=m.node_tree; t.nodes.clear(); tc=N(t,"ShaderNodeUVMap"); sp=N(t,"ShaderNodeSeparateXYZ"); cr=N(t,"ShaderNodeValToRGB"); e=cr.color_ramp.elements; e[0].color=(1,.5,.14,1); e[1].color=(1,.12,.01,1); em=N(t,"ShaderNodeEmission"); tr=N(t,"ShaderNodeBsdfTransparent"); mi=N(t,"ShaderNodeMixShader"); lw=N(t,"ShaderNodeLayerWeight"); lw.inputs[0].default_value=.35; ma=N(t,"ShaderNodeMath",operation="MAXIMUM"); pw=N(t,"ShaderNodeMath",operation="POWER"); pw.inputs[1].default_value=1.6; o=N(t,"ShaderNodeOutputMaterial"); l=t.links.new
    l(tc.outputs[0],sp.inputs[0]); l(sp.outputs[1],cr.inputs[0]); l(cr.outputs[0],em.inputs[0]); em.inputs[1].default_value=9; l(sp.outputs[1],pw.inputs[0]); l(pw.outputs[0],ma.inputs[0]); l(lw.outputs["Facing"],ma.inputs[1]); l(ma.outputs[0],mi.inputs[0]); l(em.outputs[0],mi.inputs[1]); l(tr.outputs[0],mi.inputs[2]); l(mi.outputs[0],o.inputs[0]); m.cycles.emission_sampling="NONE"; return m
FLAME=flame()
def outline_masks():
    from scipy.ndimage import binary_dilation as bd, binary_erosion as be
    from PIL import Image
    a=np.array(Image.open(HERE+"shaft_m.png"))>127; w=a.shape[1]//8; 
    g=np.zeros(a.shape,np.uint8)
    for c in (1,5): s=slice(c*w+6,(c+1)*w-6); g[:,s]=(a&~be(a,iterations=3))[:,s]*255
    Image.fromarray(g).save(HERE+"shaft_g.png")
    a=np.array(Image.open(HERE+"pylon_m.png"))>127; g=(a&~be(a,iterations=3)); g[int(a.shape[0]*.74):]=0; Image.fromarray(g.astype(np.uint8)*255).save(HERE+"pylon_g.png")
def render(out,w,h,spp,bloom=.05,exp=0,look="AgX - Medium High Contrast",vig=.25):
    S.render.engine="CYCLES"; y=S.cycles; y.device="CPU"; y.samples=spp; y.use_denoising=True; y.denoiser="OPENIMAGEDENOISE"; y.use_adaptive_sampling=True; y.adaptive_threshold=.02; y.max_bounces=6; y.diffuse_bounces=3; y.glossy_bounces=3; y.volume_bounces=0; y.transparent_max_bounces=12; y.sample_clamp_indirect=4; y.caustics_reflective=False; y.caustics_refractive=False; y.use_light_tree=True
    r=S.render; r.resolution_x,r.resolution_y=w,h; r.resolution_percentage=100; r.image_settings.file_format="OPEN_EXR"; r.image_settings.color_depth="16"; r.filepath=HERE+out+".exr"; bpy.ops.render.render(write_still=True); post(out,bloom,exp,look,vig)
def post(out,bloom,exp,look,vig):
    from scipy.ndimage import gaussian_filter as gf, zoom
    i=bpy.data.images.load(HERE+out+".exr"); w,h=i.size; a=np.empty(w*h*4,np.float32); i.pixels.foreach_get(a); a=a.reshape(h,w,4); c=np.clip(a[...,:3],0,40); b=np.zeros_like(c)
    for s,k in((w/500,.45),(w/140,.3),(w/40,.25)): b+=k*np.stack([gf(np.clip(c[...,j],0,14),s) for j in range(3)],-1)
    c=c*(1-bloom)+b*bloom*2; Y,X=np.mgrid[0:h,0:w]; c*=(1-vig*(((X/w-.5)**2+(Y/h-.5)**2)*2))[...,None]
    c+=np.random.default_rng(1).normal(0,.006,(h,w,1))*np.sqrt(np.clip(c,0,1)+.01); a[...,:3]=np.clip(c,0,None); a[...,3]=1
    j=bpy.data.images.new("o",w,h,float_buffer=True); j.pixels.foreach_set(a.ravel()); S.view_settings.view_transform="AgX"; S.view_settings.look=look; S.view_settings.exposure=exp; S.render.image_settings.file_format="PNG"; S.render.image_settings.color_depth="8"; j.save_render(HERE+out+".png",scene=S); print("saved",out)
