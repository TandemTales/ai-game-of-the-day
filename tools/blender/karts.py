"""Zephyr Circuit. Run karts.py -- <name> [--render] in Blender 5.1.
The wheel contact plane is 338 units below the armature origin. Front,
driver's left and up are +Y, +X and +Z. Scale is 1:225 on the race course.
"""
from math import pi, sin, cos, radians, copysign, sqrt
from pathlib import Path
import sys
sys.path.insert(0, str(Path(__file__).parent))
from atelier import Model, RESCUE_LIGHTS

# Cowl, speed flash, lower fairing, spoke center, tire radii and axle half-width.
styles = {
    'kestrel': ('ff6106','fff1d7','202e70','ff7407',92,119,216),
    'mantis':  ('5aae08','efff18','143327','eaff17',88,117,212),
    'cobalt':  ('1b68ea','34deff','142758','55eaff',100,123,222),
    'ember':   ('ef2028','ffbb12','331828','ed2221',89,127,216),
    'saffron': ('ffb718','ffedd0','723318','ffd238',98,117,216),
    'thistle': ('812892','ff4489','4a185b','fead16',89,116,213),
    'pewter':  ('9d9ea3','ffbc0f','38333c','ffc035',100,125,221),
    'moss':    ('07bea4','c3fa11','116062','afff47',97,119,217)
}
kind = sys.argv[sys.argv.index('--')+1]
m = Model(kind)
shell, flash, lower, hub_color, fore, aft, axle = styles[kind]
paint = m.material('Kiln enamel',shell,.22,.19)
stripe = m.material('Race trim',flash,.23,.24)
trim = m.material('Diffuser',lower,.3,.3)
cap = m.material('Cap',hub_color,.37,.19)
milk = m.material('Driving gloves',{'ember':'e91420','pewter':'c0bdb6'}.get(kind,'fff0d8'),.07,.4)
amber = m.material('Anodized gold','ffb122',.69,.24)
steel = m.material('Spun aluminum','c6c6c9',.76,.24)
shade = m.material('Titanium','6b6062',.78,.28)
rubber = m.material('Slick','26252b',.07,.53)
black = m.material('Inset','100e17',.1,.4)
glass = m.material('Smoked shield','09142b',.56,.17)
eye = m.material('Pilot','35e4ff',.04,.19,3.25)
plasma = m.material('Ion','00d8fa',.06,.24,1.2)
red = m.material('Stop','ff1729',.24,.18,1)
hot = m.material('Filament','ffad71',.1,.21,2)
Z0 = -338
TAU = pi*2
def xyz(x,y,z):
    return (x,y,z+Z0)

def ball(label,mat,x,y,z,w,d,h,n=16):
    return m.gem(label,mat,xyz(x,y,z),(w,d,h),n)

def box(label,mat,x,y,z,w,d,h,r=0):
    return m.box(label,mat,xyz(x,y,z),(w,d,h),r)

def rod(label,mat,a,b,r,n=10):
    return m.spindle(label,mat,xyz(*a),xyz(*b),r,n)

def fin(label,mat,sections,n=16):
    # Elliptical sections normal to the kart centreline.
    return m.oval(label,mat,[(x,y,z+Z0,w,h) for x,y,z,w,h in sections],n)

def ring(label,mat,p,r,R,axis=0,n=32,k=8):
    # Short, axially symmetric fillets. R is the major radius.
    rows=[]
    x,y,z=p
    for i in range(k):
        v=i*TAU/k
        t=r*sin(v)
        radius=R+r*cos(v)
        line=[]
        for j in range(n):
            a,b=radius*cos(TAU*j/n),radius*sin(TAU*j/n)
            line.append(xyz(x+t,y+a,z+b) if axis==0 else
                        xyz(x+a,y+t,z+b) if axis==1 else xyz(x+a,y+b,z+t))
        rows.append(line)
    faces=[(i*n+j,i*n+(j+1)%n,(i+1)%k*n+(j+1)%n,(i+1)%k*n+j)
           for i in range(k) for j in range(n)]
    return m.mesh(label,mat,[p for row in rows for p in row],faces,smooth=True)

def power(v,exponent):
    return copysign(abs(v)**exponent,v)

def soft(label,mat,x,y,z,w,d,h,e=.8,n=28):
    # Superellipsoid with a flattened crown, used for the pilot's helmet.
    rows=[]
    for j in range(-8,9):
        b=j*pi/16.05
        a=power(cos(b),e)
        t=power(sin(b),e)
        rows.append([xyz(x+w*a*power(cos(q*TAU/n),e),y+d*a*power(sin(q*TAU/n),e),z+h*t)
                     for q in range(n)])
    return m.loft(label,mat,rows,smooth=True)

def strip(label,mat,rows,n=8):
    # A cambered enamel inlay, running along the fairing or helmet.
    lines=[]
    for x,y,z,half,bow in rows:
        lines.append([xyz(x+half*(i*2/n-1),y,z-bow*(i*2/n-1)**2) for i in range(n+1)])
    faces=[(j*(n+1)+i,j*(n+1)+i+1,(j+1)*(n+1)+i+1,(j+1)*(n+1)+i)
           for j in range(len(rows)-1) for i in range(n)]
    obj=m.mesh(label,mat,[p for row in lines for p in row],faces,smooth=True)
    return obj

def turn(name,mat,x,y,z,rings,s=1,n=32):
    return m.loft(name,mat,[[xyz(x+s*t,y+r*cos(i*TAU/n),z+r*sin(i*TAU/n))
                  for i in range(n)] for t,r in rings],smooth=True)

def bend(name,mat,knots,n=10):
    from mathutils import Vector
    rows=[]
    for j,(x,y,z,r) in enumerate(knots):
        a=Vector(knots[max(j-1,0)][:3])
        b=Vector(knots[min(j+1,len(knots)-1)][:3])
        axis=(b-a).normalized()
        u=axis.cross(Vector((0,0,1)))
        if u.length<.01:
            u=axis.cross(Vector((1,0,0)))
        u.normalize()
        v=axis.cross(u)
        c=Vector(xyz(x,y,z))
        rows.append([tuple(c+(u*cos(q*TAU/n)+v*sin(q*TAU/n))*r) for q in range(n)])
    return m.loft(name,mat,rows,smooth=True)

def cycle(name,pivot,rotation=(0,0,0),travel=(0,0,0),parent='Root',freq=1):
    def scale(values,w):
        return tuple(t*w for t in values)
    keys=[]
    for f in range(0,49,6):
        wave=sin(f*TAU*freq/48)
        keys.append((1+f,scale(rotation,wave),scale(travel,wave)))
    m.bone(name,xyz(*pivot),keys,parent)

def wheel(side,y,r,front):
    x=side*axle
    width=51 if front else 57
    p='Front' if front else 'Back'
    wheelname=p+('Left' if side>0 else 'Right')
    for z in (60,118):
        rod('Swing arm',steel,(side*96,y-38,z),(x,y,r),7)
        rod('Wishbone',shade,(side*96,y+42,z),(x,y,r),6)
    rod('Hub',shade,(side*122,y,r),(x,y,r),13)
    cycle('Strut'+wheelname,(x,y,r),(0,0,5 if front else 0),(0,0,2*side))
    m.bone(wheelname,xyz(x,y,r),[(f+1,(-f*15,0,0),(0,0,0)) for f in range(0,49,4)],'Strut'+wheelname)
    def profile(name,mat,spec,n=32):
        turn(name,mat,x,y,r,spec,side,n)
    profile('Tread',rubber,[(-width,.73*r),(-width,.87*r),(-width+3,r-6),(-width+9,r-1),
          (-width+19,r),(-3,r),(-1.2,r),(-.8,r-.75),(.8,r-.75),(1.2,r),(3,r),(width-15,r),(width-8,r-1),(width-3,r-5),
          (width,.84*r),(width,.76*r),(width-3,.71*r)])
    profile('Rim',steel,[(width-3,.705*r),(width,.701*r),(width+1,.684*r),(width+1,.61*r),(width-1,.589*r),(width-7,.58*r)])
    profile('Wheel well',black,[(width-9,r*.57),(width-8,r*.575)])
    spoke_count=10 if kind!='pewter' else 6
    for i in range(spoke_count):
        q=i*TAU/spoke_count
        m.loft('Forged spoke',steel,[[xyz(x+(width-k)*side,y+t*r*cos(q)-a*sin(q),r+t*r*sin(q)+a*cos(q))
            for a,k in [(-w,1),(w,1),(w+2,8),(-w-2,8)]] for t,w in [(.18,7),(.59,5)]])
    profile('Centerlock',shade,[(width-5,r*.25),(width+2,r*.25),(width+4,r*.22)],24)
    profile('Medallion',cap,[(width+4,r*.222),(width+6,r*.20),(width+9,r*.157),(width+10,3)],24)
    if kind=='pewter':
        for j in range(14):
            a=j*TAU/14
            for s in (-1,1):
                def lug(t,dx,skew,v):
                    ang=a+t+skew
                    return xyz(x+s*dx,y+v*cos(ang),r+v*sin(ang))
                m.loft('Chevron grip',rubber,[[lug(t,dx,skew,v) for t,dx,skew in
                    [(-.15,1,0),(.15,1,0),(.15,48,.09),(-.15,48,.09)]] for v in (r-16,r+5)],3)
        for j in range(8):
            q=j*TAU/8
            ball('Hub bolt',steel,x+side*width,y+r*.46*cos(q),r+r*.46*sin(q),6,6,6,8)
    m.active='Root'

for side in (-1,1):
    wheel(side,202,fore,True)
    wheel(side,-213,aft,False)

cycle('Chassis',(0,-24,138),(0,1.15,0),(0,0,3),freq=2)
# Full belly pan and continuous cockpit sill.
box('Undertray',trim,0,-10,67,256,629,94,31)
box('Splitter',trim,0,281,36,305,181,24,12)
box('Tunnel',black,0,330,78,166,86,84,32)
box('Diffuser',trim,0,-292,55,311,125,48,22)
for side in (-1,1):
    fin('Rocker',trim,[(side*119,y,z,w,h) for y,z,w,h in [
        (-274,123,19,65),(-156,100,36,80),(-77,82,41,65),(8,72,40,55),
        (121,66,35,48),(200,67,23,36)]])
    for i in range(2):
        y=-61+48*i
        m.loft('Side port',black,[[xyz(side*x,y+t,z) for t,z in [(-11,44),(9,44),(-16,98),(-36,98)]]
                                   for x in (146,160)],2)
    fin('Sill',paint,[(side*113,y,z,w,h) for y,z,w,h in [
        (-315,199,15,15),(-264,213,30,28),(-213,230,32,35),(-160,227,34,46),
        (-119,206,36,48),(-80,178,39,44),(-44,157,42,38),(23,146,42,35),(80,143,41,32),
        (115,148,41,42),(150,172,34,46),(192,190,27,31),(234,173,21,31),(267,153,6,16)]])
    box('Vent fin',trim,side*69,-342,41,10,48,66,4)
    box('Air fence',trim,side*122,-332,44,12,54,64,5)

box('Engine cowl',paint,0,-215,186,283,227,122,55)
box('Seat',trim,0,-70,151,220,211,47,22)
back=box('Bucket',trim,0,-124,222,219,57,145,26)
for v in back.data.vertices:
    v.co.y-=(v.co.z-Z0-232)*.43
# Rear details stay visible in the chase camera.
box('Motor mount',shade,0,-322,133,213,65,121,42)
for side in (-1,1):
    x=side*50
    for mat,t,r in [(black,-356,49),(steel,-362,44),(trim,-365,38),(black,-368,33),(plasma,-372,23),(eye,-374,16)]:
        rod('Afterburner',mat,(x,t+14,131),(x,t,131),r,24)
    for i in range(12):
        a=i*pi/6
        rod('Stator',shade,(x+22*cos(a),-369,131+22*sin(a)),(x+33*cos(a+.14),-369,131+33*sin(a+.14)),1.7,5)
    for mat,t,w,h in [(paint,-309,111,51),(black,-325,98,39),(red,-332,82,24),(hot,-335,61,6)]:
        box('Sidelight',mat,side*82,t,213,w,21,h,min(h*.48,19))
    rod('Wing strut',shade,(side*62,-265,237),(side*62,-295,285),13)
box('Aerofoil',stripe if kind in ('kestrel','saffron','moss') else paint,0,-296,286,407,124,24,12)
for side in (-1,1):
    if kind not in ('mantis','thistle','moss','saffron','pewter','cobalt'):
        fin('Endplate',stripe if kind=='ember' else paint,[(side*199,y,z,w,h) for y,z,w,h in [
            (-406,354,2,5),(-399,346,7,14),(-393,330,9,28),(-387,315,10,43),
            (-376,311,10,47),(-353,306,11,40),(-327,296,11,29),(-301,285,10,17),(-285,280,7,7)]],12)
# Nose fairing, sculpted around the front axle.
nose=[(85,143,82,31),(108,154,120,52),(145,166,129,69),(180,163,132,68),
      (230,151,125,69),(279,136,112,67),(318,117,99,60),(348,96,86,46),(367,87,57,30)]
fin('Nose cone',paint,[(0,y,z,w,h) for y,z,w,h in nose],28)
if kind=='kestrel':
    strip('Racing stripe',stripe,[(0,y,z+h+1,28,2) for y,z,w,h in nose])
    fin('Golden beak',amber,[(0,y,z,w,h) for y,z,w,h in [
        (281,121,59,39),(309,124,73,52),(337,115,68,48),(363,102,55,43),
        (382,88,41,39),(390,78,29,34),(395,68,17,29),(397,58,8,24),(397,45,2,13)]],24)

# The pilot rocks independently of the rigid kart. The steering bone carries
# the wheel, both fists and the lower sleeves together to maintain contact.
cycle('Pilot',(0,-46,194),(1,-2,0),(0,0,1),'Chassis')
box('Harness',paint,0,-43,251,175,137,159,59)
soft('Suit',paint,0,-24,251,83,72,81,.9,20)
box('Belt',trim,0,-23,203,162,140,27,12)
for side in (-1,1):
    ball('Knee',paint,side*55,61,171,47,70,36)
    ball('Boot',trim,side*52,117,153,38,42,31)
    bend('Upper sleeve',paint,[(side*57,-20,286,24),(side*76,-4,278,31),(side*96,15,253,31),
                             (side*99,36,244,30),(side*94,60,244,28)],16)
    bend('Piping',stripe,[(side*77,-21,308,5),(side*97,-8,295,6),
                          (side*119,15,269,6),(side*125,38,257,6),(side*116,58,254,6)])
    rod('Harness',trim,(side*70,-30,300),(side*43,39,206),8)
rod('Column',shade,(0,164,177),(0,110,232),14)
cycle('Handlebars',(0,107,228),(0,5,0),parent='Pilot')
wheel=ring('Steering wheel',rubber,(0,107,229),12,70,1,28)
for v in wheel.data.vertices:
    v.co.y-=(v.co.z-Z0-229)*.58
for side in (-1,1):
    rod('Steering wheel',shade,(0,107,228),(side*60,100,240),7)
    rod('Sleeve',paint,(side*99,38,242),(side*84,79,251),29)
    rod('Glove band',stripe if kind!='kestrel' else paint,(side*88,66,249),(side*80,83,251),30)
    ball('Grip',milk,side*69,91,254,32,31,31)
    for j in range(3):
        rod('Finger',milk,(side*(62+j*7),116,274-j*14),(side*(43+j*7),119,261-j*14),8.4)
    rod('Thumb',milk,(side*76,96,273),(side*50,97,258),11)
ball('Horn',trim,0,112,229,19,19,19)
m.active='Pilot'
cloth = stripe if kind in ('kestrel','ember','saffron') else milk if kind in ('moss','thistle') else paint
for j in range(2):
    scarf=ball('Scarf',cloth,0,-34,324+j*17,86-j*3,81,22,26)
    for v in scarf.data.vertices:
        v.co.z+=v.co.x*(.12 if j else -.12)
if kind not in ('mantis','pewter'):
    cycle('Scarf',(38,-94,325),(4,3,5),parent='Pilot',freq=2)
    for i in range(2):
        fin('Streamer',cloth,[(x,y,z-i*offset,w,h) for x,y,z,w,h,offset in [
            (35,-82,332,19,19,0),(77,-129,326,18,20,10),(99,-171,318,16,18,12),
            (119,-204,330,14,17,16),(140,-244,353,13,18,21),(157,-266,362,12,17,26),
            (162,-287,364,10,12,31),(170,-309,355,8,8,34),(178,-315,351,1,2,35)]],12)

# Curvature of the visor follows the shell instead of clipping through an
# ellipsoid. The painted stripe is an enamel ribbon over the same surface.
cx=-42
cz=458
cw,cd,ch=134,135,120
e=.79 if kind!='pewter' else .52
cycle('Helmet',(0,cx,351),(1.9,-1.5,5),(0,0,2),'Pilot')
soft('Helmet',paint,0,cx,cz,cw,cd,ch,e,40)
ball('Collar',black,0,cx,349,84,84,15)
def on_head(x,z,depth=0,sgn=1):
    d=(max(0,1-abs(x/cw)**(2/e)-abs((z-cz)/ch)**(2/e)))**(e/2)
    return cx+sgn*(cd*d+depth)

def shield(name,mat,w,h,depth):
    rows=[]
    for k in range(1,13):
        f=k/12
        row=[]
        for i in range(40):
            q=i*TAU/40
            x=w*power(cos(q),.60)*f
            z=413+h*power(sin(q),.76)*f+17*(x/w)**2
            if sin(q)>0:
                z-=10*(1-abs(x/w))**3*sin(q)
            # Wrap around the temples to meet the ear cups.
            a=abs(x/115)
            phi=.77*a**(1/e)+.22*a**5
            scale=(max(.001,1-abs((z-cz)/ch)**(2/e)))**(e/2)
            y=cx+(cd*scale+depth+6*(1-f*f))*cos(phi)**e
            px=(cw*scale+depth)*sin(phi)**e
            row.append(xyz(copysign(px,x),y,z))
        rows.append(row)
    # Two closed edges at the same depth would introduce a spurious flat back.
    n=len(rows[0])
    faces=[tuple(range(n))]+[(k*n+i,k*n+(i+1)%n,(k+1)*n+(i+1)%n,(k+1)*n+i)
                        for k in range(len(rows)-1) for i in range(n)]
    m.mesh(name,mat,[p for row in rows for p in row],faces,smooth=True)
shield('Visor trim',steel if kind=='cobalt' else trim,115,70,3)
shield('Gasket',black,111,67,6)
shield('Visor',glass,106,63,9)
for side in (-1,1):
    ball('Eye',eye,side*41,on_head(41,411,14),411,8.6,5,23)
    turn('Ear',stripe if kind in ('kestrel','saffron') else steel if kind=='cobalt' else trim,
         side*104,-49,421,[(1,35),(9,48),(18,53),(32,53),(42,49),(46,42)],side)
    turn('Ear insert',cap if kind not in ('cobalt','ember') else glass,
         side*150,-49,421,[(0,38),(5,36),(9,30),(12,18),(13,3)],side)
    ring('Rim',amber if kind=='kestrel' else stripe,(side*151,-49,421),3,33,0,28,6)

def center_line(shift,half,arc=4.2,mat=stripe):
    rows=[]
    for j in range(49):
        q=.17+j*arc/48
        z=ch*power(sin(q),e)
        y=cd*power(cos(q),e)
        rows.append([xyz(x,cx+y*((1-abs(x/cw)**(2/e))**(e/2)+.014),
                         cz+z*((1-abs(x/cw)**(2/e))**(e/2)+.014))
                     for x in (shift-half,shift,shift+half)])
    faces=[(j*3+i,j*3+i+1,j*3+i+4,j*3+i+3) for j in range(len(rows)-1) for i in range(2)]
    m.mesh('Helmet stripe',mat,[p for row in rows for p in row],faces,smooth=True)
if kind=='kestrel':
    center_line(0,26)
    fin('Cere',amber,[(0,y,z,w,h) for y,z,w,h in [
        (57,486,42,25),(86,480,43,32),(97,479,38,28),(109,471,31,23),
        (117,462,22,18),(121,452,11,12),(122,441,3,4)]],20)
    for side in (-1,1):
        for i in range(3):
            fin('Wing',stripe,[(side*(x-i*dx),y+i*dy,z-i*dz,w,h) for x,y,z,w,h,dx,dy,dz in [
                (124,-55,446,13,17,0,0,25),(140,-88,467,19,18,0,0,27),(156,-122,482,17,18,2,6,30),
                (172,-157,500,12,14,6,13,38),(181,-178,518,6,8,9,18,45),(184,-185,531,1,2,11,19,52)]])
    cycle('Plume',(0,-18,556),(3,5,1),parent='Helmet',freq=2)
    for j in range(2):
        fin('Crest',stripe,[(x,y,z-j*gap,w,h) for x,y,z,w,h,gap in [
            (0,1,561,11,10,0),(0,-10,579,25,12,12),(4,-44,604,31,17,15),
            (9,-73,624,31,21,24),(19,-98,636,27,21,33),(32,-132,644,20,17,34),
            (44,-162,649,10,10,41),(52,-190+26*j,649,2,2,43)]])


def side_band(s,mat,width):
    fin('Livery',mat,[(s*x,y,z,5,h*width) for x,y,z,h in [
        (147,-163,214,4),(150,-120,197,9),(152,-80,175,10),
        (154,-44,148,12),(154,23,136,11),(152,80,133,9),(149,127,144,3)]],10)

def brow(mat):
    for s in (-1,1):
        bend('Brow',mat,[(s*x,on_head(x,z,5),z,r)
            for x,z,r in [(0,454,10),(34,476,10),(62,486,11),(89,490,11),
                          (105,488,10),(116,474,9),(124,458,6)]],12)

def rear_ribbon(s,mat):
    bend('Helmet flash',mat,[(s*x,on_head(x,z,1,-1),z,r)
            for x,z,r in [(0,417,13),(32,441,13),(63,467,13),(84,490,10),(99,516,1)]],10)

def ray(label,mat,base,normal,length,width,count=8,reach=.43,curve=0):
    # Radial forged inserts in a plane normal to the hub or nose.
    from mathutils import Vector
    base=Vector(xyz(*base))
    axis=Vector(normal).normalized()
    u=axis.cross(Vector((0,0,1))).normalized()
    v=axis.cross(u)
    for i in range(count):
        angle=i*TAU/count
        tangent=u*cos(angle)+v*sin(angle)
        radial=v*cos(angle)-u*sin(angle)
        rings=[]
        for t,r in ((reach,.15),(.58,.87),(.69,1),(.81,.85),(.94,.44),(1,.04)):
            point=base+radial*(length*t)+axis*(t*width*.45-curve*t*t)
            rings.append([point+(tangent*cos(q*pi/4)+axis*sin(q*pi/4)*.58)*width*r for q in range(8)])
        m.loft(label,mat,rings,smooth=True)

if kind=='mantis':
    m.active='Chassis'
    for s in (-1,1):
        side_band(s,stripe,.66)
        fin('Mandible',paint,[(s*x,y,z,w,h) for x,y,z,w,h in [
            (54,267,124,41,56),(49,330,105,46,45),(45,361,98,38,33),(36,381,101,26,26),
            (30,397,113,16,23),(27,401,136,12,25),(21,396,158,7,19),(18,382,178,2,3)]])
        for x0 in (-1,1):
            bend('Twin bar',stripe,[(s*(x+t*x0),y,z,w) for x,y,z,w,t in [
                (72,222,211,3,7),(65,259,204,6,9),(56,307,181,6,9),(44,349,150,6,10),
                (39,378,135,5,8),(34,393,145,3,7),(28,396,158,1,4)]])
        bend('Claw',paint,[(s*x,-293,z,r) for x,z,r in [(151,282,18),(182,283,24),
             (200,289,21),(217,301,15),(226,322,9),(226,344,2)]])
        bend('Tip',stripe,[(s*x,-289,z,r) for x,z,r in [(150,296,3),(184,301,6),
             (202,305,6),(216,314,5),(223,332,3),(226,344,2)]])
        m.active='Pilot'
        cycle('Wing'+str(s),(56*s,-91,279),(8*s,4,6*s),parent='Pilot',freq=2)
        membrane=m.material('Cicada','cfff87',.28,.32)
        for j in range(2):
            sections=[(s*x,y+j*18,z-j*gap,w,h) for x,y,z,w,h,gap in [
                (54,-97,281,8,5,0),(74,-131,293,10,9,13),(102,-165,312,13,16,24),
                (121,-198,335,14,18,37),(145,-223,347,11,16,42),(162,-239,361,2,3,44)]]
            fin('Vein',membrane,sections)
            bend('Leading edge',paint,[(x,y,z+h,2) for x,y,z,w,h in sections],6)
        m.active='Helmet'
        center_line(s*15,10)
        import bpy
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=3,radius=1)
        crystal=bpy.context.object
        m.mesh('Compound eye',cap,[xyz(s*(145+24*t.co.x),-49+43*t.co.y,421+43*t.co.z)
               for t in crystal.data.vertices],[tuple(t.vertices) for t in crystal.data.polygons])
        bpy.data.objects.remove(crystal,do_unlink=True)
        cycle('Sensor'+str(s),(22*s,32,554),(3,4*s,6*s),parent='Helmet')
        bend('Antenna',trim,[(x*s,y,z,r) for x,y,z,r in [(19,33,546,8),(27,34,575,7),
                (32,31,590,6.5),(40,28,603,6),(50,22,615,5.5),(60,15,624,5),(72,3,633,5),
                (87,-12,640,4),(99,-26,643,4),(111,-40,644,4),(131,-68,640,4)]])
        ball('Sensor',cap,s*132,-66,640,14,19,7)
        m.active='Chassis'
    m.active='Helmet'
    brow(stripe)

if kind=='cobalt':
    m.active='Chassis'
    fin('Inlet cone',steel,[(0,y,z,w,h) for y,z,w,h in [
        (292,108,62,48),(310,108,71,70),(330,105,68,64),(360,98,57,54),
        (399,85,20,21),(416,81,5,6)]],24)
    for s in (-1,1):
        strip('Arrow',stripe,[(s*x,y,z,w,d) for x,y,z,w,d in [
            (70,126,217,2,1),(57,164,232,10,2),(39,212,228,17,2),
            (25,267,214,19,3),(9,312,185,16,3),(0,325,174,10,2)]])
        x=s*197
        fin('Turbine',steel,[(x,y,143,r,r) for y,r in [(-110,37),(-53,53),
            (9,60),(52,62),(74,62),(84,58),(84,47),(79,46)]],24)
        for y,r in [(-44,54),(24,61)]:
            ring('Service band',stripe,(x,y,143),4,r,1,24,6)
        rod('Intake',glass,(x,70,143),(x,81,143),46,24)
        cycle('Compressor'+str(s),(x,80,143),(0,75,0),parent='Chassis',freq=2)
        ray('Blade',steel,(x,84,143),(0,1,0),45,5,12,.21)
        ball('Cone',steel,x,84,143,12,18,12)
        m.active='Chassis'
        m.loft('Tail fin',paint,[[xyz(s*w,y,z) for y,z in
              [(-269,285),(-377,285),(-413,404),(-382,404)]] for w in [194,208]],4)
        m.loft('Trim',stripe,[[xyz(s*w,y,z) for y,z in
              [(-297,310),(-388,329),(-394,350),(-312,333)]] for w in [193,209]],2)
        rod('Silver tip',steel,(s*201,-381,402),(s*201,-411,402),7)
        m.active='Helmet'
        ray('Impeller',plasma,(s*165,-49,421),(s,0,0),37,3.5,12,.3)
        ball('Cone',steel,s*166,-49,421,9,14,14)
        rear_ribbon(s,stripe)
        m.active='Chassis'
    m.active='Helmet'
    brow(steel)
    fin('NACA duct',paint,[(0,y,z,w,h) for y,z,w,h in [
        (-125,545,17,5),(-92,562,42,17),(-50,578,55,22),
        (3,585,58,29),(69,584,56,33),(92,582,53,30)]])
    box('Scoop',steel,0,92,581,111,24,63,15)
    box('Intake',black,0,102,581,92,12,45,9)
    for z in (571,584):
        box('Louvre',shade,0,108,z,84,5,3)


if kind=='ember':
    m.active='Chassis'
    ember=m.material('Flame','ff5b04',.28,.24)
    for s in (-1,1):
        for j in range(4):
            y=84-j*46
            bend('Header',steel,[(s*139,y,53,14),(s*162,y,50,14),(s*171,y-14,58,14),
                 (s*178,y-32,91,14),(s*183,y-46,109,15)],16)
            rod('Outlet',black,(s*182,y-43,106),(s*184,y-48,112),11,16)
        for j in range(3):
            strip('Blaze',stripe,[(s*(x+j*30),y-j%2*22,z-j*6,w,b) for x,y,z,w,b in [
                (0,355,143,14,2),(2,323,188,22,6),(1,299,207,19,4),(13,271,220,14,3),
                (14,244,226,9,2),(7,222,233,1,0)]])
        side_band(s,stripe,1.1)
        for j in range(2):
            bend('Flame',stripe,[(s*154,81,145,12),(s*155,53,152,14),(s*154,31,142+j*18,8),
                 (s*154,4,136+j*22,6),(s*154,-33,134+j*25,1)])
        bend('Splitter',stripe,[(s*148,356,34,7),(s*89,369,34,7),(s*67,377,58,7),
                 (s*53,377,71,7),(0,377,71,7)])
        m.active='Helmet'
        rear_ribbon(s,stripe)
        for i in range(2):
            bend('Tongue',stripe,[(x*s,on_head(x,z,6,-1),z,w) for x,z,w in [
                (64,469,11),(72-i*23,491+i*7,9),(87-i*30,511+i*11,1)]])
        for i in range(-1,2):
            bend('Flame',ember,[(s*165,-49,403,13),(s*165,-49+13*i,418,11),
                     (s*165,-49+18*i,453-16*abs(i),2)])
        ball('Fire',stripe,s*168,-49,411,6,11,14)
        m.active='Chassis'
    m.active='Helmet'
    brow(stripe)
    cycle('Crown',(0,12,549),(1,-3,0),parent='Helmet',freq=2)
    for j in range(3):
        sections=[(x+j*29,y-j*53,z-j*48,w*1.16,h*1.17) for x,y,z,w,h in [
            (0,48,530,11,20),(-5,27,559,29,31),(-6,3,589,40,37),(-1,-26,618,38,32),
            (8,-59,640,26,23),(21,-93,656,17,12),(41,-135,666,3,3)]]
        if j==2:
            sections[-1]=(110,-242,589,1,2)
            sections[0]=(42,-67,485,23,15)
        fin('Flame',ember,sections)
        fin('Flare',stripe,[(x-3,y,z+h*.47,w*.87,h*.65) for x,y,z,w,h in sections[2:]],12)

if kind=='saffron':
    m.active='Chassis'
    honey=m.material('Sunlight','ffb609',.43,.26,.55)
    shine=m.material('Solar flare','fff19c',.22,.24,1.5)
    strip('Sun stripe',stripe,[(0,y,z+h+1,31,2) for y,z,w,h in nose])
    ball('Seal',stripe,0,348,116,84,42,81,28)
    ray('Daylight',amber,(0,390,116),(0,1,0),68,9,curve=17)
    ball('Sun',amber,0,386,111,37,17,37)
    ball('Reflection',honey,0,396,111,30,13,30)
    for s in (-1,1):
        side_band(s,stripe,1.25)
        fin('Stabilizer',paint,[(s*193,y,z,w,h) for y,z,w,h in [
            (-370,307,4,5),(-357,305,10,21),(-331,300,13,29),
            (-292,292,13,22),(-264,286,10,11),(-258,281,3,4)]])
        m.active='Helmet'
        ray('Rays',shine,(s*163,-49,421),(s,0,0),35,4)
        ball('Solar pearl',shine,s*165,-49,421,6,13,13)
        m.active='Chassis'
    m.active='Helmet'
    brow(stripe)
    ball('Sun',stripe,0,-178,458,29,10,29)
    ray('Star',stripe,(0,-176,458),(0,-1,0),83,13,4,curve=26)
    center_line(0,23,1.57)
    cycle('Halo',(0,cx,612),(4,-2,1),(0,0,9),'Helmet')
    ring('Halo',honey,(0,cx,612),11,111,2,48,10)
    ring('Bloom',shine,(0,cx,617),3,119,2,48,6)

if kind=='thistle':
    pearl=m.material('Pearlescent','e2cde8',.65,.23)
    plum=m.material('Damson','751686',.38,.22)
    m.active='Chassis'
    fin('Keel',plum,[(0,y,z,w,h) for y,z,w,h in [
        (288,142,100,53),(350,97,79,47),(376,72,58,46),(392,60,29,33),(398,35,4,13)]])
    ray('Bloom',stripe,(0,322,178),(0,.57,.82),68,26,5,.06,16)
    ball('Pollen',amber,0,335,186,12,12,12)
    for s in (-1,1):
        bend('Chine',pearl,[(s*x,y,z,r) for x,y,z,r in [(1,393,42,10),(24,391,69,18),
            (62,367,111,15),(96,317,140,13),(119,267,158,12),(124,224,172,3)]])
        side_band(s,pearl,1.28)
        bend('Barb',stripe,[(s*176,-295,286,10),(s*199,-315,290,16),(s*209,-335,309,13),
                             (s*214,-353,326,8),(s*211,-370,351,1)])
        bend('Spine',pearl,[(0,-344,214,9),(s*8,-349,258,12),(s*37,-351,278,10),
                             (s*88,-354,285,9),(s*179,-354,286,3)])
        m.active='Helmet'
        ray('Flower',stripe,(s*161,-49,421),(s,0,0),57,23,5,.04)
        ball('Pollen',amber,s*179,-49,421,8,12,12)
        for j in range(6):
            ball('Pollen',amber,s*176,-49+14*sin(j*pi/3),421+14*cos(j*pi/3),4,4,4,8)
        m.active='Chassis'
    m.active='Helmet'
    brow(pearl)
    for s in (-1,1):
        bend('Crown',pearl,[(x*s,on_head(x,z,1,-1),z,r) for x,z,r in [
            (1,377,3),(12,412,10),(24,445,18),(43,479,22),(65,506,23),(91,520,13),(106,521,2)]])
    for s in (-1,1):
        bend('Tiara',pearl,[(s*x,on_head(x,z,5),z,r) for x,z,r in [
            (1,453,4),(21,495,14),(51,525,18),(74,536,15),(91,546,1)]])
    cycle('Crest',(0,27,544),(1,5,0),parent='Helmet')
    for j in range(-2,3):
        k=abs(j)
        sections=[(x+j*w0,y-16*k,z-46*k,w,h) for x,y,z,w0,w,h in [
            (0,67,498,1,4,17),(0,41,539,10,17,22),(2,17,575,21,22,22),(8,-40,608,29,28,26),
            (18,-90,632,36,26,23),(24,-137,649,40,19,17),(38,-175,656,42,12,11),(51,-208,662,49,1,1)]]
        fin('Plume',plum,sections)
        fin('Tip',stripe,[(x,y,z+h*.5,w*.92,h*.62) for x,y,z,w,h in sections[-4:]],12)


if kind=='pewter':
    m.active='Chassis'
    box('Push bar',steel,0,365,55,331,87,70,18)
    box('Radiator',black,0,385,105,192,48,95,28)
    for j in range(4):
        box('Louver',shade,0,409,80+15*j,154,5,6)
    for s in (-1,1):
        box('Marker',stripe,s*150,370,58,30,87,70,6)
        box('Guard',steel,s*110,408,54,69,36,65,6)
        box('Belly',trim,s*123,-6,83,87,239,122,16)
        for i in range(3):
            x=s*167
            y=-82+i*56
            m.loft('Caution',stripe,[[xyz(x+k,y+t,z) for t,z in [(0,41),(33,41),(-4,87),(-37,87)]]
                                      for k in (-2,2)],1)
        for j in (-1,1):
            ball('Bolt',shade,s*(111+j*18),430,56-j*13,8,6,8,8)
        bend('Rock rail',steel,[(s*x,y,z,12) for x,y,z in [
            (109,398,53),(103,391,132),(131,279,217),(164,224,222),(164,155,222),
            (164,103,195),(164,70,164),(164,-55,166),(164,-121,226),
            (161,-181,254),(161,-268,251),(134,-338,184)]],12)
        bend('Spoiler mount',steel,[(s*110,-145,218,14),(s*99,-211,303,14),
             (s*96,-232,312,14),(s*95,-324,312,14),(s*95,-362,242,14)],12)
        box('Fin',shade,s*201,-301,314,40,137,78,14)
        for i in (0,1):
            y=-310+44*i
            bend('Marker',stripe,[(s*221,y-9,332,8),(s*221,y+9,314,8),(s*221,y-9,294,8)],7)
        m.active='Pilot'
        box('Pauldron',steel,s*95,2,288,92,94,47,12)
        for x in (64,122):
            ball('Bolt',shade,s*x,49,294,7,5,7,8)
        m.active='Helmet'
        box('Ear defender',steel,s*145,-50,433,60,122,114,28)
        box('Recess',shade,s*174,-50,433,9,64,63,22)
        for j in (-1,1):
            for k in (-1,1):
                ball('Bolt',shade,s*177,-50+j*43,433+k*33,6,7,7,8)
        for i in range(2):
            z=518-i*36
            for side in (-1,1):
                bend('Chevron',stripe,[(side*x,on_head(x,z+dz,5,s),z+dz,11)
                    for x,dz in [(1,-4),(25,7),(51,20)]],8)
        m.active='Chassis'
        for y,z in [(168,235),(237,223)]:
            bend('Mark',stripe,[(0,y+35,z-4,12),(s*54,y-10,z-1,11)],8)
    m.active='Helmet'
    center_line(0,57,4.04,shade)
    ball('Base',trim,-131,-62,475,22,22,18)
    rod('Antenna',black,(-131,-62,471),(-140,-81,603),11)
    beacon=m.material('Beacon','ffba07',.14,.23,2.4)
    cycle('Beacon',(-140,-81,604),(0,0,90),parent='Helmet')
    rod('Amber signal',beacon,(-140,-81,600),(-140,-81,627),21,20)
    ball('Beacon cap',beacon,-140,-81,624,21,21,18)

if kind=='moss':
    m.active='Chassis'
    leaf=m.material('Sprout','90d609',.19,.3)
    lemon=m.material('Pollen','ffd85c',.14,.23,.41)
    soft('Nose',paint,0,299,123,155,87,83,.78)
    strip('Flash',stripe,[(0,y,z,21,2) for y,z in [
        (147,237),(184,233),(235,222),(302,211),(353,199),(370,182)]])
    for s in (-1,1):
        side_band(s,stripe,1.25)
        for y,r in [(202,fore),(-213,aft)]:
            rows=[]
            for j in range(17):
                q=((.24+j*.52/16) if y>0 else (.07+j*.93/16))*pi
                rows.append([xyz(s*(axle+dx),y+cos(q)*(r+h),r+sin(q)*(r+h)) for dx,h in [
                    (-65,9),(-69,26),(-62,33),(0,38),(53,32),(57,25),(54,14),(42,8),(-18,7)]])
            m.loft('Fender',stripe,rows,smooth=True)
        ball('Pod',paint,s*97,326,161,54,51,55,20)
        for mat,y,r in [(steel,373,42),(amber,379,34),(lemon,383,30),(milk,388,18)]:
            rod('Headlamp',mat,(s*97,y-10,161),(s*97,y,161),r,24)
        ball('Running light',lemon,s*111,371,78,16,9,16)
        bend('Grin',trim,[(s*x,388-x*x*.001,z,4.8) for x,z in [(0,89),(21,90),(43,96),(56,110)]])
        ball('Cheek',trim,s*56,385,110,6,5,6)
        fin('Leaf',leaf,[(s*181,y,z,w,h) for y,z,w,h in [
            (-401,346,2,3),(-388,336,7,12),(-362,317,19,27),
            (-331,307,25,32),(-294,290,26,23),(-244,282,8,7)]])
        m.active='Helmet'
        ball('Orb',paint,s*83,13,543,56,54,54,24)
        ball('Goggle',stripe,s*85,49,545,51,37,49,24)
        ball('Glass',glass,s*85,69,548,33,25,33,24)
        ball('Gleam',milk,s*80,92,562,11,6,9)
        ball('Freckle',lemon,s*103,45,395,19,13,20)
        fin('Insignia',stripe,[(s*x,y,z,w,h) for x,y,z,w,h in [
            (0,-180,441,5,15),(10,-181,458,12,11),(24,-179,469,10,10),(37,-174,478,3,3)]],10)
        m.active='Chassis'
    m.active='Helmet'
    center_line(0,20,2.73)
    brow(paint)
    cycle('Sprout',(0,cx,569),(3,-8,1),parent='Helmet')
    rod('Stem',leaf,(0,cx,565),(0,cx,606),8)
    for s in (-1,1):
        fin('Leaf',leaf,[(s*x,y+s*dx,z,w,h) for x,y,z,w,h,dx in [
            (0,-42,591,3,4,0),(18,-52,610,18,16,11),(43,-72,625,29,25,21),
            (61,-95,634,26,23,23),(78,-118,636,14,11,24),(87,-143,630,2,2,22)]])
        bend('Vein',stripe,[(s*x,y+s*d,z,2.4) for x,y,z,d in [
            (12,-36,610,7),(31,-46,623,16),(60,-73,634,18),(85,-120,632,22)]])

m.rig()
m.armature.animation_data.action.name=kind.title()+' • rolling start'
m.studio(952,'--render' in sys.argv,beauty=(-.67,1,.25),lights=RESCUE_LIGHTS+[
    ('Light tent',(-.91,-.62,.48),30,'ffe8d3'),('Diffuser',(-1,.11,-.34),15,'dddfff')])
m.export('zephyr-circuit/assets/models',bake_ao=37,frame_step=3)
