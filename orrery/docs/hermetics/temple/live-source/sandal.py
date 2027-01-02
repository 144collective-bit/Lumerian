# the right tower's figure: a winged sandal, the sign of Hermes, drawn in line like the one on the left
import numpy as np; from PIL import Image,ImageDraw; from scipy.ndimage import distance_transform_edt as edt
a=np.array(Image.open("pylon_m.png"))>127; print(a.shape,edt(a).max()); H,W=a.shape
im=Image.fromarray((a*255).astype(np.uint8)); D=ImageDraw.Draw(im); D.rectangle([0,int(.165*H),W,int(.735*H)],fill=0)   # keep the sun above and the signs below
S=17
from scipy.interpolate import splprep,splev
def cur(P,closed=False,w=S):
    P=np.array(P,float); P=np.stack([.13+(P[:,0]-.10)*.86,.475+(P[:,1]-.70)*.68],-1); P=np.vstack([P,P[:1]]) if closed else P; t,_=splprep(P.T,s=0,per=closed,k=min(3,len(P)-1)); x,y=splev(np.linspace(0,1,260),t); q=[(X*W,Y*H) for X,Y in zip(x,y)]; D.line(q,fill=255,width=w,joint="curve"); [D.ellipse([X-w/2,Y-w/2,X+w/2,Y+w/2],fill=255) for X,Y in q[::3]]
# sole, foot, ankle (toes to the left, towards the door)
cur([(.10,.695),(.30,.705),(.52,.70),(.70,.705),(.745,.685),(.72,.668),(.52,.672),(.30,.678),(.12,.672)],True)
cur([(.13,.668),(.155,.640),(.24,.628),(.34,.604),(.43,.560),(.475,.50),(.49,.42)]); cur([(.71,.664),(.735,.625),(.70,.565),(.672,.50),(.67,.42)])
for A in([(.255,.672),(.25,.645),(.265,.622)],[(.31,.672),(.33,.640),(.35,.60)],[(.44,.671),(.45,.62),(.42,.565)],[(.35,.60),(.47,.622),(.60,.668)],[(.42,.565),(.56,.60),(.722,.602)],[(.475,.50),(.57,.522),(.672,.50)],[(.483,.462),(.575,.484),(.67,.462)],[(.49,.42),(.58,.437),(.67,.42)]): cur(A)
# wing sweeping up and back from the heel
import math
for i in range(7):
    k=i/6; L=.62-.06*i; t=math.radians(-82+13*i); x0,y0=.70+.004*i,.495+.012*i; ex,ey=x0+L*math.cos(t)*.72,y0+L*math.sin(t)*.54; nx,ny=-math.sin(t)*.040,math.cos(t)*.030
    if ex>.965: ex=.965
    cur([(x0,y0),((x0+ex)/2-nx,(y0+ey)/2-ny),(ex,ey),((x0+ex)/2+nx,(y0+ey)/2+ny)],True,13)
im.save("pylon2_m.png"); im.resize((384,512)).save("pm2.png"); Image.open("pylon_m.png").resize((384,512)).save("pm1.png")
