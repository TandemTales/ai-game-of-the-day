"""Crimson Descent • Aster rescue lander. Units follow the front elevation in the turnaround."""
from pathlib import Path
from math import sin, cos, pi
import sys
sys.path.insert(0, str(Path(__file__).parent))
from atelier import Model, RESCUE_LIGHTS

m = Model('lander')
body = m.material('Sunflower lacquer','ffad08',.16,.31)
brass = m.material('Brushed champagne','edaa40',.71,.26)
rivet = m.material('Raised fasteners','ffd064',.63,.22)
edge = m.material('Bronze trim','93521e',.55,.3)
liner = m.material('Rubber seal','382122',.23,.4)
red = m.material('Rescue red','ed3d16',.19,.31)
cream = m.material('Ivory','fff2cc',.12,.34)
case = m.material('Hatch plate','866755',.57,.39)
iron = m.material('Thermal rings','443c3b',.55,.36)
graphite = m.material('Nozzle','261f21',.75,.29)
glass = m.material('Blue enamel','0b90a8',.28,.17,.16)
jet = m.material('Ion glow','11edff',.32,.21,.7)

def z(y):
    return 476-y


def shell(name, mat, rows, center=(0,0), sides=56):
    return m.lathe(name, mat, [(z(y),r) for y,r in rows], center, sides)


def band(name, y, r, h, mat):
    shell(name, mat, [(y-h,r-4),(y-h,r-2),(y-h+2,r),
                      (y+h-2,r),(y+h,r-2),(y+h,r-4)])


def studs(y,r,count,size=6):
    for j in range(count):
        a = j*2*pi/count
        pos = (r*cos(a),r*sin(a),z(y))
        m.gem('Brass stud',rivet,pos,(size,size,size),10)

# Station radii taken at the shoulder, maximum girth, lower belt and flange.
shell('Pressure hull',body,[(182,78),(194,93),(204,101),(217,115),(235,132),
    (255,146),(279,159),(304,168),(330,174),(356,177),(389,177.7),
    (430,175.5),(485,169.5),(539,162.4),(592,153),(640,143),(686,132),
    (735,119),(740,117),(742,115),(742,94)])
shell('Shoulder stripe',cream,[(221,118),(222,121),(228,126.6),(235,133.4),
                               (239,136),(239,134)])
band('Lower seam',686,134,6,edge)
band('Lower belt',685,135,4,brass)
studs(674,136,14,7)
shell('Observation cupola',glass,[(85,1),(85.5,11),(88,24),(93,37),(100,49),
                                  (110,61),(120,70),(133,80),(147,88),(163,93),(181,97),(192,95)])
band('Collar gasket',191,105,14,liner)
band('Collar',189,106,13,brass)
studs(189,106,8,6)
for side in (-1,1):
    rows=[(204,101),(235,132),(279,159),(330,174),(389,177.7),(485,169.5),(539,162.4),(602,151)]
    m.loft('Side seam',edge,[[(side*(r+2.1*cos(t*pi/5)),2.5*sin(t*pi/5),z(y))
                                for t in range(10)] for y,r in rows],smooth=True)
    for y,r in [(262,150),(395,177),(537,163)]:
        m.gem('Seam boss',edge,(side*r,0,z(y)),(6,9,9),10)
        m.gem('Seam bolt',rivet,(side*(r+3),0,z(y)),(6,6,6),10)


def socket(name, mat, y, profile, sign=1):
    return m.oval(name,mat,[(0,sign*d,z(y),r,r) for d,r in profile],sides=44)


def screws(y,r,d,count,sign=1):
    for j in range(count):
        a = j*2*pi/count
        x,h = r*cos(a),z(y)+r*sin(a)
        m.gem('Screw recess',edge,(x,d*sign,h),(6,3,6),10)
        m.gem('Screw cap',rivet,(x,(d+2)*sign,h),(4.5,3.6,4.5),10)


for y,r,d in [(350,82,181),(512,76,180)]:
    socket('Porthole seat',edge,y,[(d-40,r-4),(d-10,r),(d-4,r-3)])
    socket('Porthole bezel',brass,y,[(d-17,r-1),(d-9,r),(d-2,r-4),(d+1,r-8),(d+1,r-15)])
    socket('Ivory insert',cream,y,[(d-7,r-10),(d+2,r-11),(d+4,r-14),(d+4,r-23)])
    socket('Window seal',liner,y,[(d+2,r-26),(d+5,r-27),(d+6,r-30)])
    socket('Aqua lens',glass,y,[(d+2,r-29),(d+6,r-31),(d+12,r-38),(d+16,r-48),
                                      (d+20,r-60),(d+21,9),(d+21.4,1)])
    screws(y,r-18,d+3,8 if y==350 else 6)

# Maintenance hatch, hinges and locking handwheel on rear elevation.
socket('Hatch seal',liner,425,[(120,100),(163,104),(171,102)],-1)
socket('Hatch lip',brass,425,[(159,101),(168,103),(179,100),(183,97),(183,90)],-1)
socket('Face seal',liner,425,[(175,88),(184,87),(185,82)],-1)
socket('Hatch',case,425,[(175,84),(186,83),(187,79),(187,73)],-1)
screws(425,94,183,12,-1)
for x,y in [(-96,379),(-96,471),(95,425)]:
    m.box('Catch mount',edge,(x,-167,z(y)),(46,49,45),4)
    m.box('Latch',brass,(x,-185,z(y)),(40,19,39),4)
    m.gem('Lock stud',rivet,(x,-198,z(y)),(8,5,8),10)
    if x<0:
        m.spindle('Hinge',brass,(-110,-174,z(y-25)),(-110,-174,z(y+25)),10)

for rows in [[(204,101),(235,132),(259,149),(279,159),(304,168),(325,173)],[(524,165),(570,158),(608,150)]]:
    m.loft('Rear seam',edge,[[(2.3*cos(t*pi/5),-r+2*sin(t*pi/5),z(y))
                                for t in range(10)] for y,r in rows],smooth=True)
for y,r in [(261,149),(572,156)]:
    m.gem('Rear fastener',rivet,(0,-r,z(y)),(7,7,7),12)
m.bone('Handwheel',(0,-192,z(425)),[(f,(0,angle,0),(0,0,0)) for f,angle in
                                      [(1,0),(13,12),(25,0),(37,-12),(49,0)]])
for j in range(5):
    a=pi/2+2*pi*j/5
    m.spindle('Spoke',brass,(0,-194,z(425)),(47*cos(a),-194,z(425)+47*sin(a)),5)
m.spindle('Hub',brass,(0,-188,z(425)),(0,-213,z(425)),15)
m.gem('Grip stud',rivet,(0,-214,z(425)),(8,5,8))
angles=[j*pi/20 for j in range(41)]
m.loft('Wheel',brass,[[((48+7*cos(q*pi/5))*cos(a),-197+7*sin(q*pi/5),
                        z(425)+(48+7*cos(q*pi/5))*sin(a)) for q in range(10)] for a in angles],smooth=True)

# Radial sections describe the curved inboard and outboard edge of each fin.
for j in range(4):
    a = j*pi/2
    nx,ny=cos(a),sin(a)
    m.bone('Stabilizer '+str(j+1),(132*nx,132*ny,z(632)),[
        (1,(0,0,0),(0,0,0)),(13,(ny*1.5,-nx*1.5,0),(0,0,-3)),
        (25,(0,0,0),(0,0,0)),(37,(-ny*1.3,nx*1.3,0),(0,0,2)),(49,(0,0,0),(0,0,0))])
    stations=[(581,139,145,2),(589,129,155,12),(611,121,172,22),
              (636,112,191,28),(677,102,208,31),(714,104,218,32),
              (737,114,222,31),(753,136,225,30),(774,154,225,28),
              (798,166,224,26),(825,175,221,23),(837,178,214,20),
              (841,184,207,16),(841,190,200,7)]
    rings=[]
    for y,inner,outer,width in stations:
        ring=[]
        for k in range(24):
            t=k*pi/12
            r=(inner+outer+(outer-inner)*cos(t))/2
            if j%2:
                r-=min(14,max(0,(680-y)*.42))
            w=width*sin(t)*(1.39 if not j%2 else 1)
            ring.append((r*nx-w*ny,r*ny+w*nx,z(y)))
        rings.append(ring)
    m.loft('Cast swept fin',red,rings,smooth=True)
    if not j%2:
        for side in (-1,1):
            m.gem('Fin boss',brass,(154*nx,41*side,z(656)),(6,6,7),10)
    center=(193*nx,193*ny)
    shell('Landing piston',iron,[(832,13),(835,15),(856,15),(857,12)],center,20)
    shell('Landing shoe',brass,[(851,16),(852,21),(857,24),(864,25),(866,24),(866,17)],center,24)
    shell('Pad tread',liner,[(864,23),(866,25),(869,24),(869,20)],center,24)

m.bone('Thrust chamber',(0,0,z(740)),[(f,(0,a,0),(0,0,d)) for f,a,d in
    [(1,0,0),(9,1.5,5),(17,-1,0),(25,0,4),(33,-1.5,0),(41,1,5),(49,0,0)]])
shell('Nozzle sleeve',graphite,[(732,110),(743,110),(809,120),(815,119),(816,103)])
for j in range(5):
    band('Thermal rib',748+15*j,112+j*2.5,6.3,iron)
shell('Inner throat',jet,[(811,105),(815,108),(824,102),(825,96)])
m.rig()
m.studio(1000,'--render' in sys.argv,beauty=(-.51,1,.12),lights=RESCUE_LIGHTS)
m.export('crimson-descent/assets',bake_ao=49)
