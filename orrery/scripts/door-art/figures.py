"""Traces the eight figures that head the other units of the Path, from scans of the 1909 Rider-Waite cards (public domain).

  python3 figures.py SCANS NAME    NAME: RWS_Tarot_00_Fool, _08_Strength, _10_Wheel_of_Fortune, _12_Hanged_Man, _17_Star,
                                   _18_Moon, _21_World (each with RWS_Tarot in front), or Cups13

Works as trace.py does, on whole figures: `see` pairs the card's printed colours with ours, `keep` and `cut` outline what
stays, and `put` corrects a colour in one place. Each is saved in colour (-s) and in plain gold line (-l), which a unit
shows until its lessons are done.
"""
import sys,numpy as np,cv2
from PIL import Image
from scipy import ndimage as nd
import trace_cards as T
K,G,smooth,poly=T.K,T.G,T.smooth,T.poly
R=lambda x0,y0,x1,y1:[(x0,y0),(x1,y0),(x1,y1),(x0,y1)]
SKY=((118,190,205),0); YEL=((236,212,95),0)
def star8(line,kk,x,y,r,k,s=.41,wd=4.6):
    P=[]
    for i in range(16):
        a=np.pi*i/8-np.pi/2; q=r*(s if i%2 else (1 if i%4==0 else .93)); P.append((x+q*np.cos(a),y+q*np.sin(a)))
    P=np.int32(np.round(np.array(P)*K*16)); f=np.zeros(kk.shape,np.uint8); cv2.fillPoly(f,[P],1,cv2.LINE_8,4); kk[f>0]=k; l=np.zeros(kk.shape,np.uint8); cv2.polylines(l,[P],True,255,int(wd*K),cv2.LINE_AA,4); np.maximum(line,G(l,1.2)/255,out=line)
def starry(line,kk,keep,H,W):   # the card's eight stars, set in a ring with the great one in the middle
    line[:]=0; kk[:]=0; keep[:]=True; star8(line,kk,540,700,330,3)
    for i in range(7): a=2*np.pi*i/7-np.pi/2; star8(line,kk,540+395*np.cos(a),700+(500 if i else 520)*np.sin(a),104,1,.40,3.8)
    return line,kk,keep
def moon(line,kk,keep,H,W):   # the numeral stands over the top rays: the lower rays, turned over, take their place. The drops are filled.
    cx,cy,r=587,397,241; yy,xx=np.mgrid[0:H,0:W]/K; m=(abs(xx-cx)<175)&(yy<cy)&((xx-cx)**2+(yy-cy)**2>r*r)&(abs(xx-cx)<(cy-yy)*.62); f=2*cy*K-np.arange(H); ok=(f>=0)&(f<H); q=np.zeros_like(line); q[ok]=line[f[ok]]; z=np.zeros_like(kk); z[ok]=kk[f[ok]]; line[m]=q[m]; kk[m]=z[m]; keep[m&(yy>14)]=True
    lb,_=nd.label((line>.3)|(kk>0)); big_=lb[int(cy*K),int((cx-r+2)*K)-4:int((cx-r+2)*K)+8].max(); gone=m&(lb!=big_); line[gone]=0; kk[gone]=0
    low=(yy>560)&((xx-cx)**2+(yy-cy)**2>250**2); hole=nd.binary_fill_holes(line>.4); lb,_=nd.label(hole&low); a=np.bincount(lb.ravel()); s=(a>300)&(a<9000); s[0]=False; kk[s[lb]&(kk==0)]=3
    return line,kk,keep
def world(line,kk,keep,H,W):   # the wreath's top half, turned over to close the ring clear of the four creatures; a gold star within
    c=862*K; n=min(c,H-c); line[c:c+n]=line[c-n:c][::-1]; kk[c:c+n]=kk[c-n:c][::-1]; keep[c:c+n]=keep[c-n:c][::-1]; o=np.zeros((H,W),bool)|poly((H,W),INN[:-1]+[(208,1000),(290,1350),(430,1440),(528,1398),(630,1430),(790,1335),(890,1000)]); line[o]=0; kk[o]=0; star8(line,kk,546,862,265,3); keep|=(np.hypot(*(np.mgrid[0:H,0:W]/K-np.array((862,546))[:,None,None]))<285); return line,kk,keep
def wheel(line,kk,keep,H,W):   # sky caught round the sphinx is let go, and the rim is drawn whole where a creature gripped it
    yy,xx=np.mgrid[0:H,0:W]/K; r=np.hypot(xx-535,yy-931); sp=poly((H,W),SPH)&(r>352); lb,_=nd.label((line<.35)&(r>352)); a=np.bincount(lb.ravel()); b=np.bincount(lb[sp],minlength=len(a)); sky=(b<a*.93); kk[sp&sky[lb]&(lb>0)]=0
    for p,k in ((Z([(303,262),(350,254),(380,274),(392,306),(390,342),(345,338),(300,335),(298,300)]),5),(Z([(338,196),(384,82),(393,87),(347,202)]),1)): kk[poly((H,W),p)&(line<.6)&(r>352)]=k
    bite=(r>288)&(xx>655)&(yy>1130)&(yy<1290)&(r<352); bite&=~((xx<745)&(r<318)); line[bite]=0; line[(r>336)&(r<=358)]=0; kk[(r<350)]=3; ring=np.clip(1-abs(r-346)/7+.5,0,1); line[:]=np.maximum(line,np.where(r<356,ring,0)); return line,kk,keep
def lemn(line,kk,keep,H,W):
    m=poly((H,W),[(95,290),(290,290),(294,345),(250,395),(170,450),(95,450)]); kk[m]=0; kk[m&(line>.45)]=3; line[m]=0; return line,kk,keep
OUT=[(76,862),(76,750),(84,645),(107,480),(150,370),(205,285),(280,210),(385,164),(455,145),(505,138),(528,124),(555,138),(595,146),(690,154),(795,202),(872,270),(934,362),(980,508),(1002,672),(1010,862)]
INN=[(890,862),(888,765),(886,615),(848,490),(782,388),(710,322),(630,292),(555,292),(528,326),(508,292),(437,284),(358,314),(287,382),(235,470),(211,588),(203,720),(206,862)]
Z=lambda p:[(x*1.66+40,y*1.66+40) for x,y in p]
DISC=[(535+356*np.cos(a),931+356*np.sin(a)) for a in np.linspace(0,6.283,90)]
NEMES=Z([(237,165),(245,112),(290,105),(330,118),(337,180),(330,212),(306,205),(308,150),(290,135),(262,145),(262,205),(240,190)])
SPH=Z([(234,165),(243,110),(290,103),(332,116),(339,186),(363,110),(384,78),(396,86),(347,200),(374,218),(375,247),(352,250),(387,273),(397,308),(410,299),(434,313),(440,345),(420,360),(395,350),(330,345),(215,350),(162,342),(162,334),(178,320),(210,316),(258,316),(270,300),(256,287),(258,260),(254,220)])
FIG={
 'RWS_Tarot_17_Star':dict(name='star',win=(55,37,970),see=[SKY],keep=[R(0,0,1,1)],more=starry,hug=0),
 'RWS_Tarot_18_Moon':dict(name='moon',win=(147,-118,880),see=[SKY,((236,216,90),3),((176,155,148),0)],keep=[R(190,50,980,905)],cut=[R(150,640,214,1000),R(893,600,1000,1000),[(190,880),(980,880),(980,1000),(190,1000)]],more=moon,hug=0),
 'RWS_Tarot_21_World':dict(name='world',win=(-27,95,1150),see=[SKY,((150,175,80),4),((205,40,35),9),((196,178,172),0),((215,130,70),0),((236,200,90),0)],keep=[OUT+INN],more=world,hug=15),
 'RWS_Tarot_00_Fool':dict(name='fool',win=(60,190,970),see=[YEL,((205,45,38),9),((226,135,95),8),((236,228,216),1),((125,160,85),4),((110,175,185),4),((176,146,92),10)],pal={10:((232,214,186),(178,142,112))},
   keep=[R(78,205,900,960),R(880,470,1030,900),[(330,900),(740,900),(740,1010),(640,1040),(430,1045),(330,1010)],[(425,1000),(550,1000),(552,1190),(566,1200),(566,1310),(574,1385),(560,1398),(500,1410),(440,1438),(432,1430),(470,1390),(497,1345),(500,1300),(480,1270),(466,1240),(474,1215),(436,1110)],[(535,1000),(640,1000),(660,1055),(705,1120),(730,1118),(745,1155),(815,1250),(780,1302),(745,1284),(738,1262),(730,1235),(712,1215),(688,1212),(670,1210),(545,1110)]],
   cut=[[(862,284),(900,200),(1060,200),(1060,450),(912,450),(906,350),(890,322),(888,300)],[(600,190),(764,190),(748,236),(690,262),(600,262)],R(740,190,780,214),R(845,180,1060,238),R(60,195,92,470)],
   put=[([(350,560),(420,500),(610,500),(740,590),(800,620),(800,700),(770,790),(830,850),(790,870),(720,800),(660,690),(645,640),(590,690),(562,770),(640,870),(730,960),(700,985),(560,1035),(430,1025),(350,985),(370,860),(400,760),(330,640)],(0,),3),([(466,1215),(570,1200),(580,1400),(430,1440)],None,3),([(700,1125),(730,1118),(745,1155),(815,1250),(780,1302),(745,1284),(712,1215),(690,1205)],None,3)],hug=0),
 'RWS_Tarot_08_Strength':dict(name='strength',win=(72,283,1000),see=[YEL,((208,40,34),9),((226,120,72),8),((238,228,218),1),((186,168,164),1),((105,140,85),4),((110,170,195),0)],pal={9:((226,92,58),(146,34,34)),1:((250,240,228),(196,178,186))},
   keep=[[(95,290),(300,290),(360,360),(420,490),(530,490),(700,690),(770,900),(765,1050),(810,990),(900,960),(985,1000),(1015,1230),(1036,1262),(1036,1470),(1010,1562),(850,1562),(830,1500),(790,1552),(700,1556),(640,1585),(530,1606),(440,1606),(310,1592),(285,1550),(240,1530),(300,1420),(325,1330),(318,1290),(280,1290),(280,1050),(250,980),(250,700),(130,560),(130,455),(95,455)]],
   put=[(R(200,1300,1040,1620),(4,),0),(R(700,1000,1040,1620),(1,),0),([(580,960),(1040,960),(1040,1620),(300,1620),(300,1400),(560,1100)],(8,),9),(R(330,1080,640,1620),(8,3),9)],more=lemn,hug=19),
 'RWS_Tarot_12_Hanged_Man':dict(name='hanged',win=(-16,92,1130),see=[((196,180,170),0),((205,125,75),6),((120,140,70),4),((214,40,35),9),((130,188,202),5),((238,165,125),8),((238,216,105),3),((188,165,85),3)],
   keep=[R(62,95,1030,560),R(200,560,820,1500),R(330,1480,720,1600),R(420,1500,600,1640)],cut=[R(430,30,625,140),R(62,560,90,600)],put=[(R(330,1290,480,1580),(6,),3),(R(590,1290,720,1580),(6,),3)],fade=[(1,60,130),(1,1036,965),(0,1596,1500)],hug=19),
 'RWS_Tarot_10_Wheel_of_Fortune':dict(name='wheel',win=(105,155,860),see=[SKY,((226,130,55),3),((236,212,90),0),((196,178,172),0),((240,232,222),0)],keep=[SPH,DISC],put=[(SPH,(0,),5),(R(436,214,602,410),(0,),5),(SPH,(3,),5),(DISC,None,3),(NEMES,(5,),1)],pal={5:((176,206,240),(92,130,190))},more=wheel,hug=21),
 'Cups13':dict(name='queen',win=(150,205,960),see=[((160,196,202),0),((192,168,162),10),((184,118,116),10),((236,205,85),3),((236,160,60),8),((236,230,222),1),((205,45,40),9)],pal={10:((206,190,214),(126,104,150)),1:((250,242,232),(172,184,214))},
   keep=[Z([(112,300),(180,262),(212,262),(290,340),(296,480),(278,515),(272,550),(158,550),(155,510),(125,460),(105,400)]),Z([(278,552),(268,515),(258,320),(275,240),(286,170),(340,122),(430,103),(520,118),(578,165),(602,220),(604,305),(586,310),(586,880),(150,880),(122,700),(124,640),(145,610),(275,560)])],
   put=[(Z([(150,612),(280,560),(300,500),(320,420),(440,370),(486,400),(486,520),(430,620),(420,700),(390,740),(385,880),(130,880),(124,650)]),(0,10),1),(Z([(105,262),(297,262),(297,480),(262,512),(160,512),(100,480)]),(10,1,8),3),(Z([(152,510),(272,505),(276,552),(152,552)]),(10,3,1),8),(Z([(300,306),(420,306),(424,372),(398,352),(385,336),(300,342)]),(10,1),3)],fade=[(0,1470,1310)],hug=21),
}
def ink(big,thin=(58,104)):
    v=G(big.max(2),1.6); line=1-smooth(v,*thin); lab,_=nd.label(line>.5,np.ones((3,3))); a=np.bincount(lab.ravel()); ok=a>110; ok[0]=False
    line=line*cv2.dilate(ok[lab].astype(np.uint8),np.ones((7,7))); return smooth(G(line,2.0),.40,.76)
def figure(n):
    c=FIG[n]; big=cv2.resize(cv2.imread(f'{T.SCANS}/{n}.jpg'),None,fx=K,fy=K,interpolation=cv2.INTER_CUBIC); H,W=big.shape[:2]; z=T.areas(n,c.get('gap',7)); L=z['L']; line=ink(big)
    free=L>0; w=G(free,4)+1e-4; av=np.stack([G(big[...,2-i]*free,4)/w for i in range(3)],2)
    P=np.array([p for p,_ in c['see']],np.float32); to=np.array([k for _,k in c['see']],np.uint8)
    d=np.stack([((av-p)**2).sum(2) for p in P],2).argmin(2).astype(np.uint8); d=cv2.medianBlur(cv2.medianBlur(d,21),21); kk=to[d]
    # an area closed on every side takes one colour, whichever most of it has
    cnt=np.stack([np.bincount(L[kk==k],minlength=len(z['area'])) for k in range(16)],1); top=cnt.argmax(1); share=cnt.max(1)/np.maximum(cnt.sum(1),1); whole=(share>.6)&(z['area']<c.get('whole',4e5)); whole[0]=False; kk=np.where(whole[L],top[L],kk)
    idx=nd.distance_transform_edt(~free,return_distances=False,return_indices=True); kk=kk[idx[0],idx[1]].astype(np.uint8)
    keep=np.zeros((H,W),bool)
    for p in c['keep']: keep|=poly((H,W),p)
    for p in c.get('cut',[]): keep&=~poly((H,W),p)
    for p,frm,k in c.get('put',[]):
        m=poly((H,W),p); kk[m&(np.isin(kk,frm) if frm else True)]=k
    for p in c.get('wipe',[]): line[poly((H,W),p)]=0
    if 'more' in c: line,kk,keep=c['more'](line,kk,keep,H,W)
    return c,big,line,kk,keep
def colour(c,line,kk,keep):
    H,W=line.shape; pal={**T.PAL,8:((246,200,164),(196,124,92)),9:((208,56,54),(120,22,36)),2:((224,226,238),(142,147,176)),**c.get('pal',{})}
    wall=G(line>.5,1); sh=G(np.roll(wall,(-14,-12),(0,1)),13); hi=G(np.roll(wall,(12,10),(0,1)),9); yy,xx=np.mgrid[0:H,0:W].astype(np.float32); rgb=np.zeros((H,W,3),np.float32); fill=np.zeros((H,W),np.float32)
    kk=np.where(keep,kk,0)
    for k,(lo,hi2) in pal.items():
        m=kk==k
        if not m.any(): continue
        ys=np.where(m.any(1))[0]; t=np.clip((yy-ys[0])/max(1,ys[-1]-ys[0]),0,1)*.45+np.clip(sh*1.15,0,.85)-hi*.12
        if k==3: t=t+.16*np.sin(xx/26+yy/70)
        t=np.clip(t,0,1)[...,None]; rgb=np.where(m[...,None],np.array(lo,np.float32)*(1-t)+np.array(hi2,np.float32)*t,rgb); fill[m]=1
    fill=smooth(G(fill,1.5),.25,.75); body=cv2.dilate((fill>.5).astype(np.uint8),np.ones((c.get('hug',21),)*2))>0; line=np.where(keep&body,line,0) if c.get('hug',21) else np.where(keep,line,0)
    INK=np.array((38,24,40),np.float32); al=np.maximum(fill,line); w=G(fill,3)[...,None]; spread=np.stack([G(rgb[...,i]*fill,3) for i in range(3)],2)/np.maximum(w,1e-3); base=np.where((fill[...,None]<.98)&(w>.03),spread,np.where(fill[...,None]>.02,rgb,INK))
    lb,k=nd.label(al>.2); ar=np.bincount(lb.ravel()); bad=ar<c.get('dust',1500); bad[0]=False; al=np.where(bad[lb],0,al)
    col=base*(1-line[...,None])+INK*line[...,None]; ring=np.clip(smooth(G(cv2.dilate((al>.5).astype(np.uint8),np.ones((7,7))),1.4),.3,.7)-al,0,1); A=np.clip(al+ring*.85,0,1); col=(col*al[...,None]+np.array((236,196,112),np.float32)*(ring*.85)[...,None])/np.maximum(A,1e-3)[...,None]
    edge=np.clip(cv2.dilate((al>.5).astype(np.uint8),np.ones((5,5))).astype(np.float32)-cv2.erode((al>.5).astype(np.uint8),np.ones((5,5))),0,1); la=np.maximum(np.where(al>0,line,0),smooth(G(edge,1.2),.3,.8))
    if 'fade' in c:
        for ax,a,b in c['fade']: q=np.mgrid[0:H,0:W][ax].astype(np.float32)/K; m=smooth(q,a,b) if a<b else 1-smooth(q,b,a); A=A*m; la=la*m
    return col,A,la
def run(n):
    c,big,line,kk,keep=figure(n); col,A,la=colour(c,line,kk,keep); x0,y0,w=c['win']; H,W=A.shape
    box=lambda im:cv2.warpAffine(im,np.float32([[1,0,-x0*K],[0,1,-y0*K]]),(int(w*K),int(w*K*4/3)))
    def out(rgb,al,wd): q=cv2.resize(box(np.dstack([rgb*al[...,None],al*255]).astype(np.float32)),(wd,wd*4//3),interpolation=cv2.INTER_AREA); aa=q[...,3:]/255; q[...,:3]/=np.maximum(aa,1e-3); return Image.fromarray(np.clip(q,0,255).astype(np.uint8),'RGBA')
    out(col,A,396).save(T.OUT/f'{c["name"]}-s.webp',quality=88,alpha_quality=92,method=6)
    out(np.broadcast_to(np.array((244,208,128),np.float32),(H,W,3)),la,396).save(T.OUT/f'{c["name"]}-l.webp',quality=60,alpha_quality=80,method=6)
if __name__=='__main__': run(sys.argv[2])
