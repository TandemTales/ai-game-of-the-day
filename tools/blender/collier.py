"""Copperhead colliery runner. Build from the repository root in Blender 5.1.
blender -b -t 8 --python-exit-code 5 -P tools/blender/collier.py -- --proof
The drawing uses half-resolution sheet coordinates with positive depth
towards the face and a common horizontal through the top of the sheet.
"""
from pathlib import Path
from math import pi,tau,cos,sin,atan2,radians,degrees,sqrt,acos,asin,exp
import sys
from mathutils import Matrix,Vector,Quaternion
sys.path.insert(0,str(Path(__file__).resolve().parent))
from atelier import Model,bpy,BUILD
from turning import X,D,V,workshop

args=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
m=Model('collier')
scene=m.scene
def P(x,d,v):return Vector((x,-d,256-v))
def xyz(p):return p.x,-p.y,256-p.z
def part(bone):m.active=bone
def clamp(t,a=0,b=1):return max(a,min(b,t))
def ease(a,b,t):
    u=clamp((t-a)/(b-a))
    return u*u*(3-2*u)
def signed(x,q):return (-1 if x<0 else 1)*abs(x)**q

def curve(keys):
    slopes=[(v-y)/(u-x) for (x,y),(u,v) in zip(keys,keys[1:])]
    tangents=[slopes[0]]+[2*a*b/(a+b) if a*b>0 else 0 for a,b in zip(slopes,slopes[1:])]+[slopes[-1]]
    def sample(t):
        for i,((a,b),(c,d)) in enumerate(zip(keys,keys[1:])):
            if t>c:continue
            u=clamp((t-a)/(c-a))
            return b+(d-b)*u*u*(3-2*u)+(c-a)*u*(u-1)*((u-1)*tangents[i]+u*tangents[i+1])
        return keys[-1][1]
    return sample

def series(stations):
    return [curve([(s[0],s[j]) for s in stations]) for j in range(1,len(stations[0]))]

def rotation(axis,deg):
    return Matrix.Rotation(radians(deg),3,axis)
def about(p,a):
    return Matrix.Translation(p) @ a.to_4x4() @ Matrix.Translation(-p)

finishes={}
paintwork=m.material('Satin enamel','ffffff',.183,.413)
rail=m.material('Bronze','ffffff',.71,.255)
ebonite=m.material('Rubber','ffffff',.047,.57)
porcelain=m.material('Porcelain','ffffff',.035,.316)

def paint(name,ink,finish=paintwork,glow=0):
    shader=finish.node_tree.nodes['Principled BSDF'].inputs
    finishes[name]=finish
    return m.material(name,ink,shader['Metallic'].default_value,shader['Roughness'].default_value,glow)


teal=paint('Verdigris','7ca698')
dark=paint('Undercoat','447469')
dull=paint('Fired copper','84512c',rail)
orange=paint('Apricot','f78e39')
seam=paint('Edge','1a1512',ebonite)
rubber=paint('Graphite','49413a',ebonite)
brass=paint('Spun brass','e3a35a',rail)
shadow=paint('Smoking','725034',rail)
steel=paint('Steel','494644',rail)
ivory=paint('Warm bone','fff1d2',porcelain)
black=paint('Obsidian','161215',porcelain)
glass=paint('Eye light','fff8e1',porcelain,.55)
ember=paint('Core','ff7f0c',porcelain,.15)
mint=paint('Thermometer','79ffbc',porcelain,.65)
spin,cyl,tube,bead,box,dot,bolt,pipe=workshop(m,P,brass)

def toolmarks(mat,amount):
    # A faint cast texture for the close-ups. Game geometry under the dial
    # and behind each eye remains solid when the material is consolidated.
    nt=mat.node_tree
    inputs=nt.nodes['Principled BSDF'].inputs
    grain=nt.nodes.new('ShaderNodeTexNoise')
    grain.inputs['Scale'].default_value=66
    grain.inputs['Detail'].default_value=3.5
    bump=nt.nodes.new('ShaderNodeBump')
    bump.inputs['Strength'].default_value=amount
    bump.inputs['Distance'].default_value=.77
    nt.links.new(grain.outputs['Fac'],bump.inputs['Height'])
    nt.links.new(bump.outputs['Normal'],inputs['Normal'])
for mat in [teal,dark,orange,brass,steel]:toolmarks(mat,.44 if mat!=brass else .22)

def spindle(label,mat,a,b,stations,n=32):
    # Rolled shoulders, seams and ferrules in a local lathe frame.
    p=P(*a)
    v=P(*b)-p
    o=v.orthogonal().normalized()
    q=v.normalized().cross(o)
    rings=[]
    for k,r in stations:
        rings.append([p+v*k+r*(o*cos(i*tau/n)+q*sin(i*tau/n)) for i in range(n)])
    return m.loft(label,mat,rings,smooth=True)
def cap(label,mat,a,b,lo,hi,r,r2=None,n=32):
    h=r if r2 is None else r2
    f=min(.066,(hi-lo)*.34)
    return spindle(label,mat,a,b,[(lo,r*.925),(lo+.31*f,r*.978),(lo+f,r),
        (hi-f,h),(hi-.31*f,h*.978),(hi,h*.925)],n)
def rounded(label,mat,c,rx,rd,rv,n=32,k=18):
    return m.loft(label,mat,[[P(c[0]+rx*cos(t)*cos(i*tau/n),c[1]+rd*cos(t)*sin(i*tau/n),c[2]+rv*sin(t))
        for i in range(n)] for t in [-1.569+3.138*j/k for j in range(k+1)]],smooth=True)
def sphere(label,mat,c,r,n=28):
    return rounded(label,mat,c,r,r,r,n,n//2)
def turned(label,mat,stations,n=52,steps=57):
    x,d,rx,rd=series(stations)
    a=stations[0][0]
    b=stations[-1][0]
    return m.loft(label,mat,[[P(x(v)+rx(v)*cos(i*tau/n),d(v)+rd(v)*sin(i*tau/n),v)
                for i in range(n)] for v in [a+(b-a)*t/steps for t in range(steps+1)]],smooth=True)

# The shell is slightly broader than it is deep, with a flattened chin.
skull=[(74.6,0,-1,1,1),(75.5,0,-1,13.5,13),(78,0,-.7,25,24),
    (84,0,-.4,40,39),(94,0,0,54,53),(107,0,.4,67.4,65.8),
    (125,0,1.2,79.5,76.2),(147,0,1,86.3,81.6),(160,0,0,87,83),
    (179,0,-1.5,85.6,82.6),(193,0,-1,81,78.5),(206,0,1,73,71.5),
    (219,0,3,61,58),(229,0,5,46,43),(234,0,5,35,33),
    (236.7,0,4,19,18),(237,0,4,.21,.21)]
_,bias,radius,deep=series(skull)

def shell(a,v,lift=0):
    return P((radius(v)+lift)*sin(a),bias(v)+(deep(v)+lift)*cos(a),v)
def wire(label,mat,pts,g=2,n=10):
    return pipe(label,mat,[xyz(p) for p in pts],g,n)
def socket(s):
    part('Head')
    # Conform the wide bezels to the radius of the face rather than
    # relying on intersecting spheres at the temples.
    def patch(label,mat,x0,v0,rx,rv,depths,n=64):
        rings=[]
        for r,h in depths:
            ring=[]
            for i in range(n):
                a=i*tau/n
                x=x0+r*rx*cos(a)
                v=v0+r*rv*sin(a)
                ring.append(shell(.464*s+asin(x/86)+s*.061*(s*x/37)**4*clamp(s*x/17),v,h))
            rings.append(ring)
        m.loft(label,mat,rings,smooth=True)
    patch('Cast eyebrow',teal,0,157.4,38.73,39.1,[(1,-.56),(.977,.35),(.956,1.2),(.936,1.62),(.907,1),(.9,0)])
    patch('Gasket',seam,0,157.4,36.62,36.55,[(1,-.55),(.992,1.67),(.945,2.34),(.864,2.76),(.84,1.3),(.802,.93),(.7,.91),(.6,.92),(.5,.92),(.4,.92),(.3,.92),(.2,.92),(.1,.92),(.002,.93)])
    part('Face'+str(s))
    def lens(r):return 1.07+3.61*sqrt(max(0,1-r*r*.868))
    patch('Porcelain optic',ivory,0,157.4,31.16,32.29,[(1,1.44)]+[(r,lens(r)) for r in [.993,.98,.96,.91,.84,.77,.655,.538,.41,.27,.14,.003]])
    part('Pupil'+str(s))
    # The pupil is a convex insert, with one ivory pin in the highlight.
    eye=10.3 if s<0 else -6.7
    def iris(x,y,off):
        r=sqrt((x/32.45)**2+(y/32.29)**2)
        return shell(.464*s+asin(x/86)+s*.061*(s*x/37)**4*clamp(s*x/17),157.4+y,lens(r)+off)
    rings=[]
    for r,h in [(1,-.61),(.996,.14),(.946,.6),(.781,1.15),(.58,1.61),(.352,1.84),(.14,2.0),(.01,2.02)]:
        rings.append([iris(eye+14.28*r*cos(i*tau/44),3.7+16.76*r*sin(i*tau/44),h) for i in range(44)])
    m.loft('Pupil',black,rings,smooth=True)
    sphere('Catchlight',glass,xyz(iris(eye-4.51,-3.52,1.83)),3.39,18)

def head():
    part('Head')
    turned('Cast head',teal,skull,92,76)
    def scrape(a,v,rx,rv):
        # Chipped paint, traced on the enamel. The thin bare brass edge
        # and the darker oxidized center are separate in high resolution.
        profile=[(-1,.23),(-.64,-.47),(-.43,-.34),(.13,-1),(.36,-.4),(.7,-.31),
                 (1,-.21),(.6,.116),(.365,.74),(.051,.78),(-.15,.88),(-.4,.24),(-.72,.4)]
        rings=[]
        for r,h in [(1,-.77),(.96,.185),(.58,.25),(.06,.37)]:
            rings.append([shell(a+r*rx*u/62,v+r*rv*w-.36*r*rx*u,h) for u,w in profile])
        m.loft('Chip',shadow,rings)
    for i,j,k,l in [(-1.068,102,6.18,2.5),(-.936,101,2.61,1.12),
                      (-1.18,110,1.16,1.26),(-2.11,196,2.34,1.4),
                      (1.65,119,1.68,1.14),(2.9,115,2.93,1.49)]:
        scrape(i,j,k,l)
    for s in [-1,1]:
        socket(s)
    part('Head')
    lip=[shell((i-12)*.0189,212-7.03*((i-12)/12)**2,.24) for i in range(25)]
    wire('Smile',black,lip,3.14,14)
    for p in (lip[0],lip[-1]):sphere('Dimple',black,xyz(p),2.8,16)
    for s in [-1,1]:
        # Elliptic ear stems allow a little tilt at the temple.
        a=(s*71,-13.72,172)
        b=(s*96.43,-16,177.61)
        cap('Ear felt',seam,a,b,.26,.63,30,n=54)
        cap('Ear rim',brass,a,b,.512,.92,29.05,28.25,56)
        cap('Speaker gasket',seam,a,b,.895,.943,23.63,n=52)
        spindle('Speaker',rubber,a,b,[(.932,22.6),(.977,21.9),(1,20),(1.025,16.4),(1.053,10),(1.07,.1)],56)
    # The rear cap has a horizontal hinge seam which meets the two
    # meridian seams exactly under the speakers.
    wire('Rear join',seam,[shell(pi*.5+pi*i/74,173.5,-1.49) for i in range(75)],3.42)
    for s in [-1,1]:
        wire('Front join',seam,[shell(s*(1.89+.04*cos((v-140)/100)),v,-2.11-1.45*ease(99,82,v)) for v in range(82,233,2)],3.46)
        for v in [112,214]:
            bolt(xyz(shell(1.811*s,v,-1.7)),4.29,brass)
        bolt(xyz(shell(2.453*s,160,.56)),5.09,brass)
    a=(-44,-23,100)
    b=(-77.5,-57,52.4)
    cap('Antenna boss',seam,a,b,.04,.22,14.3,12.7)
    part('Beacon')
    cap('Aerial',rubber,a,b,.19,.94,10.8,6.45)
    # The spherical indicator has a dark, reflective rim at grazing
    # angles and an illuminated core when seen through the glass.
    nt=mint.node_tree
    face=nt.nodes.new('ShaderNodeNewGeometry')
    dot=nt.nodes.new('ShaderNodeVectorMath')
    dot.operation='DOT_PRODUCT'
    nt.links.new(face.outputs['Incoming'],dot.inputs[0])
    nt.links.new(face.outputs['Normal'],dot.inputs[1])
    ramp=nt.nodes.new('ShaderNodeValToRGB')
    marks=ramp.color_ramp.elements
    marks[0].position=.295
    marks[0].color=(.04,.026,.017,1)
    marks[1].color=(.32,1,.56,1)
    for pos,shade in [(.4,(.134,.109,.075,1)),(.583,(.016,.014,.012,1)),(.64,(.086,.55,.289,1)),(.78,(.156,.911,.419,1))]:
        marks.new(pos).color=shade
    nt.links.new(dot.outputs['Value'],ramp.inputs['Fac'])
    for socket_name in ('Base Color','Emission Color'):
        nt.links.new(ramp.outputs[0],nt.nodes['Principled BSDF'].inputs[socket_name])
    sphere('Beacon lens',mint,b,18.17,62)


def body():
    part('Chest')
    cyl('Neck',rubber,V,0,0,223,249,28)
    bead('Gasket',rubber,V,0,0,238,29.2,5.6)
    turned('Pressure vessel',teal,[(238,0,0,29,28),(246,0,0,32,32),(279,0,0,46,47),
        (303,0,-.6,51.83,52.8),(317,0,0,50.6,51),(325,0,0,47,48.4),(336,0,0,34,39),
        (340,0,0,21,32),(341,0,0,10,12)],68,40)
    rounded('Underbelly',dark,(0,0,314),48.25,50,34.3,52)
    a=(0,12,296)
    b=(0,56,288.25)
    cap('Liner',seam,a,b,.29,.763,29,30.7,52)
    cap('Outer rim',brass,a,b,.488,.878,30.51,30.3,64)
    cap('Socket',dull,a,b,.872,.902,25.96,n=56)
    cap('Inner rim',brass,a,b,.899,.934,24.97,n=56)
    spindle('Capacitor',ember,a,b,[(.92,23.6),(.958,23.49),(1.06,22.2),
        (1.113,19.44),(1.153,15),(1.17,11.3),(1.18,7.8),(1.196,.5)],64)
    rounded('Core fleck',glass,(6.6,62.67,278.5),3.71,1.72,3.43,19)

def shoulder(s):return (s*45,-6,257)
def elbow(s):return (s*68,-10,288)
def wrist(s):return (s*86,-12,323)
def hip(s):return (s*26,-4,334)
def knee(s):return (s*31,-7,384)
def ankle(s):return (s*35,-11,429)

def arm(s):
    tag=str(s)
    a,b,c=shoulder(s),elbow(s),wrist(s)
    part('Arm'+tag)
    sphere('Axle',rubber,a,18.6)
    railA=(s*24,-6,258)
    railB=(s*61,-6,258)
    cap('Shoulder hinge',brass,railA,railB,.214,.415,21.62,21.47,40)
    cap('Upper link',rubber,a,b,.125,.971,16.89,14.42)
    shoulder1=(s*45.9,-6,244)
    shoulder2=(s*54.4,-7,272)
    spindle('Epaulet',teal,shoulder1,shoulder2,[(-.14,1.21),(-.06,8.5),(.151,15.7),(.362,20.47),
        (.55,22.4),(.747,22.89),(.834,22.95),(.887,21.91),(.912,19.5)],44)
    cap('Epaulet edge',dull,shoulder1,shoulder2,.864,.925,21.62,21.09)
    bolt((64.78*s,-7,248.7),3.58)
    cap('Hinge brass',brass,a,b,.764,.911,14.41,14.78)
    part('Forearm'+tag)
    sphere('Elbow knuckle',rubber,b,13)
    cap('Elbow joint',brass,b,c,-.093,.048,13.27)
    cap('Flare',teal,b,c,.11,.922,15.07,18.72,36)
    cap('Bracelet',brass,b,c,.912,1.017,17.22,16.4,38)
    part('Hand'+tag)
    sphere('Wrist',rubber,c,13.6)
    rounded('Palm',teal,(s*90,-11,334),15.2,17,13.1)
    for j in [-1,0,1]:
        y=-11+j*12.2
        x=lambda a:s*(a-(3.2 if j else 0))
        z=2.16 if j else 0
        t1=(x(98.83),y,347.2-z)
        path=[(x(95),y,331),(x(97),y,335),(x(98.6),y,340),(x(98.83),y,346.85-z)]
        pipe('Outer claw',teal,path,7.16)
        sphere('Knuckle',rubber,t1,6.94,18)
        path=[(x(98.81),y,348-z),(x(98.2),y,353-z),(x(96),y,356-z),(x(93),y,358.88-z),
              (x(90),y,359.22-z)]
        pipe('Curl',teal,path,7.14)
        sphere('Tip',teal,path[-1],7.1,18)
    thumb=[(s*86,1,333),(s*80,3,335),(s*76,4,340)]
    pipe('Thumb',teal,thumb,8.09)
    sphere('Thumb joint',rubber,(s*75,4,341),7.75)
    digit=[(s*74.6,4,341.92),(s*74.42,4,344),(s*75.42,4,348.2)]
    pipe('Tip',teal,digit,7.9)
    sphere('Round pad',teal,digit[-1],7.86)

def leg(s):
    tag=str(s)
    a,b,c=hip(s),knee(s),ankle(s)
    part('Thigh'+tag)
    sphere('Hip',rubber,a,16.84)
    cap('Cup',rubber,a,b,-.23,.229,16.42,15)
    cap('Upper leg',teal,a,b,.164,.863,15.62,16.34)
    cap('Ring',shadow,a,b,.893,.933,15.5,14.42)
    part('Calf'+tag)
    sphere('Patella',rubber,b,16.02)
    cap('Midpoint',brass,b,c,-.114,.033,16.21)
    cap('Gaiter',teal,b,c,.169,1.02,16.96,21.57)
    cap('Last',shadow,b,c,.98,1.04,21,20)
    for v in (397,423):
        bolt((s*(47.8+(v-396)*.191),-10,v),4.4,brass)
    part('Foot'+tag)
    sphere('Ankle',rubber,c,14.79)
    x=s*36
    turned('Sole',rubber,[(448,x,3,28,39),(450,x,3,29.94,41.13),(459.8,x,3,29.94,41.36),(461,x,3,28.74,39.5)],
           44,10)
    turned('Instep',orange,[(423.83,x,8,3,4),(424.51,x,8,10,17),
        (430,x,6,21.88,28),(440,x,3,27.13,38.83),(449.82,x,3,28.84,40.41),
        (450.26,x,3,25.68,37.2)],46,21)
    turned('Welt',seam,[(449.5,x,3,29,40.8),(450.9,x,3,29.55,41),(451.5,x,3,29.12,40.7)],44,5)


# Model the three interchangeable tools in drawing space. Their rest
# positions sit on independent stands outside the character's AO radius.
tool_origin={
    'Cannon':P(-292,0,154),'Twin':P(-292,0,492),
    'Canopy':P(-292,0,850)}
for s in [-1,1]:
    for group in ('Tubes','Handles','Mount'):
        tool_origin[group+str(s)]=P(-292,0,850)
def tools():
    before=len(m.parts)
    leather=paint('Cuff','894c2e',paintwork)
    band=paint('Ink','292422',ebonite)
    nickel=paint('Lathed nickel','b0a9a2',rail)
    yellow=paint('Hazard','ffad10',paintwork)
    turquoise=paint('Pulse','25fbff',porcelain,1.02)
    for mat in [leather,nickel,yellow]:toolmarks(mat,.57)
    part('Cannon')
    tube('Liner',leather,D,0,159,-202,-113,58,82,6,64)
    for d in [-185,-144]:bead('Welt',shadow,D,0,159,d,80,2.7)
    cyl('Backing plate',steel,D,0,159,-143,-101,79,11,64)
    tube('Brace',steel,D,0,159,-125,-47,66,105,10,64)
    # Arched plate follows the upper fifth of the circular brace.
    cap_rings=[]
    for d,k in [(-119,1),(-115,3.3),(-108,5),(-69,5),(-62,3.3),(-59,1)]:
        ring=[]
        for r in [82,115+k]:
            for j in (range(25) if r<100 else reversed(range(25))):
                t=.804*(j-12)/12
                ring.append(P(r*sin(t),d,151-r*cos(t)))
        cap_rings.append(ring)
    m.loft('Top reinforcement',steel,cap_rings,smooth=True)
    for s in [-1,1]:
        rounded('Guard',steel,(s*87,-84,161),29,30,74,28)
    cyl('Lock',steel,D,0,159,-82,-17,82,9)
    cyl('Tape',band,D,0,159,-22,62,78,7,56)
    # Diagonal tape wound around the barrel.
    for i in range(6):
        layers=[]
        for d,r in [(-17,77),(-15,78.88),*((k,79.05) for k in range(-11,53,7)),(56,78.85),(58,77)]:
            a=tau*i/6+d/77
            theta=[a+.562*j/10 for j in range(11)]
            layers.append([P(k*cos(t),d,159+k*sin(t)) for k,u in [(r,theta),(r-6,theta[::-1])] for t in u])
        m.loft('Stripe',yellow,layers,smooth=True)
    spindle('Boss',steel,(0,56,159),(0,98,159),
            [(0,69),(.09,73),(.24,73.5),(.68,68.1),(.89,64.4),(1,55),(1,43)],60)
    tube('Recess',band,D,0,159,94,99,37,52)
    cyl('Cannon tube',steel,D,0,159,85,196,39)
    tube('Rim',nickel,D,0,159,169,202,32,43,4,52)
    cyl('Emitter',band,D,0,159,179,199,32)
    rounded('Polariser',turquoise,(0,197.5,159),27,5,27,44)
    rounded('Filament',glass,(0,202,159),9,1.2,9)

    part('Twin')
    box('Frame',steel,(0,0,438),(124,64,94),13)
    cyl('Manifold',steel,V,0,38,391,593,32,16)
    for d,v in [(38,462),(-67,487)]:
        spin('Regulator',steel,V,0,d,[(v-68,4),(v-63,19),(v-52,28),(v-40,32),(v+47,32),
                                      (v+59,28),(v+72,18),(v+78,3)])
        for k in [-35,46]:cyl('Tape',brass,V,0,d,v+k-6,v+k+6,33.5,3)
    box('Latch',nickel,(0,69,465),(105,67,46),11)
    for s in [-1,1]:
        x=s*86
        cyl('Exhaust cap',steel,V,x,0,324,353,44,12)
        cyl('Head',steel,V,x,0,342,391,63,14)
        cyl('Jacketing',nickel,V,x,0,380,477,72,7,60)
        cyl('Bottle',nickel,V,x,0,459,605,65,7,54)
        for v,r in [(376,72),(481,70),(599,66)]:
            cyl('Band',brass,V,x,0,v-7,v+7,r,4,48)
        spin('Jet',steel,V,x,0,[(602,46),(612,49),(641,58),(648,59),(652,55),(652,34)],44)
        cyl('Nozzle',ember,V,x,0,644,661,56,7,44)
        cyl('Pilot',glass,V,x,0,652,662,39,6)
        for t in [-.39,0,.39]:
            for k,g in [(70.1,9.35),(72.1,7.11)]:
                pts=[(x+sin(t)*k,-cos(t)*k,j) for j in [405,450]]
                surf=seam if g<9 else steel
                pipe('Slot',surf,pts,g,12)
                for p in pts:sphere('End',surf,p,g,12)

    part('Canopy')
    for obj in m.parts[before:]:
        if obj.vertex_groups[0].name=='Twin':
            obj.data.transform(Matrix.Rotation(pi,4,'Z'))
    # Teardrop lifting surface. The highest point sits behind the lamp
    # between the two streamlined housings.
    sections=[(-158,1,815,5),(-155,51,811,34),(-138,123,811,56),
         (-104,189,814,70),(-74,218,815,73),(-31,238,818,69),
         (3,239,819,63),(54,224,822,53),(104,179,836,34),
         (149,83,845,13),(158,27,846,8),(159,.4,846,1)]
    chord,center,camber=series(sections)
    def glider(t,d,lift=0):
        u=signed(cos(t),.87)
        z=signed(sin(t),1.15)
        return P(u*(chord(d)+lift),d,center(d)+z*(camber(d)+lift)+abs(u)**3*18)
    m.loft('Fairing',teal,[[glider(i*tau/74,d) for i in range(74)]
        for d in [-158+317*j/86 for j in range(87)]],smooth=True)
    for s in [-1,1]:
        a=[-158+317*i/60 for i in range(61)]
        wire('Bead',seam,[glider(pi*(1-s)/2,d,-1.14) for d in a],3.61)
        # Long panel divisions follow the span of the lifting surface.
        line=[]
        for i in range(73):
            u=sin((i-36)*pi/72)
            d=-144+293*(.5+.5*u)
            w=111-24*(1-u*u)
            t=acos(min(1,(w/chord(d))**(1/.87)))
            line.append(glider(pi*(1-s)/2-t*s,d,-1.76))
        wire('Bead',seam,line,3.22)
        x=181*s
        spin('Blister',teal,D,x,838,[(-147,24),(-134,39),(-98,49),(-67,50),(-14,45),
                                 (26,40),(76,40),(112,34),(113,21)])
        for o in [-1,1]:
            h=-146 if o<0 else 112
            cyl('Gasket',seam,D,x,838,h-9*o,h+4*o,31)
            tube('Lens rim',brass,D,x,838,h+5*o,h-14*o,23,33,3)
            rounded('Lens',ember,(x,h-o*2,838),22,13,22)
        part('Mount'+str(s))
        cyl('Mount',brass,V,102*s,-41,865,896,21,4)
        part('Tubes'+str(s))
        cyl('Telescopic rail',steel,V,102*s,-41,890,932,12.5,4,24)
        part('Handles'+str(s))
        pipe('Grip',steel,[(102*s,-41,907),(102*s,-41,941),(48*s,-41,941)],13,18,19)
        for i in range(4):
            cyl('Grip',rubber,X,-41,941,s*(29+14*i),s*(43+14*i),15.2,4,28)
        part('Canopy')

    for obj in m.parts[before:]:
        obj.data.transform(Matrix.Translation(Vector((-292,0,0))))


# One stance is five samples out of a 24-frame cycle. Distance controls
# playback on the belt. These keys express world travel in drawing units.
stride=600
fore=curve([(0,-11),(2,-61),(3,-76),(5,-83),(7,-78),(9,-56),(11,-27),
            (13,6),(16,49),(18,75),(20,80),(21,65),(22,39),(24,-11)])
alt=curve([(0,429),(2,429),(3,404),(5,364),(7,352),(9,365),(12,389),
           (14,385),(16,363),(18,360),(20,383),(21,404),(22,429),(24,429)])
rake=curve([(0,0),(2,0),(3,23),(6,71),(9,65),(12,50),(15,22),(18,-5),
            (20,-23),(21,-15),(22,0),(24,0)])
def local_shift(a,b,R):
    return Matrix.Translation(b) @ R.to_4x4() @ Matrix.Translation(-a)
def align(a,b):
    return a.normalized().rotation_difference(b.normalized()).to_matrix()

def leg_pose(s,shift,goal,angle):
    # Two-link IK in a plane through the hip and ankle. Aim the patella
    # forwards and keep the tread flat until toe-off.
    A,B,C=[P(*fn(s)) for fn in (hip,knee,ankle)]
    r1,r2=(B-A).length,(C-B).length
    a=A+shift
    u=goal-a
    dist=clamp(u.length,abs(r1-r2)+2,r1+r2-.04)
    n=u.normalized()
    c=a+dist*n
    pole=Vector((s*.068,-1,0))
    along=(dist*dist+r1*r1-r2*r2)/(2*dist)
    height=sqrt(max(0,r1*r1-along*along))
    b=a+n*along+height*(pole-n*pole.dot(n)).normalized()
    thigh=local_shift(A,a,align(B-A,b-a))
    calf=local_shift(B,b,align(C-B,c-b))
    shoe=local_shift(C,c,rotation('X',angle))
    return thigh,thigh.inverted()@calf,calf.inverted()@shoe,shoe

def foot_target(action,s,t):
    j=(t+(0 if s<0 else 12))%24
    u=j/24
    if action=='run':
        d=fore(j) if 2<j<22 else -11-stride*(u if j<12 else u-1)
        return P(35*s,d,alt(j)),rake(j)
    if action=='jump':
        a=t/24
        tuck=sin(pi*a)
        return P(35*s,(-56 if s>0 else 51)*(tuck*.8+.2)-8,410-(34 if s>0 else 23)*tuck),s*29*tuck+14
    if action=='dive':
        return P(s*34,-48-16*s+8*sin(tau*u),391+13*s),28+9*s
    if action=='fly':
        return P(34*s,-43-26*s+7*sin(tau*u),403+12*s+3*cos(tau*u)),31+11*s+5*sin(tau*u)
    if action=='glide':
        return P(35*s,-19+s*21*sin(tau*t/24),418+4.1*cos(tau*u)),12+9*sin(tau*u)
    if action=='hit':
        return P(s*43,38+22*s,382+20*s),-20-16*s
    return P(*ankle(s)),0


def rig():
    m.bone('Chest',P(0,0,318),[])
    m.bone('Head',P(0,0,237),[],'Chest')
    m.bone('Beacon',P(-44,-23,100),[],'Head')
    for s in [-1,1]:
        tag=str(s)
        m.bone('Face'+tag,P(s*37,77,157.4),[],'Head')
        m.bone('Pupil'+tag,P(s*37,77,157.4),[],'Face'+tag)
        m.bone('Arm'+tag,P(*shoulder(s)),[],'Chest')
        m.bone('Forearm'+tag,P(*elbow(s)),[],'Arm'+tag)
        m.bone('Hand'+tag,P(*wrist(s)),[],'Forearm'+tag)
        m.bone('Thigh'+tag,P(*hip(s)),[])
        m.bone('Calf'+tag,P(*knee(s)),[],'Thigh'+tag)
        m.bone('Foot'+tag,P(*ankle(s)),[],'Calf'+tag)
    for name,p in tool_origin.items():m.bone(name,p,[])
    m.rig()

    bones=m.armature.pose.bones
    previous={}
    for bone in bones:
        bone.rotation_mode='QUATERNION'
    def key(name,matrix):
        bone=bones[name]
        rest=bone.bone.matrix_local
        basis=rest.inverted() @ matrix @ rest
        shift,q,scale=basis.decompose()
        if name in previous and previous[name].dot(q)<0:q.negate()
        previous[name]=q
        bone.location=shift
        bone.rotation_quaternion=q
        bone.scale=scale
        for prop in ['location','rotation_quaternion','scale']:
            bone.keyframe_insert(prop,frame=f,group=name)
    def rotate(name,x=0,y=0,z=0,delta=(0,0,0)):
        R=rotation('Z',z) @ rotation('Y',y) @ rotation('X',x)
        key(name,Matrix.Translation(Vector(delta)) @ about(m.bones[name],R))


    # Preserve the drawing pose at frame 1. Keep equipment parked
    # inside the pressure vessel at tiny positive scale between uses.
    actions=[
        (1,48,'idle',False),(53,48,'wave',False),
        (105,24,'run',False),(133,24,'run',True),
        (161,24,'jump',False),(189,24,'jump',True),
        (217,24,'fly',False),(245,24,'fly',True),
        (273,24,'dive',False),(301,24,'glide',False),
        (329,24,'hit',False),(357,24,'dive',True),
        (385,24,'glide',True)]
    for start,count,action,gun in actions:
        scene.timeline_markers.new(action+(' + cannon' if gun else ''),frame=start)
    scene.frame_end=413
    scene.timeline_markers.new('Kit',frame=413)
    treads={s:next(o for o in m.parts if o.name.startswith('Sole') and o.vertex_groups[0].name=='Foot'+str(s)) for s in [-1,1]}
    for f in range(1,scene.frame_end+1):
        start,count,act,gun=next(a for a in reversed(actions) if a[0]<=f)
        t=min(f-start,count)
        p=t/count
        phase=tau*p
        u=sin(phase)
        v=cos(phase)
        shift=Vector((0,0,0))
        pitch=roll=yaw=nod=tilt=look=whip=blink=gaze=0
        if act in ('idle','wave'):
            wave=ease(0,10,t)*ease(45,36,t) if act=='wave' else 0
            shift.z=-2.27*(1-v)
            roll=2*u-3.1*wave
            yaw=3.43*u-9*wave
            nod=2.55*sin(phase*2)-3.32*wave
            tilt=2.81*u+10*wave
            look=-8.88*(1-v)-8*wave
            gaze=-3*(1-v)
            whip=6*u
            blink=ease(2.14,.46,abs(t-32))
        if act=='run':
            down=cos(2*phase)
            shift.z=-14-13*down
            shift.x=-3.31*v
            pitch=14+2*down
            roll=3.6*v
            yaw=(4 if gun else 11)*u
            nod=-11+2.33*sin(phase*2-.34)
            tilt=-roll*.7
            look=-yaw*.8-9
            whip=9*sin(2*phase-.41)
        if act=='jump':
            pitch=7+p*4
            roll=-6.42*sin(pi*p)
            yaw=13*sin(pi*p)
            nod=-19+23*p
            look=-17
            whip=16*v
        if act=='fly':
            pitch=27+3.62*u
            roll=1.91*v
            nod=-25
            look=-12
            whip=4*u-13
        if act=='dive':
            pitch=24+2*u
            roll=4*v
            nod=4*u-2
            look=-17
            whip=15+3*u
        if act=='glide':
            nod=5+5*u
            look=-13
            tilt=2*v
            whip=6*v
        if act=='hit':
            q=sin(pi*p)**.64
            pitch=-31*q
            yaw=22*q
            nod=-17*q
            look=-20*q
            tilt=11*q
            blink=ease(12,3,abs(t-10))
            whip=19*sin(phase)
        C=rotation('Z',yaw) @ rotation('Y',roll) @ rotation('X',pitch)
        chest=Matrix.Translation(shift) @ about(P(0,0,318),C)
        key('Chest',chest)
        rotate('Head',nod,tilt,look)
        rotate('Beacon',whip,whip*.6)
        active={}
        def equip(name,at,k,pre=Matrix.Identity(4),scale_z=None):
            scale=Matrix.Diagonal((k,k,k if scale_z is None else scale_z,1))
            active[name]=pre@Matrix.Translation(at)@scale@Matrix.Translation(-tool_origin[name])
        if act=='fly':
            equip('Twin',P(0,-75,309),.38,chest)
        if act=='glide':
            h=.884
            d=16
            c=-49+4*u
            bottom=221
            top=c+43*h
            equip('Canopy',P(0,d,c),h)
            for side in [-1,1]:
                # Outriggers slide out and down into the hands.
                a=P(side*139,d-41*h,top)
                b=P(side*139,2,bottom-25*h)
                length=(a-b).length/42
                r=align(Vector((0,0,-1)),b-a)
                n=str(side)
                x=side*(139-102*h)
                pivot=tool_origin['Tubes'+n]+Vector((side*102,41,-40))
                active['Tubes'+n]=local_shift(pivot,a,r@Matrix.Diagonal((h,h,length)))
                equip('Mount'+n,P(x,d,c),h)
                equip('Handles'+n,P(x,2+41*h,bottom-91*h),h)
        if gun:
            mount=P(-81,87,277)+shift
            equip('Cannon',mount,.279)
        for s in [-1,1]:
            tag=str(s)
            key('Face'+tag,about(m.bones['Face'+tag],Matrix.Diagonal((1,1,1-.99*blink))))
            key('Pupil'+tag,about(P(0,0,157.4),rotation('Z',gaze)))
            goal,heel=foot_target(act,s,t)
            if act in ('idle','wave') and not shift.z:
                thigh=calf=shoe=foot=Matrix.Identity(4)
            else:
                thigh,calf,shoe,foot=leg_pose(s,shift,goal,heel)
            key('Thigh'+tag,thigh)
            key('Calf'+tag,calf)
            key('Foot'+tag,shoe)
            if act=='run':
                contact=205+min((foot@vtx.co).z for vtx in treads[s].data.vertices)
                j=(t+(0 if s<0 else 12))%24
                skid=(foot@P(*ankle(s))-goal).length
                if contact<-.003 or ((j<=2 or j>=22) and max(abs(contact),skid)>.003):
                    raise ValueError(('CONTACT',f,s,j,contact,skid))


            swing=flare=bend=swivel=flick=0
            if act in ('idle','wave'):
                swing=s*7*u
                flare=-3*(1-v)*s
                bend=-4*(1-v)
                if s<0:
                    flare+=wave*(56+7*sin(phase*3))
                    bend-=wave*29
                    swivel=wave*(54+12*sin(phase*3))
                    flick=wave*16*sin(phase*3+.45)
            if act=='run':
                swing=18+48*s*sin(phase-.33)
                flare=3.75*s
                bend=-61+9*cos(phase)*s
                swivel=s*8
                flick=9*u
            if act=='jump':
                swing=16+54*s*sin(pi*p)
                flare=-24*s
                bend=-58+17*v
                swivel=4*s
            if act=='fly':
                swing=28+s*27+6*u
                flare=-13*s
                bend=-51+9*v
            if act=='dive':
                swing=65+7*v
                flare=-19*s
                bend=-14
            if act=='hit':
                swing=-18*q
                flare=-55*q*s
                swivel=-27*q*s
                bend=-43*q
            if (gun and s<0) or act=='glide':
                # Inverse kinematics for both handgrips. When flying
                # armed, one arm can carry the glider on its own.
                A,B,G=[P(*fn(s)) for fn in [shoulder,elbow,wrist]]
                a=chest@A
                reach=act=='glide' and (s>0 or not gun)
                target=P(s*98,3,245) if reach else mount+Vector((0,34,0))
                r1,r2=(B-A).length,(G-B).length
                n=(target-a).normalized()
                L=min((target-a).length,r1+r2-.18)
                c=a+L*n
                k=(L*L+r1*r1-r2*r2)/(2*L)
                pole=Vector((s*.32,.64,-.89)) if reach else Vector((s*.91,.52,-.63))
                b=a+k*n+sqrt(max(0,r1*r1-k*k))*(pole-n*pole.dot(n)).normalized()
                ar=local_shift(A,a,align(B-A,b-a))
                fo=local_shift(B,b,align(G-B,c-b))
                twist=rotation('Y',-159*s) if reach else rotation('Z',-s*23) @ rotation('X',-88)
                palm=local_shift(G,c,twist)
                key('Arm'+tag,chest.inverted()@ar)
                key('Forearm'+tag,ar.inverted()@fo)
                key('Hand'+tag,fo.inverted()@palm)
            else:
                rotate('Arm'+tag,swing,flare)
                rotate('Forearm'+tag,bend,swivel)
                rotate('Hand'+tag,flick)
        for name in tool_origin:
            if f==scene.frame_end:key(name,Matrix.Identity(4))
            else:
                if name not in active:equip(name,P(0,0,278),.00016,chest)
                key(name,active[name])
    scene.frame_set(1)


def tools_proof(camera):
    for obj in m.parts:
        obj.hide_render=obj.vertex_groups[0].name not in tool_origin
    scene.frame_set(scene.frame_end)
    scene.view_settings.exposure=.242
    for o in scene.objects:
        if o.type=='LIGHT':
            o.location=o.location*1.7+P(-292,0,512)
            o.data.energy*=2.9
            o.data.size*=1.74
            o.rotation_euler=(P(-292,0,512)-o.location).to_track_quat('-Z','Y').to_euler()
    for label,a in [('face',.08),('side',-pi*.5),('rear',pi)]:
        eye=Vector((sin(a),-cos(a),.032))
        camera.location=P(-292,0,512)+eye*2300
        camera.rotation_euler=(-eye).to_track_quat('-Z','Y').to_euler()
        camera.data.ortho_scale=1024
        scene.render.resolution_x=512
        scene.render.resolution_y=1024
        scene.render.filepath=str(BUILD/('collier-'+label+'.png'))
        bpy.ops.render.render(write_still=True)
def proof():
    m.studio(530,beauty=(.81,-1,.21),lights=[
        ('Key',(.581,-.91,1),70,'fff2e1'),('East',(-.94,-.74,.6),33,'fff4ea'),
        ('Tile',(.3,-1.21,.19),20,'fff5ef'),('Rim',(.3,1.22,.74),46,'ffefd9'),
        ('Soft',(-.16,-.5,-.73),13,'ffcda1')])
    scene.world.color=(.205,.179,.174)
    scene.view_settings.view_transform='Standard'
    scene.view_settings.look='None'
    scene.view_settings.exposure=-.44
    bpy.ops.wm.save_as_mainfile(filepath=str(BUILD/'collier.blend'),compress=True)
    if '--proof' not in args:return
    scene.world.use_nodes=True
    nt=scene.world.node_tree
    bg=nt.nodes['Background']
    mix=nt.nodes.new('ShaderNodeMixRGB')
    mix.inputs[1].default_value=(.205,.179,.174,1)
    mix.inputs[2].default_value=(1.333,1.241,1.056,1)
    nt.links.new(nt.nodes.new('ShaderNodeLightPath').outputs['Is Camera Ray'],mix.inputs[0])
    nt.links.new(mix.outputs[0],bg.inputs[0])
    camera=scene.camera
    scene.cycles.samples=7 if '--draft' in args else 22
    scene.render.use_persistent_data=True
    scene.render.film_transparent=False
    if "--kit" in args:return tools_proof(camera)
    views=[('front',0,0),('profile',-pi*.5,0),('back',pi,0),('beauty',-.664,.089)]
    poses=next((a[8:] for a in args if a.startswith('--poses=')),None)
    if poses:
        views=[('pose'+s,-pi*.5 if s.endswith('s') else -.586 if s.endswith('b') else -1.075 if s.endswith('g') else 0,.034 if s.endswith('g') else .1) for s in poses.split(',')]
    for label,a,e in views:
        if poses:scene.frame_set(int(label[4:].rstrip('sbg')))
        eye=Vector((sin(a)*cos(e),-cos(a)*cos(e),sin(e)))
        camera.location=eye*1480
        camera.rotation_euler=(-eye).to_track_quat('-Z','Y').to_euler()
        camera.data.ortho_scale=512
        scene.render.resolution_x=296
        scene.render.resolution_y=512
        if poses:
            camera.data.ortho_scale=884 if 'pose3' in label else 650
            scene.render.resolution_x=720 if 'pose3' in label else 570
            scene.render.resolution_y=720
        scene.render.filepath=str(BUILD/('collier-'+label+'.png'))
        bpy.ops.render.render(write_still=True)

if __name__=='__main__':

    for s in [-1,1]:
        arm(s)
        leg(s)
    head()
    body()
    tools()
    rig()
    print('Collier',len(m.parts),'parts',len(m.bones),'bones',sum(len(o.data.vertices) for o in m.parts),'vertices')
    proof()
    if '--export' in args:
        scene.frame_set(1)
        m.export('core-crisis/assets/models',18,frame_step=1,finishes=finishes)
