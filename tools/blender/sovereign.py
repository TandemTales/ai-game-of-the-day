"""Ironwake • Sovereign. Coordinates and color breaks follow the three elevations."""
from math import sin, cos, pi, atan2, acos, degrees, sqrt
from pathlib import Path
import sys
sys.path.insert(0, str(Path(__file__).parent))
from atelier import Model, RESCUE_LIGHTS

m = Model('sovereign')
plate = m.material('Graphite steel', '55647c', .57, .33)
slate = m.material('Blue steel', '465673', .53, .33)
edge = m.material('Blue rim', '7585a0', .68, .28)
iron = m.material('Titanium', '323646', .51, .42)
heel = m.material('Sole', '171922', .43, .52)
carbon = m.material('Joint liner', '0e111a', .29, .46)
shaft = m.material('Hydraulic rod', '787688', .61, .3)
amber = m.material('Safety orange', 'fe8015', .34, .29)
ochre = m.material('Orange bevel', 'b45108', .36, .36)
ring = m.material('Amber indicator', 'ff8310', .2, .22, .9)
light = m.material('Amber slit', 'ffa40a', .15, .25, 2.1)
core = m.material('Furnace', 'ffd832', .13, .23, 3.7)


def p(x,y,z):
    return (x,y,431-z)


def section(x,y,z,w,d,c):
    a,b=w/2,d/2
    c=min(c,a*.94,b*.94)
    return [p(x+u,y+v,z) for u,v in [(a,b-c),(a-c,b),(-a+c,b),(-a,b-c),
                                      (-a,-b+c),(-a+c,-b),(a-c,-b),(a,-b+c)]]


def casting(name,mat,levels,bev=2):
    return m.loft(name,mat,[section(*s) for s in levels],bev)


def cube(mat,x,y,z,w,d,h,b=2):
    return casting('Plate',mat,[(x,y,k,w,d,b*1.62) for k in [z-h/2,z+h/2]],b)


def panel(mat,xz,y,d,b=2):
    return m.loft('Armor',mat,[[p(x,v,z) for x,z in xz] for v in [y,y+d]],b)


def pin(mat,start,end,r,n=12):
    return m.spindle('Bearing',mat,p(*start),p(*end),r,n)


def joint(x,y,z,s,r):
    for mat,a,b,k in [(carbon,-.69,.32,1),(iron,.31,.47,.96),(slate,.46,.55,.83),
                      (carbon,.54,.6,.7),(ring,.6,.65,.61),(iron,.64,.73,.55),(shaft,.72,.75,.39)]:
        pin(mat,(x+s*r*a,y,z),(x+s*r*b,y,z),k*r,18)


def duct(x,y,z,w,h,rows):
    cube(plate,x,y,z,w,46,h,6)
    cube(iron,x,y-23,z,w-14,12,h-13,3)
    cube(carbon,x,y-28,z,w-22,9,h-19,3)
    for i in range(rows):
        level=z-(h-19)/2+(i+.5)*(h-19)/rows
        cube(slate,x,y-33,level,w-25,12,7,1.9)


# Armor belt, keel, recessed chin cooler and aft vent stacks.
m.bone('Hull',p(0,0,340),[(f,(0,.6*sin((f-1)*pi/12),0),(0,0,4*sin((f-1)*pi/6)))
    for f in range(1,50,3)])
casting('Engine keel',iron,[(0,5,351,235,230,37),(0,-4,442,191,237,34),
    (0,-4,484,150,220,27),(0,2,525,112,163,23)],5)
casting('Armored hull',slate,[(0,0,243,172,214,31),(0,0,264,225,272,34),
    (0,0,311,268,307,53),(0,0,389,253,292,52),(0,0,436,192,245,37)],5)
casting('Skirt',iron,[(0,3,394,243,269,36),(0,3,403,238,268,36),
    (0,0,431,211,255,35)],3)
cube(carbon,0,119,408,122,66,120,12)
duct(0,-149,345,139,100,5)
duct(0,-118,439,96,77,4)
panel(plate,[(-75,249),(75,249),(89,273),(62,305),(-62,305),(-89,273)],-105,-63,4)
cube(iron,0,96,502,77,78,72,6)
cube(carbon,0,141,510,58,19,47,3)
for i in range(4):
    cube(slate,0,151,493+i*10,44,10,5,1)
# Command bridge and twin signal masts.
casting('Bridge',plate,[(0,-19,190,120,150,23),(0,-16,200,137,164,27),
    (0,-9,246,181,209,37),(0,-9,262,161,215,28)],3)
panel(edge,[(-33,195),(33,195),(36,252),(-36,252)],57,38,3)
panel(plate,[(-30,198),(30,198),(33,248),(-33,248)],95,3,1)
casting('Hatch',iron,[(0,-18,167,76,94,12),(0,-18,190,102,125,14)],3)
cube(slate,0,23,179,56,43,17,2)
cube(carbon,0,45,183,43,6,6,1)
for s in [-1,1]:
    x=26*s
    m.lathe('Signal mast',iron,[(431-k,r) for k,r in
        [(181,14),(165,14),(152,11),(141,9),(135,7),(61,4),(57,3)]],(x,-21+s*14),12)
    pin(ring,(x,-21+s*14,132),(x,-21+s*14,147),8)
    pin(light,(x,-21+s*14,135),(x,-21+s*14,141),8.6)
    pin(amber,(x,-21+s*14,144),(x,-21+s*14,147),9)
    # The outer wing of the hull folds over the shoulder pivot.
    def armor(mat,points,y,d,b=3):
        return panel(mat,[(s*a,k) for a,k in points],y,d,b)
    armor(slate,[(39,254),(89,255),(113,271),(113,340),(76,344),(59,297)],62,88)
    armor(plate,[(29,294),(49,264),(87,252),(110,259),(80,285),(68,330),(54,341)],130,41,3)
    armor(iron,[(48,329),(87,306),(97,362),(87,399),(54,430),(33,402),(47,384)],121,46)
    armor(plate,[(25,418),(49,389),(75,405),(57,420),(33,485),(22,485)],150,26)
    cube(ochre,61*s,170,366,12,14,40,2)
    cube(light,61*s,179,366,6,6,29,1.8)
    cube(iron,79*s,-137,363,26,58,54,4)
    cube(light,80*s,-168,365,6,6,28,2)
    cube(slate,89*s,-128,313,44,84,43,7)
    cube(iron,97*s,-49,402,48,107,72,8)
    cube(carbon,99*s,0,490,44,55,33,5)
    cube(light,122*s,0,491,5,21,4,1)
    # Curved shoulder fairings, painted visor bands and inset daylight slits.
    def fairing(k,offset=0):
        return [p(s*x,y,k0) for x,y,k0 in [
            (108+offset,115,273+k),(157+offset,98,273+k),
            (197+offset,61,273+k),(201+offset,-32,273+k),
            (163+offset,-110,273+k),(108+offset,-114,273+k),
            (92+offset,-54,273+k),(92+offset,62,273+k)]]
    shoulder=[(x,y,k) for x,y,k in [(112,130,290),(159,116,300),(229,62,316),
        (229,-40,319),(158,-128,300),(113,-132,289),(92,-80,303),(92,83,299)]]
    rolled=[(122,125,377),(154,113,342),(221,56,345),(217,-42,345),
            (162,-118,346),(117,-129,371),(100,-79,352),(100,87,352)]
    def row(points):
        return [p(s*x,y,z) for x,y,z in points]
    m.loft('Outrigger',plate,[fairing(0),row(shoulder),row(rolled)],3)
    m.loft('Shadow lip',iron,[row(rolled),row([(x-4,y,z+14) for x,y,z in rolled])],2)
    # Stripes follow the compound slope over each hinge, down to the leading edge.
    for v in [1,-1]:
        points=[(107,126,275),(153,104,275),(162,120,293),(148,126,328),(116,141,344),(102,142,295)]
        m.loft('Shoulder stripe',amber,[[p(s*x,v*(y+d),z) for x,y,z in points] for d in [-19,8]],1)
        m.loft('Shoulder lip',ochre,[[p(s*x,v*(y+d),z+3) for x,y,z in points] for d in [-19,4]],1)
        cube(ring,177*s,v*94,349,28,8,4,1)
    pin(carbon,(s*164,-67,337),(s*164,72,337),48,12)
    cube(amber,178*s,0,288,55,36,44,3)
    # A layered external plate marks the seam between body and leg.
    cube(slate,211*s,0,322,31,74,29,4)

# Furnace bezels. A single emissive surface drives all phase indicators.
for mat,r,y,d in [(iron,62,121,24),(carbon,58,142,17),(shaft,48,157,13),
                    (iron,44,169,8),(ring,37,176,6),(ochre,33,182,6),
                    (light,27,187,5),(core,21,191,4)]:
    pin(mat,(0,y,363),(0,y+d,363),r,36)
m.gem('Core lens',core,p(0,192,363),(17,7,17))
panel(plate,[(-39,250),(39,250),(47,263),(32,288),(29,308),(-29,308),
    (-32,288),(-47,263)],91,67,4)
cube(carbon,0,159,265,49,8,13,2)
cube(light,0,164,265,38,6,6,1.5)
panel(iron,[(-24,405),(24,405),(21,481),(-21,481)],135,41,3)
cube(edge,0,179,418,39,5,5,1)
cube(light,0,178,476,22,6,4,1)

# Independent twin turrets, each yawing and elevating as a unit.
for s,name in [(1,'Port'),(-1,'Starboard')]:
    x=s*155
    pin(iron,(x,21,246),(x,21,283),43,14)
    pin(shaft,(x,21,258),(x,21,266),41,14)
    m.bone(name,p(x,18,235),[(f,(e,0,s*a),(0,y,0)) for f,a,e,y in [
        (1,0,0,0),(15,5,7,0),(21,6,11,-15),(31,4,6,0),(41,-3,2,0),(49,0,0,0)]],parent='Hull')
    cube(iron,x,24,228,119,133,72,10)
    cube(slate,x,32,228,101,79,79,8)
    cube(amber,s*115,36,224,17,85,60,4)
    cube(plate,s*187,37,222,25,133,69,5)
    cube(amber,s*124,33,194,15,108,11,2)
    cube(amber,s*194,33,193,15,105,11,2)
    cube(amber,s*212,8,224,15,24,61,2)
    cube(slate,s*214,61,223,14,57,57,4)
    cube(edge,s*165,33,187,32,97,6,2)
    cube(amber,s*186,-44,226,14,26,56,2)
    cube(amber,s*198,35,220,9,139,53,3)
    cube(carbon,x,104,228,82,45,62,7)
    cube(amber,s*134,129,227,24,54,46,4)
    for j in [-1,1]:
        a=s*(177+16*j)
        b=s*(232+14*j)
        k=217+j*5
        pin(iron,(a,99,k),(b,229,k-5),13,14)
        pin(slate,(b-s*13,192,k-3),(b-s*11,196,k-3),14,14)
        pin(slate,(b-s*8,211,k-4),(b,230,k-5),14,14)
        pin(carbon,(b,230,k-5),(b,233,k-5),10,14)
        pin(light,(b,233,k-5),(b,235,k-5),5,12)
        cube(iron,s*162,-45,230+j*15,62,21,18,2)

# Feet, knees and pistons are separate rigid islands. Solve the two-link
# kinematics in the fore-aft plane at each key, then bake them into the action.
def step_keys(s,v,a,b,c):
    rests=[[(f,(0,0,0),(0,0,0)) for f in [1,49]] for j in range(3)]
    thigh=sqrt((a[1]-b[1])**2+(a[2]-b[2])**2)
    shin=sqrt((b[1]-c[1])**2+(b[2]-c[2])**2)
    hip0=atan2(b[1]-a[1],b[2]-a[2])
    knee0=atan2(c[1]-b[1],c[2]-b[2])
    for f in range(5,46,2):
        phase=2*pi*(f-5)/40
        travel=s*v*18*sin(phase)
        up=16*max(0,s*v*cos(phase))**2
        u=c[1]+travel-a[1]
        h=c[2]-up-a[2]
        dist=sqrt(u*u+h*h)
        bend=acos(max(-1,min(1,(thigh*thigh+dist*dist-shin*shin)/(2*thigh*dist))))
        hip=atan2(u,h)-v*bend
        dy,dz=thigh*sin(hip),thigh*cos(hip)
        knee=atan2(u-dy,h-dz)
        rests[0].append((f,(degrees(hip-hip0),0,0),(0,0,0)))
        rests[1].append((f,(degrees(knee-knee0),0,0),(0,a[1]+dy-b[1],b[2]-a[2]-dz)))
        rests[2].append((f,(-s*v*up*.21*sin(phase),0,0),(0,travel,up)))
    return (sorted(arr) for arr in rests)


for s in [1,-1]:
    for v in [1,-1]:
        tag=('Fore' if v==1 else 'Aft')+('L' if s==1 else 'R')
        a=(s*154,94*v,366)
        b=(s*(141 if v==1 else 209),v*65,492)
        c=(s*(141 if v==1 else 224),v*146,649)
        upper,lower,foot=step_keys(s,v,a,b,c)
        m.bone('Lift'+tag,p(*a),upper)
        pin(iron,a,b,34)
        pin(slate,(s*152,v*99,360),(s*166,v*88,409),39,10)
        pin(shaft,a,b,21)
        x,y,k=a
        pin(slate,(x,y,334),(x,y-v*9,404),38,10)
        pin(iron,(x,y-v*12,392),(x,y-v*14,412),35,12)
        for j in [-1,1]:
            pin(shaft,(x+s*j*18,y-v*2,398),(b[0]+s*j*18,b[1],476),12)
        m.bone('Knee'+tag,p(*b),lower)
        x,y,k=b
        joint(x,y,k,s,51)
        pin(iron,b,c,26)
        pin(shaft,(x,y+v*7,k+9),(c[0],c[1]-v*10,c[2]-6),24)
        pin(iron,(x,y,k),(x,y+v*31,549),37)
        pin(slate,(x,y+v*28,540),(x,y+v*35,555),33)
        for j in [-1,1]:
            pin(shaft,(x+j*13,y,537),(c[0]+j*13,c[1],c[2]-14),11)
        # Segmented upper shin and flared lower guards. The orange panels
        # follow the leading ridge into the dark toe of the guard.
        def shin(mat,profile,r,b=2):
            return m.loft('Greave',mat,[[p(x+dx,y+v*u,h) for u,h in profile] for dx in [-r,r]],b)
        shin(slate,[(6,426),(48,428),(121,485),(141,647),(114,660),(48,542),(-10,488)],35,4)
        shin(amber,[(18,430),(47,429),(85,456),(55,500),(63,526),(52,542),(6,470)],47,2)
        shin(plate,[(76,465),(122,487),(139,642),(129,647),(61,544),(53,500)],37,3)
        # Angled front of the shield.
        levels=[(y+v*51,438,73,44),(y+v*104,482,87,43),(y+v*125,565,72,29),(y+v*134,654,56,19)]
        parts=[section(x,yy,zz,w,d,10) for yy,zz,w,d in levels]
        m.loft('Blade',plate,parts,2)
        m.loft('Knee cap',slate,[section(x,y+v*dy,h,w,d,6) for dy,h,w,d in
            [(63,439,53,28),(118,481,61,26),(137,570,29,16)]],2)
        m.loft('Ramp stripe',amber,[section(x,y+v*dy,h,w,d,5) for dy,h,w,d in
            [(138,575,28,16),(144,639,50,26),(139,657,46,27)]],2)
        cube(iron,x,y+v*155,648,30,10,16,2)
        for side in [-1,1]:
            m.loft('Knee trim',amber,[section(x+side*u,y+v*f,z,w,d,4) for u,f,z,w,d in
                [(35,56,444,9,44),(42,92,487,12,54),(41,103,541,8,26)]],1)
        m.bone('Foot'+tag,p(*c),foot)
        x,y,k=c
        pin(iron,(x,y,635),(x,y,736),29,14)
        joint(x,y,649,s,18)
        joint(x,y,690,s,35)
        casting('Heel',iron,[(x,y,706,86,82,15),(x,y,742,115,100,18),
                             (x,y,785,130,143,18)],4)
        casting('Instep',plate,[(x,y+v*21,710,48,64,8),(x,y+v*57,734,60,95,12),
                             (x,y+v*60,791,68,105,8)],3)
        for j in [0,1,-1]:
            toe=x+j*72
            n=v*(1 if j==0 else -.28)
            depth=96 if j==0 else 91
            casting('Toe box',slate if j else plate,[(x+j*58,y+n*37,742 if j else 733,42,depth-24,8),
               (toe,y+n*56,762,56,depth,9),(toe,y+n*57,792,65,depth+32,9)],3)
            cube(heel,toe,y+n*57,796,66,depth+32,16,4)
            if v<0: cube(ring,toe,y+n*57+(depth/2+15),785,31,5,6,1)
            cube(ochre,toe,y+n*57+v*(depth/2+11),786,38,9,13,1)
            cube(light,toe,y+n*57+v*(depth/2+15),785,31,5,7,1)

m.rig()
m.armature.animation_data.action.name='Sovereign • diagonal gait and artillery'
m.studio(943,'--render' in sys.argv,beauty=(-.56,1,.16),lights=RESCUE_LIGHTS+[
    ('Edge',(-.86,-.46,.43),48,'47c6ff'),('Rim',(.57,.38,-.71),22,'ffc78d'),
    ('Key2',(-.45,.51,.52),21,'fff7f1'),('Cool',(.41,-.23,.42),21,'c2caec')])
m.export('ironwake/assets/models',bake_ao=43,frame_step=2)
