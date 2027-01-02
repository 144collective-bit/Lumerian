"""
Cuts the title pages' emblems out of the sharpened cards: the wand, cup, sword and pentacle from the four Aces
(the hand, the emblem and its cloud), and seven trump figures for the Major Arcana's montage (The Fool, The
Magician, The High Priestess, The Empress, Death, The Star and The Sun).

Where a card's sky is flat (the Aces' grey, the Fool's yellow, the Star's blue) it is keyed out: the sky joined
to a few seed points goes, the same colour inside the figure stays. Where the figure stands against a pattern
(The High Priestess's veil, The Empress's trees) a traced outline is snapped to the picture's edges with
GrabCut. Land below a figure and a cloud cut by the card's edge are faded away. Each cut-out gets a soft dark
halo so it stands off a bright scene.

    python3 scripts/lumerian/cut-emblems.py            # every emblem
    python3 scripts/lumerian/cut-emblems.py wand fool  # some
    python3 scripts/lumerian/cut-emblems.py --sheet out/emblems.jpg   # and a sheet to look at

Writes content/lumerian/shared/emblems/<name>.png. Needs numpy and opencv-python. The outlines are in each
card's own measure (0 to 1 across and down), traced by eye.
"""
import sys, os, numpy as np, cv2
HERE=os.path.dirname(os.path.abspath(__file__))
CONTENT=os.path.join(HERE,'..','..','content','lumerian')
T=os.path.join(CONTENT,'tarot','')
OUT=os.path.join(CONTENT,'shared','emblems')

def bgmask(im, seeds, tol, gap=2):
    """Flat background joined to the seeds: the sky around a figure, not the same colour inside it."""
    h,w=im.shape[:2]
    lab=cv2.cvtColor(cv2.GaussianBlur(im,(0,0),1.2),cv2.COLOR_BGR2LAB).astype(np.float32)
    x,y=int(seeds[0][0]*w),int(seeds[0][1]*h)
    ref=np.median(lab[y-6:y+7,x-6:x+7].reshape(-1,3),axis=0)
    d=np.sqrt((((lab-ref)*np.array([0.6,1,1]))**2).sum(-1))
    bg=(d<tol).astype(np.uint8)
    er=cv2.erode(bg,np.ones((2*gap+1,2*gap+1),np.uint8))
    n,lbl=cv2.connectedComponents(er,connectivity=4)
    ids={lbl[int(sy*h),int(sx*w)] for sx,sy in seeds}-{0}
    comp=np.isin(lbl,list(ids)).astype(np.uint8)
    return cv2.dilate(comp,np.ones((2*gap+5,2*gap+5),np.uint8))&(d<tol*1.35).astype(np.uint8), d

def poly(shape, pts, feather):
    h,w=shape[:2]; m=np.zeros((h,w),np.uint8)
    cv2.fillPoly(m,[np.array([[int(x*w),int(y*h)] for x,y in pts],np.int32)],255)
    return cv2.GaussianBlur(m,(0,0),feather).astype(np.float32)/255 if feather else m.astype(np.float32)/255

def ramp(shape, top=None, bottom=None, left=None, right=None):
    """Fades at the card's edges: each (from, to) in the card's own measure, 1 at `to`."""
    h,w=shape[:2]; a=np.ones((h,w),np.float32); ys=np.arange(h)[:,None]/h; xs=np.arange(w)[None,:]/w
    def r(v,f,t): return np.clip((v-f)/(t-f),0,1)
    if top: a*=r(ys,*top)
    if bottom: a*=r(ys,*bottom)
    if left: a*=r(xs,*left)
    if right: a*=r(xs,*right)
    return a

def grab(im, pts, iters=4, inner=14, outer=18):
    """Snap a rough outline to the picture's own edges."""
    h,w=im.shape[:2]; p=(poly(im.shape,pts,0)>0.5).astype(np.uint8)
    m=np.full((h,w),cv2.GC_BGD,np.uint8)
    m[cv2.dilate(p,np.ones((outer,outer),np.uint8))>0]=cv2.GC_PR_BGD
    m[p>0]=cv2.GC_PR_FGD
    m[cv2.erode(p,np.ones((inner,inner),np.uint8))>0]=cv2.GC_FGD
    cv2.grabCut(im,m,None,np.zeros((1,65)),np.zeros((1,65)),iters,cv2.GC_INIT_WITH_MASK)
    a=((m==cv2.GC_FGD)|(m==cv2.GC_PR_FGD)).astype(np.uint8)
    a=cv2.morphologyEx(a,cv2.MORPH_OPEN,np.ones((5,5),np.uint8)); a=cv2.morphologyEx(a,cv2.MORPH_CLOSE,np.ones((9,9),np.uint8))
    return cv2.GaussianBlur(a.astype(np.float32),(0,0),1.2)

CUTS={}
def cut(name):
    def deco(f): CUTS[name]=f; return f
    return deco
def card(slug): return cv2.imread(os.path.join(T,slug,'card-hd.jpg'))
def sky(im, seeds, tol=14, choke=0):
    rem,_=bgmask(im,seeds,tol)
    if choke: rem=cv2.dilate(rem,np.ones((2*choke+1,2*choke+1),np.uint8))
    return cv2.GaussianBlur(1-rem.astype(np.float32),(0,0),0.8)

# ---- the Aces: the grey sky keyed out, the land below faded away, the cloud faded at the card's edge ----
@cut('wand')
def _():
    im=card('wands-01'); a=sky(im,[(0.08,0.1),(0.5,0.1),(0.9,0.1),(0.1,0.5),(0.6,0.2),(0.85,0.76),(0.3,0.75),(0.9,0.74),(0.8,0.78),(0.92,0.77),(0.7,0.79),(0.5,0.79)])
    a*=ramp(im.shape,bottom=(0.812,0.79),right=(0.975,0.88))*(1-poly(im.shape,[(0,0.68),(0.27,0.68),(0.30,0.80),(0.30,1),(0,1)],5))
    return im,a
CUP_SKY=[(0.08,0.1),(0.9,0.1),(0.1,0.5),(0.5,0.6),(0.1,0.75),(0.63,0.68),(0.345,0.6),(0.62,0.75),(0.92,0.72),(0.9,0.76),(0.94,0.68)]
@cut('cup')
def _():
    im=card('cups-01'); a=sky(im,CUP_SKY)
    a*=ramp(im.shape,bottom=(0.80,0.74),right=(0.975,0.83),top=(0.014,0.075))
    return im,a
@cut('cup-large')
def _():
    """The cup for its own title page, 130 mm tall, where the straight edges of the card's cut show: the cloud and the dove
    melt away on a curve, sooner at their corners than in their middle."""
    im=card('cups-01'); h,w=im.shape[:2]; ys,xs=np.mgrid[0:h,0:w]; X,Y=xs/w,ys/h
    s=lambda v: (lambda c: c*c*(3-2*c))(np.clip(v,0,1))
    a=sky(im,CUP_SKY)
    a*=s((0.955-0.10*np.clip(((Y-0.47)/0.24)**2,0,1.5)-X)/0.17)*s((Y-0.018-0.03*np.clip(((X-0.5)/0.17)**2,0,1.5))/0.075)*s((0.80-Y)/0.075)
    return im,a
SWORD_SKY=[(0.08,0.1),(0.9,0.1),(0.9,0.5),(0.1,0.3),(0.5,0.8),(0.1,0.8),(0.06,0.78),(0.05,0.72),(0.08,0.75)]
@cut('sword')
def _():
    im=card('swords-01'); a=sky(im,SWORD_SKY)
    a*=ramp(im.shape,bottom=(0.84,0.81),left=(0.03,0.16))
    return im,a
@cut('sword-large')
def _():
    """The sword for its own title page, 130 mm tall: the cloud melts away on a curve, as the cup's does."""
    im=card('swords-01'); h,w=im.shape[:2]; ys,xs=np.mgrid[0:h,0:w]; X,Y=xs/w,ys/h
    s=lambda v: (lambda c: c*c*(3-2*c))(np.clip(v,0,1))
    a=sky(im,SWORD_SKY)
    a*=ramp(im.shape,bottom=(0.84,0.81))*s((X-0.045-0.13*np.clip(np.abs((Y-0.60)/0.235)**2.2,0,1.3))/0.17)
    return im,a
def pentacle():
    im=card('pentacles-01'); a=sky(im,[(0.5,0.05),(0.9,0.1),(0.9,0.6),(0.1,0.1),(0.2,0.65),(0.5,0.62)])
    # a stray yellow mark on the sky, touching the disc
    a*=1-poly(im.shape,[(0.42,0.17),(0.49,0.17),(0.492,0.199),(0.480,0.2085),(0.466,0.216),(0.452,0.223),(0.42,0.235)],2)
    return im,a
@cut('pentacle')
def _():
    im,a=pentacle(); a*=ramp(im.shape,bottom=(0.67,0.645),left=(0.03,0.16))
    return im,a
@cut('pentacle-large')
def _():
    """The pentacle for its own title page: the cloud melts away on a curve, as the cup's and the sword's do."""
    im,a=pentacle(); h,w=im.shape[:2]; ys,xs=np.mgrid[0:h,0:w]; X,Y=xs/w,ys/h
    s=lambda v: (lambda c: c*c*(3-2*c))(np.clip(v,0,1))
    a*=ramp(im.shape,bottom=(0.67,0.645),right=(0.962,0.95))*s((X-0.035-0.13*np.clip(np.abs((Y-0.425)/0.225)**2.2,0,1.3))/0.17)
    return im,a

# ---- the spreads chapter: a hand of three cards, one from each of its layouts
@cut('hand-of-cards')
def _():
    """Three whole cards fanned out: the Ace of Wands, The Star and the Page of Cups."""
    H,Wd=2600,3000; im=np.zeros((H,Wd,3),np.float32); al=np.zeros((H,Wd),np.float32)
    for slug,turn in (('wands-01',-19),('cups-11',19),('major-17',0)):
        c=card(slug); h,w=c.shape[:2]; m=np.zeros((h,w),np.uint8); r=40
        for p,q in (((r,0),(w-r,h)),((0,r),(w,h-r))): cv2.rectangle(m,p,q,255,-1)
        for p in ((r,r),(w-r,r),(r,h-r),(w-r,h-r)): cv2.circle(m,p,r,255,-1)
        # each card turns about a point under the middle of the fan
        M=cv2.getRotationMatrix2D((w/2,h*1.5),-turn,0.88); M[:,2]+=[Wd/2-w/2, 60]
        pic=cv2.warpAffine(c,M,(Wd,H),flags=cv2.INTER_AREA).astype(np.float32); a=cv2.warpAffine(m,M,(Wd,H),flags=cv2.INTER_LINEAR).astype(np.float32)/255
        shade=cv2.GaussianBlur(a,(0,0),26)*0.55; im*=(1-shade*(1-a))[...,None]
        im=im*(1-a[...,None])+pic*a[...,None]; al=np.maximum(al,a)
    return np.clip(im,0,255).astype(np.uint8),al
# ---- seven trumps: sky keyed where it is flat, a traced outline elsewhere ----
@cut('fool')
def _():
    im=card('major-00'); a=sky(im,[(0.3,0.1),(0.1,0.3),(0.9,0.5),(0.6,0.55),(0.1,0.6),(0.75,0.2),(0.9,0.3),(0.5,0.62)],16,1)
    body=[(0.0,0.30),(0.20,0.24),(0.36,0.15),(0.44,0.105),(0.60,0.10),(0.66,0.085),(0.78,0.10),(0.81,0.17),(0.78,0.235),(0.66,0.235),(0.62,0.19),(0.64,0.26),
          (0.82,0.24),(0.97,0.25),(0.99,0.46),(0.72,0.50),(0.68,0.56),(0.70,0.645),(0.80,0.655),(0.83,0.635),(0.88,0.635),(0.92,0.66),(0.985,0.72),(0.985,0.85),(0.90,0.875),(0.70,0.85),(0.40,0.82),(0.34,0.79),(0.34,0.70),(0.36,0.57),(0.28,0.55),(0.12,0.45),(0.0,0.42)]
    a*=poly(im.shape,body,4)*ramp(im.shape,bottom=(0.86,0.79),left=(0.012,0.03))
    return im,a
@cut('fool-large')
def _():
    """The Fool for the last page, where he stands alone: on the card's own ledge, with his dog and his whole bundle, and
    none of the card's sky or mountains. The ledge's foot and the card's right edge melt into the cliff painted there."""
    im=card('major-00'); h,w=im.shape[:2]; P=lambda *q,f=1.5: poly(im.shape,[(x/1089,y/1914) for x,y in q],f)
    at=lambda *q: [(x/1089,y/1914) for x,y in q]
    a=sky(im,at((300,200),(100,600),(980,900),(650,1000),(100,1100),(700,480),(560,1230),(430,1230),(235,625),(300,585),(670,310),(690,400)),16,2)
    who=P((0,765),(0,690),(55,672),(380,478),(478,425),(462,372),(505,300),(560,282),(600,262),(690,240),(755,186),(800,184),(850,203),(878,258),(896,300),(903,392),(868,424),(765,440),(728,392),
          (668,420),(655,478),(590,492),(740,560),(800,590),(862,592),(915,500),(950,456),(1030,456),(1045,590),(1000,640),(905,690),(890,790),(1012,845),(1005,890),(880,905),(740,870),(640,790),(600,830),
          (690,925),(730,985),(712,1038),(615,1068),(640,1110),(700,1158),(735,1172),(745,1215),(828,1310),(800,1335),(765,1352),(775,1402),(700,1402),(718,1330),(680,1262),(668,1235),(690,1262),(560,1160),(530,1138),
          (530,1215),(552,1245),(548,1430),(440,1500),(410,1495),(470,1430),(470,1320),(450,1290),(440,1180),(405,1070),(300,1040),(325,905),(195,800),(200,755),(140,785))
    dog=P((698,1312),(718,1302),(790,1340),(846,1362),(872,1290),(856,1246),(868,1216),(915,1230),(945,1262),(968,1290),(948,1308),(944,1342),(988,1402),(996,1372),(1020,1356),(1064,1372),(1064,1480),(1034,1486),(1040,1632),(940,1610),(930,1500),(735,1450),(800,1400),(780,1360),f=1)
    land=P((138,1440),(150,1396),(182,1368),(262,1366),(312,1392),(352,1436),(430,1448),(556,1420),(600,1428),(690,1402),(770,1382),(850,1420),(930,1400),(945,1338),(1000,1306),(1064,1296),
           (1064,1760),(425,1760),(418,1712),(360,1684),(300,1655),(262,1612),(192,1592),(206,1532),(165,1488),f=1)
    # the sky seen through gaps: under the staff, and round the feather and the bundle
    _,far=bgmask(im,at((300,200)),16); px=im.astype(np.float32); b,r,low=px[...,0],px[...,2],px.min(-1)
    gaps=np.maximum(P((120,705),(380,512),(412,545),(335,572),(300,612),(262,650),(160,695),f=0),P((560,300),(600,255),(760,180),(910,190),(910,445),(740,445),(715,395),(655,365),f=0))
    gaps=np.maximum(gaps,P((518,1128),(560,1150),(580,1240),(540,1250),f=0))
    soft=lambda m,g=3: cv2.GaussianBlur(cv2.dilate(m.astype(np.uint8),np.ones((g,g),np.uint8)).astype(np.float32),(0,0),0.9)
    a*=1-soft((far<26)&(gaps>0.5))
    # the mountains' blue, and their snow over the ledge
    below=np.arange(h)[:,None]>1195; blue=soft((b-r>12)&(low>95)&below); snow=soft((low>165)&below&(P((120,1340),(600,1340),(600,1440),(120,1480),f=0)>0.5)&~(P((432,1300),(556,1300),(556,1500),(400,1500),f=0)>0.5),5)
    a*=1-blue; land*=(1-blue)*(1-snow); dog*=1-blue
    ys,xs=np.mgrid[0:h,0:w].astype(np.float32); s=lambda v:(lambda c:c*c*(3-2*c))(np.clip(v,0,1))
    foot=s((1752-ys)/120)*s((1060-xs)/150)
    return im,np.maximum(np.maximum(a*who,dog*s((1066-xs)/48)),land*foot)
@cut('magician')
def _():
    im=card('major-01'); a=sky(im,[(0.1,0.5),(0.8,0.35),(0.35,0.2),(0.9,0.6),(0.1,0.3),(0.6,0.14)],16,1)
    # round the wand's tip, clear of the roses over it
    body=[(0.136,0.062),(0.150,0.0405),(0.164,0.0405),(0.181,0.062),(0.186,0.10),(0.215,0.115),(0.84,0.125),(0.84,0.36),(0.97,0.42),(0.97,0.63),(0.74,0.66),(0.72,0.80),(0.40,0.76),(0.03,0.76),(0.03,0.43),(0.10,0.28),(0.130,0.10)]
    a*=1-poly(im.shape,[(0.11,0.02),(0.20,0.02),(0.20,0.061),(0.177,0.061),(0.1605,0.0432),(0.1535,0.0432),(0.139,0.061),(0.11,0.061)],1.2)
    a*=poly(im.shape,body,4)*ramp(im.shape,bottom=(0.76,0.68),left=(0.03,0.08))
    return im,a
@cut('death')
def _():
    im=card('major-13'); a=sky(im,[(0.1,0.1),(0.1,0.3),(0.93,0.30),(0.3,0.05),(0.3,0.2)],12)
    body=[(0.02,0.07),(0.385,0.07),(0.385,0.012),(0.875,0.012),(0.875,0.255),(0.80,0.27),(0.825,0.33),(0.825,0.445),(0.77,0.455),(0.725,0.50),(0.70,0.58),(0.70,0.74),(0.60,0.80),(0.02,0.80)]
    a*=poly(im.shape,body,3)*ramp(im.shape,bottom=(0.75,0.63),left=(0.02,0.07))
    return im,a
# The card hides three points of its stars: the big star's under its number, and two of a small star's behind the
# tree. They are drawn in, each running on from its own lines, so the stars stand whole without what hid them.
BIG_TIP=[(0.5035,0.0610),(0.5165,0.0255),(0.5185,0.0255),(0.5317,0.0610)]
STAR_TIPS=[(0.77,0.283),(0.795,0.283),(0.822,0.3015),(0.822,0.306),(0.7945,0.3305),(0.8535,0.3395),(0.7945,0.3505),(0.8205,0.3755),(0.8205,0.379),(0.77,0.379)]
def mend_stars(im):
    h,w=im.shape[:2]; P=lambda pts: np.array([[int(x*w*8),int(y*h*8)] for x,y in pts],np.int32); ink=(66,50,38)
    def point(pts,fill):
        cv2.fillPoly(im,[P(pts)],fill,cv2.LINE_AA,3); cv2.polylines(im,[P(pts)],False,ink,4,cv2.LINE_AA,3)
    px=lambda x,y: tuple(int(v) for v in np.median(im[int(y*h)-5:int(y*h)+6,int(x*w)-5:int(x*w)+6].reshape(-1,3),axis=0))
    point([(0.5068,0.0600),(0.5175,0.0285),(0.5284,0.0600)],px(0.5175,0.066))
    white=px(0.755,0.335)
    point([(0.7915,0.3520),(0.8150,0.3780),(0.8040,0.3765)],white)
    point([(0.7915,0.3325),(0.8490,0.3395),(0.7915,0.3490)],white)
@cut('star')
def _():
    im=card('major-17'); mend_stars(im); a=sky(im,[(0.22,0.24),(0.05,0.03),(0.1,0.47),(0.5,0.34),(0.93,0.14),(0.6,0.36),(0.45,0.33),(0.5,0.5),(0.47,0.52),(0.52,0.49),(0.55,0.5)],16,1)
    stars=[(0.02,0.046),(0.98,0.046),(0.98,0.255),(0.85,0.255),(0.85,0.375),(0.25,0.375),(0.25,0.47),(0.16,0.505),(0.10,0.505),(0.02,0.46)]
    body=[(0.283,0.397),(0.318,0.366),(0.40,0.352),(0.473,0.358),(0.545,0.354),(0.64,0.362),(0.73,0.383),(0.805,0.42),(0.868,0.455),(0.91,0.462),(0.98,0.50),(0.975,0.53),(0.92,0.54),(0.85,0.52),(0.82,0.50),(0.815,0.537),(0.805,0.575),(0.79,0.598),(0.91,0.617),(0.976,0.628),(0.91,0.645),(0.76,0.664),(0.70,0.703),(0.652,0.696),
          (0.50,0.732),(0.345,0.735),(0.345,0.722),(0.43,0.692),(0.385,0.60),(0.368,0.555),(0.295,0.612),(0.275,0.625),(0.24,0.655),(0.195,0.655),(0.132,0.617),(0.175,0.58),(0.225,0.605),(0.268,0.575),(0.34,0.50),(0.385,0.445),(0.36,0.437),(0.332,0.423)]
    hole=[(0.45,0.581),(0.636,0.56),(0.647,0.687),(0.60,0.70),(0.515,0.712),(0.478,0.661)]
    a*=1-poly(im.shape,[(0.77,0.283),(0.84,0.27),(0.99,0.256),(0.99,0.45),(0.84,0.39),(0.80,0.379)],0)*(1-poly(im.shape,STAR_TIPS,1.2))
    a*=1-poly(im.shape,[(0.40,0),(0.64,0),(0.64,0.0600),(0.40,0.0600)],0)*(1-poly(im.shape,BIG_TIP,1.2))
    stars[2:4]=[(0.98,0.251),(0.90,0.251),(0.8735,0.2815),(0.845,0.251),(0.85,0.30),(0.87,0.30),(0.87,0.382),(0.80,0.379),(0.79,0.375)]
    a*=np.maximum(np.maximum(poly(im.shape,stars,3),poly(im.shape,BIG_TIP,1.2)),np.clip(poly(im.shape,body,2)-poly(im.shape,hole,2),0,1))
    return im,a
@cut('priestess')
def _():
    im=card('major-02')
    body=[(0.36,0.195),(0.44,0.215),(0.50,0.185),(0.56,0.215),(0.64,0.195),(0.63,0.24),(0.58,0.27),(0.60,0.33),(0.68,0.38),(0.71,0.50),(0.72,0.62),(0.76,0.70),(0.83,0.75),(0.84,0.88),(0.70,0.91),(0.20,0.91),(0.22,0.80),(0.27,0.70),(0.25,0.60),(0.27,0.48),(0.31,0.38),(0.40,0.33),(0.42,0.27),(0.37,0.24)]
    a=grab(im,body)*ramp(im.shape,bottom=(0.91,0.84))
    return im,a
@cut('empress')
def _():
    im=card('major-03')
    body=[(0.21,0.10),(0.30,0.10),(0.33,0.16),(0.36,0.10),(0.46,0.08),(0.58,0.11),(0.60,0.20),(0.57,0.27),(0.68,0.33),(0.74,0.42),(0.88,0.47),(0.92,0.55),(0.90,0.70),(0.93,0.78),(0.80,0.82),(0.40,0.80),(0.30,0.79),(0.08,0.72),(0.02,0.60),(0.03,0.32),(0.12,0.27),(0.20,0.30),(0.24,0.25),(0.26,0.16)]
    a=grab(im,body)*sky(im,[(0.1,0.06),(0.85,0.04),(0.42,0.04),(0.62,0.1),(0.33,0.2),(0.2,0.2)],16,1)*ramp(im.shape,bottom=(0.82,0.74),left=(0.02,0.05))
    return im,a
@cut('sun')
def _():
    im=card('major-19'); h,w=im.shape[:2]
    # the sun and its rays out to a ring, the blue between the rays keyed out
    ys,xs=np.mgrid[0:h,0:w]; r=np.hypot(xs-0.485*w,ys-0.205*h)/w
    disc=np.clip((0.46-r)/0.07,0,1)
    hsv=cv2.cvtColor(cv2.GaussianBlur(im,(0,0),1),cv2.COLOR_BGR2HSV); blue=((hsv[...,0]>85)&(hsv[...,0]<125)&(hsv[...,1]>40)).astype(np.float32)
    grey=((hsv[...,1]<40)&(hsv[...,2]>120)&(hsv[...,2]<215)).astype(np.float32)
    rays=disc*(1-cv2.GaussianBlur(np.maximum(blue,grey*(r>0.25)),(0,0),0.8))*ramp(im.shape,top=(0.012,0.03),left=(0.02,0.05),right=(0.98,0.95))*np.clip((0.47-ys/h)/0.05,0,1)
    body=[(0.86,0.09),(0.97,0.20),(0.97,0.55),(0.99,0.70),(0.92,0.90),(0.20,0.90),(0.22,0.80),(0.33,0.72),(0.12,0.70),(0.10,0.66),(0.30,0.62),(0.36,0.55),(0.38,0.50),(0.46,0.47),(0.52,0.40),(0.60,0.42),(0.66,0.47),(0.70,0.40),(0.78,0.30),(0.82,0.18)]
    rider=grab(im,body)*ramp(im.shape,bottom=(0.90,0.80),right=(0.985,0.95))
    return im,np.maximum(rays,rider)

SPECK={'fool-large':4000,'pentacle':12000,'pentacle-large':12000,'sword':700,'sword-large':700}
def save(name, out=OUT):
    im,a=CUTS[name](); a=np.clip(a,0,1); a[a<0.02]=0
    a*=ramp(a.shape,top=(0.014,0.024),left=(0.022,0.035),right=(0.978,0.965)); a[a<0.02]=0; h,w=a.shape
    # dust: small islands of the picture left on the keyed sky
    n,lbl,st,_=cv2.connectedComponentsWithStats((a>0.3).astype(np.uint8),connectivity=8)
    big=[i for i in range(1,n) if st[i,cv2.CC_STAT_AREA]>=SPECK.get(name,350)]
    small=np.isin(lbl,[i for i in range(1,n) if i not in big])
    a[cv2.dilate(small.astype(np.uint8),np.ones((7,7),np.uint8))>0]=0
    # and the faint haze the key leaves far from the picture; a fade at the card's edge is near it, and stays
    a*=cv2.GaussianBlur(cv2.dilate(np.isin(lbl,big).astype(np.uint8),np.ones((91,91),np.uint8)).astype(np.float32),(0,0),6)
    ys,xs=np.where(a>0.05); y0,y1,x0,x1=ys.min(),ys.max()+1,xs.min(),xs.max()+1
    rgba=np.dstack([im,(a*255).astype(np.uint8)])[y0:y1,x0:x1]
    # a soft dark halo under the figure, so it stands off a bright scene and off the figure behind it
    pad=36; rgba=cv2.copyMakeBorder(rgba,pad,pad,pad,pad,cv2.BORDER_CONSTANT,value=(0,0,0,0)).astype(np.float32)
    fa=rgba[...,3]/255; halo=np.clip(cv2.GaussianBlur(fa,(0,0),13)*1.25,0,1)*0.62
    oa=fa+halo*(1-fa); rgb=rgba[...,:3]*(fa/np.maximum(oa,1e-6))[...,None]
    rgba=np.dstack([rgb,oa*255]).astype(np.uint8)
    cv2.imwrite(f'{out}/{name}.png',rgba,[cv2.IMWRITE_PNG_COMPRESSION,9])
    return rgba
if __name__=='__main__':
    args=sys.argv[1:]; sheet=None
    if '--sheet' in args: i=args.index('--sheet'); sheet=args[i+1]; del args[i:i+2]
    os.makedirs(OUT,exist_ok=True); tiles=[]
    for n in args or list(CUTS):
        rgba=save(n); print(f'{n}: {rgba.shape[1]} x {rgba.shape[0]}')
        if sheet:
            f=rgba.astype(np.float32); a=f[...,3:]/255; sc=700/f.shape[0]; bg=np.zeros_like(f[...,:3]); bg[...]=(90,40,60)
            tiles.append(cv2.resize((f[...,:3]*a+bg*(1-a)).astype(np.uint8),(int(f.shape[1]*sc),700),interpolation=cv2.INTER_AREA))
    if sheet: cv2.imwrite(sheet,np.hstack(tiles),[cv2.IMWRITE_JPEG_QUALITY,88])
