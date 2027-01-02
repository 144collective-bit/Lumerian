import sys; sys.path.insert(0,'.'); from hermes import *
mar=marble(); g=metal("gold",(1,.66,.26),.2)
if sys.argv[1]!="bare": hermes(mar,g)
L={"full":((3.2,-15,5.2),(0,0,4.2),45),"face":((-1.6,-5.2,7.9),(0,.5,7.4),55),"side":((11,-9,5.5),(0,0,4.1),45),"feet":((-2,-7,2.4),(0,-.8,1.2),45)}[sys.argv[1]]
light("AREA",(-7,-9,11),1500,(1,.85,.7),3,at=(0,0,5)); light("AREA",(8,-3,6),500,(.5,.7,1),3,at=(0,0,5)); sky(s=.15,col=(.5,.6,.8)); cam(*L); render("hl_"+sys.argv[1],480,620,20,bloom=.02)
