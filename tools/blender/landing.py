"""Gull Sound • the ferryman's toy workshop.
Blender 5.1.2: blender -b -t 8 -P tools/blender/landing.py -- lighter --proof --export
Build lighter, raft, pontoon, paddle and buoy separately. The first three
models have their deck centre at zero, long dimension along X and bow to
starboard in the side elevation. The drawing coordinates (x, d, h) measure
from midships, towards the near gunwale, and UP from the playing surface.
"""
from pathlib import Path
from math import sin,cos,pi,tau,sqrt,atan2,radians,exp
import sys,random
sys.path.insert(0,str(Path(__file__).resolve().parent))
from atelier import Model,Vector,bpy,ROOT,BUILD
from turning import X,D,V,workshop

args=sys.argv[sys.argv.index('--')+1:]
name=args[0]
m=Model(name)
scene=m.scene
scene.frame_end=97
random.seed(1923)
def P(x,d,h):return Vector((x,-d,h))
def part(bone='Root'):m.active=bone
def mix(a,b,t):return a+(b-a)*t
def clamp(t):return min(1,max(0,t))

def patina(mat,material):
    # A fine orange-peel texture for baked enamel, with smaller
    # scratches on the metalwork, longer pores along each teak board.
    nt=mat.node_tree
    shader=nt.nodes['Principled BSDF']
    grain=material=='Varnish'
    steel=material in ('Brass','Iron')
    p=nt.nodes.new('ShaderNodeTexCoord')
    stretch=nt.nodes.new('ShaderNodeVectorMath')
    stretch.operation='MULTIPLY'
    stretch.inputs[1].default_value=(.066,1,1) if grain else (1,1,1)
    nt.links.new(p.outputs['Object'],stretch.inputs[0])
    noise=nt.nodes.new('ShaderNodeTexNoise')
    nt.links.new(stretch.outputs[0],noise.inputs['Vector'])
    noise.inputs['Scale'].default_value=.55 if steel else .34 if grain else .42
    noise.inputs['Roughness'].default_value=.62
    noise.inputs['Detail'].default_value=2.8
    scale=nt.nodes.new('ShaderNodeMapRange')
    scale.inputs['From Min'].default_value=.25
    scale.inputs['From Max'].default_value=.72
    amount=.31 if grain else .23 if steel else .26
    scale.inputs['To Min'].default_value=1-amount
    scale.inputs['To Max'].default_value=1+amount
    nt.links.new(noise.outputs[0],scale.inputs[0])
    pigment=nt.nodes.new('ShaderNodeVectorMath')
    pigment.operation='SCALE'
    pigment.inputs[0].default_value=mat.diffuse_color[:3]
    nt.links.new(scale.outputs[0],pigment.inputs['Scale'])
    nt.links.new(pigment.outputs[0],shader.inputs['Base Color'])
    bump=nt.nodes.new('ShaderNodeBump')
    bump.inputs['Distance'].default_value=.35 if grain else .31 if steel else .19
    bump.inputs['Strength'].default_value=.271 if grain else .36
    nt.links.new(noise.outputs[0],bump.inputs['Height'])
    nt.links.new(bump.outputs[0],shader.inputs['Normal'])
    for node,u,v in [(p,-1230,190),(stretch,-1030,190),(noise,-832,163),
                    (scale,-620,300),(pigment,-422,301),(bump,-427,-97)]:node.location=(u,v)

finishes={}
def surface(label,mix,r):
    mat=m.material(label,'ffffff',mix,r)
    def paint(title,tint):
        finishes[title]=mat
        paint=m.material(title,tint,mix,r)
        patina(paint,label)
        return paint
    return paint
enamel=surface('Enamel',.127,.328)
wood=surface('Varnish',.061,.53)
fabric=surface('Cordage',.02,.667)
metal=surface('Brass',.661,.299)
iron=surface('Iron',.407,.407)
rubber=surface('Caoutchouc',.027,.572)

brass=metal('Brass plate','dfa145')
gold=metal('Rolled rim','ffc961')
bronze=metal('Bronze','ab581d')
bright=metal('Bolt','ffd888')
slate=iron('Blue steel','163648')
plum=iron('Antique','4d2e24')
jet=rubber('Bumper','191e23')
red=enamel('Signal','ef2a14')
darkred=enamel('Cardinal','a61611')
poppy=enamel('Coral','ff4426')
cream=enamel('Shell','fff0d1')
chalk=enamel('Milk','ffffec')
teal=enamel('Brunswick','00574f')
pine=enamel('Botanic','003839')
jade=enamel('Sea green','009277')
duck=enamel('Blue','0c5057')
black=enamel('Mooring','091e26')
navy=fabric('Braid','10346a')
white=fabric('Cotton','ffefc9')
tan=fabric('Coir','de9a47')
flax=fabric('Flax','ffda98')
thread=fabric('Twine','c97d2a')
oak=wood('Oak','a15222')
spruce=wood('Spruce','53311b')
walnut=wood('Walnut','623218')
yellow=wood('Honey','d78539')
fresh=wood('Deal','fddb95')
teaks=[wood(f'Teak {i}',tone) for i,tone in enumerate(
    ('ce7836','d9893a','dc8e42','d58436','da8d45','c97235'))]

spin,cylinder,tube,bead,box,beadpin,bolt,pipe=workshop(m,P,brass)
def stick(a,b,r,mat=brass,n=12,label='Railing'):
    m.spindle(label,mat,P(*a),P(*b),r,n)
def globe(center,r,mat,n=16):
    beadpin('Bead',mat,center,r,n)
def ball(center,r,mat,n=20):
    m.gem('Ball',mat,P(*center),(r,r,r),n)
def eye(pt,r,g=2,mat=brass,axis=D):
    x,d,h=pt
    a,b,c=(d,h,x) if axis==X else (x,h,d) if axis==D else pt
    bead('Rolled ring',mat,axis,a,b,c,r,g,40,9)
def cycle(fn,step=2):
    return [(f+1,)+fn(f/96*tau) for f in range(0,97,step)]
def rot(axis,n=1,angle=8,phase=0):
    def turn(q):
        a=[0.,0.,0.]
        a[axis]=angle*sin(n*q+phase)
        return tuple(a),(0.,0.,0.)
    return cycle(turn)
def section(x,d,h,w,l,r,samples=6):
    # Start on the right cheek of the bow. Equal station counts let
    # the shoulders of the hull open out without a diagonal crease.
    corners=((1,1),(-1,1),(-1,-1),(1,-1))
    for j,(i,k) in enumerate(corners):
        for n in range(samples+1):
            a=(j+n/samples)*pi*.5
            yield P(x+(w/2-r)*i+r*cos(a),d+(l/2-r)*k+r*sin(a),h)
def billet(mat,stations,tag='Strake',n=6):
    return m.loft(tag,mat,[list(section(*s,n)) for s in stations],smooth=True)
def plank(tag,mat,x,d,h,w,l,b,r=2):
    return box(tag,mat,(x,d,h),(w,l,b),r)

def paintband(mat,profile,n=72):
    # Continuous curvature at the paint boundary. A solid end cap on
    # each colour would pull the specular normal into a visible seam.
    pts=[P(r*sin(j*tau/n),r*cos(j*tau/n),h) for h,r in profile for j in range(n)]
    faces=[]
    for k in range(len(profile)-1):
        for j in range(n):
            u=k*n+j;v=k*n+(j+1)%n
            faces.append((u,v,v+n,u+n))
    return m.mesh('Stripe',mat,pts,faces,smooth=True)
def star():
    # Five scored ridges, alternating high and recessed tips over cobalt enamel.
    cobalt=enamel('Insignia','0b2968')
    cylinder('Cloisonné',bronze,D,0,-168,120,139,51,2.2,60)
    cylinder('Inlay',cobalt,D,0,-168,138,144,47,2.1,60)
    eye((0,143,-168),47.1,3.62,gold)
    pts=[P(0,158,-168)]
    for d in [147,142.7]:
        for j in range(10):
            a=j*tau/10
            r=34.4 if not j%2 else 15.32
            pts.append(P(sin(a)*r,d-(1 if j%2 else 0),-168+r*cos(a)))
    faces=[tuple(range(11,21))]
    for j in range(10):
        a=j+1;b=(j+1)%10+1
        faces.extend([(0,a,b),(a,b,b+10,a+10)])
    m.mesh('Star',gold,pts,faces,1.12)

def paddle():
    petrol=enamel('Peacock','296164')
    spin('Drum',petrol,V,0,0,[(-232,125),(-231,129),(-226,131),(-93,131),
           (-89,130),(-84,126),(-82,119),(-82,106)],84)
    for h in [-219,-95]:
        spin('Belt',brass,V,0,0,[(h-13,134),(h-11,138),(h-9,139),
                              (h+8,139),(h+11,137),(h+12,128)],80)
        for i in range(10):
            a=(i+1)*tau/10
            if i==9 and h==-95:continue
            globe((138*sin(a),138*cos(a),h),6.4,gold,14)
        for v in [-11,10]:
            eye((0,0,h+v),136,1.23,bright,V)
    for i in range(4):
        a=tau*(i+.5)/4
        for v in [-193,-137]:
            globe((131*sin(a),131*cos(a),v),9.31,gold,19)
    star()
    # Fixed fork, a through bolt and the coaxial socket of the moving arm.
    for s in [-1,1]:
        x=41*s
        profile=[(-43,-82),(43,-82),(37,-48)]
        for j in range(1,27):
            a=j*pi/26
            profile.append((37*cos(a),-48+36*sin(a)))
        m.loft('Cheek',brass,[[P(x+offset,d,h) for d,h in profile] for offset in (-13,13)],3.8)
        plank('Seat',bronze,x,0,-80,35,93,7,2)
        cylinder('Pin',gold,X,0,-48,s*53,s*62,17.8,3.7,48)
        eye((s*57,0,-48),17,1.21,bronze,X)
        spin('Boss',brass,X,0,-48,[(s*60,14),(s*62,13),(s*65,9),(s*65.75,3)],36)
    cylinder('Pivot',plum,X,0,-48,-56,56,12.7,n=36)
    m.bone('Paddle',P(0,0,-48),rot(X,1,28,-pi/2))
    cylinder('Spindle',brass,X,0,-48,-27.1,27.1,23.4,2.2,44)
    def radius(z):return 38.56-11.8*((z-146)/163)**2
    spin('Socket',brass,V,0,0,[(-45,21.4),(-37,23.6),(-17,26.8),(-12,27.19)],44)
    bands=[-15, -10,28,66,105,143,162]
    for a,b,mat in zip(bands,bands[1:],[cream,red,cream,red,cream,red]):
        paintband(mat,[(h,radius(h)) for h in [mix(a,b,i/7) for i in range(8)]],64)
    paintband(red,[(162+35.21*sin(t*pi/32),max(2,radius(162)*cos(t*pi/32))) for t in range(17)],64)
    cylinder('Finial',bronze,V,0,0,191,196,15,1.2,36)
    ball((0,0,213),22.3,brass,46)

def buoy():
    # Origin centred on the whole float, including the conical raincap.
    m.bone('Keel',P(0,0,-211),cycle(lambda a:((2.2*sin(a*2),2.82*cos(a),0),
        (0,0,-3*sin(a*2)))))
    cap=enamel('Cage','0f4951')
    spin('Tube',jet,V,0,0,[(-235,127),(-232,143),(-228,152),(-213,164),(-199,166),
         (-187,164),(-180,154),(-180,141)],72)
    for i in range(12):
        a=tau*i/12
        rail=[(r*sin(a),r*cos(a),h) for h,r in [(-232,142),(-226,157),(-211,165),
              (-196,166),(-186,165),(-179,158),(-178,146)]]
        pipe('Overband',jet,rail,4.4,9,7)
    for mat,profile in [
        (red,[(-211,142),(-194,150),(-181,150.4),(-163,150.45),(-145,149)]),
        (cream,[(-145,149),(-135,147.92),(-125,145.69),(-115,142.11)]),
        (red,[(-115,142.11),(-108,139.36),(-98,133.01),(-87,124),(-77,112),(-70,102),(-62,94),(-58,81)])]:
        paintband(mat,profile,84)
    spin('Coaming',brass,V,0,0,[(-63,99),(-62,104),(-59,107),(-39,107),(-37,103),(-37,93)],72)
    for j in range(12):
        a=j*tau/12
        globe((106*sin(a),106*cos(a),-50),7,gold,18)
    for x in (-68,68):
        for d in (-67,67):
            spin('Socket',brass,V,x,d,[(-41,22),(-39,24),(-35,24),(-27,22),(-24,17),(-24,11)],32)
            cylinder('Post',cap,V,x,d,-29,122,16.2,2.4,28)
            cylinder('Cap',brass,V,x,d,109,131,21.1,3.42,28)
            eye((x,d,127),20,3.44,gold,V)
    cylinder('Pelmet',brass,V,0,0,127,148,105,7.16,60)
    eye((0,0,137),99.12,6.8,gold,V)
    spin('Roof',red,V,0,0,[(144,91),(146,96),(151,93),(158,82),(196,18),(200,9)],68)
    cylinder('Finial',gold,V,0,0,194,201,20.1,2.31,36)
    ball((0,0,217),20.1,brass,36)
    cylinder('Bearing',bronze,D,0,106,-8,8,6,n=24)
    eye((0,0,117),13,5.63,bronze,X)
    # The bell and clapper have independent excursions. The cage rocks
    # with the keel; both pivots ride that same moving frame.
    m.bone('Bell',P(0,0,107),rot(D,2,11.55,0),'Keel')
    eye((0,0,106),13.5,5.4,brass,D)
    spin('Crown',brass,V,0,0,
         [(8,54),(10,58),(18,55),(24,50),(38,43),(54,39),(76,36),
          (88,33),(92,28),(96,13),(97,5),(94,.2),(86,.2),(85,18),(79,25),
          (61,29),(45,32),(24,39),(9,47),(6,48),(5,52)],66,True)
    for h,r,g in [(14,54,3.12),(22,52,1.61),(29,47,1.35),(40,42.8,1.27),(83,34,1.44)]:
        eye((0,0,h),r,g,gold,V)
    eye((0,0,7),54,3.1,brass,V)
    cylinder('Tongue support',bronze,V,0,0,48,91,3.6,1,16)
    m.bone('Clapper',P(0,0,48),rot(D,2,-21,.81),'Bell')
    cylinder('Pin',bronze,V,0,0,-14,52,4.14,1,16)
    ball((0,0,-11),14.7,brass,24)
    free=sqrt((68-100*sin(radians(11.55)))**2+67**2)-16.2-58
    print('Clearance at the cage',round(free,3))
    assert free>7

def cable(label,path,tangent,width,turns,mats,segments=6):
    # Three helical strands sweep together around a closed curve.
    count=turns*segments
    pts=[]
    for j in range(count+1):
        a=tau*j/count
        p,u=path(a)
        pts.append((a,Vector(p),Vector(u),Vector(tangent)))
    for i,mat in enumerate(mats):
        rail=[]
        for a,p,u,v in pts:
            b=a*turns+i*tau/len(mats)
            rail.append(p+width*.465*(u*cos(b)+v*sin(b)))
        pipe(label,mat,rail,width*.612,6)

def lifering(d,h,sign):
    # Separate flotation body, broad textile bindings, and the grab rope.
    m.bone('Lifering'+str(sign),P(0,d,h+36),rot(D,1,4.05*sign,-pi/2))
    for i in range(6):
        a=i*pi/3-pi/6
        mat=cream if i%3==0 else red
        rings=[]
        for j in range(14):
            t=a+j*pi/39
            r=12.8 if i%3==0 else 12.46
            rings.append([P((33+r*cos(b))*cos(t),d+r*sin(b),h+(33+r*cos(b))*sin(t))
                          for b in (tau*k/16 for k in range(16))])
        m.loft('Binding',mat,rings,smooth=True)
    cable('Lanyard',lambda t:((49.77*cos(t),d,h+49.77*sin(t)),(cos(t),0,sin(t))),
          (0,1,0),4.61,26,[white,tan,white])
    for sy in [-1,1]:
        for xx in [-4.5,4.5]:
            cable('Tie',lambda t:((xx,d+cos(t)*16,h+35*sy+sin(t)*18),
                (0,cos(t),sin(t))),(1,0,0),4.69,7,[white,flax,white])
    part()

def pontoon():
    billet(spruce,[(0,0,h,w,l,r) for h,w,l,r in [
       (-96,592,185,14),(-90,623,197,17),(-73,642,205,16),(-27,647,209,17)]])
    for j in range(4):
        plank('Floor',oak,0,0,-61-j*7.6,641,212,7.54,1.25)
    for s in [-1,1]:
        for t in [-1,1]:
            x=s*293;d=t*96
            plank('Ironwood',teaks[5],x,d,-73.25,32,34,34,5.05)
        plank('Skeg',oak,x,0,-80,29.7,203,33,6.7)
        plank('End cap',oak,s*318,0,-74,10,211,30,3.6)
        for v in [-82,82]:plank('Knee',teaks[5],s*322,v,-74,7,26,31,3.2)
        plank('Rubbing beam',teal,0,105*s,-36,648,19,46,3.5)
        plank('Brace',teal,320*s,0,-36,18,220,46,3.5)
        for x in [-291,-132,132,291]:
            cylinder('Pin',bronze,D,x,-36,s*113,s*117,6,n=12)
            globe((x,s*117,-35),5.45,gold,16)
        for d in [-84,84]:
            globe((329*s,d,-35),5.13,gold,14)
    plank('Carriage',oak,0,0,-8.41,664,231,12,3.2)
    for s in [-1,1]:
        plank('Deck trim',yellow,0,s*109,-3.71,641,11.3,8,1.68)
        plank('End trim',teaks[1],s*325,0,-3.72,10,224,8,1.68)
    for j in range(10):
        a=129*([-1,-1,1,1][j%4])+random.uniform(-16,18)
        for u,v in [(-319,a),(a,319)]:
            d=20.6*(j-4.5)
            plank('Teak',random.choice(teaks),(u+v)/2,d,-2.94,v-u-.61,20,5.88,1.01)
            for x in [u+5,v-5]:
                for t in [-1,1]:cylinder('Tack',bronze,V,x,d+t*5.12,-1,.26,.97,.27,8)
    for x in [-287,287]:
        for d in [-88,88]:
            cylinder('Base',bronze,V,x,d,-.3,2,24,1.3,26)
            spin('Post',teal,V,x,d,[(0,22),(1,24),(4,23),(6,17),(8,15.8),(24,15.8),(26,19)],36)
            spin('Cap',brass,V,x,d,[(24,18),(25,20.6),(27,21.6),(30,19),(34,15),(36,10),(36.6,3)],36)
            eye((x,d,27),19,1.18,bright,V)
    for s in [-1,1]:
        d=s*136
        stick((0,s*103,2),(0,d,2),5.17,bronze)
        cylinder('Peg',brass,D,0,3,s*124,s*155,8.31,1.2,24)
        lifering(d,-34,s)

def pennant(x,d,h,rise,sailing):
    # Hinged at the hoist and again at the seam of the fly. Keep the
    # stitched piping at each join inside a rolled hem as the cloth turns.
    colour=fabric('Bunting','e21924' if sailing else '007d70')
    border=fabric('Hem','ff4a3c' if sailing else '07a391')
    timber=brass if sailing else oak
    rise+=h
    spin('Step',brass,V,x,d,[(h,14),(h+4,14),(h+6,11),(h+7,8),(h+18,6.5)],24)
    cylinder('Mast',timber,V,x,d,h+8,rise,4.56,n=24)
    ball((x,d,rise+3),6.94,gold if sailing else yellow)
    eye((x,d,rise-4.1),5.09,1.32,bronze,V)
    eye((x,d,h+12),6.69,1.2,gold,V)
    y=rise-24
    r=19.65 if sailing else 21
    for j in range(3):
        a=x+4.09+j*15.7
        b=a+16.1
        k='Bunting'+str(j)
        m.bone(k,P(a,d,y),cycle(lambda q:((0,0,(19 if not j else 0)+[13,14,19][j]*sin(2*q-j*1.41)),(0,0,0))),
               'Bunting'+str(j-1) if j else 'Root')
        rings=[]
        for u in [a-.25,(a+b)/2,b]:
            top=max(.8,r*(1-(u-x-4)/48))
            rings.append([P(u,d+t,y+v*top) for t,v in [(-1,-1),(-1,1),(1,1),(1,-1)]])
        m.loft('Pennant',colour,rings,.53)
        for s in [-1,1]:
            stick((a,d,y+s*r*(1-j/3)),(b,d,y+s*max(.61,r*(1-(j+1)/3))),.94,border,7,'Hem')
    part()

def winch():
    x=-277
    # The brass upper half pivots as a unit. The point of suspension at
    # the other end always stays over the narrow aisle next to the fruit.
    cylinder('Base',darkred,V,x,0,-1,28,29,3.4,48)
    spin('Binnacle',brass,V,x,0,[(26,24),(31,24),(40,23),(42,20),(45,14),(64,13.4)],42)
    for h,r in [(26,24),(41,23),(46,14),(59,14)]:
        eye((x,0,h),r,1.27,gold,V)
    m.bone('Crane',P(x,0,60),rot(V,1,11.2,-pi/2))
    cylinder('Swivel',brass,V,x,0,59,96,13.4,2.6)
    for s in [-1,1]:
        cylinder('Pintle',gold,D,x,96,s*6,s*18,13.1,2.6)
        eye((x,17*s,96),10.38,1.34,bronze)
        cylinder('Head',brass,D,x,96,17*s,21*s,6.72,1.33,20)
    def point(t):return Vector((x+125*(1-cos(t)),0,92+91*sin(t)))
    def radius(t):return 12.35-6.6*sin(t)
    rings=[]
    for i in range(28):
        t=i*pi/54
        u=Vector((-91*cos(t),0,125*sin(t))).normalized()
        p=point(t)
        rings.append([P(*(p+radius(t)*(u*sin(a)+Vector((0,cos(a),0)))))
                      for a in (tau*j/23 for j in range(23))])
    m.loft('Davit',brass,rings,smooth=True)
    for s in [-1,1]:
        pipe('Bead',gold,[point(t)+Vector((0,s*radius(t)*.935,0)) for t in
                          (pi*i/42 for i in range(1,22))],1.46,9)
    reach=point(pi/2)
    ball(reach,13.31,brass,30)
    eye(reach,12,2.57,gold)
    # Twisted bronze stays tie the block to the foot and elbow of the jib.
    def brace(a,b,twists):
        a,b=Vector(a),Vector(b)
        v=(a-b).normalized().cross(Vector((0,1,0)))
        for s in [-1,1]:
            pts=[a.lerp(b,u)+s*(v*cos(tau*twists*u)+Vector((0,sin(tau*twists*u),0)))
                 for u in (k/(twists*6) for k in range(twists*6+1))]
            pipe('Rope',brass if s<0 else bronze,pts,1.22,6)
    brace((x+9,0,66),(x+22,0,133),8)
    brace((x+22,0,133),(x+116,0,176),10)
    eye((x+22,0,133),4.41,2,brass)
    u=x+125
    cylinder('Pendant',bronze,V,u,0,163,178,4.16,n=18)
    m.bone('Chain',P(u,0,167),rot(D,2,10,-.36),'Crane')
    for j in range(4):
        eye((u,0,164-j*8.82),6.39,2.36,brass,D if j%2==0 else X)
    eye((u,0,130),5.63,2.6,bronze)
    pipe('Hook',brass,[(u,0,127),(u,0,122)]+[(u+11.44*cos(t),0,108+11.44*sin(t))
          for t in (1.97+4.87*i/34 for i in range(35))],3.21,15,1)
    ball((u+10,0,114),3.51,gold,14)
    part()
    # The bottom of the hook is 93.35 high. Allow the full angle
    # of swing, even though the fruit lies to one side of the jib.
    h=167-sqrt(74.65**2+14.7**2)
    assert h>84

def baskets():
    skins=[enamel('Bramley '+str(i),rgb) for i,rgb in enumerate(['d92012','ce0c1a','ee3127'])]
    appleleaf=wood('Leaf','558819')
    laths=[wood('Boxwood '+str(i),rgb) for i,rgb in enumerate(['bc6b37','a65a29','c07a40'])]
    for x,d,h in [(-212,56,0),(-137,57,0),(-206,-18,26)]:
        if h:
            for a in (-1,1):
                z=h*.5
                plank('Dunnage',spruce,x+22*a,d,z,12,63,h,1.8)
                for i in (0,1):plank('Support',laths[1],x,d+27*a,6.4+i*13,65,9,12.61,1.03)
            plank('Support',laths[0],x,d,h,65,65,3,1.15)
        plank('Box',walnut,x,d,h+18,59,58,38,2)
        for i in [-1,1]:
            a=x+i*30
            b=d+i*29
            for j in [-1,1]:
                c=d+j*29
                plank('Stile',laths[1],a,c,h+24,9,9,49,1.25)
                globe((a,c+5*j,h+43),1.6,brass,8)
                for u in [6,34]:globe((a-1,c+4.5*j,h+u),1.32,bronze,8)
            for k in range(4):
                z=h+6+12*k
                plank('Lath',random.choice(laths),x,b+i*2,z,51,5.7,11.5,.49)
                plank('Lath',random.choice(laths),a+i*1,d,z,5.7,50,11.5,.49)
            plank('Slot',plum,x,b+i*5.11,h+42,21,2,5.77,2.45)
        for j in range(7):
            u=x+19.4*cos(j*pi/3) if j<6 else x
            v=d+18.6*sin(j*pi/3) if j<6 else d
            z=h+(48+random.uniform(-4.5,3.5) if j<6 else 56)
            spin('Apple',random.choice(skins),V,u,v,[(z+t,r) for t,r in [
                (-9,2),(-8.7,5),(-5,8),(1,10.37),(5,9.44),(8,7),(9,4.26),(7,1)]],13)
            stick((u,v,z+6),(u+2.16,v-.44,z+12),.92,walnut,7,'Stalk')
            if j%3==0:
                s=random.choice([-1,1])
                m.loft('Leaf',appleleaf,[[P(u+s*t,v+r*sin(a),z+10+t*.51+r*.54*cos(a))
                       for a in (tau*k/7 for k in range(7))]
                       for t,r in [(1,1),(5,3.58),(9,3.2),(14,.15)]],smooth=True)

def lighter():
    # Rounded transom with a narrower, rising bow. Form the sheer along
    # both rails so the strakes follow the camber of the gunwale.
    oxide=wood('Boot topping','561409')
    shell=wood('Ivory plank','ffdfae')
    bands=[wood('Hull '+str(i),c) for i,c in enumerate(
        ['791811','9d2116','a91e12','ae2417','991c0f'])]
    tire=rubber('Tarred rail','2a201d')
    def contour(z,length,breadth,knees,rise=1):
        corners=((1,1),(-1,1),(-1,-1),(1,-1))
        ring=[]
        for j,(i,k) in enumerate(corners):
            r=knees if i==1 else max(16,knees*.4)
            u=(length/2-r)*i
            v=(breadth/2-r)*k
            for n in range(11):
                a=(j+n/10)*pi*.5
                x=u+r*cos(a)
                d=v+r*sin(a)
                if i==1:
                    x+=max(0,cos(a))**2*13
                    d*=1-.28*max(0,cos(a))**2
                ring.append((x,d))
            if j in (0,2):
                b=-i*(length/2-(knees if i==-1 else max(16,knees*.4)))
                ring.extend((mix(u,b,n/25),breadth*k/2) for n in range(1,25))
        return [P(x,d,z+max(0,(abs(x)-124)/212)**2*rise*(19 if x>=0 else 8)) for x,d in ring]
    def cap(mat,sizes,style='Strake'):
        m.loft(style,mat,[contour(*points) for points in sizes],smooth=True)
    def wrap(mat,sizes,style):
        # Tubular mouldings run the entire circumference of the deck.
        pts=[contour(*points) for points in sizes]
        n=len(pts[0])
        faces=[]
        for j in range(len(sizes)):
            a=j*n;b=(j+1)%len(sizes)*n
            for i in range(n):
                e=(i+1)%n
                faces.append((a+i,a+e,b+e,b+i))
        m.mesh(style,mat,[p for ring in pts for p in ring],faces,smooth=True)
    cap(oxide,[(-130,505,144,65),(-126,543,159,67),(-119,567,166,71),(-112,579,173,74)])
    rows=[(-122,563,166,69),(-101,599,185,79),(-79,619,197,84),
          (-56,630,205,84),(-33,639,212,76),(-7,642,214,71)]
    for j,(a,b) in enumerate(zip(rows,rows[1:])):
        z,l,w,r=a
        h,s,t,k=b
        # Return the top strake to the inside of the deck. A single
        # cap across the rising bow would pierce the planks near the flag.
        sizes=[(z,l-4,w-4,r),(z+1,l+2.5,w+2.5,r),
               (z+3,l+2,w+2,r),(h-1.9,s-1.7,t-2,k),(h+1,s-2,t-3,k)]
        if j==4:
            wrap(shell,sizes+[(h,s-7,t-8,k),(-11,625,198,64,0),(-29,612,193,62)],'Plank')
        else:cap(bands[j],sizes)
        for sign in [-1,1]:
            for x in [-211,137,202]:
                lift=max(0,(abs(x)-124)/212)**2*(19 if x>=0 else 8)
                for f in [.18,.76]:
                    globe((x,sign*mix(w+1.9,t-2,f)*.5,mix(z,h,f)+lift),1.48,brass,9)
            for d in [-64,0,64]:
                globe((-mix(l+1,s,.76)*.5,d,mix(z,h,.76)+5),1.68,bronze,7)
    # Red stem and the two protective jambs on the transom.
    def stem(d,front):
        m.loft('Stem',bands[4],[[P((l*.5+11) if front else (-l*.5+1.2),d,0)+
          Vector((u*7,v*11,z+(17 if front else 5))) for u,v in
          [(-1,-1),(-1,1),(.6,1),(1,.78),(1,-.78),(.6,-1)]] for z,l,w,r in rows],2.3,True)
    stem(0,True)
    for s in [-1,1]:stem(s*64,False)
    wrap(tire,[(-16,636,211,72),(-14,646,219,73),(-13,651,224,73),
         (-7,654,228,74),(-3,650,224,73),(-1,642,214,71),(-1,628,205,67),
         (-15,627,203,66)],'Fender')
    for s in [-1,1]:
        for x in [-229,-118,0,114,222]:globe((x,113.11*s,-8+(3 if abs(x)>200 else 0)),1.58,bronze,8)
    wrap(bands[4],[(-5,644,216,71),(1,644,217,71),(5,642,215,71),
         (6,639,211,71),(6,622,194,60),(4,618,191,60),(-22,618,191,60)],'Gunwale')
    cap(walnut,[(-16,633,210,70,0),(-2.1,631,207,69,0)])
    for j in range(10):
        d=(j-4.5)*19.5
        x=325-52*(abs(d)/98)**3.55
        rear=-313+12*(d/100)**6
        p=[rear,-119+random.randint(-47,56),85+random.randint(-47,57),x]
        for a,b in zip(p,p[1:]):
            plank('Deck',random.choice(teaks),(a+b)*.5,d,-1.86,b-a-.46,19.12,3.72,.61)
    for s in [-1,1]:
        for x in [-62,64,201]:
            pipe('Cleat',brass,[(x-6,99*s,2),(x-6,93*s,6),(x+6,93*s,6),(x+6,99*s,2)],2.33,10,3)
    # Pin the two halves of the clinker bow.
    for d in [-10,10]:
        for z,l,w,r in rows[1:]:
            globe((l/2+10,d,z+14),1.59,bronze,10)
    winch()
    baskets()
    pennant(279,0,0,101,True)

def sweep():
    # A maple scull lashed to the near rail, oval in the hand and
    # gradually flaring into a slightly crowned blade.
    cherry=wood('Maple','be601c')
    d,h=121,-14.9
    blade=[(-207,5,5),(-205,7,7),(-196,7.35,7.72),(-183,7.3,7.4),
           (-169,6.74,6.5),(66,6.82,6.41),(74,6.47,6.9),(86,5.63,8.47),
           (107,5.3,15.1),(123,5.1,18.37),(144,4.7,20.21),(194,4.47,21.45),
           (199,4.16,20.8),(201,3.58,18),(202,2.1,13)]
    m.loft('Scull',cherry,[[P(x,d+w*cos(a),h+r*sin(a)) for a in
           (j*tau/24 for j in range(24))] for x,w,r in blade],smooth=True)
    cylinder('Grip',teaks[2],X,d,h,-210,-199,7.9,2,21)
    for j in [-1,0,1]:
        pipe('Inlay',oak if j else teaks[3],[(x,d+w*(1 if not j else .81),h+r*j*.53)
                for x,w,r in blade[7:-1]],.77,6)
    for x in [-121,48]:
        for off in [-5,5]:
            cable('Binding',lambda a:((x+off,109+cos(a)*21,h+sin(a)*15.9),(0,cos(a),sin(a))),
                (1,0,0),5.29,6,[white,flax,white])

def raft():
    # A nodule and a tied-off cut end on each pole. The cartouche of
    # tightly rolled rushes is visible from either end of the ferry.
    reeds=[wood('Reed '+str(i),c) for i,c in enumerate(
        ['f8b246','df8824','b9681e','e99c37','e7a033','ffd980','ffcf81'])]
    cyan=fabric('Selvedge','234172')
    R=15.62
    h=-R
    for i in range(7):
        d=(i-3)*31.78
        span=324+random.uniform(-5.6,5.1)
        spin('Rushes',reeds[2],X,d,h,[(-span-2,R-2),(-span,R-1),
             (-span+12,R),(-126,R),(91,R),(span-13,R),(span,R-1),(span+2,R-2)],24)
        for j in range(15):
            a=j*tau/15
            rail=[]
            jitter=random.uniform(0,5)
            for k in range(9):
                x=mix(-span,span,k/8)
                v=a+.076*sin(1.9*k+jitter)
                r=14.52+.66*sin(k+jitter)
                rail.append((x,d+cos(v)*r,h+sin(v)*r))
            pipe('Reed',random.choice(reeds[:6]),rail,2.97,8)
        for s in [-1,1]:
            x=s*span
            for j in range(3):
                bead('Rushes',reeds[4+j%3],X,d,h,x+s*2.92,13-j*4.74,1.71,22,6)
            globe((x+s*3,d,h),1.81,fresh,7)
            for f,r in [(10,1.44),(13,1.12)]:
                bead('Tie',reeds[2],X,d,h,x-s*f,16.94,r,20,6)
        for j in range(-2,3):
            x=j*133+random.uniform(-53,53)
            bead('Knot',reeds[4],X,d,h,x,17.02,1.26,24,6)
            bead('Knot',reeds[2],X,d,h,x-1.49,16.13,.87,24,5)
    # Move the helix at constant arc length including the rounded ends.
    for x in [-246,246]:
        for u,colours in [(-13.5,[white,flax,white]),(0,[navy,cyan,navy]),(13.5,[white,flax,white])]:
            def course(a):
                half=3*31.78
                r=23.4
                arc=r*pi
                t=(4*half+2*arc)*a/tau
                s=1 if t<2*half+arc else -1
                t%=2*half+arc
                if t<2*half:
                    return ((x+u,(t-half)*s,h+(r+1.07*cos((t-half)*tau/31.78))*s),(0,0,s))
                b=(t-2*half)/r
                return ((x+u,(half+r*sin(b))*s,h+r*cos(b)*s),(0,sin(b)*s,cos(b)*s))
            cable('Lashing',course,(1,0,0),7.4,31,colours)
    sweep()
    pennant(-285,-96,-4,103,False)

def studio():
    m.rig()
    rig=m.armature
    rig.animation_data.action.name="The Harbourmaster • "+name.capitalize()
    scene.frame_set(97)
    last=[b.matrix.copy() for b in rig.pose.bones]
    scene.frame_set(1)
    for b,original in zip(rig.pose.bones,last):
        assert max(abs(c-d) for r,s in zip(b.matrix,original) for c,d in zip(r,s))<.002,b.name
    print(name,len(m.parts),'parts',len(m.bones),'bones',sum(len(o.data.vertices) for o in m.parts),'vertices')
    skiff=name in ('lighter','pontoon','raft')
    m.studio(1090 if skiff else 689,beauty=(.29,-1,.45),lights=[
        ('Key',(-.92,-.84,1.22),82,'fff1dc'),('Side',(.88,-.81,.82),44,'fff7ee'),
        ('Light',(.27,-1.29,.25),31,'fff8ed'),('Rim',(.21,1.17,.83),77,'fff7ea'),
        ('Edge',(-1,.22,.29),27,'ffefcd'),('Bounce',(-.22,-.57,-.78),24,'ffd0af')])
    scene.world.color=(.205,.188,.191)
    scene.view_settings.view_transform='Standard'
    scene.view_settings.look='None'
    scene.view_settings.exposure=-.58
    bpy.ops.wm.save_as_mainfile(filepath=str(BUILD/(name+'.blend')),compress=True)
    if '--proof' in args:
        scene.world.use_nodes=True
        nt=scene.world.node_tree
        bg=nt.nodes['Background']
        mix=nt.nodes.new('ShaderNodeMixRGB')
        mix.inputs[1].default_value=(.205,.188,.191,1)
        mix.inputs[2].default_value=(1.491,1.292,1.145,1)
        nt.links.new(nt.nodes.new('ShaderNodeLightPath').outputs['Is Camera Ray'],mix.inputs[0])
        nt.links.new(mix.outputs[0],bg.inputs[0])
        camera=scene.camera
        scene.cycles.samples=7 if '--draft' in args else 23
        scene.render.use_persistent_data=True
        scene.render.film_transparent=False
        scene.frame_set(25)
        views=[('front',pi/2 if skiff else 0,.243 if skiff else .079),
               ('profile',0 if skiff else pi/2,dict(lighter=.235,raft=.464,pontoon=.418).get(name,.079)),
               ('back',-pi/2 if skiff else pi,.241 if skiff else .079),
               ('beauty',.69,.39),('deck',0,.969)]
        for label,a,e in views:
            span=933 if skiff else 558
            w,h=(933,608 if label!='deck' else 744) if skiff else (544,659)
            eye=Vector((sin(a)*cos(e),-cos(a)*cos(e),sin(e)))
            camera.location=eye*3120
            camera.rotation_euler=(-eye).to_track_quat('-Z','Y').to_euler()
            camera.data.ortho_scale=span
            scene.render.resolution_x=w
            scene.render.resolution_y=h
            scene.render.filepath=str(BUILD/(name+'-'+label+'.png'))
            bpy.ops.render.render(write_still=True)
    if '--export' in args:
        scene.frame_set(1)
        m.export('turntide-links/assets/models',17,frame_step=1,finishes=finishes)

{'lighter':lighter,'pontoon':pontoon,'raft':raft,'paddle':paddle,'buoy':buoy}[name]()
studio()
