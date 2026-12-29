"""Gannet • cable survey launch for Tidelock.

blender -b -t 9 --python-exit-code 5 -P tools/blender/survey.py -- gannet --proof
Lofted from the side elevation of docs/art/tidelock/gannet.webp, x across
the beam, d from transom towards bow, v measured down from the head of
the drawing. Starboard is +X. Waterline cuts the boot stripe at v = 431.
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
def P(x,d,v):
    return Vector((x,d-519,260-v)) if m.name=='gannet' else Vector((x,d,386-v))
def part(bone='Root'):
    m.active=bone
def clamp(x):
    return max(0,min(1,x))

finish={}
finishes={}
for name,k,rough in [('Brass',.68,.268),('Steel',.426,.32),('Lacquer',.18,.294),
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
iron=paint('Steel','Pewter','414050')
grate=paint('Steel','Grit','252535')
rubber=paint('Rubber','Pitch','1c1921')
soot=paint('Rubber','Black','0c0b15')
red=paint('Lacquer','Tomato','cf241a')
scarlet=paint('Lacquer','Cinnabar','f42c20')
heart=paint('Shell','Weathered red','901011')
maroon=paint('Shell','Seam','6f1414')
cream=paint('Shell','Porcelain','ffe5b7')
ivory=paint('Lacquer','Parchment','fff1d0')
linen=paint('Shell','Butter','e4b472')
navy=paint('Lacquer','Midnight','123354')
blue=paint('Shell','Ship bottom','102339')
cyan=paint('Lacquer','Peacock','147378')
petrol=paint('Lacquer','Cockpit','0d484f')
pane=paint('Glass','Bottle glass','0e312e')
turq=paint('Glass','Horizon','1e5241')
oak=paint('Shell','English oak','713517')
varnish=paint('Lacquer','Cognac','8b4118')
teak=[paint('Shell','Teak %d'%i,s) for i,s in enumerate(('b86932','bf7541','b46332','b56a39','d08146'))]
honey=paint('Shell','Manila','f8a411')
hemp=paint('Shell','Straw','ffcf44')
ochre=paint('Shell','Pitch cord','c2720e')
green=m.material('Starboard','05ad35',.117,.224,.5)
ruby=m.material('Port','f50f18',.117,.226,.48)
candle=m.material('Beacon','ffbf48',.14,.26,1.52)
white=m.material('Reflector','fff4ba',.184,.256,2.1)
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

beam=curve([(47,0),(48,44),(52,84),(58,107),(69,127),(84,140),(109,148),(142,153),
            (222,160),(346,167),(479,172),(582,173),(645,172),(703,167),(769,154),
            (820,137),(874,111),(920,78),(963,36),(982,14),(987,0)])
# v of deck, foot of stripe and keel. The harpoon-like raised prow
# breaks the run of the gunwale just ahead of the life ring.
deck=curve([(40,361),(245,356),(417,352),(521,347),(550,343),(559,339),(568,324),
            (574,322),(691,311),(794,298),(884,279),(958,257),(988,245)])
stripe=curve([(47,434),(288,438),(472,439),(650,436),(745,432),(866,424),(988,416)])
shoe=curve([(47,451),(125,469),(233,487),(382,496),(704,498),(897,498),(988,497)])
stations=[47,47.35,48,49,50,52,55,58,62,65,69,75,82,90,100,113,128,*range(143,543,20),
           540,550,555,560,564,568,572,579,*range(586,886,15),*range(890,981,7),983,985,987]
def hull(s,d,t,out=0):
    """0..1 from the rail down to the stripe. 1..2 bilge and keel."""
    a=clamp(t-1)
    e=deck(d)
    b=stripe(d)
    f=1-13.42/(b-e)
    u=f*t/.865 if t<.865 else f+(1-f)*clamp((t-.865)/.135)
    x=beam(d)
    y=d+u*(14*clamp((292-d)/238)-78*clamp((d-669)/318))
    w=x*(1-(.057+.11*clamp((d-657)/343))*u)
    y+=11*a*clamp((166-d)/119)-98*a**1.35*clamp((d-645)/342)
    v=e+(b-e)*u+sin(a*pi*.5)*(shoe(d)-b)
    return (s*(w*cos(a*1.55)+out),y,v)
def rim(t,out=0):
    return [P(*hull(s,d,t,out)) for s in (1,-1) for d in (stations if s==1 else stations[::-1])
            if s==1 or d not in (47,987)]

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
    plating('Riveted keel',navy,[rim(t) for t in (1.999,1.96,1.9,1.84,1.76,1.68,1.59,1.47,1.32,1.21,1.12,1.04,1)])
    box('Keelson',blue,(0,487,489),(13,594,21),5)
    for j,(a,b) in enumerate(((0,.398),(.398,.69),(.69,.865),(.865,1))):
        rings=[rim(t,k) for t,k in [(a,-.61),(a+.008,.16),(a+.024,.56),(b-.012,.56),(b,.12),(b,-.66)]]
        plating(('Cap','Sheer strake','Lower strake','Boot stripe')[j],cream if j==3 else red,rings)
    for s in (-1,1):
        for t in (.398,.69):
            pipe('Hull seam',maroon,[hull(s,d,t,.24) for d in stations],.442,6)
        for d in (68,154,239,329,415,508,600,705,805,908,970):
            pipe('Rebate',maroon,[hull(s,d,t,.368) for t in (.09,.37,.58,.865)],.428,6)
            pipe('Plate seam',blue,[hull(s,d,t,.1) for t in (1,1.16,1.31,1.48,1.63,1.78,1.96)],.438,6)
            for t in (.156,.355,.447,.662,.838,.939,1.084):
                for dx in (-4.52,4.52):
                    bolt(hull(s,d+dx,t,.58),1.35 if t<.9 else 1.91,cream if .9<t<=1 else (navy if t>1 else red))
        for d in range(94,981,47):
            x,y,v=hull(s,d,.924,.45)
            bolt((x,y,v),2.35,cream)
        for t,r,k,mat in [(.063,6.24,1,rubber),(-.03,4,1.6,brass)]:
            pipe('Rail',mat,[(x,y,v+t*91) for x,y,v in [hull(s,d,0,k) for d in stations]],r,12)
        # Centre stem and stern posts in raised half-round sections.
        for d,dx in ((47,-1),(987,1)):
            for t0,t1,r,mat in ((0,.87,8,red),(.86,1,8,cream),(1,1.998,7.6,navy)):
                path=[]
                for k in range(11):
                    x,y,v=hull(s,d,t0+(t1-t0)*k/10)
                    path.append((s*.63,y+dx,v-6.8*(k/10)**2 if t0==1 else v))
                pipe('Stem',mat,path,r,14)
    cylinder('Knob',brass,V,0,981,229,250,8.31)
    cylinder('Bollard',gold,V,0,981,220,232,13.41,3.8)
    cylinder('Bolster',brass,V,0,975,241,251,13)
    # Skegs and rudder on a brass pintle just below the transom.
    for s in (-1,1):
        m.loft('Skeg',blue,[[P(s*x,d,v) for d,v in [(126,443),(133,481),(153,496),(197,495),(267,472),(280,452)]] for x in (56,71)],4,True)
    cylinder('Pintle',brass,V,0,173,444,487,5.41)
    m.bone('Rudder',P(0,173,468),[(f+1,(0,0,14*sin(f*tau/96)),(0,0,0)) for f in range(0,97,3)])
    m.loft('Blade',navy,[[P(x,d,v) for d,v in [(111,454),(120,484),(134,499),(181,499),(186,454)]] for x in (-6,6)],4.5,True)
    part()

def planks():
    # The teak runs the entire length of the boat, planed to the sheer.
    def solve(x,isBow):
        a,b=(580,986) if isBow else (47.12,580)
        for _ in range(17):
            t=(a+b)*.5
            if (beam(t)<x)==isBow:b=t
            else:a=t
        return (a+b)*.5
    m.loft('Subfloor',oak,[[P(s*beam(d)*.999,d,deck(d)+v) for s,v in ((-1,-.65),(1,-.65),(1,3),(-1,3))]
                           for d in stations[1:-1]])
    for i in range(-11,11):
        x1=i*15.33+.464
        x2=x1+14.4
        aft=[solve(abs(x)+2,False)+1.8 for x in (x1,x2)]
        fore=[solve(abs(x)+2,True)-2.4 for x in (x1,x2)]
        a,b=max(aft),min(fore)
        sections=[(k,k) for k in stations if a+2<k<b-2]
        rings=[]
        for u,v in [aft]+sections+[fore]:
            rings.append([P(x,d,deck(d)-r) for x,d,r in ((x1,u,1),(x1+.442,u,1.85),(x2-.442,v,1.85),
                           (x2,v,1),(x2,v,-1.62),(x1,u,-1.62))])
        m.loft('Teak',teak[(i*13+i*i*3)%5],rings)
        x=(x1+x2)*.5
        for k in [a+9,b-9,133+76*(i%2),324,801]:
            if not a+4<k<b-4:continue
            if k in (324,801,133+76*(i%2)):
                pipe('Plank joint',oak,[(x1,k,deck(k)-1.84),(x2,k,deck(k)-1.84)],.535,6)
            for z in [-4,4]:
                bolt((x,k+z,deck(k+z)-1.9),1.53,brass)

def trim():
    for s in (-1,1):
        def post(d,r=0):
            return (s*(beam(d)-5.4),d,deck(d)-r)
        for uprights,height in [([84,139,230,323,407,535],42),([585,685,781,851,927,952],33)]:
            for d in uprights:
                x,_,v=post(d)
                cylinder('Stanchion',ivory,V,x,d,v-.4,v-height,3.55,1,12)
                cylinder('Collar',ivory,V,x,d,v-2,v-7,6.51,1.8,14)
                bolt(post(d,height),5.11,ivory)
                cylinder('Socket',brass,V,x,d,v-height+6,v-height,4.74,1,14)
            ends=[k for k in stations+uprights if uprights[0]<=k<=uprights[-1]]
            pipe('Hand rail',ivory,[post(k,height) for k in sorted(set(ends))],3.94,14)
        for k in [144,353,558]:
            x=beam(k)+11
            v=deck(k)+38
            pipe('Lanyard',gold,[(s*(x-24),k,deck(k)-2),(s*(x-8),k,deck(k)-7),
                                  (s*(x+1),k,deck(k)+1),(s*(x+2),k,v-21)],2.32,10,5)
            spin('Rubber fender',rubber,V,s*(x+2),k,
                 [(v+y,r) for y,r in [(-34,3),(-33,7.4),(-30,10.5),(-26,12.8),(-19,13.7),
                     (16,13.7),(22,12.8),(26,10.5),(28,7),(29,3)]],24)
            cylinder('Tip',rubber,V,s*(x+2),k,v+25,v+31,5.63,1.4,12)
        for d in [646,764,856]:
            x=s*(beam(d)-39)
            v=deck(d)
            box('Fairlead',brass,(x,d,v-5),(18,35,8),3)
            for dd in [d-9,d+9]:
                cylinder('Bitt',gold,V,x,dd,v-4,v-18,5,2,16)
                cylinder('Bitt',gold,V,x,dd,v-17,v-23,8,2.42,20)
        for d,t,r in [(725,.372,23.81),(820,.382,23.45),(911,.376,23.21)]:
            mid=P(*hull(s,d,t,2))
            a=P(*hull(s,d+2,t))-P(*hull(s,d-2,t))
            b=P(*hull(s,d,t-.023))-P(*hull(s,d,t+.023))
            normal=a.cross(b).normalized()*s
            porthole(mid,normal,r)

def porthole(mid,axis,r):
    # Portlights sit flush to the flared hull, orthogonal to the local
    # tangent at their centres; the casting buries into the plating.
    w=axis.orthogonal().normalized()
    h=axis.cross(w)
    def turn(name,mat,sections,n=36):
        return m.loft(name,mat,[[mid+axis*d+(w*cos(q*tau/n)+h*sin(q*tau/n))*r*k for q in range(n)]
                                for d,k in sections],smooth=True)
    turn('Oak backing',maroon,[(-8,.84),(-1,1.04),(1.31,1.03),(2,.93)])
    turn('Bronze',brass,[(-5,.9),(-1,.994),(2,1),(4,.955),(5.3,.9),(5.81,.746),(4.51,.69),(2.42,.665)])
    turn('Glass',pane,[(2,.611),(3,.669),(4,.634),(4.58,.58),(5.82,.39),(6.75,.24),(7,.06)])
    turn('Reveal',gold,[(4.5,.719),(5.43,.717),(6.12,.735),(6.12,.795),(5.72,.803),(4.67,.813),(4.67,.72)])

def winch():
    a,b=214,272
    box('Plinth',grate,(0,a,355),(210,221,7),3)
    for s in (-1,1):
        box('Flitch',iron,(94*s,a,346),(22,217,16),3)
        box('Flitch',iron,(0,a+101*s,346),(177,14,16),3)
    cylinder('Main shaft',iron,X,a,b,-126,126,16,2)
    for s in (-1,1):
        for d in (121,307):bolt((94*s,d,338),4.46,gold)
        box('Foot',grate,(s*94,a,334),(22,198,13),4)
        m.loft('Fork',grate,[[P(s*x,d,v) for d,v in [(153,335),(163,314),(193,264),
                (202,256),(225,256),(267,313),(274,335)]] for x in (88,103)],4,True)
        for d in (138,285):
            bolt((s*91,d,327),4.71,brass)
        cylinder('Collar',iron,X,a,b,s*80,s*110,22,2)
        cylinder('Bearing',brass,X,a,b,s*105,s*119,23.21,2.5)
        cylinder('Boss',gold,X,a,b,s*116,s*129,16,3)
        cylinder('Sleeve',bronze,X,a,b,s*127,s*131,10,1.82,8)
        pipe('Stay',iron,[(s*102,169,329),(s*102,201,290)],3.4)
        pipe('Stay',iron,[(s*102,261,329),(s*102,230,290)],3.4)
    m.bone('Cable spool',P(0,a,b),[(f+1,(f*-3.75,0,0),(0,0,0)) for f in range(0,97,4)])
    for s in (-1,1):
        tube('Spool flange',brass,X,a,b,65*s,81*s,55,78,3,56)
        bead('Turned edge',gold,X,a,b,s*79.5,74.41,1.75)
        tube('Rim',gold,X,a,b,69*s,78*s,52,58,2)
        cylinder('Barrel',grate,X,a,b,65*s,88*s,28,2.5)
        for i in range(16):
            t=tau*i/16
            bolt((s*82,a+67*cos(t),b+67*sin(t)),3.3,gold)
            if i%4!=1:continue
            pipe('Spoke',brass,[(s*78,a+r*cos(t),b+r*sin(t)) for r in [23,59]],3.6)
    cylinder('Core',ochre,X,a,b,-58,58,54,2)
    for s in (-1,1):
        for i in range(4):bead('End lay',honey if i%2 else hemp,X,a,b,s*62,27+i*8.52,4.81,48)
    # One swept cable, three twisted strands in a left-handed lay.
    for j,mat in enumerate([honey,hemp,honey]):
        pts=[]
        for i in range(16*132+1):
            t=i*tau/132
            u=11*t+j*tau/3
            x=63.2-i/132*7.9+1.985*cos(u)
            r=60.5+1.985*sin(u)
            pts.append((x,a+cos(t)*r,b+sin(t)*r))
        pipe('Twine',mat,pts,2.77,7)
    part()
    for s in (-1,1):
        box('Chock',brass,(s*25,54,368),(10,32,55),4)
        cylinder('Pin',brass,X,47,352,20*s,33*s,5.814)
        cylinder('Roller',gold,X,47,352,s*21,0,8)
        cylinder('Roller',gold,X,47,385,s*21,0,8)
        cylinder('Socket',brass,V,78*s,71,350,362,10.4)
        cylinder('Cap',brass,V,78*s,71,343,350,12)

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

# Flat light assemblies on each face of the curved pilot house.
def light(a,b,t,width,base=220,h=64):
    start=P(*a,base)
    end=P(*b,base)
    right=(end-start).normalized()
    out=Vector((right.y,-right.x,0))
    up=Vector((0,0,1))
    p=start.lerp(end,t)
    def paneform(label,mat,steps):
        rings=[]
        for d,k in steps:
            w,r=width*.5-k,h*.5-k
            shape=contour([(w,r),(-w,r),(-w,-r),(w,-r)],max(3,10.5-.72*k))
            rings.append([p+out*d+right*x+up*z for x,z in shape])
        return m.loft(label,mat,rings,smooth=True)
    paneform('Gasket',bronze,[(-3,.37),(1,0),(2,.26),(3,1.2)])
    paneform('Gunmetal frame',gold,[(1,1.1),(3.5,1.1),(5.5,2.48),(5.8,3.6),(5.7,4.7),(4,6.32)])
    paneform('Seal',soot,[(3.9,5.2),(4.6,5.99),(4.51,7.71)])
    paneform('Tempered green glass',pane,[(4.46,7.4),(4.8,7.9),(5.1,9.7),(5.36,11)])

def bridge():
    side=[(104,456),(134,596),(130,684),(97,749),(36,780)]
    walls=side+[(-x,k) for x,k in side[::-1]]
    stern=[(97,389),(116,450),(107,526),(-107,526),(-116,450),(-97,389)]
    surround('Boiler shelter',cream,stern,15,[(345,1),(341,1.02),(265,1.005),(260,1),(257,.959)],457)
    surround('Running plate',linen,stern,15,[(346,1.024),(342,1.04),(337,1.035),(336,1.02)],457)
    surround('Soffit',ivory,stern,15,[(263,1.034),(257,1.032),(255,1.012),(255,.91)],457)
    surround('Pilot house',cream,walls,16,[(344,.996),(338,1),(332,1),(183,1),(172,.996),(170,.96)],620)
    # The footing follows the rise and step of the deck at the prow.
    for j,(u,v) in enumerate(zip(walls,walls[1:]+walls[:1])):
        if j in (0,8):
            light(u,v,.274,49)
            light(u,v,.668,51)
        elif j==9:
            light(u,v,.224,58)
            light(u,v,.776,58)
        else:light(u,v,.5,64 if j in (1,7,4) else 57)
        if j==9:continue
        for t in (.084,.916):
            x=u[0]+t*(v[0]-u[0])
            d=u[1]+t*(v[1]-u[1])
            for z in (186,259,281,315,334):
                if z+3<deck(d):bolt((x,d,z),1.92,ivory)
    for s in (-1,1):
        pipe('Lap',ivory,[(s*134,596,178),(s*134,596,321)],1.55,8)
        # Lifebuoys, rounded cloth bands fitted over a red torus.
        x0=135*s
        y=486
        z=294
        bead('Lifebelt',scarlet,X,y,z,x0,26.4,8.86,48,14)
        bead('Rope',ivory,X,y,z,x0-s*4,35.7,1.65,48,7)
        for i in range(4):
            q=i*pi/2
            angles=[q-.19,q-.173,q+.173,q+.19]
            m.loft('Bindings',ivory,[[P(x0+9.34*sin(r*tau/14),y+cos(w)*(26.4+9.34*cos(r*tau/14)),
                                        z+sin(w)*(26.4+9.34*cos(r*tau/14))) for r in range(14)] for w in angles],smooth=True)
            pipe('Ring strop',linen,[(s*x,y+33*cos(q),z+33*sin(q)) for x in [105,131]],2.54,8)
        for d in [399,446]:
            for v in [270,315,334]:
                bolt((s*(97+.305*(d-389)),d,v),2,ivory)
    surround('Teal eaves',petrol,walls,42,[(185,1.028),(184,1.084),(181,1.105),(177,1.107),(175,1.091)],620)
    surround('Turquoise roof',cyan,walls,42,[(181,1.094),(179,1.12),(175,1.117),(171,1.092),(165,1.021),
              (157,.87),(151,.664),(148,.482),(146,.232),(146,.079)],620)
    for q,mat,r in [(.978,petrol,1.14),(.989,cyan,.92)]:
        ring=[(q*x,620+(d-620)*q,163.11) for x,d in contour(walls,42)]
        pipe('Roof inset',mat,ring+ring[:1],r,7)
    for s in (-1,1):
        for i in range(16):
            x,d=contour(side+[(-x,k) for x,k in side[::-1]],42)[int((i+.5)*25/16)]
            bolt((s*x,620+(d-620),163.2),1.99,cyan)

def funnel():
    def stack(label,mat,steps):
        rings=[[P(radius*cos(t*tau/40),410+(v-145)*.128+radius*sin(t*tau/40),v) for t in range(40)] for v,radius in steps]
        return m.loft(label,mat,rings,smooth=True)
    stack('Stack',cream,[(262,44),(258,42),(252,40),(149,35)])
    stack('Stack stripe',red,[(203,38.874),(201,39.28),(184,38.336),(183,37.11)])
    stack('Stack cap',rubber,[(164,36.5),(141,36.44),(140,39),(136,39.82),(134,37.56),
             (134,32),(137,30),(168,29.45),(179,28.5)])
    stack('Interior',soot,[(180,27),(171,30),(166,28),(165,24),(165,11)])
    stack('Lip',grate,[(144,38),(142,39.7),(139,40.51),(137,39.8)])

def instruments():
    for s,light in ((-1,ruby),(1,green)):
        x=104*s
        d=657
        cylinder('Pad',petrol,V,x,d,150,165,15.69,2)
        cylinder('Socket',brass,V,x,d,145,151,17.42,2)
        spin('Running light',light,V,x,d,[(146,12.71),(131,12.62),(125,10.41),(122,6.84),(121,3.61)],28)
        bead('Guard',brass,V,x,d,144,12.31,1.24)
    spin('Raked mast',varnish,V,0,584,[(151,9.11),(33,5.82)])
    cylinder('Shoe',brass,V,0,584,138,152,16)
    cylinder('Masthead',brass,V,0,584,20,34,5.91)
    beadpin('Ball',gold,(0,584,21),10.2,22)
    for v in (38,69):
        bead('Halyard',bronze,V,0,584,v,6.5,1.5,18)
    cylinder('Collar',brass,V,0,665,139,150,13.41)
    spin('Aerial',brass,V,0,665,[(143,11),(120,9),(108,9.79),(105,6.41),(89,5.66)])
    cylinder('Pivot',brass,V,0,665,85,94,10.41)
    m.bone('Scanner',P(0,665,75),[(f+1,(0,0,-38+7.5*f),(0,0,0)) for f in range(0,97,2)])
    cylinder('Bearing',ivory,V,0,665,74,90,12.22)
    m.box('Radar',ivory,P(0,665,75),(124,16.5,15.9),4.31)
    part()
    # A yawing searchlight, hung in an independently elevating trunnion.
    y,z=710,128
    cylinder('Drum mount',brass,V,0,y,143,158,15.51)
    m.bone('Searchlight',P(0,y,z),[(f+1,(0,0,43*sin(f*tau/96-.74)),(0,0,0)) for f in range(0,97,2)])
    for s in (-1,1):
        pipe('Yoke',brass,[(25*s,y,z),(25*s,y,z+4),(20*s,y,z+15),(10*s,y,z+19),(0,y,z+19)],3.61,12,5)
        cylinder('Hinge',brass,X,y,z,20*s,29*s,5.73)
    m.bone('Tilt',P(0,y,z),[(f+1,(6+6*sin(f*tau/48),0,0),(0,0,0)) for f in range(0,97,2)],'Searchlight')
    spin('Reflector body',brass,D,0,z,[(y-21,5),(y-19,10),(y-15,16.71),(y-9,20.47),
                                      (y+8,22),(y+11,22.62),(y+14,21.71)],36)
    bead('Bezel',gold,D,0,z,y+13,20.71,2.43)
    spin('Warm glass',candle,D,0,z,[(y+13,18.69),(y+15,17.46),(y+17,12.21),(y+17.82,7.91)],32)
    m.gem('Beam',white,P(0,y+17,z),(8.54,1.64,8.54))
    part()

def pennant():
    # Continuous skinned pennant. Each spar drives two neighbouring
    # spans. The local angles form two travelling waves per loop.
    length=119
    n=6
    for j in range(n):
        m.bone('Silk%d'%j,P(0,578-length*j/n,52),[(f+1,
            ((2.27 if j else -3)*sin(f*tau/24-.89*j)+2*(j==0),4*sin(f*tau/48-.66*j),
             (11 if j else 8)*cos(f*tau/24-j*1.19)+(0 if j else 38)),(0,0,0)) for f in range(0,97,2)],
             'Silk%d'%(j-1) if j else 'Root')
    rings=[]
    for i in range(n*4+1):
        u=i/(n*4)
        ring=[]
        for x,seq in [(1,range(9)),(-1,range(8,-1,-1))]:
            for j in seq:
                v=36+32*j/8+2*u-2*sin(u*tau)
                d=578-u*length+32*clamp((u-.62)/.38)*(1-abs(j/4-1))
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
    rig=m.armature
    rest={p.name:p.bone.matrix_local.inverted() for p in rig.pose.bones}
    def clearance(label,bone,axis,radius):
        # Conservative radial clearance to a tall fixed obstacle. Distance to
        # the unrounded box is used for the radar instead of endpoint tests.
        p=next(ob for ob in m.parts if ob.name==label)
        mat=rig.pose.bones[bone].matrix@rest[bone]
        return min(((mat@v.co)-axis).to_2d().length-radius for v in p.data.vertices)
    low=[999]*4
    first=None
    for frame in range(1,98):
        scene.frame_set(frame)
        pose={p.name:p.matrix@rest[p.name] for p in rig.pose.bones}
        if not first:first=pose
        scan=pose['Scanner'].inverted()@P(0,584,75)-P(0,665,75)
        margin=Vector((max(abs(scan.x)-62,0),max(abs(scan.y)-8.25,0))).length-8.1
        reflector=clearance('Reflector body','Tilt',P(0,665,128),11)
        flag=min(((pose['Silk%d'%j]@P(0,578-119*j/6,52))-P(0,665,75)).to_2d().length-64 for j in range(6))
        drum=pose['Cable spool']@P(77,214,272)
        winch=351.5-78-(260-drum.z)
        low=[min(a,b) for a,b in zip(low,(margin,reflector,flag,winch))]
    print('Minimum separation in drawing units',low)
    assert min(low)>0,low
    assert max(abs(a-b) for key in pose for u,v in zip(pose[key],first[key]) for a,b in zip(u,v))<.002
    scene.frame_set(1)

def studio():
    m.rig()
    if m.name=='gannet':validate()
    else:check_bell()
    m.armature.animation_data.action.name='Charting the Reach' if m.name=='gannet' else 'Bell on the swell'
    for frame,name in [(1,'Cast off'),(25,'To port'),(49,'Abeam'),(73,'To starboard'),(97,'Repeat')]:
        scene.timeline_markers.new(name,frame=frame)
    print(m.name,len(m.parts),'parts',len(m.bones),'bones',sum(len(p.data.vertices) for p in m.parts),'vertices')
    scene.world.color=(.173,.17,.196)
    m.studio(1024,beauty=(.93,.88,.398),lights=[
        ('Key',(-.82,.72,1.27),81,'ffedde'),
        ('Broadside',(.88,.72,1),66,'fff2da'),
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
        mix.inputs[2].default_value=(.746,.604,.514,1)
        nt.links.new(nt.nodes.new('ShaderNodeLightPath').outputs['Is Camera Ray'],mix.inputs[0])
        nt.links.new(mix.outputs[0],bg.inputs[0])
        camera=scene.camera
        scene.cycles.samples=7 if '--draft' in args else 24
        scene.render.use_persistent_data=True
        scene.render.film_transparent=False
        views=[('front',0,0,1,438,524,524),('profile',pi*.5,0,1,1010,524,1010),
               ('back',pi,0,1,438,524,524),('plan',pi*.5,pi*.5,1,1010,435,1010),
               ('beauty',.862,.369,1,1060,716,1060)]
        origin=P(0,519,257)
        if m.name=='bell':
            origin=P(0,0,386)
            views=[('front',0,0,1,474,760,760),('profile',pi*.5,0,1,398,760,760),
                   ('back',pi,0,1,474,760,760),('plan',pi*.5,pi*.5,1,493,502,504),
                   ('beauty',.436,.232,1,630,898,842)]
        if '--flag' in args:
            origin=P(0,599,83)
            views=[('wind'+str(k),1.2,.12,k,671,312,373) for k in (1,7,13,19,25,39)]
        for label,a,e,f,w,h,span in views:
            scene.frame_set(f)
            eye=Vector((sin(a)*cos(e),cos(a)*cos(e),sin(e)))
            camera.location=origin+eye*3140
            camera.rotation_euler=(-eye).to_track_quat('-Z','Y').to_euler()
            if label=='plan':camera.rotation_euler=(0,0,pi*.5 if m.name=='gannet' else pi)
            camera.data.ortho_scale=span
            scene.render.resolution_x=w
            scene.render.resolution_y=h
            scene.render.filepath=str(BUILD/(m.name+'-'+label+'.png'))
            bpy.ops.render.render(write_still=True)
    if '--draft' not in args:
        scene.frame_set(1)
        if m.name=='gannet':
            # Keep the large, curved hull panels together in one primitive.
            # Mesh reduction across a long seam can change the reflected
            # light even when measured vertex displacement is very small.
            plate=m.material('Plating','ffffff',.155,.388)
            for p in m.parts:
                if p.name in ('Cap','Sheer strake','Lower strake','Boot stripe','Riveted keel'):
                    mat=p.data.materials[0].copy()
                    p.data.materials[0]=mat
                    finishes[mat.name]=plate
        m.export('tidelock/assets/models',29,frame_step=1,finishes=finishes)

if m.name=='gannet':
    shell()
    planks()
    trim()
    winch()
    bridge()
    funnel()
    instruments()
    pennant()
    studio()

def check_bell():
    # Check desk model dimensions in the moving frame of the buoy.
    rig=m.armature
    rest={p.name:p.bone.matrix_local.inverted() for p in rig.pose.bones}
    clear=[999,999]
    for frame in range(1,98):
        scene.frame_set(frame)
        pose={p.name:p.matrix@rest[p.name] for p in rig.pose.bones}
        if frame==1:first=pose
        inv=pose['Float'].inverted()
        chime=inv@pose['Yoke']@P(0,0,350)
        weight=inv@pose['Pendulum']@P(0,0,415)
        clear[0]=min(clear[0],96-91-abs(chime.x))
        clear[1]=min(clear[1],442-(386-weight.z+21.51))
    print('Bell and clapper margins',clear)
    assert min(clear)>0
    assert max(abs(a-b) for key in pose for u,v in zip(pose[key],first[key]) for a,b in zip(u,v))<.002
    scene.frame_set(1)

def floatbody():
    """Enamel dome, deep iron bowl and four-point wind star."""
    goldpaint=paint('Shell','Indian yellow','ffba0c')
    for surface,roughness in [(brass,.354),(gold,.324),(goldpaint,.439),(navy,.427)]:
        surface.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value=roughness
    gun=paint('Steel','Steel casing','354355')
    m.bone('Float',P(0,0,592),[(f+1,(3.4*sin(f*tau/96),2.8*sin(f*tau/48),0),
           (0,0,5*sin(f*tau/48))) for f in range(0,97,2)])
    dome=[(442,12),(443,27),(445,39),(450,54),(456,72),(465,89),
          (478,107),(498,130),(525,151),(552,165),(568,170),(584,170)]
    base=[(603,158),(622,157),(645,146),(664,132),(688,107),(707,81),
          (725,50),(732,32),(736,17),(737,3)]
    spin('Float',goldpaint,V,0,0,dome,64)
    spin('Base',navy,V,0,0,base,64)
    spin('Ivory band',cream,V,0,0,[(566,167),(567,175),(569,179),(574,180),(579,177),
                       (583,177),(603,177),(607,179),(611,177),(613,166)],64)
    spin('Skirt',brass,V,0,0,[(605,169),(607,177),(609,180),(616,179),(621,175),(624,165),(624,144)],64)
    bead('Capping',ivory,V,0,0,574,175.9,3.6,64)
    bead('Wire roll',gold,V,0,0,608,177.5,2.21,64)
    for j in range(14):
        q=j*tau/14
        def at(r,v):
            return r*sin(q),r*cos(q),v
        bolt(at(177,593),10.71,gold)
        bolt(at(144,648),4.14,iron)
        if j%2==0:
            pipe('Lap',blue,[at(r+.22,v) for v,r in base[1:]],1.64,8)
    for s in [-1,1]:
        bead('Sling',brass,D,s*185,531,0,20,6.76,38,14)
        bead('Sling lip',gold,D,s*185,531,4.5,21,1.64,38,8)
        pipe('Flange',bronze,[(s*148,0,513),(s*166,0,549)],11,16)
        pipe('Escutcheon',brass,[(s*148,0,513),(s*166,0,549)],9,16)
    # Four radial flutes on the emblem follow the slope of the float.
    mid=P(0,142,507)
    up=Vector((0,-.61,.7924))
    out=Vector((0,.7924,.61))
    right=Vector((1,0,0))
    corners=[]
    for j in range(8):
        v=(52.1 if j%2==0 else 16.8)
        d=-7 if j%2==0 else .15
        corners.append(mid+v*(cos(j*pi/4)*right+sin(j*pi/4)*up)+d*out)
    m.loft('Compass edge',bronze,[[p+out*d for p in corners] for d in (-15,2)],1.15)
    for j,p in enumerate(corners):
        q=corners[(j+1)%8]
        m.loft('Wind rose',[gold,sun,brass,sun][j%4],[[p+out*d,q+out*d,mid+out*(9+d)] for d in (0,4)],1)
    for s in (-1,1):
        strip=[(s*x,v) for x,v in [(137,485),(133,420),(134,360),(132,326),(126,285),(109,240),
              (91,205),(80,192),(66,184),(36,181),(0,180),(0,213),(43,216),(58,221),
              (67,231),(81,255),(92,288),(97,320),(98,357),(96,423),(91,463)]]
        m.loft('Davit',gun,[[P(x,d,v) for x,v in strip] for d in (-17,17)],4.25,True)
        for k in (-1,1):
            edge=[(x-.95*s if i<9 else x+1.13*s,k*15.29,v+1.2 if i<9 else v-1.2)
                  for i,(x,v) in enumerate(strip)]
            pipe('Lip',grate,edge[:10],1.64,8,5.4)
        anchor=[(76,453),(94,457),(118,467),(142,474),(142,500),(133,504),(106,493),(83,471),(72,465)]
        m.loft('Foot',gun,[[P(s*x,d,v) for x,v in anchor] for d in (-42,42)],4.1,True)
        for k in (-1,1):
            for x,v in [(67,210),(113,449)]:
                cylinder('Socket',blue,D,s*x,v,k*15,k*22,15.6,1.47,28)
                beadpin('Cap',gold,(s*x,k*21,v),12.25,17)
    cylinder('Hub',gun,V,0,0,181,217,31.21,4.78,40)
    cylinder('Bead',bronze,V,0,0,213,222,21)
    cylinder('Cap',gold,V,0,0,171,181,34,3.32,40)
    spin('Crown',brass,V,0,0,[(173,28),(167,32),(150,38),(141,37)],36)
    cylinder('Finial',brass,V,0,0,142,155,42.44,4.1,40)
    for j in range(8):
        bolt((34*cos(j*tau/8),34*sin(j*tau/8),160),4.83,gold)

def bell():
    # The bell pivots on the crossbar. The clapper lags its parent on
    # the outward swing. The supporting iron stays fixed to the hull.
    m.bone('Yoke',P(0,0,218),[(f+1,(14*sin(f*tau/48),1.1*sin(f*tau/24),0),(0,0,0))
                            for f in range(0,97,2)],'Float')
    cylinder('Throat',brass,V,0,0,218,247,14.52)
    spin('Bell',brass,V,0,0,[(235,18),(240,24),(244,31),(252,43),(261,48),
         (274,52),(299,58),(311,64),(320,71),(323,75),(325,78),(328,80),(328,83),(332,85),(346,90),(350,91),(354,89),(355,87),
         (354,82),(332,69),(317,54),(315,46)],56)
    cylinder('Lug',gold,V,0,0,233,242,21.63,2.87)
    bead('Mouth',gold,V,0,0,350,88,3.23,56)
    bead('Fillet',gold,V,0,0,325,76,2.62,56)
    spin('Interior',bronze,V,0,0,[(351,84),(338,77),(328,67),(315,56)],44)
    m.bone('Pendulum',P(0,0,321),[(f+1,(16*sin(f*tau/24),12*sin(f*tau/48),0),(0,0,0))
                                for f in range(0,97,2)],'Yoke')
    beadpin('Clapper',brass,(0,0,355),14.41,24)
    for j in range(3):
        pipe('Braided cord',heart if j==0 else red,[(4*cos(t+j*tau/3),4*sin(t+j*tau/3),349+4.1*t)
             for t in (i*.27 for i in range(52))],4.4,9)
    m.gem('Counterweight',brass,P(0,0,415),(21.51,21.51,21.51),32)
    part('Float')

def crystal():
    m.bone('Crystal',P(0,0,140),[(f+1,(0,0,f*3.75),(0,0,0)) for f in range(0,97,3)],'Float')
    fire=m.material('Sunlight','ffb407',.18,.25,.36)
    amber=m.material('Nectar','e78400',.31,.23,.16)
    glow=m.material('Glimmer','ffc21b',.21,.18,.95)
    citrine=m.material('Citrine','ffdb4d',.28,.19,.965)
    chips=[fire,amber,fire,glow,citrine,fire,glow,fire,fire]
    n=12
    def girdle(z,r,phase):
        return [P(r*sin(tau*(i+phase)/n),r*cos(tau*(i+phase)/n),z) for i in range(n)]
    bands=[girdle(144,31,.0),girdle(119,52,.5),girdle(99,57,0),girdle(82,49,.5),girdle(66,32,0)]
    tip=P(0,0,35)
    def facet(vertices,light,draw):
        center=P(0,0,102)
        m.mesh('Facet',light,[*vertices,center],[(0,1,2),(0,2,3),(1,2,3),(0,1,3)])
        for a,b in draw:m.spindle('Glint',citrine,vertices[a],vertices[b],.55,6)
    for i in range(n):
        for j,(a,b) in enumerate(zip(bands,bands[1:])):
            tri=[a[i],a[i-1],b[i-(j+1)%2]]
            facet(tri,chips[(i+4*j+3)%9],[(0,1),(1,2)])
            facet([b[i],b[i-1],a[i-j%2]],chips[(i*2+j*3)%9],[])
        facet([bands[-1][i],bands[-1][i-1],tip],[glow,fire,amber,glow][i%4],[(0,1),(0,2)])
    part()

if m.name=='bell':
    floatbody()
    bell()
    crystal()
    studio()
