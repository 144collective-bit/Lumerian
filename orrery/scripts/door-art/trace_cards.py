"""Traces the pictures on the Tarot page's doors from scans of the 1909 Rider-Waite cards (public domain).

  python3 trace_cards.py SCANS NAME      NAME: RWS_Tarot_01_Magician, Wands01, Cups01, Swords01 or Pents01

SCANS is a folder holding NAME.jpg, the scan of that name on Wikimedia Commons (about 1108 by 1920; places below are
measured in its pixels). The ink is lifted and smoothed, the areas it encloses are found and coloured afresh, the
landscape and border are left out, and the result is written to public/doors in two sizes.
Needs numpy, scipy, opencv-python-headless and pillow.
"""
import sys,numpy as np,cv2
from pathlib import Path
from PIL import Image
from scipy import ndimage as nd
K=2
SCANS,OUT=sys.argv[1],Path(__file__).resolve().parents[2]/'public'/'doors'
def areas(n,r=7):
    """The ink, and every area it encloses with its middle colour. Small gaps in a line are closed first."""
    big=cv2.resize(cv2.imread(f'{SCANS}/{n}.jpg'),None,fx=K,fy=K,interpolation=cv2.INTER_CUBIC); b=cv2.GaussianBlur(big,(0,0),2.0)
    ink=(b.max(2)<92).astype(np.uint8)
    lab,c=nd.label(ink,np.ones((3,3))); a=np.bincount(lab.ravel()); keep=a>90; keep[0]=False; ink=keep[lab].astype(np.uint8)
    k=cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(2*r+1,2*r+1)); solid=cv2.morphologyEx(ink,cv2.MORPH_CLOSE,k)
    L,c=nd.label(solid==0); area=np.bincount(L.ravel()); soft=cv2.GaussianBlur(big,(0,0),5)
    idx=np.arange(1,c+1); med=np.stack([nd.mean(soft[...,j],L,idx) for j in range(3)],1)
    return dict(L=L.astype(np.int32),med=med,area=area)
G=lambda a,s:cv2.GaussianBlur(a.astype(np.float32),(0,0),s)
def smooth(x,a,b): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
IVORY=((250,240,224),(214,190,178)); GOLD=((255,228,150),(206,142,48)); STEEL=((236,243,255),(142,170,214)); BLUE=((150,196,236),(74,124,186)); WOOD=((206,104,62),(134,52,30)); LEAF=((150,190,104),(74,120,62)); RED=((214,70,62),(140,28,34))
STREAM=[(386,290,1340),(433,440,1340),(739,440,1340),(625,1040,1340),(703,1040,1340),(625,640,836),(703,625,844),(409,822,1078)]
# the lines of the hand and the cup's foot that the streams cover on the card, drawn in by hand (points, width), and the
# skin that lies under them
BEHIND=[([(364,886),(378,898),(396,914),(410,924),(428,937),(440,942)],7),([(364,907),(376,911),(388,908)],6),([(364,965),(378,974),(396,985),(412,996),(432,1007),(446,1015),(456,1021)],6),([(364,989),(376,996),(396,1008),(412,1019),(430,1032),(446,1045),(456,1050)],6),
 ([(364,1009),(378,1018),(396,1031),(412,1042),(430,1053),(446,1061),(456,1066)],7),([(458,852),(440,855),(424,861),(414,870),(412,884),(417,896),(428,903),(442,905),(458,905)],7),([(458,917),(444,922),(436,928)],6),([(458,930),(446,936),(439,943),(446,951),(458,957)],6),
 ([(600,834),(612,841),(628,846),(646,848)],7),([(680,850),(703,852),(728,853),(744,856),(762,860)],7),([(716,929),(727,937),(734,950),(733,962),(727,969),(716,968)],8),([(440,1058),(456,1066),(476,1072),(505,1076),(540,1075),(590,1069),(640,1063),(690,1057),(728,1055),(762,1057)],7)]
UNDER=[[(364,887),(378,898),(400,918),(418,931),(418,900),(411,885),(413,870),(422,862),(456,854),(456,925),(440,943),(456,957),(456,1066),(432,1055),(409,1041),(364,1010)],[(735,858),(760,861),(760,1056),(720,1055),(720,972),(735,966)]]
OPEN=[(364,840),(414,840),(411,866),(408,885),(413,900),(414,924),(398,911),(378,893),(364,881)]   # the gap above the thumb
CARD={
 'Pents01':dict(name='pentacles',win=(40, 160, 960),cloud=((232,234,214),(158,164,132)),cpoly=[(40,380),(425,380),(425,1225),(40,1225)],cut=[[(0,0),(1109,0),(1109,300),(0,300)],[(0,0),(60,0),(60,1920),(0,1920)],[(1030,0),(1109,0),(1109,1920),(1030,1920)],[(0,1235),(1109,1235),(1109,1920),(0,1920)]],tint=[],fill=[],force=[([(560,830),(790,830),(790,1000),(560,1000)],1,('gold','none','grey','cloud')),([(290,680),(970,680),(970,1040),(420,1040)],1,('none',))],fade=[(60,235)],hand=[(290,660),(980,660),(980,1040),(290,1040)]),
 'RWS_Tarot_01_Magician':dict(name='major',win=(25, 90, 900),cloud=IVORY,cpoly=[(0,0),(1,0),(1,1)],keep=[(176,112),(208,112),(214,150),(225,225),(262,255),(330,430),(392,430),(392,335),(612,335),(612,560),(700,610),(800,830),(890,1000),(885,1060),(780,975),(762,1360),(48,1360),(48,1035),(150,1035),(150,840),(302,840),(290,600),(225,420),(172,415),(172,300),(150,290),(150,215)],cut=[],tint=[],fill=[],hand=None,fade=[(52,170)],pal={6:((198,112,78),(116,48,36)),5:((168,196,216),(84,114,148))}),
 'Wands01':dict(name='wands',win=(72, 52, 1095),cloud=((240,218,202),(178,136,126)),cpoly=[(500,540),(1032,540),(1032,1503),(500,1503)],cut=[[(0,0),(1106,0),(1106,48),(0,48)],[(0,0),(56,0),(56,1920),(0,1920)],[(1031,0),(1106,0),(1106,1920),(1031,1920)],[(0,1503),(1106,1503),(1106,1920),(0,1920)],[(0,1484),(553,1484),(553,1920),(0,1920)],[(772,1484),(1106,1484),(1106,1920),(772,1920)],[(684,812),(716,812),(716,868),(672,868)],[(0,1290),(335,1290),(335,1920),(0,1920)]],tint=[],fill=[],force=[([(290,880),(700,880),(700,1290),(290,1290)],1,('none',)),([(430,560),(530,560),(530,720),(430,720)],0,('cloud','white','none'))],hand=[(300,860),(790,860),(790,1300),(300,1300)]),
 'Swords01':dict(name='swords',win=(-31, 50, 1042),cloud=((222,225,240),(142,147,184)),cpoly=[(50,600),(385,600),(385,1412),(50,1412)],cut=[[(0,0),(1109,0),(1109,44),(0,44)],[(0,0),(58,0),(58,1920),(0,1920)],[(1036,0),(1109,0),(1109,1920),(1036,1920)],[(0,1440),(1109,1440),(1109,1920),(0,1920)]],tint=[([(285,90),(425,110),(440,330),(420,660),(285,660)],LEAF),([(664,80),(850,70),(850,740),(700,740),(690,240)],LEAF)],fill=[(620,850,720,935,17)],force=[([(460,900),(640,900),(640,1100),(460,1100)],5,('none','white','grey')),([(180,1090),(740,1090),(740,1350),(180,1350)],1,('none',)),([(440,90),(640,90),(640,960),(440,960)],7,('white',))],pal={5:((206,222,246),(112,140,194)),7:((250,252,255),(196,208,232))},fade=[(58,225)],hand=[(180,1030),(730,1030),(730,1350),(180,1350)]),
 'Cups01':dict(name='cups',win=(90, 70, 1020),cloud=((224,232,245),(142,160,200)),cpoly=[(744,500),(1049,500),(1049,1340),(744,1340)],cut=[[(0,0),(1112,0),(1112,80),(0,80)],[(0,0),(54,0),(54,1920),(0,1920)],[(1040,0),(1112,0),(1112,1920),(1040,1920)],[(736,1065),(826,1065),(802,1071),(784,1085),(769,1108),(766,1135),(769,1157),(753,1171),(740,1200)],[(0,1340),(1112,1340),(1112,1920),(0,1920)]],tint=[],fill=[(355,82,700,346,26)],force=[([(170,800),(760,800),(760,1090),(170,1090)],1,('none','cloud')),([(742,1035),(800,1035),(800,1330),(742,1330)],0,('cloud',),30000)],wafer=(553,394,55),fade=[(1040,880)],hand=[(170,790),(930,790),(930,1090),(170,1090)]),
}
KN=['none','white','cloud','gold','leaf','blue','red','bright','skin','robe']
def poly(shape,p): m=np.zeros(shape,np.uint8); cv2.fillPoly(m,[np.array(p,np.int32)*K],1); return m>0
def cls(m):
    b,g,r=m
    if min(m)>186: return 'white'
    if r>g+45 and g<120: return 'red'
    if r>b+55 and g>b+40 and r>g: return 'gold'
    if g>r and g>b+20: return 'leaf'
    if b>r+12: return 'blue'
    return 'grey'
def build(n):
    c=CARD[n]; z=areas(n); L,med=z['L'],z['med']; im=cv2.imread(f'{SCANS}/{n}.jpg'); big=cv2.resize(im,None,fx=K,fy=K,interpolation=cv2.INTER_CUBIC); H,W=L.shape
    v=G(big.max(2),1.6); line=1-smooth(v,58,104)          # the ink, thinned
    lab,k=nd.label(line>.5,np.ones((3,3))); a=np.bincount(lab.ravel()); ok=a>110; ok[0]=False; near=cv2.dilate(ok[lab].astype(np.uint8),np.ones((7,7))); line*=near
    line=smooth(G(line,2.0),.40,.76)                      # and smoothed
    cut=np.zeros((H,W),bool)
    for p in c['cut']: cut|=poly((H,W),p)
    if 'wafer' in c:   # the old fountains are taken out, to be drawn again cleanly
        x,y,r=c['wafer']; yy,xx=np.mgrid[0:H,0:W]/K; disc=(xx-x)**2+(yy-y)**2<(r+7)**2; top=(yy>291)&(yy<446)&~disc&~((abs(xx-x)<20)&(yy<350)); low=np.zeros((H,W),bool)
        for sx,y0,y1 in STREAM: low|=(abs(xx-sx)<17)&(yy>y0)&(yy<y1)
        drops=((xx<372)|(xx>757)&(xx<815)|(xx>450)&(xx<690)&(yy>1062))&(yy>560)&~((yy>790)&(yy<1062))&~((xx>757)&(yy>1000)); gone=top|low|drops; line=np.where(gone,0,line)
        pen=np.zeros((H,W),np.uint8)
        for q,w in BEHIND: cv2.polylines(pen,[np.array(q,np.int32)*K],False,255,w*K,cv2.LINE_AA)
        line=np.maximum(line,smooth(G(pen/255.,2),.3,.7)); c['gone']=gone
    cp=poly((H,W),c['cpoly']); kinds=['none']; cen=nd.center_of_mass(np.ones_like(L),L,np.arange(1,len(med)+1)); area=z['area']
    for i,m in enumerate(med):
        q=cls(m); y,x=map(int,cen[i])
        if q=='grey' or (q=='white' and area[i+1]>1.1e6): q='cloud' if cp[y,x] and area[i+1]<4.2e5 else 'none'
        for p,k,frm,*mn in c.get('force',[]):
            if q in frm and area[i+1]>(mn or [0])[0] and area[i+1]<4.6e5 and cv2.pointPolygonTest(np.array(p,np.float32),(x/K,y/K),False)>=0: q=KN[k]; break
        kinds.append(q)
    idx=nd.distance_transform_edt(L==0,return_distances=False,return_indices=True); near=L[idx[0],idx[1]]
    kind=np.array([KN.index(k if k!='grey' else 'none') for k in kinds])[near]
    if 'wafer' in c:   # the bowl's left side is its right side turned over, as a stream covers it on the card
        for M in (line,kind): M[446*K:622*K,404*K:454*K]=M[446*K:622*K,(1140-454)*K:(1140-404)*K][:,::-1]
        for q in UNDER: kind[poly((H,W),q)]=1
        kind[poly((H,W),OPEN)]=0
    # a line next to open ground keeps to the figure's side: ground may not spread under the ink
    return c,line,kind,near,L,cut,big
PAL={1:IVORY,3:GOLD,4:LEAF,5:BLUE,6:WOOD}
def render(n):
    c,line,kind,near,L,cut,big=build(n); H,W=kind.shape
    if 'keep' in c:   # the Magician's colours are read point by point, because his robe runs into his sky
        free=(L>0); w=G(free,4)+1e-4; av=np.stack([G(big[...,2-i]*free,4)/w for i in range(3)],2); P=np.array([(232,212,70),(200,34,32),(238,230,218),(222,128,92),(160,66,50),(110,160,175),(120,160,80),(172,150,84)],np.float32); to=np.array([0,9,1,8,6,5,4,3])
        d=np.stack([((av-p)**2).sum(2) for p in P],2).argmin(2).astype(np.uint8); d=cv2.medianBlur(cv2.medianBlur(d,21),21); kk=to[d]
        idx=nd.distance_transform_edt(~free,return_distances=False,return_indices=True); kk=kk[idx[0],idx[1]]; inside=near!=(np.argmax(np.bincount(L[L>0].ravel())))
        yy,xx=np.mgrid[0:H,0:W]/K; gold=(d[idx[0],idx[1]]==0)&inside&((xx<305)&(yy>840)&(yy<1200)); kk[gold]=3; kk[(kk==4)]=0; kk[(yy>1185)&(yy<1250)&(xx<640)&((kk==3)|(kk==0))]=3; kk[(kk==8)&(yy>1060)]=6; kk[(kk==6)&(yy<1070)]=np.where(xx[(kk==6)&(yy<1070)]>240,9,8)
        face=((xx-500)/62)**2+((yy-560)/95)**2<1; kk[face&(yy>500)&(kk!=1)]=8; arm=poly((H,W),[(160,225),(215,215),(275,330),(262,400),(228,380),(205,300),(165,290)])|poly((H,W),[(775,880),(890,990),(880,1050),(800,1020),(765,930)]); kk[arm&(kk!=0)&(kk!=1)]=8
        P2=lambda p:poly((H,W),p); chal=P2([(166,872),(180,856),(232,850),(288,856),(303,872),(272,945),(266,980),(270,992),(256,1005),(262,1100),(290,1168),(280,1178),(240,1182),(195,1174),(192,1165),(222,1100),(224,1005),(206,995),(206,980),(196,940)]); disc=((xx-130)/88)**2+((yy-1096)/50)**2<1; staff=P2([(40,1200),(632,1200),(640,1246),(40,1246)])
        ok=chal|disc|staff; kk[ok&(kk!=0)&~((yy>1186)&~staff)&~(staff&(kk==9))]=3; kk[chal|disc&~chal]=3; kk[(kk==3)&~ok]=0
        k0=kk.copy(); tun=P2([(446,640),(476,652),(540,652),(560,600),(598,600),(600,1078),(446,1078)]); kk[tun&(kk!=8)&(kk!=9)]=1; kk[tun&(yy>915)&(yy<985)&(k0==5)]=5
        for p in ([(262,395),(278,374),(318,440),(350,492),(346,600),(322,590)],[(722,860),(762,856),(782,902),(786,930),(726,940)]): q=P2(p); kk[q&(kk!=9)&(kk!=8)]=1
        band=P2([(440,482),(556,482),(556,503),(440,503)]); hair=(((xx-498)/72)**2+((yy-500)/84)**2<1)&(yy<482); kk[band]=1; kk[hair]=0; line[hair]=np.maximum(line[hair],(cv2.morphologyEx((line>.5).astype(np.uint8),cv2.MORPH_CLOSE,np.ones((23,23)))[hair]>0)); kk[(kk==5)&(yy<900)]=1
        kk[(yy>1075)&(yy<1140)&(xx>262)&(xx<600)&((kk==0)|(kk==1))]=5; kk[P2([(604,1160),(748,1160),(748,1400),(604,1400)])]=9
        lem=(xx>385)&(xx<612)&(yy>335)&(yy<424); kk[lem]=0; kk[lem&(line>.45)]=3; c['bare']=lem
        kind[:]=kk; cut|=~poly((H,W),c['keep'])
    for x0,y0,x1,y1,r in c['fill']:
        s=np.s_[y0*K:y1*K,x0*K:x1*K]; m=(line[s]>.5).astype(np.uint8); k=cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(2*r+1,)*2); m=nd.binary_fill_holes(cv2.morphologyEx(cv2.copyMakeBorder(m,60,60,60,60,cv2.BORDER_CONSTANT),cv2.MORPH_CLOSE,k))[60:-60,60:-60]; lb,q=nd.label(m); m=lb==np.argmax(np.bincount(lb.ravel())[1:])+1; kind[s][m]=1 if r>20 else 3
    if 'wafer' in c: x,y,r=c['wafer']; q=np.zeros((H,W),np.uint8); cv2.circle(q,(x*K,y*K),r*K,1,-1); kind[c['gone']&((kind==5)|(kind==4)|(kind==1)&(np.mgrid[0:H,0:W][0]>286*K)&(np.mgrid[0:H,0:W][0]<446*K)|(kind==3)&(np.mgrid[0:H,0:W][0]<446*K))]=0; kind[(q>0)]=1; kind[(kind==5)|(kind==4)]=0
    wall=G(line>.5,1); sh=G(np.roll(wall,(-14,-12),(0,1)),13); hi=G(np.roll(wall,(12,10),(0,1)),9)
    yy,xx=np.mgrid[0:H,0:W].astype(np.float32); rgb=np.zeros((H,W,3),np.float32); fill=np.zeros((H,W),np.float32); PALN={**PAL,8:((246,200,164),(196,124,92)),9:((208,56,54),(120,22,36)),2:c['cloud'],**c.get('pal',{})}
    for k,(lo,hi2) in PALN.items():
        m=kind==k
        if not m.any(): continue
        ys=np.where(m.any(1))[0]; t=np.clip((yy-ys[0])/max(1,ys[-1]-ys[0]),0,1)*.45+np.clip(sh*1.15,0,.85)-hi*.12
        if k==3: t=t+.16*np.sin(xx/26+yy/70)
        t=np.clip(t,0,1)[...,None]; rgb=np.where(m[...,None],np.array(lo,np.float32)*(1-t)+np.array(hi2,np.float32)*t,rgb); fill[m]=1
    ops=np.ones((H,W),np.float32)
    for p,(lo,hi2) in c['tint']:
        m=poly((H,W),p)&((line>.4)|(kind==4)|(kind==0)&(near>0)&(G(line,3)>.45))&(cv2.dilate(np.isin(kind,(3,6,7)).astype(np.uint8),np.ones((9,9)))==0); t=np.clip(.25+G(line,5)*.6,0,1)[...,None]; rgb=np.where(m[...,None],np.array(lo,np.float32)*(1-t)+np.array(hi2,np.float32)*t,rgb); fill[m]=1; ops[poly((H,W),p)]=.62
    ops[(kind==6)]=.8
    if 'bare' in c: ops[c['bare']]=0
    fill=smooth(G(fill,1.5),.25,.75); near3=cv2.dilate(np.isin(kind,(3,6,7)).astype(np.uint8),np.ones((13,13)))>0; ops[near3]=1; INK=np.array((38,24,40),np.float32); la=line*ops; INK=np.broadcast_to(INK,(H,W,3)).copy()
    for p,_ in c['tint']: INK[poly((H,W),p)&~near3]=(22,52,36)
    # colour also lies under the ink, so lines never show the door through them
    if 'bare' in c: la[c['bare']]=0
    al=np.maximum(fill,line); base=np.where(fill[...,None]>.02,rgb,INK); w=G(fill,3)[...,None]; spread=np.stack([G(rgb[...,i]*fill,3) for i in range(3)],2)/np.maximum(w,1e-3); base=np.where((fill[...,None]<.98)&(w>.03),spread,base)
    col=base*(1-la[...,None])+INK*la[...,None]; al[cut]=0
    # a hair of gold round the whole
    ring=np.clip(smooth(G(cv2.dilate((al>.5).astype(np.uint8),np.ones((7,7))),1.4),.3,.7)-al,0,1); ring[cut]=0; gold=np.array((236,196,112),np.float32); A=np.clip(al+ring*.85,0,1); col=(col*al[...,None]+gold*(ring*.85)[...,None])/np.maximum(A,1e-3)[...,None]
    # fades where the card's own border cut the cloud
    for x0,x1 in c.get('fade',[]): A*=smooth(np.mgrid[0:H,0:W][1].astype(np.float32)/K,x0,x1) if x0<x1 else 1-smooth(np.mgrid[0:H,0:W][1].astype(np.float32)/K,x1,x0)
    # the fine light standing out all round the hand
    rays=np.zeros((H,W),np.uint8)
    if c['hand']:
     hm=((kind==1)&poly((H,W),c['hand'])); hm=nd.binary_fill_holes(cv2.morphologyEx(hm.astype(np.uint8),cv2.MORPH_CLOSE,np.ones((31,31)))); lb,_=nd.label(hm); hm=(lb==np.argmax(np.bincount(lb.ravel())[1:])+1); soft=G(hm,34); gy,gx=np.gradient(soft); cs,_=cv2.findContours((soft>.3).astype(np.uint8),cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE); q=max(cs,key=len)[:,0]
     solid=cv2.dilate((A>.3).astype(np.uint8),np.ones((9,9)))
     for i,(x,y) in enumerate(q[::30]):
        d=np.array((gx[y,x],gy[y,x])); d=-d/(np.hypot(*d)+1e-9); L0,L1=14,14+(66,38,52,38)[i%4]; a,b=np.array((x,y))+d*L0,np.array((x,y))+d*L1
        pts=[a+(b-a)*t for t in np.linspace(0,1,9)]
        if any(not(0<=p[0]<W and 0<=p[1]<H) or solid[int(p[1]),int(p[0])] for p in pts): continue
        n=np.array((-d[1],d[0]))*3.1; cv2.fillPoly(rays,[np.int32(np.round(np.array([a-n,a+n,b+n*.25,b-n*.25])*16))],255,cv2.LINE_AA,4)
    if 'keep' in c: A*=1-smooth(np.mgrid[0:H,0:W][0].astype(np.float32)/K,1130,1262)
    # what floats free of the figure goes on a layer of its own
    lb,k=nd.label(A>.2); ar=np.bincount(lb.ravel()); loose=np.zeros_like(A)
    small=[] if 'keep' in c else [i for i in range(1,k+1) if ar[i]<26000]
    lm=np.isin(lb,[i for i in small if ar[i]>1500]); dust=np.isin(lb,[i for i in small if ar[i]<=1500]); lm=cv2.dilate(lm.astype(np.uint8),np.ones((5,5)))>0; loose=np.where(lm,A,0); A=np.where(lm|dust,0,A)
    if 'wafer' in c:
        loose[:]=0; top=lambda x0,x1,yt:[(x0,462),(x0+(x1-x0)*.02,yt+70),(x0+(x1-x0)*.22,yt+14),(x0+(x1-x0)*.5,yt),(x0+(x1-x0)*.8,yt+16),(x1,yt+74)]
        def stream(x0,x1,yt,y0=None):
            P=top(x0,x1,yt)+[(x1+1.6*np.sin(y/37),y) for y in range(yt+130,1420,18)]; P=np.array(P,np.float32); t=np.arange(len(P)); q=np.linspace(0,len(P)-1,1600); from_=[nd.map_coordinates(nd.spline_filter1d(P[:,j].astype(float),3),[q],order=3,prefilter=False,mode='nearest') for j in (0,1)]; C=np.stack(from_,1)
            if y0: C=C[C[:,1]>y0]
            m=[]
            for wd,off in ((15.5,0),(9.5,0),(2.6,-1.8)):
                im=np.zeros((H,W),np.uint8); cv2.polylines(im,[np.int32(np.round((C+(off,0))*K*16))],False,255,int(round(wd*K)),cv2.LINE_AA,4); m.append(im/255.)
            c2=np.zeros((H,W,3),np.float32)+(38,24,40); c2=c2*(1-m[1][...,None])+np.array((134,186,232))*m[1][...,None]; c2=c2*(1-m[2][...,None])+np.array((232,246,255))*m[2][...,None]; a=m[0]*(1-smooth(np.mgrid[0:H,0:W][0].astype(np.float32)/K,1180,1400)); return c2,a
        over=lambda c1,a1,c0,a0:((c1*a1[...,None]+c0*(a0*(1-a1))[...,None])/np.maximum(a1+a0*(1-a1),1e-3)[...,None],a1+a0*(1-a1))
        for v in ((628,625,298,640),(660,703,300,None)):   # behind the cup and the hand
            c2,a2=stream(*v); col,A=over(col,A,c2,a2)
        for v in ((478,433,350,None),(455,386,298,None),(668,739,344,None)): c2,a2=stream(*v); col,A=over(c2,a2,col,A)
    whole=np.maximum(A,loose); m=(whole>.05).astype(np.uint8); edge=(cv2.dilate(m,np.ones((5,5)))-cv2.erode(m,np.ones((5,5)))).astype(np.float32); gold_line=np.maximum(np.where(whole>.1,line*np.minimum(1,whole),0),smooth(G(edge,1.2),.3,.8)*smooth(G(whole,6),.1,.55))
    x0,y0,w=c['win']; box=lambda im:cv2.warpAffine(im,np.float32([[1,0,-x0*K],[0,1,-y0*K]]),(int(w*K),int(w*K*4/3)))
    def save(name,rgb,al):
        for suf,wd in (('',720),('-s',396)):
            q=cv2.resize(box(np.dstack([rgb*al[...,None],al*255]).astype(np.float32)),(wd,wd*4//3),interpolation=cv2.INTER_AREA); aa=q[...,3:]/255; q[...,:3]/=np.maximum(aa,1e-3); Image.fromarray(np.clip(q,0,255).astype(np.uint8),'RGBA').save(OUT/f'{name}{suf}.webp',quality=88,alpha_quality=92,method=6)
    if c['hand']:   # the same in plain gold line, for a unit of the Path not yet finished
        q=cv2.resize(box((gold_line*255).astype(np.float32)),(396,528),interpolation=cv2.INTER_AREA); Image.fromarray(np.dstack([np.full((528,396,3),(244,208,128),np.uint8),np.clip(q,0,255).astype(np.uint8)]),'RGBA').save(OUT/f"{c['name']}-l.webp",quality=60,alpha_quality=80,method=6)
    r=rays/255.*.8*(1-A); A2=A+r; save(c['name'],(col*A[...,None]+np.array((255,238,206))*r[...,None])/np.maximum(A2,1e-3)[...,None],A2)
    if loose.max()>.5: save(c['name']+'-loose',col,loose)
    return col,A,loose,rays/255.
if __name__=='__main__': render(sys.argv[2])
