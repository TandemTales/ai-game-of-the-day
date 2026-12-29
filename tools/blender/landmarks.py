"""Gull Sound • architectural miniatures for Turntide Links.

blender -b -t 8 --python-exit-code 5 -P tools/blender/landmarks.py -- post --proof --export
Choose post, orchard, mill, flats, station or chapel. The drawing units
follow docs/art/turntide-links/{gull-post,tinwhistle,homecoming}.webp
with the origin on the axis of the front elevation and v pointing down.
"""
from pathlib import Path
from math import sin,cos,sqrt,pi,tau,atan2,exp
import sys
sys.path.insert(0,str(Path(__file__).resolve().parent))
from atelier import Model,Vector,bpy,ROOT,BUILD
from turning import X,D,V,workshop

args=sys.argv[sys.argv.index('--')+1:]
name=args[0]
m=Model(name)
scene=m.scene
scene.frame_end=97
mid={'post':253,'orchard':248,'mill':246,'flats':240,'station':272,'chapel':235}[name]
def P(x,d,v):return Vector((x,-d,mid-v))
def point(p):return p.x,-p.y,mid-p.z
def part(bone='Root'):m.active=bone
def clamp(t):return max(0,min(1,t))
def mix(a,b,t):return a+(b-a)*t
def circle(r,a,v,d=0):return (r*sin(a),d+r*cos(a),v)
def key(turns=0,swing=0,count=1,shift=0,axis=2):
    def pose(t):
        rot=[0,0,0]
        rot[axis]=turns*360*t+swing*sin(tau*count*t+shift)
        return tuple(rot)
    return [(1+i,pose(i/96),(0,0,0)) for i in range(0,97,2)]

finishes={}
alloy=m.material('Brass','ffffff',.648,.31)
stone=m.material('Masonry','ffffff',.038,.553)
enamel=m.material('Enamel','ffffff',.14,.326)
glass=m.material('Glass','ffffff',.191,.189)
varnish=m.material('Glaze','ffffff',.103,.393)
def paint(name,ink,finish=stone):
    f=finish.node_tree.nodes['Principled BSDF'].inputs
    finishes[name]=finish
    return m.material(name,ink,f['Metallic'].default_value,f['Roughness'].default_value)

brass=paint('Spun brass','dfa145',alloy)
gold=paint('Gold leaf','ffcb60',alloy)
bronze=paint('Antique','915022',alloy)
coal=paint('Wrought iron','241e1c',enamel)
jade=paint('Marine','006353',varnish)
turq=paint('Jade','177663',varnish)
pine=paint('Evergreen','0c4b39',enamel)
mint=paint('Mint','a8ccb8',varnish)
celadon=paint('Celadon','cee8cd',varnish)
offwhite=paint('Caulk','fff0d2')
cream=paint('Warm ivory','ffe2ae')
ivory=paint('Cream','ffecc4')
dune=paint('Bath stone','e7b97d')
straw=paint('Straw','f1c468')
coalblue=paint('Slate','313e54')
grey=paint('Stone','525566')
granite=paint('Granite','675849')
ash=paint('Grout','4b4240')
sand=paint('Mortar','ae9377')
marine=paint('Prussian','1b2846')
pinecone=paint('Chestnut','642917')
oak=paint('Oak','994a20',varnish)
teak=paint('Elm','b96c33',varnish)
rim=paint('Ginger','e7a05a',varnish)
red=paint('Cardinal','c32615',enamel)
verm=paint('Vermilion','e53919',varnish)
poppy=paint('Poppy','f94824',varnish)
cab=paint('Barn red','ba2c19',varnish)
rust=paint('Terra cotta','9c321d')
brick=paint('Fired brick','b44a24')
deep=paint('Bottle','0f2933',glass)
amber=paint('Amber','e7922e',glass)
lamp=m.material('Beacon','ffbf43',.13,.18,2.2)
warm=m.material('Luminous','fff6a4',.09,.31,1)
spin,cylinder,tube,bead,box,beadpin,bolt,pipe=workshop(m,P,brass)

def spindle(a,b,r,mat=brass,n=12,title='Rail'):m.spindle(title,mat,P(*a),P(*b),r,n)
def truss(a,b,across,depth,mat,side=(0,1,0),r=1.4):
    u,v=P(*a),P(*b)
    normal=Vector(side).normalized()*depth/2
    n=normal.cross(v-u).normalized()*across/2
    m.loft('Timber',mat,[[c+normal*p+n*q for p,q in [(-1,-1),(1,-1),(1,1),(-1,1)]] for c in [u,v]],r)
def ball(x,d,v,r,mat=gold):beadpin('Ball',mat,(x,d,v),r,18)
def ring(mat,v,r,w=2,n=48):bead('Band',mat,V,0,0,v,r,w,n)


def roundel(d,v,r):
    cylinder('Corbel',bronze,D,0,v,d-r*.37,d+r*.3,r,.061*r)
    tube('Frame',brass,D,0,v,d+.24*r,d+.387*r,r*.672,r,2.36)
    cylinder('Porthole',deep,D,0,v,d+.26*r,d+.33*r,r*.676)
    bead('Seal',coal,D,0,v,d+.34*r,r*.684,.049*r)
    for j in range(8):
        a=j*tau/8
        bolt((.842*r*sin(a),d+.424*r,v+.842*r*cos(a)),r*.091,gold)

def local(a,base,x,v):
    return (base*sin(a)+x*cos(a),base*cos(a)-x*sin(a),v)

def portal(d,v,w,h,rise,trim=13,a=0,x=0,window=False,archstone=True,leaf=jade):
    # Arch with recessed individual planks. v and h include the curved head.
    crown=v-h+rise
    def at(i,z,k):return local(a,d+k,x+i,z)
    def plank(label,mat,width,y0,y1,depth,thick,offset=0,edge=1.41):
        m.loft(label,mat,[[P(*at(offset+i,y,k)) for i,y in
            [(-width/2,y0),(width/2,y0),(width/2,y1),(-width/2,y1)]]
            for k in (depth-thick,depth)],edge)
    def archlabel(label,mat,r,t,k):
        def form(z):
            return [P(*at(-r,v,z)),P(*at(r,v,z))]+[
                   P(*at(r*cos(i*pi/24),crown-t*sin(i*pi/24),z)) for i in range(25)]
        return m.loft(label,mat,[form(-23),form(k)],1.09)
    half=w/2
    archlabel('Door frame',cream,half+trim+1,rise+trim+1,4)
    archlabel('Reveal',pine,half+2,rise+2,5.11)
    if window:
        archlabel('Glass',deep,half-2,rise-2,5.87)
        for i in (-1,1):
            q=i*(half-2)/3
            spindle(at(q,crown-(rise-2)*.942,7),at(q,v,7),1.52,cream)
        for y in (.375,.697):
            spindle(at(-half+1,v-h*y,7),at(half-1,v-h*y,7),1.58,cream)
        plank('Sill',ivory,w+2*trim+9,v-4.8,v+7.33,13.14,19.7,edge=2.23)
    else:
        for i in range(6):
            l,r=-half+w*i/6+.3,-half+w*(i+1)/6-.3
            def leafpiece(z):
                top=[P(*at(q,crown-rise*sqrt(max(0,1-(q/half)**2)),z)) for q in [mix(r,l,t/7) for t in range(8)]]
                return [P(*at(l,v,z)),P(*at(r,v,z))]+top
            m.loft('Inset',leaf,[leafpiece(4.8),leafpiece(8.25)],.62)
        for s in (-1,1):
            plank('Kick',leaf,half-1,v-14,v-1,9.41,2.68,s*half/2)
            for y in (.19,.69):
                plank('Hinge',brass,10,v-y*h-3.31,v-y*h+3.31,11.33,3.21,s*(half-5))
        for s in ([1,-1] if name=='post' else [-1]):
            px=-s*half*.657
            plank('Plate',bronze,6,v-h*.43-5,v-h*.43+10,11,4,px)
            spindle(at(px,v-h*.43,9),at(px,v-h*.43,15),2.24,gold)
            ball(*at(px,v-h*.43,15),5.07)
    for s in (-1,1):
        plank('Jamb',ivory,trim,crown-1,v,10.21,13,s*(half+trim*.5))
        if archstone:
            plank('Foot',cream,trim+5,v-31,v+.12,13.6,18,s*(half+trim*.5),2.43)
            plank('Abacus',cream,trim+5,crown-5,crown+5,13.6,18,s*(half+trim*.5),1.89)
    count=7 if window else 1
    for j in range(count):
        def archpt(t,k,p):
            a0=(j+t)*pi/count
            return P(*at((half+k)*cos(a0),crown-(rise+k)*sin(a0),p))
        detail=4 if window else 24
        rings=[[archpt((i+.024)/(detail+.048),k,p) for k,p in ((0,4),(trim,4),(trim,10),(0,10))]
               for i in range(detail+1)]
        m.loft('Arch stone',ivory,rings,.61)


def post():
    # Dry, staggered joints, with a wider radius for the basalt footing.
    def width(v):return 93.7+.1631*(v-200)
    spin('Tower core',dune,V,0,0,[(216,94.2),(445,131.22),(489,138)],64)
    for j,(a,b,n,mat) in enumerate([(216,250,12,offwhite),(250,284,13,verm),
          (284,320,13,verm),(320,369,12,offwhite),(369,403,17,offwhite),
          (403,438,17,offwhite),(438,462,20,coalblue),(462,490,22,coalblue)]):
        foot=j>=6
        for i in range(n):
            trim=.004 if foot else .00085
            gap=.389 if foot else 0
            shift=(.28 if j%2 else -.313)
            a0=((i+shift)*tau/n if not foot else .414+(tau-.828)*i/n)+trim
            a1=(((i+shift+1)*tau/n) if not foot else .414+(tau-.828)*(i+1)/n)-trim
            rings=[]
            r=17 if foot else 1.86
            lip=2.71 if foot else .694
            for q in [0,.044,.163,.318,.5,.682,.837,.956,1]:
                angle=mix(a0,a1,q)
                h=r-(.8*lip if q in (0,1) else 0)
                rings.append([P(*circle(width(v)+k,angle,v)) for v,k in
                     [(a+gap,-7.4),(a+gap,h-lip),(a+gap+.36*lip,h-.25*lip),
                      (a+gap+lip,h),(a+gap+1.41*lip,h),(b-gap-1.41*lip,h),
                      (b-gap-lip,h),(b-gap-.36*lip,h-.25*lip),
                      (b-gap,h-lip),(b-gap,-7.4)]])
            m.loft('Masonry',mat,rings,smooth=True)
    portal(139,491,85,132,36,16,archstone=False)
    roundel(106,278,33)
    for s in (-1,1):
        box('Plinth',cream,(s*53,139,478),(21,34,25),2)
        box('Bracket',brass,(s*60,152,376),(12,52,10),3.2)
        box('End',gold,(s*66,177,370),(24,12,9),2.36)
        cylinder('Spur',brass,V,s*61,168,374,399,5)
        ball(s*61,168,400,8,brass)
        pipe('Scroll',brass,[(s*60,171,376),(s*60,140,388),(s*60,137,407)],3.57,9,11)
    rings=[]
    for i in range(41):
        a=pi*i/40
        rings.append([P(w*cos(a),d,370-h*sin(a)) for w,h,d in
            [(68,37,116),(68,37,174),(57,26,174),(57,26,116)]])
    m.loft('Porch',brass,rings,1.3,True)
    pipe('Rolled edge',gold,[(68*cos(i*pi/40),176,370-37*sin(i*pi/40)) for i in range(41)],2.48)
    ball(0,172,326,7.63)
    spin('Balcony',cream,V,0,0,[(222,99),(219,104),(210,105),(204,103)],64)
    cylinder('Ring beam',brass,V,0,0,197,214,114.31,2.7,64)
    ring(gold,210,112.5,1.7,72)
    for i in range(10):
        a=tau*(i+.5)/10
        x,d,v=circle(105,a,161)
        cylinder('Post',coal,V,x,d,161,199,3.43,n=12)
        ball(x,d,v+1.15,5.48)
        cylinder('Foot',coal,V,x,d,192,199,6.17,n=12)
    for v,r in [(166,2.55),(181,1.64)]:ring(coal,v,105,r,80)
    cylinder('Lantern base',red,V,0,0,174,198,68)
    cylinder('Gallery',brass,V,0,0,169,179,70)
    cylinder('Lamp dais',gold,V,0,0,160,173,43.21)
    cylinder('Lens frame',gold,V,0,0,96,105,69)
    for i in range(12):
        x,d,v=circle(69.4,tau*(i+.5)/12,97)
        cylinder('Brass bar',brass,V,x,d,99,173,4.22,n=14)
    # An opaque optic with an elliptical Fresnel drum. The open gallery
    # lets it turn without relying on transparent object sorting in GL.
    spin('Roof',red,V,0,0,[(99,76),(90,73),(79,67),(70,58),(61,45),(54,29),(51,14)],64)
    ring(red,97,75,5.67,64)
    for j in range(16):
        a=tau*j/16
        pipe('Roof bead',verm,[circle(r,a,v) for v,r in [(94,74),(86,71),(70,58),(58,42),(51,11)]],1.54,8,8)
    spin('Crown',gold,V,0,0,[(55,14),(48,14),(45,9),(39,6),(33,7)])
    ball(0,0,28,13.71)
    m.bone('Optic',P(0,0,136),key(turns=2))
    spin('Drum',lamp,V,0,0,[(102,9),(108,15),(127,20),(155,17),(161,11)],40)
    m.gem('Beam',lamp,P(0,0,136),(24.6,40,28),32)
    for i in range(6):
        v=110+10*i
        ring(gold if i in (0,5) else gold,v,22-(v-136)**2*.0076,1.67)
        m.loft('Lens ridge',warm,[[P(25*sin(a*tau/40)*r,43*cos(a*tau/40)*r,h) for a in range(40)]
             for h,r in [(v-1.66,.895-(v-136)**2*.00048),(v,1.034-(v-136)**2*.00048),
                         (v+1.66,.895-(v-136)**2*.00048)]],smooth=True)
    part()


def cutout(tag,mat,shape,a,b,r=0):
    return m.loft(tag,mat,[[P(x,d,v) for x,v in shape] for d in (a,b)],r)

def roof(profile,depth,facade,shingles,rows,columns,scallop=True,finials=True):
    form=[Vector(p) for p in profile]
    along=[0.]
    for a,b in zip(form,form[1:]):along.append(along[-1]+(b-a).length)
    pitch=along[-1]/rows
    def sample(t):
        i=0
        while i<len(along)-2 and t>along[i+1]:i+=1
        return form[i]+(form[i+1]-form[i]).normalized()*(t-along[i])
    def query(t):
        a,b,c=sample(t-14),sample(t),sample(t+14)
        direction=(c-a).normalized()
        return (a+2*b+c)/4,Vector((direction.y,-direction.x))
    for s in (-1,1):
        # Matched curves for a continuous bargeboard without open mitres.
        for k in (-1,0,1):
            rings=[]
            for i in range(41):
                q,n=query(i*along[-1]/40)
                if k:wedges=[(-16,-14),(-16,3),(.1,3),(.1,-14)]
                else:wedges=[(-11,-depth+4),(-11,depth-4),(.12,depth-4),(.12,-depth+4)]
                ring=[]
                for r,y in wedges:
                    x,v=q+n*r
                    if i<5:
                        # Bisect the ridge at x=0 so the two sloping
                        # boards never overlap on the end elevation.
                        run=along[-1]/8
                        p,o=query(run)
                        size=(p+o*r).x
                        x,v=mix(.001,size,i/5),mix(profile[0][1]-r/abs(n.y),(p+o*r).y,i/5)
                    ring.append(P(s*x,k*(depth+y) if k else y,v))
                rings.append(ring)
            m.loft('Bargeboard' if k else 'Rafter',facade if k else shingles[0],rings,1.26)
        span=depth*2/columns
        for i in range(rows):
            stagger=.5*(i%2)
            for j in range(columns+int(stagger)):
                a=max(-depth,-depth+(j-stagger)*span)+.34
                b=min(depth,-depth+(j+1-stagger)*span)-.34
                lo=i*pitch-.414*pitch
                stop=(i+1)*pitch
                if i==0:lo=-.18
                rings=[]
                for k in range(11 if scallop else 4):
                    if scallop:
                        t=(1-cos(k*pi/10))/2
                        dr=8.69*sin(k*pi/10)
                    else:
                        t=[0,.082,.918,1][k]
                        dr=[0,1.46,1.46,0][k]
                    hi=stop+dr-(4.82 if scallop else 1.42)
                    ring=[]
                    for u,r in [(lo,-4),(hi,-4),(hi,6.1),(hi-2.12,7.4),((lo+hi)/2,4.4),(lo,1.74)]:
                        q,n=query(u)
                        x,v=q+n*r
                        ring.append(P(s*x,mix(a,b,t),v))
                    rings.append(ring)
                shade=shingles[1+(i*2+j*5+(s==1))%(len(shingles)-1)]
                m.loft('Tile',shade,rings,1.07,True)
    for s in (-1,1):
        cutout('Mitre',facade,[(-11,profile[0][1]+5),(0,profile[0][1]-.4),(11,profile[0][1]+5),
               (11,profile[0][1]+21),(0,profile[0][1]+16),(-11,profile[0][1]+21)],
               s*(depth-12),s*(depth+3.24),.52)
    for i in range(columns):
        a,b=[mix(-depth,depth,k/columns) for k in (i,i+1)]
        cylinder('Ridge',shingles[1],D,0,profile[0][1]-.22,a,b,8.84,1.36,18)
    if finials:
        for s in (-1,1):ball(0,s*depth,profile[0][1]-9.29,8.66)


wall_panels=[]
def blocks(tag,mat,bricklist,bevel):
    verts=[]
    faces=[]
    for x,d,v,w,l,h in bricklist:
        offset=len(verts)
        verts.extend(P(x+i*w*.5,d+j*l*.5,v+k*h*.5) for k in (-1,1) for j in (-1,1) for i in (-1,1))
        faces.extend(tuple(offset+j for j in face) for face in
           [(0,1,3,2),(4,5,7,6),(0,4,5,1),(1,5,7,3),(3,7,6,2),(2,6,4,0)])
    tiles=tag in ('Brick','Flue blocks','Quoins')
    obj=m.mesh(tag,mat,verts,faces,bevel,tiles)
    if tag=='Brick' and name=='mill':wall_panels.append((obj,bricklist))
    # One weighted normal per bevel vertex keeps the large surfaces flat.
    # Without these, hard edges on each brick triple the vertex count.
    if tiles:
        data=obj.data
        weighted=[Vector((0,0,0)) for _ in data.vertices]
        for f in data.polygons:
            n=f.normal*sqrt(f.area)
            for i in f.vertices:weighted[i]+=n
        data.normals_split_custom_set_from_vertices([w.normalized() for w in weighted])

def foot(width,depth,v,bottom,cols,rows,mat=granite):
    box('Backing',ash,(0,0,.5*(bottom+v)),(2*width-6,2*depth-6,bottom-v-.43),1.25)
    for j in range(rows):
        h=(bottom-v)/rows
        y=v+h*(j+.5)
        segments=[]
        for axis,span in enumerate((width,depth-h)):
            n=cols+2*axis
            pitch=2*span/n
            for k in range(n):
                along=pitch*(k+.5)-span
                for s in (-1,1):
                    if axis:segments.append((s*(width-h/2),along,y,h,pitch-.175,h-.32))
                    else:segments.append((along,s*(depth-h/2),y,pitch-.175,h,h-.32))
        blocks('Base',mat,segments,min(3,h/7))

def pyramid(mat,v,h,r,f=6):
    m.loft('Hip',mat,[[P(x*s,d*s,z) for x,d in [(-1,-1),(1,-1),(1,1),(-1,1)]]
        for s,z in [(r-2,v),(r,v-4),(f,v-h)]],2.23)
    for i in (-1,1):
        for j in (-1,1):
            spindle((i*r,j*r,v-3),(i*f,j*f,v-h),2.92,mat)

def shutters(a,d,x,v):
    def rect(tag,mat,u,z,k,width,height,depth,r=1.14):
        sizes=(width,depth,height) if abs(sin(a))<.001 else (depth,width,height)
        box(tag,mat,local(a,d+k,x+u,v+z),sizes,r)
    rect('Surround',dune,0,0,1,58,94,4)
    rect('Sash',ivory,0,0,5,52,87,6)
    rect('Glass',deep,0,0,8,38,70,3)
    rect('Mullion',ivory,0,0,10,3.18,74,4)
    for t in [-1,1]:
        rect('Bar',ivory,0,t*11.69,10,39,3.51,3.9)
        rect('Sill',ivory,0,t*44,7,68,11.31,16,2)
        rect('Shutter',pine,t*39,0,5.62,27.6,76,9.8,2.17)
        for k in range(3):rect('Slat',jade,t*39+8.5*(k-1),0,10.54,8.28,74,2.62)
        for u in [-1,1]:
            rect('Brace',pine,t*39,u*25,12.37,26,7,4.58)
            for off in [-7.18,7.18]:bolt(local(a,d+14.8,x+t*39+off,v+u*25),1.47)

def facing():
    if name=='mill':
        for obj in m.parts:
            if obj.name.partition('.')[0] in ('Arch stone','Door frame','Reveal','Glass','Bar','Inset',
                    'Bargeboard','Rafter','Quoins','Timber','Gable','Sill','Mortar','Jamb'):
                for p in obj.data.polygons:p.use_smooth=True
    # The mill has a solid mortar core. The back and side bevels
    # on each interior joint dwarf the rest of the WebGL model. Keep
    # the relief, mortar gaps and highlight on the exposed rim only.
    for obj,bricks in wall_panels:
        verts=[]
        faces=[]
        for x,d,v,w,l,h in bricks:
            side=abs(l-6.23)>.001
            extent=(l if side else w)/2
            sign=1 if (x if side else d)>0 else -1
            # Ring order is reversed on the other side of the building.
            reverse=sign<0 if side else sign>0
            start=len(verts)
            for z,b in [(-.3,0),(2.469,0),(3.11,.71),(3.11,1.32)]:
                k=len(verts)
                for i,j in [(-1,-1),(1,-1),(1,1),(-1,1)]:
                    q=i*max(.1*extent,extent-b)
                    height=v+j*(h*.5-b)
                    verts.append(P(x+sign*z,d+q,height) if side else P(x+q,d+sign*z,height))
                if k>start:
                    for i in range(4):
                        a,c=k+i,k+(i+1)%4
                        f=(a-4,c-4,c,a)
                        faces.append(f[::-1] if reverse else f)
            f=(k,k+1,k+2,k+3)
            faces.append(f[::-1] if reverse else f)
        mesh=obj.data
        mat=mesh.materials[0]
        mesh.clear_geometry()
        if not mesh.materials:mesh.materials.append(mat)
        mesh.from_pydata(verts,[],faces)
        for p in mesh.polygons:p.use_smooth=True
        (obj.vertex_groups.get('Root') or obj.vertex_groups.new(name='Root')).add(list(range(len(verts))),1,'REPLACE')
        mesh.update()


def vane():
    cylinder('Needle',brass,V,0,0,40,82,2.62)
    ball(0,0,56,5.73)
    cylinder('Arrow',gold,X,0,56,-46,46,2.42)
    spin('Point',gold,X,0,56,[(31,7.4),(33,8.6),(47,.244)],24)
    for s in (-1,1):
        for x in (-47,-40,-33):
            cutout('Vane',brass,[(x+5,56),(x-2,56+s*8.88),(x+6,56+s*8.88),(x+14,56)],-2,2,.51)

def apple(x,d,v,s,mat):
    rings=[]
    for j in range(12):
        a=-pi/2+.01+j*(pi-.02)/11
        r=s*cos(a)
        ring=[]
        for i in range(36):
            b=i*tau/36
            w=sin(b)*r
            h=cos(b)*r
            ring.append(P(x+w*(1+.21*h/s),d+s*.45*sin(a),v-h*.95*(1-.189*exp(-16*(w/s)**2))))
        rings.append(ring)
    m.loft('Apple',mat,rings,smooth=True)
    spindle((x,d,v-s*.72),(x-1,d,v-1.22*s),s*.082,brass)
    ball(x-1,d,v-1.22*s,s*.098)
    lf=pine if mat==red else gold
    path=[]
    for i in range(17):
        u=i/16
        w=s*sin(pi*u)**.8
        path.append([P(x+s*u+w*.085*cos(j*pi/7),d+w*.129*sin(j*pi/7),
             v-s*(.84+.55*u)+w*.215*cos(j*pi/7)) for j in range(14)])
    m.loft('Leaf',lf,path,smooth=True)
    spindle((x,d+s*.099,v-s*.83),(x+s*.73,d+s*.115,v-s*1.24),1,turq if mat==red else gold)


def orchard():
    butter=paint('Butter','ffcf80')
    foot(167,235,458,486,9,2)
    box('Sill',cream,(0,0,452),(335,473,15),2.47)
    box('Walls',dune,(0,0,363),(306,444,171))
    blocks('Boards',butter,[(0,0,315+18.5*j,322,448,18.51) for j in range(8)],1.77)
    for s in (-1,1):
        for k in (-1,1):
            box('Corner',ivory,(s*154,k*221,370),(16,16,153),2.17)
        shutters(pi,224,65*s,365)
        for dx in (-133,0,133):
            shutters(pi*.5*s,161,dx,377)
    frames=[(0,150),(105,195),(134,277),(161,308)]
    def gable(v):
        for (x,u),(x2,w) in zip(frames,frames[1:]):
            if v<=w:return max(2,mix(x,x2,clamp((v-u)/(w-u))))
        return 162
    for j in range(9):
        v=147+18*j
        cutout('Siding',butter,[(s*gable(t),t) for s,t in [(-1,v),(1,v),(1,v+17.98),(-1,v+17.98)]],-224,224,1.23)
    tiles=[pine,jade,turq,paint('Sea green','1d7459',varnish)]
    roof([(0,142),(103,186),(128,242),(147,276),(164,297),(187,314)],242,ivory,tiles,8,12)
    for s in (-1,1):
        box('Lintel',ivory,(s*120,231,371),(15.51,23,183),1.62)
    box('Lintel',ivory,(0,232,273),(259,21,14),1.95)
    box('Recess',pinecone,(0,227,369),(224,12,181),1.18)
    for s in (-1,1):
        for j in range(7):
            blocks('Door',cab,[((8.67+j*15.82)*s,235.5,369.5,15.62,7.64,177)],.79)
        for j in (289,451):
            box('Door bar',red,(56*s,241,j),(109,6.51,15),1.2)
        truss((s*4,244,289),(s*106,244,450),9,9.5,ivory)
        truss((s*4,244.28,450),(s*106,244.28,289),9,9.52,ivory)
        box('Upright',cream,(s*4,244.47,369),(6.53,9.5,176),1.21)
        for v in (307,427):
            box('Hinge',gold,(82*s,251,v),(49,4.25,8),1.54)
            for k in (62,81,100):bolt((k*s,254,v),1.89)
            cylinder('Pin',gold,V,112*s,247,v-10,v+10,3.16,n=12)
        pipe('Pull',gold,[(s*15,240,359),(s*15,257,359),(s*15,257,386),(s*15,240,386)],2.64,9,6.5)
        for v in (359,386):ball(s*15,255,v,4.9)
    apple(0,230,223,37.1,brass)
    apple(0,240,223,32.87,red)
    box('Cupola',dune,(0,0,131),(64,64,71),3.42)
    for s in (-1,1):
        for k in (-1,1):box('Pier',ivory,(s*34,k*34,124),(12,12,55),2)
    for t in range(6):
        box('Louvre',cream,(0,0,105+t*7.64),(73,73,5.62),1.62)
    box('Cap',gold,(0,0,100),(88,88,8),2)
    box('Foot',cream,(0,0,152),(85,85,11),2)
    pyramid(mint,97,25,40)
    cylinder('Seat',brass,V,0,0,68,77,9)
    m.bone('Wind',P(0,0,56),key(swing=64,count=1))
    vane()
    apple(0,0,32,15.8,gold)
    part()


def band(a,b,width,depth,h,brickw,mats,offset=0,mortar=ash,quoin=False):
    # Stagger the bond by half a brick on alternate courses.
    solids=[[] for _ in mats]
    upper=width(0) if callable(width) else width
    for layer in range(round((b-a)/h)):
        v=a+h*(layer+.5)
        a0=width(layer) if callable(width) else width
        for face in range(2):
            if face and callable(width):continue
            r=depth-6.16 if face else a0
            step=brickw
            x=-r
            j=0
            while x<r-.18:
                t=step/2 if j==0 and (layer+offset)%2 else step
                stop=r if x+t+step*.29>r else x+t
                size=max(.5,stop-x-.52)
                center=(stop+x)*.5
                for s in (-1,1):
                    solid=(s*(a0-3.1),center,v,6.2,size,h-.43) if face else (center,s*(depth-3.1),v,size,6.23,h-.43)
                    solids[(j*43+layer*14+layer*j+s)%len(mats)].append(solid)
                x=stop
                j+=1
    for mat,pieces in zip(mats,solids):
        if pieces:blocks('Brick',mat,pieces,.723)
    if callable(width):
        cutout('Gable',mortar,[(-width(round((b-a)/h)),b),(0,a),(width(round((b-a)/h)),b)],-depth+3,depth-3)
    else:box('Mortar',mortar,(0,0,(a+b)/2),(2*upper-5,2*depth-5,b-a))
    if quoin:
        pieces=[]
        count=round((b-a)/(h*2))
        for i in range(count):
            w=21 if i%2==0 else 33
            l=54-w
            for s in (-1,1):
                for k in (-1,1):
                    pieces.append((s*(width-w/2+4),k*(depth-l/2+4),a+(i+.5)*(b-a)/count,w,l,(b-a)/count-.6))
        blocks('Quoins',cream,pieces,2.24)


def mill():
    slate=paint('Slate blue','465673')
    flint=paint('Flint','536583')
    terracotta=[brick,rust,paint('Ochre','b54c27'),paint('Sienna','b04724'),paint('Stratford','c05731')]
    foot(139,186,449,481,5,1)
    band(215,450,128,177,11.75,27,terracotta,mortar=pinecone,quoin=True)
    band(86,215,lambda i:3+11.6*i,177,129/11,28,terracotta,mortar=pinecone)
    roof([(0,86),(151,217)],194,cream,[marine,slate,flint,slate],9,15,False)
    for s in (-1,1):
        for j in range(-3,4):
            box('Corbel',cream,(134*s,j*48,219),(16,15.6,28),2.82)
        for k in (65,111):
            box('Corbel',cream,(s*k,180,108+abs(k)*.866),(16,18,27.48),2.82)
        for x in [-82,82]:
            portal(128,316,53,67,19.7,12.71,pi*s/2,x,window=True)
        a=pi*s/2
        portal(133,480,85,136,21,12.54,a,6)
        x=6-80
        ball(*local(a,143,x,345),5.63)
        pipe('Crook',gold,[local(a,p,x,v) for p,v in [(130,345),(149,345),(150,358)]],3,9,6)
        X0,d,v=local(a,150,x,355)
        spin('Lantern',brass,V,X0,d,[(351,4),(354,8),(361,15),(365,15),(366,10)])
        spin('Light',lamp,V,X0,d,[(365,10),(384,6),(386,4)],8)
        for i in range(5):
            q=tau*i/5
            spindle((X0+10.4*sin(q),d+10.4*cos(q),363),
                (X0+7.4*sin(q),d+7.4*cos(q),386),1.44,brass,7)
        cylinder('Seat',brass,V,X0,d,384,390,9.81,n=18)
        ball(X0,d,392,3.75)
    for s in (-1,1):
        cutout('King post',cream,[(-8.86,96),(0,86),(8.86,96),(6.32,114),(-6.32,114)],s*177,s*200,1)
    for s in (-1,1):
        a=s*pi*.5
        for v in (354,457):
            box('Hinge',gold,local(a,146,27,v),(5.82,42,7),2.31)
            for y in (11,39):bolt(local(a,149,y,v),2.21)
        bead('Pull',gold,X,s*21.93,429,s*149,7.42,1.61,16)
    portal(177,258,61,81,27,13,window=True)
    # Brick stack and a pair of fired chimney pots.
    box('Flue',pinecone,(73,-49,118),(55,56,146),1)
    blocks('Flue blocks',brick,[(73+j*14.6,-49,v,28.73,58,12.8)
            for v in range(48,183,13) for j in (-1,1)],1.1)
    for v in [53,89]:box('Chimney band',brass,(73,-49,v),(64,64,11),2)
    for s in [-1,1]:
        tube('Pot',rust,V,73+s*12,-49,17,47,7.52,10,1)
        bead('Rolled rim',brick,V,73+s*12,-49,18,8,2.71,n=18)
    for s in (-1,1):
        box('Foot',cream,(100*s,203,468),(29,47,26),2.64)
        box('Step',cream,(100*s,191,442),(23,25,31),3.23)
    cylinder('Axle',bronze,D,0,378,166,238,11.57,n=24)
    m.bone('Paddles',P(0,208,378),key(turns=-1,axis=1))
    for d in (185,228):
        tube('Frame',gold if d>200 else oak,D,0,378,d,d+8,88,104,2.11,64)
        bead('Lip',brass,D,0,378,d+7,91.2,2.56,64)
        bead('Lip',brass,D,0,378,d+7,102.2,2.16,64)
    for i in range(8):
        a=tau*i/8
        def at(r,k,d):
            return (r*sin(a)+k*cos(a),d,378-r*cos(a)+k*sin(a))
        for d in [193,226]:
            truss(at(11,0,d),at(99,0,d),14,10,teak,r=2.63)
            spindle(at(18,0,d+5),at(93,0,d+5),1.55,rim,8)
        for j in (0,1):
            a=tau*(i+j*.5)/8
            m.loft('Flume board',oak,[[P(*at(r,k,d)) for r,k in
                 [(75,-4),(75,4),(101,4),(101,-4)]] for d in (191,230)],1.56)
            bolt(at(96,0,237),3.6 if not j else 2.43)
    cylinder('Boss',brass,D,0,378,185,240,21.52)
    bead('Washer',gold,D,0,378,240,17.43,2.47)
    m.gem('Bearing',brass,P(0,240,378),(13.58,8,13.58),20)
    part()


def chime(d,v,r,amplitude):
    # The lip swings around the top lug. The tongue is hinged separately
    # just under it and lags the bell on the return.
    ball(0,d,v,r*.166,bronze)
    m.bone('Bell',P(0,d,v),key(swing=amplitude,count=2,axis=1))
    spin('Bell',brass,V,0,d,[(v+r*t,r*q) for t,q in [(.05,.124),(.31,.186),(.41,.164),
         (.57,.43),(.69,.542),(1.12,.598),(1.37,.686),(1.53,.81),(1.68,.954),(1.71,.973),
         (1.78,.91),(1.754,.81),(1.51,.669),(1.32,.56),(.95,.483),(.64,.341),(.57,.1)]],36)
    bead('Flare',gold,V,0,d,v+1.704*r,.94*r,r*.068,36)
    bead('Band',gold,V,0,d,v+.696*r,.501*r,r*.056,36)
    m.bone('Tongue',P(0,d,v+.59*r),key(swing=-amplitude*.933,count=2,shift=-.654,axis=1),'Bell')
    spindle((0,d,v+.82*r),(0,d,v+r*2),r*.064,bronze)
    ball(0,d,v+r*2,r*.18,bronze)
    part()


def tern():
    # A little gilded tern with two swept white wings and a forked tail.
    shape=[(-28,45,1,1),(-22,44,6,4),(-12,40,9,5.8),
           (3,37,10,7.11),(14,33,6,3.96),(21,27,5.3,5.42),(27,27,3.18,2.74)]
    m.loft('Tern',offwhite,[[P(x,r*cos(i*pi/9),v+h*sin(i*pi/9)) for i in range(18)]
              for x,v,r,h in shape],smooth=True)
    spin('Bill',verm,X,0,28.14,[(25,2.8),(27,2.4),(39,.22)],14)
    for s in (-1,1):
        ball(22,s*5.38,26,1.41,coal)
        cutout('Tail',cream,[(-16,42),(-39,42+4*s),(-23,46)],s*5,s*8,1.1)
        form=[(-8,34,6,9),(-11,28,14,11),(-16,17,23,12),(-25,11,31,8),(-40,6,44,5),(-49,1,57,.19)]
        m.loft('Wing',offwhite,[[P(x+w*cos(i*pi/8),s*(d+2.3*sin(i*pi/8)),v-2*cos(i*pi/8))
                 for i in range(16)] for x,v,d,w in form],smooth=True)
        pipe('Leading edge',dune,[(x-w*.79,s*d,v+1) for x,v,d,w in form],.89,7,4)
    spindle((0,0,42),(0,0,52),1.47)


def flats():
    # Eight identical bays of an open bird hide. Bell over the front
    # entrance, with a break in the rail and a short flight of steps.
    enamelled=paint('Patina','0a827e',enamel)
    line=paint('Solder','074347',varnish)
    def octagon(label,mat,stations):
        return m.loft(label,mat,[[P(*circle(r,(i+.5)*pi/4,v)) for i in range(8)]
                for v,r in stations],1.19)
    octagon('Foot',mint,[(482,171),(480,173),(471,174),(469,171)])
    octagon('Floor',mint,[(472,164),(421,164)])
    octagon('Moulding',celadon,[(433,173),(424,173)])
    octagon('Deck',oak,[(425,171),(419,171)])
    octagon('Cornice',mint,[(207,168),(191,174)])
    octagon('Rim',gold,[(194,175),(186,175)])
    octagon('Roof',enamelled,[(188,174),(108,21)])
    octagon('Cap',gold,[(109,31),(105,31),(95,13)])
    cylinder('Seat',brass,V,0,0,80,101,5)
    ball(0,0,81,10.51)
    for i in range(8):
        a=(i-.5)*pi/4
        b=a+pi/4
        x,d,v=circle(151.4,a,419)
        def cross(r,v,f,offset=0):
            u=P(*circle(r,a,v))
            w=P(*circle(r,b,v))
            return point(u.lerp(w,f)+Vector((0,0,-offset)))
        normal=(sin(a+pi/8),-cos(a+pi/8),0)
        for j in range(8):
            truss(cross(165,427,j/8),cross(165,467,j/8),14,7,mint,normal)
        for f in [1/3,2/3]:
            spindle(cross(172,187,f),cross(24,108,f),1.51,line)
        for f in [.35,.73]:
            r=mix(174,21,f)
            v=mix(188,108,f)
            spindle(cross(r,v,0),cross(r,v,1),1.27,line)
        spindle(circle(173,a,187),circle(26,a,107),5.44,gold)
        ball(*circle(171,a,187),6.74,gold)
        spin('Column',mint,V,x,d,[(425,12.74),(420,12.93),(415,10.86),
            (358,10.66),(342,11.21),(339,9.15),(263,9.15),(251,10.18),
            (212,10.18),(207,11.8),(202,11.8)],16)
        for v in (260,342):
            cylinder('Collar',brass,V,x,d,v-4,v+4,12.64,n=24)
            bead('Fillet',gold,V,x,d,v-1,10.84,2.73,24)
        if i:
            for v in (351,415):
                truss(cross(151,v,0),cross(151,v,1),8.27,14,mint,normal)
            for k in [-1,1]:
                truss(cross(151,383-29*k,.064),cross(151,383+29*k,.936),9.34,9.6,ivory,normal)
            beadpin('Rosette',gold,cross(151,383,.5),8.7,14)
        for k in (-1,1):
            def hit(f,v):return cross(151,v,(1-k)/2+k*f)
            pipe('Scallop',ivory,[hit(f,z) for f,z in
                [(0,255),(.108,246),(.165,228),(.26,218),(.43,207),(.5,206)]],4.32,10,11)
            pipe('Tracery',ivory,[hit(f,z) for f,z in
                [(.077,206),(.18,231),(.289,218),(.345,216),(.373,223),(.331,223)]],2.53,9,5.4)
    for k in range(3):
        box('Stair',oak,(0,175-k*14,475-k*18),(119,37,18),2.24)
        for s in (-1,1):bolt((s*48,193-k*14,475-k*18),2.63)
    for s in (-1,1):
        box('Newel',mint,(s*63,158,448),(17,27,69),2.43)
        ball(s*63,158,404,9)
        cylinder('Finial',brass,V,s*63,158,411,421,8.53)
    spindle((0,128,198),(0,128,225),1.64)
    chime(128,224,15.74,15.2)
    m.bone('Vane',P(0,0,56),key(swing=62))
    vane()
    tern()
    part()


def lancet(x,d,a):
    def at(q,r,v):return local(a,d+r,x+q,v)
    def light(mat,w,r):
        def edge(i,k,right):
            u=i/14
            return P(*at(right*w*(1-u*u),k,327-w*1.45*u))
        def shape(k):
            return [P(*at(-w,k,388)),P(*at(w,k,388))]+[
                  edge(i,k,1) for i in range(15)]+[edge(14-i,k,-1) for i in range(1,15)]
        m.loft('Lancet',mat,[shape(-1),shape(r)],.692)
    light(cream,34,8)
    light(bronze,23.51,8.9)
    light(deep,20.31,9.9)
    spindle(at(0,11,296),at(0,11,388),1.98,gold)
    for y in [325,355]:
        spindle(at(-22,11,y),at(22,11,y),2.31,gold)
    for t in [-1,1]:
        truss(at(t*29,10,317),at(t*29,10,326),14.2,12.61,ivory,(sin(a),-cos(a),0))
    truss(at(-42,6,393),at(42,6,393),14,22,cream,(sin(a),-cos(a),0),2)

def chapel():
    stucco=paint('Limewash','ffebd9')
    foot(138,206,421,460,6,2)
    cutout('Gable',stucco,[(-129,425),(129,425),(129,260),(0,161),(-129,260)],-197.5,197.5)
    roof([(0,152),(149,267)],211,ivory,[rust,verm,poppy,verm],7,12,True,False)
    portal(203,459,84,173,39,15)
    roundel(198,232,25)
    for s in (-1,1):
        lancet(s*54.13,197,pi)
        for x in (-81,81):lancet(x,129,s*pi/2)
        for i in range(-3,4):box('Rafter',cream,(136*s,58*i,272),(19,14,14),1.65)
        for i in range(1,4):box('Rafter',cream,(40*s*i,199,179+32*i),(14.3,16,13),2)
    box('Belfry base',ivory,(0,0,158),(75,79,32),1.74)
    box('Sill',cream,(0,0,143),(89,86,10),1.74)
    for s in (-1,1):
        for k in (-1,1):
            box('Post',ivory,(s*34,k*34,106),(13,13,66),1.77)
            truss((s*32,k*34,92),(s*18,k*34,72),6.4,9,cream)
    box('Beam',cream,(0,0,72),(93,89,10),1.67)
    pyramid(jade,68,32,50)
    for s in (-1,1):
        spindle((s*45,-45,65),(s*5,-5,36),2.72,turq)
        spindle((s*45,45,65),(s*5,5,36),2.72,turq)
    cylinder('Socket',gold,V,0,0,27,39,4.7)
    ball(0,0,23,8.82)
    chime(0,76,25.73,26)


def face(s):
    def tip(z):return s*z
    def clock(a,t,r,d):
        return (s*(t*cos(a)+r*sin(a)),s*d,211+t*sin(a)-r*cos(a))
    cylinder('Rim',bronze,D,0,211,tip(68),tip(80),56)
    tube('Case',brass,D,0,211,tip(76),tip(92),50,56,2.1,64)
    bead('Fillet',gold,D,0,211,tip(91),52.89,2.47,64)
    cylinder('Porcelain',ivory,D,0,211,tip(77),tip(83),50.7,1.45,64)
    for i in range(60):
        stroke=1.23 if i%5==0 else .63
        a=i*tau/60
        spindle(clock(a,0,45.6 if i%5 else 43.2,83.51),clock(a,0,49.3,83.51),stroke,coal,6)
    for i,text in enumerate(['XII','I','II','III','IV','V','VI','VII','VIII','IX','X','XI']):
        a=i*tau/12
        widths=[3.56 if c=='I' else 7.43 for c in text]
        start=-sum(widths)*.5
        for c,w in zip(text,widths):
            def letter(t,r):return clock(a,start+w*(t+.5),r,83.83)
            if c=='I':
                spindle(letter(0,31.74),letter(0,43.21),.882,coal,7)
                for r in (32.14,43.41):spindle(letter(-.36,r),letter(.36,r),.54,coal,7)
            else:
                for k in (-1,1):
                    spindle(letter(k*.409,43.23),letter(0 if c=='V' else -k*.409,31.74),.76,coal,7)
            start+=w
    cylinder('Pivot',brass,D,0,211,tip(80),tip(95),2.75,n=16)
    ball(0,tip(95),211,4.27)
    for rev,length,angle,d in [(1,30,-55,87),(12,43,60,92)]:
        keys=[(1+i,(0,s*rev*i*360/1152,0),(0,0,0)) for i in range(0,1153,12)]
        m.bone(('Hour' if rev==1 else 'Minute')+str(s),P(0,s*d,211),keys)
        a=angle*pi/180
        spindle(clock(a,0,-6,d),clock(a,0,length,d),1.55,coal,12)
        ball(*clock(a,0,length*.696,d),4.05,coal)
        ball(*clock(a,0,length*.696,d+2.86),2.08,gold)
        for k in (-1,1):spindle(clock(a,0,length,d),clock(a,k*3.12,length-7,d),1.11,coal,10)
    part()


def station():
    # Two independent dials on opposite walls. Each minute hand makes
    # exactly twelve revolutions per hour-hand revolution.
    scene.frame_end=1153
    foot(89,86,504,533,5,1,coalblue)
    for a,b,w,n,st in [(327,358,74,1,0),(358,382,74,2,1),(382,410,75,1,0),
                       (410,442,76,3,1),(442,504,78,2,0)]:
        band(a,b,w,w,(b-a)/n,31 if st else 45,[rust,cab] if st else [ivory,cream],
             mortar=pinecone if st else dune)
    portal(84,532,65,142,32,15.14)
    box('Lintel',dune,(0,0,325),(179,179,12.21),3.19)
    box('Balcony',brass,(0,0,320),(192,192,11.32),3.69)
    box('Deck',oak,(0,0,315),(183,183,4.12),1.13)
    band(150,317,71,71,23.857,45,[ivory,cream],mortar=dune)
    for j in range(4):
        a=j*pi/2
        for v in [184,228]:
            if j%2==0:
                for k in [-1,1]:
                    for dz in (-5.52,5.52):
                        box('Inlay',cab,local(a,61.74,k*61.74,v+dz),(22.7,22.7,10.8),1.26)
        for x in (-46,46):
            truss(local(a,72,x,343),local(a,88,x,329),11.43,14,brass,(-cos(a),-sin(a),0))
            truss(local(a,88,x,326),local(a,88,x,336),10.41,14,dune,(-cos(a),-sin(a),0))
        for q in [-85,-43,0,43]:
            x,d,v=local(a,85,q,314)
            cylinder('Bannister',pine,V,x,d,264,v,3.11,n=12)
            cylinder('Foot',pine,V,x,d,308,318,4.75,n=12)
            ball(x,d,262,5.2)
        for v in (273,309):spindle(local(a,85,-85,v),local(a,85,85,v),3.43,pine)
        for x in [-64,-21,21,64]:
            pts=[local(a,85,x+17.42*cos(t*pi/12),291+17.42*sin(t*pi/12)) for t in range(25)]
            pipe('Wrought iron',pine,pts,1.74,7)
            for k in (-1,1):
                path=[]
                for t in range(27):
                    r=1-.788*t/26
                    h=t*.266
                    path.append(local(a,85,x+k*(7+8.82*cos(h)*r),291+k*15.61*sin(h)*r))
                pipe('Scroll',pine,path,1.57,7)
    for s in (-1,1):
        face(s)
        for t in range(5):
            for k in (-1,1):
                x,d,v=local((s-1)*pi/2+(k+1)*pi/4,72,(-2+t)*31,145)
                box('Corbel',brass,(x,d,v),(13.61,13.61,17),1.84)
    box('Eave',gold,(0,0,133),(167,167,12.14),3)
    box('Band',dune,(0,0,151),(156,156,8.45),2.1)
    pyramid(marine,128,65,71,9)
    for j in range(4):
        a=j*pi/2
        for t in [1,2,3]:
            r=73.5-t*16.65
            v=128-t*17.13
            for i in range(-int(r/16),int(r/16)+1):
                spindle(local(a,r,i*14,v-1),local(a,r+16.5,i*14+3, v+16.12),1.331,coalblue,8)
        for t in [1,2,3]:
            v=128-t*19
            r=74.3-18.34*t
            spindle(local(a,r,-r,v),local(a,r,r,v),1.83,coalblue)
        x,d,v=local(a,70,70,113)
        ball(x,d,v,6.44)
        cylinder('Foot',brass,V,x,d,119,129,5.44,n=14)
    spin('Spire',brass,V,0,0,[(73,13),(64,12),(58,6),(55,9),(51,9),(47,5),(41,8),(13,.892)])


def studio():
    m.rig()
    rig=m.armature
    rig.animation_data.action.name='Gull Sound • '+name.capitalize()
    scene.frame_set(scene.frame_end)
    ends=[b.matrix.copy() for b in rig.pose.bones]
    scene.frame_set(1)
    for b,last in zip(rig.pose.bones,ends):
        assert max(abs(v-a) for r,s in zip(b.matrix,last) for v,a in zip(r,s))<.004,b.name
    print(name,len(m.parts),'parts',len(m.bones),'bones',sum(len(o.data.vertices) for o in m.parts),'vertices')
    m.studio(554,beauty=(.52,-1,.363),lights=[
        ('Key',(-.92,-.84,1.22),82,'fff1dc'),('Side',(.88,-.81,.82),44,'fff7ee'),
        ('Light',(.27,-1.29,.25),16 if name=='post' else 31,'fff8ed'),('Rim',(.21,1.17,.83),77,'fff7ea'),
        ('Edge',(-1,.22,.29),27,'ffefcd'),('Bounce',(-.22,.21,-.78) if name=='post' else (-.22,-.57,-.78),19 if name=='post' else 24,'ffd0af')])
    scene.world.color=(.205,.188,.191)
    scene.view_settings.view_transform='Standard'
    scene.view_settings.look='None'
    scene.view_settings.exposure=-.592 if name=='post' else -.55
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
        for label,a,e in [('front',0,0),('profile',pi/2,0),('back',pi,0),('beauty',.61,.304)]:
            eye=Vector((sin(a)*cos(e),-cos(a)*cos(e),sin(e)))
            camera.location=eye*1840
            camera.rotation_euler=(-eye).to_track_quat('-Z','Y').to_euler()
            size=653 if label=='beauty' else 562
            camera.data.ortho_scale=size
            scene.render.resolution_x=size
            scene.render.resolution_y=size
            scene.render.filepath=str(BUILD/(name+'-'+label+'.png'))
            bpy.ops.render.render(write_still=True)
    if '--export' in args:
        scene.frame_set(1)
        facing()
        m.export('turntide-links/assets/models',16,frame_step=1,finishes=finishes)

{'post':post,'orchard':orchard,'mill':mill,'flats':flats,'chapel':chapel,'station':station}[name]()
studio()
