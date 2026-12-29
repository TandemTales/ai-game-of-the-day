"""Peregrine • an Art Nouveau paddle steamer for Turntide Links.

blender -b -t 9 --python-exit-code 5 -P tools/blender/peregrine.py -- peregrine --proof
The profile in docs/art/turntide-links/peregrine.webp gives station d and
downward coordinate v, the bow view gives x to starboard. One unit per pixel.
The paddle blades dip into the sea at v=440. The clock repeats in 4 s.
"""
from pathlib import Path
import sys
from math import sin,cos,sqrt,pi,tau,atan2
sys.path.insert(0,str(Path(__file__).resolve().parent))
from atelier import Model,Vector,bpy,ROOT,BUILD,color
from turning import X,D,V,workshop

args=sys.argv[sys.argv.index('--')+1:]
m=Model(args[0])
scene=m.scene
scene.frame_end=97
def P(x,d,v):return Vector((x,d-580,276-v))
def part(bone='Root'):
    m.active=bone
def clamp(x):
    return max(0,min(1,x))

finish={}
finishes={}
for name,k,rough in [('Brass',.57,.344),('Steel',.426,.32),('Lacquer',.14,.359),
                     ('Shell',.086,.404),('Rubber',.032,.482),('Glass',.255,.295)]:
    finish[name]=m.material(name,'ffffff',k,rough)
def paint(tag,name,tint):
    finishes[name]=s=finish[tag]
    f=s.node_tree.nodes['Principled BSDF'].inputs
    return m.material(name,tint,f['Metallic'].default_value,f['Roughness'].default_value)

brass=paint('Brass','Port gold','e5a146')
gold=paint('Brass','Spun gold','ffcb64')
sun=paint('Brass','Primrose','ffe395')
bronze=paint('Brass','Antique bronze','8d4923')
iron=paint('Steel','Oxide','60505a')
rubber=paint('Rubber','Pitch','221a1b')
soot=paint('Rubber','Black','110f10')
orange=paint('Lacquer','Vermilion','fa4909')
scarlet=paint('Lacquer','Signal red','ea3113')
heart=paint('Shell','Weathered red','99250d')
maroon=paint('Shell','Seam','3b1f10')
cream=paint('Shell','Porcelain','ffe7b9')
ivory=paint('Lacquer','Parchment','fff4dd')
linen=paint('Shell','Butter','e7b472')
pine=paint('Lacquer','Evergreen','0a4823')
mint=paint('Lacquer','Belfry roof','2f6740')
fern=paint('Lacquer','Copper seam','427c46')
spruce=paint('Shell','Shadow','071c10')
pane=paint('Glass','Black glass','0b1b24')
turq=paint('Glass','Window','1c5260')
azure=paint('Glass','Skylight','326f73')
oak=paint('Shell','English oak','713517')
varnish=paint('Lacquer','Cognac','8b4118')
teak=[paint('Shell','Teak %d'%i,s) for i,s in enumerate(('b86932','bf7541','b46332','b56a39','c67c44'))]
honey=paint('Shell','Saffron','ffc10d')
hemp=paint('Shell','Straw','ffcf44')
candle=m.material('Lantern','ffbe45',.18,.21,.67)
spin,cylinder,tube,bead,box,beadpin,bolt,pipe=workshop(m,P,brass)

def curve(keys):
    """Cubic Hermite station curve, limiting tangents at each extremum."""
    d=[(b[1]-a[1])/(b[0]-a[0]) for a,b in zip(keys,keys[1:])]
    tangents=[d[0]]+[2*a*b/(a+b) if a*b>0 else 0 for a,b in zip(d,d[1:])]+[d[-1]]
    def sample(u):
        for i,((x,y),(z,w)) in enumerate(zip(keys,keys[1:])):
            if u>z:continue
            t=clamp((u-x)/(z-x))
            return y+(w-y)*(3-2*t)*t*t+t*(t-1)*((t-1)*tangents[i]+t*tangents[i+1])*(z-x)
        return keys[-1][1]
    return sample



beam=curve([(62,0),(62.6,17),(64,33),(69,52),(77,72),(90,87),(108,99),
            (137,111),(166,117),(217,122),(283,124),(607,124),(760,123),
            (827,119),(866,114),(925,104),(988,79),(1040,51),(1088,20),(1110,0)])
deck=curve([(62,359),(190,362),(399,364),(559,365),(756,362),(821,360),
            (838,359),(846,357),(855,352),(864,343),(871,339),
            (909,335),(973,328),(1047,316),(1110,304)])
stripe=curve([(62,439),(236,443),(515,447),(757,446),(952,442),(1110,440)])
shoe=curve([(62,454),(98,461),(116,477),(146,485),(220,486),(819,486),
            (960,484),(1060,484),(1110,483)])
stations=[62,62.35,63,64,65,67,69,72,76,81,87,93,99,106,115,129,144,167,190,
          *range(209,820,22),821,834,840,846,852,856,860,864,869,875,
          *range(884,1031,14),*range(1036,1109,7),1109,1110]

def hull(s,d,t,out=0):
    a=clamp(t-1)
    u=clamp(t)
    stem=clamp((d-761)/349)
    aft=clamp((223-d)/161)
    b=stripe(d)
    v=deck(d)+(b-deck(d))*u+(shoe(d)-b)*sin(a*pi*.5)
    # The counter stern overhangs the keel. The forward stations sweep
    # back to the foot of the stem, keeping the garboard strake under water.
    y=d-54*stem*(u**.84)-54*stem*a**1.41+aft*(-8*u+58*a*a)
    w=beam(d)*(1-(.033+.094*stem)*u)
    return (s*(w*cos(a*1.559)+out),y,v)

def rim(t,out=0,gilt=0):
    pts=[]
    for s in (1,-1):
        for d in (stations if s==1 else stations[::-1]):
            if s<0 and d in (62,1110):continue
            k=t-gilt/(stripe(d)-deck(d))
            pts.append(P(*hull(s,d,k,out if d not in (62,1110) else 0)))
    return pts

def plating(label,mat,rings):
    # Pair each end to its opposite station to cap a non-planar loft.
    # A single n-gon would span the break at the forecastle.
    n=len(rings[0])
    top=(len(rings)-1)*n
    faces=[]
    for k in (0,top):
        for j in range(n//2):
            ids=(k+j,k+j+1,k+(n-j-1)%n,k+(n-j)%n)
            faces.append(tuple(dict.fromkeys(ids)))
    for k in range(0,top,n):
        for j in range(n):
            a,b=k+j,k+(j+1)%n
            faces.append((a,b,b+n,a+n))
    return m.mesh(label,mat,[q for ring in rings for q in ring],faces,smooth=True)

def shell():
    plating('Carvel bottom',rubber,[rim(t) for t in (1.999,1.96,1.9,1.84,1.76,1.68,1.59,1.47,1.32,1.21,1.12,1.04,1)])
    box('Keel',rubber,(0,578,478),(17,831,13),5.3)
    for name,a,b in [('Sheer strake',0,.32),('Plank',.32,.675),('Garboard',.675,1)]:
        plating(name,pine,[rim(t,k) for t,k in ((a,-.58),(a+.005,.54),(a+.014,.62),(b-.014,.62),(b,.3),(b,-.31))])
    plating('Stripe',gold,[rim(1,out,g) for out,g in [(-.6,7),(1.4,7),(2,6.5),(2,.92),(1.44,0),(-.81,0)]])
    for s in (-1,1):
        for mat,r,x,v in [(pine,5,.6,6.8),(brass,3.1,2,3.62),(cream,5.1,1.24,-2.33)]:
            pipe('Gunwale',mat,[(s*(beam(d)+x),d,deck(d)+v) for d in stations],r)
        for a,b,mat,r in [(0,.937,pine,4.54),(.934,1.012,gold,4.93),(1,1.99,rubber,5.84)]:
            path=[]
            for i in range(17):
                x,d,v=hull(s,1110,a+(b-a)*i/16,.624)
                path.append((x,d,v-5.26*(i/16)**2.45 if a==1 else v))
            pipe('Stem',mat,path,r)
        for d,t in [(194,.41),(271,.399),(773,.412),(851,.395),(951,.421)]:
            mid=P(*hull(s,d,t,1))
            axis=(P(*hull(s,d+2,t))-P(*hull(s,d-2,t))).cross(
                 P(*hull(s,d,t-.023))-P(*hull(s,d,t+.023))).normalized()*s
            porthole(mid,axis,13.8)
        porthole(P(*hull(s,73.61,.417,2)),Vector((s*.316,-1,.053)).normalized(),12.9)
        acanthus(s)
    beadpin('Heel',cream,(0,62,356),5.08,14)

def porthole(mid,axis,r):
    # Portlights sit flush to the flared hull, orthogonal to the local
    # tangent at their centres; the casting buries into the plating.
    w=axis.orthogonal().normalized()
    h=axis.cross(w)
    def turn(name,mat,sections,n=36):
        return m.loft(name,mat,[[mid+axis*d+(w*cos(q*tau/n)+h*sin(q*tau/n))*r*k for q in range(n)]
                                for d,k in sections],smooth=True)
    turn('Oak backing',spruce,[(-8,.84),(-1,1.04),(1.31,1.03),(2,.93)])
    turn('Bronze',brass,[(-5,.9),(-1,.994),(2,1),(4,.955),(5.3,.9),(5.81,.746),(4.51,.69),(2.42,.665)])
    turn('Glass',pane,[(2,.611),(3,.669),(4,.634),(4.58,.58),(5.82,.39),(6.75,.24),(7,.06)])
    turn('Reveal',gold,[(4.5,.719),(5.43,.717),(6.12,.735),(6.12,.795),(5.72,.803),(4.67,.813),(4.67,.72)])


def acanthus(s):
    # Centre crease and rolled lip on each of the eight leaves. Follow
    # the flared hull in station space, including the changing sheer.
    for j,(tip,vtip) in enumerate([(1010,350),(1049,340),(1079,333),(1101,326)]):
        def spine(u):
            d=1106-(3-j)*1.57-u**2.37*(1106-tip)
            v=405-(3-j)*2.57-(405-vtip)*sin(1.32*u)/sin(1.32)
            return Vector((d,v))
        rings=[]
        for i in range(33):
            u=(1-cos(i*pi/32))*.5
            a,b=(spine(u+.0001)-spine(max(0,u-.0001))).normalized()
            normal=Vector((-b,a))
            c=spine(u)
            r=.073+(4.77+1.7*u)*u**1.19*(1-u**12)**.399
            ring=[]
            for k,z in [(-1,.66),(-1,2.58),(-.87,3.1),(-.63,3.36),(0,4.8),
                        (.63,3.36),(.87,3.1),(1,2.58),(1,.66)]:
                d,v=c+normal*r*k
                t=(v-deck(d))/(stripe(d)-deck(d))
                ring.append(P(*hull(s,d,t,z)))
            rings.append(ring)
        m.loft('Acanthus',gold,rings,smooth=True)

def planks():
    # The teak runs the entire length of the boat, planed to the sheer.
    def solve(x,isBow):
        a,b=(580,1110) if isBow else (62.01,580)
        for _ in range(17):
            t=(a+b)*.5
            if (beam(t)<x)==isBow:b=t
            else:a=t
        return (a+b)*.5
    m.loft('Subfloor',oak,[[P(s*beam(d)*.999,d,deck(d)+v) for s,v in ((-1,-.65),(1,-.65),(1,3),(-1,3))]
                           for d in stations[1:-1]])
    for i in range(-8,8):
        x1=i*15.25+.417
        x2=x1+14.38
        x=(x1+x2)*.5
        near=min(abs(x1),abs(x2))+.63
        far=max(abs(x1),abs(x2))+.66
        assert far<beam(580)
        a,b=solve(near,False),solve(near,True)
        sections=[a]+[k for k in stations if a+.01<k<b-.01]+[b]
        rings=[]
        for d in sections:
            limit=beam(d)-.528
            l,r=max(-limit,x1),min(limit,x2)
            edge=min(.43,(r-l)*.32)
            rings.append([P(u,d,deck(d)-z) for u,z in ((l,1),(l+edge,1.85),(r-edge,1.85),
                          (r,1),(r,-1.62),(l,-1.62))])
        m.loft('Teak',teak[(i*13+i*i*3)%5],rings)
        a,b=solve(far,False),solve(far,True)
        for k in [a+9,b-9,140+117*(i%2),462,813]:
            if not a+4<k<b-4:continue
            if k in (462,813,140+117*(i%2)):
                pipe('Plank joint',oak,[(x1,k,deck(k)-1.84),(x2,k,deck(k)-1.84)],.535,6)
            for z in [-4,4]:
                bolt((x,k+z,deck(k+z)-1.9),1.53,brass)


def steam():
    # Copper and cherry paddle boxes. Each wheel is bolted through its
    # brass outer ring and the inner bearing, both keyed to the same axle.
    d,v=541,389
    for s in (-1,1):
        box('Support',pine,(s*125.2,d,409),(10,326,14),4.2)
        box('Splash guard',pine,(s*114,541,359),(20,248,37),3.35)
        for k in (415,669):
            box('Comb',cream,(s*112,k,347),(26,11,30),4)
            box('Leg',cream,(s*124,k,348),(10,11,32),2.4)
            box('Chainplate',brass,(s*125,k,383),(11,11,47),3)
            bolt((s*126,k,360),6.1,gold)
            box('Seat',spruce,(s*124,k,416),(21,14,19),5.5)
        cylinder('Pillow block',bronze,X,d,v,s*111,s*128,43,2.76,48)
        tube('Box',maroon,X,d,v,s*117,s*130.32,81,100,3.8,64)
        cylinder('Paddle well',maroon,X,d,v,s*121,s*130.67,91,1.14,64)
    m.bone('Axle',P(0,d,v),[(1+f,(-360*f/48,0,0),(0,0,0)) for f in range(0,97,2)])
    cylinder('Shaft',iron,X,d,v,-153,153,17)
    for s in (-1,1):
        m.bone('Wheel'+str(s),P(s*154,d,v),[],'Axle')
        tube('Inner frame',heart,X,d,v,s*132,s*136,80,97,1.41,64)
        for i in range(10):
            a=tau*i/10+.158
            def point(r,b,x):
                return (s*x,d+r*sin(a)+b*cos(a),v-r*cos(a)+b*sin(a))
            def blade(name,mat,form,left,right,bevel):
                m.loft(name,mat,[[P(*point(r,b,x)) for r,b in form] for x in (left,right)],bevel,False)
            blade('Blade',orange,[(25,-6.21),(25,6.21),(84,13.25),(87,11),(87,-11),(84,-13.25)],132.6,155.3,2.353)
            blade('Float',scarlet,[(79,-11.63),(79,11.63),(94,13.4),(95,-13.4)],132.5,148,2.11)
            bolt(point(98,0,160.9),2.04,gold)
        tube('Outer ring',brass,X,d,v,s*146,s*160,90.8,105,2.43,96)
        bead('Lip',gold,X,d,v,s*159.34,103.3,1.36,96)
        bead('Bore',bronze,X,d,v,s*159.34,92,1.4,96)
        cylinder('Hub',brass,X,d,v,s*145,s*164,32.7,2.64,54)
        bead('Plate',gold,X,d,v,s*162.82,30.11,1.66,48)
        bead('Recess',bronze,X,d,v,s*164.13,22.48,1.18,48)
        spin('Grease cap',brass,X,d,v,[(s*x,r) for x,r in
             [(163,20),(165,20),(167,19),(169,14),(170,9),(171,4)]])
        for i in range(8):
            bolt((s*164.57,d+26*cos(tau*i/8),v+26*sin(tau*i/8)),2.86,gold)
        bolt((s*171,d,v),2.42,gold)
    part()


def contour(points,fillet):
    out=[]
    for i,p in enumerate(points):
        a,b,c=map(Vector,(points[i-1],p,points[(i+1)%len(points)]))
        f=min((a-b).length*.444,(c-b).length*.444,fillet)
        u=b+(a-b).normalized()*f
        v=b+(c-b).normalized()*f
        for t in [0,.22,.5,.78,1]:out.append(tuple(u.lerp(b,t).lerp(b.lerp(v,t),t)))
    return out

def surround(label,mat,poly,fillet,profile,middle):
    pts=contour(poly,fillet)
    return m.loft(label,mat,[[P(x*s,middle+(y-middle)*s,z) for x,y in pts] for z,s in profile],smooth=True)

def arch(x,d,nx,nd,width,base=313,h=67,rise=23):
    # Cast frames and individual vertical and horizontal glazing bars
    # follow each facet, including the quarters of the stern.
    normal=Vector((nx,nd,0)).normalized()
    side=Vector((-normal.y,normal.x,0))
    up=Vector((0,0,1))
    center=P(x,d,base)
    def at(q,z,k):
        return center+normal*k+side*q+up*z
    def light(label,mat,sections):
        def outline(depth,inset):
            w=width/2-inset
            if rise:
                arc=[(w*cos(i*pi/16),h-rise+(rise-inset)*sin(i*pi/16)) for i in range(17)]
                pts=[(-w,inset+2),(-w+2,inset),(w-2,inset),(w,inset+2)]+arc
            else:
                pts=contour([(-w,inset),(w,inset),(w,h-inset),(-w,h-inset)],1.7)
            return [at(a,b,depth) for a,b in pts]
        return m.loft(label,mat,[outline(*q) for q in sections],smooth=True)
    light('Moulding',ivory,[(-3,-3.21),(.91,-3.21),(2,-2.71),(2.18,-1)])
    light('Bezel',brass,[(.6,-.19),(2,.11),(3,.776),(3.08,2.67)])
    light('Sash',bronze,[(2.7,2.35),(3.12,2.4),(3.16,3.66)])
    light('Glass',turq,[(3.04,3.1),(3.58,3.47),(3.91,5.17)])
    w=width*.5
    if width>45:cross=(-.446,.446)
    else:cross=[0]
    for f in cross:
        tip=h-rise+(rise-3)*sqrt(1-f*f) if rise else h-2
        m.spindle('Mullion',gold,at(w*f,2,4),at(w*f,tip,4),1.16,8)
    for t in [h*.334,h*.652]:
        m.spindle('Sill',gold,at(-w+2,t,4),at(w-2,t,4),1.18,8)


def capital(s,d):
    x=s*106
    box('Pilaster',cream,(x,d,304),(6.5,7.8,104),2.88)
    box('Top',gold,(x,d,259),(7.76,7,2.1),.78)
    for j in (-1,0,1):
        rings=[]
        for i in range(12):
            t=i/11
            v=259-(14-abs(j)*1.56)*sin(t*pi*.49)
            mid=j*(2.41+10.4*t*t)
            r=1.54+2.93*t*t
            rings.append([P(s*(108+2.72*sin(k*tau/10)),d+mid+r*cos(k*tau/10),v) for k in range(10)])
        m.loft('Palm',gold,rings,smooth=True)

def salon():
    half=[(56,211),(105,278),(105,762),(99,778)]
    poly=half+[(-x,y) for x,y in half[::-1]]
    def panel(name,mat,low,high,w):
        surround(name,mat,poly,12.2,[(low,.992*w),(low-2,w),(high+2,w),(high,.998*w)],495)
    panel('Saloon',cream,364,232,1)
    panel('Skirting',ivory,358,350,1.016)
    panel('Windowsill',ivory,322,316,1.021)
    panel('Coffer',cream,246,231,1.027)
    panel('Gilt eave',gold,237,228,1.036)
    for s in (-1,1):
        for d in (327,404,482,562,644,722):
            arch(s*105,d,s,0,54)
        for d in (283,365,442,522,602,684,763):
            capital(s,d)
        arch(s*80.5,244.5,s*67,-49,51)
        arch(s*28.36,211,0,-1,42)
        pipe('Stile',ivory,[(s*54,211,242),(s*54,211,357)],3.47)
        pipe('Stile',cream,[(s*57,212,242),(s*57,212,357)],3.38)
        arch(s*82,778,0,1,24)
    pipe('Stile',ivory,[(0,211,238),(0,211,352)],3)
    # Tapering two-tier roof. The ridge has a flat just wide enough
    # for the spherical finials and raised ribs across the canopy.
    surround('Enamel eave',mint,poly,29,
             [(234,1.028),(232,1.048),(229,1.051),(226,1.034),(224,1.021)],495)
    crest=[(37,277),(69,315),(69,704),(33,719),(-33,719),(-69,704),(-69,315),(-37,277)]
    outer=contour(poly,29)
    step=contour(crest,17)
    sections=[]
    for t,v in [(0,229),(.066,224.9),(.25,220.1),(.52,214.7),(.89,210.5),(1,209),(1.09,207.33)]:
        sections.append([P(x+(u-x)*t,d+(b-d)*t,v) for (x,d),(u,b) in zip(outer,step)])
    m.loft('Saloon roof',mint,sections,smooth=True)
    surround('Ceiling',mint,crest,15,[(221,1),(212,1),(209,.98)],495)
    box('Peak',mint,(0,489,209.72),(108,410,7.16),3.2)
    pipe('Ridge',fern,[(0,222,225),(0,283,205.74),(0,663,205.74),(0,766,223)],2.6,10,23.1)
    for i,d in enumerate((284,401,514,627,702)):
        path=[]
        dx=1 if i==0 else -1 if i==4 else 0
        for x,v in [(-105,227),(-99,220),(-81,213),(-59,208),(-47,205.6),(0,205.6),
                    (47,205.6),(59,208),(81,213),(99,220),(105,227)]:
            path.append((x,d-abs(x)*.128*dx,v))
        pipe('Roof seam',fern,path,2.62,10,8.37)
        if i!=4:
            cylinder('Foot',pine,V,0,d,200,208,7.73)
            cylinder('Seat',gold,V,0,d,197,204,4.84)
            beadpin('Pearl',gold,(0,d,195),6.86,18)


def bridge():
    half=[(52,821),(66,830),(66,919),(22,957)]
    pilot=half+[(-x,d) for x,d in half[::-1]]
    def deckhouse(label,mat,bottom,top,w):
        surround(label,mat,pilot,7,
            [(bottom,w*.976),(bottom-2,w),(top+2,w),(top,w*.986)],893)
    deckhouse('Walnut',varnish,354,318,1.052)
    deckhouse('Wheelhouse',cream,322,173,1)
    deckhouse('Water board',ivory,323,314,1.03)
    deckhouse('Apron',ivory,256,248,1.026)
    deckhouse('Frieze',ivory,187,175,1.033)
    for s in (-1,1):
        for d in (856,898):
            arch(s*66,d,s,0,33,247,55,0)
        for d in (833,878,918):
            pipe('Reed',ivory,[(s*66,d,182),(s*66,d,317)],2.61)
        arch(s*44,938,s*38,44,39,247,55,0)
        arch(s*22,821,0,-1,30,247,55,0)
        pipe('Reed',ivory,[(s*22,957,182),(s*22,957,317)],2.61)
    arch(0,957,0,1,35,247,55,0)
    deckhouse('Gilding',gold,181,175,1.127)
    deckhouse('Copper',mint,177,168,1.166)
    surround('Roof',mint,pilot,20,[(171,1.119),(168,1.099),(165,.954),(161,.827),
             (156,.678),(151,.481),(148,.347),(145,.158),(145,.021)],893)
    for x,d in pilot:
        pipe('Copper rib',fern,[(k*x,893+(d-893)*k,v) for k,v in
             [(.037,144.8),(.46,150.7),(.82,160.5),(1.09,168.4)]],1.28,9,13.4)
    spin('Finial',gold,V,0,893,[(146,10),(141,9),(139,6),(128,5),(126,8),
             (122,8),(121,4)])
    cylinder('Base',mint,V,0,893,140,149,9.14)
    beadpin('Spire',gold,(0,893,115.36),6.97,18)
    cylinder('Light bracket',brass,V,0,944,137,166,5)
    cylinder('Step',pine,V,0,944,150,161,8)
    m.bone('Lamp',P(0,944,150),[(1+f,(0,0,29*sin(f*tau/96)),(0,0,0)) for f in range(0,97,3)])
    spin('Lamp hood',gold,D,0,138.6,[(934,3),(934.8,7),(937.1,9.23),(941,10.4),
        (951,13.2),(956,13.6),(958,11.2),(958,10)])
    bead('Bezel',brass,D,0,138.6,958,12.1,1.86)
    cylinder('Cowl',bronze,D,0,138.6,956,959,10.76)
    spin('Lens',candle,D,0,138.6,[(958,9.94),(959,9.58),(959.9,8.4),(960.6,4),(960.9,.76)])
    part()


def funnel():
    # A flared brass foot seats a hollow ochre stack. The black crown
    # and the red band are separate rolled surfaces.
    cylinder('Boiler',bronze,V,0,753,212,252,36.2)
    spin('Foot',gold,V,0,753,[(227,34),(212,35.3),(209,35.1),(207,32)])
    spin('Stack',honey,V,0,756,[(217,32),(203,32.2),(124,30.62),(121,30.7),
        (121,25.5),(207,25.4)],56,True)
    tube('Stripe',orange,V,0,756,122,93,25.61,30.98,1.31,56)
    tube('Cap',rubber,V,0,756,94,67,24.62,31.75,1.61,56)
    tube('Lining',soot,V,0,756,69,177,22.5,25.34,1.43,52)
    bead('Crown',rubber,V,0,756,73,30.67,4.44,64,12)
    for s in (-1,1):
        x=s*43
        cylinder('Gasket',brass,V,x,697,199,213,6.9)
        conduit=[(x,697,211),(x,697,176)]
        for i in range(13):conduit.append((x,710-13*cos(i*pi/12),176-13*sin(i*pi/12)))
        conduit.extend([(x,723,182),(s*28,733,182),(s*19,740,182)])
        pipe('Exhaust',brass,conduit,4.46,12,1.88)
        cylinder('Pipe socket',gold,V,x,723,179,185,5)
    box('Boiler room',cream,(0,803,319),(175,104,84),8.3)
    box('Trim',ivory,(0,800,280),(178,107,8),3)
    box('Step',linen,(0,804,356),(183,104,11),3.7)
    x,d=0,803
    spin('Valve',brass,V,x,d,[(282,15),(234,14.4),(226,10),(223,6)])
    for v in (272,241,230):cylinder('Clamp',gold,V,x,d,v,v+3.84,15.33)
    cylinder('Reed',brass,V,x,d,193,225,5.67)
    beadpin('Whistle',gold,(x,d,196),5.7,16)
    cylinder('Collar',gold,V,x,d,217,224,6.21)
    # Steam whistle on an articulated pull bar.
    m.bone('Whistle',P(x,d,213),[(f+1,(0,17*max(0,-cos(f*tau/48))**5,0),(0,0,0))
           for f in range(0,97,2)])
    cylinder('Lever',brass,X,d,212,-4,15,2.31,n=14)
    bolt((15,d,212),2.6,honey)
    part()


def lifering(x,d,v):
    s=1 if x>0 else -1
    # Rope-bound kapok buoys, four raised red bindings at quarter turns.
    bead('Kapok',ivory,X,d,v,x,22.98,7.51,64,14)
    for i in range(4):
        sections=[]
        for j in range(9):
            a=tau*i/4+(j-4)*.042
            r=7.31+1.06*min(1,j*.69,(8-j)*.69)
            sections.append([P(x+r*cos(k*tau/14),
                d+(22.98+r*sin(k*tau/14))*sin(a),v+(22.98+r*sin(k*tau/14))*cos(a)) for k in range(14)])
        m.loft('Binding',scarlet,sections,smooth=True)
    pipe('Strap',brass,[(x-s*12,d,304),(x-s*7,d,288),(x+s*1,d,294)],2.81,9,5)

def rigging():
    for s in (-1,1):
        lifering(s*116,303,327)
        lifering(s*99,807,321)
        for side in [0,1]:
            run=[62,62.67,64,66,69,73,79,85,94,107,123,148,169,187,213] if side==0 else [888,902,922,943,962,981,1008,1040,1061,1088]
            posts=[62,78,109,162,211] if side==0 else [888,982,1040,1088]
            for d in posts:
                if d==62 and s<0:continue
                x=s*(beam(d)*.979)
                base=deck(d)-4
                top=deck(d)-(54 if side==0 else 39)
                cylinder('Stanchion',cream,V,x,d,top,base,3.49,n=14)
                cylinder('Foot',brass,V,x,d,base-6,base+2,5.21,n=14)
                cylinder('Socket',brass,V,x,d,top-4,top+4,4.23,n=14)
                if (not side and d in (78,162)) or (side and d in (888,982)):
                    cylinder('Newel',brass,V,x,d,top-13,top,3.12,n=14)
                    beadpin('Ball',gold,(x,d,top-10.71),5.94,16)
            for lift,r in ([(36,2.71),(54,3.74)] if side==0 else [(19,2.54),(39,3.68)]):
                path=[(s*beam(d)*.979,d,deck(d)-lift) for d in run]
                pipe('Rail',cream,path,r,10)
                if r>3:
                    pipe('Brass cap',brass,[(x,d,v-2.8) for x,d,v in path],1.52,8)
        for x,d in [(66,179),(58,976),(37,993)]:
            v=deck(d)-1.25
            cylinder('Post',brass,V,x*s,d,v-24,v,8.77)
            cylinder('Foot',bronze,V,x*s,d,v-5,v+1,11.64)
            cylinder('Lip',gold,V,x*s,d,v-27,v-22,12.46)
    for h in [19,39]:
        pipe('Bow',cream,[(-beam(1088)*.98,1088,deck(1088)-h),
              (0,1101,deck(1101)-h),(beam(1088)*.98,1088,deck(1088)-h)],2.75,9,7.31)
    cylinder('Jackstaff',brass,V,0,1101,261,306,3.47)
    beadpin('Button',gold,(0,1101,260),6.6,18)
    for s in (-1,1):
        for d in (452,645):box('Spacer',cream,(s*112,d,354),(19,6.38,14),2)
    spin('Socket',gold,V,0,104,[(359,12),(353,13),(352,7),(340,7),(338,6.32)])
    pipe('Flagpole',brass,[(0,104,349),(0,128,184)],4.26)
    beadpin('Knop',gold,(0,128,184),6.91,16)

def pennant():
    # Continuous skinned pennant. Each spar drives two neighbouring
    # spans. The local angles form two travelling waves per loop.
    length=79
    n=6
    for j in range(n):
        m.bone('Silk%d'%j,P(0,122.6-length*j/n,221),[(f+1,
            ((2.27 if j else -3)*sin(f*tau/24-.89*j)+2*(j==0),4*sin(f*tau/48-.66*j),
             (11 if j else 8)*cos(f*tau/24-j*1.19)+(0 if j else 4)),(0,0,0)) for f in range(0,97,2)],
             'Silk%d'%(j-1) if j else 'Root')
    rings=[]
    for i in range(n*4+1):
        u=i/(n*4)
        ring=[]
        for x,seq in [(1,range(9)),(-1,range(8,-1,-1))]:
            for j in seq:
                v=197+46*j/8+1.28*u+2.01*sin(u*tau)
                d=125.4-6*j/8-u*length+27*clamp((u-.62)/.38)*(1-abs(j/4-1))
                ring.append(P(x*.682+2*sin(2*pi*u+j*.23),d,v))
        rings.append(ring)
    flag=m.loft('Swallowtail',scarlet,rings,smooth=True)
    flag.vertex_groups.clear()
    groups=[flag.vertex_groups.new(name='Silk%d'%j) for j in range(n)]
    for i,ring in enumerate(rings):
        t=max(0,min(n-1,i/4-.5))
        k=int(t)
        ids=[i*len(ring)+q for q in range(len(ring))]
        groups[k].add(ids,1-t+k,'REPLACE')
        if t>k:groups[k+1].add(ids,t-k,'REPLACE')
    part()

def validate():
    rest={p.name:p.bone.matrix_local.inverted() for p in m.armature.pose.bones}
    center=P(0,541,389)
    outer=0
    inside=999
    r=106
    for obj in m.parts:
        joint=obj.vertex_groups[0].name
        for v in obj.data.vertices:
            x,y,z=v.co-center
            if joint.startswith('Wheel'):
                assert y*y+z*z<r*r
                inside=min(inside,abs(x))
            elif joint=='Root' and y*y+z*z<(r+1)**2:
                outer=max(outer,abs(x))
    # The boxes and stanchions stay inboard of the paddle arcs at
    # every possible angle. Check the loop seam and both bearings too.
    print('Wheel clearance',inside-outer)
    assert inside-outer>1
    hood=next(obj for obj in m.parts if obj.name=='Lamp hood')
    nearest=999
    for frame in range(1,98):
        scene.frame_set(frame)
        pose={p.name:p.matrix@rest[p.name] for p in m.armature.pose.bones}
        if frame==1:first=pose
        for s in [-1,1]:
            wheel=pose['Wheel'+str(s)]
            bearing=P(s*154,541,389)
            assert (wheel@bearing-bearing).length<.001
            assert (wheel@center-center).length<.001
        gap=min((pose['Lamp']@v.co-P(0,893,137)).to_2d().length for v in hood.data.vertices)-10
        nearest=min(nearest,gap)
    print('Lamp-to-finial clearance',nearest)
    assert nearest>2
    assert max(abs(a-b) for key in pose for u,v in zip(pose[key],first[key]) for a,b in zip(u,v))<.002
    scene.frame_set(1)


def studio():
    m.rig()
    validate()
    m.armature.animation_data.action.name='Peregrine • Mail run'
    for frame,name in [(1,'Cast off'),(25,'To port'),(49,'Abeam'),(73,'To starboard'),(97,'Repeat')]:
        scene.timeline_markers.new(name,frame=frame)
    print(m.name,len(m.parts),'parts',len(m.bones),'bones',sum(len(p.data.vertices) for p in m.parts),'vertices')
    scene.world.color=(.173,.17,.196)
    m.studio(1024,beauty=(.93,.88,.398),lights=[
        ('Key',(-.82,.72,1.27),66,'ffedde'),
        ('Broadside',(.88,.72,1),58,'fff2da'),
        ('Fill',(.96,-.51,.28),36,'ffedd9'),
        ('Rim',(-.64,-.86,.78),68,'fff7ee'),
        ('Sky',(.13,-.11,1.56),42,'badfff'),
        ('Below',(.34,.95,-.49),13,'ffe6ca'),
        ('Bounce',(-.56,-.64,-.36),8,'fbe1bb')])
    scene.view_settings.view_transform='Standard'
    scene.view_settings.look='None'
    scene.view_settings.exposure=-.52
    bpy.ops.wm.save_as_mainfile(filepath=str(BUILD/(m.name+'.blend')),compress=True)
    if '--proof' in args:
        scene.world.use_nodes=True
        nt=scene.world.node_tree
        bg=nt.nodes['Background']
        mix=nt.nodes.new('ShaderNodeMixRGB')
        mix.inputs[1].default_value=(.174,.17,.196,1)
        mix.inputs[2].default_value=(1.432,1.237,.986,1)
        nt.links.new(nt.nodes.new('ShaderNodeLightPath').outputs['Is Camera Ray'],mix.inputs[0])
        nt.links.new(mix.outputs[0],bg.inputs[0])
        camera=scene.camera
        scene.cycles.samples=7 if '--draft' in args else 24
        scene.render.use_persistent_data=True
        scene.render.film_transparent=False
        views=[('front',0,0,1,414,516,516),('profile',pi*.5,0,1,1140,516,1140),
               ('back',pi,0,1,414,516,516),('plan',pi*.5,1.029,1,1140,548,1140),
               ('beauty',.914,.341,1,1080,678,1080)]
        origin=P(0,570,276)
        if '--paddles' in args:
            origin=P(0,541,389)
            views=[('wheel'+str(k),1.137,.05,k,405,304,405) for k in (1,5,8,13)]
        for label,a,e,f,w,h,span in views:
            scene.frame_set(f)
            eye=Vector((sin(a)*cos(e),cos(a)*cos(e),sin(e)))
            camera.location=origin+eye*3140
            camera.rotation_euler=(-eye).to_track_quat('-Z','Y').to_euler()
            camera.data.ortho_scale=span
            scene.render.resolution_x=w
            scene.render.resolution_y=h
            scene.render.filepath=str(BUILD/(m.name+'-'+label+'.png'))
            bpy.ops.render.render(write_still=True)
    if '--export' in args:
        scene.frame_set(1)
        plate=m.material('Plating','ffffff',.166,.36)
        # Leave the long plated hull out of the later simplification.
        for p in m.parts:
            if p.name in ('Cap','Plank','Sheer strake','Garboard','Stripe','Carvel bottom'):
                mat=p.data.materials[0].copy()
                p.data.materials[0]=mat
                finishes[mat.name]=plate
        m.export('turntide-links/assets/models',22,frame_step=1,finishes=finishes)

shell()
planks()
steam()
salon()
bridge()
funnel()
rigging()
pennant()
studio()
