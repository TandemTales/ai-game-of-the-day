"""Prism Warden modeling shop. Blender 5.1, Cycles, orthographic in elevation units.
    blender -b -t 8 -P tools/blender/tidelight.py -- sera --proof
    node tools/blender/pack.cjs --compact prism-warden/assets/models/sera.glb
Use --draft for proofs without delivery exports. Use --poses for animation checks.
"""
from pathlib import Path
from math import sin, cos, pi, radians, atan2, exp, sqrt
import sys, random
sys.path.insert(0,str(Path(__file__).resolve().parent))
from atelier import Model, BUILD, ROOT, RESCUE_LIGHTS, Vector, bpy, color
import heist as shop
from heist import pt, mirror, ball, box, pin, wire, plate, coil, body, lathe, knob, roundel, keys
from mathutils import Matrix, Euler
from math import acos, degrees

args=sys.argv[sys.argv.index('--')+1:]
tau=2*pi
folder='prism-warden/assets/models'
def part(n):m.active=n
def dye(n,s,metal=.02,rough=.6,light=0):
    return m.material(n,s,metal,rough,light)
def smooth(points,steps=4,closed=False):
    """Interpolating cubic through (x, depth, drop, ...) controls."""
    result=[]
    for i in range(len(points) if closed else len(points)-1):
        a,b,c,d=[points[j%len(points) if closed else min(len(points)-1,max(0,j))] for j in range(i-1,i+3)]
        for j in range(steps):
            t=j/steps
            result.append(tuple(b[k]+t*.5*((c[k]-a[k])+t*(2*a[k]-5*b[k]+4*c[k]-d[k]+t*(-a[k]+3*b[k]-3*c[k]+d[k]))) for k in range(len(b))))
    if not closed:result.append(points[-1])
    return result
def sweep(n,a,path,steps=4,k=12,s=1,axis=(0,1,0),spiral=0):
    # Elliptical pipe perpendicular to the spine, parallel-transported frame.
    rows=smooth(path,steps)
    points=[pt(s*q[0],*q[1:3]) for q in rows]
    rings=[]
    v=Vector(axis)
    for i,p in enumerate(points):
        tangent=(points[min(len(points)-1,i+1)]-points[max(0,i-1)]).normalized()
        u=v.cross(tangent)
        if u.length<.0001:u=tangent.orthogonal()
        u.normalize();v=tangent.cross(u).normalized()
        r=max(.09,rows[i][3]);h=max(.09,rows[i][4]) if len(rows[i])>=5 else r
        ring=[]
        for j in range(k):
            t=tau*j/k
            factor=1+spiral*cos(6*t+i*.035)
            ring.append(p+factor*(u*cos(t)*r+v*sin(t)*h))
        rings.append(ring)
    obj=m.loft(n,a,rings,smooth=True)
    if spiral and a.name in ('Copper','Auburn','Burnt sienna','Burnt umber'):
        # Broad streaks following each lock, shared with the realtime mesh.
        attr=obj.data.color_attributes.new(name='Dye',type='BYTE_COLOR',domain='POINT')
        for i,vert in enumerate(obj.data.vertices):
            row,column=divmod(i,k)
            t=row/(len(rows)-1)
            u=tau*column/k
            c=(.82+.23*sin(pi*t)+.16*sin(5*u+t*1.46)+.09*cos(7*u-t*.4))
            attr.data[i].color=[min(1,a.diffuse_color[j]*c) for j in range(3)]+[1]
        if a.name+' • fibres' not in bpy.data.materials:
            mat=a.copy()
            mat.name=a.name+' • fibres'
            pigment=mat.node_tree.nodes.new('ShaderNodeVertexColor')
            pigment.layer_name='Dye'
            mat.node_tree.links.new(pigment.outputs['Color'],mat.node_tree.nodes.get('Principled BSDF').inputs['Base Color'])
        obj.data.materials[0]=bpy.data.materials[a.name+' • fibres']
    return obj

def transform(first,origin,angle,axis):
    rotation=Matrix.Rotation(radians(angle),3,axis)
    centre=pt(*origin)
    for piece in m.parts[first:]:
        for v in piece.data.vertices:v.co=centre+rotation@(v.co-centre)
        piece.data.update()

def surface(n,a,rows):
    k=len(rows[0])
    return m.mesh(n,a,[p for row in rows for p in row],[(i*k+j,i*k+j+1,(i+1)*k+j+1,(i+1)*k+j) for i in range(len(rows)-1) for j in range(k-1)],smooth=True)
def weight(obj,link,factor):
    group=obj.vertex_groups.new(name=link)
    main=obj.vertex_groups[m.active]
    for v in obj.data.vertices:
        a=max(0,min(1,factor(-v.co.x,v.co.y,centre-v.co.z)))
        if a>0:
            main.add([v.index],1-a,'REPLACE')
            group.add([v.index],a,'REPLACE')
    return obj
def materials():
    global dark,skin,blush,lips,ombre,brow,umber,hair,flame,amber,copper,white,iris1,iris2,pupil,glint
    global gold,honey,bronze,gilt,aged,teal,trim,silk,pearl,ink,tights,choc,leather,oak,saddle,line,water
    dark=dye('Dark','1e1618')
    skin=dye('Peach porcelain','ffc08a',.0,.59)
    blush=dye('Rouge','c07052')
    lips=dye('Vermilion','bd5535',.01,.43)
    ombre=dye('Velvet shadow','814233')
    brow=dye('Eyebrows','713318')
    umber=dye('Burnt umber','672a14',.03,.58)
    hair=dye('Auburn','99411f',.045,.63)
    flame=dye('Copper','b45222',.07,.59)
    amber=dye('Gilt thread','e88745',.13,.51)
    copper=dye('Burnt sienna','803116',.045,.66)
    white=dye('Ivory','fff2dd',.01,.42)
    iris1=dye('Coffee','5c2c10',.06,.3)
    iris2=dye('Caramel','bf762d',.06,.33)
    pupil=dye('Deep brown','1f0e09',.01,.49)
    glint=dye('Eye catchlight','fff8df',.03,.23,.53)
    bronze=dye('Burnished bronze','aa5f22',.6,.38)
    gold=dye('Old gold','da8a37',.68,.32)
    honey=dye('Gilded relief','fdba56',.64,.31)
    gilt=dye('Sunlit edge','ffda80',.52,.27)
    aged=dye('Antique recess','64300f',.5,.38)
    teal=dye('Petrol wool','15343b')
    trim=dye('Binding','22505a')
    silk=dye('Salt linen','ffebcb')
    pearl=dye('Ecru','e7cba8')
    ink=dye('Deep ocean','0c1d26')
    tights=dye('Jersey','192e32')
    choc=dye('Sole','35221b')
    leather=dye('Russet','714630',.04,.57)
    oak=dye('Buff leather','885739',.08,.54)
    saddle=dye('Cordovan','543124')
    line=dye('Bullion','b37d56')
    water=dye('Tideglass','4cfff1',.04,.21,.72)

# Sera. Front centred on column 296, top at row 29 and welt at row 977.
def keeper_face(complexion='f7bc8d',elder=False):
    part('Head')
    # Width, front and occiput profiles, from the three-view study.
    hull=smooth([(49,5,10,35),(61,33,40,61),(81,51,63,74),(103,61,78,82),
                 (130,65,84,84),(143,65,82,82),(153,64,80,80),(164,63,80,77),
                 (174,60,80,74),(185,55,79,65),(195,48,78,49),(202,40,77,29),
                 (210,30,75,5),(217,19,74,-34),(222,10,69,-53),(223,4,65,-59)],4)
    def profile(v):
        if v<=hull[0][0]:return hull[0][1:]
        for i,(h,w,f,b) in enumerate(hull[1:]):
            if v<=h:
                z=hull[i]
                t=(v-z[0])/(h-z[0])
                return (z[1]+(w-z[1])*t,z[2]+(f-z[2])*t,z[3]+(b-z[3])*t)
        return hull[-1][1:]
    def front(x,v):
        w,f,b=profile(v)
        def bell(cx,cv,rx,rv):return exp(-((abs(x)-cx)/rx)**2-((v-cv)/rv)**2)
        d=(f-b)*.5+(b+f)*.5*sqrt(max(0.,1-(x/w)**2))
        if elder:
            # Defined cheekbones, temples and the nasolabial fold curve around
            # the mouth. Keep every eyelid and painted detail on that surface.
            d+=2*bell(36,172,15,7)-2.7*bell(35,186,10,10)-1.4*bell(16+.66*(v-192),195,2.9,10)+3*bell(0,213,17,6)
        return d+3*bell(28,177,21,11)-5*bell(26,160,19,9)+2.4*bell(28,141,16,7)+2.5*bell(2,197,14,8)+7.8*bell(0,171,7.5,19)+10.8*bell(0,183.2,8,5.6)+5*bell(6,185,6,4)-3.5*bell(0,191,8,3)
    rings=[]
    for v,w,f,b in hull:
        ring=[]
        for j in range(82):
            # Extra samples over the bridge of the nose.
            q=j*tau/82
            q-=.38*sin(q)
            x=w*sin(q)
            d=front(x,v) if cos(q)>0 else (f-b)*.5+(b+f)*.5*cos(q)
            ring.append(pt(x,d,v))
        rings.append(ring)
    face=m.loft('Keeper • brow cheek nose and chin',skin,rings,smooth=True)
    a=face.data.color_attributes.new(name='Dye',type='BYTE_COLOR',domain='POINT')
    for i,vertex in enumerate(face.data.vertices):
        x,d,z=vertex.co
        v=centre-z
        blush0=exp(-((abs(x)-39)/17)**2-((v-177)/11)**2) if d>8 else 0
        nose=exp(-(x/14)**2-((v-185)/8)**2) if d>30 else 0
        sun=exp(-(x/49)**2-((v-148)/48)**2) if d>30 else 0
        a.data[i].color=[min(1,c*(1+sun*.09-(blush0+nose*.6)*r)) for c,r in zip(skin.diffuse_color[:3],(.02,.27,.27))]+[1.]
    # Use the same cheek shading in Cycles and the compact vertex-colour model.
    pigment=skin.node_tree.nodes.new('ShaderNodeVertexColor')
    pigment.layer_name='Dye'
    skin.node_tree.links.new(pigment.outputs['Color'],skin.node_tree.nodes.get('Principled BSDF').inputs['Base Color'])
    # The remaining skin pieces have no local blush.
    base=dye('Skin',complexion,0,.55)
    for s in (-1,1):
        ball('Ear',base,(s*62,0,162),(13,16,22),22)
        ball('Ear recess',blush,(s*73,0,161),(2,11,15))
        sweep('Helix',base,[(71,-2,181,1.5),(73,-11,170,4),(73,-11,153,3.8),(71,2,145,3.5),(72,12,156,4.3),(74,9,162,3),(74,6,157,2)],4,10,s)
        ball('Lobe',base,(s*64,3,177),(8,10,8))
        ball('Nostril',ombre,(s*6,front(6,187)+.6,187),(2,1.1,1.2))
    def linework(n,a,rows,s=1,d=1,k=10):
        sweep(n,a,[(x,front(x,v)+d,v,r) for x,v,r in smooth(rows,3)],1,k,s)
    # Softly defined mouth with separate corners and lip highlight.
    linework('Upper lip',lips,[(-18,198,.4),(-9,200,1.7),(-4,199.8,2.1),(0,200.5,1.9),(4,199.8,2.1),(9,200,1.7),(18,198,.4)],d=.56)
    linework('Lower lip',blush,[(-15,199,.2),(-7,203.2,1.8),(0,204,2.3),(7,203.2,1.8),(15,199,.2)],d=1.6)
    linework('Smile',ombre,[(-18,198,.8),(-13,200,.9),(-5,201,1),(0,201.5,.75),(5,201,1),(13,200,.9),(18,198,.8)],d=3.8)
    linework('Lip shine',pearl,[(-5,204,.1),(0,204.5,.64),(4,204,.15)],d=3.95)
    rng=random.Random(531)
    for s in (-1,1):
        if elder:
            for rows in [
                [(9,165,.1),(14,170,.52),(23,172,.48),(34,171,.25)],
                [(41,161,.15),(46,163,.76),(52,164,.11)],
                [(41,160,.2),(52,159,.32)],
                [(12,188,.12),(16,192,.85),(19,198,.85),(21,203,.12)],
                [(4,146,.07),(6,141,.48),(7,136,.18)],
                [(1,130,.05),(9,131,.32),(26,129,.31),(33,128,.03)],
                [(1,125,.11),(14,126,.47),(26,125,.18),(34,123,.1)],
                [(2,210,.12),(8,209,.51),(13,209,.12)]]:
                linework('Expression line',ochre,rows,s,.43)
        for i in range(0 if elder else 25):
            x=rng.uniform(11,48)
            v=rng.uniform(170.5,181)-.09*(x-24)
            r=rng.uniform(.4,.93)
            ball('Freckle',ochre,(x*s,front(x,v)+.24,v),(r,r*.47,r*.89),6)
        linework('Expression',brow,[(11,146,.75),(16,144,2.5),(34,137.5,3.4),(40,137.75,2.65),(49,141,.28)],s,1.75)
        linework('Brow edge',umber,[(12,147,.21),(21,144,.72),(36,139.6,.8),(49,141,.23)],s,3.4)
        # Almond shaped sclera and inset irises. The lashes follow the lid
        # surface, even across the outer sweep in the three quarter view.
        def lid(u,lower):
            x=11.5+35*u
            h=max(0,sin(pi*u))**.72
            v=162.85-6.5*u+(8.4 if lower else -8.9)*h
            if elder:v=161-3.5*u+(6.8 if lower else -6.6)*h
            return x,v
        def white_front(x,v):
            return front(x,v)+1.6+6.1*max(0,1-((x-29)/18.4)**2-((v-159.4+.23*(x-29))/12)**2)
        rows=[]
        for j in range(11):
            ring=[]
            for i in range(21):
                x,v0=lid((i+.05)/20.1,False)
                v1=lid((i+.05)/20.1,True)[1]
                v=v0+(v1-v0)*j/10
                ring.append(pt(s*x,white_front(x,v),v))
            rows.append(ring)
        surface('Luminous sclera',white,rows)
        for n,a,rx,rv,z,v0 in [('Iris rim',dark,9.65,9.6,.6,158.35),('Hazel',iris1,8.45,8.6,1.22,158.6),('Amber',iris2,7.3,6.5,1.53,160.2),('Pupil',pupil,5.62,6.9,2.13,157.9)]:
            layers=[]
            for k in range(6):
                ring=[]
                for j in range(29):
                    x=28+rx*(.83 if elder else 1)*cos(j*tau/28)*(.03+.97*k/5)
                    v=v0+rv*sin(j*tau/28)*(.03+.97*k/5)
                    u=(x-11.5)/35
                    v=max(lid(u,False)[1]+.1,min(lid(u,True)[1]-.52,v))
                    ring.append(pt(x*s,white_front(x,v)+z,v))
                layers.append(ring)
            surface(n,a,layers)

        for lower in [True,False]:
            path=[]
            for idx in range(23):
                u=idx/22
                x,v=lid(u,lower)
                path.append((x,white_front(x,v)+1.8,v,(.23+.48*sin(pi*u)) if lower else (.5+1.55*sin(pi*u*.78)+.31*u)))
            if not lower:
                path+=[(48,front(48,151)+3,151,1.2),(48.5,front(48.5,148),148,.23)]
            sweep('Lid',ombre if lower else pupil,path,2,9,s)
        for j in range(3):
            x=37+j*3.3;v=lid((x-11.5)/35,False)[1]
            sweep('Lashes',dark,[(x,white_front(x,v)+1.6,v+1,1.12),(x+2.8,white_front(x,v)+3,v-2.5,1.12),(x+5.4,white_front(x,v)+4,v-6,.2)],3,7,s)
        for x,v,r in [(28-3*s,155.4,1.8),(28+3*s,162.2,.86)]:
            ball('Catchlight',glint,(x*s,white_front(x,v)+2.75,v),(r,1.12,r),10)

def keeper_hair():
    part('Head')
    # The back of the skull tapers into a plait at the nape.
    base=[(0,2,32,15,16),(0,-4,36,30,36),(0,-6,50,55,67),(0,-8,68,71,87),
       (0,-10,94,83,96),(0,-10,115,84,88),(0,-17,134,81,73),(0,-27,153,74,50),
       (0,-37,180,65,55),(0,-48,196,52,46),(0,-56,211,34,32)]
    body('Copper cap',copper,smooth(base,2),40)
    def tress(name,mat,path,s,axis=(0,1,0),rib=.068,steps=4):
        sweep(name,mat,path,steps,16,s,axis,rib)

    for s in (-1,1):
        # Fringe falls from a high central part, ending in the side wave.
        tress('Front wave',flame,[(0,88,80,2,2),(9,89,91,14,12),(20,85,101,22,19),
           (39,76,115,24,19),(57,55,131,15,17),(65,36,146,6,7)],s,steps=6)
        tress('Side part',hair,[(0,82,67,4,7),(15,76,75,16,14),(35,69,84,21,13),
           (55,55,101,25,15),(68,31,121,20,14),(65,11,139,14,11),(66,-11,143,5,6)],s,steps=5)
        tress('Crown',flame,[(0,54,59,9,10),(21,51,57,16,13),(43,28,67,18,16),
           (63,3,83,19,18),(73,-26,104,17,17),(67,-50,124,14,21),(38,-79,140,5,7)],s,(0,0,1))
        tress('Side fold',hair,[(12,34,57,6,6),(52,46,77,10,16),(71,28,92,14,18),
           (78,9,113,17,21),(78,-16,126,15,18),(66,-40,134,12,17),(37,-75,149,4,7)],s,(0,0,1))
        tress('Over ears',copper,[(60,47,132,4,5),(78,24,124,10,19),(82,0,119,14,17),
           (74,-32,130,13,16),(48,-78,157,6,3)],s,(0,0,1))
        # Separate curls follow the cheek and cast shadows on the ear.
        tress('Cheek curl',hair,[(66,50,129,5,5),(62,51,146,12,11),(58,45,156,11,12),
          (62,50,172,10,9),(70,52,184,9,9),(64,43,195,7.2,7.2),(61,37,205,6,6),
          (69,39,217,5.6,6),(73,43,229,4.7,4),(69,41,236,4,3.7),(76,39,240,1,1)],s,steps=5)
        tress('Side tuck',copper,[(64,-31,138,3,6),(75,-52,165,17,21),(64,-71,184,17,19),
            (39,-89,204,17,20),(17,-98,211,7,8)],s)
        tress('Lower tuck',hair,[(63,-25,174,3,4),(65,-40,187,11,16),(54,-58,205,14,14),
            (49,-75,217,10,13),(32,-84,227,4,5)],s)
        # Sweep over skull, merging into the braid below the back view.
        tress('Crown ridge',hair,[(0,24,48,5,6),(14,24,45,18,18),(35,-11,53,18,24),
           (42,-52,66,22,27),(42,-82,96,28,23),(34,-98,127,27,21),(6,-103,174,9,16)],s,steps=5)
        tress('Crown fold',flame,[(0,57,59,3,3),(4,33,52,15,12),(0,-10,51,33,23),
           (0,-55,61,35,24),(0,-94,94,30,25),(0,-110,133,26,17),(0,-116,175,5,5)],s,(0,0,1)) if s==1 else None
        tress('Plait over ear',hair,[(71,-4,132,2,3),(72,-34,142,17,19),(66,-75,145,21,22),
            (46,-97,156,23,22),(29,-112,166,19,22),(1,-116,188,8,9)],s)
        tress('Under lock',flame,[(60,-52,144,1,3),(60,-85,173,17,23),(37,-107,199,20,19),
            (3,-113,221,15,20),(-20,-105,240,5,7)],s)
    ball('Nape gathering',copper,(0,-73,177),(54,36,61))
    sweep('Center part',hair,[(0,80,101,2,3),(0,84,82,7,7),(0,69,65,10,8),(0,46,51,22,10),(0,20,44,12,8),(0,8,40,5,5)],5,19,axis=(0,0,1),spiral=.047)
    sweep('Braid foundation',umber,[(0,-81,169,21,24),(0,-94,191,40,25),(0,-96,228,23,20),(0,-99,249,4,5)],4,14)
    for j in range(7):
        side=(-1)**j
        h=176+j*19.5
        d=-98-(h-189)*.065
        r=26-1.76*j
        part('Braid'+str(min(3,j//2)))
        sweep('Plait',hair if j%3 else flame,[(1,d+6,h,r*.4,r*.47),(r,d,h+18,r*.9,r*1.18),
           (r*.7,d-10,h+34,r,r*1.05),(-r*.42,d-12,h+50,r*.89,r),(-r*.83,d,h+66,r*.18,r*.3)],5,17,side,spiral=.048)
    part('Braid3')
    lathe('Plait band',gold,[(335,14),(336,19),(338,20),(341,17),(355,17),(358,20),(361,19),(362,15)],0,-103)
    for v in (338,358):lathe('Hair fillet',honey,[(v-1,19),(v,20.1),(v+1,19)],0,-103)
    part('Tassel')
    sweep('Plait end',hair,[(0,-103,359,10,12),(0,-103,376,23,20),(1,-105,396,25.5,25),(2,-106,418,16,15),(1,-104,436,1,1)],5,23,spiral=.09)

def keeper_coat():
    part('Chest')
    base=[(0,0,238,25,25),(0,0,250,61,44),(0,0,261,81,50),(0,1,275,84,55),
      (0,6,296,81,60),(0,7,313,78,62),(0,6,330,72,63),(0,5,346,68,62),
      (0,4,367,60,56),(0,3,383,58,54),(0,2,393,59,53),(0,0,420,59,53)]
    def fold(x,d,v,q):
        amp=exp(-((v-371)/26)**2)
        wr=(sin(q*9+v*.06)+.8*sin(v*.28+3*sin(q)+1.5*cos(q*5)))*amp
        return x+sin(q)*wr*2,d+cos(q)*wr*1.85,v
    blouse=body('Wrap • pleated tunic',silk,smooth(base,3),60,warp=fold)
    weight(blouse,'Waist',lambda x,d,v:(v-336)/72)
    def collar(n,a,measurements):
        # station across neckline = half width, depth front/back,
        # point at V, height above deltoid, centre offset.
        rings=[]
        for w,f,b,h,t,z in measurements:
            ring=[]
            for j in range(88):
                q=j/88*tau
                ax=sin(q)
                r=abs(ax)
                x=z+w*ax
                front=cos(q)>0
                v=t+(h-t)*(1-r)**.73
                d=(f if front else -b)*sqrt(max(0,1-r**2.6))
                ring.append(pt(x,d,v))
            rings.append(ring)
        inner=[]
        for ring in reversed(rings):
            inner.append([v+Vector((0,-.085*v.y,-3.5)) for v in ring])
        return surface(n,a,[r+[r[0]] for r in rings+inner+rings[:1]])
    collar('Collar • petrol',teal,[(30,44,37,266,224,0),(33,49,41,270,220,0),
           (40,69,58,282,224,0),(48,78,65,305,237,1),(54,84,70,314,240,0),(56,82,68,317,243,0)])
    collar('Collar • ecru',silk,[(48,77,62,307,240,0),(55,85,66,311,237,0),
        (62,89,71,323,240,0),(73,86,73,339,245,0),(80,80,65,342,249,0)])
    collar('Collar • dark edge',teal,[(71,71,63,335,249,0),(74,88,74,337,245,0),
          (80,88,73,345,248,0),(88,79,69,358,252,1),(94,73,66,364,259,0),(96,70,68,368,265,0)])
    for s in (-1,1):
        k=len(m.parts)
        lathe('Epaulette seat',aged,[(245,11),(246,15),(250,17),(256,16)],s*86,7,28)
        lathe('Bronze shoulder stud',gold,[(240,3),(241,10),(244,14),(246,16),(250,16),(251,13)],s*86,7,32)
        lathe('Embossed cap',honey,[(240,1),(241,7),(243,11),(245,12)],s*86,7,28)
        transform(k,(s*86,7,250),-s*28,'Y')
        transform(k,(s*86,7,250),-15,'X')

def keeper_waist():
    part('Waist')
    def ribbon(n,a,profile):
        return body(n,a,[(0,0,v,w,d) for v,w,d in profile],48,warp=lambda x,d,v,q:(x,d,v+6*cos(q)**2))
    ribbon('Belt lining',choc,[(392,54,54),(394,58,55),(430,65,60),(435,64,58)])
    ribbon('Belt',leather,[(392,60,56),(393,62,60),(397,62,61),(422,68,68),(429,68,67),(430,65,63)])
    ribbon('Belt top binding',saddle,[(390,58,56),(391,63,61),(395,63,61),(397,61,60)])
    ribbon('Belt bottom binding',saddle,[(423,66,65),(425,69,69),(429,69,68),(431,65,65)])
    for s in [1,-1]:
        k=len(m.parts)
        knob('Clasp bed',aged,(0,62,418),[(0,25),(8,27),(10,25),(12,20)])
        knob('Clasp rim',gold,(0,69,418),[(1,24),(4,25),(7,24),(8,22),(8,16)])
        roundel('Clasp wire',gilt,(0,77,418),21,1)
        knob('Clasp centre',bronze,(0,74,418),[(0,18),(4,18),(8,16),(12,11),(13,5),(13.5,1)])
        if s<0:transform(k,(0,0,418),180,'Z')
    # A single pouch on her right hip.
    k=len(m.parts)
    box('Belt loop',choc,(-62,36,422),(36,20,35),5)
    box('Leather satchel',saddle,(-72,47,452),(57,39,78),11)
    box('Gusset',leather,(-72,67,451),(52,13,72),7)
    box('Turned flap',choc,(-72,71,431),(55,15,35),7)
    box('Flap',leather,(-72,76,429),(52,9,33),6)
    box('Pouch tab',oak,(-72,81,443),(21,8,28),5)
    knob('Pouch stud',honey,(-72,85,446),[(-2,6),(2,6.8),(5,5),(6,2)],16)
    transform(k,(-72,50,446),-19,'Y')
    transform(k,(-72,50,446),-25,'Z')


def keeper_skirt():
    part('Waist')
    body('Hips',tights,[(0,1,411,55,54),(0,0,450,70,61),(0,-3,486,77,55),(0,-4,503,73,52),(0,-2,518,55,53)],36)
    body('Petticoat',tights,[(0,0,435,65,58),(0,-2,494,66,51),(0,1,542,57,52),(0,0,562,50,48),(0,0,578,38,47)],36)
    for s in [-1,1]:
        side='L' if s>0 else 'R'
        def drape(q,f,thick=0):
            w=61+65*(1-(1-f)**1.35)
            d=57+52*f**.86
            opening=max(0,f-.135)*13
            hem=551+55*abs(cos(q))**2.17-10*exp(-((q-pi)/.27)**2)
            v=417+(hem-417)*f+5*cos(q)**2
            wrinkle=f*(.94*sin(6*q-.7*f)+1.12*cos(7*q+.6*f))
            x=opening+(w-opening+thick+wrinkle)*sin(q)
            y=(d+thick+wrinkle)*cos(q)
            return pt(x*s,y,v)
        def skin_panel(n,a,fmin,fmax,edge,r):
            rows=[]
            for j in range(15):
                f=fmin+(fmax-fmin)*j/14
                b=edge*f**.85
                rows.append([drape(b+(pi-2*b)*i/40,f,r) for i in range(41)])
            panel=surface(n,a,rows)
            weight(panel,'Tasset'+side,lambda x,d,v:(v-430)/90)
        # Outside panel with folded-over lining and rolled piping.
        skin_panel('Petrol skirt lining',teal,0,1,0,0)
        skin_panel('Tunic panel',silk,0,.832,.178,1.9)
        for n,a,path in [('Bound welt',trim,[(pi*i/48,1.) for i in range(49)]),
            ('Split • front',trim,[(0,i/16) for i in range(17)]),
            ('Split • back',trim,[(pi,i/16) for i in range(17)]),
            ('Piping',pearl,[(.153+(pi-.306)*i/48,.828) for i in range(49)])]:
            coords=[]
            for q,f in path:
                x,d,z=drape(q,f,1 if a==trim else 2)
                coords.append((-x,d,centre-z,.97 if a==pearl else 1.6))
            weight(sweep(n,a,coords,1,7),'Tasset'+side,lambda x,d,v:(v-430)/90)


def keeper_leg(s,rubber=False):
    side='L' if s>0 else 'R'
    part('Thigh'+side)
    # From one unbroken trouser mesh with a graded knee crease.
    rows=[(46,0,455,29,36),(48,1,484,37,42),(53,-3,541,45,49),(58,0,589,46,52),
        (61,4,641,37,43),(65,7,669,32,37),(68,6,684,32,35),(71,-3,702,36,38),
        (73,-10,725,40,43),(73,-12,745,40,46),(75,-12,772,34,40)]
    if rubber:rows=[(x,d,v,w*.89,h*.84) for x,d,v,w,h in rows]
    obj=body('Gaiters',tights,smooth(rows,3),26,s=s)
    weight(obj,'Shin'+side,lambda x,d,v:(v-629)/75)
    part('Shin'+side)
    if rubber:
        shaft=body('Wellington boot',indigo,smooth([(73,-12,751,42,47),(74,-12,763,42,47),(76,-12,811,36,43),
            (78,-11,867,29,36),(79,-10,908,31,36)],4),30,s=s)
        weight(shaft,'Foot'+side,lambda x,d,v:(v-867)/46)
        body('Waterproof rim',navy,[(73,-12,v,r,1.1*r) for v,r in [(750,40),(751,44),(754,47),(766,47),(770,45),(771,42)]],28,s=s)
    else:
        def leather_cuff(n,a,rows):
            body(n,a,[(x,-13,v,r,r*1.07) for v,x,r in rows],28,s=s)
        def cinch(x,d,v,q):
            # Folds in the vamp are oblique round the outside of the ankle.
            w=3.2*exp(-((v-868)/30)**2)*cos((v-875+sin(q)*11+cos(q*3)*6+3*sin(q-.5))*.28)
            return x+s*sin(q)*w,d+cos(q)*w,v
        rows=[(74,-12,752,38,43),(75,-13,779,43,48),(76,-12,816,36,44),(78,-11,845,32,39),
            (79,-9,870,33,37),(79,-10,892,35,37),(79,-10,906,31,40)]
        boot=body('Boot shaft',leather,smooth(rows,5),28,warp=cinch,s=s)
        weight(boot,'Foot'+side,lambda x,d,v:(v-856)/56)
        leather_cuff('Boot • rolled top',oak,[(738,74,41),(739,74,48),(746,74,52),(756,74,52),
           (767,74,49),(773,74,44),(777,74,43)])
        leather_cuff('Boot • top strap',leather,[(767,75,46),(771,75,48),(797,76,44),(805,76,44),(808,76,42)])
        leather_cuff('Boot • binding',saddle,[(799,76,44),(803,76,45),(805,76,43)])
        start=len(m.parts)
        box('Bronze boot buckle',bronze,(103*s,23,788),(20,12,34),3)
        box('Raised buckle face',honey,(103*s,29,788),(14,4,28),1.5)
        transform(start,(103*s,23,788),s*29,'Z')
    part('Foot'+side)
    start=len(m.parts)
    # Shoe along +Y. The instep falls into a shallow toe box and a flat layered sole.
    shoe=[(-53,925,21,26),(-48,924,32,38),(-25,917,37,45),(-7,911,37,52),(16,912,36,48),
          (44,928,34,32),(62,934,37,25),(83,936,38,23),(93,936,36,22),(102,940,29,17),(107,941,16,10)]
    def form(n,a,sections):
        return m.oval(n,a,[(-79*s,d,centre-v,w,h) for d,v,w,h in sections],24)
    form('Boot',indigo if rubber else leather,smooth(shoe,3))
    form('Toe',indigo if rubber else oak,smooth([(50,931,35,29),(54,931,36,28),(65,934,39,26),(91,936,38,23),(104,941,29,18),(109,942,14,11),(110,942,3,4)],3))
    sole=[(-54,20),(-48,31),(-10,38),(35,35),(65,39),(88,39),(104,33),(111,24),(114,12)]
    def platform(n,a,top,bottom,line):
        rows=[]
        for v,dx in [(top,-1),(top+2,0),(bottom-2,0),(bottom,-2)]:
            ring=[]
            for sr in [1,-1]:
                for d,w in line[::sr]:
                    x=79*s+sr*(w+dx)
                    ring.append(pt(x,d,v-6*exp(-((d-10)/20)**2)))
            rows.append(ring)
        m.loft(n,a,rows,bevel=1.5,smooth=True)
    pl=smooth(sole,2)
    platform('Leather bed',indigo if rubber else leather,943,958,[(a,b-1.7) for a,b in pl])
    platform('Sole',gum if rubber else choc,957,977,pl)
    platform('Welt',gum if rubber else saddle,954,965,[(a,b+1.5) for a,b in pl])
    platform('Sole piping',ochre if rubber else oak,956,961,[(a,b+2) for a,b in pl])
    box('Heel',gum if rubber else choc,(79*s,-25,966),(68,52,21),4)
    transform(start,(s*79,-10,895),s*9,'Z')


def keeper_arm(s):
    side='L' if s>0 else 'R'
    part('Upper'+side)
    start=len(m.parts)
    # Sleeve is perpendicular to the relaxed upper arm.
    def section(n,a,rows):
        return body(n,a,[(88,0,v,w,d) for v,w,d in rows],28,s=s)
    section('Loose sleeve',silk,smooth([(254,13,23),(263,25,32),(278,35,40),(301,36,43),
             (319,35,42),(332,35,41),(340,33,39)],3))
    section('Rolled sleeve',teal,[(321,34,42),(322,37,43),(325,39,45),(337,39,45),(343,38,44),(345,35,40)])
    section('Sleeve binding',trim,[(320,34,42),(321,38,44),(324,38,44),(325,37,43)])
    transform(start,(s*88,0,289),s*24,'Y')
    arm=body('Arm',skin,smooth([(95,2,300,22,25),(107,1,329,29,31),(115,-1,357,26,29),
          (125,-4,376,24,25),(130,-2,389,24,25),(139,1,408,26,28),(145,6,425,26,28),(149,8,441,22,22)],3),26,s=s)
    weight(arm,'Fore'+side,lambda x,d,v:(v-359)/62)
    part('Fore'+side)
    # Bracer about the wrist, in its own inclined frame.
    start=len(m.parts)
    def cuff(n,a,rows):
        return body(n,a,[(146,7,v,r,r*1.14) for v,r in rows],26,s=s)
    cuff('Forearm guard',leather,smooth([(408,26),(414,30),(439,31),(472,27),(484,29),(490,28),(502,24),(519,23)],3))
    cuff('Cuff',saddle,[(409,28),(410,32),(413,34),(419,34),(425,32),(443,32),(447,33),(451,30)])
    cuff('Cuff binding',oak,[(407,29),(408,32),(410,33),(416,34),(419,33)])
    cuff('Guard strap',leather,[(421,31),(423,34),(426,35),(444,35),(446,34),(447,32)])
    cuff('Wrist binding',saddle,[(478,26),(481,30),(491,30),(495,27),(500,24)])
    cuff('Wrist roll',oak,[(489,28),(492,29),(495,26)])
    stud=len(m.parts)
    box('Buckle',gold,(166*s,40,433),(24,8,21),3)
    knob('Buckle pin',honey,(166*s,44,434),[(0,4),(4,5),(6,3)],16)
    transform(stud,(166*s,40,433),32*s,'Z')
    transform(start,(146*s,7,430),21*s,'Y')
    transform(start,(146*s,7,430),12,'X')
    keeper_hand(s)

def keeper_hand(s,gloved=False,bare=False):
    side='L' if s>0 else 'R'
    nail=leather if gloved else skin
    part('Hand'+side)
    # A fitted glove with articulated thumb and four separate finger caps.
    body('Glove',skin if bare else leather,smooth([(167,20,489,18,23),(171,22,503,23,26),(174,26,523,24,29),
         (181,29,539,24,32),(185,30,553,22,30),(185,30,559,15,26)],3),24,s=s)
    sweep('Thumb',nail,[(166,41,528,8),(164,50,539,11),(161,56,555,9),(159,57,567,7),(158,56,572,2)],4,12,s)
    sweep('Fingerless thumb',skin if bare else saddle,[(172,37,517,8),(169,43,527,14),(164,50,538,13),(161,55,548,10.5)],4,14,s)
    for i in range(4):
        x=182+2.9*i
        y=48-13.5*i
        v=[601,605,600,589][i]
        a=[172,178,186,191][i]
        sweep('Finger',nail,[(x,y,543,6.5),(x+2,y,563,6.4),((x+a)*.5,y+1,v-14,6.1),
              (a-2,y+2,v-5,5.5),(a-5,y+2,v-1,2.5)],4,11,s)
        sweep('Glove finger',skin if bare else leather if i%2 else saddle,[(x-7,y,531,6.1),(x-3,y,543,8.6),(x+2,y,559,8.3),(x+2,y,566,7.4)],3,10,s)
    if bare:return
    for i in [-1,1]:
        sweep('Glove welt',oak,[(171,23+9*i,504,.48),(185,25+9*i,517,1),(197,25+9*i,535,.9),(199,25+9*i,547,.33)],4,7,s)


def keeper_shield():
    part('Mirror')
    start=len(m.parts)
    x,d,v=165,36,444
    def ring(n,a,rows):
        m.oval(n,a,[(-x,d+b,centre-v,r*.76,r) for b,r in rows],56)
    ring('Shield • inner',aged,[(-13,69),(-11,94),(-9,105),(-5,111),(1,111),(6,104)])
    ring('Vitruvian mirror',bronze,[(-5,110),(-4,112),(3,112),(6,109),(7,103),(7,90)])
    ring('Shield lip',honey,[(2,111),(4,112),(7,110),(9,106),(9,103),(8,101)])
    ring('Field',gold,[(5,103),(6,101),(12,80),(18,55),(21,28),(22,6),(22,1)])
    for r,b,a in [(104,9,gold),(98,10,aged),(95,11,honey)]:
        coil('Emboss',a,[(x+r*.76*sin(j*tau/56),d+b,v+r*cos(j*tau/56)) for j in range(56)],1.8)
    for j in range(8):
        q=tau*j/8
        L=57 if j%2==0 else 47
        cx,cy=x,v-31
        # The star is stamped in front of the shield field.
        end=pt(cx+L*sin(q)*.83,d+22-7*abs(cos(q)),cy-L*cos(q)*.89)
        a=pt(cx-8*cos(q),d+21,cy-8*sin(q))
        b=pt(cx+8*cos(q),d+21,cy+8*sin(q))
        base=pt(cx,d+31,cy)
        m.mesh('Beacon ray',honey,[a,b,end,base],[(0,1,2),(0,2,3),(1,2,3),(0,1,3)],.6)
    def panel(n,a,outline,b,t):
        plate(n,a,[(x+u,d+b,v+w) for u,w in outline],t,b=1.)
    panel('Light • shaft',bronze,[(-12,-25),(-23,51),(23,51),(12,-25)],13,15)
    panel('Light • flash',honey,[(-9,-25),(-19,51),(17,51),(9,-25)],25,7)
    for y,width in [(51,25),(62,28),(73,32),(-20,19),(-42,17)]:
        panel('Beacon sill',honey,[(-width+3,y-4),(width-3,y-4),(width,y+5),(-width,y+5)],9 if y>0 else 20,24 if y>0 else 13)
    panel('Lantern',aged,[(-14,-42),(14,-42),(14,-21),(-14,-21)],20,9)
    for i in [-1,0,1]:
        box('Beacon window',gilt,(x+i*8,d+31,v-31),(6,5,15),1.2)
    panel('Lantern cap',gold,[(-16,-45),(-10,-53),(-3,-57),(3,-57),(10,-53),(16,-45)],13,18)
    ball('Clasp',honey,(x,d+24,v-58),(4,5,5))
    for piece in m.parts[start:]:
        for vert in piece.data.vertices:
            vert.co.y=d+(vert.co.y-d)*.62
            vert.co.x=-x+(vert.co.x+x)*.97
        piece.data.update()
    for j in [-1,1]:
        box('Shield fastener',saddle,(x,d-11,v+31*j),(18,37,20),4)
    sweep('Shield grip',leather,[(x,d-20,v-32,10),(x,d-36,v-30,10),(x,d-40,v-19,9),
      (x,d-40,v+18,9),(x,d-36,v+30,10),(x,d-20,v+32,10)],3)
    transform(start,(x,d,v),61,'Z')
    transform(start,(x,d,v),11,'Y')

def keeper_rig(escort=False):
    # The boot targets describe a straight, grounded stride in local space.
    # All clocks start on an exact key, with both endpoints of the loops keyed.
    limit=m.scene.frame_end=66 if escort else 106
    for title,i in [('Watch',1),('Jog',50),('Deflect',67),('Cut',87),('Evade',97)]:
        if i<=limit:m.scene.timeline_markers.new(title,frame=i)
    def joint(n,p,parent='Root'):
        skeleton[n]=(p,parent,[])
    skeleton={}
    joint('Waist',(0,0,421))
    joint('Chest',(0,0,390),'Waist')
    joint('Head',(0,0,221),'Chest')
    for i in range(4):joint('Braid'+str(i),(0,-90,188+i*41),'Head' if i==0 else 'Braid'+str(i-1))
    joint('Tassel',(0,-103,359),'Braid3')
    for s in (-1,1):
        tag='L' if s==1 else 'R'
        joint('Upper'+tag,(s*88,0,285),'Chest')
        joint('Fore'+tag,(s*130,-3,388),'Upper'+tag)
        joint('Hand'+tag,(s*169,20,504),'Fore'+tag)
        joint('Tasset'+tag,(s*46,0,435),'Waist')
        joint('Thigh'+tag,(s*47,0,476),'Waist')
        joint('Shin'+tag,(s*66,5,669),'Thigh'+tag)
        joint('Foot'+tag,(s*79,-11,886),'Shin'+tag)
    joint('Mirror',(165,36,444),'ForeL')
    joint('Prism edge',(-179,51,542),'HandR')
    angles={}
    def mat(v):return Euler([radians(a) for a in v],'XYZ').to_matrix()
    def local(link,goal):
        m=angles[skeleton[link][1]].inverted() @ goal
        return tuple(degrees(x) for x in m.to_euler('XYZ'))
    def pose(link,rot,move=(0,0,0)):
        p,parent,record=skeleton[link]
        record.append((frame,rot,move))
        angles[link]=angles.get(parent,Matrix.Identity(3))@mat(rot)
    def ground(s,target,lift,drop,pitch):
        # Analytic sagittal knee solution, accounting for the rest-pose shin tilt.
        a,b=sqrt(193**2+5**2),sqrt(217**2+16**2)
        dh=target-11
        dv=410-lift-drop
        knee=acos(max(-1,min(1,(dh*dh+dv*dv-a*a-b*b)/(2*a*b))))
        thigh=atan2(dh,dv)+atan2(b*sin(knee),a+b*cos(knee))-atan2(5,193)
        bend=-knee+atan2(5,193)+atan2(16,217)
        u,k=degrees(thigh),degrees(bend)
        tag='L' if s==1 else 'R'
        pose('Thigh'+tag,(u,0,0))
        pose('Shin'+tag,(k,0,0))
        pose('Foot'+tag,(pitch-u-k,0,0))
        pose('Tasset'+tag,(u*.53,s*abs(u)*.09,s*u*.05))
    for frame in [1,9,17,25,33,41,49]+list(range(50,67,2))+list(range(67,84,2))+[86]+list(range(87,107)):
        if frame>limit:break
        cut=87<=frame<97
        dash=frame>=97
        watch=frame<50
        guard=67<=frame<87
        moving=50<=frame<67 or guard
        t=(frame-1)/48*tau if watch else (min(16,frame-(67 if guard else 50))/16)*tau if moving else 0
        b=sin(t)
        c=cos(t)
        a=(frame-87)/9 if cut else 0
        d=sin((frame-97)*pi/9)**.8 if dash else 0
        phase=a if cut else 0
        amp=sin(phase*pi)
        run=1 if moving and not guard else .62 if guard else 0
        drop=0 if watch else (15+run*(13+10*c*c) if moving else (41+amp*9 if cut else 27+50*d))
        pose('Waist',(0,0,0),(b*8*run,0,drop))
        if watch:
            pose('Chest',(b*.78,.7*b,2*(1-c)),(0,0,-1.8*b))
            pose('Head',(b*2,-b*.9,(1-c)*3))
        else:
            lean=25*d+6 if dash else 8+amp*8 if cut else 4.5*run
            twist=32-60*a if cut else (-18+3*c if guard else 9*c*run-14*d)
            pose('Chest',(-lean,0,twist))
            pose('Head',(lean*.83,0,-twist*.8))
        for i in range(5):
            x=-5*d-5*amp+(-6+3*sin(t*2-i*.6))*run if not watch else -.7*(1-c)
            y=sin(t-i*.46)*run*3+(a-.6)*15*(1 if cut else 0)+3*d if not watch else b*.7
            pose('Braid'+str(i) if i<4 else 'Tassel',(x,y,0))
        for s,tag in [(1,'L'),(-1,'R')]:
            if watch:
                for n in ['Thigh','Shin','Foot','Tasset']:pose(n+tag,(0,0,0))
                upper=(b*2.2*s,s*1.9*(1-c),0)
                fore=(2.6*(1-c),0,s*b)
            elif moving:
                # At one quarter the planted foot is directly under the body.
                i=(min(8,(frame-(67 if guard else 50))//2)+(4 if s<0 else 0))%8
                target=[144,72,0,-72,-144,-118,-20,91][i]
                lift=[6,0,0,0,16,74,104,58][i]
                pitch=[7,0,0,0,-10,-32,-25,4][i]
                ground(s,target*run,lift*run,drop,pitch*run)
                upper=((-14-32*c*s)*run,s*(5+2*b),0)
                fore=((22-13*c*s)*run,0,-4*s)
            else:
                target=132*s if cut else -(125+65*d)*s
                ground(s,target,d*40 if dash and s==1 else 0,drop,-16*d if s==1 else 0)
                upper=(-33 if cut else -25-20*d,12*s,-7*s)
                fore=(21,0,0)
            if guard and s==1:
                upper=(51+b*2,6,4)
            if cut and s==-1:
                upper=(62-30*abs(a-.45),-13,19-37*a)
            if dash and s==-1:upper=(44+21*d,-9,12)
            pose('Upper'+tag,upper)
            if guard and s==1:fore=local('ForeL', mat((86,0,-92)))
            if cut and s==-1:fore=local('ForeR', mat((89-16*a,0,61-108*a)))
            if dash and s==-1:fore=(30,-3,7)
            pose('Fore'+tag,fore)
            pose('Hand'+tag,(-4 if not watch else 0,0,0))
        # Align the beacon face with the direction of a returned ray.
        if guard:
            target=mat((-5,3,7))@mat((0,0,-61))@mat((0,-11,0))
            off=angles['ForeL'].inverted()@Vector((6,38,0))
            pose('Mirror',local('Mirror',target),(-off.x,off.y,-off.z))
        else:pose('Mirror',(0,0,0))
        if cut:
            pose('Prism edge',local('Prism edge',mat((8-17*a,0,78-156*a))))
        else:pose('Prism edge',(0,0,0))
    for n,(p,parent,record) in skeleton.items():
        if escort and (n.startswith('Braid') or n in ('Mirror','Prism edge','Tassel')):continue
        keys(n,p,record,parent)

def keeper_blade():
    # The edge is conjured only for the swing. The transient blade and
    # arc on the floor use the same start angle and follow-through.
    part('Prism edge')
    x,d,v=-179,51,542
    def gem(n,a,steps):
        return m.loft(n,a,[[pt(x+cos(j*tau/8)*r,d+h,v+sin(j*tau/8)*w) for j in range(8)] for h,r,w in steps])
    gem('Sun pommel',gold,[(-38,5,5),(-31,15,14),(-19,9,9),(4,10,10),(13,17,17)])
    gem('Ripple',honey,[(9,27,14),(17,54,12),(22,41,15),(29,30,12),(42,21,8)])
    gem('Sea glass',water,[(25,28,7),(59,32,9),(241,23,5),(324,4,2),(335,.1,.1)])
    gem('Flame',glint,[(26,4,12),(49,6,13),(266,2,7),(324,.2,1)])

def light_blade():
    blade=m.armature.pose.bones['Prism edge']
    for frame,size in [(1,.0001),(86,.0001),(87,.75),(88,1),(94,1),(96,.31),(97,.0001),(106,.0001)]:
        blade.scale=(size,)*3
        blade.keyframe_insert('scale',frame=frame)
    m.scene.frame_set(1)

def sera():
    global ochre,skin
    keeper_rig()
    ochre=dye('Freckle','b56940')
    keeper_face()
    skin=bpy.data.materials['Skin']
    keeper_hair()
    keeper_coat()
    keeper_waist()
    keeper_skirt()
    for s in [-1,1]:
        keeper_leg(s)
        keeper_arm(s)
    keeper_shield()
    keeper_blade()
    part('Chest')
    body('Neck',skin,[(0,8,181,22,26),(0,6,204,30,34),(0,5,237,28,35),(0,7,265,41,51)],32)

def tarnish(obj,seed=0):
    # Irregular bronze ageing at several scales baked into the vertex colour.
    from mathutils import noise
    mat=obj.data.materials[0]
    values=obj.data.color_attributes.new(name='Dye',type='BYTE_COLOR',domain='POINT')
    for j,p in enumerate(obj.data.vertices):
        x=p.co*0.044+Vector((0,0,seed*.137))
        value=.39*noise.noise(x)+.18*noise.noise(x*2.06)+.125*noise.noise(x*7.75)
        patina=min(.79,max(0,(-value-.15)*4))
        verdigris=color('398282')
        values.data[j].color=[min(1,mat.diffuse_color[k]*(.9+value)*(1-patina)+verdigris[k]*patina) for k in range(3)]+[1]
    if mat.name+' • oxide' not in bpy.data.materials:
        a=mat.copy()
        a.name=mat.name+' • oxide'
        nt=a.node_tree
        pigment=nt.nodes.new('ShaderNodeVertexColor')
        pigment.layer_name='Dye'
        bs=nt.nodes.get('Principled BSDF')
        nt.links.new(pigment.outputs['Color'],bs.inputs['Base Color'])
        grain=nt.nodes.new('ShaderNodeTexNoise')
        grain.inputs['Scale'].default_value=114
        grain.inputs['Detail'].default_value=3
        bump=nt.nodes.new('ShaderNodeBump')
        bump.inputs['Strength'].default_value=.19
        bump.inputs['Distance'].default_value=.65
        nt.links.new(grain.outputs['Fac'],bump.inputs['Height'])
        nt.links.new(bump.outputs[0],bs.inputs['Normal'])
    obj.data.materials[0]=bpy.data.materials[mat.name+' • oxide']

def normal_cup(n,a,c,norm,rows,k=12):
    # Round section in an arbitrary plane, relative depth along outward normal.
    norm.normalize()
    u=norm.orthogonal().normalized()
    w=norm.cross(u)
    return m.loft(n,a,[[c+norm*h+r*(u*cos(i*tau/k)+w*sin(i*tau/k)) for i in range(k)] for h,r in rows],smooth=True)

def diver():
    # The Bell Diver is an octopus. Four arms curl radially and four
    # curl sideways, just clear of one another on the inner ring.
    m.scene.frame_end=65
    m.scene.timeline_markers.new('Drift',frame=1)
    m.scene.timeline_markers.new('Vent',frame=50)
    drab=dye('Treasure brass','ba8644',.67,.45)
    garnet=dye('Garnet','873631',0,.63)
    coral=shop.silk('Coral mantle','ff7362',.57)
    shell=dye('Porcelain shell','ffdfab',.04,.58)
    cup=dye('Suction rim','ffca90',.02,.58)
    sun=dye('Beacon','ffbd27',.21,.24,1.6)
    sea=dye('Salt','c9ba93',.07,.6)
    def breath(n,p,f,parent='Root'):
        seq=[]
        for i in range(13):
            rot,off=f(i*pi/6,0)
            seq.append((1+i*4,rot,off))
        for i in range(6):
            rot,off=f(i*pi/5,sin(i*pi/5))
            seq.append((50+i*3,rot,off))
        keys(n,p,seq,parent)
    breath('Mantle',(0,0,248),lambda t,a:((2.7*sin(t)+13*a,2*sin(2*t),4*sin(t)),(0,0,-7*sin(t)-20*a)))
    breath('Bell',(0,0,212),lambda t,a:((-3*a,1.8*sin(t),3*sin(2*t)),(0,0,0)),'Mantle')
    breath('Iris',(0,103,155),lambda t,a:((0,16*sin(t)-74*a,0),(0,3*a,0)),'Bell')
    for j in range(8):
        angle=j*pi/4
        breath('Arm'+str(j),(65*sin(angle),65*cos(angle),254),lambda t,a:
          (((a*10+(sin(t+angle)-sin(angle))*2.7)*cos(angle),(a*10+(sin(t+angle)-sin(angle))*2.7)*sin(angle),3.7*(sin(t+angle*2)-sin(angle*2))),(0,0,0)),'Mantle')
        breath('Curl'+str(j),(125*sin(angle),125*cos(angle),360),lambda t,a:
          ((5*(sin(2*t+angle)-sin(angle))*cos(angle),5*(sin(2*t+angle)-sin(angle))*sin(angle),-6*(sin(t+angle)-sin(angle))+13*a),(0,0,0)),'Arm'+str(j))
    part('Mantle')
    ball('Mantle',garnet,(0,0,239),(97,97,77),36)
    part('Bell')
    dome=[(43,9),(47,35),(60,63),(80,88),(105,104),(138,114),(163,116),(200,114),(217,117),(231,124)]
    tarnish(lathe('Hammered diving dome',drab,smooth(dome,5),k=92))
    def flare(x,d,v,q):
        return x,d,v+max(0,(v-229)/38)*(5*cos(q*4)+3*cos(q*8))
    tarnish(lathe('Bell mouth',drab,smooth([(224,118),(234,129),(254,148),(261,152),(267,151),(264,135),(261,108)],3),k=80,warp=flare))
    lathe('Gilt rim',gold,[(260,152),(262,154),(266,154),(269,152),(269,148)],0,0,80,flare)
    lathe('Joint',aged,[(217,117),(221,121),(231,126),(231,123)],0,0,56)
    lathe('Ring',gold,[(218,117),(219,120),(228,125),(229,123)],0,0,64)
    for i in range(16):
        t=i*tau/16
        normal=Vector((-sin(t),cos(t),.84)).normalized()
        p=pt(*flare(141*sin(t),141*cos(t),248,t))
        normal_cup('Rivet',honey,p,normal,[(-4,10),(2,10),(6,8),(8,4),(9,.4)],14)
        p=pt(122*sin(t),122*cos(t),223)
        normal_cup('Pin',honey,p,normal,[(-3,4),(1,4),(4,2),(4.3,1)],10)
    for i in range(4):
        start=len(m.parts)
        strip=[]
        for h,r in smooth(dome,4):
            if h<47:continue
            strip.append([pt(x,r+z,h) for x,z in [(-9,-2),(-9,1),(-8,2.6),(0,3),(8,2.6),(9,1),(9,-2)]])
        surface('Meridian',gold,strip)
        for ix in [2,3,4,5,6,7,8]:
            v,r=dome[ix]
            normal_cup('Stud',honey,pt(0,r+1,v),Vector((0,1,.7 if ix<4 else 0)),[(0,4),(3,4.2),(6,2.2),(6.5,.2)])
        transform(start,(0,0,215),90*i,'Z')
    sweep('Bail',gold,[(-32,0,44,7.2),(-32,0,29,7.6),(-27,0,20,7.7),(-18,0,17,7.7),
      (0,0,16,7.6),(18,0,17,7.7),(27,0,20,7.7),(32,0,29,7.6),(32,0,44,7.2)],4,14)
    for s in [-1,1]:
        lathe('Bail • ferrule',gold,[(36,8),(37,11),(42,14),(51,13),(52,8)],s*32,0,22)
        lathe('Bail • rim',honey,[(43,12),(45,14),(48,14)],s*32,0,22)
    for i in range(4):
        start=len(m.parts)
        r,d,v=[(78,111,155),(42,122,164),(41,114,156),(42,122,164)][i]
        # The two smaller ports are set into the curved helmet.
        mid=(0,d,v)
        knob('Porthole base',aged,mid,[(-r*.4,r*.87),(-r*.3,r*.98),(0,r),(.07*r,r*.95)],44)
        knob('Bezel',gold,mid,[(-.1*r,r*.97),(.05*r,r),(.094*r,r*.97),(.11*r,r*.92),(.11*r,r*.835),(.04*r,r*.8)],52)
        roundel('Porthole rim',honey,(0,d+r*.11,v),r*.8,r*.025)
        for j in range(8):
            t=tau*j/8
            knob('Bolts',honey,(r*.899*sin(t),d+r*.105,v+r*.899*cos(t)),[(-2,r*.067),(2,r*.067),(3,r*.044),(4,.2)],10)
        if i==2:
            box('Rear cross',gold,(0,110,156),(99,20,20),5)
            knob('Water gauge',bronze,(0,d+3,v),[(-9,32),(2,32),(3,29),(2,25)],36)
            knob('Spindle',gold,(0,d+6,v),[(0,15),(5,15),(7,12),(9,10),(9,6)],16)
            for j in range(8):
                t=tau*j/8
                pin('Spoke',honey,(0,d+7,v),(30*sin(t),d+7,v+30*cos(t)),1.6)
            roundel('Spindle rim',gilt,(0,d+13,v),11,1.2)
        else:
            # Fresnel-style amber lens. Strong central fire that falls away
            # toward a dark red glass edge and the brass eyelid.
            glass=dye('Molten amber','ff9a12',.14,.31)
            eye=knob('Blown glass',glass,mid,[(r*(.227-.113*(j/24)**2),max(.08,.795*r*j/24)) for j in range(24,-1,-1)],40)
            nt=glass.node_tree
            mix=nt.nodes.new('ShaderNodeVertexColor')
            mix.layer_name='Dye'
            bs=nt.nodes.get('Principled BSDF')
            nt.links.new(mix.outputs['Color'],bs.inputs['Base Color'])
            nt.links.new(mix.outputs['Color'],bs.inputs['Emission Color'])
            bs.inputs['Emission Strength'].default_value=.56
            attr=eye.data.color_attributes.new(name='Dye',domain='POINT',type='BYTE_COLOR')
            for k,vert in enumerate(eye.data.vertices):
                f=abs(24-k//40)/24
                intensity=1-.115*sin(k*tau/40*17)
                attr.data[k].color=[min(1,1.66-1.45*f**2),min(1,(1-f)**2*.64+.012),.0005+(1-f)**7*.14,1.]
                attr.data[k].color[1]*=intensity
            if i==0:knob('Live coal',sun,(0,d+.215*r,v),[(-4,19),(0,18),(2,13),(3,7),(3,.5)])
            if i==0:part('Iris')
            for b in [0,1]:
                sweep('Crossbar',gold,[((k-3)*r*.27*b,d+r*(.274-.015*(k-3)**2),
                  v+(k-3)*r*.27*(1-b),r*.045) for k in range(7)],2,9)
            if i==0:
                knob('Sun wheel',gold,(0,d+21,v),[(-4,10),(-1,11),(2,11),(4,8),(4,6)],22)
                knob('Pivot',bronze,(0,d+24,v),[(0,7),(3,6),(4.5,3),(5,.2)])
                part('Bell')
            ball('Gleam',glint,(-.45*r,d+r*.197,v-.35*r),(.048*r,1.7,.113*r))
        if i:transform(start,(0,0,180),i*90,'Z')
    for direction,baseH in [(44,86),(-42,218),(131,214),(216,87),(-120,126)]:
        start=len(m.parts)
        for k,(a,b,radius) in enumerate([(0,0,10),(-10,-11,7),(10,-7,8),(8,7,7)]):
            v=baseH+b
            h=sqrt(max(1,116**2-min(0,v-157)**2))
            p=pt(a,h-2,v)
            vec=Vector((-a*2,h*.62,max(-30,(157-v))))
            normal_cup('Barnacle',sea,p,vec,[(-7,radius*.86),(0,radius),(4,radius*.99),(radius,radius*.73),(radius*1.1,radius*.46)],10)
            normal_cup('Shell',shell,p,vec,[(radius*.9,radius*.61),(radius*1.05,radius*.6),(radius*1.12,radius*.48),(radius*.98,radius*.32)],9)
            normal_cup('Vent',saddle,p,vec,[(radius*.89,radius*.31),(radius*1.13,radius*.32)],8)
        transform(start,(0,0,180),direction,'Z')
    # Constant arc-length increments make the cup spacing independent of how
    # a control point was placed. Keep smaller cups toward each curled tip.
    for j in range(8):
        start=len(m.parts)
        part('Arm'+str(j))
        if j%2:
            path=[(0,54,234,33),(0,88,276,38),(4,122,319,32),(9,145,357,28),
                  (5,171,383,25),(0,196,393,22),(-4,209,375,19),(-6,206,354,15),
                  (-6,202,342,11),(-4,192,346,9),(-2,193,354,5.7),(0,199,357,2)]
            axis=(1,0,0)
        elif j==0 or j==4:
            path=[(0,61,235,34),(0,85,276,38),(4,109,321,34),(2,128,357,29),
                (-14,145,383,25),(-40,151,394,20),(-56,152,385,16),(-58,157,372,13),
                (-50,161,364,10),(-40,166,365,8),(-36,164,372,5),(-41,165,376,1)]
            axis=(0,1,0)
        else:
            path=[(0,63,239,31),(0,84,274,38),(0,108,315,35),(-9,131,348,33),
                (-23,156,375,28),(-35,188,371,24),(-35,203,345,22),(-33,201,328,18),
                (-25,184,311,14),(-16,169,311,11),(-9,164,320,8),(-6,168,327,3)]
            axis=(1,0,0)
        p=[(x,y,w) for x,y,w,r in path]
        centres=smooth(p,7)
        near=[pt(*p) for p in centres]
        tss=[(near[min(i+1,len(near)-1)]-near[max(i-1,0)]).normalized() for i in range(len(near))]
        def blend(i):return min(1,max(0,(i-13)/21))
        arm=sweep('Coral curl',coral,path,7,20,axis=axis)
        group=arm.vertex_groups.new(name='Curl'+str(j))
        for i in range(len(near)):
            ix=list(range(i*20,i*20+20))
            arm.vertex_groups[m.active].add(ix,1-blend(i),'REPLACE')
            group.add(ix,blend(i),'REPLACE')
        # Cups along the exposed underside of the curl.
        rows=smooth(path,7)
        side=Vector(axis)
        last=-1e8
        for i,(p,t) in enumerate(zip(near,tss)):
            side=(side-t*side.dot(t)).normalized()
            x,d,v,r=rows[i]
            if i<9 or r<6:continue
            if not isinstance(last,float) and (p-last).length<r*.78+1:continue
            last=p
            if j%2==1 or j in (2,6):
                under=t.cross(side)
            else:
                under=side.cross(t)
            for s in [-1,1]:
                normal=(s*side*.66+under*.74).normalized()
                c=p+normal*(r*.976)
                radius=min(13,r*.48)
                obj=normal_cup('Sucker',cup,c,normal,[(-3,radius*.72),(0,radius),(radius*.32,radius),
                  (radius*.74,radius*.81),(radius*.77,radius*.54),(radius*.35,radius*.21)],11)
                weight(obj,'Curl'+str(j),lambda x,d,v:blend(i))
        transform(start,(0,0,200),45*j,'Z')

def hart_rig():
    m.scene.frame_end=87
    for n,f in [('Stand',1),('Charge',50),('Bow',67),('Wake',75),('Stun',83)]:
        m.scene.timeline_markers.new(n,frame=f)
    def motion(n,p,fn,parent='Root'):
        values=[]
        for frame in list(range(1,50,6)) + list(range(50,67,2)) + [67,71,75,79,83,87]:
            rest=frame<50
            running=50<=frame<=66
            t=(frame-1)*tau/48 if rest else (frame-50)*tau/16 if running else 0
            down=1 if running or frame==67 else .72 if frame==71 else .85 if frame>=83 else 0
            r=fn(t,1 if running else 0,down,frame)
            values.append((frame,r[:3],r[3:] if len(r)>3 else (0,0,0)))
        keys(n,p,values,parent)
    motion('Trunk',(0,0,735),lambda t,r,b,f:(2*r*sin(t),0,0,0,0,r*(12*cos(t*2)-8)+b*12))
    motion('Throat',(0,96,700),lambda t,r,b,f:(-62*b+(.9+4*r)*sin(t),1.5*sin(t),3*cos(t)-3),'Trunk')
    motion('Crown',(0,113,605),lambda t,r,b,f:(-39*b-2*sin(t),6*(sin(t)+.2*b),
      0 if r else (-16 if f==83 else 16 if f==87 else 8*sin(t))),'Throat')
    motion('Brush',(0,-146,711),lambda t,r,b,f:(-8*r-6*sin(t),13*sin(t),0),'Trunk')
    for s in [-1,1]:
        motion('Ear'+str(s),(27*s,126,580),lambda t,r,b,f:(0,s*(-8*b+5*sin(t)),s*(-17*b+6*sin(2*t))),'Crown')
        for fore in [True,False]:
            n=('Fore' if fore else 'Hind')+str(s)
            x,d,v=(32,94,744) if fore else (50,-95,757)
            # Diagonal pairs alternate. Rack, then extend, planting a cloven hoof.
            motion(n,(s*x,d,v),lambda t,r,b,f:(r*(31*s*cos(t)*(1 if fore else -1)+(-3 if fore else 3))+(1-r)*(s*3-1 if fore else 7-7*s),0,0),'Trunk')
            motion(n+' • shank',(s*(32 if fore else 54),91 if fore else -163,868 if fore else 859),
                lambda t,r,b,f:(-39*r*(1 if fore else -1)*max(0,s*sin(t)),0,0),n)
            motion(n+' • hoof',(s*(32 if fore else 54),86 if fore else -171,956),
                lambda t,r,b,f:(r*(-19*s*cos(t)+31*max(0,s*sin(t)))*(1 if fore else -1)-(1-r)*(s*3-1 if fore else 7-7*s),0,0),n+' • shank')

def wood(n,a,path,s=1,axis=(0,1,0),steps=4,spiral=.08,k=14):
    p=sweep(n,a,path,steps,k,s,axis,spiral)
    # Grain follows each carved lock through the bends of the sculpture.
    attr=p.data.color_attributes.new(name='Dye',type='BYTE_COLOR',domain='POINT')
    end=len(p.data.vertices)//k-1
    for j,vert in enumerate(p.data.vertices):
        i,t=divmod(j,k)
        f=i/max(1,end)
        u=t*tau/k
        value=(.95+.23*cos(5*u+2*f)+.115*sin(7*u+5*f)+.11*sin(2*u-f)-.3*(2*f-1)**2)
        attr.data[j].color=[min(1,c*value) for c in a.diffuse_color[:3]]+[1]
    if a.name+' • grain' not in bpy.data.materials:
        mat=a.copy()
        mat.name=a.name+' • grain'
        nt=mat.node_tree
        pigment=nt.nodes.new('ShaderNodeVertexColor')
        pigment.layer_name='Dye'
        bs=nt.nodes.get('Principled BSDF')
        nt.links.new(pigment.outputs['Color'],bs.inputs['Base Color'])
    p.data.materials[0]=bpy.data.materials[a.name+' • grain']
    if n.startswith(('Bark','Crest','Ear','Throat','Knot','Chest','Tail','Breast','Cheek','Golden bough')):
        # Carving lines are physical tapered grooves just proud of the ridges.
        p.data.update()
        rings=len(p.data.vertices)//k
        for q in range(0,k,3):
            path2=[]
            for i in range(1,rings-1):
                v=p.data.vertices[i*k+q]
                x,d,z=v.co+v.normal*.05
                path2.append((-x,d,centre-z,max(.045,sin(i*pi/(rings-2))*.58)))
            if len(path2)>3:sweep('Incised grain',bronze if n=='Golden bough' else (saddle if q%2 else oak),path2,1,5)
    return p

def hart():
    hart_rig()
    walnut=dye('Walnut','5b2914',.015,.59)
    bark=dye('Chestnut','8c4922',.03,.65)
    hazel=dye('Honey oak','bc6d35',.055,.55)
    maple=dye('Maple','ed9a4b',.06,.52)
    cranny=dye('Burl','4e2317',.03,.67)
    hoof=dye('Hoof','321c16',.01,.6)
    bloom=dye('Rowan','fff1ca',.01,.6)
    oakbud=dye('Lamplight','ff7301',.03,.34,.92)
    greens=[dye(n,a) for n,a in [('Shade','32430b'),('Moss','637719'),('Spore','8fa519'),('Lichen','bcbe24')]]
    part('Trunk')
    spine=[(-168,747,6,17),(-159,752,34,44),(-124,750,61,53),(-93,747,72,55),
       (-51,750,61,47),(-15,754,57,49),(28,756,61,62),(77,755,78,75),(112,750,75,77),
       (146,740,54,55),(163,733,21,34),(167,733,5,16)]
    m.oval('Heartwood',cranny,[(0,d,centre-v,w,h) for d,v,w,h in smooth(spine,4)],36)
    # Long layers wrap around the barrel and turn up toward each shoulder.
    for s in [-1,1]:
        for j in range(5):
            h=716+j*19
            outer=1-abs(j-2)*.07
            wood('Bark • ribs',[hazel,bark,walnut,bark,walnut][j],
                [(57*outer,-75,h,3,4),(59*outer,-53,h+3+5*sin(j),13,14),(55*outer,-15,h+11+9*sin(j),15,12),
                 (57*outer,19,h+18+6*cos(j),15,15),(61*outer,54,h+7,17,15),(61*outer,77,h-17,13,12),
                 (62*outer,100,h-25,3,2)],s,(1,0,0))
        wood('Chest • outer grain',bark,[(63,77,686,2),(69,111,717,18),(62,131,746,25),
           (43,146,781,18),(15,128,816,15),(0,115,838,1)],s)
        wood('Chest • heartwood',hazel,[(44,107,693,2),(49,144,726,13),(42,154,749,18),
           (27,154,780,12),(6,141,805,3)],s)
        wood('Breast • heart',walnut,[(30,116,698,5),(21,155,719,24),(13,168,745,22),(8,163,771,14),(0,154,792,1)],s)
    part('Throat')
    neck=body('Neck • core',walnut,smooth([(0,110,563,14,12),(0,111,581,28,28),(0,108,614,35,39),
         (0,102,661,46,52),(0,96,686,53,62),(0,99,736,61,63),(0,108,760,51,44)],3),32)
    weight(neck,'Trunk',lambda x,d,v:(v-669)/72)
    for s in [-1,1]:
        for j in range(4):
            d=81+j*15
            a=1-abs(j-2)*.1
            wood('Crest • cheek',bark if j!=2 else hazel,
              [(22*a,d+11,577,2),(24*a,d-7,603,11),(26*a,d-2,634,15),(34*a,d+9,661,18),
               (42*a,d+12,688,12),(49*a,d+6,712,3)],s,(1,0,0))
        wood('Crest • back',bark,[(15,105,574,5),(16,78,598,13),(17,59,626,12),(24,49,658,10),(39,37,672,1)],s)
        wood('Crest • under',walnut,[(4,100,562,5),(9,77,586,12),(18,68,601,15),(26,55,624,13),(40,49,651,1)],s)
        wood('Crest • cheek',hazel,[(13,139,592,5),(18,144,622,19),(25,148,650,15),(24,153,674,14),(8,159,695,1)],s)
    wood('Throat • tawny',hazel,[(0,150,607,9,12),(0,153,631,19,18),
        (0,160,664,25,19),(0,161,689,16,12),(0,162,712,1,1)])
    # Heart-shaped gilt sprig in relief on the breast.
    part('Trunk')
    for s in [-1,1]:
        for j in [0,1]:
            sweep('Vine',gold,[(0,180,784-j*16,.9),(4,184,767-j*15,3.8),
               (10,185,754-j*13,5),(24-j*8,182,747-j*14,3.7),(32-j*14,179,732-j*12,.9)],4,10,s)
            sweep('Fillet',gilt,[(2,183,776-j*16,.3),(6,186,765-j*15,1.2),
               (12,188,753-j*13,1.1),(23-j*8,185,746-j*14,.4)],3,7,s)
    sweep('Vine heart',honey,[(0,179,761,.7),(0,183,748,4),(0,183,731,6),(0,175,716,.6)])
    part('Brush')
    for j in [-1,0,1]:
        wood('Tail',hazel if j==0 else bark,[(0,-137,700,3,5),(9*j,-161,724,14,18),
           (14*j,-172,742,17,21),(11*j,-181,765,12,16),(8*j,-189,789-24*abs(j),1,1)])

    for s in [-1,1]:
        for fore in [False,True]:
            n=('Fore' if fore else 'Hind')+str(s)
            part(n)
            if fore:
                route=[(49,97,702,23,24),(46,97,737,41,47),(42,92,768,36,49),
                    (34,90,813,25,34),(32,90,842,16,19),(32,93,869,18,19),(32,88,885,14,14),
                    (32,85,932,10,11),(32,86,949,15,16),(32,88,965,16,16),(32,92,984,10,12)]
            else:
                route=[(51,-102,707,16,28),(51,-111,736,32,58),(48,-110,769,35,57),
                    (48,-118,809,24,41),(50,-139,840,15,24),(52,-159,858,15,18),(53,-164,875,14,17),
                    (53,-171,917,10,12),(54,-172,944,15,16),(54,-170,963,15,17),(55,-162,978,11,11)]
            leg=wood('Heartwood • leg',hazel if fore else bark,[(x,d,v,h,w) for x,d,v,w,h in route],s,(1,0,0),4,.044,24)
            # Put each vertex on a continuous hip/knee/fetlock chain.
            knee=leg.vertex_groups.new(name=n+' • shank')
            fetlock=leg.vertex_groups.new(name=n+' • hoof')
            for v in leg.data.vertices:
                h=centre-v.co.z
                f=max(0,min(1,(h-(850 if fore else 836))/39))
                g=max(0,min(1,(h-937)/31))
                leg.vertex_groups[n].add([v.index],1-f,'REPLACE')
                knee.add([v.index],f-g,'REPLACE')
                fetlock.add([v.index],g,'REPLACE')
            if fore:
                for j in [-1,0,1]:
                    w=wood('Knot • fore',bark if j!=1 else hazel,[(59,97+27*j,726,4,4),
                      (65,92+27*j,754,15,19),(61,95+18*j,782,13,15),(48,88+16*j,811,10,13),(39,90+13*j,851,1,1)],s)
            else:
                for j in [-1,0,1]:
                    wood('Knot • hock',bark if j!=0 else hazel,[(63,-93+27*j,720,7,7),
                      (71,-97+26*j,751,16,24),(68,-107+25*j,793,17,18),(64,-133+16*j,823,12,15),
                      (59,-157+7*j,852,1,1)],s)
            part(n+' • hoof')
            x,d,v=(32,93,995) if fore else (54,-162,989)
            for j in [-1,1]:
                body('Split hoof',hoof,smooth([(x+6*j,d-5,v-25,6,10),(x+6*j,d,v-18,8.5,15),
                     (x+8*j,d+4,v-7,9,19),(x+9*j,d+5,v,8.8,20),(x+9*j,d+5,v+1,8.4,19.5)],2),14,s=s)
            body('Pastern',hazel if fore else bark,[(x,d-9,v-41,15,18),(x,d-6,v-29,14,17),
                (x,d-1,v-22,14,16),(x,d+2,v-15,14,17)],20,s=s)
            # Embossed plate fits over both sides of the moss saddle.
            part(n)
            if fore:
                boundary=[(35,767),(47,713),(106,681),(141,712),(141,781),(119,758),(97,745),(67,744),(53,752)]
                rim=[(36,763),(42,743),(55,717),(77,705),(114,697),(136,721),(138,756),(138,781),
                    (125,763),(108,750),(76,740),(51,747),(36,763)]
                vines=[[(132,762),(112,737),(98,737),(88,730),(94,719),(102,722),(100,727)],
                    [(113,751),(112,730),(124,722),(129,730),(125,737)]]
                outward=95
            else:
                boundary=[(-152,802),(-158,761),(-148,724),(-116,698),(-41,698),(-64,736),(-101,756),(-129,771)]
                rim=[(-152,802),(-154,764),(-145,729),(-119,707),(-79,698),(-40,698),
                     (-61,729),(-89,751),(-127,768),(-142,782),(-152,802)]
                vines=[[(-142,779),(-122,757),(-91,735),(-93,722),(-102,721),(-103,727),(-100,728)],
                  [(-119,755),(-110,741),(-117,733),(-123,737),(-119,741)]]
                outward=95
            def armour(u,v):
                return outward-((u-(85 if fore else -100))/27)**2-((v-731)/26)**2*.76
            ring=[pt(s*armour(u,v),u,v) for u,v in boundary]
            m.loft('Mantle • bronze',walnut,[[q+Vector((s*24,(d-q.y)*.33,((centre-740)-q.z)*.4)) for q in ring],
                [q+Vector((s*6,0,0)) for q in ring],ring],bevel=1.2)
            sweep('Gilt armour',gold,[(armour(u,v)+2,u,v,3.2) for u,v in rim],4,9,s,(1,0,0))
            sweep('Burnish',gilt,[(armour(u,v)+4.5,u,v,.93) for u,v in rim],4,7,s,(1,0,0))
            for vine in vines:
                sweep('Scrollwork',honey,[(armour(u,v)+2,u,v,1 if i==0 or i==len(vine)-1 else 2.8) for i,(u,v) in enumerate(vine)],3,9,s,(1,0,0))
    part('Crown')
    first_face=len(m.parts)
    face=[(76,585,7,9),(95,580,27,26),(112,580,32,26),(132,580,31,24),(148,582,25,21),
        (159,586,19,15),(178,588,15,13),(189,590,15,13),(196,588,13,11),(201,587,10,8)]
    m.oval('Crown • face',hazel,[(0,d,centre-v,w,h) for d,v,w,h in smooth(face,3)],28)
    wood('Muzzle',bark,[(0,141,592,19,11),(0,157,598,17,12),(0,185,599,13,8),(0,196,599,10,5),
        (0,198,593,6,3)],axis=(0,0,1))
    ball('Nose',hoof,(0,200,586),(11,6,5.7),18)
    sweep('Lower lip',walnut,[(-11,185,596,1),(-8,196,596,1.7),(0,200,597,1.15),(8,196,596,1.7),(11,185,596,1)])
    for s in [-1,1]:
        wood('Bridge',maple,[(1,144,568,2),(8,150,572,7),(11,161,578,5),(9,181,579,4),
             (7,195,583,1)],s)
        wood('Brow',bark,[(1,129,557,1),(12,140,561,6),(19,149,565,6),(26,146,568,5.7),(33,115,567,1)],s)
        wood('Cheek',hazel,[(13,177,589,2),(16,155,592,6),(22,138,588,12),(24,119,585,14),
             (31,94,586,2)],s,(1,0,0))
        first=len(m.parts)
        ball('Eye • bevel',cranny,(24*s,146,574),(11,6,7.5),18)
        ball('Eye • fire',oakbud,(23*s,150,574),(7.5,5.1,5.6),18)
        ball('Eye • light',glint,(22*s,155,573),(2.3,1.4,2.1),12)
        sweep('Kohl',walnut,[(14,149,576,.8),(21,151,570,2.1),(31,149,569,1.7),(39,142,565,.2)],3,8,s)
        transform(first,(24*s,146,574),-21*s,'Y')
        transform(first,(24*s,146,574),46*s,'Z')
        ball('Nostril',dark,(s*5,204,586),(3,1.6,1.7))
        part('Ear'+str(s))
        wood('Ear',bark,[(23,128,581,6,7),(37,109,568,14,14),(51,91,560,20,16),(66,71,553,13,11),(81,53,543,1,1)],s)
        wood('Ear • heart',walnut,[(30,136,578,2.7,3),(40,125,568,9,9),(54,106,562,12,9),(64,83,554,7,6),(75,62,547,.6,.7)],s)
        part('Crown')

    transform(first_face,(0,121,574),-12,'X')
    for ear in m.parts[first_face:]:
        if not ear.name.startswith('Ear') and not (ear.name.startswith('Incised grain') and ear.vertex_groups.get('Ear-1') or ear.name.startswith('Incised grain') and ear.vertex_groups.get('Ear1')):continue
        for p in ear.data.vertices:p.co.z-=min(24,max(0,(123-p.co.y)*.33))
        ear.data.update()
    for s in [-1,1]:
        part('Crown')
        sweep('Golden brow',hazel,[(1,131,553,.3),(8,128,555,4),(15,123,558,6),
           (20,115,564,6),(24,96,574,2)],3,12,s)
    # Crown of pruned, gilded branches. The tips fan outward in elevation
    # and backward in profile, leaving a clean silhouette above both ears.
    def leaf(p,q,s,shade=2,thick=6):
        mid=tuple((x+y)*.5 for x,y in zip(p,q))
        sweep('Leaf',greens[shade],[p+(.6,1),mid+(thick,thick*.52),q+(.23,.25)],4,9,s)
        sweep('Rib',greens[3],[p+(.3,),(mid[0],mid[1]+thick*.43,mid[2],.67),q+(.18,)],2,6,s)
    for s in [-1,1]:
        branches=[[(16,130,565,8),(23,117,544,11),(38,92,530,10),(69,42,526,10),
          (94,-11,531,9),(113,-58,524,8),(128,-94,514,6),(145,-119,513,5)],
          [(73,35,528,8),(91,15,513,9),(102,-44,490,9.6),(99,-53,473,6),(92,-56,462,6)],
          [(102,-42,490,6),(90,-52,487,5),(76,-65,479,1)],
          [(126,-88,516,4.5),(133,-79,502,3.7),(133,-63,482,.62)],
          [(18,122,554,7),(26,132,538,5.5),(23,134,521,4.1),(21,118,512,.5)],
          [(48,71,528,5),(56,62,515,6),(54,38,504,5),(53,25,494,1)],
          [(57,54,513,2.7),(54,40,508,2),(51,30,506,.45)]]
        for path in branches:
            wood('Golden bough',gold,path,s,(0,0,1),5,.045,16)
        first=len(m.parts)
        lathe('Coronet',bronze,[(551,11),(554,13),(561,12),(564,10)],16*s,125,20)
        for h in [550,556]:lathe('Fillet',honey,[(h,10),(h+1,12),(h+3,12.5),(h+4,10)],16*s,125,22)
        transform(first,(16*s,125,557),-s*24,'Y')
        transform(first,(16*s,125,557),24,'X')
        for c,points in [((143,-118,513),[(157,-128,509),(164,-112,526),(140,-108,541)]),
                         ((91,-54,464),[(119,-76,462),(105,-64,477),(115,-57,445)]),
                         ((60,46,504),[(70,22,492),(75,33,510)]),
                         ((125,-85,512),[(130,-78,493)])]:
            for i,q in enumerate(points):leaf(c,q,s,1+i%3,5.3 if len(points)<3 else 7.4)
        for x,d,v in [(143,-118,513),(91,-54,464)]:
            for j in range(6):
                a=j*pi/3
                ball('Blossom',bloom,(s*(x+8*sin(a)),d+2*cos(a),v+8*cos(a)),(6.6,6,6.3),10)
            for j in [-1,1]:
                ball('Pollen',honey,(s*x,d+7*j,v),(5.7,4,6),10)
    # Low relief moss tufts, each built on an arch over a shoulder or loin.
    part('Trunk')
    rng=random.Random(15)
    for s in [-1,1]:
        for side in (True,False):
            d=89 if side else -111
            h=669 if side else 696
            width=91 if side else 83
            for j in range(9):
                z=(j-4)*13
                o=h+abs(z)*.43+rng.random()*9
                x=(width-abs(z)*.28+rng.randrange(-9,8))
                rise=(46 if side else 39)+rng.randrange(-11,10)
                path=[(0,d+z*.6,o+11,7),(28,d+z*.8,o-1,17),(58,d+z,o+8,15),
                    (x-4,d+z*1.05,o+rise*.37,14),(x-2,d+z*1.24,o+rise*.7,9),(x+6,d+z+rng.randrange(-7,8),o+rise,.6)]
                wood('Moss',greens[1],path,s,(0,1,0),3,.11,12)
                for b in [1,2]:
                    layer=[(x+5*b,y-b*5,v-6*b-7*sin(i*3.41+j),size*(.91-.14*b)) for i,(x,y,v,size) in enumerate(path[:-1])]
                    layer[-1]=(*layer[-1][:3],.7)
                    wood('Moss tips',greens[1+(j+b)%2],layer,s,(0,1,0),2,.21,10)
                    if (j+b)%3==1:
                        p=layer[-2][:3]
                        for i in [-1,0,1]:
                            leaf(p,(p[0]+10,p[1]+i*12,p[2]+15),s,2 if i else 3,4)
        for k in range(7):
            h=694+sin(k*.8)*8
            d=43-k*17
            wood('Moss • saddle',greens[2-k%2],[(1,d+12,h+7,9),(19,d,h-4,11),(37,d-10,h-2,11),
               (51,d-18,h+6,9),(56,d-25,h+10,.3)],s,(0,1,0),2,.14,11)

    # Textured cushion of moss. Batch the tiny arched fronds by tint.
    patches=[([],[]) for _ in greens]
    for sprig in [obj for obj in m.parts if obj.name.startswith('Moss')]:
        sprig.data.update()
        for vertex in sprig.data.vertices:
            pt0=vertex.co
            direction=vertex.normal
            up=(pt0+Vector((0,0,-5))).normalized()
            if direction.z<-.58 or direction.dot(up)<-.18 or rng.random()>.16:continue
            index=max(0,min(3,round(1.65+.93*direction.z+rng.uniform(-.8,.8))))
            verts,faces=patches[index]
            offset=len(verts)
            u=direction.orthogonal().normalized()
            v=direction.cross(u)
            a=rng.uniform(-pi,pi)
            line=u*sin(a)+v*cos(a)
            width=direction.cross(line)
            length=rng.uniform(3,10)
            origin=pt0-direction*1.6
            midway=pt0+direction*length*.5
            for z in [-1,1]:verts.append(origin+line*z*4.2)
            for z in [-1,1]:verts.append(midway+width*z*2.35)
            verts.append(pt0+direction*.67*length+line*4)
            faces.extend([tuple(offset+j for j in f) for f in [(0,1,2),(0,3,1),(0,2,3),(2,1,4),(1,3,4),(3,2,4)]])
    for mat,(verts,faces) in zip(greens,patches):
        if verts:m.mesh('Cushion moss',mat,verts,faces,smooth=True)

def jewel(n,a,x,d,v,w,h,t=None):
    t=t if t else w*.76
    p=[pt(x,d,v-h),pt(x,d,v+h),pt(x-w,d,v),pt(x+w,d,v),pt(x,d+t,v),pt(x,d-t,v)]
    f=[(i,j,k) for i in (0,1) for j in (2,3) for k in (4,5)]
    return m.mesh(n,a,p,f,.18 if w>=2 else 0)

def drawn(n,a,path,r=2,closed=False,s=1):
    return coil(n,a,[mirror(q,s) for q in smooth(path,4,closed)],r,7,closed)

def suspend(x,d,v,w,h,tint):
    ball('Chain • setting',gold,(x,d,v),(w*.51,6,w*.55),12)
    roundel('Chain • eye',honey,(x,d,v+7),w*.43,1.55,12)
    v+=h+10
    jewel('Drop',tint,x,d,v,w,h)
    for j in [-1,1]:pin('Diamond mount',honey,(x,d,v-h),(x+w*j,d,v),1.1,6)

def warden_keys(n,p,fn,parent='Root'):
    frames=[]
    for frame in list(range(1,50,6))+list(range(50,67,2))+list(range(67,84,2)):
        idle=frame<50
        t=tau*((frame-1)/48 if idle else (frame-(67 if frame>=67 else 50))/16)
        wave=(.5-.5*cos(t))
        attack=wave if 50<=frame<=66 else 0
        stagger=wave if frame>=67 else 0
        v=fn(t,attack,stagger)
        frames.append((frame,v[:3],v[3:] if len(v)>3 else (0,0,0)))
    keys(n,p,frames,parent)
def warden_clips():
    m.scene.frame_end=83
    for n,i in [('Float',1),('Cast',50),('Open',67)]:m.scene.timeline_markers.new(n,frame=i)
def weave_rig():
    warden_clips()
    warden_keys('Furnace',(0,0,349),lambda t,a,b:(sin(t)*1.8-12*a+8*b,2*sin(t),5*sin(t),0,0,-7*sin(t)+6*b))
    warden_keys('Mask',(0,8,173),lambda t,a,b:(2*sin(t)+17*a-21*b,sin(2*t)*3,-11*sin(t)),'Furnace')
    warden_keys('Corona',(0,-29,107),lambda t,a,b:(0,8*sin(t)+78*a+19*b,0),'Furnace')
    for s in [-1,1]:
        k=str(s)
        warden_keys('Shoulder'+k,(s*100,0,216),lambda t,a,b:(5*sin(t),s*(2*sin(t)+8*a+12*b),s*sin(t)),'Furnace')
        warden_keys('Arm'+k,(s*155,0,218),lambda t,a,b:(5*sin(t)+41*a-12*b,s*(6*sin(t)+23*a+34*b),-10*s*a),'Furnace')
        warden_keys('Cuff'+k,(s*213,12,354),lambda t,a,b:(s*8*sin(t)+19*a-9*b,-11*s*a,-s*21*a),'Arm'+k)
        warden_keys('Palm'+k,(s*(208 if s<0 else 242),80,472),lambda t,a,b:(5*sin(t)-9*a,7*s*sin(t),15*s*a),'Cuff'+k)
        warden_keys('Digits'+k,(s*(231 if s<0 else 260),100,523),lambda t,a,b:(7*sin(t)-11*a,-s*9*a,-s*6*sin(t)),'Palm'+k)
        warden_keys('Fringe'+k,(s*200,0,237),lambda t,a,b:(6*sin(t)-5*a,s*(6*sin(2*t)+10*a),4*sin(t)),'Shoulder'+k)
        warden_keys('Coat'+k,(s*48,0,380),lambda t,a,b:(sin(t)*3,s*(3*sin(t)+7*a+15*b),s*4*sin(t)))
        warden_keys('Knee'+k,(s*69,0,599),lambda t,a,b:(sin(t)*4*s+4*b,s*3*sin(t),1.4*sin(t)))
        warden_keys('Foot'+k,(s*70,-12,681),lambda t,a,b:(-4*sin(t)*s-4*b,-s*3*sin(t),0),'Knee'+k)

def weave_boot(s):
    k=str(s)
    part('Knee'+k)
    body('Thigh',ink,[(45,0,420,52,44),(65,0,480,45,45),(64,-3,553,38,42),(67,0,639,24,21)],20,s=s)
    ball('Knee bearing',aged,(s*70,0,634),(27,28,30))
    lathe('Shin',enamel,[(633,16),(648,18),(654,23),(665,24),(678,29),(693,26),(698,16)],70*s,-6)
    lathe('Guard • rim',gold,[(670,22),(671,27),(680,30),(683,30),(685,26)],70*s,-6)
    jewel('Knee',gold,s*70,30,631,8,16,6)
    part('Foot'+k)
    start=len(m.parts)
    ball('Spur',aged,(70*s,-19,686),(24,30,24))
    ball('Pivot',gold,(92*s,-26,683),(7,17,16))
    ball('Rivet',honey,(96*s,-26,683),(6,8,8))
    box('Heel',bronze,(70*s,-42,722),(44,43,18),5)
    box('Heel • lift',ink,(70*s,-42,731),(42,41,7),3)
    body('Heel • block',teal,[(70,-40,675,14,14),(70,-40,709,23,23),(70,-41,721,17,18)],20,s=s)
    m.oval('Shoe',gold,[(-70*s,d,centre-v,w,h) for d,v,w,h in
       [(-21,701,16,18),(14,708,25,23),(45,716,21,18),(81,727,13,10),(93,733,2,3)]],18)
    m.oval('Sabatons',enamel,[(-70*s,d,centre-v,w,h) for d,v,w,h in
       [(-14,700,17,18),(17,706,29,26),(43,714,24,22),(78,724,13,10),(89,731,2,2)]],18)
    for j in [-1,1]:drawn('Fillet',honey,[(70,21,679),(70+15*j,39,694),(70+16*j,64,714),(70+8*j,83,726),(70,93,733)],2,False,s)
    drawn('Ridge',gold,[(70,21,680),(70,45,691),(70,66,704),(70,88,726),(70,93,733)],2.5,False,s)
    transform(start,(70*s,0,699),s*17,'Z')

def weave_lamp():
    part('Furnace')
    # The corslet and gorget are deep at the front, leaving room for the lantern.
    body('Corslet',enamel,smooth([(0,0,156,42,41),(0,0,186,76,62),(0,0,228,99,83),(0,0,261,105,85),
        (0,3,296,95,87),(0,0,338,75,65),(0,0,373,68,58),(0,0,406,76,68)],4),36)
    for s in [-1,1]:
        body('Lapped plackart',teal,smooth([(64,3,196,19,25),(74,0,208,30,32),(87,-2,221,34,39),
           (79,-5,268,28,45),(68,2,306,25,44),(52,3,347,18,33)],3),22,s=s)
        for j in [1,-1]:
            y=j
            for n in range(2):
                path=[(92,38*y,219+50*n),(86,63*y,257+40*n),(62,78*y,285+36*n),(47,77*y,298+38*n),
                   (25,74*y,324+37*n),(6,69*y,357+32*n)]
                drawn('Rib',gold,path,2,False,s)
        # Thick raised collar converges at a deep V over the heart.
        sweep('Ruff',teal,[(32,91,253,2),(55,82,227,20),(77,58,191,24),(85,10,168,24),
          (79,-39,159,27),(44,-69,155,19),(1,-76,148,16)],5,14,s)
        drawn('Edge',honey,[(33,93,253),(33,94,211),(57,78,192),(72,49,170),(70,-4,147),
          (50,-53,136),(0,-72,136)],3,False,s)
        drawn('Galloon',gold,[(43,93,238),(85,76,206),(107,33,161),(111,6,153),(113,-25,163),
          (79,-77,178),(0,-95,193)],4,False,s)
        drawn('Trim',gold,[(14,100,413),(38,85,351),(56,99,305),(40,102,262),(31,94,222)],4,False,s)
        drawn('Trim',gold,[(31,94,222),(24,90,194),(32,77,174),(35,62,137)],2.5,False,s)
    body('Lamp',fire,smooth([(0,77,239,4,6),(0,86,255,27,18),(0,88,283,42,27),
        (0,89,306,45,31),(0,88,329,38,27),(0,84,355,24,20),(0,83,396,4,4)],3),12,smooth=False)
    for j in [-1,1]:
        drawn('Gilding',gold,[(0,88,237),(32,99,263),(46,102,296),(43,104,322),(31,103,352),(0,88,409)],4,False,j)
        drawn('Mullion',gold,[(0,95,244),(8,102,259),(27,113,283),(39,114,296),(34,111,325),(0,88,400)],2.4,False,j)
        drawn('Star',gold,[(40,108,284),(31,116,294),(8,120,299),(0,122,304),(0,116,323),
             (0,105,361),(0,88,403)],2.7,False,j)
        drawn('Diamond',gold,[(0,104,254),(19,113,284),(21,116,306),(0,120,326),(0,109,350)],2.2,False,j)
    jewel('Lantern spark',glint,0,116,341,12,35,7)
    jewel('Fireheart',glint,0,120,307,10,18,7)
    drawn('Star • heart',gold,[(0,103,250),(0,119,283),(0,128,306),(0,119,325),(0,108,363)],1.8)
    for s in [-1,1]:
        jewel('Heart sparks',glint,20*s,118,287,6,18)
        drawn('Star arm',gold,[(0,125,309),(20,119,291),(34,117,284)],2.1,False,s)
    for v in [231,405]:jewel('Quatrefoil',honey,0,93,v,9,18)
    # A dorsal lancet with three linked jewels.
    for s in [-1,1]:
        drawn('Lancet',gold,[(0,-90,161),(11,-91,204),(28,-95,234),(13,-92,270),(0,-87,324)],4,False,s)
        drawn('Vine',gold,[(0,-87,317),(11,-80,341),(0,-72,380)],3,False,s)
    jewel('Window',crystal,0,-94,234,19,50,9)
    jewel('Window',crystal,0,-84,341,10,32,7)

def weave_head():
    part('Mask')
    face_begin=len(m.parts)
    body('Throat',ink,[(0,0,133,24,25),(0,4,186,36,30),(0,11,234,23,18),(0,43,260,16,26)])
    body('Mask • back',enamel,smooth([(0,4,94,6,8),(0,11,101,18,26),(0,18,121,33,48),
          (0,16,147,37,46),(0,29,175,25,27),(0,36,185,19,24)],3),24)
    body('Mask • face',glass,smooth([(0,19,97,6,7),(0,37,105,16,23),(0,47,127,28,30),
          (0,53,146,28,25),(0,57,165,17,17),(0,67,187,7,9),(0,70,201,1,1)],4),14,smooth=False)
    for s in [-1,1]:
        drawn('Beak',honey,[(0,70,204),(10,72,181),(26,68,154),(29,56,133),(24,30,110),
            (15,3,101),(0,-22,99)],2.4,False,s)
        drawn('Ridge',gold,[(0,75,171),(14,80,157),(26,66,145),(29,49,131),(30,9,115),(18,-18,113)],2,False,s)
        drawn('Eye • edge',gold,[(0,70,202),(0,79,165),(12,81,153),(5,80,140),(13,62,116),
          (9,31,102),(0,3,95)],2.6,False,s)
        drawn('Temple',bronze,[(18,-12,120),(28,-5,131),(34,7,140),(37,26,145),(33,35,140),(31,27,128)],4,False,s)
        ball('Temple • bezel',gold,(33*s,16,147),(6,15,15),14)
        ball('Temple • stud',aged,(39*s,16,147),(4,10,10),12)
        ball('Temple • cap',honey,(43*s,16,147),(3,6,6),12)
    jewel('Crest',honey,0,26,98,7,10)
    knob('Mask • setting',gold,(0,74,151),[(0,13),(8,13),(11,11)],20)
    roundel('Setting',gilt,(0,85,151),11,1.1)
    ball('Eye',fire,(0,85,151),(9,8,11),18)
    ball('Eye • catch',glint,(0,92,151),(6,4,7))
    for obj in m.parts[face_begin:]:
        for vertex in obj.data.vertices:vertex.co.y+=36
        obj.data.update()
    part('Corona')
    roundel('Halo',bronze,(0,-29,111),60,6,52)
    roundel('Corona',gold,(0,-23,111),60,3,52)
    for s in [-1,1]:
        drawn('Corona • spoke',gold,[(0,-25,50),(24,-26,59),(38,-26,83),(37,-26,102),
            (23,-26,129),(0,-25,166)],3,False,s)
        drawn('Spoke',gold,[(57,-26,87),(43,-26,101),(30,-26,118)],3,False,s)
        sweep('Fin',gold,[(55,-24,87,6),(65,-24,83,5),(73,-24,77,.4)],3,9,s)
    lathe('Corona • arrow',gold,[(12,.4),(34,9),(39,6),(42,4),(52,7),(60,4)],0,-29,9)
    suspend(0,-29,48,6,11,crystal)

def weave_skirt(s):
    part('Coat'+str(s))
    # Three lapped panels from the centreline to the side seam.
    for rear in [-1,1]:
        for i,(start,end) in enumerate([(.002,.294),(.224,.499),(.478,pi*.5)]):
            k=0 if rear>0 else 1
            def at(t,f,depth=0):
                a=start+(end-start)*t
                r=83+106*f**1.62-6*k-i*3
                d=70+84*f**1.41-i*6-k*4
                sy=(sin(a)**2)
                y=385-(8 if i==2 else -12)-12*sy
                hem=633-88*sy**3-19*sin(t*pi) if i==2 else 639-71*sin(a)+9*t*(i-1)
                x=(r+depth)*sin(a)+f*6*(i>0)
                return (s*x,rear*(d+depth+4*sin(pi*t))*cos(a),y+(hem-y)*f)
            mat=glass if i==2 else enamel if i==0 else teal
            panel=surface('Tabard',mat,[[pt(*at(j/18,q/20)) for j in range(19)] for q in range(21)])
            surface('Tabard lining',ink,[[pt(*at(j/18,q/11,-7)) for j in range(19)] for q in range(12)])
            for f in [0,1]:
                surface('Binding',bronze,[[pt(*at(j/18,f,b)) for j in range(19)] for b in (-7,1)])
                coil('Tabard hem',gold,[at(j/18,f,2) for j in range(19)],3,7,False)
            for j in [0,1]:
                coil('Tabard piping',gold,[at(j,q/20,1) for q in range(21)],3.4,7,False)
            if i==2:
                for startF in [.36,.68,.92]:
                    coil('Transom',gold,[at(j/24,startF+.048*sin(pi*j/24),2) for j in range(25)],2,7,False)
                for j in [.31,.76]:coil('Stave',gold,[at(j,q/20,2) for q in range(21)],2,7,False)
            if i==0:
                for q in [.11,.38,.55]:coil('V',gold,[at(j/10,q-j*.007,2) for j in range(11)],2,7,False)
    jewel('Apron gem',gold,0,105,458,15,38)
    jewel('Apron • light',crystal,0,110,457,9,28)
    x=48*s
    plate('Seat',gold,[(x,66,382),(x,63,416),(s*80,6,393),(s*80,6,357)],4,b=2)
    drawn('Fillet',honey,[(48,72,404),(60,62,399),(78,29,390),(89,0,380)],2,False,s)

def weave_shoulder(s):
    tag=str(s)
    part('Shoulder'+tag)
    ball('Shoulder • globe',ink,(155*s,-9,218),(92,85,83),28)
    ball('Shoulder • join',gold,(128*s,-9,202),(53,83,66),22)
    def at(q,f,edge=0):
        x=sin(q)
        y=cos(q)
        v=115+9*s
        w=99+8*abs(y)**3-11*x
        r=(.03+.98*sin(f*1.71))*w
        outer=209-34*x+(72+28*y)*abs(y)**1.3
        t=1-cos(f*pi*.5)
        z=v+t*(outer-v)+6*sin(q-.74)
        return (s*(183+(r+edge)*x),-10+(r+edge)*y,z-edge*(1-f))
    def patch(n,a,low,high,depth=0):
        surface(n,a,[[pt(*at(j*tau/64,low+(high-low)*i/24,depth)) for j in range(65)] for i in range(25)])
    patch('Shell',glass,.0,1)
    patch('Rim • outer',bronze,.955,1.03,2)
    for q in [0,pi,tau*.15,tau*.35,tau*.64,tau*.85]:
        coil('Came',gold,[at(q+.19*sin(pi*j/30),j/30,3) for j in range(31)],3.8,8,False)
    for i in [1,2,3]:
        coil('Foil',gold,[at(tau*j/64,min(1,i*.238+.043*cos(j*tau/16)),2) for j in range(64)],2.2,8)
    for f,r in [(1.02,4),(.97,2.9),(.31,4.4)]:coil('Shoulder rim',gold,[at(j*tau/64,f,4) for j in range(64)],r,9)
    if s==1:
        spire_start=len(m.parts)
        lathe('Spire',enamel,smooth([(78,2),(94,6),(119,12),(144,23),(170,35),(188,54),(202,67),(216,70)],3),195,6)
        for v,w in [(80,8),(146,22),(162,28),(201,60),(211,70)]:
            lathe('Gallery',gold,[(v-3,w),(v-1,w+5),(v+3,w+5),(v+5,w)],195,6)
        for i in range(8):
            q=tau*i/8
            drawn('Tower • seam',gold,[(195+w*sin(q),6+w*cos(q),v) for v,w in [(80,4),(110,10),(140,21),(160,31),(182,49),(212,71)]],2.1)
        lathe('Spire • arrow',gold,[(51,.1),(78,10),(82,5),(96,4)],195,6,9)
        for obj in m.parts[spire_start:]:
            for v in obj.data.vertices:v.co.y+=42
            obj.data.update()
    else:
        knob('Badge',gold,(-183,90,268),[(-5,28),(9,29),(14,26),(17,23)],32)
        knob('Boss',ink,(-183,106,268),[(0,21),(2,21)],24)
        for i in [0,pi/2]:pin('Key',gold,(-183-22*sin(i),109,268-22*cos(i)),(-183+22*sin(i),109,268+22*cos(i)),3.3)
        roundel('Cross',gold,(-183,110,268),10,4)
        ball('Stud',glass,(-183,113,268),(7,4,7))
    part('Fringe'+tag)
    for j,(a,b) in enumerate([(0,25),(1.36,18),(2.12,17),(4,20),(-.75,24)]):
        x,d,v=at(a,1.)
        if s<0 and j==0:x,d,v=-183,104,289
        suspend(x,d,v,11 if j==0 else 9,b,crystal)

def weave_arm(s):
    tag=str(s)
    part('Arm'+tag)
    x=208*s
    body('Bell • arm',enamel,[(161,-21,198,32,38),(181,-8,234,46,48),(193,-16,258,42,48),
        (208,-18,279,33,45),(221,-19,301,50,52),(223,-20,312,48,53)],22,s=s)
    drawn('Brass',honey,[(169,-18,306),(182,9,312),(225,34,303),(257,18,307),(271,-13,313)],3,False,s)
    sweep('Piston',aged,[(201,-18,262,25),(223,-24,302,28),(217,-12,330,18),(211,10,351,16)],4,14,s)
    ball('Elbow',ink,(x,12,348),(27,22,24))
    ball('Cap',gold,(231*s,16,348),(12,15,19))
    ball('Stud',honey,(240*s,16,348),(6,10,12))
    part('Cuff'+tag)
    if s<0:
        first=len(m.parts)
        axis=(-232,24,421)
        # Threaded barrel turns about the long axis of the forearm.
        knob('Axle',aged,axis,[(-97,18),(-71,21),(-64,29),(-51,25),(61,26),(87,17)],20)
        knob('Spool',enamel,axis,[(-55,50),(-46,57),(-36,56),(36,55),(48,55),(52,48)],28)
        for d in [-50,50]:
            knob('Gilt spool flange',gold,axis,[(d-7,48),(d-5,56),(d,59),(d+5,56),(d+7,49)],36)
            roundel('Beading',gilt,(-232,24+d+4,421),54,1.8)
        for i in range(24):
            d=24+(i-11.5)*3.65
            yarn=glass if i%4 else crystal
            coil('Tide thread',yarn,[(-232+56*sin(u*tau/27),d+2.1*cos(u*tau/27),421+56*cos(u*tau/27)) for u in range(27)],2.4,6)
        for sign in [-1,1]:
            drawn('Spool • frame',gold,[(-232+sign*w,24+d,421) for w,d in [(16,-86),(55,-66),(70,-39),
                (70,28),(53,64),(19,70)]],6)
            drawn('Spool • spike',honey,[(-232+sign*w,24+d,422) for w,d in [(57,58),(64,72),(65,96)]],2.5)
        transform(first,axis,-47,'X')
        transform(first,axis,24,'Z')
        for p,q in [((-305,33,427),(-287,34,430)),((-270,80,510),(-273,49,459)),((-179,62,453),(-195,55,438))]:
            pin('Suspension',gold,q,p,3.8)
            suspend(*p,12,26,crystal)
    else:
        sweep('Piston',aged,[(209,10,347,18),(231,32,375,26),(256,58,428,19),(261,81,485,16)],4,18)
        sweep('Brace',enamel,[(211,18,368,19),(230,33,386,36),(251,43,413,36),
            (267,55,446,31),(284,73,487,15),(306,78,509,.4)],4,22)
        sweep('Enamel inlay',glass,[(246,66,385,1,1),(260,75,408,15,10),(273,82,431,14,11),
            (282,88,461,9,8),(299,86,498,1,1)],4,14)
        drawn('Border',gold,[(190,17,368),(210,50,383),(235,65,402),(241,83,444),(256,96,465),
               (303,93,507),(315,82,513)],4.5)
        drawn('Scroll',gold,[(227,51,366),(247,76,387),(252,83,416),(262,81,440),(302,87,499)],3.6)
        drawn('Vine',gold,[(251,80,417),(266,90,419),(277,89,428),(280,83,445)],2.8)
        knob('Hinge',gold,(241,82,458),[(-6,10),(0,12),(8,11),(10,6)],16)
    part('Palm'+tag)
    if s<0:
        wrist=(-197,94,485)
        palm=(-173,140,533)
        starts=[(-201,143,548),(-181,161,553),(-155,156,542),(-137,140,526)]
        ends=[(-165,192,654),(-127,232,664),(-111,224,632),(-83,191,572)]
        thumb=[(-180,119,505),(-153,137,477),(-120,152,509)]
    else:
        wrist=(251,86,465)
        palm=(284,96,533)
        starts=[(260,111,538),(279,112,552),(302,101,555),(320,90,542)]
        ends=[(219,171,595),(235,195,623),(258,187,665),(311,161,637)]
        thumb=[(250,93,484),(235,121,530),(233,175,575)]
    ball('Wrist',aged,wrist,(20,22,19))
    pin('Palm',gold,wrist,palm,18,12)
    for a in starts:
        pin('Finger • root',enamel,wrist,a,11,11)
        pin('Finger • rib',(honey if s<0 else gold),(wrist[0],wrist[1]+10,wrist[2]),(a[0],a[1]+8,a[2]),2.4,7)
    for a in thumb[:2]:ball('Thumb',gold,a,(11,10,10),10)
    pin('Thumb',enamel,thumb[0],thumb[1],9,10)
    sweep('Claw',gold,[(*thumb[1],8),(*thumb[2],.27)],7,9)
    part('Digits'+tag)
    for a,b in zip(starts,ends):
        ball('Metacarpal',gold,a,(11,11,11),12)
        mid=tuple((p+q)*.5+delta for p,q,delta in zip(a,b,(-11 if s<0 else 17,0,-9)))
        pin('Digit',enamel,a,mid,7.6,10)
        pin('Band',gold,a,tuple(u*.7+v*.3 for u,v in zip(a,mid)),8.9,10)
        ball('Knuckle',gold,mid,(9,9,9),12)
        tip=tuple((p+q)*.5+delta for p,q,delta in zip(mid,b,(5,1,-4)))
        sweep('Talon',bronze,[(*mid,7),(*tip,5.5),(*b,.4)],5,9)
        sweep('Claw • glint',honey,[(mid[0],mid[1]+6,mid[2],2.),(tip[0],tip[1]+5,tip[2],1.5),(*b,.2)],3,6)

def opalize():
    # Chips of pale sea glass with a small pearlescent colour shift across
    # each panel of the shell. Kept as a vertex layer in the web model.
    mat=dye('Opal','aff0db',.22,.34)
    nt=mat.node_tree
    source=nt.nodes.new('ShaderNodeVertexColor')
    source.layer_name='Dye'
    bs=nt.nodes.get('Principled BSDF')
    nt.links.new(source.outputs['Color'],bs.inputs['Base Color'])
    nt.links.new(source.outputs['Color'],bs.inputs['Emission Color'])
    bs.inputs['Emission Strength'].default_value=.19
    rng=random.Random(355)
    for obj in m.parts:
        if obj.data.materials[0]!=glass:continue
        obj.data.materials[0]=mat
        attr=obj.data.color_attributes.new(name='Dye',type='BYTE_COLOR',domain='POINT')
        for v in obj.data.vertices:
            x,d,z=v.co
            y=centre-z
            n=(1+sin(x*.043+z*.06)*.33+sin(y*.05+d*.064)*.26)*.7
            value=rng.uniform(.42,1.38)*n
            h=exp(-((y-214)/52)**2)+.58*exp(-((y-519)/54)**2)
            attr.data[v.index].color=[min(1,c*value+.22*h) for c in (.26,.69,.78)]+[1]
        if obj.name.startswith(('Shell','Tabard','Enamel inlay','Mask • face')):
            for v in obj.data.vertices:v.co+=v.normal*rng.uniform(-1.55,1.55)
            for poly in obj.data.polygons:poly.use_smooth=False
            obj.data.update()
    # Tapered breastplate points and the two lapels.
    part('Furnace')
    for s in [-1,1]:
        part('Furnace')
        paths=[[(0,89,513),(18,93,453),(38,90,401),(76,70,378),(89,48,374)],
          [(0,95,536),(27,97,452),(53,90,410),(81,69,399),(101,35,383)]]
        for path in paths:drawn('Seat • rib',gold,path,3.4,False,s)
        surface('Plackart',enamel,[[pt(x*s,d,v) for x,d,v in smooth(path,5)] for path in paths])
        for side in [-1,1]:
            top=[(29,107,207),(63,98,184),(75,55,148),(75,0,134)]
            low=[(40,89,259),(81,87,221),(108,63,183),(111,0,154)]
            for p in (top,low):
                drawn('Lapel • piping',gold,[(x,d*side,v) for x,d,v in p],4.3,False,s)
                drawn('Lapel • glint',gilt,[(x,d*side,v-3) for x,d,v in p],1.2,False,s)
            panel=[]
            for j in range(9):
                t=j/8
                path=[]
                for a,b in zip(top,low):
                    x,d,v=[u*(1-t)+w*t for u,w in zip(a,b)]
                    path.append((x,d+12*sin(pi*t),v))
                panel.append([pt(x*s,d*side,v) for x,d,v in smooth(path,6)])
            surface('Lapel',enamel,panel)
        for p in [[(0,82,201),(0,84,169),(13,82,144),(14,77,122),(8,58,102),(0,31,97)],
          [(21,78,168),(28,67,144),(23,52,119),(12,27,103),(0,14,103)]]:
            part('Mask')
            drawn('Chase',gold,[(x,d+36,v) for x,d,v in p],2.5,False,s)
    part('Furnace')
    jewel('Gorget • finial',honey,0,94,224,8,16)
    jewel('Belt',gold,0,102,458,15,44)
    jewel('Belt • stone',glass,0,111,455,8,29)

def weaver():
    global fire,enamel,glass,crystal
    weave_rig()
    fire=dye('Furnace','ff8500',.13,.24,.64)
    enamel=dye('Enamel','234449',.56,.33)
    glass=dye('Glass','8ed9dc',.24,.24,.1)
    crystal=dye('Drop','bffff5',.06,.21,.36)
    part('Furnace')
    lathe('Waistband',ink,[(353,64),(370,74),(394,84),(426,85)],k=32)
    lathe('Waist • gold',gold,[(360,76),(362,80),(369,80),(371,77)],k=32)
    body('Sash',teal,[(0,0,369,46,68),(0,0,481,74,76),(0,0,559,68,77),(0,0,608,22,65),(0,0,631,3,23)])
    weave_lamp()
    weave_head()
    for s in [-1,1]:
        weave_boot(s)
        weave_skirt(s)
        weave_shoulder(s)
        weave_arm(s)
    opalize()

def starlet(n,a,p,w,k=4,ratio=.33):
    x,d,v=p
    path=[(x+sin(i*pi/k)*(w if i%2==0 else w*ratio),d,v+cos(i*pi/k)*(w*1.28 if i%2==0 else w*ratio)) for i in range(k*2)]
    return plate(n,a,path,1.5,b=.28)
def tiara(n,x,d,v,w,h,a,b):
    jewel(n+' • rim',a,x,d,v,w,h,w*.69)
    jewel(n+' • cabochon',b,x,d+w*.34,v,w*.79,h*.75,w*.57)
    for s in [-1,1]:
        pin('Ridge',glint,(x,d+w*.83,v),(x+s*w*.64,d+w*.47,v),.78,6)
        pin('Ridge',b,(x,d+w*.91,v),(x,d+w*.4,v+h*.73*s),.89,6)
def cloak_face():
    part('Cowl')
    start=len(m.parts)
    body('Hood',plum,smooth([(0,-45,36,5,10),(0,-34,43,20,24),(0,-12,64,39,58),
        (0,-8,86,55,66),(0,-6,109,65,59),(0,-3,135,74,51),(0,-10,154,72,58),
        (0,-2,173,53,56),(0,-2,193,31,42)],3),36,
        warp=lambda x,d,v,q:(x+4.5*sin(q*5+v*.03),d+5.5*cos(q*6+v*.044),v))
    sweep('Wisp',plum,[(6,-28,65,27,32),(7,-49,35,18,22),(2,-62,18,10,13),
       (-5,-57,12,6,7),(-11,-49,13,3,3),(-14,-43,16,.2,.4)],5,19)
    # The cowl is hollow with a deep velvet lining. Slanted luminous eyes
    # float in the opening just below the raised lip.
    seam=[(0,83,86),(18,81,93),(34,74,109),(55,61,132),(60,57,145),
          (53,55,151),(28,58,156),(11,65,166),(0,67,184)]
    for s in [-1,1]:
        paths=[[(x,d,v) for x,d,v in seam],
            [(0,89,73),(20,87,84),(46,79,108),(68,69,133),(73,64,146),(65,61,155),(36,64,162),(14,66,171),(0,73,188)],
            [(0,78,67),(26,76,77),(51,69,107),(74,60,131),(82,49,147),(73,44,159),(43,48,169),(17,58,178),(0,71,193)],
            [(0,54,65),(31,56,73),(53,52,101),(73,36,128),(81,20,145),(72,20,159),(42,38,173),(17,53,180),(0,63,195)],
            [(0,11,67),(33,0,77),(60,-20,104),(72,-16,129),(77,-17,144),(53,-17,162),(30,-15,171),(16,-12,178),(0,0,181)]]
        for j in range(len(paths)-1):
            surface('Hood roll',plum if j>0 else mulberry,[[pt(x*s,d,v) for x,d,v in smooth(path,4)] for path in paths[j:j+2]])
        surface('Lip lining',plum,[[pt(x*s,d+b,v) for x,d,v in smooth(seam,5)] for b in (1,-12)])
        drawn('Plush binding',velvet,seam,3.7,False,s)
        drawn('Satin edge',mulberry,paths[1],2,False,s)
        for i in range(2):
            sweep('Hood fold',plum,[(9,-40,31,3),(28+i*6,-54+31*i,55,9),(38+13*i,-61+33*i,84,14),
                (31+24*i,-67+26*i,107,14),(15+27*i,-67+16*i,133,15),(5+10*i,-51,162,7)],3,12,s)
    # Draw the opening back at eye height so the gaze stays clear on turns.
    for obj in m.parts[start:]:
        for v in obj.data.vertices:
            height=centre-v.co.z
            if v.co.y>15:
                v.co.y-=24*exp(-((height-130)/23)**2)*min(1,(v.co.y-15)/30)
                v.co.y-=12*exp(-((height-68)/14)**2)
        obj.data.update()
    ball('Recess',void,(0,43,136),(58,23,47),28)
    for s in [-1,1]:
        start=len(m.parts)
        ball('Gaze',frost,(17*s,66,129),(10,4,4.4),16)
        ball('Glint',glint,(17*s,69,129),(6,2,2.6),12)
        transform(start,(17*s,62,129),32*s,'Y')
        drawn('Tiara',silver,[(0,91,80),(17,88,84),(32,77,89),(46,64,98),(57,43,111)],3.3,False,s)
        drawn('Filigree',honey,[(0,92,78),(18,89,82),(32,78,87),(46,64,95),(56,43,109)],1.2,False,s)
        jewel('Finial',silver,30*s,79,77,5,17,6)
    jewel('Spire',silver,0,86,62,7,22)
    tiara('Tiara',0,91,81,13,22,silver,azure)

def twin():
    global plum,mulberry,velvet,indigo,violet,silver,azure,void,frost
    warden_clips()
    warden_keys('Mist',(0,-10,177),lambda t,a,b:(-5*a+5*b,4*sin(t),6*sin(t),0,0,-6*sin(t)+10*b))
    warden_keys('Cowl',(0,14,167),lambda t,a,b:(4*a-9*b+2*sin(t),-3*sin(t),-12*sin(t)),'Mist')
    warden_keys('Skirt',(0,0,210),lambda t,a,b:(3*sin(t)+9*a,4*sin(2*t),4*sin(t)),'Mist')
    for s in [-1,1]:
        warden_keys('Sleeve'+str(s),(76*s,-14,209),lambda t,a,b:
           (6*s*sin(t)+39*a-14*b,s*(5*sin(t)+27*a-7*b),8*s*sin(t)),'Mist')
        warden_keys('Jewel'+str(s),(181*s,-118,446),lambda t,a,b:
           (-7*s*sin(t)-30*a,s*(5*sin(2*t)-24*a+13*b),0),'Sleeve'+str(s))
    plum=shop.silk('Plum','531749')
    mulberry=dye('Velvet','97466f',.06,.59)
    velvet=dye('Lavender edge','b479a7',.17,.48)
    indigo=shop.silk('Indigo','302655',.56)
    violet=shop.silk('Violet','522968',.52)
    silver=dye('Moon silver','edd9d4',.63,.31)
    azure=dye('Sapphire','1447dd',.26,.22,.23)
    void=dye('Recess','050414',.0,.99)
    frost=dye('Moonflame','4195ff',.04,.27,1.6)
    cloak_face()

    part('Skirt')
    # Mass under the two robes. A soft scallop breaks up the silhouette.
    def billow(x,d,v,q):
        scale=max(0,(v-170)/265)
        seam=abs(sin(q))
        ripple=scale*(.024*sin(q*13)+.048*cos(8*q+4*scale))
        return x*(1+ripple),d*(1+ripple*.4),v-scale**3*(52*seam+9*sin(10*q))
    body('Underskirt',indigo,smooth([(0,0,150,50,55),(0,1,176,83,74),(0,-8,231,92,81),
         (0,-16,282,109,90),(0,-24,326,117,101),(0,-31,361,129,93),(0,-37,408,143,86),
         (0,-42,428,132,69),(0,-42,444,106,51)],3),88,warp=billow)
    for front in [-1,1]:
        for s in [-1,1]:
            def panel(t,f,b=0):
                y=189+(486-108*t**.76-189)*f
                x=t*(22+69*f**1.27)*(1+.085*sin(f*6.5))
                thickness=82+44*sin(f*2.19)-13*f**4-17*t**1.46+6*sin(t*8)*f
                taper=1-(1-t)**1.6*f**12
                d=front*((thickness+b)*taper)-48*f
                return x*s,d,y
            for n,a,off,limit in [('Fold',violet,0,1),('Inner',indigo,6,.829),('Braid',silver,8,.837)]:
                start=.818 if n=='Braid' else 0
                surface(n,a,[[pt(*panel(i/22,start+(limit-start)*j/24,off)) for i in range(23)] for j in range(25)])
            for t in (1,):
                surface('Tabard • join',violet,[[pt(*panel(t,j/24,b)) for j in range(25)] for b in (1,-45)])
            surface('Lining',violet,[[pt(*panel(i/28,1,b)) for i in range(29)] for b in [0,-14,-29,-47,-68,-92]])
            for f,r,mat in [(1,1.4,velvet),(.844,1.5,velvet),(.81,1.5,silver),(.64,1.,honey),(.72,.76,honey)]:
                coil('Embroidered chevron',mat,[panel(i/24,f-.055*sin(i/24*pi),10) for i in range(25)],r,7,False)
            for t in [1,.85]:
                coil('Hem',velvet,[panel(t,j/21,8) for j in range(22)],1.7,7,False)
            for t in [.42,.74]:
                starlet('Star',honey,panel(t,.68-.055*sin(t*pi),13),4.5)
        x,d,v=panel(0,.68,13)
        starlet('Compass',honey,(0,d,v),10.5)
        # A swept lunar crescent, with tapered tips at two o’clock.
        h=316
        d=front*118-21
        moon=sweep('Moon',honey,[(7,d,h-18,.2),(-4,d,h-16,2.4),(-13,d,h-8,4.7),(-13,d,h+6,6),
           (-1,d,h+17,6),(13,d,h+14,4),(20,d,h+3,.18)],5)
        # Project the metalwork onto the waving brocade.
        for v in moon.data.vertices:
            t=.2
            for _ in range(5):
                f=(centre-v.co.z-189)/(297-108*t**.76)
                t=min(1,abs(v.co.x)/((22+69*f**1.27)*(1+.085*sin(f*6.5))))
            v.co.y+=panel(t,f,5.7)[1]-d
        moon.data.update()
        if front==1:
            for edge in [-1,1]:
                surface('Closed hem',violet,[[pt(t*edge*90,d,378+108*(1-t**.73)) for t in [i/32 for i in range(33)]] for d in [-58,-48,-36]])
    suspend(0,-48,484,10,14,azure)
    # Drapes spread outward, trailing behind the floating face.
    for s in [-1,1]:
        part('Sleeve'+str(s))
        n='Jewel'+str(s)
        paths=[
            [(66,72,194),(85,59,176),(108,28,172),(123,0,171),(114,-29,175),(93,-59,170),(56,-64,180)],
            [(72,79,258),(104,55,249),(123,19,230),(129,-36,225),(127,-75,226),(100,-80,232),(73,-80,237)],
            [(77,84,328),(120,60,361),(173,9,356),(202,-34,364),(209,-89,393),(183,-155,452),(97,-125,357)]]
        sampled=[smooth(row,8) for row in paths]
        def curtain(t,f,b=0):
            q=min(6.0,max(0,t*6))
            def pos(row):
                path=sampled[row]
                z=min(len(path)-2,int(q*8))
                return Vector(path[z]).lerp(Vector(path[z+1]),q*8-z)
            a,c,h=[pos(i) for i in range(3)]
            x,d,v=a*(1-f)**2+c*2*f*(1-f)+h*f*f
            x+=b*sin(t*pi)+4*f*sin(4*t*pi+f*2)
            d+=b*cos(t*pi)
            return x*s,d,v
        for a,b,start,end in [(plum,0,0,1),(indigo,2,.761,1),(silver,4,.94,1),(violet,-6,0,1)]:
            surface('Royal sleeve',a,[[pt(*curtain(i/48,start+(end-start)*j/12,b)) for i in range(49)] for j in range(13)])
        for f,a,r in [(.95,silver,1.7),(.76,honey,1.4),(.896,honey,.91),(1,silver,1.75)]:
            coil('Rib',a,[curtain(i/48,f,5) for i in range(49)],r,6,False)
        for t in [.178,.344,.66,.787]:
            starlet('Star',honey,curtain(t,.838,9),7.6)
        for t in [0,1]:
            coil('Sleeve • bound',silver,[curtain(t,j/24,3) for j in range(25)],3.2,7,False)
        for f in [1]:
            surface('Cuff',silver,[[pt(*curtain(i/48,f,b)) for i in range(49)] for b in [-6,3]])
        part(n)
        suspend(*curtain(5/6,1),11,14,azure)
        part('Mist')
        # Cutaway pauldrons.
        for face_dir in [-1,1]:
            top=[(5,80,187),(24,87,180),(58,73,169),(94,49,166),(123,25,162),(137,0,157)]
            low=[(9,84,209),(41,87,202),(61,81,214),(76,74,190),(96,54,191),(137,0,157)]
            lower=[(9,74,213),(41,75,209),(65,76,235),(98,60,242),(119,48,229),(126,0,216)]
            for outline in (low,top,lower):
                drawn('Rim',silver,[(x,d*face_dir,v) for x,d,v in outline],2.8,False,s)
            for mat,a,b in [(indigo,top,low),(violet,low,lower)]:
                surface('Shell',mat,[[pt(s*x,d*face_dir,v) for x,d,v in smooth(p,5)] for p in (a,b)])
            drawn('Scroll',honey,[(61,84*face_dir,214),(68,84*face_dir,193),(86,75*face_dir,186),
                (95,67*face_dir,196),(88,73*face_dir,202),(82,80*face_dir,195)],2.2,False,s)
    jewel('Brooch • setting',indigo,0,80,203,29,37,23)
    tiara('Brooch',0,97,203,31,40,silver,azure)
    for s in [-1,1]:
        for e in [-1,1]:
            drawn('Brooch • ring',silver,[(0,98,163),(31*s,98,203),(0,98,243)] if e>0 else
                [(0,99,169),(25*s,99,203),(0,99,237)],1.6)
            sweep('Cowl knot',plum,[(5,74*e,173,6),(23,71*e,161,7),(48,54*e,153,10),
                (67,29*e,149,8),(76,11*e,148,3)],4,12,s)
            drawn('Wing',silver,[(62,81*e,214),(74,70*e,186),(95,54*e,179),(118,29*e,169),(137,0,157)],2.6,False,s)
    jewel('Temple • back',plum,0,-76,183,67,36,9)
    for s in [-1,1]:
        drawn('Collar',silver,[(0,-108,225),(22,-107,209),(40,-99,190),(61,-76,172),(84,-53,166)],3,False,s)

def brilliant(name,x,d,v,w,h,rim,tones):
    """Cut pavilion, crown and star table, with contrasting triangular faces."""
    colors=[dye(name+' '+str(i),c,.25,.23,emit) for i,(c,emit) in enumerate(tones)]
    outline=[(0,-h),(w,0),(0,h),(-w,0)]
    def at(point,height=0,scale=1.):
        return pt(x+point[0]*scale,d+height,v+point[1]*scale)
    back=[[at(p,f,r) for p in outline] for f,r in [(-w*.42,.55),(-7,.9),(0,1),(4,.97),(7,.88),(8,.77)]]
    m.loft('Setting',rim,back,1.1)
    for r in [.86,1]:
        coil('Inlay',gilt if rim==gold else silver,[(x+a*r,d+6,v+b*r) for a,b in outline],1.05,6)
    def facet(t,p,q,z):
        m.mesh(name,colors[t],(p,q,z),[(0,1,2)])
    for i in range(4):
        a,b=outline[i],outline[(i+1)%4]
        p,q=at(a,6,.81),at(b,6,.81)
        mid=at(((a[0]+b[0])*.5,(a[1]+b[1])*.5),w*.31,.72)
        u,z=at(a,w*.41,.55),at(b,w*.41,.55)
        top=at((0,0),w*.61)
        facet([0,1,0,1][i],p,q,mid)
        facet([2,0,1,2][i],p,mid,u)
        facet([1,2,2,0][i],mid,q,z)
        facet([1,1,0,2][i],mid,z,u)
        facet([2,1,0,3][i],u,z,top)
        pin('Flash',glint,q=tuple((-top.x,top.y,centre-top.z)),p=(-u.x,u.y,centre-u.z),r=.6,k=6)

firestone=(('fa5704',.15),('ff9e00',.23),('ffd317',.32),('fff79d',.56))
violetstone=(('5207bd',.11),('9519e9',.12),('da81ff',.23),('fce4ff',.43))

class TidalModel(Model):
    def occlusion(self,reach):
        if self.name!='eclipse':return super().occlusion(reach)
        # Bake contact shadows per form. The hidden stages occupy the same space.
        parts=self.parts
        shadows={}
        for group in ('Seal','Circuit','Solar'):
            self.parts=[]
            for p in parts:
                k=p.vertex_groups[0].name
                while k!='Root' and k!=group:k=self.parents[k]
                if k==group:self.parts.append(p)
            shade=super().occlusion(reach)
            for p in self.parts:shadows[p.data.as_pointer()]=shade
        self.parts=parts
        return lambda v:shadows[v.id_data.as_pointer()](v)

def engine_rig():
    m.scene.frame_end=151
    for f,n in [(1,'Sealed'),(52,'Circuit'),(103,'Corona')]:m.scene.timeline_markers.new(n,frame=f)
    def spin(n,fn,parent='Root'):
        record=[]
        for start in [1,52,103]:
            for j in range(13):record.append((start+j*4,fn(j*tau/12),(0,0,0)))
        keys(n,(0,0,795),record,parent)
    spin('Seal',lambda t:(3*sin(t),-6*sin(t),7*sin(t)))
    spin('Clock',lambda t:(0,0,13*sin(t)),'Seal')
    spin('Coronet',lambda t:(0,0,-14*sin(t)),'Seal')
    for s in [-1,1]:
        spin('Wing'+str(s),lambda t:(0,s*1.7*(1-cos(t)),0),'Seal')
        spin('Key'+str(s),lambda t:(2*s*sin(t),5*s*sin(2*t),1*s*sin(t)),'Circuit')
    spin('Circuit',lambda t:(2.5*sin(t),0,6*sin(t)))
    spin('Solar',lambda t:(0,-7*sin(t),2*sin(t)))
    spin('Trine',lambda t:(0,120*t/tau+7*sin(t),0),'Solar')
def unseal():
    for k,a,b in [('Seal',1,49),('Circuit',52,100),('Solar',103,151)]:
        bone=m.armature.pose.bones[k]
        ticks={1:.00016,151:.00016,max(1,a-3):.00016,min(151,b+3):.00016,a:1,b:1}
        for frame,value in ticks.items():
            bone.scale=(value,)*3
            bone.keyframe_insert('scale',frame=frame)
    m.scene.frame_set(1)

def star_orb(n,mat,r,c):
    # Concentric blue glaze with suspended gold dust and a rich polar falloff.
    mat=mat.copy()
    mat.name=n+' • glaze'
    sphere=ball(n,mat,(0,0,795),(r,r,r),56)
    nt=mat.node_tree
    mix=nt.nodes.new('ShaderNodeVertexColor')
    mix.layer_name='Dye'
    nt.links.new(mix.outputs['Color'],nt.nodes.get('Principled BSDF').inputs['Base Color'])
    attr=sphere.data.color_attributes.new(name='Dye',type='BYTE_COLOR',domain='POINT')
    rng=random.Random(13)
    for v in sphere.data.vertices:
        x,d,z=v.co/r
        u=(1.6-.46*d+.3*sin(x*6+z*5))*rng.uniform(.8,1.21)
        attr.data[v.index].color=[min(1,u*a) for a in color(c)[:3]]+[1.]
    for i in range(82):
        d=rng.uniform(-1,1)
        ang=rng.uniform(0,tau)
        s=sqrt(1-d*d)
        w=rng.uniform(.22,1.23)*r/125
        x,v=r*s*sin(ang),795+r*s*cos(ang)
        jewel('Stardust',gilt if i%3 else glint,x,r*d,v,w,w*1.3)

def meridian(x,h,r=167):
    return sqrt(max(.1,r*r-x*x-h*h))
def escutcheon(a,b,c):
    part('Seal')
    star_orb('Lapis',a,165,'161852')
    for s in [-1,1]:
        part('Wing'+str(s))
        for i in [1,-1]:
            # Each scroll is contoured directly over the sphere.
            def shell(x,h,z=2):
                return tuple(Vector((x*s,meridian(x,h),h*i)).normalized()*(167+z)+Vector((0,0,795)))
            def strip(a,b,mat):
                surface('Wing',mat,[[pt(*shell((1-t)*x+t*u,(1-t)*h+t*v,2+1.5*sin(pi*t))) for (x,h),(u,v) in zip(smooth(a,4),smooth(b,4))] for t in [j/5 for j in range(6)]])
                for arc in [a,b]:
                    coil('Feather edge',gold,[shell(x,y,4) for x,y in smooth(arc,6)],3.8,8,False)
                    coil('Ridge',honey,[shell(x,y,6.8) for x,y in smooth(arc,6)],1.1,7,False)
            strip([(10,18),(26,68),(61,115),(101,131),(123,109),(135,82)],
                  [(10,18),(33,52),(63,76),(89,85),(116,85),(135,82)],bronze)
            strip([(11,18),(40,57),(71,77),(96,84),(135,82)],
                [(11,18),(49,48),(81,53),(85,64),(135,82)],gold)
            for arc in [
                [(79,54),(98,49),(113,17)],
                [(97,85),(133,71),(147,50),(159,25)],
                [(7,73),(28,125),(71,142),(94,137)]]:
                coil('Arc',gold,[shell(x,y,5) for x,y in smooth(arc,7)],2.6,7,False)
            for j in [-1,1]:
                drawn('Meet',gold,[(0,170*j,795),(0,163*j,795+i*45),(0,132*j,795+i*101),
                  (0,83*j,795+i*144),(0,39*j,795+i*164),(0,0,795+i*169)],3.4)
        for j in [-1,1]:
            # The ornament sweeps back over the flank of the armour.
            path=[(133*s,73,795+j*78),(126*s,8,795+j*109),(116*s,-28,795+j*115),
                (150*s,-60,795+j*52),(133*s,-80,795+j*19)]
            drawn('Bent wing',gold,path,4.4)
            path2=[(116*s,78,795+j*85),(99*s,10,795+j*128),(60*s,-30,795+j*150),
                (111*s,-86,795+j*90),(115*s,-103,795+j*42)]
            drawn('Bent wing',honey,path2,3.5)
            surface('Shoulder',bronze,[[pt(*p) for p in smooth(q,7)] for q in [path,path2]])
    part('Clock')
    lathe('Dial',aged,[(771,164),(775,171),(816,171),(820,166)],k=72)
    for v in [773,818]:
        lathe('Brass rule',honey,[(v-3,166),(v-2,173),(v+2,174),(v+4,167)],k=72)
    for j in range(48):
        a=j*tau/48
        x,d=172*sin(a),172*cos(a)
        pin('Tick',honey,(x,d,783),(x,d,805),2.4,8)
        for y in [783,805]:pin('Serif',gold,((x-4*cos(a)),d+4*sin(a),y),(x+4*cos(a),d-4*sin(a),y),1.3,6)
    for s in [-1,1]:
        k=len(m.parts)
        brilliant('Marker',0,173,795,30,46,gold,(('01105e',.04),('123cbe',.05),('004ae4',.13),('8cb8ff',.2)))
        transform(k,(0,0,795),90*s,'Z')
    part('Seal')
    brilliant('Diamond',0,184,793,55,66,gold,firestone)
    for s in [-1,1]:
        sweep('Seam',c,[(0,169,795+s*35,5),(0,153,795+s*73,3),(0,124,795+s*109,1.9),
           (0,94,795+s*140,.5)],6,8)
    for i in range(8):
        q=i*tau/8
        start=len(m.parts)
        def back(x,y):return (x,-meridian(x,y,169),795+y)
        drawn('Meridian',gold,[back(0,0),back(0,55),back(17,100),back(32,120),back(0,166)],2.85)
        transform(start,(0,0,795),45*i,'Y')
    roundel('Solar dial',gold,(0,-126,795),111,4,64)
    for j in range(16):
        t=j*tau/16
        p=pt(0,-182,795)
        w=84 if j%2==0 else 60
        m.mesh('Sunburst',honey,[p,pt(15*cos(t),-175,795-15*sin(t)),
          pt(-15*cos(t),-175,795+15*sin(t)),pt(w*sin(t),-156,795+w*cos(t)),pt(0,-204,795)],
          [(0,1,3),(0,3,2),(4,3,1),(4,2,3),(0,1,4),(0,4,2)])
    ball('Sun',gold,(0,-191,795),(30,19,30))
    roundel('Sun • bezel',honey,(0,-193,795),31,3)
    # Beneath the engine the two halves end at a shared finial.
    lathe('Keel',gold,[(944,44),(964,49),(968,42),(977,32),(989,18),(1006,.3)])
    jewel('Polar star',honey,0,41,965,22,26)
    jewel('Polar stone',sunstone,0,49,965,11,15,13)
    part('Coronet')
    for v,r in [(649,120),(662,126),(674,136),(680,138)]:
        lathe('Diadem',gold,[(v-5,r-6),(v-1,r+3),(v+3,r+1),(v+5,r-4)],k=64)
    lathe('Crown • seat',bronze,[(643,113),(656,124),(677,132),(682,102)],k=64)
    for j in range(8):
        first=len(m.parts)
        tall=1 if j%4==0 else .72 if j%2 else .47
        h=628-82*tall
        w=22 if j%4==0 else 18
        x,d=0,119
        frame=[(-w,656),(-w,h+40*tall),(-w-8,h+31*tall),(-14,h+19*tall),
           (0,h),(14,h+19*tall),(w+8,h+31*tall),(w,h+40*tall),(w,656)]
        plate('Crenel',gold,[(a,d-18,v) for a,v in frame],29,b=2)
        drawn('Spire • roof',honey,[(a,d+12,v) for a,v in frame[2:7]],3.)
        a=h+41*tall
        path=[(-w*.72,645),(-w*.72,a+16),(0,a),(w*.72,a+16),(w*.72,645)]
        plate('Window',b,[(i,d+11,v) for i,v in path],3,b=.8)
        drawn('Window frame',bronze,[(i,d+14,v) for i,v in path],2.8)
        drawn('Lintel',gold,[(0,d+7,638),(26,d+3,638),(55,d-8,637),(86,d-32,635)],5)
        drawn('Spandrel',honey,[(0,d,618),(23,d-3,616),(50,d-13,626),(76,d-29,623),(90,d-46,600)],3)
        transform(first,(0,0,795),j*45,'Z')

def circuit_orb():
    part('Circuit')
    nebula=dye('Nebula','401378',.42,.24)
    star_orb('Amethyst',nebula,111,'3e1968')
    for i in range(4):
        start=len(m.parts)
        jewel('Point',honey,0,0,687,16,27)
        for s in [-1,1]:
            for rear in [1,-1]:
                drawn('Palm',gold,[(s*x,d*rear,795-h) for x,d,h in [(0,8,112),
                    (11,57,97),(26,82,75),(42,92,52),(77,69,30),(96,54,12),(111,6,0)]],2.)
                drawn('Arch',honey,[(s*x,d*rear,795-h) for x,d,h in [(0,0,112),
                    (17,68,89),(43,72,72),(76,61,51),(91,62,18),(112,6,0)]],2.)
        transform(start,(0,0,795),i*90,'Y')
    brilliant('Heart',0,120,795,80,83,silver,violetstone)
    starlet('North',honey,(0,-117,795),33,4,.28)
    for i in range(4):
        part('Key'+str((-1)**i))
        start=len(m.parts)
        # Curved, slotted keys with clear negative space around the hub.
        def edge(t,h,y=0):
            return (t*(70+h*9),y,795-147-53*h+25*abs(t)**2.28)
        rings=[]
        for j in range(29):
            t=j/14-1
            rings.append([pt(*edge(t,h,y)) for h,y in [(0,-28),(0,28),(.18,34),(.89,34),(1,26),(1,-26),(.89,-34),(.18,-34)]])
        m.loft('Crystal key',lapis,rings,2.2,True)
        for z in (-1,1):
            for h in [0,1]:
                coil('Lip',silver,[edge(j/14-1,h,28*z) for j in range(29)],4,7,False)
            for s in [-1,1]:
                drawn('Ionic',honey,[edge(t*s,h,z*36) for t,h in
                   [(1,.12),(.79,.72),(.69,.71),(.68,.57),(.76,.51)]],1.6)
                drawn('Came',silver,[edge(t*s,h,z*37) for t,h in [(1,.04),(.71,.32),(.37,.49),(0,.5)]],2.2)
            starlet('Aether spark',frost,edge(0,.5,37*z),27)
            starlet('Star',glint,edge(0,.5,39*z),19)
        for s in [-1,1]:
            for h in [0,1]:pin('End cap',silver,edge(s,h,-28),edge(s,h,28),4)
            for z in [-1,1]:pin('Rail',silver,edge(s,0,28*z),edge(s,1,28*z),4)
        starlet('Cross • edge',frost,(0,0,592),22)
        transform(len(m.parts)-1,(0,0,592),90,'X')
        transform(start,(0,0,795),90*i,'Y')

def inner_orb():
    part('Solar')
    star_orb('Obsidian',obsidian,107,'150c20')
    roundel('Equator',gold,(0,0,795),110,5,52)
    for s in [-1,1]:
        roundel('Equator',honey,(0,7*s,795),109,3,56)
        roundel('Arc',gold,(0,63*s,795),88,1.5)
        for j in range(32):
            t=tau*j/32
            x,z=98*sin(t),98*cos(t)
            jewel('Compass',gilt,x,47*s,795+z,1.4,2.7)
        for j in range(16):
            start=len(m.parts)
            sweep('Ray',gold,[(0,119*s,787,2),(0,110*s,766,11),(4,102*s,749,6),
                 (-2,93*s,733,3.1),(1,77*s,717,.36)] if j%2==0 else
              [(0,116*s,775,3),(0,108*s,760,9),(0,87*s,729,.34)],3,8)
            transform(start,(0,0,795),22.5*j,'Y')
        for x in [-85,85]:
            ball('Moon • bed',obsidian,(x,67*s,795),(18,8,17))
            sweep('Crescent',honey,[(x+6,75*s,782,.34),(x-6,75*s,785,2.8),(x-10,75*s,795,4),
                  (x-6,75*s,805,3.7),(x+6,75*s,808,.34)],3,10)
    brilliant('Sun',0,121,795,49,79,gold,firestone)
    ball('Rose',gold,(0,-112,795),(26,16,26))
    roundel('Rose',honey,(0,-128,795),24,2.6)
    part('Trine')
    for i in range(3):
        start=len(m.parts)
        jewel('Prism',opal,0,0,615,28,54,25)
        jewel('Flame',sunstone,0,0,615,24,43,29)
        for j in [1,-1]:
            for s in [1,-1]:
                drawn('Curl',gold,[(0,0,548),(11*s,9*j,571),(31*s,16*j,593),
                   (34*s,14*j,613),(25*s,14*j,614),(20*s,12*j,604),(26*s,12*j,599)],3.5)
                drawn('Mount',honey,[(29*s,13*j,610),(23*s,14*j,639),(0,0,669)],3.8)
        starlet('Polaris',gold,(0,0,547),21)
        jewel('Pole',honey,0,0,547,9,24,10)
        jewel('Setting',gold,0,0,663,9,14,9)
        transform(start,(0,0,795),120*i,'Y')

def eclipse():
    global lapis,obsidian,sunstone,opal,silver,azure,frost
    engine_rig()
    silver=dye('Moon silver','e5e1f6',.65,.27)
    lapis=dye('Starlight','212356',.41,.32)
    azure=dye('Blue enamel','181e59',.33,.36)
    frost=dye('Flare','46d4ff',.01,.26,2.7)
    obsidian=dye('Night basalt','211924',.23,.31)
    sunstone=dye('Star fire','ff8301',.15,.25,1.34)
    opal=dye('Opal','ff9ca5',.36,.23,.5)
    escutcheon(lapis,azure,sunstone)
    circuit_orb()
    inner_orb()

def swivel(n,mat,c,r,thick,k=40):
    x,d,v=c
    points=[]
    for i in range(k):
        for j in range(10):
            rt=r+thick*cos(j*tau/10)
            points.append(pt(x+rt*sin(i*tau/k),d+thick*sin(j*tau/10),v+rt*cos(i*tau/k)))
    m.mesh(n,mat,points,[(10*i+j,10*i+(j+1)%10,10*((i+1)%k)+(j+1)%10,10*((i+1)%k)+j) for i in range(k) for j in range(10)],smooth=True)

def temple_alloy():
    return dye('Patina','4e857e',.62,.48)
def bell_band(n,profile,metal):
    loops=smooth(profile,4)
    obj=lathe(n,metal,loops,k=72)
    tarnish(obj)
    return obj

def abbot():
    warden_clips()
    warden_keys('Pendulum',(0,0,45),lambda t,a,b:(3*sin(t)+27*a-10*b,4*sin(t)-10*b,6*sin(t),0,0,5*sin(t)))
    warden_keys('Visor',(0,85,118),lambda t,a,b:(-7*b+9*a,3*sin(t),-4*sin(t),0,0,-18*b),'Pendulum')
    warden_keys('Clapper',(0,0,246),lambda t,a,b:(16*sin(t)-50*a+45*b,-9*sin(2*t),0),'Pendulum')
    warden_keys('Star',(0,104,243),lambda t,a,b:(0,49*b+8*sin(t),0,0,a*6+b*19,0),'Pendulum')
    alloy=temple_alloy()
    light=dye('Eyefire','2195fc',.1,.23,1.4)
    ivory=dye('Bone','f6dba6',.35,.42)
    part('Pendulum')
    swivel('Loop',gold,(0,0,45),30,8,32)
    lathe('Handle',gold,[(50,8),(56,13),(81,13),(84,32),(87,33),(94,27)])
    bell_band('Bell • bronze',[(86,30),(92,59),(103,76),(122,87),(142,92),
              (190,97),(237,112),(278,144),(312,163),(334,172)],alloy)
    bell_band('Lip',[(280,145),(285,153),(301,161),(319,170),(333,174)],bronze)
    for h,r in [(83,37),(279,146),(328,172)]:
        lathe('Inlay',gold,[(h-5,r-4),(h-3,r+1),(h,r+3),(h+4,r+2),(h+6,r-5)],k=60)
    lathe('Cavity',ink,[(329,165),(333,165),(337,154),(337,16)],k=56)
    lathe('Rim',honey,[(331,166),(332,175),(335,174),(337,160)],k=64)
    for j in range(16):
        t=j*tau/16
        x,d=161*sin(t),161*cos(t)
        ball('Stud',honey,(x,d,303),(11,11,11),12)
        if j%2==1 or j in (4,12):
            first=len(m.parts)
            drawn('Flute',gold,[(0,33,87),(0,67,92),(0,89,119),(0,98,169),
              (0,105,226),(0,129,264),(0,146,279)],4.7)
            for s in [-1,1]:
                sweep('Scroll',gold,[(0,112,231,4),(13,111,242,4.7),(30,108,249,4),
                    (45,109,257,3),(50,113,268,.6)],4,9,s)
            transform(first,(0,0,201),22.5*j,'Z')
    part('Visor')
    body('Mask',gold,[(0,78,84,8,8),(0,78,104,45,14),(0,77,136,68,24),(0,77,145,67,25),
        (0,85,163,50,20),(0,87,176,37,18),(0,99,206,1,2)],24)
    for s in [-1,1]:
        def panel(n,mat,rows):surface(n,mat,[[pt(x*s,d,v) for x,d,v in smooth(path,5)] for path in rows])
        top=[(0,98,88),(21,94,100),(43,87,107),(61,82,121),(65,77,137)]
        a=[(0,119,133),(18,116,129),(37,104,127),(54,96,128),(61,83,137)]
        b=[(0,120,155),(15,117,152),(34,109,149),(52,98,145),(61,83,137)]
        c=[(0,120,200),(10,114,195),(28,107,184),(45,101,168),(61,83,137)]
        panel('Bevor',ivory,[top,[(x,d+4,v+1) for x,d,v in top],a])
        panel('Sight',ink,[a,b])
        panel('Visor',ivory,[b,c])
        for path in (top,a,b,c):drawn('Ridge',honey,path,2.3,False,s)
        for j in range(3):
            x,d=11+j*13,119-6*j
            pin('Air slit',choc,(x*s,d,162-j*3),(x*s,d,184-j*8),2.45,8)
        first=len(m.parts)
        ball('Eye',light,(s*24,115,141),(10,4,5.2))
        ball('Spark',glint,(s*24,118,142),(3,2,2),10)
        transform(first,(s*24,115,142),s*17,'Y')
    pin('Ridge',gold,(0,96,86),(0,119,136),3)
    pin('Ridge',honey,(0,121,155),(0,121,201),1.8)
    part('Star')
    brilliant('Lantern',0,125,241,33,38,gold,(('00b8fb',.25),('46d8ff',.3),('056ac0',.1),('d5ffef',1.15)))
    part('Pendulum')
    ball('Sun',honey,(0,-99,173),(19,12,19))
    for j in range(8):
        q=j*tau/8
        r=60 if j%2==0 else 44
        sweep('Sunbeam',gold,[(t*sin(q),-98-(t*.16 if j==0 else -.06*t),173+t*cos(q),w)
          for t,w in [(18,3),(26,9),(r,.35)]],3,7)
    part('Clapper')
    lathe('Rod',bronze,[(234,6),(331,12),(369,11)],0,0,14)
    ball('Tongue',gold,(0,0,358),(33,33,34),22)

def turret():
    alloy=temple_alloy()
    warden_clips()
    warden_keys('Base',(0,0,718),lambda t,a,b:(0,0,0))
    warden_keys('Gimbal',(0,0,616),lambda t,a,b:(1.1*sin(t)+7*a-16*b,0,3*sin(t)*b),'Base')
    warden_keys('Barrel',(0,0,573),lambda t,a,b:(0,0,0,0,-28*a+6*b,0),'Gimbal')
    warden_keys('Ruby',(0,0,449),lambda t,a,b:(0,0,30*sin(t)-70*a,0,0,-7*a),'Barrel')
    part('Base')
    first=len(m.parts)
    lathe('Plinth',gold,[(729,136),(737,163),(743,166),(776,166),(781,163)],k=8)
    lathe('Slate',dye('Slate','59453c',.18,.58),[(735,150),(743,168),(773,168),(777,161)],k=8)
    for j in range(8):
        q=tau*j/8
        pin('Edge',gold,(165*sin(q),165*cos(q),740),(168*sin(q),168*cos(q),778),4,8)
    transform(first,(0,0,751),22.5,'Z')
    lathe('Table',gold,[(712,121),(718,132),(728,132),(735,121)],k=12)
    bell_band('Bed',[(644,89),(651,93),(691,100),(707,115),(717,117)],alloy)
    lathe('Trim',honey,[(651,85),(654,96),(658,94)],k=48)
    for j in range(4):
        first=len(m.parts)
        for s in [-1,1]:
            sweep('Shoot',gold,[(0,121,728,1),(14,106,699,6),(30,99,691,5),(52,76,686,3),(61,67,672,1)],3,9,s)
        jewel('Seat • fin',gold,0,111,695,7,32)
        transform(first,(0,0,695),90*j,'Z')
    for s in [-1,1]:
        k=len(m.parts)
        plate('Yoke',alloy,[(-92,85,711),(-64,85,684),(-43,85,618),(-43,85,585),
           (-28,85,571),(0,85,567),(28,85,571),(43,85,585),(43,85,631),(52,85,675),(92,85,710)],18,1,4)
        drawn('Binding',gold,[(-94,102,713),(-58,102,682),(-41,102,638),(-41,102,605),
          (-29,102,580),(0,102,567),(29,102,580),(40,102,605),(46,102,659),(61,102,688),(91,102,708)],4.6)
        knob('Pivot',gold,(0,100,608),[(0,42),(4,42),(7,40),(10,32)],28)
        knob('Axle',bronze,(0,110,608),[(0,29),(8,28),(12,24)],18)
        knob('Stud',honey,(0,118,608),[(0,21),(4,20),(7,17),(8,15)],18)
        transform(k,(0,0,601),s*90,'Z')
    pin('Hinge',aged,(-104,0,608),(104,0,608),21,16)
    part('Barrel')
    barrel=knob('Bronze cannon',dye('Cannon','98653f',.46,.51),(0,0,575),[
      (-143,40),(-126,54),(-94,53),(-84,67),(-54,68),(10,63),(96,61),(138,75),(154,79)],50)
    tarnish(barrel)
    for d,w in [(-129,51),(-88,68),(-66,68),(97,66),(140,78)]:
        knob('Breech',gold,(0,d,575),[(-7,w-4),(-5,w),(0,w+1),(5,w),(7,w-4)],38)
    knob('Muzzle',gold,(0,147,575),[(-11,75),(-8,80),(3,82),(7,81),(9,70),(10,56),(6,50)],40)
    knob('Bore',dye('Bore','140b0c',.01,.96),(0,156,575),[(-12,48),(0,54)],36)
    swivel('Lip',honey,(0,156,575),54,2.2,42)
    coil('Star',honey,[((70+6*(-1)**i)*sin(i*tau/40),156,575+(70+6*(-1)**i)*cos(i*tau/40)) for i in range(40)],2.2)
    first=len(m.parts)
    brilliant('Sight',0,143,575,51,56,gold,firestone)
    transform(first,(0,0,575),180,'Z')
    for i in range(6):
        first=len(m.parts)
        drawn('Came',gold,[(0,-134,522),(0,-106,516),(0,-91,508)],2.4)
        drawn('Fillet',honey,[(0,92,512),(0,73,512),(13,41,513),(14,25,514),(0,12,511)],2.2)
        transform(first,(0,0,575),60*i,'Y')
    box('Bracket',gold,(0,0,515),(71,75,14),3.)
    lathe('Foot',bronze,[(474,17),(485,22),(491,33),(511,34)],k=20)
    swivel('Sight',gold,(0,0,449),28,4.4,24)
    for j in [-1,1]:box('Sight • crosshair',honey,(j*28,0,449),(11,16,9),1.75)
    part('Ruby')
    pin('Mount',gold,(0,0,467),(0,0,478),4)
    jewel('Garnet',dye('Lamp','e43306',.23,.2,.32),0,0,449,11,22,12)

def pod():
    warden_clips()
    moss=dye('Rind','70942a',.08,.54)
    stem=dye('Vein','469113',.01,.68)
    lime=dye('Lime','aec733',.07,.61)
    rust=dye('Orange','ef641d',.08,.5)
    sun=dye('Pollen','ffba29',.05,.52)
    sap=dye('Elixir','28fbbe',.02,.21,.71)
    root=dye('Root','85502a',.03,.59)
    warden_keys('Fruit',(0,0,1166),lambda t,a,b:(1.1*sin(t)+2*a-6*b,2*sin(t),3*sin(t),0,0,-8*sin(t)+5*b))
    warden_keys('Stem',(0,9,1008),lambda t,a,b:(3*sin(t)-16*a+24*b,3*sin(t),0),'Fruit')
    warden_keys('Mouth',(0,57,912),lambda t,a,b:(2*sin(2*t)-9*a+12*b,0,8*sin(t),0,-8*b+17*a,0),'Stem')
    warden_keys('Kernel',(0,-97,1062),lambda t,a,b:(0,10*sin(t),0,0,-13*b,0),'Fruit')
    for s in [-1,1]:
        warden_keys('Tendril'+str(s),(78*s,0,1097),lambda t,a,b:
            (3*sin(t),s*(-12*sin(t)-21*a+8*b),0),'Fruit')
    part('Root')
    for i in range(6):
        start=len(m.parts)
        wood('Root',root,[(0,40,1128,13),(-5,69,1162,23),(9,94,1174,19),(24,117,1202,15),
             (34,130,1212,13),(49,139,1207,9),(48,144,1194,6),(40,142,1191,.4)],1,(1,0,0),5,.046)
        transform(start,(0,0,1148),i*60-25,'Z')
    ball('Heart',root,(0,0,1163),(57,51,26),16)
    part('Fruit')
    def scute(x,d,v,q):
        r=1+.055*cos(12*q)
        return x*r,d*r,v
    core=[(993,6),(1001,48),(1020,73),(1061,97),(1103,99),(1140,83),(1165,47),(1179,6)]
    lathe('Rind',moss,smooth(core,4),k=72,warp=scute)
    for i in range(12):
        q=tau*i/12
        if i==6:continue
        sweep('Raised vein',lime if i%2==0 else stem,[(r*sin(q)*1.047,r*cos(q)*1.047,v,w)
               for (v,r),w in zip(core,[.6,4,5,6,6,5,4,.5])],5,10)
    for s in [-1,1]:
        part('Tendril'+str(s))
        wood('Leaf',moss,[(76,2,1143,12),(92,-31,1110,22),(94,-46,1054,19),
             (117,-59,1016,23),(111,-61,987,13),(85,-59,968,.7)],s)
        sweep('Leaf rim',lime,[(94,-31,1089,2),(111,-26,1056,4),
             (121,-34,1018,4),(107,-44,985,4),(85,-59,968,.9)],3,8,s)
        wood('Curl',moss,[(70,26,1140,6),(86,40,1131,19),(103,39,1096,17),
             (128,24,1080,13),(146,12,1089,10),(151,10,1109,8),(141,10,1141,.6)],s)
        sweep('Lip',lime,[(87,56,1126,.8),(98,49,1099,4),(124,39,1084,4),
             (148,20,1095,4),(145,18,1136,.43)],4,8,s)
    part('Kernel')
    body('Seed setting',lime,smooth([(0,-77,998,1,13),(0,-85,1021,32,16),(0,-97,1058,47,18),
        (0,-101,1082,40,12),(0,-98,1111,19,10),(0,-89,1143,.7,2)],3),26)
    body('Weak point',sap,smooth([(0,-94,1007,1,6),(0,-104,1029,27,12),(0,-111,1055,34,13),
         (0,-112,1079,30,10),(0,-106,1091,21,12),(0,-102,1115,.1,6)],4),28)
    for s in [-1,1]:
        drawn('Trace',glint,[(0,-125,1073),(8,-125,1063),(18,-122,1057),(30,-116,1044)],1.,False,s)
        drawn('Trace',glint,[(0,-119,1094),(8,-123,1084),(14,-123,1080),(27,-117,1071)],1.,False,s)
    drawn('Trace',glint,[(0,-106,1018),(0,-125,1048),(0,-124,1084),(0,-108,1112)],1.)
    part('Stem')
    sweep('Neck',moss,[(0,0,1048,41),(0,4,1002,39),(0,19,954,27),(0,41,921,27),
          (0,51,929,31),(0,60,917,20)],5,32,axis=(1,0,0),spiral=.094)
    def tip(x,d,v,q):
        return x,d,v+12*sin(q*7)*max(0,(v-971)/69)
    lathe('Collar',moss,[(945,13),(971,27),(994,46),(1002,54),(1016,76),(1029,81)],0,0,56,tip)
    coil('Neck • edge',lime,[tip(81*sin(q),81*cos(q),1029,q) for q in [j*tau/70 for j in range(70)]],4.2,7)
    for j in range(7):
        q=tau*j/7
        drawn('Stripe',lime,[(r*sin(q),d+r*cos(q),h) for r,d,h in [(81,0,1032),(59,5,1012),
            (27,14,966),(29,27,939),(35,46,927)]],3.3)
    for j in range(7):
        q=j*tau/7
        sweep('Tendril',lime,[(r*sin(q),d+r*cos(q),v,w) for r,d,v,w in
            [(44,0,997,.6),(33,6,974,6),(28,23,952,6),(34,31,938,4),(38,34,934,.4)]],3,8)
    part('Mouth')
    # Five fluted petals roll outward from a dark throat.
    def flower(t,f,depth=0):
        a=tau*t
        cs=cos(5*a)
        d,r,v,tilt,flute=f
        w=r+flute*cs+depth
        v+=30*min(1,max(0,(r-36)/55))
        tilt+=.11
        return pt(w*sin(a),d-w*cos(a)*sin(tilt)+flute*cs*.4,v-w*cos(a)*cos(tilt))
    steps=[(49,29,913,.43,0),(72,38,898,.46,2),(92,45,890,.48,3),(113,57,887,.48,4),
       (134,76,883,.45,7),(144,93,879,.4,12),(144,98,877,.39,15),(135,97,876,.38,17),
       (125,101,878,.38,14),(110,89,882,.42,14),(99,71,888,.45,9),(81,55,897,.47,6),
       (60,42,909,.45,4),(41,35,923,.35,1)]
    blossom=m.loft('Petals',rust,[[flower(i/70,row) for i in range(70)] for row in smooth(steps,4)],smooth=True)
    ball('Hollow',dye('Shadow','210b09',0,1),(0,75,906),(42,7,34),26)
    blush_edge=dye('Petal • vein','ff8b0f',.01,.54)
    for i in range(5):
        a=(i+.5)/5
        coil('Petal • fold',blush_edge,[(-p.x,p.y,centre-p.z) for p in
            [flower(a,row,1.4) for row in smooth(steps[4:9],3)]],1.05,6,False)
    attr=blossom.data.color_attributes.new(name='Dye',type='BYTE_COLOR',domain='POINT')
    palette=['260d05','411006','8a1d08','d83a07','ff660e','ffa419','ffbe32','ff941c','f96c06','dc5805','ba9218','9caa25','899822','6c7c12']
    for i,p in enumerate(blossom.data.vertices):
        t=i//70/4
        j=min(len(palette)-2,int(t))
        a,b=color(palette[j]),color(palette[j+1])
        f=t-j
        attr.data[i].color=[min(1,(a[k]*(1-f)+b[k]*f)*(.88+.115*sin(i*tau/7))) for k in range(3)]+[1]
    nt=rust.node_tree
    source=nt.nodes.new('ShaderNodeVertexColor')
    source.layer_name='Dye'
    nt.links.new(source.outputs['Color'],nt.nodes.get('Principled BSDF').inputs['Base Color'])
    coil('Blossom • rim',sun,[(-p.x,p.y,centre-p.z) for p in [flower(i/100,steps[6],1) for i in range(100)]],2.5)

def retint(a,hexcode):
    a.diffuse_color=color(hexcode)
    a.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value=color(hexcode)

def keeper_head(complexion,elder=False):
    global skin
    retint(skin,complexion)
    first=len(m.parts)
    keeper_face(complexion,elder)
    skin=bpy.data.materials['Skin']
    for obj in m.parts[first:]:
        for vertex in obj.data.vertices:
            # Raise the chin so the high collar and curled fringe can turn.
            z=vertex.co.z
            vertex.co.x*=(.842+.13*max(0,min(1,(centre-z-175)/32))) if elder else 1.01
            vertex.co.z+=16 if elder else 8
            if elder:vertex.co.y=vertex.co.y*.92-6
        obj.data.update()
    part('Chest')
    body('Neck',skin,[(0,7,171,23,26),(0,4,204,28,34),(0,5,237,26,32),(0,7,278,37,46)],30)
    part('Head')

def souwester():
    part('Head')
    # Woolly curls arranged in loose rows and individual ringlets.
    rng=random.Random(16)
    curl0=len(m.parts)
    ball('Black hair',dark,(0,-20,137),(74,73,74),26)
    for layer,(start,radius,v,h) in enumerate([(.86,76,165,16),(.58,75,148,18),(.32,74,127,18),(.13,72,112,15)]):
        for s in [-1,1]:
            for i in range(9):
                q=start+i*(pi-start)/8+rng.uniform(-.076,.076)
                vv=v+rng.uniform(-5,5)+(1-cos(q))*5
                if q<.83:vv-=19
                if q<.22:vv-=3
                x=radius*sin(q)
                d=(93 if q<1.3 else 76)*cos(q)-5
                r=h*rng.uniform(.72,1.05)
                ball('Ringlet',dark if i%2 else hair,(s*x,d,vv),(r,r*1.04,r*1.07),13)
                if i%2:continue
                path=[]
                for j in range(17):
                    a=.25+j*.44
                    off=r*(.95-.62*j/16)
                    u=cos(a)*off
                    path.append((x+u*cos(q)+r*.62*sin(q),d-u*sin(q)+r*.62*cos(q),vv+sin(a)*off,r*(.41-.016*j)))
                sweep('Spiral',hair,path,1,8,s)
    sweep('Brow curl',dark,[(10,85,73,8),(4,89,89,12),(-9,91,98,10),(-9,94,109,7),(1,96,114,5),(8,97,107,2)],4,14)
    for obj in m.parts[curl0:]:
        for vertex in obj.data.vertices:
            x,y,z=vertex.co
            height=centre-z
            tuck=max(0,min(1,(122-height-.17*y)/25))
            if y>58 and abs(x)<55:
                vertex.co.z+=max(0.,height-114)*.77
            size=sqrt((x/70)**2+((y+6)/86)**2)
            if size>1:
                vertex.co.x=x*(1-tuck+tuck/size)
                vertex.co.y=(y+6)*(1-tuck+tuck/size)-6
    # The goggles keep open centers so the irises, lids and glints remain visible.
    for s in [-1,1]:
        x=s*30
        first=len(m.parts)
        roundel('Goggle shadow',aged,(x,91,151),21,3.8)
        roundel('Goggle rim',honey,(x,95,151),20.4,2.9)
        roundel('Turquoise glazing',glaze,(x,94,151),17.8,1.45)
        roundel('Specular line',gilt,(x,97.4,151),20.2,.8)
        box('Hinge',gold,(s*53,92,151),(8,9,11),2)
        transform(first,(x,91,151),s*9,'Z')
        pin('Temple',oak,(s*51,87,151),(s*65,8,149),3)
    sweep('Bridge',honey,[(-9,94,150,3),(0,96,147,3.6),(9,94,150,3)],5,11)
    # Curved oilcloth brim. Top and lining join in a stitched turned edge.
    def point(q,k,offset=0):
        rear=(1-cos(q))*.5
        x=(80+45*k)*sin(q)
        d=-5+(97+k*(39+17*rear))*cos(q)
        v=79+32*rear+k*(-11+116*rear+8*sin(q)**2)+offset
        return x,d,v
    def canopy(n,a,levels):
        rings=[[pt(*point(j*tau/76,k,d)) for j in range(76)] for k,d in levels]
        return m.loft(n,a,rings,smooth=True)
    def band(x,d,v,q):return x,d,v-.166*(d+5)
    profile=[(24,3,4),(29,29,34),(45,54,63),(67,69,82),(80,76,90),(94,80,97),(98,81,98)]
    body('Waxed hat crown',wax,smooth([(0,-5,v,w,h) for v,w,h in profile],4),64,warp=band)
    for j in range(8):
        q=tau*j/8
        sweep('Crown join',thread,[(w*sin(q),-5+h*cos(q),v-.166*h*cos(q),.9) for v,w,h in profile],4,7)
    canopy('Sou’wester',wax,[(-.05,0),(.22,-1),(.65,-1),(1,0),(1.015,2),(1,5),(.5,6),(0,6)])
    coil('Bound brim',wax,[(point(tau*i/80,1,3)) for i in range(80)],3.5)
    coil('Cord seam',thread,[point(tau*i/80,.92,-1.2) for i in range(80)],1.1)
    body('Hat ribbon',indigo,[(0,-5,v,w,h) for v,w,h in [(62,66,78),(64,69,81),(77,77,90),
         (85,80,95),(91,81,97),(93,81,98),(94,80,97)]],64,warp=band)

def radio():
    part('Chest')
    # Side gussets and a rolled leather lip sit behind two slotted buckles.
    box('Walnut field set',leather,(0,-110,368),(134,83,132),14)
    box('Radio case lid',oak,(0,-115,326),(137,82,44),12)
    box('Dial board',saddle,(0,-150,369),(97,10,107),7)
    for s in [-1,1]:
        sweep('Pack strap',saddle,[(66,-92,339,14,9),(73,-62,288,15,9),(73,-13,250,14,9),
              (76,33,261,14,9),(77,57,314,13,8),(76,46,367,12,8),(76,-2,402,12,8),(72,-68,438,12,8),
              (56,-100,410,11,7)],5,12,s)
        box('Leather loop',leather,(s*51,-151,367),(21,14,124),6)
        box('Strap',leather,(s*75,59,321),(22,12,80),5)
        box('Clasp',gold,(s*75,69,322),(30,8,31),4)
        box('Clasp interior',saddle,(s*75,72,322),(22,5,22),2)
        pin('Tongue',honey,(s*75,76,308),(s*75,78,321),1.9)
        for v in (324,411):
            ball('Rivet',gold,(s*51,-158,v),(5,4,5),12)
    knob('Speaker',ink,(0,-158,365),[(-8,31),(1,33),(5,29)])
    roundel('Speaker surround',honey,(0,-166,365),31,3.4)
    for x in range(-24,25,8):
        h=sqrt(30**2-x*x)
        box('Brass grille',gold,(x,-166,365),(3.6,5,h*2),1)
    ball('Tuner',gold,(-32,-160,405),(11,9,11),14)
    lathe('Aerial mount',gold,[(285,6),(288,11),(302,12),(311,12)],-44,-142)
    pin('Antenna',honey,(-44,-142,294),(-48,-179,205),3,12)
    ball('Signal',redlamp,(-48,-179,205),(8,8,8))

def oilskin():
    part('Waist')
    profiles=smooth([(248,30,38),(255,79,58),(281,95,77),(324,91,87),(363,75,74),
                     (393,67,67),(432,82,78),(463,97,87),(530,116,96),(583,127,101),(609,132,102)],4)
    def sizes(v):
        a=min(profiles,key=lambda k:abs(v-k[0]))
        return a[1:]
    def wrap(x,v,add=0):
        w,d=sizes(v)
        return sqrt(max(0,1-(x/w)**2))*d+add
    def hem(obj):
        obj.vertex_groups.new(name='TassetL')
        # Blend on both sides of the placket.
        right=obj.vertex_groups.new(name='TassetR')
        for i,vertex in enumerate(obj.data.vertices):
            u=max(0,min(1,(centre-vertex.co.z-431)/132))
            a=max(0,min(1,(-vertex.co.x+60)/120))
            obj.vertex_groups['Waist'].add([i],1-u,'REPLACE')
            obj.vertex_groups['TassetL'].add([i],u*a,'REPLACE')
            right.add([i],u*(1-a),'REPLACE')
        return obj
    # A flared, double-breasted rain slicker. Shoulder seam follows the chest.
    cut=body('Oilskin',wax,[(0,0,v,w,h) for v,w,h in profiles],48)
    hem(cut)
    def upper(obj):
        main=obj.vertex_groups['Waist']
        other=obj.vertex_groups.new(name='Chest')
        for i,vertex in enumerate(obj.data.vertices):
            t=max(0,min(1,(380-centre+vertex.co.z)/90))
            if t:
                main.add([i],1-t,'REPLACE')
                other.add([i],t,'REPLACE')
    upper(cut)
    hem(body('Rolled hem',wax,[(0,0,v,r,d) for v,r,d in [(591,128,102),(596,131,104),(608,134,105),(616,132,101)]],50))
    hem(coil('Hem seam',thread,[(131*sin(i*tau/52),104*cos(i*tau/52),597) for i in range(52)],1.2))
    def width(v):return 41+.00029*(v-390)**2
    def frontlap():
        rows=[]
        for v,w,d in profiles:
            rows.append([pt(width(v)*u/12,wrap(width(v)*u/12,v,3),v) for u in range(-12,13)])
        return surface('Storm flap',wax,rows)
    upper(hem(frontlap()))
    for s in [-1,1]:
        obj=sweep('Placket welt',thread,[(width(v),wrap(width(v),v,3.8),v,1.1) for v,w,d in profiles],1,7,s)
        upper(hem(obj))
        for v in [334,396,457]:
            x=s*26
            d=wrap(x,v,3.5)
            first=len(m.parts)
            knob('Brass fastening',bronze,(x,d,v),[(-5,11),(2,13),(7,12),(10,7)],18)
            roundel('Burnish',honey,(x,d+6,v),11,1.5,21)
            ball('Stud',gold,(x,d+7,v),(9,5,9))
            for obj in m.parts[first:]:upper(hem(obj))
        # Hip pockets hang tangent to the skirt.
        part('TassetL' if s>0 else 'TassetR')
        first=len(m.parts)
        box('Patch pocket',wax,(s*91,59,516),(66,27,112),10)
        box('Pocket flap',wax,(s*91,73,484),(69,15,45),7)
        sweep('Pocket stitch',thread,[(60,73,485,1.1),(62,73,542,1.1),(66,73,563,1.1),(91,73,568,1.1),
            (116,73,563,1.1),(120,73,543,1.1),(120,73,483,1.1)],5,7,s)
        sweep('Pocket stitch',thread,[(61,81,466,1.1),(64,81,501,1.1),(91,81,504,1.1),(116,81,501,1.1),(120,81,466,1.1)],5,7,s)
        ball('Pocket button',gold,(s*91,82,495),(8,5,9))
        transform(first,(s*91,58,516),s*43,'Z')
        transform(first,(s*91,58,516),s*12,'Y')
        part('Waist')
    part('Chest')
    for s in (-1,1):
        sweep('Teal scarf',teal,[(38*s,-34,220,21),(44*s,10,225,25),(34*s,45,233,22),
              (19*s,69,248,21),(-19*s,76,292,18)],5,14)
        sweep('Turned collar',wax,[(5*s,-58,215,17,28),(45*s,-34,218,17,30),(64*s,18,227,17,27),
            (65*s,39,242,15,26),(44*s,63,256,16,27),(20*s,78,285,11,22)],4,16)
        plate('Lapel',wax,[(34,68,240),(64,76,283),(13,97,310),(-23,96,313)],10,s,3)
        sweep('Lapel welt',thread,[(41,84,262,1),(58,88,283,1),(15,106,303,1),(-22,105,312,1)],4,8,s)
    for s in [-1,1]:
        side='L' if s>0 else 'R'
        part('Upper'+side)
        obj=body('Oilskin sleeve',wax,smooth([(83,0,260,14,22),(91,2,268,26,33),(96,3,295,33,44),
             (111,0,338,34,40),(118,-2,371,32,33),(125,-5,383,34,33),(129,-4,395,33,33),
             (135,0,405,35,34),(142,2,427,36,39),(151,9,460,29,30)],4),25,s=s)
        weight(obj,'Fore'+side,lambda x,d,v:(v-360)/52)
        part('Fore'+side)
        first=len(m.parts)
        body('Turnback',navy,[(156,13,v,r,r*1.07) for v,r in [(442,31),(444,38),(451,39),(487,35),(492,32)]],30,s=s)
        ball('Turnback stud',honey,(s*169,51,463),(7,4,8))
        body('Gauntlet',leather,[(156,13,v,r,r*1.1) for v,r in [(481,23),(501,24),(509,23),(511,25),(517,24)]],22,s=s)
        transform(first,(s*156,13,460),s*22,'Y')
        transform(first,(s*156,13,460),11,'X')
        keeper_hand(s,gloved=True)

def ilex():
    global ochre,navy,indigo,gum,wax,thread,glaze,redlamp
    keeper_rig(escort=True)
    ochre=dye('Ochre','c68c47')
    navy=dye('Pea coat','1e304d',.025,.51)
    indigo=dye('Rubber','172438',.01,.47)
    gum=dye('Gum sole','cf8734')
    wax=dye('Saffron oilcloth','ffb71a',.02,.51)
    thread=dye('Saffron thread','de8513')
    glaze=dye('Lens','6ce4e4',.25,.26)
    redlamp=dye('Radio telltale','ff330c',.08,.21,.26)
    for a,c in [(blush,'c26543'),(lips,'8e321e'),(brow,'24160e'),(ombre,'581e10'),(dark,'1d0f0c'),
                (hair,'281910'),(umber,'301610'),(iris1,'18545a'),(iris2,'3a938f'),(tights,'182033')]:
        retint(a,c)
    keeper_head('c37546')
    souwester()
    for s in [-1,1]:keeper_leg(s,rubber=True)
    oilskin()
    radio()

def regent_rig():
    m.scene.frame_end=66
    m.scene.timeline_markers.new('In the cage',frame=1)
    m.scene.timeline_markers.new('Give thanks',frame=50)
    def link(name,p,parent,fun):
        record=[]
        for f in [1,9,17,25,33,41,49,50,54,58,62,66]:
            a=0 if f<=49 else sin(pi*(f-50)/16)
            pulse=sin((f-1)*tau/48) if f<=49 else 0
            record.append((f,fun(pulse,a),(0,0,0)))
        keys(name,p,record,parent)
    link('Skirt',(0,0,413),'Root',lambda b,a:(0,0,b*.94))
    link('Chest',(0,0,395),'Root',lambda b,a:(b*.8-4*a,b*.6,b*2.2))
    link('Head',(0,0,202),'Chest',lambda b,a:(-1+b*2.1,-b,4*b+6*a))
    for s,tag in [(-1,'R'),(1,'L')]:
        link('Upper'+tag,(s*79,0,270),'Chest',lambda b,a:(14*a+b*2,s*(a*15+1.35*b),0))
        link('Fore'+tag,(s*126,0,397),'Upper'+tag,lambda b,a:(b*1.5+38*a,s*a*4,-s*a*6))
        link('Hand'+tag,(s*172,12,520),'Fore'+tag,lambda b,a:(-15*a,s*a*7,0))
    link('Brooch',(0,69,257),'Chest',lambda b,a:(a*2,0,b*1.45))

def duchess():
    part('Head')
    # Silver hair crest, bun, and the parted side curls.
    ball('Chignon',silk,(0,-92,76),(60,58,60),36)
    ball('Waves',pearl,(0,-41,123),(66,53,65),32)
    for i in range(17):
        q=i*pi/16
        x=61*cos(q);d=-40-45*sin(q)
        sweep('Nape tress',hair if i%2 else copper,[(x*.35,-50,188,4),(x*.83,d*.93,172,10.2),
            (x,d,142,10),(x*.76,d-4,113,11),(x*.58,-80,93,5)],4,11,spiral=.07)
    ball('Crown',silk,(0,-16,77),(68,81,50),38)
    for j in range(28):
        q=tau*j/28
        rows=[]
        for i in range(13):
            r=.1+(pi-.2)*i/12
            v=q+.34*cos(r)
            rows.append((57*cos(v)*sin(r),-92-56*cos(r),75+56*sin(v)*sin(r),2+5.8*sin(r)**.58))
        sweep('Bun locks',hair if j%3 else copper,rows,1,10,spiral=.045)
    for s in [-1,1]:
        # Work outwards from a small central widow's peak.
        for j in range(7):
            root=[(0,67-j*4,90-j*3.5,4),(19+j*1.4,67-3*j,76-j*3,12),
                  (40+j,49-4*j,85-4*j,13),(57,38-j*6,105-j*3,11),
                  (66,9-j*4,110-j*4,13),(59,-32-j*3,104-j*4,12),
                  (49,-67,100-j*6,9),(21,-83,78-j*4,5)]
            sweep('Marcel',hair if j%2 else copper,root,5,14,s,spiral=.052)
        for i in range(4):
            path=[(38,58-i*2,80+4*i,3),(54,41,101+5*i,10),(61,36,113+8*i,14),
                  (66,14,122+11*i,12),(65,-11,116+14*i,13),(57,-43,111+14*i,14),
                  (46,-68,107+13*i,12),(32,-82,89+12*i,7)]
            sweep('Wave',hair if i%2 else copper,path,5,14,s,spiral=.049)
        sweep('Temple',copper,[(48,33,109,7),(55,31,118,5),(55,19,136,3),(52,21,147,.5)],4,10,s)
        ball('Drop pearl',moon,(51*s,0,174),(4,4,6))
    sweep('Coronet',gold,[(-65,-49,97,2),(-67,-4,84,4),(-55,42,68,3.6),(-29,66,58,3), (0,72,64,3),
           (29,66,58,3),(55,42,68,3.6),(67,-4,84,4),(65,-49,97,2)],5,11)
    for j in (-1,0,1):
        sweep('Finial',gilt,[(0,73,72,2),(j*8,74,62,5),(j*18,77,47+abs(j)*4,3),(j*24,73,34+abs(j)*9,.2)],4,11)
    ball('Coronet pearl',moon,(0,78,64),(4,4,5),12)

def lace(n,a,fn,origin,h,scale=1):
    # A raised central stalk, beads and alternating curled acanthus leaves.
    def line(rows,s=1,thick=1):
        path=[]
        for x,y,w in smooth(rows,4):
            p=fn(origin+x*s*scale,h+y*scale)
            path.append((*p,w*scale*thick))
        sweep(n,a,path,1,7)
    line([(0,2,.1),(0,-21,1.4),(0,-55,1.5),(0,-100,.35)])
    line([(0,-83,.5),(0,-95,3.2),(0,-110,.11)])
    for s in [-1,1]:
        line([(0,0,1),(15,0,2.5),(21,-10,3),(16,-17,3),(11,-13,1)],s)
        for dx,y,k in [(0,-3,1.03),(0,-29,.87),(0,-51,.58)]:
            line([(x*k+dx,v*k+y,w*k) for x,v,w in [(0,0,.4),(5,-19,2),(13,-28,4),(16,-33,3.6),(15,-39,.5)]],s)

def nacre_gown():
    part('Skirt')
    profile=smooth([(392,41,35),(415,55,47),(472,86,75),(540,105,89),(629,128,113),
                    (714,152,138),(816,185,158),(884,211,182),(926,235,195),(945,229,193)],4)
    def at(q,v,lift=0):
        for i,(end,w,r) in enumerate(profile[1:]):
            if v<=end:break
        start,z,a=profile[i]
        t=(v-start)/max(.1,end-start)
        W=z*(1-t)+w*t
        H=a*(1-t)+r*t
        d=(v-393)/552
        fold=(1-exp(-(q/.205)**4))*(cos(16*q+.95*d)*.94+.21*sin(28*q-.34))*(3.4+d*11.3)
        return ((W+fold+lift)*sin(q),(H+fold+lift)*cos(q),v+(6*cos(q)+4*cos(4*q))*d)
    def edge(v,lift=0):return [at(tau*(i/128-.5),v,lift) for i in range(128)]
    def fabric(name,mat,rows):
        obj=m.loft(name,mat,[[pt(*p) for p in edge(v,h)] for v,h in rows],smooth=True)
        return obj
    fabric('Pearl satin',pearl,[(v,0) for v,w,d in profile])
    fabric('Sea silk',foam,[(868,1.4),(884,1.45),(904,1.45),(918,1.45),(926,1.6),(934,1.2),(941,1)])
    fabric('Gold welt',honey,[(928,1),(931,2.2),(944,2.5),(946,1)])
    coil('Gilded piping',gilt,edge(934,3),1.8)
    # An uninterrupted strip of embroidery winds around the skirt's folds.
    for i in range(12):
        q=tau*(i/12-.5)
        for s in [-1,1]:
            line=[]
            for dx,v,t in smooth([(0,924,1),(.034,892,4),(.109,869,5),(.129,850,4),(.09,842,3),(.081,853,1)],5):
                line.append((*at(q+s*dx,v,2.7),t))
            sweep('Acanthus',honey,line,1,8)
            line=[]
            for dx,v,t in smooth([(0,918,1),(.085,891,3),(.184,884,5.1),(.216,899,4),(.198,907,2),(.179,901,.15)],4):
                line.append((*at(q+s*dx,v,3.5),t))
            sweep('Shell',honey,line,1,8)
    def panel(q,v,h=9):return at(q*(.18+.2*(v-393)/552),v,h)
    panels=[]
    for v,w,d in profile:panels.append([pt(*panel(i/16,v,9.5)) for i in range(-16,17)])
    surface('Pearlescent flounce',foam,panels)
    for s in [-1,1]:
        sweep('Brocade',honey,[(*panel(s,v,11),5) for v,w,d in profile],1,10)
        sweep('Brocade piping',gilt,[(*panel(.923*s,v,11),1.6) for v,w,d in profile],1,7)
    sweep('Hem',honey,[(*panel(q/20,943,12),5) for q in range(-20,21)],1,11)
    for v,k in [(927,2.2),(722,1.36),(596,.96),(511,.77),(451,.51)]:
        lace('Shells',honey,lambda x,y:panel(x/70,y,13),0,v,k)
    lace('Train motif',honey,lambda x,y:at(pi+x/205,y,4),0,921,1.19)
    for s in [-1,1]:
        part('Root')
        ball('Shoe',leather,(s*30,25,966),(29,66,25),24)
        ball('Stacked sole',choc,(s*30,24,985),(30,65,7),20)
        pin('Leg',saddle,(s*26,5,956),(s*32,0,861),19)

def nacre_tailoring():
    part('Chest')
    rows=smooth([(220,23,31),(243,50,42),(261,78,56),(286,75,67),(312,68,73),(350,53,57),(390,44,45),(414,47,45)],5)
    body('Bodice',pearl,[(0,0,v,w,h) for v,w,h in rows],42)
    body('Belt',aged,[(0,0,v,w,h) for v,w,h in [(382,51,52),(393,51,50),(403,54,52),(412,56,53)]],40)
    for v,w in [(383,53),(410,57)]:
        coil('Belt cord',honey,[(w*sin(q*tau/54),51*cos(q*tau/54),v) for q in range(54)],2.7)
    for i in range(14):
        q=tau*i/14
        coil('Rocaille',gold,[(54*cos(q+.21*cos(tau*j/14)),52*sin(q+.21*cos(tau*j/14)),396+9*sin(tau*j/14)) for j in range(14)],2)
    roundel('Belt clasp',honey,(0,55,397),19,4)
    knob('Clasp rim',gold,(0,55,397),[(-7,18),(4,19),(9,15)])
    ball('Belt pearl',moon,(0,63,397),(16,12,16),21)
    for s in [-1,1]:
        sweep('Sash',foam,[(s*36,57,271,16,7),(s*27,69,308,14,7),(s*13,59,346,12,6),
            (-s*5,46,388,16,6)],6,12)
        sweep('Piping',honey,[(s*53,55,280,3),(s*40,65,311,3),(s*22,56,355,3),(s*15,50,383,3)],5,10)
        sweep('Piping',honey,[(s*24,68,280,3),(s*13,80,311,3),(-s*6,64,355,3),(-s*14,51,383,3)],5,10)
        for j in range(4):
            v=302+21*j
            x=(383-v)*.39
            d=80-.34*(v-304)
            sweep('Stitches',gilt,[(s*x,d,v,1),(s*(x+1),d+2,v-9,3.5),(s*(x+6),d+4,v-16,.5)],3,9)
    def point(q,p):
        # Front edges meet precisely on the cabochon. The back hangs low.
        f=abs(sin(q*.5))**1.1
        r=2.9*sin(q*7+p*.6)+2*cos(11*q-.3*p)
        w=50+96*p**.31+r
        d=59+43*p**.41+r
        h=236+16*(1-f)+p*(95+64*f)
        u=q+(1 if q>0 else -1)*1.36*(1-abs(q/pi))*p**.87
        return w*sin(u),d*cos(u),h
    span=[-pi+tau*i/98 for i in range(99) if i!=49]
    for a in [span[:49],span[49:]]:
        surface('Half mantle',wine,[[pt(*point(q,j/21)) for q in a] for j in range(22)])
        edge=[point(q,1) for q in a]
        coil('Capelet braid',honey,edge,3.5,10,False)
        q=a[0] if a[0]>0 else a[-1]
        coil('Braid',gold,[point(q,j/22) for j in range(23)],2.9,9,False)
    # Open swept collar in mulberry silk.
    def high(q,p):
        f=1-max(0,cos(q))**2
        r=45+20*p*p
        return r*sin(q),r*cos(q)+9,252-12*f-p*(8+34*f)
    a=[pi*j/42 for j in range(-42,43)]
    body('Shoulder yoke',wine,[(0,0,v,w,h) for v,w,h in [(225,39,47),(230,45,52),(242,64,64),(262,86,72),(278,88,71)]],52)
    surface('High collar',wine,[[pt(*high(q,j/12)) for q in a] for j in range(13)])
    coil('Collar piping',gold,[high(q,1) for q in a],2.4)
    part('Brooch')
    knob('Buckle',gold,(0,80,258),[(-26,8),(-8,14),(2,14),(6,10)],28)
    ball('Cape pearl',moon,(0,88,258),(11,9,11),19)
    for s in [-1,1]:
        sweep('Coronet',honey,[(12,82,258,2.2),(19,80,259,3),(26,76,254,4),(34,73,253,.4)],4,10,s)
    for s in [-1,1]:
        tag='L' if s>0 else 'R'
        part('Upper'+tag)
        obj=body('Velvet sleeve',wine,smooth([(72,-2,266,17,23),(77,1,283,22,30),(96,1,329,25,30),
            (123,1,379,22,26),(126,1,394,24,27),(137,4,414,28,29),(147,7,439,24,26),
            (159,10,479,21,24),(172,12,520,18,21)],4),24,s=s)
        weight(obj,'Fore'+tag,lambda x,d,v:(v-364)/57)
        part('Fore'+tag)
        first=len(m.parts)
        lathe('Cuff',gold,[(505,19),(507,22),(513,22),(516,21),(517,18)],s*171,12)
        transform(first,(s*171,12,511),s*18,'Y')
        lace('Sprig',honey,lambda x,y:(s*(167+x+.34*(y-503)),33,y),0,498,.72)
        first=len(m.parts)
        keeper_hand(s,bare=True)
        for obj in m.parts[first:]:
            for v in obj.data.vertices:
                v.co.x=-s*171+(v.co.x+s*171)*.8
                v.co.y=v.co.y*.78-3
                v.co.z-=10
            obj.data.update()

def nacre():
    global wine,foam,moon,ochre
    regent_rig()
    wine=dye('Mulberry velvet','66112b',.02,.64)
    moon=dye('Pearl','fff0e6',.3,.24)
    foam=dye('Sea silk','79b5ad',.08,.41)
    ochre=dye('Age lines','c58761')
    for a,c in [(blush,'b56949'),(lips,'8e4432'),(brow,'684232'),(ombre,'703d2b'),(dark,'32221e'),
                (hair,'d5bbb1'),(copper,'f6e4d7'),(pearl,'ead3ca'),(silk,'e6d1bc'),
                (umber,'746350'),(iris1,'31552f'),(iris2,'95ad55')]:
        retint(a,c)
    keeper_head('e1a676',True)
    duchess()
    nacre_gown()
    nacre_tailoring()

def carriage_rig():
    m.scene.frame_end=66
    m.scene.timeline_markers.new('Hydrostat',frame=1)
    m.scene.timeline_markers.new('Rail',frame=50)
    # One revolution over sixteen frames. The wheel spoke count avoids a
    # stationary strobe when the software renderer samples every other key.
    clock=[1,9,17,25,33,41,49]+list(range(50,67))
    def bone(n,p,fn,parent='Root'):
        data=[]
        for f in clock:
            a=0 if f<50 else (f-50)/16
            u=(f-1)/48 if f<50 else a
            angles,loc=fn(a,u)
            data.append((f,angles,loc))
        keys(n,p,data,parent)
    for s in [-1,1]:
        bone('Axle'+str(s),(0,s*166,652),lambda a,u:((-360*a,0,0),(0,0,0)))
    bone('Bed',(0,0,540),lambda a,u:((.65*sin(a*tau),.37*sin(2*a*tau),0),(0,0,-3*abs(sin(tau*a)))))
    bone('Hydrostat',(140,146,104),lambda a,u:((9*sin(tau*u)+3.21*sin(tau*u*3),10.72*sin(tau*u)+3.83*sin(tau*u*3),0),(0,0,0)),'Bed')
    bone('Supply',(213,172,364),lambda a,u:((4*sin(tau*u)+46*sin(a*tau),0,0),(0,0,0)),'Bed')
    bone('Front hitch',(0,344,596),lambda a,u:((sin(tau*u)*4,0,0),(0,9*sin(tau*a),0)),'Bed')

def spoke_wheel(s,d):
    # Turn each profile about the axle into its wheel.
    part('Axle'+str(d))
    c=(148*s,166*d,652)
    x,y,v=c
    def ring(n,a,r,w,h):
        profile=[(r-w,-h+3),(r-w+4,-h),(r+w-4,-h),(r+w,-h+3),(r+w,h-3),
                 (r+w-4,h),(r-w+4,h),(r-w,h-3),(r-w,-h+3)]
        rows=[]
        for rad,l in profile:rows.append([pt(x+l,y+rad*cos(tau*i/44),v+rad*sin(tau*i/44)) for i in range(44)])
        m.mesh(n,a,[p for row in rows for p in row],
            [(j*44+i,j*44+(i+1)%44,(j+1)*44+(i+1)%44,(j+1)*44+i) for i in range(44) for j in range(len(rows)-1)],smooth=True)
    ring('Steel rim',railsteel,90,12,25)
    ring('Iron bead',pewter,84,4,26)
    ring('Copper rim',burnt,76,7,24)
    for a in range(7):
        q=tau*a/7
        pin('Pressed spoke',burnt,(x+6*s,y,v),(x+6*s,y+78*cos(q),v+78*sin(q)),11,12)
        ball('Wheel rivet',honey,(x+17*s,y+70*cos(q),v+70*sin(q)),(3,4,4),9)
    pin('Iron hub',aged,(x-36*s,y,v),(x+21*s,y,v),28,28)
    pin('Brass hub',gold,(x+21*s,y,v),(x+30*s,y,v),26,24)
    pin('Nut',honey,(x+30*s,y,v),(x+43*s,y,v),16,8)
    ball('Gilded boss',gilt,(x+43*s,y,v),(3,10,10),16)

def handwheel(n,mat,x,y,v,r,h,w):
    # Tangents at the sides of this ring are vertical, so the normal must
    # stay fixed on the axle throughout the profile.
    points=[]
    for j in range(48):
        a=tau*j/48
        for i in range(14):
            q=tau*i/14
            points.append(pt(x+w*sin(q),y+(r+w*cos(q))*sin(a),v+(h+w*cos(q))*cos(a)))
    m.mesh(n,mat,points,[(j*14+i,j*14+(i+1)%14,(j+1)%48*14+(i+1)%14,(j+1)%48*14+i)
                          for j in range(48) for i in range(14)],smooth=True)

def bogie():
    for s in [-1,1]:
        spoke_wheel(s,-1)
        spoke_wheel(s,1)
        part('Axle'+str(s))
        pin('Axle',railsteel,(-180,s*166,652),(180,s*166,652),20,24)
        pin('Spindle',aged,(-122,s*166,652),(122,s*166,652),23,24)
    part('Bed')
    box('Gunner metal',iron,(0,0,590),(218,627,84),13)
    for s in [-1,1]:
        sill=[(-312,545),(312,545),(312,635)]
        for y in [166,-166]:
            sill.extend((y+109*cos(q),652-109*sin(q)) for q in [(.07+.86*i/24)*pi for i in range(25)])
        sill.append((-312,635))
        m.loft('Wheel house',iron,[[pt(x*s,y,v) for y,v in sill] for x in (103,177)])
        for d in [-1,1]:
            # Keep the concave wheel opening distinct from its bracing.
            sweep('Wheel arch',bronze,[(177*s,d*166+109*cos(q),652-109*sin(q),4)
                for q in [pi*(.08+.84*i/16) for i in range(17)]],2,9)
    box('Scotia',aged,(0,0,546),(425,636,21),6)
    box('Brass deck',gold,(0,0,537),(442,650,30),7)
    box('Pencil bead',honey,(0,0,526),(439,646,9),4)
    box('Radial crossmember',iron,(0,0,620),(195,596,56),8)
    for s in [-1,1]:
        box('Web',iron,(183*s,0,598),(46,134,98),5)
        box('Bearings',aged,(80*s,0,639),(38,514,78),7)
        for d in [-1,1]:
            ball('Bearing bolt',gold,(80*s,257*d,646),(13,6,13),16)
            # Ladder gusset and cast corner irons, cut to the wheel arches.
            plate('Corner',gold,[(94,307*d,553),(165,307*d,553),(166,307*d,562),
                (142,307*d,570),(125,307*d,583),(113,307*d,605),(92,307*d,605)],12*d,s,3.2)
            for a,b in [(107,567),(103,590)]:
                ball('Rivet',honey,(s*a,320*d,b),(8,6,8),14)
            path=[(s*184,d*235,551),(s*184,d*300,551),(s*184,d*300,606),(s*184,d*282,606),
                  (s*184,d*267,579),(s*184,d*245,562)]
            m.loft('End plate',gold,[[pt(x+i*s,y,v) for x,y,v in path] for i in (0,31)],3)
            for a,b in [(282,567),(288,592)]:
                ball('Bolt',honey,(216*s,a*d,b),(6,7,7),12)
            box('Wheel stop',aged,(151*s,285*d,600),(68,31,90),6)
        path=[(-105,551),(105,551),(73,573),(51,603),(-51,603),(-73,573)]
        m.loft('Keeper',bronze,[[pt(x*s,d,v) for d,v in path] for x in (196,214)],4)
        sweep('Cable rim',honey,[(215*s,d,v,6) for d,v in [(-102,552),(-78,567),(-54,592),(0,594),(54,592),(78,567),(102,552)]])
        for d in [-1,1]:
            box('Bearing bracket',iron,(188*s,277*d,590),(31,43,72),4)
            ball('Rivet',gilt,(219*s,45*d,589),(7,8,8),14)
            ball('Rivet',gold,(202*s,44*d,630),(12,12,12),14)
    knob('Tow post',aged,(0,304,596),[(0,43),(9,43),(18,39),(33,38),(39,33)])
    knob('Cleat',gold,(0,323,596),[(0,32),(9,39),(16,40),(20,39),(23,31),(46,27),(55,24)])
    for s in [-1,1]:
        sweep('Latch jaw',gold,[(19*s,325,566,11),(44*s,327,566,12),(59*s,326,578,12),(59*s,326,606,12),(43*s,326,620,12),(26*s,326,620,10)],4,12)
    roundel('Stop ring',honey,(0,340,596),35,4)
    part('Front hitch')
    handwheel('Shackle',gold,0,400,596,32,43,13)
    pin('Pivot',bronze,(-26,378,596),(26,378,596),19,16)
    part('Bed')
    # Enamel wind rose on the rear crossbar.
    lapis=dye('Lapis lazuli','0d3e70',.45,.31)
    knob('Backplate',aged,(0,-319,535),[(-36,85),(-31,91),(-22,92),(5,90)])
    roundel('Beaded edge',honey,(0,-354,535),82,8)
    roundel('Cast relief',gold,(0,-345,535),91,4)
    knob('Cloisonne',lapis,(0,-358,535),[(-4,72),(0,78),(9,78)])
    for i in range(8):
        a=i*pi/4
        k=56 if i%2 else 69
        path=[pt(r*sin(q+a),-364,535+r*cos(q+a)) for q,r in [(-pi/8,29),(0,k),(pi/8,29)]]
        m.mesh('Compass',honey if i%2 else gold,[pt(0,-384,535),*path,pt(0,-361,535)],
               [(0,1,2),(0,2,3),(0,3,4),(0,4,1),(4,1,2),(4,2,3)])
    for s in [-1,1]:
        curl=[(71,489,4),(98,521,9),(148,548,13),(164,574,11),(157,590,11),(139,589,8),(135,579,5),(143,571,2)]
        sweep('Acroterion',gold,[(x,-333,v,r) for x,v,r in curl],5,12,s)
        sweep('Trail',honey,[(x,-342,v,r*.25) for x,v,r in curl],5,10,s)

def reservoir():
    blue=dye('Sea water','10dace',.08,.17)
    # Baked refracted light. Use a shared vertex palette in both renders.
    rows=[(329+166*sin(q),173*cos(q)) for q in [(i/76-.5)*pi for i in range(1,76)]]
    obj=lathe('Thermosphere',blue,rows,0,0,124)
    pigment=blue.node_tree.nodes.new('ShaderNodeVertexColor')
    pigment.layer_name='Dye'
    blue.node_tree.links.new(pigment.outputs['Color'],blue.node_tree.nodes.get('Principled BSDF').inputs['Base Color'])
    paint=obj.data.color_attributes.new(name='Dye',type='BYTE_COLOR',domain='POINT')
    for i,vert in enumerate(obj.data.vertices):
        x,d,v=vert.co
        a=atan2(x,d)
        b=(v-centre+329)/166
        t=cos(4*a+.38)*.44+.58
        r=sqrt((t-1)**2+(b-.03)**2)
        q=sin(17*a+9*b+2.8*cos(7*b+2*a))+.72*cos(21*a-14*b+1.2*cos(12*a-15*b))
        w=.5+.5*cos(41*r+q*1.5+sin(5*a+2*b))
        power=max(0,min(1,.19+t*.43+.40*cos(b*2.7)+.06*q-.32*r))
        prismatic=pow(w,3)*.38*power+pow(max(0,cos(18*a+24*b+q)),6)*.08
        paint.data[i].color=[(.005+.038*power+prismatic*.12)*.5,.16+.68*power+prismatic,.17+.55*power+prismatic*.76,1]
    glass=blue.node_tree.nodes.get('Principled BSDF')
    blue.node_tree.links.new(pigment.outputs['Color'],glass.inputs['Emission Color'])
    glass.inputs['Emission Strength'].default_value=.48
    # Forge the two latitude hoops and four meridians to the curved surface.
    def r(v):return 173*sqrt(max(0,1-((v-329)/166)**2))
    for v in [264,369]:
        for mat,w,h in [(aged,21,4),(gold,18,9)]:
            lathe('Bellyband',mat,[(v+j,r(v+j)+h) for j in (-w,-w+3,0,w-3,w)],k=66)
        for j in [-16,16]:
            lathe('Fillet',honey,[(v+j+dz,r(v+j+dz)+10) for dz in (-2,2)],k=66)
    for i in range(4):
        q=i*pi/2
        rows=[]
        for v in range(173,483,6):
            rows.append([pt((r(v)+h)*sin(q)+w*cos(q),(r(v)+h)*cos(q)-w*sin(q),v)
                         for w,h in [(-19,-4),(-19,2),(-16,7),(16,7),(19,2),(19,-4)]])
        m.loft('Meridian',gold,rows,smooth=True)
        for j in [-16,16]:
            sweep('Meridian trim',honey,[((r(v)+7)*sin(q)+j*cos(q),(r(v)+7)*cos(q)-j*sin(q),v,1.65) for v in range(178,485,12)],2,8)
        for v in [264,369]:
            d=r(v)+11
            ball('Rose stud',aged,(d*sin(q),d*cos(q),v),(14,14,14))
            ball('Boss',honey,((d+4)*sin(q),(d+4)*cos(q),v),(11,11,11))
    for n,mat,path in [
        ('Slipper',aged,[(478,96),(486,108),(505,107),(518,114),(525,114)]),
        ('Flash',gold,[(470,97),(473,106),(476,111),(497,111),(503,105)]),
        ('Bead',honey,[(474,109),(476,112),(481,111)]),
        ('Neck',aged,[(123,56),(138,61),(170,62),(190,91)]),
        ('Flange',gold,[(162,72),(167,83),(181,86),(185,96),(191,98),(194,90)]),
        ('Throat',bronze,[(133,55),(138,59),(171,59)]),
        ('Hoop',honey,[(181,86),(185,96),(189,96)]),
        ('Cowl',gold,[(102,10),(104,28),(107,40),(117,52),(124,62),(139,62),(142,57)]),
        ('Rim',honey,[(120,58),(123,64),(137,64),(139,62)]),
        ('Button',bronze,[(84,11),(98,12),(106,16)])]:
        lathe(n,mat,path,k=52)
    ball('Tap',gold,(0,0,82),(19,19,15),22)
    for v,radius in [(152,58),(511,106),(174,80)]:
        for i in range(12):
            a=i*tau/12
            ball('Rivet',gold if v==174 else honey,(sin(a)*radius,cos(a)*radius,v),(8,8,8),14)

def hydraulics():
    # Route the riser along the port side of the pressure vessel.
    sweep('Supply tube',burnt,[(-146,-269,526,14),(-146,-269,433,14),(-146,-269,383,14),(-146,-254,357,14),
        (-149,-221,355,14),(-149,-158,352,14)],5,16)
    sweep('Boiler feed',burnt,[(-149,-180,409,20),(-149,-180,352,20),(-149,-181,226,20),(-149,-176,193,20),
        (-140,-155,174,20),(-99,-103,170,20),(-37,-37,170,20)],6,20)
    for r in [(-146,-269,413,21),(-146,-269,502,21),(-149,-181,315,25),(-149,-181,246,27)]:
        x,d,v,w=r
        lathe('Tube stricture',gold,[(v-9,w-3),(v-7,w),(v+7,w),(v+9,w-3)],x,d,k=23)
    for a,b in [((-126,-138,170),(-110,-119,170)),((-149,-237,355),(-149,-218,355))]:
        pin('Collar',gold,a,b,25,24)
    for mat,path in [
        (bronze,[(386,39),(401,53),(509,53),(518,40),(527,38)]),
        (gold,[(382,19),(385,31),(396,48),(405,54),(410,59),(427,59),(433,52)]),
        (honey,[(408,57),(411,60),(414,60)]),
        (gold,[(492,51),(495,57),(510,57),(517,47)]),
        (aged,[(516,50),(518,55),(524,55)])]:
        lathe('Glass jacket',mat,path,-149,-180,36)
    for j in range(12):
        q=j*tau/12
        for a,w,height,r in [(aged,11,29,53),(brine,8.5,26,57.7)]:
            x=-149+sin(q)*r
            d=-180+cos(q)*r
            sweep('Cooling fin',a,[(x,d,v,w*l) for v,l in [(462-height,.05),(467-height,.86),(475-height,1),(449+height,1),(457+height,.86),(462+height,.05)]],2,12)
        for v in [420,503]:
            ball('Grommet',honey,(-149+sin(q)*56,-180+cos(q)*56,v),(4,4,4),9)
    # The pressure gauge reads from the front with a dark needle and brass pivot.
    sweep('Gauge',bronze,[(97,36,234,12),(129,95,216,13),(140,110,197,13),(140,111,171,13),(140,111,127,13)],5,18)
    lathe('Gauge trim',gold,[(163,13),(165,20),(179,20),(182,15)],140,111,23)
    first=len(m.parts)
    knob('Gauge body',bronze,(140,111,104),[(-14,48),(-11,55),(-7,59),(21,59),(28,54),(29,46)],44)
    roundel('Gauge trim',honey,(140,139,104),52,6)
    roundel('Hairline',aged,(140,139,104),45,2)
    knob('Dial',silk,(140,140,104),[(-4,46),(1,45)],40)
    for i in range(33):
        q=-pi*.76+i*pi*1.52/32
        k=30 if not i%4 else 36
        pin('Graduation',rouge if i>28 else dark,(140+k*sin(q),142,104-k*cos(q)),
            (140+40*sin(q),142,104-40*cos(q)),1 if i%4 else 1.9,7)
    roundel('Dial maker',aged,(140,142,129),4,1,12)
    part('Hydrostat')
    plate('Pointer',iron,[(111,145,130),(136,145,101),(154,145,85),(150,145,83),(167,145,77),
                          (162,145,94),(160,145,90),(143,145,108)],2.8)
    knob('Pivot',dark,(140,146,104),[(0,8),(3,8),(7,5)],19)
    ball('Pin',honey,(140,153,104),(5,2,5),12)
    transform(first,(140,146,104),-40,'Z')
    part('Bed')
    sweep('Return line',burnt,[(34,86,501,15),(84,156,488,15),(146,190,484,16),
        (163,194,491,16),(166,194,523,17)],5,16)
    sweep('Return elbow',bronze,[(129,109,365,17),(155,165,364,17),(168,172,364,17),
        (168,172,418,17),(168,172,468,17),(152,186,484,17)],4,18)
    pin('Valve',gold,(116,172,364),(208,172,364),25,24)
    pin('Cap',bronze,(150,172,364),(178,172,364),31,24)
    for v in [414,454]:
        lathe('Coupling',gold,[(v-7,18),(v-4,22),(v+6,22),(v+9,18)],168,172,19)
    part('Supply')
    handwheel('Cutoff',rouge,213,172,364,41,41,9)
    for i in range(6):
        q=tau*i/6
        pin('Arm',rouge,(213,172,364),(213,172+40*cos(q),364+40*sin(q)),5,9)
    pin('Flange',rouge,(201,172,364),(223,172,364),16,17)
    pin('Bolt',honey,(219,172,364),(230,172,364),10,8)
    part('Bed')

def sidelights(s):
    x,d=181*s,283
    start=len(m.parts)
    bulb=dye('Gaslight','ffb82a',.02,.16,1.4)
    core=dye('Lamp core','fff4ba',.01,.18,2.8)
    for mat,path in [(bronze,[(481,27),(500,23),(509,18),(518,28),(524,28)]),
       (gold,[(491,24),(494,33),(499,34),(504,29)]),
       (aged,[(433,38),(437,42),(446,42),(449,36)]),
       (gold,[(402,6),(405,17),(414,30),(428,37),(434,39),(438,38)]),
       (honey,[(431,37),(433,43),(440,43),(441,38)])]:
        lathe('Lantern',mat,path,x,d,26)
    ball('Finial',gold,(x,d,397),(11,11,11),16)
    lathe('Glass',bulb,[(437,29),(445,31),(464,32),(483,31),(495,27)],x,d,25)
    for i in range(6):
        q=tau*i/6+pi/6
        pin('Wires',bronze,(x+sin(q)*34,d+cos(q)*34,435),(x+sin(q)*33,d+cos(q)*33,495),3.3,9)
    ball('Light',core,(x,d+31,467),(9,3,19),16)

    for obj in m.parts[start:]:
        for v in obj.data.vertices:
            v.co.z=centre-524+(v.co.z-centre+524)*1.08
            v.co.x=-x+(v.co.x+x)*.91
        obj.data.update()

def cart():
    global burnt,railsteel,iron,rouge,brine,pewter
    pewter=dye('Polished edge','dba583',.6,.31)
    carriage_rig()
    railsteel=dye('Pitted steel','81737d',.59,.34)
    iron=dye('Smoked iron','4b3734',.45,.41)
    burnt=dye('Red bronze • oxide','dc6c43',.5,.34)
    rouge=dye('Emergency red','be230e',.33,.4)
    brine=dye('Sea glass','02aba3',.14,.32,.14)
    bogie()
    reservoir()
    hydraulics()
    for s in [-1,1]:sidelights(s)

def proof():
    scene=m.scene
    cam=scene.camera
    scene.render.resolution_x=512 if name in ('sera','ilex','nacre') else 682
    scene.render.resolution_y=1024 if name in ('sera','ilex','nacre') else 682
    scene.render.use_persistent_data=True
    scene.cycles.samples=16
    scene.render.film_transparent=False
    scene.world.use_nodes=True
    scene.world.node_tree.nodes.get('Background').inputs[0].default_value=(.22,.19,.17,1)
    # A paper-white elevation sheet without changing the metal reflections.
    nt=scene.world.node_tree
    bg=nt.nodes.get('Background')
    path=nt.nodes.new('ShaderNodeLightPath')
    mix=nt.nodes.new('ShaderNodeMixRGB')
    mix.inputs[1].default_value=bg.inputs[0].default_value
    mix.inputs[2].default_value=(2.4,2.04,1.74,1)
    nt.links.new(path.outputs['Is Camera Ray'],mix.inputs[0])
    nt.links.new(mix.outputs[0],bg.inputs[0])
    scene.view_settings.exposure=-.14
    views=[('front',0),('profile',pi/2),('back',pi),('shield',-pi/2)]
    height=0
    if '--head' in args:
        height=centre-145
        cam.data.ortho_scale=262
        scene.render.resolution_y=512
        views=[('face',0),('quarter',.75),('side',pi/2),('hair',pi)]
    if '--chest' in args:
        height=centre-240
        cam.data.ortho_scale=510
        scene.render.resolution_y=712
        scene.render.resolution_x=473
        views=[('chest',0),('three',-.76),('belt',pi/2),('braid',pi)]
    if '--poses' in args:
        cam.data.ortho_scale=span*1.15
        scene.render.resolution_x=722
        views=[(str(i),a) for i,a in [(50,.55),(54,1.48),(58,-.17),(62,2.98),(80,-.2),(83,1.45),(91,-.25),(101,1.49)]]
        if '--action' in args:
            views=[(str(i),a) for i,a in [(52,-2.93),(56,-.2),(74,0),(87,.43),(89,-.72),(92,1.3),(94,.88),(100,-.5)]]
    if '--walk' in args:
        cam.data.ortho_scale=span*1.12
        scene.render.resolution_x=658
        views=[(str(i),a) for i,a in [(50,1.6),(54,.9),(56,1.6),(58,1.5),(62,-.7),(64,-1.56),(12,-.78),(18,.9)]]
    if '--salute' in args:
        if name=='nacre':scene.render.resolution_x=645
        if name=='cart':cam.data.ortho_scale=940
        views=[('front',0),('profile',pi/2),('back',pi),('58',.08),('56',-.73),('54',2.71)]
    if '--cast' in args:
        cam.data.ortho_scale=span*1.27
        views=[(str(i),a) for i,a in [(13,1.13),(27,-.6),(54,.02),(58,1.45),(59,-.07),(72,.7),(75,.0),(76,-1.46)]]
    if '--gallop' in args:
        cam.data.ortho_scale=span*1.56
        views=[(str(i),a) for i,a in [(50,1.6),(54,.9),(56,1.6),(58,1.5),(62,-.7),(64,-1.56),(67,1.5),(83,.37)]]
    if name=='eclipse':
        views=[(str(f)+'_'+v,q) for f in [1,52,103] for v,q in views[:3]]
    for view,q in views:
        if name=='eclipse':scene.frame_set(int(view.split('_')[0]))
        if view.isdigit():scene.frame_set(int(view))
        v=Vector((sin(q),cos(q),.43 if '--gallop' in args and q<1.4 else 0)).normalized()
        cam.location=v*span*2+Vector((0,0,height))
        cam.rotation_euler=(-v).to_track_quat('-Z','Y').to_euler()
        scene.render.filepath=str(BUILD/(name+'-'+view+'.png'))
        bpy.ops.render.render(write_still=True)

books={'ilex':(512,1024,'radio keeper'),'nacre':(512,1040,'former keeper'),'cart':(402,860,'cooling cart'),
       'sera':(512,1024,'beacon keeper'),'diver':(215,464,'bell diver'),'hart':(722,610,'root hart'),
       'weaver':(382,789,'glass weaver'),'twin':(266,552,'stellar regent'),'eclipse':(795,554,'eclipse engine'),
       'abbot':(201,413,'abbey sentinel'),'turret':(601,395,'sun cannon'),'pod':(1016,455,'seed mortar')}
for name in (s for s in args if s in books):
    centre,span,title=books[name]
    m=TidalModel(name)
    shop.m=m;shop.centre=centre
    materials()
    globals()[name]()
    m.rig()
    if name=='sera':light_blade()
    if name=='eclipse':unseal()
    m.armature.animation_data.action.name=name+' • '+title
    print('Sculpt',name,len(m.parts),len(m.bones))
    m.scene.world.color=(.28,.26,.25)
    m.studio(span,lights=[(n,pos,power*gain,tint) for (n,pos,power,tint),gain in zip(RESCUE_LIGHTS,(1.12,.52,.45,.86,.56,.52))])
    if '--proof' in args:proof()
    if '--draft' not in args:
        finishes={}
        for finish,albedo,metal,rough in [
            ('Star metal',(honey,gilt,gold,bronze,aged),.59,.34),('Linen',(silk,trim,ink,tights,teal,pearl),.02,.68),
            ('Porcelain',(skin,bpy.data.materials.get('Peach porcelain'),pupil,white,blush,lips,ombre,brow,iris1,iris2,dark),.01,.56),
            ('Leather',(leather,saddle,oak,choc,line,hair,copper,amber,flame,umber),.05,.48)]:
            material=m.material(finish,'ffffff',metal,rough)
            finishes.update({a.name:material for a in albedo})
        for a in bpy.data.materials:
            if a.name.endswith(' • oxide'):finishes[a.name]=finishes[gold.name]
            if a.name.endswith(' • fibres'):finishes[a.name]=finishes[a.name.split(' • fibres')[0]]
        m.export(folder,40 if name in ('sera','nacre','ilex') else 20,frame_step=1,finishes=finishes)
