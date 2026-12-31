"""The wheel of the Work: one old stone in four, round a well for seven metals and the Stone.

python wheel.py out.png lit|bare|metals [size samples] [frame frames]
'bare' is the stone asleep, with nothing cut in it; 'lit' has all four elements awake; 'metals' has the seven set in their places.
The camera is level across and leans by 30 degrees, so a point of the plan is only drawn nearer to the middle by .866, up and down.
"""
import sys,os,pickle
out,MODE=sys.argv[1:3]; PXL,SP=[int(x) for x in (sys.argv[3:5] or (880,40))]; FRM=sys.argv[5:7]
here=os.path.dirname(os.path.abspath(__file__)); TOOLS=next(p for p in (here+'/bottles.py',here+'/relic.py') if os.path.exists(p))
sys.argv=['x',out,'gold',str(PXL),str(PXL),str(SP),*FRM]; t=open(TOOLS).read(); t=t[t.index('import bpy'):] if 'import bpy' in t[:900] else t
def cut(a,b): i=t.index(a); return t[i:t.index(b,i)]
exec(cut('import bpy','EGG=EL in')); IN=.91; boost=1.7
exec(cut('def vol(name',"glow={'fire'")); exec(cut('def wisps(',"if EL=='air'")); exec(cut('def metal(n','def ingot'))
exec('\n'.join(l[4:] for l in cut('    def fl(nt,mo):',"    vol('flame'").splitlines()))
fr=lambda p,s=1,o=5: noise.fractal(Vector(p)*s,1,2,o)
q=math.pi/2; R0,R1,GAP=1.15,2.28,.065; AWAKE=MODE=='lit'
ANG={'air':0,'fire':q,'earth':2*q,'water':3*q}; SIGN={'fire':(-1.25,1.40),'air':(1.25,1.40),'earth':(-1.45,-1.06),'water':(1.45,-1.06)}
UP=[(0,.36),(-.38,-.30),(.38,-.30)]; DOWN=[(0,-.36),(-.38,.30),(.38,.30)]
Z0={'fire':.04,'air':.01,'earth':0,'water':-.03}
PAL={'fire':((.026,.014,.012),(.16,.085,.065)),'air':((.055,.068,.098),(.27,.33,.44)),'earth':((.055,.06,.032),(.25,.25,.14)),'water':((.010,.035,.065),(.07,.17,.27))}
BARE=((.022,.025,.026),(.125,.135,.135))
HOT={'fire':[(.20,(0,0,0)),(.45,(.55,.02,.001)),(.75,(1,.13,.006)),(1,(1,.42,.05))],'air':[(.2,(0,0,0)),(.6,(.12,.30,.62)),(1,(.55,.82,1))],'earth':[(.3,(0,0,0)),(1,(.10,.22,.02))],'water':[(.2,(0,0,0)),(.55,(.0,.06,.42)),(1,(.03,.42,1))]}
def seg(px,py,a,b): dx,dy=b[0]-a[0],b[1]-a[1]; u=max(0,min(1,((px-a[0])*dx+(py-a[1])*dy)/(dx*dx+dy*dy))); return math.hypot(px-a[0]-u*dx,py-a[1]-u*dy)
def slab(e):
    a0=ANG[e]; cx,cy=SIGN[e]; T=UP if e in ('fire','air') else DOWN; L=[(T[i],T[(i+1)%3]) for i in range(3)]+([((-.30,.02),(.30,.02))] if e in ('air','earth') else [])
    V=[];F=[];C=[];G=[]; na,nr=440,240; o=GAP; ox,oy=(o if math.cos(a0+q/2)>0 else -o),(o if math.sin(a0+q/2)>0 else -o); lo,hi=PAL[e] if AWAKE else BARE
    for i in range(nr+1):
        for j in range(na+1):
            r=R0+(R1-R0)*i/nr; a=a0+q*j/na; x,y=r*math.cos(a),r*math.sin(a); X,Y=x+ox*(1-abs(x)/3),y+oy*(1-abs(y)/3); ed=min(r-R0,(R1-r)*.8,r*math.sin(min(a-a0,a0+q-a))); chip=.05*max(0,fr((x,y,a0),3.2)+.2); fall=max(0,1-max(0,ed-chip)/.05)
            d=min(seg(X-cx,Y-cy,*s) for s in L)+.012*fr((x,y,5),7); gr=max(0,1-d/.055); ln=max(0,1-min(abs(r-1.27),abs(r-2.13))/.018)
            ck=abs(noise.noise(Vector((x*1.5+a0,y*1.5,3))+noise.noise_vector(Vector((x,y,1))*2.4)*.35)); cr=max(0,1-ck/.027)*min(1,max(0,(fr((x,y,9+a0),.9)+.42)/.12)); near=min(1,max(0,(d-.10)/.12)); cr*=near
            if not AWAKE: gr=0
            live=max(min(1,gr*1.6),cr) if AWAKE else 0
            V.append((X,Y,Z0[e]+.05*fr((x,y,a0*3),2.4)+.018*fr((x,y,2),11)-.15*min(1,gr*1.4)-.07*cr-.05*ln-.22*fall*fall))
            m_=max(0,min(1,.5+.55*fr((x,y,a0+4),3)-.35*min(1,gr+cr+ln))); C.append(tuple(lo[c]+(hi[c]-lo[c])*m_ for c in range(3))); G.append(min(1,live*1.1))
    for i in range(nr):
        for j in range(na): k=i*(na+1)+j; F.append((k,k+na+1,k+na+2,k+1))
    ol=[k for k in range(na+1)]+[(nr)*(na+1)+k for k in range(na,-1,-1)]; mid=[i*(na+1)+na for i in range(1,nr)]; mid2=[i*(na+1) for i in range(nr-1,0,-1)]
    return V,F,C,G,ol[:na+1]+mid+ol[na+1:]+mid2
cache=f"{os.environ.get('STONE_CACHE',here)}/stone-{'lit' if AWAKE else 'bare'}.pkl"
if os.path.exists(cache): S=pickle.load(open(cache,'rb'))
else: S={e:slab(e) for e in ANG}; pickle.dump(S,open(cache+f'.{os.getpid()}','wb')); os.replace(cache+f'.{os.getpid()}',cache)
def mesh(name,V,F,m,smooth=True):
    me=bpy.data.meshes.new(name); me.from_pydata(V,[],F); me.update(); me.polygons.foreach_set('use_smooth',[smooth]*len(F)); me.materials.append(m); return link(bpy.data.objects.new(name,me))
def light(loc,sz,sy,pw,col,glossy=True):
    l=bpy.data.lights.new('a','AREA'); l.shape='RECTANGLE'; l.size=sz; l.size_y=sy; l.energy=pw; l.color=col; o=link(bpy.data.objects.new('a',l)); o.location=loc; o.rotation_euler=(-Vector(loc)).to_track_quat('-Z','Y').to_euler(); o.visible_camera=False; o.visible_glossy=glossy
def point(loc,pw,col,sz=.2):
    l=bpy.data.lights.new('p','POINT'); l.energy=pw; l.color=col; l.shadow_soft_size=sz; o=link(bpy.data.objects.new('p',l)); o.location=loc; o.visible_camera=False; o.visible_glossy=False
go=(math.cos(PH),math.sin(PH))
for e,(V,F,C,G,OL) in S.items():
    m,nt,mo=mat('st'+e); p=N(nt,'ShaderNodeBsdfPrincipled',Roughness=.3 if e=='water' and AWAKE else .85); at=nt.nodes.new('ShaderNodeAttribute'); at.attribute_name='col'; nt.links.new(at.outputs['Color'],p.inputs[0])
    b=N(nt,'ShaderNodeBump',Strength=.8,Distance=.03); nt.links.new(noiseT(nt,14,10,.7),b.inputs['Height']); nt.links.new(b.outputs[0],p.inputs['Normal'])
    if AWAKE:
        ag=nt.nodes.new('ShaderNodeAttribute'); ag.attribute_name='live'; er=ramp(nt,HOT[e],ag.outputs['Fac']); amp={'fire':.16,'air':.22,'earth':0,'water':.34}[e]
        nz=ramp(nt,[(.36,(.22,)*3),(.62,(1,)*3)],noiseT(nt,2.6,4,.55,(go[0]*amp,go[1]*amp,0))); mm=N(nt,'ShaderNodeVectorMath',_operation='MULTIPLY'); nt.links.new(er.outputs[0],mm.inputs[0]); nt.links.new(nz.outputs[0],mm.inputs[1]); nt.links.new(mm.outputs[0],p.inputs['Emission Color']); p.inputs['Emission Strength'].default_value={'fire':4.2,'air':5,'earth':.25,'water':4.2}[e]
    nt.links.new(p.outputs[0],mo.inputs[0]); o=mesh('st',V,F,m); me=o.data; ca=me.color_attributes.new('col','FLOAT_COLOR','POINT'); ca.data.foreach_set('color',[c for k in C for c in (*k,1)]); la=me.attributes.new('live','FLOAT','POINT'); la.data.foreach_set('value',G)
    lo,hi=PAL[e] if AWAKE else BARE; side=surf('sd'+e,[(.3,lo),(.7,tuple(c*.7 for c in hi))],4,.9,bump=1,bscale=9); n_=len(OL); VV=[V[k] for k in OL]+[(V[k][0],V[k][1],-.62) for k in OL]; mesh('sd',VV,[(k,(k+1)%n_,n_+(k+1)%n_,n_+k) for k in range(n_)],side)
base=surf('bs',[(.3,(.015,.014,.016)),(.7,(.08,.075,.075))],4,.9,bump=1,bscale=9); lathe('bs',[(0,-.62),(2.3,-.62),(2.34,-.5),(2.3,-.42),(0,-.42)],140,base,.03)
lathe('hub',[(0,-.20),(.30,-.19),(.42,-.10),(.50,.0),(.56,.03),(.95,.02),(1.03,-.02),(1.06,-.12),(1.06,-.6)],140,base,.014)
MT=[('lead',(.10,.11,.15),(.34,.37,.46),.4),('tin',(.42,.45,.5),(.85,.88,.92),.25),('iron',(.06,.055,.055),(.36,.20,.13),.5),('gold',(.40,.22,.05),(1,.66,.2),.25),('copper',(.42,.13,.065),(.95,.42,.25),.3),('quicksilver',(.72,.75,.8),(.96,.97,.99),.05),('silver',(.55,.58,.64),(.93,.95,.98),.18)]  # slowest first, clockwise from the top
dark=surf('dk',[(0,(.004,.004,.005)),(1,(.018,.017,.018))],6,.7)
for k,(n,a,b,ro) in enumerate(MT):
    w_=q-k*math.tau/7; x,y=.75*math.cos(w_),.75*math.sin(w_); lathe_=blob('so',(x,y,.040),.135,dark,4,0); lathe_.scale=(1,1,.09); tube('sr',[(x+.145*math.cos(c*math.tau/28),y+.145*math.sin(c*math.tau/28),.035) for c in range(28)],.016,base,True)
    if MODE=='metals': blob('bd',(x,y,.09),.15,metal(n,tuple(c*.2 for c in a),a,b,ro,.35,9),5,.05)
if AWAKE:
    V=S['earth'][0]; G=S['earth'][3]; moss=surf('moss',[(.3,(.03,.085,.012)),(.7,(.19,.33,.05))],10,.9,bump=.6); cx,cy=SIGN['earth']; random.seed(3)
    clear=lambda x,y: math.hypot((x-cx)/.50,(y-cy)/.46)<1 or (abs(x+1.05)<.56 and abs(y+1.52)<.17)
    pts=[v for v,g in zip(V,G) if g>.35 or (fr((v[0],v[1],1),1.8)>.02 and not clear(v[0],v[1]) and R0+.05<math.hypot(v[0],v[1])<R1-.07)]
    VV=[];FF=[]
    for k in range(26000):
        p=Vector(random.choice(pts))+Vector([random.gauss(0,.012) for _ in range(3)]); a=random.random()*6.28; w=Vector((math.cos(a),math.sin(a),0))*.007; tip=p+Vector((random.gauss(0,.022)+.016*math.sin(PH+p.x*2.2+p.y),random.gauss(0,.022),random.uniform(.025,.075))); i=len(VV); VV+=[p-w,p+w,tip]; FF.append((i,i+1,i+2))
    mesh('gr',VV,FF,moss,False)
    for x,y,s in [(-.42,1.58,.36),(-1.80,.50,.33),(-.34,1.22,.24),(-1.86,.86,.20),(-.76,1.80,.18)]: vol('flame',(s,s,s*1.25),(x,y,Z0['fire']+s*.85),fl); point((x,y,.35),46*s,(1,.28,.05))
    spark=surf('spark',[(0,(1,.5,.1)),(1,(1,.5,.1))],emis=([(0,(1,.40,.06)),(1,(1,.5,.12))],1,14)); random.seed(5)
    for k in range(20):
        x,y=random.choice([(-.42,1.58),(-1.80,.50),(-.34,1.22)]); f=(random.random()+FR/NF)%1; blob('s',(x+random.gauss(0,.12)+.05*math.sin(PH+k),y+random.gauss(0,.08)-.35*f,.15+.5*f),.011*math.sin(math.pi*f)+.0005,spark,1,0)
    for x,y,s in [(.62,1.75,.42),(1.68,.68,.44),(1.70,1.05,.30),(.45,1.35,.28)]: wisps('m',(.8,.9,1),2.4,1.0,bias=1.8,top=(.4,-.5),rad=.5,sc=2.2,twist=2,dims=(s,s,s*.4),loc=(x,y,.18))
    # one soft flash of lightning each time round
    fl_=max(0,1-abs((FR if NF>1 else 7)-7)/3.2)**1.5
    if fl_>0:
        bolt=surf('bolt',[(0,(1,1,1)),(1,(1,1,1))],emis=([(0,(.45,.66,1)),(1,(.75,.88,1))],1,9*fl_)); random.seed(11)
        def lightning(p,q_,w_,wob,forks=2):
            p,q_=Vector(p),Vector(q_); P=[p+(q_-p)*k/9+Vector([random.gauss(0,wob)*(0<k<9) for _ in range(3)]) for k in range(10)]
            for a_,b_ in zip(P,P[1:]): tube('lt',[a_,b_],w_,bolt)
            for _ in range(forks): k=random.randint(3,6); lightning(P[k],P[k]+(q_-p)*.34+Vector([random.gauss(0,wob*4) for _ in range(3)]),w_*.55,wob*.6,0)
        lightning((1.92,.95,.30),(1.55,.30,.04),.007,.03); lightning((.66,1.80,.30),(.42,1.30,.04),.006,.025,1); point((1.8,.7,.5),14*fl_,(.5,.7,1))
    point((SIGN['fire'][0],SIGN['fire'][1],.45),30,(1,.17,.012)); point((SIGN['air'][0],SIGN['air'][1],.45),17,(.45,.72,1)); point((SIGN['water'][0],SIGN['water'][1],.45),34,(.02,.35,1)); point((-1.2,-1.2,.6),16,(.45,.9,.12))
w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; bg=next(n for n in w.node_tree.nodes if n.type=='BACKGROUND'); bg.inputs[0].default_value=(.10,.11,.13,1); bg.inputs[1].default_value=.6
light((-6,4,3.4),1.6,5,760,(1,.74,.48)); light((6,3,3.2),1.6,5,700,(.5,.68,1)); light((0,-6,7),4,3,330,(1,.93,.86),glossy=False)
cam=bpy.data.cameras.new('c'); cam.type='ORTHO'; cam.ortho_scale=5; co=link(bpy.data.objects.new('c',cam)); up=Vector((0,.5,math.sqrt(.75))); th=math.radians(30); co.location=Vector((0,-math.sin(th),math.cos(th)))*12-Vector((0,math.cos(th),math.sin(th)))*.125; co.rotation_euler=(th,0,0); sc.camera=co; cam.clip_end=100
exec(t[t.index('r=sc.render; r.engine'):])
