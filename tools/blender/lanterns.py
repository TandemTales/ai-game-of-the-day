"""Neon Brick Breaker • models for the evening arcade.
Example (Blender 5.1):
blender -b -t 8 --python-exit-code 5 -P tools/blender/lanterns.py -- kitsune --proof
Rebuild the game version with --web --export. The drawing origin is at
the center of each object. X goes right and Y goes down the sheet. D
is relief above the face of the table, positive toward the player.
"""
from pathlib import Path
from math import pi,tau,cos,sin,sqrt,radians,atan2,hypot,exp,floor
import sys
from mathutils import Matrix,Vector
sys.path.insert(0,str(Path(__file__).resolve().parent))
from atelier import Model,bpy,BUILD,color
from turning import X,D,V,workshop

args=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
low='--web' in args
def P(x,y,d):return Vector((x,-d,-y))
def xyz(p):return p.x,-p.z,-p.y
def part(bone):m.active=bone
def joint(tag,p,parent='Root'):m.bone(tag,P(*p),[],parent)
def clamp(t,a=0,b=1):return max(a,min(b,t))
def ease(a,b,t):
    u=clamp((t-a)/(b-a))
    return u*u*(3-2*u)
def blend(a,b,t):return [mix(x,y,t) for x,y in zip(a,b)]
def mix(a,b,t):return a+(b-a)*t
def sign(t,q):return (1 if t>=0 else -1)*abs(t)**q
def count(k,lo=5):return max(lo,round(k*(.68 if low else 1)))
def rotation(axis,deg):return Matrix.Rotation(radians(deg),3,axis)
def about(p,a):return Matrix.Translation(p) @ a.to_4x4() @ Matrix.Translation(-Vector(p))
def rounded(label,mat,c,rx,rd,rv,n=32,k=18):
    return m.loft(label,mat,[[P(c[0]+rx*cos(t)*cos(i*tau/n),c[1]+rd*cos(t)*sin(i*tau/n),c[2]+rv*sin(t))
        for i in range(n)] for t in [-1.569+3.138*j/k for j in range(k+1)]],smooth=True)
def sphere(label,mat,c,r,n=28):
    return rounded(label,mat,c,r,r,r,n,n//2)

def rail(label,mat,pts,width,rad=None):
    path=[Vector(p) for p in pts]
    rings=[]
    jmax=len(path)-1
    u=(path[1]-path[0]).orthogonal().normalized()
    n=rad or (6 if low else 9)
    for j,p in enumerate(path):
        v=(path[min(jmax,j+1)]-path[max(0,j-1)]).normalized()
        w=v.cross(u).normalized()
        u=w.cross(v).normalized()
        r=width(j/jmax) if callable(width) else width
        rings.append([p+r*(u*cos(tau*i/n)+w*sin(tau*i/n)) for i in range(n)])
    return m.loft(label,mat,rings,smooth=True)



def route(pts,k,closed=False):
    # A corner-preserving cardinal spline in drawing coordinates.
    n=len(pts)
    idx=lambda i:i%n if closed else max(0,min(n-1,i))
    def point(u):
        i=int(u)
        t=u-i
        A,B,C,E=[pts[idx(i+a)] for a in (-1,0,1,2)]
        return tuple(b+(c-b)*t*t*(3-2*t)+.5*t*(1-t)*((c-a)*(1-t)-(e-b)*t)
                     for a,b,c,e in zip(A,B,C,E))
    return [point(i*(n if closed else n-1)/k) for i in range(k if closed else k+1)]

def bevelled(label,mat,outline,lo,hi,b=0):
    o=m.loft(label,mat,[[P(x,y,z) for x,y in outline] for z in [lo,hi]],b,b>0)
    return o
def corners(x,y,w,h,r,lean=0):
    a=w*.5;b=h*.5
    return [(x+s+lean*t,y+t) for s,t in ((-a+r,-b),(a-r,-b),(a,-b+r),(a,b-r),
                                         (a-r,b),(-a+r,b),(-a,b-r),(-a,-b+r))]
def tile(label,mat,x,y,w,h,lo,hi,r,b,lean=0):
    return bevelled(label,mat,corners(x,y,w,h,r,lean),lo,hi,b)
def side(poly,s):return [(x*s,y) for x,y in poly]

def palette():
    global finishes,ink,night,indigo,copper,bronze,gold,ivory,mist,blush,fuchsia,red,ruby,lapis
    global tin,black,ice,turquoise,mint,hot,rose,magenta,lemon,star,fire,amber,coral,blue
    global spin,cyl,tube,bead,box,dot,bolt,pipe
    finishes={}
    alloys={}
    def paint(tag,hexcode,metal=.4,rough=.285):
        k=(metal,rough)
        if k not in alloys:alloys[k]=m.material('Alloy '+str(len(alloys)+1),'ffffff',metal,rough)
        mat=m.material(tag,hexcode,metal,rough)
        finishes[mat.name]=alloys[k]
        return mat
    def light(tag,hexcode,g=2.3):return m.material(tag,hexcode,.13,.2,g)
    ink=paint('Gaskets','0b0816')
    black=paint('Obsidian','170b23')
    night=paint('Night','271445')
    indigo=paint('Iris','3a2362')
    lapis=paint('Sea glass','155785')
    turquoise=paint('Lagoon','008aa8')
    tin=paint('Chromium','babcd9',.74,.253)
    copper=paint('Auburn','783122',.74,.253)
    bronze=paint('Antique gold','b26929',.74,.253)
    gold=paint('Rose gold','ffbb59',.74,.253)
    ivory=paint('Rice porcelain','ffecd9',.23,.327)
    mist=paint('Pearl','f3d3cd',.29,.264)
    blush=paint('Blush','c388a6',.29,.264)
    fuchsia=paint('Dragonfruit','ff1277')
    red=paint('Carmine','bd0035')
    ruby=paint('Garnet','830534')
    ice=light('Arc','00e8ff')
    blue=light('Ultramarine','007cba',1.41)
    mint=light('Mist','89faff',3.4)
    hot=light('Neon','ff006c')
    rose=light('Aurora','ffb9d0',2.6)
    magenta=light('Bubble','ff22b6',2.6)
    amber=light('Amber','ff7d04')
    fire=light('Fire','ff3004')
    coral=light('Coral','fe102b')
    lemon=light('Morning','ffbf0b',2.84)
    star=light('Flare','fff6b6',3.45)
    spin,cyl,tube,bead,box,dot,bolt,pipe=workshop(m,P,gold)

def dye(obj,sample,layer="Dye"):
    data=obj.data
    colors=data.color_attributes.new(name=layer,type='BYTE_COLOR',domain='POINT')
    values=[]
    for v in data.vertices:
        rgb=sample(v)
        values.extend((rgb[0],rgb[1],rgb[2],1))
    colors.data.foreach_set('color',values)
    data.color_attributes.active_color=colors


def illuminated(label,energy,alternate=False):
    mat=m.material(label,'ffffff',.162,.253)
    nt=mat.node_tree
    bsdf=nt.nodes['Principled BSDF']
    def attr(key,y):
        node=nt.nodes.new('ShaderNodeVertexColor')
        node.layer_name=key
        node.location=(-675,y)
        return node.outputs[0]
    pigment=attr('Dye',320)
    if alternate and not low:
        mixer=nt.nodes.new('ShaderNodeMixRGB')
        mixer.location=(-362,258)
        nt.links.new(pigment,mixer.inputs[1])
        nt.links.new(attr('Prize',-60),mixer.inputs[2])
        p=mixer.inputs[0]
        for frame,v in [(49,0),(50,1)]:
            p.default_value=v
            p.keyframe_insert('default_value',frame=frame)
        pigment=mixer.outputs[0]
    nt.links.new(pigment,bsdf.inputs['Base Color'])
    nt.links.new(pigment,bsdf.inputs['Emission Color'])
    bsdf.inputs['Emission Strength'].default_value=energy
    finishes[mat.name]=m.material('Lit '+label,'ffffff',.162,.253,energy)
    return mat


def kitsune():
    # The visible rail stays perfectly level at y = -96, through every
    # recoil and extension. The wings slide along the wrapped inner spar.
    tile('Spar',night,0,6,1232,113,-39,38,36,6)
    tile('Backing',black,0,10,1234,105,-33,31,28,3)
    for s in (-1,1):
        # This underwing shows through as the paddle telescopes.
        for d in (-1,1):
            tile('Inner spar',black,s*393,7,444,108,36*d,44*d,20,3)
            tile('Bubble strip',bronze,s*353,7,419,87,41*d,50*d,16,2.7)
            tile('Bubble strip',indigo,s*356,7,416,78,48*d,54*d,14,2.25)
            tile('Runner',ink,s*371,7,381,61,51*d,55*d,11,1.85)
            for t in (-1,1):
                tile('Piping',blue,s*382,7+t*25,338,3,54*d,56*d,1,.5)
            for j in range(7):
                tile('Afterimage',(ice if j<5 else magenta),s*(253+j*35),7,17,33,
                     54*d,56.5*d,4,.86,-.69*s)
    tile('Aft cladding',night,0,4,416,118,-38,-56,45,4)
    tile('Connectors',gold,0,33,131,27,-54,-62,11,2)
    tile('Bridge',ink,0,31,123,17,-57,-65,6,3)
    tile('LED',blue,0,32,30,4,-64,-68,2,.94)
    # Gold rays behind the mask and the two ports on the reverse.
    tile('Fascia',ink,0,4,526,118,33,62,45,5)
    tile('Arch',night,0,2,515,113,60,68,46,3)
    for s in (-1,1):
        rays=[(s*x,y) for x,y in [(100,54),(166,-48),(213,-48),(114,54)]]
        bevelled('Keyway',ink,rays,66,69,1.4)
        bevelled('Rays',gold,side([(100,55),(166,-46),(211,-46),(116,55)],s),68,72,1.65)
        bevelled('Reflection',bronze,side([(98,49),(130,-45),(136,-45),(101,47)],s),68,71,1.14)
        bevelled('Notch',gold,side([(0,54),(146,54),(130,61),(0,61)],s),46,73,1.33)
        # A nest of machined rings, two spinning impellers and slotted
        # vanes. They show when the player turns the paddle over.
        x=s*86
        cyl('Port',ink,V,x,11,-27,-59,65,3.5)
        tube('Fan surround',bronze,V,x,11,-49,-71,52,65,2.88,count(68))
        tube('Gilt rim',gold,V,x,11,-62,-73,57,64,2,count(68))
        tube('Shade',ink,V,x,11,-58,-71,48,57,2.21,count(68))
        bead('Inner light',ice,V,x,11,-69,48,1.56,count(69))
        joint('Rotor'+str(s),(x,11,-50))
        for i in range(16):
            a=i*tau/16
            pts=[(x+r*cos(a+t),11+r*sin(a+t)) for r,t in [(14,0),(46,.11),(46,.29),(14,.355)]]
            bevelled('Jet blade',lapis,pts,-67,-62,1.43)
            edge=[(x+r*cos(a+t),11+r*sin(a+t)) for r,t in [(22,0),(46,.11),(46,.13),(22,.053)]]
            bevelled('Glint',tin,edge,-67.2,-66,.31)
        cyl('Spindle',black,V,x,11,-59,-72,24,1.88)
        tube('Spindle',lapis,V,x,11,-65,-74,14,21,1.86)
        cyl('Hub',ice,V,x,11,-67,-72,14,2)
        rounded('Optic',mint,(x,11,-73),9,9,2)
        part('Root')

    for s in (-1,1):
        label=str(s)
        joint('Wing'+label,(266*s,0,0))
        bevelled('Span',night,side([(110,-51),(654,-57),(710,-35),(710,7),
            (656,60),(229,61),(199,56),(122,56),(98,40),(98,-30)],s),-57,56,4.15)
        # End caps in two pieces. The internal gold flange sits inside
        # the clipped corners to frame the pearl insert.
        cap=[(655,-91),(692,-91),(732,-49),(732,-2),(656,63),(608,65),(605,42),(667,4),(680,-43)]
        bevelled('End cap',fuchsia,side(cap,s),-48,48,7.38)
        tile('Foot',night,s*418,62,161,41,-59,59,17,6.45)
        tile('Exhaust',black,s*418,74,145,20,-64,64,10,4.1)
        tile('Glowing grille',lapis,s*418,81,129,8,-59,59,3,1.7)
        for j in range(6):
            tile('Vent',ice,s*418,85,106,3,-46+j*17,-38+j*17,1,.8)
        for y in (-34,-23,-12):
            tile('Gasket',ruby,s*731,y,3.2,6,-34,34,1.2,.64)
            tile('Rib',night,s*732,y,2.8,4,-32,32,1.14,.55)
        bevelled('Beading',hot,side([(681,-88),(686,-88),(730,-48),(730,-4),
                  (657,61),(650,61),(726,-6),(726,-46)],s),24,28,1.5)
        bevelled('Beading',hot,side([(681,-88),(686,-88),(730,-48),(730,-4),
                  (657,61),(650,61),(726,-6),(726,-46)],s),-24,-28,1.5)
        bevelled('Collar',indigo,side([(656,-91),(673,-91),(687,-61),(674,-46),(665,-46)],s),
                 -68,68,5.37)
        for d in (-1,1):
            bevelled('Wingtip',fuchsia,side([(667,-89),(688,-89),(729,-49),(729,-4),
                (653,61),(615,61),(677,0),(692,-43)],s),38*d,63*d,4)
            bevelled('Polished face',fuchsia,side([(688,-76),(720,-47),(720,-8),
                (651,54),(623,54),(688,0),(703,-42)],s),61*d,65*d,1.9)
            bevelled('Highlight',magenta,side([(687,-87),(727,-48),(726,-42),
                (685,-83)],s),61*d,65*d,1.65)
            bevelled('Diffuser',ink,side([(230,40),(538,40),(499,74),(340,74),
                (313,52),(230,52)],s),25*d,55*d,2)
            bevelled('Fin',bronze,side([(328,58),(509,58),(499,83),(342,83)],s),48*d,57*d,2.1)
            bevelled('Exhaust',night,side([(339,60),(499,60),(488,84),(349,84)],s),48*d,60*d,2)
            tile('Vent',lapis,s*417,76,135,15,55*d,63*d,7,2)
            rounded('Reactor',ice,(s*417,77,63*d),59,5.7,2.9)
            rounded('Hot edge',mint,(417*s,77,65*d),49,2.44,2)
            if d>0:
                border=[(105,64),(199,1),(233,-21),(264,-34),(307,-40),(681,-45),(693,-42),
                    (683,-11),(641,32),(621,43),(588,47),(249,47),(211,59),(136,65)]
                inset=[(131,58),(209,4),(240,-16),(269,-28),(308,-33),(682,-39),(675,-14),
                       (636,27),(618,38),(589,42),(246,42),(209,54),(161,58)]
                panel=[(145,54),(215,7),(246,-12),(270,-22),(309,-29),(677,-34),(672,-16),
                       (633,25),(617,34),(584,38),(244,38),(207,50)]
            else:
                border=[(139,56),(178,-21),(198,-41),(678,-45),(693,-42),
                        (683,-11),(641,32),(621,44),(588,47),(246,47),(215,57),(184,56)]
                inset=[(148,53),(183,-18),(199,-35),(682,-39),(675,-14),
                       (636,27),(618,38),(589,42),(246,42),(214,52)]
                panel=[(155,48),(188,-16),(203,-29),(677,-34),(672,-16),
                       (633,25),(617,34),(584,38),(244,38),(212,47)]
            bevelled('Shadow',ink,side(border,s),53*d,66.5*d,4.5)
            bevelled('Surround',gold,side(border,s),63*d,74*d,3.4)
            bevelled('Beading',copper,side(inset,s),70*d,76*d,2.34)
            bevelled('Porcelain',mist,side(panel,s),73*d,83*d,4.57)
            for j in range(3):
                x=s*(497+j*44)
                tile('Slot',ruby,x,4,34,57,81*d,85*d,3,1,-.97*s)
                tile('Lamp',hot,x,4,24,52,84*d,87*d,3,.85,-.97*s)
                tile('Arc',rose,x,4,8,39,86*d,88*d,2,.74,-.97*s)
            if d<0:
                for j in range(3):
                    x=s*(230+j*8);y=-12+j*18
                    tile('Duct',blush,x,y,85-j*10,15,-81,-85,4,1.9,s*.53)
                    tile('Duct',ink,x,y,80-j*10,12,-84,-88,3,1.53,s*.53)
            # A bespoke ferrule at either end of the impact strip.
            bevelled('Collet',indigo,side([(662,-92),(676,-92),(691,-62),
                       (681,-48),(670,-48)],s),64*d,72*d,2.8)
            bevelled('Fillet',tin,side([(665,-93),(668,-93),(678,-49),(675,-49)],s),71*d,73*d,.76)
        # The upper bar has an oval cross section. The brilliant center
        # stripe mirrors the curvature of the glass, visible from both sides.
    joint('Impact rail',(0,-75,0))
    tile('Bed',black,0,-52,1353,19,-67,67,6,3.3)
    tile('Rod',turquoise,0,-74,1344,44,-58,58,16,5.7)
    tile('Wire',ice,0,-75,1340,36,-62,62,13,7.6)
    tile('Lamp',ice,0,-93,1321,6,-44,44,3,2.82)
    for d in (-1,1):
        rounded('Strip',mint,(0,-74,62*d),666,5.34,1.51,74,24)
        tile('Fillet',mint,0,-91,1314,2.14,57*d,61*d,1,.62)
        tile('Fillet',turquoise,0,-56,1314,3.4,55*d,60*d,1.5,.74)
        tile('Corona',ice,0,-60,1321,4,56*d,62*d,2,.73)
    mask()

def mask():
    joint('Visor',(0,-10,82))
    outline=[(0,-57),(33,-57),(46,-65),(66,-85),(83,-96),(89,-96),(95,-86),
             (101,-43),(112,-24),(117,-11),(110,12),(99,27),(84,36),
             (54,50),(35,64),(5,91),(0,94)]
    outline=outline+[(-x,y) for x,y in reversed(outline[1:-1])]
    path=route(outline,count(208,72),True)
    def surface(x,y):
        r=abs(x)
        def swell(cx,cy,w,h):
            return exp(-((r-cx)/w)**2-((y-cy)/h)**2)
        return 115-.0025*r*r-.0016*y*y+15*swell(0,42,19,43)+22*swell(0,68,32,24)\
            -11*swell(55,4,34,17)+10*swell(84,14,24,25)+8*swell(44,-30,53,16)\
            -6*swell(80,-68,17,26)
    def contour(label,mat,offset,flange):
        rings=[]
        for u,j in flange:
            rings.append([P(x*u,y*u,(surface(x*u,y*u)+offset+j) if j>-38 else -j)
                          for x,y in path])
        return m.loft(label,mat,rings,smooth=True)
    contour('Mount',gold,-2,[(.98,-50),(1.027,-68),(1.034,-8),(1.026,-4),(1.01,-3),(1,-5)])
    contour('Underlay',ruby,0,[(.96,-62),(1.006,-7.4),(1.005,-3.8),(.99,-1)])
    n=count(50)
    contour('Kitsune',ivory,0,[(.98,-63),(1,-7),(.999,-3.8),(.99,-1.7),(.981,-.44)]
         +[(.959*(1-i/(n+.02)),.02) for i in range(n+1)])
    def streak(label,mat,s,points,lift,dome,cut=1,shift=(0,0)):
        # Paint follows the cheek, brow and ear instead of floating on
        # a flat plane in front of the mask.
        n=count(46,20);k=count(10)
        path=route(points,n)
        rings=[]
        for j,(x,y,w) in enumerate(path):
            a,b=path[max(j-1,0)],path[min(j+1,n)]
            u,v=b[1]-a[1],a[0]-b[0]
            mag=max(.01,hypot(u,v))
            text=[]
            for i in range(2*k):
                angle=i*pi/k
                r=max(.14,w*cut)*cos(angle)
                X=(x+shift[0]+r*u/mag)*s
                Y=y+shift[1]+r*v/mag
                t=sin(angle)
                Z=surface(X,Y)+lift+(dome*(.13+.87*sin(pi*j/n)**.51)*t if t>0 else t*5)
                text.append(P(X,Y,Z))
            rings.append(text)
        return m.loft(label,mat,rings,smooth=True)
    # A blaze and two smaller flashes are inlaid in the brow.
    streak('Forehead',red,1,[(0,-53,6),(0,-43,6.6),(0,-29,4.88),(0,5,.2)],.21,.66)
    for s in (-1,1):
        def ear(mat,ratio,h,d):
            pts=route([(64,-49),(82,-81),(87,-84),(91,-75),(92,-50),(91,-47),
                       (79,-51),(65,-44),(58,-39)],count(57),True)
            def skin(r,e):
                points=[]
                for x,y in pts:
                    a=s*(80+(x-80)*r*ratio);b=-60+(y+60)*r*ratio
                    points.append(P(a,b,surface(a,b)+e))
                return points
            rings=[skin(.97,-1.4),skin(1,h-.2),skin(.98,h),skin(.93,h+.52)]
            rings.extend(skin(u,h+.37+d*(1-u*u)) for u in [.89,.76,.61,.44,.28,.11,.002])
            m.loft('Ear',mat,rings,smooth=True)
        ear(ruby,1.03,1,.1)
        ear(red,.936,1.72,1.21)
        streak('Brow',red,s,[(33,-48,.15),(31,-37,2.3),(22,-27,3.1),(16,-19,2.2),(12,-8,.14)],.5,.64)
        streak('Blaze',red,s,[(104,-7,.24),(97,10,3.8),(81,23,6.23),(53,34,4.66),(35,44,2.8),(28,53,.24)],.4,.74)
        edge=[(15,44,.01),(22,22,4.9),(37,7,10.3),(57,-2,11.28),(78,-13,8.7),(91,-24,4.3),(96,-37,.12)]
        streak('Mask line',red,s,edge,1,.56,1.45)
        streak('Socket',black,s,edge,1.62,2.03,1.11)
        lens=[(25,23,.14),(38,10,4.2),(50,5,7.35),(62,-1,7.48),(71,-10,2.42),(77,-15,.14)]
        streak('Eyeliner',gold,s,lens,3.44,2.4)
        joint('Eye'+str(s),(s*53,3,117),'Visor')
        streak('Iris',amber,s,lens,4.5,3.22,.8)
        streak('Sunlight',lemon,s,lens,6,3,.56)
        streak('Pupil',star,s,[(42,10,.14),(53,3,3.31),(62,-.7,2.94),(67,-7,.13)],8,3.3)
        part('Visor')
    bevelled('Muzzle',copper,[(0,83),(-2,70),(2,70)],96,132,1)
    def nose_layer(mat,points):
        shape=route([(-14,65),(-9,62),(0,61),(10,62),(14,65),(11,70),(0,78),(-10,71)],count(46),True)
        m.loft('Nose',mat,[[P(x*u,67+(y-67)*u,d) for x,y in shape] for u,d in points],smooth=True)
    nose_layer(ink,[(.76,116),(1.03,131),(1,137),(.91,140),(.42,144),(.02,145)])
    rounded('Reflection',indigo,(-5,65,142),3.8,1.37,1.63)


def gate():
    # A moving shrine with two enclosed lanterns, a hollow slatted
    # back and a front lightbox. The in-game legend is set in the glass.
    scarlet=m.material('Vermilion','ff290d',.31,.245,.21)
    scarlet['emit']=0
    finishes[scarlet.name]=m.material('Enamel','ffffff',.31,.245)
    lacquer=m.material('Urushi','860e12',.48,.265)
    teal=m.material('Roof tile','007689',.514,.235)
    lead=m.material('Standing seam','09aab3',.651,.255)
    smoked=m.material('Shade','480120',.42,.287)
    back=m.material('Soot','110f23',.27,.281)
    # The first half of the timeline is the danger phase. The second
    # one is the +1 life phase, with brighter green lanterns and lamps.
    def lamp(tag,bad,good,strength):
        mat=m.material(tag,bad,.132,.23,strength)
        mat['good']=good
        mat['emit']=0
        finishes[mat.name]=m.material('Lit '+tag,'ffffff',.132,.23,strength)
        if not low:
            bsdf=mat.node_tree.nodes['Principled BSDF']
            for k in ('Base Color','Emission Color'):
                p=bsdf.inputs[k]
                p.keyframe_insert('default_value',frame=49)
                p.default_value=color(good)
                p.keyframe_insert('default_value',frame=50)
        return mat
    glass=lamp('Lightbox','610010','005a31',.53)
    trim=lamp('Illuminated edge','ff1303','00fa66',2.6)
    arc=lamp('Filament','ff7350','65ffc2',3.1)
    glow=illuminated('Paper',2.52,True)
    rib=lamp('Braid','a91505','00854d',.91)
    dark=lamp('Dusk','751520','106438',.83)

    tile('Keel',lacquer,0,109,1290,23,-74,74,5,4.5)
    tile('Floor',gold,0,98,1283,6,-76,76,3,2.27)
    tile('Foot',scarlet,0,115,1282,7,-68,68,3,2.32)
    tile('Ridge',bronze,0,101,1288,5,-74,74,2,1.43)
    tile('Lintel',lacquer,0,-34,1312,33,-60,60,13,5.47)
    tile('Shadow',ink,0,-42,1288,9,-68,68,4,2.3)
    tile('Frame',scarlet,0,34,930,128,-49,49,25,6.5)
    tile('Glazing',gold,0,36,876,127,38,52,23,5.4)
    tile('Separator',back,0,36,866,123,51,56,19,2.27)
    tile('Tint',smoked,0,36,858,121,55,62,19,3.38)
    tile('Border',trim,0,38,845,104,61,65,15,1.95)
    tile('Neon stripe',arc,0,38,842,101,64,67,14,1.37)
    tile('Sign glass',glass,0,38,836,96,65,70,13,2.44)
    for s in (-1,1):
        tile('Reflection',dark,362*s,36,39,79,69,71,2,.79,-.98)
        for d in (-1,1):
            tile('Footing',gold,542*s,110,84,13,70*d,76*d,6,1.87)
            tile('Gasket',night,542*s,110,80,10,74*d,78*d,4,1.55)
            tile('Guide light',ice,542*s,110,74,6,76*d,81*d,2,1)
            tile('Guide light',mint,542*s,110,65,2.5,80*d,82*d,1,.5)
        x=s*488
        # Turned shrine pillars with footings and a solid disk to the side.
        cyl('Pillar',lacquer,D,x,0,-29,98,36,2,count(60))
        cyl('Column',scarlet,D,x,0,-9,77,33,2,count(60))
        for y,a,b,r in [(-31,-35,-21,48),(-15,-20,-2,40),(76,71,83,40),
                    (90,81,96,46)]:
            cyl('Pedestal',gold,D,x,0,a,b,r,2,count(64))
            cyl('Band',bronze,D,x,0,a,a+3,r+1,1,count(52))
            cyl('Band',gold,D,x,0,b-4,b,r+2,1.48,count(52))
        cyl('Side badge',bronze,X,34,0,x+s*29,x+s*39,24,3,count(34))
        cyl('Coin',gold,X,34,0,x+s*35,x+s*43,21,3,count(34))
        # A curving gold bracket connects the lantern to each eave.
        pts=route([(522,22),(532,-3),(560,-25),(598,-34),(654,-34),(661,-41)],count(28))
        for d in (-1,1):
            rail('Strut',gold,[P(x*s,y,62*d) for x,y in pts],4.45)
            rail('Strut',copper,[P(x*s,y-5,59*d) for x,y in pts],6.5)
        x=599*s
        joint('Lantern'+str(s),(x,-28,0))
        for t in (-1,1):
            y=33+t*49
            cyl('Mount',gold,D,x,0,y-8,y+8,30,1.86,count(51))
            bead('Rim',bronze,D,x,0,y,30,1.86,count(52))
            bead('Rim',gold,D,x,0,y+t*6,31,1.63,count(52))
        # Each rounded rib sits on a subtly corrugated diffuser.
        def profile(t):return 60*sqrt(max(.05,1-t*t/1.294))
        n=count(58,28)
        for i in range(8):
            a,b=i/4-1,(i+1)/4-1
            cy=33+47*a;r=profile(a)
            stations=[(cy,r-2),(cy,r+.2)]+[(33+47*u,profile(u)+sin((u-a)*pi*4)*1.32)
                       for u in (a+.03,a+.12,a+.22,b)]+[(33+47*b,profile(b)-1)]
            body=spin('Rice paper',glow,D,x,0,stations,n)
            def paint(shades):
                deep,red,tangerine,bright=[color(c) for c in shades]
                def sample(v):
                    X,Y,Z=xyz(v.co)
                    u=(X-x)/60
                    h=(Y-33)/47
                    t=exp(-3.4*u*u-2.76*h*h)
                    a=exp(-20*u*u-6.3*h*h)
                    k=clamp(.17+.87*(1-.5*u*u-.76*h*h)**2)
                    return blend(blend(deep,red,k),blend(tangerine,bright,a),t)
                return sample
            dye(body,paint(['910813','ff1201','ff3303','ffd240']))
            if not low:dye(body,paint(['00603f','0db745','0cf973','fbffa3']),'Prize')
            if i:bead('Hoop',rib,D,x,0,cy,profile(a)+.9,1.12,n,6)

        for j in range(6):
            a=tau*j/6
            coords=[]
            for k in range(21):
                u=k*.1-1;r=profile(u)+1.45
                coords.append(P(x+r*cos(a),33+47*u,r*sin(a)))
            rail('Cord',rib,coords,.81,6)
        part('Root')

    # Chamfered socket and rocking cooling fins in the rear.
    tile('Grille',gold,0,32,908,122,-42,-67,53,5.36)
    tile('Slot',back,0,32,886,109,-62,-71,49,4)
    for j in range(4):
        y=-3+j*23
        joint('Louver'+str(j),(0,y,-71))
        w=876-abs(y-31)*1.99
        tile('Louver base',black,0,y,w,21,-66,-79,9,3)
        tile('Vane',tin,0,y,w,13,-74,-91,6,6)
    part('Root')
    for j in (-1,0,1):
        w=201 if j else 253
        for d in (-1,1):
            tile('Header',ink,296*j,-28,w+8,10,d*56,d*65,5,2)
            tile('Strip',trim,296*j,-28,w,6,d*61,d*67,3,1.65)
            tile('Glow',arc,296*j,-28,w-6,2,d*64,d*69,1,.82)

    joint('Roof',(0,-43,0))
    # Sweep ceramic tiles over the curving double eave. Each falls away
    # from a ridge capped with a separate gold strip.
    def arch(x):return (abs(x)/538)**3
    def roof(x,y,z):return P(x,y-arch(x)*8,z)
    def strip(lo,hi,layer=0):
        return [[roof(x,-85+v-12*layer,d) for v,d in
                 [(0,-17),(-5,-6),(-6,6),(0,17),(22,71),(40,85),(46,74),
                  (47,-74),(40,-85),(22,-71)]] for x in [mix(lo,hi,j/4) for j in range(5)]]
    n=26
    for j in range(n):
        t=j/n
        u=(j+1)/n
        # Gradually fan the roof tiles out toward the outer corners.
        points=strip(1080*t-540,1080*u-540)
        for i,ring in enumerate(points):
            for p in ring:p.x*=1+.081*(abs(p.y)/84)**1.6
        m.loft('Celadon',teal,points,2.15,True)
    for j in range(n+1):
        x=1080*j/n-540
        for d in (-1,1):
            coords=[roof(x*(1+.081*(z/84)**1.6),y,z*d) for y,z in [
                (-86,11),(-80,25),(-62,67),(-50,84),(-46,88)]]
            rail('Seam',lead,coords,4.32 if j%2==0 else 2.44)
    ridge=[roof(i,-86,0) for i in range(-540,541,27)]
    rail('Ridge',teal,ridge,11.7)
    for d in (-1,1):
        rail('Gilt ridge',gold,[roof(i,-85,d*11) for i in range(-540,541,27)],4.7)
        rail('Gilt',gold,[roof(i,-41,d*84) for i in range(-580,581,20)],2.27)
    for s in (-1,1):
        def horn(label,mat,table):
            n=count(32,16)
            return m.loft(label,mat,[[P(s*x,y+ry*sign(cos(i*tau/n),.55),rz*sign(sin(i*tau/n),.55))
                for i in range(n)] for x,y,ry,rz in table],smooth=True)
        horn('Hip',teal,[(523,-64,14,71),(557,-62,18,86),(590,-64,17,78),
                               (628,-69,12,63),(642,-72,11,51)])
        joint('Horn'+str(s),(632*s,-65,0),'Roof')
        horn('Finial',gold,[(624,-69,14,66),(628,-69,16,68),(657,-74,18,58),
                   (680,-83,18,46),(694,-97,15,35),(702,-111,10,21),
                   (705,-119,3,9),(705,-120,1,1.3)])
        part('Roof')


def comet():
    # A hot center and a glancing reflection share the same curved
    # surface. The matching WebGL material uses the normal/view angle.
    core=m.material('Seville orange','ffad24',.054,.128)
    solar=m.material('Solar','ffffff',.054,.128)
    finishes[core.name]=solar
    nt=core.node_tree
    bsdf=nt.nodes['Principled BSDF']
    weight=nt.nodes.new('ShaderNodeLayerWeight')
    weight.location=(-635,178)
    weight.inputs['Blend'].default_value=.5
    spectrum=nt.nodes.new('ShaderNodeValToRGB')
    spectrum.location=(-419,165)
    chart=[(0,'fffed3'),(.027,'ffcb1e'),(.12,'ff7308'),(.21,'f54a03'),
           (.252,'ff5403'),(.27,'fc4c07'),(.37,'ce3905'),(.48,'aa1c03'),
           (.6,'840e07'),(.79,'e12a03'),(.816,'fc4304'),(.886,'fec017'),(1,'fff6b9')]
    ramp=spectrum.color_ramp
    ramp.interpolation='EASE'
    ramp.elements[0].color=color(chart[0][1])
    ramp.elements[1].color=color(chart[-1][1])
    for a,v in chart[1:-1]:
        ramp.elements.new(a).color=color(v)
    nt.links.new(weight.outputs['Facing'],spectrum.inputs[0])
    for port in ('Base Color','Emission Color'):
        nt.links.new(spectrum.outputs[0],bsdf.inputs[port])
    bsdf.inputs['Emission Strength'].default_value=1.79
    joint('Sun',(0,0,0))
    sphere('Comet',core,(0,0,0),201,count(132,64))
    joint('Belt',(0,6,0))
    tube('Lining',copper,D,0,0,-19,31,192,203,1.7,count(106))
    sun_gold=m.material('Solar gold','ffbc3f',.67,.21,.18)
    sun_gold['emit']=0
    finishes[sun_gold.name]=m.material('Cloisonné','ffffff',.67,.21)
    tube('Girdle',sun_gold,D,0,0,-10,22,195,205,3.9,count(118))
    for s in (-1,1):
        y=6+21*s
        bead('Trim',ruby,D,0,0,y,199.2,6.6,count(108),10)
        bead('Strawberry enamel',fuchsia,D,0,0,y,202,4.66,count(104),9)
        bead('Rim',gold,D,0,0,y-5.81*s,204,1.23,count(113),6)
        bead('Pinstripe',rose,D,0,0,y-1.04,206,1.07,count(112),5)
    for j in range(4):
        a=j*pi/2
        def spot(x,y,d):return P(x*cos(a)+d*sin(a),6+y,d*cos(a)-x*sin(a))
        def bevel(tag,mat,st):
            return m.loft(tag,mat,[[spot(x*w,y*h,d) for x,y in
                [(-1,0),(0,-1),(1,0),(0,1)]] for w,h,d in st])
        bevel('Seat',bronze,[(22,26,194),(26,28,205),(22.6,25,211)])
        bevel('Rutile',gold,[(24,27,207),(24.2,27,209),(21,23,212)])
        bevel('Glass',lapis,[(19,21,211),(18,19.7,214)])
        profile=[(17,0),(0,19),(-17,0),(0,-19)]
        for i,mat in enumerate((blue,turquoise,ice,mint)):
            x,y=profile[i];u,v=profile[(i+1)%4]
            m.mesh('Turquoise',mat,[spot(x,y,214),spot(u,v,214),
                spot(-2,-1,220),spot(0,0,208)],[(0,1,2),(0,1,3),(1,2,3),(0,2,3)])
    # A chased three-lobed solar crest conforming to the glass. A pair
    # of thin raised veins continue to the point of each tapered leaf.
    joint('Crest',(0,0,0),'Sun')
    pole=P(0,-.768,.64044).normalized()
    right=P(1,0,0)
    down=pole.cross(right).normalized()
    def point(x,y,d):
        q=hypot(x,y)/201
        axis=(right*x+down*y).normalized()
        return (pole*cos(q)+axis*sin(q))*(201+(d-201)*(.77-.187*q))
    def line(t,j):
        r=1.5+143*t
        a=t*(1.62-.105*t)+j*tau/3+.11
        return cos(a)*r,sin(a)*r
    for j in range(3):
        rings=[]
        veins=[[],[]]
        n=count(63)
        for i in range(n+1):
            t=i/n
            x,y=line(t,j)
            a,b=line(t-.001,j)
            c,d=line(t+.001,j)
            l=hypot(c-a,d-b)
            u,v=(b-d)/l,(c-a)/l
            w=1.22+(17+7*(1-t))*sin(t*pi)**.873
            qs=[(-1,201.7),(-.95,204.5),(-.79,206),
                (.08,208),(.86,205.7),(.97,204.1),(1,202.1),(.93,198),(-.93,198)]
            rings.append([point(x+u*w*r,y+v*w*r,z) for r,z in qs])
            for k,r in enumerate((-.93,.86)):veins[k].append(point(x+u*w*r,y+v*w*r,205.9))
        m.loft('Daybreak',sun_gold,rings,smooth=True)
        for vein in veins:rail('Filigree',lemon,vein,.92,6)


def stone():
    crystal=illuminated('Prism',1.425)
    amethyst=illuminated('Amethyst',.78)
    def gem(tag,entries,mat=crystal):
        rings=[]
        pigment=[]
        for w,h,r,z,hexcode in entries:
            rings.append([P(x,y,z) for x,y in corners(0,0,w,h,r)])
            pigment.extend([color(hexcode)]*8)
        o=m.loft(tag,mat,rings)
        dye(o,lambda v:pigment[v.index])
        return o
    edging=m.material('Brushed trim','ffd278',.613,.261,.39)
    edging['emit']=0
    finishes[edging.name]=m.material('Edge','ffffff',.613,.261)
    # The octagonal body is a sandwich of beveled glass, brass, and a
    # solid plum-colored core. The two faces have different facet cuts.
    gem('Spine',[(658,154,33,-38,'19072b'),(670,161,34,-24,'6448c4'),
                 (670,161,34,-20,'2c1884'),(670,161,34,21,'210c57'),
                 (670,161,34,27,'392185'),(656,154,33,38,'8957c4')],amethyst)
    for s in (-1,1):
        gem('Ferrule',[(667,156,31,23*s,'8a4823'),(684,164,36,27*s,'f99632'),
                       (684,164,36,35*s,'ffd977'),(677,161,34,39*s,'a14324')],amethyst)
        gem('Crystal',[(662,156,32,38*s,'006182'),(680,164,36,41*s,'35f7ff'),
            (680,164,36,43*s,'01396d'),(680,164,36,58*s,'016199'),
            (680,164,36,61*s,'45e8fb'),(680,164,36,63*s,'befaff'),
            (676,161,36,64*s,'00a1de'),(670,155,34,67*s,'0075b0'),
            (648,133,29,76*s,'002349'),(645,131,29,78*s,'02729b'),
            (641,128,29,78*s,'9cfbff'),(620,119,24,67*s,'0088bb')])
        gem('Lip',[(617,126,24,66*s,'162359'),(614,121,22,75*s,'11153c'),
                   (601,118,22,77*s,'252456'),(592,113,21,71*s,'140c2f')],amethyst)
    gem('Lapidary cut',[(608,121,25,65,'00c0ea'),(602,119,23,73,'bfffff'),
                     (597,116,22,76,'00335b'),(566,97,16,83,'0095b4'),
                     (563,95,16,83,'59f8ff'),(561,93,15,83.5,'0082b4')])
    # A single light pipe shines under the face. Narrow rings sharpen
    # the filament while the falloff above and below is colored glass.
    band=[(-46.5,'003d67'),(-36,'005f8d'),(-18,'007da9'),(-10,'009cbc'),
          (-4,'00bdcd'),(0,'00dcdd'),(3.6,'0cedf1'),(4.6,'4affff'),
          (6.3,'cfffff'),(9.1,'daffff'),(10.7,'52feff'),(14,'00efef'),
          (21,'00c2d2'),(32,'008fae'),(46.5,'00baba')]
    rings=[];paint=[]
    for y,code in band:
        x=280.5-max(0,abs(y)-31.5)
        code2=color('004c74' if y<0 else '0095b4')
        t=exp(-((y-7.7)/10)**2)
        points=[(-x,code2),(-263,blend(code2,color(code),.44)),(-243,color(code)),
            (-222,blend(color(code),color('ffffff'),.1*t)),
            (222,blend(color(code),color('ffffff'),.1*t)),(243,color(code)),
            (263,blend(code2,color(code),.44)),(x,code2)]
        rings.append([P(u,y,83.67) for u,q in points]+[P(x,y,77),P(-x,y,77)])
        paint.extend([q for u,q in points]+[code2,code2])
    glass=m.loft('Light pipe',crystal,rings)
    dye(glass,lambda v:paint[v.index])
    for outline in [
        [(-278,-13),(-228,-46),(-205,-46),(-276,0)],
        [(-243,-10),(-189,-46),(-173,-46),(-237,-6)]]:
        shine=bevelled('Window glint',crystal,outline,83.8,84.46)
        dye(shine,lambda v:blend(color('00afcc'),color('ffffff'),ease(0,-39,-v.co.z)))
    # Dashed facet reflections under the brow of the cut.
    for a,b in [(-273,74),(83,273)]:
        o=bevelled('Streak',crystal,[(a+2,-50),(b,-50),(b-2,-48.8),(a,-48.8)],82,84)
        dye(o,lambda v:color('77feff'))
    for s in (-1,1):
        for d in (-1,1):
            # Hand-cut glints on the steep diagonal bevels.
            corners_xyz=[(304,82,64),(309,78,63),(292,65,78),(287,65,78)]
            facet=m.loft('Polished corner',crystal,[[P(s*x,d*y,z+offset)
                for x,y,z in corners_xyz] for offset in (0,1.5)])
            dye(facet,lambda v:blend(color('00eaea'),color('d4ffff'),
                                    ease(77,62,-v.co.y)))
    gem('Violet heart',[(605,121,25,-68,'2b1258'),(602,119,23,-73,'0c082d'),
                        (594,116,21,-77,'331672'),(564,90,14,-82,'7142a9'),
                        (558,84,14,-83,'bb81fb'),(554,81,14,-83,'120435'),
                        (536,58,10,-84,'1d055a')],amethyst)
    for s in (-1,1):
        o=bevelled('Gilt rear edge',edging,side([(86,-61),(281,-61),(300,-43),(300,43),
                                             (281,61),(86,61),(91,57),(279,57),
                                             (296,41),(296,-41),(279,-57),(91,-57)],s),-79,-66,.76)
        for v in (-1,1):
            def mount(tag,mat,pts,lo,hi,b):
                return bevelled(tag,mat,[(x,s*y) for x,y in pts],
                                min(lo*v,hi*v),max(lo*v,hi*v),b)
            edge=[(-288,-81),(-82,-81),(-65,-68),(65,-68),(82,-81),
                (288,-81),(277,-72),(89,-72),(71,-56),(-71,-56),(-89,-72),(-277,-72)]
            if s<0 and v>0:
                mount('Gold leaf',copper,edge,61,78,1.4)
                mount('Polished edge',edging,edge,73,82,1.63)
            else:
                for h in (-1,1):
                    thin=mount('Key',crystal,side([(82,-79),(276,-79),(266,-74),(83,-74)],h),
                               62,72,0)
                    dye(thin,lambda vertex:blend(color('001d36'),color('016691'),
                                    ease(73,79,abs(vertex.co.z))))
            mount('Buckle shadow',copper,[(-114,-81),(-79,-81),(-63,-69),(63,-69),
                    (79,-81),(114,-81),(103,-76),(94,-76),(73,-55),
                    (-73,-55),(-94,-76),(-103,-76)],61,83,1)
            mount('Buckle',edging,[(-113,-82),(-82,-82),(-65,-68),(65,-68),
                    (82,-82),(113,-82),(103,-77),(90,-77),(71,-58),
                    (-71,-58),(-90,-77),(-103,-77)],79,87,1.82)
            o=mount('Cabochon',amethyst,[(-82,-82),(82,-82),(65,-68),(-65,-68)],
                61,85,1)
            dye(o,lambda vertex:blend(color('200632'),color('612894'),
                ease(68,83,abs(vertex.co.z))))
            def tri(tag,mat,stations):
                return m.loft(tag,mat,[[P(s*x,y,v*z) for x,y in [(a,-h),(b,-4),
                             (b,4),(a,h)]] for a,b,h,z in stations])
            tri('Mount',copper,[(296,334,39,61),(297,338,43,79),(299,336,39,85)])
            tri('Gold setting',edging,[(298,337,42,81),(299,336,40,86),(302,334,35,89)])
            tri('Inside rim',copper,[(303,331,30,88),(306,327,25,90)])
            o=tri('Grape',amethyst,[(305,327,24,88),(308,325,20,91)])
            dye(o,lambda vertex:blend(color('09032e'),color('461597'),
                            ease(310,330,abs(vertex.co.x))))
    cleave()


def cleave():
    # Each cut continues all the way through the layered object. Cap
    # the actual solids so there are no unpainted gaps during the burst.
    import bmesh
    def cut(obj,point,normal):
        values=[(v.co-point).dot(normal) for v in obj.data.vertices]
        if max(values)<.005:return obj,None
        if min(values)>-.005:return None,obj
        other=obj.copy()
        other.data=obj.data.copy()
        scene.collection.objects.link(other)
        m.parts.append(other)
        for i,target in enumerate((obj,other)):
            data=target.data
            bm=bmesh.new()
            bm.from_mesh(data)
            bmesh.ops.bisect_plane(bm,geom=list(bm.verts)+list(bm.edges)+list(bm.faces),
                plane_co=point,plane_no=normal,dist=.001,clear_outer=i==0,clear_inner=i==1)
            boundary=[e for e in bm.edges if e.is_boundary]
            if boundary:
                bmesh.ops.holes_fill(bm,edges=boundary,sides=0)
            bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
            bm.to_mesh(data)
            bm.free()
            data.update()
        return obj,other
    # Use an uncut outer shell at rest on the GPU. Otherwise MSAA
    # depth ties can reveal the coincident faces along the cut lines.
    if low:
        joint('Intact',(0,0,0))
        joint('Fragments',(0,0,0))
    def attach(piece,k,j):
        tag='Shard'+str(2*k+j+1)
        if tag not in m.bones:
            joint(tag,((-269,-145,0,144,277)[k],(j*2-1)*37,0),'Fragments' if low else 'Root')
        piece.vertex_groups[0].name=tag
    for obj in list(m.parts):
        if low:
            intact=obj.copy()
            intact.data=obj.data.copy()
            scene.collection.objects.link(intact)
            intact.vertex_groups[0].name='Intact'
            m.parts.append(intact)
        for k,(x,s,t) in enumerate([(-211.72,.312,.113),(-76.4,-.476,-.073),
                                     (64.34,.283,.08),(219.9,-.37,-.104),(500,0,0)]):
            if obj is None:break
            left,obj=cut(obj,P(x,0,0),P(1,s,t).normalized())
            if left is not None:
                a=(.256,-.178,.335,-.216,.287)[k]
                for j,p in enumerate(cut(left,P((k-2)*140,-4.87,-6.43),P(a,1,.145).normalized())):
                    if p is not None:attach(p,k,j)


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
    mat=Matrix.Translation(Vector(delta)) @ about(m.bones[name],R)
    key(name,mat)
    return mat




def pose_kitsune():
    # The two rest loops have matching quick recoil clips. The segment
    # between them slides the rail and both outriggers to 150 percent.
    wide=ease(61,73,f)
    turbine=(f-1)/48
    t=(f-1)/48 if f<=49 else min(f-73,48)/48 if f>=73 else 0
    kick=max(ease(49,51,f)*ease(61,53,f),ease(121,123,f)*ease(133,125,f))
    beat=sin(2*tau*t)
    rotate('Root')
    rotate('Visor',x=kick*14+1.36*beat,y=sin(t*tau)*2.41,delta=P(0,1.8*beat+10*kick,18*kick))
    scale=1+366*wide/671
    r=rotation('X',kick*1.6)
    K=r.to_4x4() @ Matrix.Diagonal(Vector((scale,1,1,1)))
    B=m.bones['Impact rail']
    key('Impact rail',Matrix.Translation(B) @ K @ Matrix.Translation(-Vector(B)))
    for s in (-1,1):
        a=str(s)
        rotate('Rotor'+a,y=s*turbine*720)
        rotate('Wing'+a,x=2.8*beat,delta=P(s*366*wide,0,0))
        # The eyes open on contact and relax toward the end of the clip.
        v=Vector(m.bones['Eye'+a])
        eye=Matrix.Diagonal(Vector((1+kick*.16,1,1+kick*.38,1)))
        key('Eye'+a,Matrix.Translation(v) @ eye @ Matrix.Translation(-v))


def pose_gate():
    t=(f-1)/48
    pulse=sin(t*tau)
    rotate('Root')
    rotate('Roof',delta=P(0,-1.87*(1-cos(t*tau)),0))
    for s in (-1,1):
        rotate('Lantern'+str(s),y=4*pulse,x=2.2*s*pulse)
        rotate('Horn'+str(s),y=7*s*pulse)
    for j in range(4):
        rotate('Louver'+str(j),x=9+24*sin(t*tau-j*.54))

def pose_comet():
    a=(f-1)/48
    rotate('Root',x=21*sin(tau*a),y=10.6*sin(2*tau*a))
    rotate('Sun',z=360*a)
    rotate('Belt',z=-360*a,x=5*sin(tau*a))
    key('Crest',Matrix.Rotation(tau*a,4,P(0,-.768,.64044).normalized()))


def pose_stone():
    t=clamp(1-abs(f-61)/12)
    r=sin(t*pi*.5)
    rotate('Root',x=2.23*sin(tau*min(f-1,48)/48))
    if low:
        key('Fragments',Matrix.Scale(1 if t else .0001,4))
        key('Intact',Matrix.Scale(.0001 if t else 1,4))
    for j in range(10):
        a=j//2-2
        s=j%2*2-1
        burst=P((a*89+28*sin(j*1.9))*r,(s*(106+32*cos(j*3.9))-32)*r+47*t*t,
                111*t*(.61+sin(j*6.9)))
        rotate('Shard'+str(j+1),x=(137+j*18)*s*t,y=121*cos(j*1.65)*t,
               z=237*sin(j*4.13+.67)*t,delta=burst)


lights=[
    ('Key',(-.76,-.54,1.4),69,'ffe9de'),('Softbox',(.93,-.68,.86),35,'ffd3ca'),
    ('Face',(.16,-1.21,.24),12,'ffebdd'),('Upper',(.66,.89,1.45),115,'ff8bbd'),
    ('Violet',(-1,.4,.49),46,'6856ff'),('Canopy',(.11,.26,1.47),28,'85deff'),
    ('Neon',(-.91,-.56,.19),31,'ff8dde'),('Cyan',(1.04,-.39,.33),27,'bbffff'),
    ('Underglow',(-.14,-.7,-.94),19,'ed96b7'),('Tail',(.31,1.24,-.18),44,'ffe2cd')
]

def proof():
    span=width*1.052
    m.studio(span,beauty=(.33,-1,.46),lights=lights)
    scene.world.color=(.182,.09,.236)
    scene.view_settings.view_transform='Standard'
    scene.view_settings.look='None'
    scene.view_settings.exposure=-.87
    camera=scene.camera
    bpy.ops.wm.save_as_mainfile(filepath=str(BUILD/(m.name+'.blend')),compress=True)
    if '--proof' not in args:return
    scene.render.use_persistent_data=True
    scene.render.film_transparent=False
    scene.cycles.samples=20 if '--fine' in args else 9
    scene.world.use_nodes=True
    nt=scene.world.node_tree
    bg=nt.nodes['Background']
    mix=nt.nodes.new('ShaderNodeMixRGB')
    mix.inputs[1].default_value=(*scene.world.color,1)
    mix.inputs[2].default_value=(.044,.014,.077,1)
    nt.links.new(nt.nodes.new('ShaderNodeLightPath').outputs['Is Camera Ray'],mix.inputs[0])
    nt.links.new(mix.outputs[0],bg.inputs[0])
    long=name in ('kitsune','gate')
    views=[('front',0,0,1,1),('rear',pi,0,1,1),('side',-1.57,0,1,.247 if long else .5 if name=='stone' else 1),
           ('action',.65,.46,15,1)]
    if name=='kitsune':
        views.extend([('detail',0,0,1,.213),('wide',0,.16,84,1.53)])
    if name=='gate':views.append(('green',0,0,52,1))
    if name=='stone':views.extend([('shatter',0,.09,59,1.66)])
    for label,a,e,frame,zoom in views:
        if '--quick' in args and label not in ('front','action'):continue
        scene.frame_set(frame)
        eye=Vector((sin(a)*cos(e),-cos(a)*cos(e),sin(e)))
        camera.location=eye*span*2
        camera.rotation_euler=(-eye).to_track_quat('-Z','Y').to_euler()
        camera.data.ortho_scale=span*zoom
        scene.render.resolution_x=1536 if long and zoom>=1 else (768 if name=='stone' else 580)
        scene.render.resolution_y=(332 if a in (0,pi) else 652) if long and zoom>=1 else (
            432 if name=='stone' and zoom==1 else scene.render.resolution_x)
        scene.render.filepath=str(BUILD/(m.name+'-'+label+'.png'))
        bpy.ops.render.render(write_still=True)
    scene.frame_set(1)

for name,width,total in [('kitsune',1464,133),('gate',1411,97),('comet',428,49),('stone',686,73)]:
    if name not in args:continue
    m=Model('neon-'+name)
    scene=m.scene
    palette()
    globals()[name]()
    print(name,len(m.parts),'pieces',sum(len(o.data.vertices) for o in m.parts),'vertices',len(m.bones),'joints')
    m.rig()
    bones=m.armature.pose.bones
    previous={}
    for bone in bones:bone.rotation_mode='QUATERNION'
    scene.frame_end=total
    for f in range(1,total+1):globals()['pose_'+name]()
    scene.frame_set(1)
    if not low:proof()
    if '--export' in args:
        m.name=name
        m.export('neon-brick-breaker/assets/models',(.001 if name=='stone' else width*.021),frame_step=1,finishes=finishes)
