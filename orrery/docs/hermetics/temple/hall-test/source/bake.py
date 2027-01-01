import sys,json,time; sys.path.insert(0,__file__.rsplit("/",1)[0] if "/" in __file__ else "."); from lib import *
import bmesh
STAGES=sys.argv[1].split(","); Q=float(sys.argv[2]) if len(sys.argv)>2 else 1; t0=time.time()
sand=stone("sand","sandstone_blocks_04",.16,(1,.84,.66),.8,.95,.02); pl=stone("pl","sandstone_cracks",.3,(1,.86,.7),.62,.75,.02); flo=stone("floor","granite_tile_03",.14,(.5,.47,.44),.42,.5,.004,(.3,.6),.3); blk=stone("blk","dark_rock_02",.3,(.8,.85,.95),.55,.35,.008,(.3,.5),.3)
bronze=metal("bronze",(.3,.17,.08),.4); gold=metal("gold",(1,.66,.26),.17); GOLD[0]=gold; white=plain("white",(.5,.5,.5)); coal=[plain("c3",(.02,.018,.016))]
R=1.4; HH=10.5; T=.55+HH+2.22+.9; YS=[-1,6.6,17.4,25]; cy=12
near=[];far=[]
def nb(c,b,m,bev=.03): o=box(c,b,m,bev); near.append(o); return o
def fb(c,b,m): o=box(c,b,m,0); far.append(o); return o
a0=67.5*math.pi/180; spots=[]
for i,y in enumerate(YS):
    for s in(-1,1): tgt=(-38 if s<0 else 218)*math.pi/180; spots.append((s*5.9,y,tgt-a0+(math.pi if (i+(s>0))%2 else 0)))
for i,y in enumerate(YS):
    for s in(-1,1): spots.append((s*12.4,y,i*1.1+s))
cols=[]; o0=None
for x,y,rz in spots:
    if o0 is None:
        o0=column(pl,R,HH); o0.location=(x,y,.55); o0.rotation_euler=(0,0,rz); m=o0.data; n=len(m.loops); uv=m.uv_layers.new(name="bake"); ii=np.empty(n,np.int32); m.loops.foreach_get("vertex_index",ii); nv=len(m.vertices); w=1536; a=np.empty(n*2,np.float32); a[0::2]=(ii%w)/(w-1); a[1::2]=(ii//w)/(nv//w-1); uv.data.foreach_set("uv",a); cols.append(o0)
    else: cols.append(inst(o0.data,(x,y,.55),(0,0,rz)))
    near.append(lathe([(R*1.42,0),(R*1.45,.1),(R*1.42,.42),(R*1.3,.55),(R*.9,.56)],pl,n=40,loc=(x,y,0)))
    A=np.linspace(0,2*np.pi,97); z=np.linspace(0,1,15); r=1.26; RR=r*(1+.62*z**2.6)[:,None]*(1+.018*np.cos(A*24)*(1-z[:,None])**.5); near.append(grid("cap",np.stack([RR*np.cos(A),RR*np.sin(A),np.repeat((z*2.1)[:,None],97,1)],-1),pl,loc=(x,y,.55+HH)))
    near.append(lathe([(r*1.62,2.1),(r*1.63,2.16),(r*1.5,2.22),(r,2.22)],pl,n=40,loc=(x,y,.55+HH)))
    near.append(lathe([q for k in range(4)[::-1] for z in [.55+HH-.12-.17*k] for q in((R*.9,z-.06),(R*.95,z),(R*.9,z+.06))],pl,n=40,loc=(x,y,0))); nb((x,y,.55+HH+2.22+.45),(1.35,1.35,.45),pl)
Y0,Y1=-8.5,36.6; ym,yh=(Y0+Y1)/2,(Y1-Y0)/2
for s in(-1,1):
    for x in(5.9,12.4): fb((s*x,ym,T+.75),(1.3,yh,.75),sand)
    fb((s*13,ym,T+2),(8.2,yh,.5),sand)
for a,b in((Y0,7.6),(16.4,Y1)): fb((0,(a+b)/2,T+2),(4.95,(b-a)/2,.5),sand)
walls=[]
for s in(-1,1):
    for k,yc in enumerate((Y0+yh/2,Y1-yh/2)): walls.append(relief("wall",yh,T+1.6,.06,sand,(s*18.5,yc,0),(0,0,-s*math.pi/2),step=2))
    fb((s*19.4,ym,8),(.8,yh+1,9),sand); fb((s*15.3,Y1+.15,8),(3.3,.12,8.5),sand)
walls.append(relief("wall",24,16,.06,sand,(0,Y1,0),step=2)); fb((0,Y1+1.2,8),(20,1,10),sand)
for s in(-1,1): walls.append(relief("wall",16.9,T+1.6,.06,sand,(s*10.05,Y0,0),(0,0,math.pi),step=2)); fb((s*11,Y0-1.1,8),(9.3,1,10),sand)
fb((0,Y0-1.05,11.3),(1.7,1.02,4.8),sand)
for s in(-1,1): nb((s*1.95,Y0+.02,3.3),(.32,.22,3.3),sand)
nb((0,Y0+.02,6.95),(2.5,.3,.42),sand)
stat=sculpt("thoth",blk,loc=(0,31,1.6),sc=1.2); moon=sculpt("moon",gold,loc=(0,31,1.6),sc=1.2)
nb((0,31.2,.45),(3,4.2,.45),blk,.05); nb((0,31,.95),(2.5,3.9,.3),blk,.04); nb((0,cy,T+1.45),(5,.32,.3),bronze)
gx,gy=18.5,0; fl=grid("floor",np.stack([*np.meshgrid(np.linspace(-18.5,18.5,2),np.linspace(Y0-1.5,Y1,2)),np.zeros((2,2))],-1),white)
outside=box((0,Y0-12,-.05),(30,11,.04),sand,0)
import lib; lib.FLAME=plain("fdummy",(0,0,0)); BR=[(-4,2.9),(4,2.9),(-4,21.4),(4,21.4)]
for x,y in BR: brazier((x,y,0),bronze,coal,230)
for o in list(C.objects):
    if o.name.startswith("fl") and o is not fl: bpy.data.objects.remove(o)
light("SPOT",(2.2,15.5,T+14),60000,(.72,.84,1),.7,at=(0,12,0),spot=.46); light("AREA",(0,26.5,13),900,(1,.72,.45),3,at=(0,31,7)); light("SPOT",(-4.5,24,10),2200,(1,.82,.6),.6,at=(0,31,9.5),spot=.6)
light("AREA",(-3.5,6,6),300,(1,.72,.42),1.5,at=(1.8,12,2)); light("AREA",(0,-3,10),330,(.55,.68,1),7,at=(0,9,3)); light("AREA",(0,Y0-3,3.2),900,(.62,.66,1),3.2,at=(0,4,0))
sky(s=.06,col=(.25,.4,1))
print("built",round(time.time()-t0),flush=True)
S.render.engine="CYCLES"; y=S.cycles; y.device="CPU"; y.max_bounces=4; y.diffuse_bounces=3; y.sample_clamp_indirect=3; y.caustics_reflective=False; y.caustics_refractive=False; y.use_adaptive_sampling=False; S.render.bake.margin=6
def sel(o):
    for x in bpy.context.view_layer.objects: x.select_set(False)
    o.select_set(True); bpy.context.view_layer.objects.active=o
def target(o,w,h):
    im=bpy.data.images.new("bk",w,h,float_buffer=True,alpha=False)
    for m in {s.material for s in o.material_slots}:
        t=m.node_tree; n=t.nodes.get("BK") or N(t,"ShaderNodeTexImage",name="BK"); n.name="BK"; n.image=im; t.nodes.active=n
    return im
def bake(o,name,w,h,spp,color=True,uv=None):
    t=time.time(); sel(o); im=target(o,w,h); y.samples=max(4,int(spp*Q)); pf={'DIRECT','INDIRECT'}|({'COLOR'} if color else set())
    if uv: o.data.uv_layers[uv].active=True
    bpy.ops.object.bake(type='DIFFUSE',pass_filter=pf,use_clear=True,**({"uv_layer":uv} if uv else {})); a=np.empty(w*h*4,np.float32); im.pixels.foreach_get(a); a=a.reshape(h,w,4)[...,:3]; np.save(f"bk/{name}.npy",a.astype(np.float16)); print(name,a.mean().round(4),round(time.time()-t),"s",flush=True); bpy.data.images.remove(im)
def dump(o,name,uv):
    o.data.calc_loop_triangles(); m=o.data; nt=len(m.loop_triangles); L=np.empty(nt*3,np.int32); m.loop_triangles.foreach_get("loops",L); vi=np.empty(len(m.loops),np.int32); m.loops.foreach_get("vertex_index",vi); co=np.empty(len(m.vertices)*3,np.float32); m.vertices.foreach_get("co",co); co=co.reshape(-1,3); M=np.array(o.matrix_world); co=co@M[:3,:3].T+M[:3,3]; u=np.empty(len(m.loops)*2,np.float32); m.uv_layers[uv].data.foreach_get("uv",u); u=u.reshape(-1,2)
    A=np.concatenate([co[vi[L]],u[L]],1).round(5); q,ix=np.unique(A,axis=0,return_inverse=True); np.savez(f"bk/{name}_geo.npz",p=q[:,:3],uv=q[:,3:],i=ix.reshape(-1).astype(np.uint32)); print(name,"geo",len(q),nt)
def join(L,name):
    for x in bpy.context.view_layer.objects: x.select_set(False)
    for o in L:
        o.data=o.data.copy()
        if not o.data.uv_layers: o.data.uv_layers.new(name="UV")
        o.select_set(True)
    bpy.context.view_layer.objects.active=L[0]; bpy.ops.object.join(); o=L[0]; o.name=name; bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
    lay=o.data.uv_layers.new(name="bake"); lay.active=True; bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT"); bpy.ops.uv.smart_project(angle_limit=1.15,island_margin=.002,scale_to_bounds=False); bpy.ops.object.mode_set(mode="OBJECT"); return o
json.dump(dict(spots=spots,T=T,R=R,HH=HH,Y0=Y0,Y1=Y1,br=BR),open("bk/scene.json","w"))
if "near" in STAGES: o=join(near,"near"); dump(o,"near","bake"); bake(o,"near",2048,2048,110,uv="bake")
if "far" in STAGES: o=join(far,"far"); dump(o,"far","bake"); bake(o,"far",2048,2048,80,uv="bake")
if "floor" in STAGES: bake(fl,"floor",832,1024,260,color=False)
for i,c in enumerate(cols):
    if f"c{i}" in STAGES or "cols" in STAGES: bake(c,f"c{i}",*((768,1152) if i<8 else (256,384)),110,uv="bake")
for i,c in enumerate(walls):
    if "walls" in STAGES: bake(c,f"w{i}",*((1536,1024) if i==4 else (768,512)),110)
if "statue" in STAGES:
    d=np.load("thoth_lo.npz"); m2=mesh("slo",d["v"],d["f"][:,::-1].copy(),white,loc=(0,31,1.6),sc=1.2); bpy.data.objects.remove(stat); ca=m2.data.color_attributes.new("L","FLOAT_COLOR","POINT"); m2.data.color_attributes.active_color=ca; sel(m2); y.samples=int(200*Q); bpy.ops.object.bake(type='DIFFUSE',pass_filter={'DIRECT','INDIRECT'},target='VERTEX_COLORS'); a=np.empty(len(d["v"])*4,np.float32); ca.data.foreach_get("color",a); np.save("bk/statue.npy",a.reshape(-1,4)[:,:3]); print("statue",a.mean(),round(time.time()-t0),flush=True)
if "probe" in STAGES:
    lib.FLAME=flame()
    for x,yy in BR: brazier((x,yy,0),bronze,[emit("cc",(1,.2,.03),9)],0)
    fl.data.materials[0]=flo; r=S.render
    d=bpy.data.cameras.new("p"); d.type="PANO"
    try: d.panorama_type="EQUIRECTANGULAR"
    except Exception: d.cycles.panorama_type="EQUIRECTANGULAR"
    c=bpy.data.objects.new("p",d); C.objects.link(c); S.camera=c; c.rotation_euler=(math.pi/2,0,0); y.use_denoising=True; y.samples=int(160*Q)
    for n,p in(("pend",(0,12,2.4)),("stat",(0,25.5,7))):
        c.location=p; r.resolution_x,r.resolution_y=512,256; r.image_settings.file_format="OPEN_EXR"; r.filepath=HERE+f"bk/probe_{n}.exr"; bpy.ops.render.render(write_still=True); print("probe",n,flush=True)
print("done",round(time.time()-t0))
