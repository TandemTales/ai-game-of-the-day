"""Lumen Pinnacle • clockwork moth topper. XY artwork coordinates match the front elevation."""
import sys
from pathlib import Path
from math import sin,cos,pi
sys.path.insert(0,str(Path(__file__).parent))
from atelier import Model, RESCUE_LIGHTS

m=Model('moth')
gold=m.material('Gilded edge','ffbe4c',.75,.245)
rim=m.material('Champagne','ffdf83',.71,.2)
shade=m.material('Aged brass','995018',.62,.29)
axis=m.material('Machine bronze','985e2b',.7,.29)
steel=m.material('Graphite','2c2740',.59,.32)
lapis=m.material('Deep lapis','152568',.33,.26)
indigo=m.material('Indigo enamel','192986',.34,.24)
midnight=m.material('Head','122249',.46,.17)
pink=m.material('Raspberry ruby','c90c65',.38,.17,.18)
rose=m.material('Ruby glint','ff75af',.26,.2,.3)
teal=m.material('Light pipe','20e9ff',.1,.18,.65)
facets=[m.material('Prism '+str(j),col,.39,.18,.18) for j,col in enumerate(
    ['158fa7','06b9cf','2ceffd','005278','00d4ef','c8ffff','076586','0bcede'])]


def depth(h):
    return 245-h


def plate(name,mat,outline,back,front,rim=0):
    # Taper the two faces for the raised rim without welding the plates.
    x=sum(p[0] for p in outline)/len(outline)
    y=sum(p[1] for p in outline)/len(outline)
    rows=[(back,.95),(back+1,1),(front-rim,1),(front,.96)] if rim else [(back,1),(front,1)]
    return m.loft(name,mat,[[(x+(px-x)*scale,d,depth(y+(py-y)*scale))
                             for px,py in outline] for d,scale in rows])


def oval(name,mat,x,y,d,w,h,thickness):
    m.oval(name,mat,[(x,d+t*thickness,depth(y),w*s,h*s) for t,s in
                    [(-1,.91),(-.86,.98),(-.68,1),(.69,1),(.88,.99),(1,.93)]],32)


def cabochon(x,y,d):
    oval('Tip bezel',rim,x,y,d,19,19,6)
    oval('Stone seat',steel,x,y,d+5,16,16,2.5)
    m.gem('Star ruby',pink,(x,d+7,depth(y)),(15.5,11,15.5),18)
    m.gem('Specular',rose,(x+4,d+17.5,depth(y)+6),(3.4,1.2,2.4),10)


# Petal outlines include the gentle curves and the short squared-off root.
wings=[
    ([(44,198),(105,162),(172,142),(281,124),(360,113),(381,112),(389,115),(393,124),
      (390,137),(370,157),(330,184),(305,199),(198,207),(58,221)],(367,134),(87,209)),
    ([(49,216),(145,207),(259,198),(345,193),(355,196),(363,200),(365,210),(361,223),
      (336,246),(302,265),(275,275),(53,260)],(340,217),(84,239)),
    ([(48,254),(121,249),(207,259),(273,272),(293,278),(304,283),(307,291),(301,300),(294,305),
      (261,319),(219,331),(184,338),(124,304),(61,269)],(275,295),(91,267))
]
for side in (-1,1):
    m.bone('Wing '+str(side),(side*65,0,depth(232)),[(frame,(0,side*lift,side*turn),(0,0,0))
        for frame,lift,turn in [(1,0,0),(10,-6,11),(22,4,-9),(34,-3,7),(45,1,-2),(49,0,0)]])
    for j,(shape,tip,base) in enumerate(wings):
        start=len(m.parts)
        dx=side
        centerX=sum(a for a,b in shape)/len(shape)
        centerY=sum(b for a,b in shape)/len(shape)
        def inset(point,f):
            x,y=point
            return (dx*(centerX+(x-centerX)*f),centerY+(y-centerY)*f)
        face=[inset(point,1) for point in shape]
        plate('Wing casting',shade,face,-11,7,2)
        plate('Filigree',gold,face,-12,11,3)
        for i,(a,b) in enumerate(zip(face,face[1:]+face[:1])):
            for sign in (-1,1):
                m.spindle('Rolled edge',rim,(a[0],12*sign,depth(a[1])),
                          (b[0],12*sign,depth(b[1])),3.7,8)
        inner=[inset(point,.89) for point in shape]
        plate('Lapis',lapis,inner,-13,12)
        plate('Blue enamel',indigo,[inset(point,.80) for point in shape],11,12.4)
        for sign in (-1,1):
            y=sign*13
            m.spindle('Inlay bezel',shade,(dx*base[0],y,depth(base[1])),
                      (dx*tip[0],y,depth(tip[1])),5,8)
            m.spindle('Ion thread',teal,(dx*base[0],y+sign*3,depth(base[1])),
                      (dx*tip[0],y+sign*3,depth(tip[1])),3.2,8)
            if sign==1:
                cabochon(dx*tip[0],tip[1],17)
            else:
                oval('Bezel',gold,dx*tip[0],tip[1],-17,19,19,5)
                m.gem('Rear stud',pink,(dx*tip[0],-22,depth(tip[1])),(14,9,14),16)
        for k in range(3):
            y=188+j*27+k*8
            end=162-8*k-7*j
            outline=[(64,y+16),(end,y-15+j*12),(end-17,y-1+j*10),(62,y+22)]
            plate('Shoulder scallop',rim,[(side*x,h) for x,h in outline],14,22,2)
        # Keep rolled edges behind the adjacent overlapping feather.
        for part in m.parts[start:]:
            for v in part.data.vertices:
                v.co.y+=(1-j)*6
    # Teeth and the recessed wheel are separate so they can rotate behind the hinge.
    gearX=side*131
    m.bone('Gear '+str(side),(gearX,-22,depth(235)),[(1,(0,0,0),(0,0,0)),
        (25,(0,side*72,0),(0,0,0)),(49,(0,0,0),(0,0,0))])
    oval('Gear rim',gold,gearX,235,-23,50,50,7)
    oval('Wheel recess',axis,gearX,235,-30,37,37,2)
    for tooth in range(30):
        angle=tooth*pi/15
        plate('Tooth',gold,[(gearX+cos(angle+t)*r,235+sin(angle+t)*r)
                            for r,t in [(49,-.07),(55,-.06),(55,.06),(49,.07)]],-28,-18)
    for bar in range(6):
        a=bar*pi/3
        m.spindle('Spoke',gold,(gearX,-32,10),(gearX+35*cos(a),-32,10+35*sin(a)),4,8)
    oval('Axle',rim,gearX,235,-34,17,17,6)
    m.spindle('Flathead',axis,(gearX-7,-40,4),(gearX+7,-40,16),1.8,8)
    m.active='Root'
    m.box('Half hinge',gold,(side*83,-28,14),(51,21,117),7)
    for k in range(3):
        m.spindle('Hinge barrel',rim,(side*94,-38,-48+42*k),(side*94,-38,-9+42*k),14,20)
    for h in (191,279):
        oval('Flat head',shade,side*71,h,-42,7,7,3)
    # Rolled antennae taper into a spiral.
    points=[(16,96),(24,80),(37,63),(55,50),(74,45),(91,47),(102,57),
            (107,71),(103,82),(96,88),(85,90),(77,86),(73,79),(75,73),(81,73)]
    for k,((x,y),(u,v)) in enumerate(zip(points,points[1:])):
        m.spindle('Antenna',gold,(side*x,3,depth(y)),(side*u,3,depth(v)),4.7,10)
        m.gem('Curl',rim,(side*u,3,depth(v)),(5.7 if k==13 else 4.7,4.7,4.7),8)

m.active='Root'
for j in range(3):
    w=30-j*9
    plate('Tail vane',gold,[(-w*.6,325),(w*.6,325),(w,379+j*22),(0,400+22*j),
                             (-w,379+j*22)],-6+j*4,3+j*6,2)
m.gem('Blue-black crown',midnight,(0,6,depth(110)),(29,23,26),22)
oval('Head ring',gold,0,110,2,30,27,6)
oval('Central hull',gold,0,231,1,82,117,22)
oval('Backplate',gold,0,237,-20,78,116,8)
for x,h in [(0,135),(0,339),(50,166),(-50,166),(50,306),(-50,306)]:
    oval('Screw',shade,x,h,-29,10,10,3)
    oval('Screw head',rim,x,h,-32,7,7,2)
    m.spindle('Slot',steel,(x-4,-35,depth(h)-4),(x+4,-35,depth(h)+4),1.3,6)

diamond=[(0,116),(76,207),(0,343),(-76,207)]
plate('Diamond bezel',rim,diamond,18,39,5)
plate('Undercut',shade,[(x*.95,218+(y-218)*.95) for x,y in diamond],28,42)
m.bone('Prism',(0,37,depth(215)),[(1,(0,0,0),(0,0,0)),(25,(0,0,0),(0,5,0)),(49,(0,0,0),(0,0,0))])
outline=[(0,125),(36,165),(70,207),(40,258),(0,331),(-40,258),(-70,207),(-36,165)]
for i,((x,h),(u,v)) in enumerate(zip(outline,outline[1:]+outline[:1])):
    a,b=(x,39,depth(h)),(u,39,depth(v))
    c,d=(x*.58,68,depth(217+(h-217)*.63)),(u*.58,68,depth(217+(v-217)*.63))
    origin=(0,85,depth(207))
    for j,face in enumerate([[a,b,c],[b,c,d],[c,d,origin]]):
        m.mesh('Cut crystal',facets[(i*3+j)%8],face,[(0,2,1) if j==1 else (0,1,2)])
m.rig()
m.studio(890,'--render' in sys.argv,beauty=(-.56,1,.22),lights=RESCUE_LIGHTS)
m.export('lumen-pinnacle/assets/art',bake_ao=28)
