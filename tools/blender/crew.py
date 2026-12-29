"""Crimson Descent • survey crew. First frame is the reference A pose, then a rescue wave."""
from pathlib import Path
from math import sin,cos,pi
import sys
sys.path.insert(0, str(Path(__file__).parent))
from atelier import Model, RESCUE_LIGHTS

m=Model('crew')
ivory=m.material('Porcelain','fff0d6',.16,.3)
fabric=m.material('Suit fabric','f6debf',.05,.42)
orange=m.material('Sunflower','ffa414',.24,.28)
gold=m.material('Brass','edaa3c',.62,.22)
edge=m.material('Leather','8c5222',.16,.43)
seal=m.material('Seal','60371d',.42,.28)
glass=m.material('Visor','017f9e',.38,.15,.1)
lens=m.material('Receiver','0f94aa',.44,.2,.16)
spark=m.material('SOS','29f5fc',.24,.17,.96)
red=m.material('Vermilion','ec4121',.21,.32)
rubber=m.material('Rubber','3e3944',.16,.45)
beacon=m.material('Distress beacon','f72802',.18,.19,.46)

def z(h):
    return 432-h


def body(name,mat,rows,center=(0,0),sides=36):
    return m.lathe(name,mat,[(z(h),r) for h,r in rows],center,sides)


m.bone('Helmet',(0,0,z(449)),[(1,(0,0,0),(0,0,0)),(12,(4,6,-12),(0,0,5)),
                             (25,(0,0,0),(0,0,0)),(37,(3,-6,12),(0,0,4)),(49,(0,0,0),(0,0,0))])
# Helmet shell and inset visor. Their curved intersections match the side view.
m.gem('Helmet shell',ivory,(0,-33,z(302)),(180,151,177),48)
for j in range(3):
    h=[151,259,333][j]
    y=-34-150*(1-((302-h)/177)**2)**.5
    m.gem('Back stud',gold,(0,y,z(h)),(9,6,9),10)
m.loft('Helmet seam',edge,[[(2.5*cos(t*pi/4),-34-150*sin(a)+3*sin(t*pi/4),z(302-177*cos(a)))
                             for t in range(8)] for a in [j*pi/26 for j in range(1,26)]],smooth=True)
for side in (-1,1):
    m.spindle('Ear cap',gold,(side*150,0,z(310)),(side*193,0,z(310)),46,24)
    m.gem('Radio',lens,(side*190,0,z(310)),(16,34,35),20)
body('Crown gasket',seal,[(118,27),(120,40),(129,43),(140,33)],sides=24)
body('Antenna mount',gold,[(104,23),(105,32),(109,38),(122,40),(126,38),(126,27)],sides=24)
for j in range(8):
    m.gem('Crown screw',gold,(38*cos(j*pi/4),38*sin(j*pi/4),z(117)),(5,5,5),8)
body('Antenna',gold,[(62,12),(64,18),(72,19),(77,11),(96,12),(99,17),(109,17)],sides=20)
m.gem('Distress light',beacon,(0,0,z(43)),(23,23,24),16)


def port(name,mat,rows):
    m.oval(name,mat,[(0,d,z(308),w,h) for d,w,h in rows],sides=48)


port('Gasket',seal,[(42,160,149),(56,169,159),(72,167,155),(77,161,152)])
port('Brass rim',gold,[(55,165,155),(59,168,157),(64,168,156),(82,161,150),
                       (89,155,143),(91,149,138),(90,136,120)])
port('Visor seal',rubber,[(80,145,132),(93,143,131),(96,138,128),(96,129,120)])
port('Visor',glass,[(83,138,127),(97,138,124),(112,133,119),(132,123,110),
                     (147,111,99),(164,90,82),(178,63,57),(186,39,35),(190,19,17),(191,2,2)])
for j in range(12):
    a=j*pi/6
    m.gem('Visor screw',gold,(155*cos(a),87,z(308)+144*sin(a)),(9,8,9),10)
    m.gem('Visor washer',seal,(155*cos(a),84,z(308)+144*sin(a)),(10,6,10),10)

m.active='Root'
body('Collar',edge,[(437,74),(441,92),(458,99),(478,93),(484,70)])
body('Pressure suit',fabric,[(456,80),(460,94),(493,104),(548,108),(612,115),(641,113),
                            (665,99),(687,53),(696,16),(696,8)])
body('Belt',edge,[(596,96),(598,114),(602,117),(628,117),(632,112),(632,99)])
m.box('Belt buckle',gold,(0,115,z(616)),(76,22,54),8)
m.box('Buckle inlay',edge,(0,127,z(616)),(55,10,36),4)
m.box('Buckle face',orange,(0,133,z(616)),(47,8,28),3)
m.box('Gauge surround',gold,(0,110,z(536)),(111,37,72),29)
m.box('Gauge well',seal,(0,126,z(536)),(87,16,51),22)
m.box('Chest light',spark,(0,134,z(536)),(76,16,39),17)
for x in (-1,1):
    for y in (-1,1):
        m.gem('Gauge bolt',edge,(x*44,127,z(536)+y*18),(4,3,4),8)
m.box('Backpack seam',edge,(0,-115,z(545)),(174,76,206),31)
m.box('Rescue backpack',orange,(0,-131,z(545)),(164,74,198),33)
for j in range(3):
    m.box('Vent',seal,(0,-167,z(577+17*j)),(76,9,10),3)
m.spindle('Battery bezel',gold,(0,-156,z(522)),(0,-181,z(522)),39,24)
m.gem('Power lamp',lens,(0,-179,z(522)),(27,13,27),16)

for side in (-1,1):
    m.loft('Harness',edge,[[(side*(x+dx),y+dy,z(h)) for dx,dy in [(-10,-4),(10,-4),(10,4),(-10,4)]]
                           for x,y,h in [(91,40,458),(81,65,493),(79,79,528),(88,74,570),(103,57,606)]],bevel=4)
    m.gem('Belt rivet',gold,(side*58,102,z(615)),(8,8,8),10)
    m.box('Pack clip',gold,(side*79,-133,z(505)),(22,29,29),6)
    m.box('Pack clip',gold,(side*79,-133,z(586)),(22,29,29),6)
    swing = 103 if side>0 else 67
    # The glove arcs clear of the helmet, even at full extension.
    m.bone('Signal '+str(side),(side*104,0,z(503)),[(f,(0,-side*a,0),(0,0,0)) for f,a in
        [(1,0),(10,swing),(16,swing-21),(22,swing+1),(29,swing-21),(36,swing+1),(42,swing-19),(49,0)]])
    def point(u,forward=0):
        return (side*(104+u*.72),forward,z(504+u*.694))
    m.gem('Shoulder',orange,point(0),(51,52,49),20)
    m.spindle('Shoulder trim',gold,point(19),point(28),51,20)
    for u in (45,83):
        m.spindle('Padded sleeve',ivory,point(u-28),point(u+30),45,20)
    m.spindle('Cuff',gold,point(104),point(132),46,20)
    for j in range(6):
        a=j*pi/3
        x,y,h=point(118)
        m.gem('Cuff button',gold,(x+side*31*sin(a),45*cos(a),h+32*sin(a)),(6,6,6),8)
    m.spindle('Mitten',red,point(125),point(195),38,20)
    m.gem('Mitten end',red,point(191),(36,36,36),18)
    m.gem('Thumb',red,(side*209,29,z(624)),(17,21,22),12)

    m.bone('Boot '+str(side),(side*69,0,z(653)),[(f,(a*side,0,0),(0,0,0)) for f,a in
                                               [(1,0),(13,10),(25,0),(37,-10),(49,0)]])
    for j,h in enumerate([670,698,728]):
        m.gem('Leg padding',fabric,(side*(66+5*j),0,z(h)),(53,58,33),20)
    body('Boot cuff',red,[(744,39),(748,46),(753,48),(773,48),(777,45),(777,39)],(side*78,0),24)
    for j in range(8):
        m.gem('Boot snap',gold,(side*78+47*cos(j*pi/4),47*sin(j*pi/4),z(762)),(6,6,6),8)
    m.gem('Heel',red,(side*81,0,z(794)),(49,52,39),24)
    m.gem('Toe',red,(side*87,42,z(803)),(56,53,35),24)
    m.loft('Sole',rubber,[[(side*87+w*cos(t*pi/12),22+d*sin(t*pi/12),z(h)) for t in range(24)]
                for h,w,d in [(819,46,64),(820,56,76),(823,58,78),(839,58,78),(842,55,75),(842,45,64)]],smooth=True)
m.rig()
m.studio(1040,'--render' in sys.argv,beauty=(-.55,1,.12),lights=RESCUE_LIGHTS)
m.export('crimson-descent/assets',bake_ao=48)
