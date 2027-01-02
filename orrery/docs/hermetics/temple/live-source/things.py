# the seven things in the Hall, one for each principle
def things(G,sand,pl,blk,bronze,gold,coal,EM):
    globals().update({k:v for k,v in G.items() if not k.startswith("__")}); rn=np.random.default_rng(11); en=emit("ten",EM,4.5); es=emit("tes",EM,2)
    # 1. Mentalism: a smooth wall, its plan drawn in light; the left half has already become carving
    from PIL import Image,ImageDraw; X0,Y0,rz=-3.9,23.0,-.42*-1
    W,H_=2.5,3.3; px=420; im=Image.new("L",(int(W*px),int(H_*px)),0); D=ImageDraw.Draw(im)
    plan=[[(.35,.35),(.52,2.1),(1.0,2.1),(1.0,.35)],[(1.5,.35),(1.5,2.1),(1.98,2.1),(2.15,.35)],[(1.0,1.55),(1.5,1.55)],[(1.0,1.72),(1.5,1.72)],[(1.08,.35),(1.08,1.45),(1.42,1.45),(1.42,.35)],[(.25,.35),(2.25,.35)],[(.46,2.1),(.42,2.26),(1.08,2.26),(1.02,2.1)],[(1.48,2.1),(1.42,2.26),(2.08,2.26),(2.04,2.1)]]
    ci=[(1.25+.2*math.cos(t),2.72+.2*math.sin(t)) for t in np.linspace(0,2*np.pi,60)]; plan+=[ci,[(1.25+.06*math.cos(t),2.72+.06*math.sin(t)) for t in np.linspace(0,2*np.pi,30)]]
    for L in plan: D.line([(a*px,(H_-b)*px) for a,b in L],fill=255,width=15,joint="curve")
    a=np.array(im)[::-1]/255.; a=a*(np.arange(a.shape[1])[None]/px<1.25); from scipy.ndimage import gaussian_filter as gf; a=gf(a,2)[::3,::3]; x,z=np.meshgrid(np.linspace(-W/2,W/2,a.shape[1]),np.linspace(0,H_,a.shape[0])); pt=plain("plaster",(.62,.53,.42),.8)
    sm=stone("smooth","sandstone_cracks",.25,(1,.93,.82),.95,.5,.003); grid("stela",np.stack([x,a*.075,z],-1),sm,loc=(X0,Y0,.25),rot=(0,0,rz)); c,s=math.cos(rz),math.sin(rz)
    box((X0-.235*s,Y0+.235*c,.25+H_/2),(W/2,.22,H_/2),sm,0,(0,0,rz)); box((X0-.2*s,Y0+.2*c,.125),(W/2+.2,.45,.125),blk,.03,(0,0,rz)); box((X0-.2*s,Y0+.2*c,.25+H_+.1),(W/2+.12,.36,.1),sand,.03,(0,0,rz))
    right=[[(max(u,1.25),v) for u,v in L] for L in plan]; cut=[]
    for L in plan:
        seg=[]
        for (u0,v0),(u1,v1) in zip(L,L[1:]):
            n=max(2,int(math.hypot(u1-u0,v1-v0)/.02)); seg+=[(u0+(u1-u0)*t,v0+(v1-v0)*t) for t in np.linspace(0,1,n)]
        run=[]
        for u,v in seg+[(-1,0)]:
            if u>=1.25: run.append((u-W/2,-.012,v))
            elif len(run)>1: cut.append((run,False)); run=[]
            else: run=[]
    neon(cut,en,.0085,(X0,Y0,.25),(0,0,rz)); guide=[([(0.02+.0,-.01,z_),(1.15,-.01,z_)],False) for z_ in(.35,1.55,2.1,2.26,2.72)]+[([(u-W/2,-.01,.15),(u-W/2,-.01,3.1)],False) for u in(1.42,1.98)]; neon(guide,emit("gd",EM,.8),.0028,(X0,Y0,.25),(0,0,rz)); light("AREA",(X0+1.3,Y0-2.4,3.6),75,(1,.8,.58),.35,at=(X0-.3,Y0,1.6))
    # 2. Correspondence: a still pool, and the seven stars of the Foreleg (our Plough) above and in the water
    cx,cy=-7.0,12.0; 
    for s_ in(-1,1): box((cx+s_*1.62,cy,.16),(.24,2.3,.16),blk,.04); box((cx,cy+s_*2.06,.16),(1.4,.24,.16),blk,.04)
    w=plain("water",(.002,.003,.006),.02); box((cx,cy,.10),(1.42,1.86,.03),w,0); st=[(-.95,1.15),(-.50,.72),(-.12,.52),(.28,.20),(.18,-.38),(.72,-.72),(.95,-.12)]
    import bmesh; bm=bmesh.new(); bmesh.ops.create_icosphere(bm,subdivisions=2,radius=.028); m=bpy.data.meshes.new("star"); bm.to_mesh(m); bm.free(); m.materials.append(emit("sta",(.75,1,.9),26)); K=2.5; m2=m.copy(); m2.materials[0]=emit('stb',(.8,1,.92),90)
    for u,v in st: inst(m,(cx+u,cy+v,.150),sc=(1,1,.3)); inst(m2,(8.5+u*K,12+v*K,26),sc=5.5)
    ln=lambda k,o,z_:[([(o[0]+st[i][0]*k,o[1]+st[i][1]*k,z_),(o[0]+st[j][0]*k,o[1]+st[j][1]*k,z_)],False) for i,j in((0,1),(1,2),(2,3),(3,4),(4,5),(5,6),(6,3))]
    neon(ln(1,(cx,cy),.148),es,.0045); neon(ln(K,(8.5,12),26),emit('skl',EM,14),.03); light("AREA",(cx+1.5,cy-1.5,5.5),170,(.6,.78,1),2,at=(cx,cy,0))
    # 3. Vibration: a bronze plate of sand on a bowl; the grains gather where the plate is still
    bx,by=-2.55,5.5; lathe([(.0,0),(.36,0),(.36,.07),(.12,.16),(.09,.5),(.16,.72),(.42,.80),(.56,.98),(.60,1.06),(.615,1.06),(.60,1.03),(.0,1.03)],bronze,loc=(bx,by,0),n=128); lathe([(.60,1.034),(0,1.0345)],plain('skin',(.045,.022,.012),.45),loc=(bx,by,0),n=96)
    from scipy.special import jn,jn_zeros; lam=5.0; n=9000; r=np.sqrt(rn.random(n*14))*.985; t=rn.random(n*14)*2*np.pi; f=jn(6,13.2*r)*np.cos(6*t)+.55*jn(0,13.2*r); keep=np.abs(f)<.016+.010*rn.random(len(r)); r,t=r[keep][:n],t[keep][:n]; gr=emit("grit",(1,.72,.38),.55); q=.0062
    base=np.array([(q,0,0),(-q,0,0),(0,q,0),(0,-q,0),(0,0,q),(0,0,-q)]); F=np.array([(0,2,4),(2,1,4),(1,3,4),(3,0,4),(2,0,5),(1,2,5),(3,1,5),(0,3,5)]); P=np.stack([bx+r*.585*np.cos(t),by+r*.585*np.sin(t),1.035+.006*rn.random(len(r))],-1); v=(P[:,None]+base[None]*rn.uniform(.6,1.25,(len(r),1,1))).reshape(-1,3); sandg=plain("grain",(1,.80,.50),.9); mesh("grains",v,(F[None]+6*np.arange(len(r))[:,None,None]).reshape(-1,3),sandg,smooth=False)
    neon([ring(.612,120)],es,.003,(bx,by,1.064)); light("AREA",(bx+.9,by+1.0,2.6),40,(1,.82,.6),.5,at=(bx,by,1))
    # 4. Polarity: one bar, red hot at one end and frosted at the other
    gy=25.1; ramp=bpy.data.materials.new("bar"); ramp.use_nodes=True; tr=ramp.node_tree; b=next(k for k in tr.nodes if k.type=="BSDF_PRINCIPLED"); tc=N(tr,"ShaderNodeTexCoord"); sp=N(tr,"ShaderNodeSeparateXYZ"); mr=N(tr,"ShaderNodeMapRange"); mr.inputs[1].default_value=-2.3; mr.inputs[2].default_value=2.3; l=tr.links.new; l(tc.outputs["Object"],sp.inputs[0]); l(sp.outputs[0],mr.inputs[0])
    def R(stops,out):
        c=N(tr,"ShaderNodeValToRGB"); e=c.color_ramp.elements; e[0].position,e[0].color=stops[0][0],(*stops[0][1],1); e[1].position,e[1].color=stops[-1][0],(*stops[-1][1],1)
        for p_,k_ in stops[1:-1]: x_=e.new(p_); x_.color=(*k_,1)
        l(mr.outputs[0],c.inputs[0]); return c
    hot=R([(0,(1,.42,.10)),(.12,(1,.20,.025)),(.27,(.55,.035,.002)),(.42,(.05,.002,0)),(.5,(0,0,0))],0); l(hot.outputs[0],b.inputs["Emission Color"]); b.inputs["Emission Strength"].default_value=2.6
    no=N(tr,"ShaderNodeTexNoise"); no.inputs["Scale"].default_value=16; no.inputs["Detail"].default_value=8; l(tc.outputs["Object"],no.inputs["Vector"]); col=R([(0,(.03,.02,.018)),(.5,(.06,.055,.055)),(.62,(.12,.13,.15)),(.78,(.55,.66,.78)),(1,(.92,.97,1))],0); l(col.outputs[0],b.inputs["Base Color"]); b.inputs["Roughness"].default_value=.55; bu=N(tr,"ShaderNodeBump"); bu.inputs["Distance"].default_value=.03; l(no.outputs[0],bu.inputs["Height"]); l(bu.outputs[0],b.inputs["Normal"])
    o=box((0,gy,1.16),(2.3,.13,.13),ramp,.03)
    for s_ in(-1,1): box((s_*1.55,gy,.5),(.22,.30,.5),blk,.04); box((s_*1.55,gy,1.015),(.27,.35,.035),bronze,.01)
    ice=plain("ice",(.86,.94,1),.25); m=bpy.data.meshes.new("cry"); bm=bmesh.new(); bmesh.ops.create_cone(bm,segments=5,radius1=.016,radius2=.001,depth=.09); bm.to_mesh(m); bm.free(); m.materials.append(ice)
    for i in range(1500):
        k=rn.random()**.55; x=.55+1.75*k; fa=rn.integers(4); u=rn.uniform(-.13,.13); pos,ro={0:((x,gy+u,1.29),(0,0)),1:((x,gy-.13,1.16+u),(math.pi/2,0)),2:((x,gy+u,1.03),(math.pi,0)),3:((x,gy+.13,1.16+u),(-math.pi/2,0))}[fa]; inst(m,pos,(ro[0]+rn.normal(0,.45),rn.normal(0,.45),0),sc=rn.uniform(.25,.35+1.0*k))
    light("POINT",(-2.1,gy-.35,1.45),45,(1,.25,.05),.15); light("POINT",(2.0,gy-.8,1.9),22,(.55,.78,1),.2)
    # 5. Rhythm is the pendulum. 6. Cause and Effect: standing stones, the first just pushed, a lamp after the last
    th=[.62,.34,.13]+[0]*6; yy=9.0
    for i in range(9):
        h=.52+.075*i; d=.085+.008*i; y_=yy+.62*i+.02*i; an=th[i]; box((6.7,y_+h*math.sin(an),h*math.cos(an)+d*math.sin(an)),(.30+.03*i,d,h),pl,.025,(-an,0,0))
    light("AREA",(4.2,9.5,4.2),70,(1,.76,.5),.8,at=(6.7,11.5,1)); ly=yy+.64*9+.35; box((6.7,ly+.2,1.18),(.34,.34,1.18),blk,.04); oil((6.7,ly+.2,2.36),bronze,1.5,False)
    # 7. Gender: a lamp, and the oil that feeds it
    gx_,gy_=2.75,5.6; lathe([(0,0),(.34,0),(.34,.06),(.11,.15),(.08,.55),(.12,.98),(.24,1.04),(0,1.05)],bronze,loc=(gx_,gy_,0)); oil((gx_,gy_,1.05),bronze,1.7,True)
    al=plain("alab",(.62,.47,.30),.35); p=next(k for k in al.node_tree.nodes if k.type=="BSDF_PRINCIPLED"); p.inputs["Subsurface Weight"].default_value=.08; p.inputs["Subsurface Radius"].default_value=(.1,.05,.02); jar=[(0,-.30),(.10,-.29),(.17,-.18),(.19,-.02),(.15,.12),(.075,.20),(.07,.27),(.11,.31),(.09,.305),(.05,.26),(.05,.1),(.0,-.1)]; J=(gx_+.42,gy_,1.83); lathe(jar,al,loc=J,rot=(0,-1.85,0),n=72); neon([([(gx_+.47,gy_+.02,0),(gx_+.62,gy_+.05,.9),(gx_+.60,gy_+.03,1.6),(gx_+.50,gy_+.0,1.72)],False)],bronze,.03)
    ot=plain("oil",(.55,.27,.03),.05); p=next(k for k in ot.node_tree.nodes if k.type=="BSDF_PRINCIPLED"); p.inputs["Transmission Weight"].default_value=.6; p.inputs["Emission Color"].default_value=(1,.45,.06,1); p.inputs["Emission Strength"].default_value=.5
    t=np.linspace(0,1,24); neon([([(gx_+.125-.06*u,gy_,1.715-.49*u**1.6) for u in t],False)],ot,.011)
def oil(loc,bronze,sc,full):   # a boat-shaped lamp with one flame at its lip
    x,y,z=loc; n=72; prof=[(0,0),(.10,.0),(.17,.05),(.20,.12),(.19,.125),(.16,.07),(.0,.055)]; p=np.array(prof)*sc; a=np.linspace(0,2*np.pi,n+1); k=1+.75*np.exp(-((np.abs(((a+np.pi)%(2*np.pi))-np.pi)-np.pi)/.42)**2); P=np.stack([p[:,0:1]*np.cos(a)*k,p[:,0:1]*np.sin(a),np.repeat(p[:,1:2],n+1,1)],-1); grid("lamp",P,bronze,loc=loc)
    o=plain("oilin",(.30,.14,.015),.04); lathe([(.175*sc,0),(0,0.0005)],o,loc=(x,y,z+.095*sc),n=48); r=np.random.default_rng(5)
    for i in range(3):
        hh=(.24-.05*i)*sc; t=np.linspace(0,1,16); rad=.032*sc*np.sin(np.pi*np.clip(t*1.05+.12,0,1))**1.2*(1-t)**.35+1e-4; th=np.linspace(0,2*np.pi,17); ph=r.random()*6; grid("fl",np.stack([rad[:,None]*np.cos(th)+(.015*np.sin(t*5+ph)*t)[:,None],rad[:,None]*np.sin(th),np.repeat((t*hh)[:,None],17,1)],-1),FLAME,loc=(x-.33*sc+.012*i,y,z+.11*sc))
    light("POINT",(x-.33*sc,y-.05,z+.3*sc),17*sc,(1,.5,.18),.05)
