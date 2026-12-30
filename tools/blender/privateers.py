"""Sky Harbor. Build the six miniatures using Blender 5.1.

blender -b -t 8 --python-exit-code 5 -P tools/blender/privateers.py -- skiff raider lion reaper gun keep --proof

X across, d toward the bow and viewer, v down. Every ship uses the
same scale as the drawing. Height 0 in Blender is the bottom of the keel.
"""
from pathlib import Path
from math import pi,tau,cos,sin,atan2,radians,degrees,sqrt,acos,asin,exp
import sys
from mathutils import Matrix,Vector,Quaternion
sys.path.insert(0,str(Path(__file__).resolve().parent))
from atelier import Model,bpy,BUILD
from turning import X,D,V,workshop

args=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []

# The web build skips sub-pixel edge rolls on stones and forged details.
# Make the regular .blend and poses before exporting this lighter skin.
low='--web' in args
GROUND=0
def P(x,d,v):return Vector((x,-d,GROUND-v))
def xyz(p):return p.x,-p.y,GROUND-p.z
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


def wire(label,mat,pts,g=2,n=10):
    return pipe(label,mat,[xyz(p) for p in pts],g,n)
def smoothpath(pts,k=20):
    axes=series([(i,*p) for i,p in enumerate(pts)])
    return [[fn(j*(len(pts)-1)/k) for fn in axes] for j in range(k+1)]
def ribbon(name,mat,positions,axis=(0,1,0),sides=14,steps=23,bevel=0,smooth=True):
    # Each point specifies the centroid and two radii transverse to the spine.
    path=smoothpath(positions,steps)
    c=[P(*p[:3]) for p in path]
    rings=[]
    for j,(_,_,_,rx,ry) in enumerate(path):
        u=(c[min(steps,j+1)]-c[max(j-1,0)]).normalized()
        v=u.cross(Vector(axis)).normalized()
        w=v.cross(u)
        rings.append([c[j]+v*rx*cos(i*tau/sides)+w*ry*sin(i*tau/sides) for i in range(sides)])
    return m.loft(name,mat,rings,bevel=0 if low else bevel,smooth=smooth)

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


def palette():
    global finishes,brass,alloy,wood,cloth,glass,paintwork
    global spin,cyl,tube,bead,box,dot,bolt,pipe,black,vein,gold,trim
    global oak,plank,cut,iron,steel,coat,flare,lamp,white,bone,teal,rope,scarlet,orange,felt
    finishes={}
    alloy=m.material('Polished metal','ffffff',.598,.336)
    wood=m.material('Varnish','ffffff',.116,.41)
    cloth=m.material('Flax','ffffff',.035,.545)
    glass=m.material('Iris','ffffff',.137,.21)
    paintwork=m.material('Lacquer','ffffff',.24,.355)
    def paint(name,rgb,s=wood,g=0):
        finishes[name]=s
        q=s.node_tree.nodes['Principled BSDF'].inputs
        return m.material(name,rgb,q['Metallic'].default_value,q['Roughness'].default_value,g)
    brass=paint('Naples gold','ef9e34',alloy)
    gold=paint('Filigree','ffd668',alloy)
    trim=paint('Oxide','97531d',alloy)
    black=paint('Sable','1d1415',cloth)
    vein=paint('Undercoat','381c1e',wood)
    oak=paint('Rosewood','8b3720')
    plank=paint('Teak','b45b30')
    cut=paint('Oak','643121')
    iron=paint('Gunmetal','3d3431',alloy)
    steel=paint('Weathered metal','916950',alloy)
    coat=paint('Walnut','523024',paintwork)
    flare=paint('Hot yellow','ffd15d',glass,1.52)
    lamp=paint('Lamplight','ff9516',glass,.93)
    white=paint('Muslin','faddae',cloth)
    bone=paint('Ivory','ffe1aa',paintwork)
    teal=paint('Ocean','237868',cloth)
    rope=paint('Oakum','d79141',cloth)
    scarlet=paint('Cardinal','b52213',cloth)
    orange=paint('Sunflower','ffae1c',cloth)
    felt=paint('Canvas','49413f',cloth)
    for mat in (oak,cut,plank,rope,white,teal,scarlet,orange,felt):toolmarks(mat,.548)
    spin,cyl,tube,bead,_,dot,bolt,pipe=workshop(m,P,brass)
    box=ashlar
def ashlar(tag,mat,c,dims,g=0):
    if g==0:return m.box(tag,mat,P(*c),dims)
    x,d,v=c
    a,b,z=[w/2 for w in dims]
    r=min(g,.702*min(a,b,z))
    # Explicit arrises on the timber and stone. Preserve the flat plane of
    # each block at glancing angles as well as the reflected line on its lip.
    def profile(t,h):
        u=a-t
        w=b-t
        q=r-t*.735
        return [P(x+i,d+j,v+h) for i,j in [
            (-u+q,-w),(u-q,-w),(u,-w+q),(u,w-q),(u-q,w),(-u+q,w),(-u,w-q),(-u,-w+q)]]
    return m.loft(tag,mat,[profile(r,-z),profile(0,-z+r),profile(0,z-r),profile(r,z)])
def stoneware(label,tint):
    finishes[label]=cloth
    return m.material(label,tint,.045,.54)
def lacquer(label,tint):
    finishes[label]=paintwork
    return m.material(label,tint,.376,.391)
def frame(label,mat,points,normal,profile,bevel=0):
    center=sum(points,Vector())/len(points)
    return m.loft(label,mat,[[center+k*(p-center)+d*normal for p in points] for d,k in profile],bevel)
def plaque(label,mat,a,p,pts,profile,bevel=0):
    n=P(sin(a),cos(a),GROUND)
    l=P(cos(a),-sin(a),GROUND)
    return frame(label,mat,[P(*p)+l*x-Vector((0,0,y)) for x,y in pts],n,profile,bevel)
def tapered_box(tag,mat,rings,b=0):
    return m.loft(tag,mat,[[P(x+u*w,d+i*h,v) for u,i in [(-1,-1),(1,-1),(1,1),(-1,1)]]
                           for x,d,v,w,h in rings],0 if low else b)
def moved(parts,pivot,R):
    for obj in m.parts[parts:]:
        for v in obj.data.vertices:v.co=pivot+R@(v.co-pivot)
def edge(label,mat,pts,r=1.5,n=8):
    return wire(label,mat,pts,r,n)
def rod(label,mat,a,b,r,k=None,n=12):
    return cap(label,mat,a,b,0,1,r,k,n)
def ring(label,mat,point,normal,r,g,n=24):
    u=normal.orthogonal().normalized()
    v=normal.cross(u).normalized()
    return wire(label,mat,[point+r*(u*cos(i*tau/n)+v*sin(i*tau/n)) for i in range(n+1)],g,8)

# Measurements from the profile sheets. All quantities except radius carry
# the same reference point as the ship. The three masts have a common rake.
# name       base   centre     balloon rx  rd  rz    deck  beam  stern    bow
fleet={
  'skiff': (270, -9,  90,    87,116,65,    224, 49, -94,  97),
  'raider':(607,-41, 414,    94,118,70,    562, 57,-136, 123),
  'lion':  (991,-52, 755,   102,126,73,    912, 73,-163, 142),
  'reaper':(1412,-62,1147,  105,131,77,   1300, 80,-174, 147)
}

def skinned(obj,weights):
    # The ends of every stay are fixed to the gas cell and the hull
    # separately. Bend the material continuously between the two joints.
    for g in list(obj.vertex_groups):obj.vertex_groups.remove(g)
    groups={}
    for v in obj.data.vertices:
        for name,w in weights(v.co):
            if w<=.000001:continue
            if name not in groups:groups[name]=obj.vertex_groups.new(name=name)
            groups[name].add([v.index],w,'REPLACE')
    return obj
def stay(label,mat,a,b,g,parent='Flight',child='Basket',twist=False):
    A,B=P(*a),P(*b)
    u=(B-A).normalized()
    v=u.orthogonal().normalized()
    w=u.cross(v)
    rings=[]
    steps=12 if not twist or low else 56
    for j in range(steps+1):
        t=j/steps
        ring=[]
        for i in range(9):
            k=i*tau/9
            r=g*(1+.156*cos(3*k+16*pi*t)) if twist and not low else g
            ring.append(A.lerp(B,t)+r*(v*cos(k)+w*sin(k)))
        rings.append(ring)
    obj=m.loft(label,mat,rings,smooth=True)
    def weights(p):
        t=clamp((p-A).dot(B-A)/(B-A).length_squared)
        return [(parent,1-t),(child,t)]
    skinned(obj,weights)
    return obj

def lamp_post(x,d,v,k=1,ember=False):
    def spun(mat,pts):
        spin('Lantern',mat,V,x,d,[(v+t*k,w*k) for t,w in pts],8)
    spun(iron if ember else trim,[(-15,1),(-10,5),(-8,12),(-6,12),(-5,9),(9,6),(10,8),(13,8),(14,4)])
    spun(flare,[(-5,9),(-3,8.9),(9,6.71)])
    for i in range(4):
        a=tau*i/4+.47
        rod('Frame',brass,(x+9*k*sin(a),d+9*k*cos(a),v-6*k),
                (x+6*k*sin(a),d+6*k*cos(a),v+11*k),1*k,n=7)
    spun(brass,[(-9,11),(-8.4,12.5),(-7.3,12.5),(-7,11)])
    sphere('Finial',gold,(x,d,v-15*k),k*2.63,12)
def herald(origin,axis,length,parent,id='Flag',pirate=True):
    # A ribbon of five joints, weighted by distance along the luff. This
    # also drives the small flag emblems on either face of the cloth.
    start=len(m.parts)
    flagP=P(*origin)
    u=Vector(axis).normalized()
    v=Vector((-u.y,u.x,0)).normalized()
    w=Vector((0,0,1))
    h=(29 if pirate else 32)*length/(80 if pirate else 105)
    def pos(t,e):
        end=t*(1-.18*(1-abs(e))*(t**6) if pirate else 1)
        return flagP+u*end*length+v*(5*sin(7*t)+4*sin(12*t))+w*(
            h*(.2*sin(6*t)+.093*sin(12*t)+e*.5*(1 if pirate else 1-t**2)))
    m.loft('Pennant',black if pirate else scarlet,[[pos(t,e)+v*n for e,n in
        [(-1,-.5),(-1,.5),(0,.67),(1,.5),(1,-.5),(0,-.67)]] for t in [.004+j*.993/45 for j in range(46)]],smooth=True)
    if pirate:
        for s in (-1,1):
            C=pos(.361,.16)+s*v
            def pt(a,b,c=0):return C+u*a*length*.013+w*b*length*.013+v*c*s
            normal=s*v
            frame('Crossbones',bone,[pt(x,y) for x,y in
                [(-7,4),(-4,7),(0,7.5),(6,6),(8,2),(7,-2),(4,-3),(3,-6),(-3,-6),(-4,-3),(-7,-2)]],
                normal,[(-1.5,.94),(1.5,1),(2.1,.91)])
            for j in (-1,1):
                q=pt(3.23*j,1.64,2.05)
                sphere('Orbits',black,xyz(q),2.01,10)
                edge('Bones',bone,[pt(-8,-8-3*j,1.8),pt(8,-8+3*j,1.8)],1.04,7)
    def pivot(j):return flagP+u*j*.25*length
    for j in range(5):
        prefix=id+str(j)
        m.bone(prefix,pivot(j),[],parent)
        pennants.append((prefix,j,u,w))
    def weights(p):
        t=4*clamp((p-flagP).dot(u)/length)
        i=min(3,int(t))
        return [(id+str(i),1+i-t),(id+str(i+1),t-i)]
    for obj in m.parts[start:]:skinned(obj,weights)
    part(parent)
def jack():
    top=by-rz
    if name=='skiff':
        pos=0,stern+9,deck-27
        part('Basket')
        rod('Mast',cut,(0,stern+9,deck-19),(0,stern-2,deck-80),3.5,2.8)
        sphere('Gold ball',brass,(0,stern-2,deck-80),5.3)
        herald((0,stern+1,deck-58),(-.986,1,0),89,'Basket')
    else:
        part('Flight')
        cyl('Crown',metal,V,0,bd,top-6,top+3,15,1.27)
        rod('Mast',trim,(0,bd,top),(0,bd-4,top-45),3.88,2.94)
        cyl('Ring',gold,V,0,bd-2,top-13,top-7,6,.88)
        sphere('Gold ball',brass,(0,bd-4,top-46),5.7,18)
        herald((0,bd-3,top-30),(-1,1,0),98,'Flight')

def gas_cell():
    # Meridian seams and twelve pressurized gores.
    part('Flight')
    N=16 if name=='lion' else 12
    step=tau/N
    def loc(a,t,r=0):
        b=r+2.15*(abs((cos if name in ("raider","lion") else sin)(a*N/2))**.625)*cos(t)**2
        return P((rx+b)*cos(t)*sin(a),bd+(rd+b)*cos(t)*cos(a),by+(rz+b)*sin(t))
    def skin(tag,mat,a,b,u,w,clearance=-.4,nu=7,nv=23):
        m.loft(tag,mat,[[loc(a+(b-a)*i/nu,u+(w-u)*j/nv,clearance+t)
            for t,indices in [(0,range(nu+1)),(-2,reversed(range(nu+1)))] for i in indices]
            for j in range(nv+1)],smooth=True)
    def pin(a,t,size):
        c=loc(a,t,0)
        n=P(sin(a)*cos(t),cos(a)*cos(t),GROUND+sin(t)).normalized()
        A=xyz(c-1.5*n)
        B=xyz(c+7*n)
        cap('Washer',iron if boss else trim,A,B,.05,.54,1.03*size,n=19)
        cap('Washer',brass,A,B,.38,.68,size*.898,n=18)
        sphere('Cabochon',gold,xyz(c+4*n),size*.62,13)
        return xyz(c+3*n)
    for i in range(N):
        a=i*step-(step*.5 if name in ("raider","lion") else 0)
        mat=orange if name=='skiff' else felt if boss else (scarlet if name=='raider' else teal) if (i%2 if name=="raider" else not i%2) else white
        skin('Gore',mat,a,a+step,-1.566,1.566)
        edge('Welt',trim if mat==orange else cut if mat==white else black,
             [loc(a,-1.544+3.09*j/30) for j in range(31)],1,6)
        if name=='skiff':
            skin('Crown',scarlet,a,a+step,-1.551,-.783,1.9,6,9)
            edge('Lip',oak,[loc(a+step*j/8,-.78,1.5) for j in range(9)],1.56)
        if not i%2 or name=='skiff':
            edge('Braids',metal if not boss else steel,
                [loc(a,-1.547+3.09*j/40,1.42) for j in range(41)],1.67,7)
            pin(a,0,9.63 if not i%2 else 6.5)
            if boss or not i%2:
                for t in [-.69,.4]:bolt(xyz(loc(a,t,3)),1.85,brass)
        if boss and not i%2:
            c=loc(a,-.728)
            v=P(sin(a)*.69,cos(a)*.69,GROUND-.78)
            A,B=xyz(c-v),xyz(c+26*v)
            cap('Pad',iron,A,B,0,.21,12,n=18)
            cap('Flange',steel,A,B,.12,.266,11,10,19)
            cap('Spine',steel,A,B,.2,1,9,.39,16)
            edge('Swag',brass,[loc(a+2*step*j/26,.5*sin(pi*j/26),4+12*sin(pi*j/26)) for j in range(27)],2.1)
    for mat,k,g in [(iron if boss else trim,2,6.16),(metal,3,4.29)]:
        # A flat belt hugs the entire envelope.
        m.loft('Cingulum',mat,[[P((rx+r)*sin(a),bd+(rd+r)*cos(a),by+h*g)
            for h,r in [(-1,k-3),(-1,k),(-.73,k+1),(.73,k+1),(1,k),(1,k-3)]]
            for a in [tau*j/96 for j in range(97)]])
    for i in range(N):
        a=step*(i+(.5 if boss or name=="skiff" else 0))
        bolt((sin(a)*(rx+4),bd+cos(a)*(rd+4),by),1.63,brass)
    if boss or name=='skiff':
        for k,j,mat in [(-3.41,-.415,scarlet if boss else white),(-2.85,.362,scarlet),(1.12,-.331,scarlet if boss else white),(4,.36,scarlet if boss else white)]:
            a=k*step+.036
            b=a+.394
            t=j-.244
            end=j+.247
            skin('Patch',mat,a,b,t,end,1.68,6,7)
            for i in range(5):
                u=t+.05+i*.092
                for e in [a,b]:
                    edge('Stitch',rope if boss else cut,[loc(e-.037,u,3),loc(e+.012,u+.009,3.69),loc(e+.063,u+.016,3)],.79,5)
    cyl('Crown',brass,V,0,bd,by-rz-4,by-rz+3,9,1.53)
    cyl('Valve',trim,V,0,bd,by+rz-2,by+rz+6,9,1.33)
    if name=='skiff':
        sphere('Acorn',brass,(0,bd,by-rz-10),6.82,19)
    part('Basket')
    for s in (-1,1):
        for j,(off,where,high) in enumerate([(-.624,.111,32),(-.21,.37,27),(.31,.539,6),(.773,.75,5)]):
            a=acos(off)*s
            t=.681 if j in (0,3) else .121
            part('Flight')
            A=pin(a,t,4.92)
            part('Basket')
            p=flank(s,where,.017)
            B=xyz(p+Vector((0,0,high)))
            stay('Shroud',rope,A,B,1.97,twist=True)
            bolt(B,5,brass)
            edge('Lashing',cut,[p-Vector((0,0,4)),P(*B)],3.5)
    if name!='skiff':canvas(loc)
    jack()
def canvas(loc):
    part('Basket')
    root=(0,bow-44,deck-8)
    point=(0,bow+58,deck-(53 if large else 41))
    tip=P(*point)
    rod('Bowsprit',plank,root,point,4.71,2.8)
    for k in [.17,.54,.88,.972]:
        cap('Footrope',metal,root,point,k-.035,k+.018,8-3*k,n=16)
    for s in [-1,1]:
        # An outer jib at the bow and an inner, shorter wing sail.
        for j in range(2):
            t=.512 if j else .052
            a=s*(.994 if j else .471)
            A=loc(a,t)
            B=P(s*(rx+9-j*23),bow-28-j*64,deck-(40 if large else 29))
            C=tip+Vector((38*s,14,4)) if not j else P(s*(beam-16),bow-20,deck-(37 if large else 24))
            part('Flight')
            bolt(xyz(A),4.2,metal)
            part('Basket')
            for Q in (B,C):
                stay('Stay',rope,xyz(A),xyz(Q),1.13)
                bolt(xyz(Q),3.11,brass)
            edge('Yard',cut,[B,flank(s,.77,.012)],2.14)
            edge('Sheet',trim,[C,tip],1.07)
            def sail(t,u):
                p=A.lerp(B.lerp(C,u),t)
                sag=sin(pi*u)*t
                p.z+=sag*11
                p.x+=s*(9*sin(pi*t)+3*sag)
                p.y+=16*sin(pi*t)
                if boss:p.z-=t**7*(2+21*max(0,cos(7*pi*u))**5)
                return p
            start=len(m.parts)
            ts=[.019+.963*i/15 for i in range(16)]
            m.loft('Jib',scarlet if boss else white,[[sail(t,i/20)+Vector((s*g,0,0))
                for g,indices in [(.643,range(21)),(-.643,reversed(range(21)))] for i in indices] for t in ts],smooth=True)
            for u in [0,.28,1]:
                edge('Seam',oak if boss else rope,[sail(t,u) for t in ts],.73,6)
            edge('Hem',oak if boss else rope,[sail(.981,i/23) for i in range(24)],.86,7)
            def weights(p):
                t=clamp((A.z-p.z)/(A.z-C.z))
                return [('Flight',1-t),('Basket',t)]
            for obj in m.parts[start:]:skinned(obj,weights)

def carvel():
    global flank
    # Plank seams follow the rise toward the bow. The lower frames draw
    # inward and a distinct keel continues under the entire ship.
    width=curve([(0,.68),(.092,.887),(.39,1),(.655,.947),(.796,.81),(.91,.496),(1,.03)])
    rise=curve([(0,6),(.33,-3),(.625,-3),(.795,1),(.925,9),(1,19)])
    tumble=curve([(0,.974),(.16,1),(.59,.886),(.828,.696),(.945,.492),(1,.113)])
    def station(s,u,v,lip=0):
        r=rise(u)
        d=stern+u*(bow-stern)+clamp(v)**1.91*(.132-u**4*.369)*(bow-stern)
        y=deck+(GROUND-deck)*v-r*(1-v*.86)-v**4*7.5*(1-clamp(u*4))**2-2.36*v*sin(pi*u)
        return P(s*(tumble(v)*width(u)*beam+lip),d,y)
    flank=station
    def band(tag,mat,v1,v2,lip,steps=3,n=28):
        m.loft(tag,mat,[[station(s,u,v,w) for s in (-1,1)
            for i in (range(n+1) if s==1 else reversed(range(n+1))) for u in [i/n]]
            for v,w in [(v1,lip-1.3),(v1+.017,lip-.3)]+[
                (v1+.026+(v2-v1-.052)*k/steps,lip+.357*sin(pi*k/steps)) for k in range(steps+1)]
                +[(v2-.015,lip-.3),(v2,lip-1.23)]],smooth=True)
    n=9 if large else 5
    band('Mortise',vein,.01,.998,-1.4,21)
    for i in range(n):
        band('Strake',cut if boss and i%3 else (oak,cut,plank)[i%3],
             i/n+.004,(i+1)/n-.005,0)
    band('Bulwark',iron if boss else trim,-.045,.095,3.886)
    band('Rails',metal,-.085,.043,5.04)
    band('Sole',iron if boss else trim,.93,1.013,1.381)
    for s in [-1,1]:
        # Thwart braces and rivets.
        for j in range(7):
            u=.07+.1193*j
            pt=station(s,u,.022,5.22)
            bolt(xyz(pt),2.17,brass)
            if j!=6 and j>=3:
                p=pt+Vector((-s*4,0,3))
                q=p+Vector((-s*1,0,15))
                edge('Rail post',cut,[p,q],3.1)
                bolt(xyz(q),3.23,brass)
        edge('Gunwale',metal,[station(s,.412+.007*j,0,1.4)+Vector((0,0,16)) for j in range(45)],2.46)
    pts=[]
    for j in range(16):
        v=-.043+j*.069
        q=station(1,1,v if v>0 else 0)
        q.y-=2
        pts.append((0,-q.y,GROUND-q.z,6+1*v,5.8))
    ribbon('Stem',metal,pts,(1,0,0),10,30)
    lo=station(1,1,.979)
    edge('Keel',trim,[P(0,stern+33,GROUND-5),P(0,-lo.y,GROUND-3)],4.92)
    for s in [-1,1]:
        v=0 if not large else .44
        if large:
            band_points=[station(s,.01+j*.0224,v,1.8) for j in range(45)]
            edge('Wale',metal,band_points,4.1)
            edge('Lip',gold if not boss else brass,[p+Vector((0,0,2.9)) for p in band_points],1.13)
        a=station(s,.771,v,3)
        t=station(s,.802,v-.052,3)
        rim=[t+Vector((s*2,6*cos(.314*j),6*sin(.314*j)+4))*(1-.033*j) for j in range(31)]
        edge('Scroll',metal,rim,2.5)
    # A recessed deck surface just inside the plated edge.
    for i in range(15):
        u=.015+i*.063
        p=station(1,u,.007)
        q=station(1,u+.061,.007)
        x,d,y=xyz(p)
        a,b,v=xyz(q)
        box('Deck',plank if i%2 else oak,(0,(d+b)/2,(v+y)/2),(min(x,a)*1.92,b-d,3),.43 if not low else 0)

def casement(p,a,r,h,ember=False):
    # A round-topped light. Horizontal and vertical muntins project
    # out of the glazing to break up bright reflections at close range.
    x,d,v=p
    arch=[(-r,h/2)]+[(r*cos(i*pi/12),-h/2-r*sin(i*pi/12)) for i in reversed(range(13))]+[(r,h/2)]
    for mat,profile in [(vein,[(-3,1.38),(1,1.34),(2.5,1.25)]),
                (metal,[(2,1.23),(3.66,1.23),(4.2,1.082)]),
                (scarlet if ember else lamp,[(3.6,1),(4.81,1)])]:
        plaque('Arched window',mat,a,p,arch,profile)
    n=P(sin(a),cos(a),GROUND)
    u=P(cos(a),-sin(a),GROUND)
    z=Vector((0,0,1))
    c=P(x,d,v)+5*n
    edge('Mullion',trim,[c-z*h*.56,c+z*(h*.5+r)],1.29)
    for i in (0,.5):edge('Bars',trim,[c-r*u+z*h*i,c+r*u+z*h*i],1.21)
    edge('Sill',metal,[c-u*1.42*r-z*h*.65,c+u*1.42*r-z*h*.65],1.92)
def broadside():
    if not large:return
    for s in [-1,1]:
        for y in ([.246] if boss else [.235,.63]):
            for i in range(3):
                u=.242+i*.19
                p=flank(s,u,y)
                x,d,v=xyz(p)
                x-=2*s
                box('Gun port',iron if boss else trim,(x,d,v),(9,30,23),1.3)
                box('Socket',vein,(x+4*s,d,v),(6,24,18),1.17)
                cyl('Cannon',iron,X,d,v,x,x+s*21,8.74,1)
                tube('Mouth',steel,X,d,v,x+16*s,x+22*s,5.1,9.15,1.13,23)
                cyl('Bore',black,X,d,v,x+20*s,x+21*s,5.7,.34,22)
                for a in [-1,1]:bolt((x+6*s,d+a*12,v+8),1.41,brass)
        if boss:
            for u in [.236,.474,.672]:
                p=flank(s,u,.647)
                c=p+Vector((s*21,17,-13))
                rod('Spike',steel,xyz(p),xyz(c),9,.24,17)
                ring('Washer',iron,p,Vector((s,0,0)),10,4,18)
def pirate_deck():
    part('Basket')
    h=54 if large else 37 if name=='raider' else 33
    k=deck-h
    depth=(bow-stern)*(.358 if name!='skiff' else .306)
    d=stern+.5*depth
    w=beam*.792
    def layer(label,mat,y,width,reach,t):
        box(label,mat,(0,d,y),(2*width,depth+reach,t),2.7 if not low else .93)
    tapered_box('Quarterdeck',oak if not boss else coat,
        [(0,d,k,w*1.02,depth*.525),(0,d,deck+3,w*.936,depth*.45)],2.83)
    layer('Lintel',iron if boss else cut,k+4,w+3,7,9)
    layer('Balcony',metal,k,w+6,10,7)
    layer('Transom',metal,deck-2,w+5,10,7)
    for s in [-1,1]:
        for i in range(1 if name=='skiff' else 2):
            z=d if name=='skiff' else d+(.5-i)*27
            casement((s*w,z,k+h*.633),s*pi/2,8 if large else 6.4,h*.345,boss)
        for j in [-1,1]:
            rod('Corner brace',metal,(s*w,d+j*(depth*.47),k),(s*(w-1.5),d+j*depth*.429,deck),4.7,3.27)
        if not boss:casement((s*w*.32,stern-2,k+h*.65),pi,9.4 if large else 5.68,h*.436)
        if large or name=='raider':
            p=P(s*(w+(25 if large else 13)),stern+17,k-12)
            edge('Bracket',metal,[P(w*s,stern+16,k+6),p],2.5)
            lamp_post(*xyz(p),1.24 if large else .63,boss)
        if boss:
            for j in range(5):
                box('Fin',iron,(s*w,stern+4+j*21,k-9),(12,12,18),1.24)
                box('Cap',steel,(s*w,stern+4+j*21,k-16),(12.4,12.4,4),.45)
        else:
            for i in range(5):
                z=stern+i*depth/4
                cyl('Post',brass,V,s*w,z,k-17,k,2.52,.8,10)
            rod('Crest',trim,(s*w,stern,k-16),(s*w,stern+depth,k-16),2.1)
    if boss:
        casement((0,stern,k+h*.606),pi,12,19,True)
    for s in [-1,1]:
        x=s*w*.292
        d0=stern+depth+22
        cyl('Barrel',cut,V,x,d0,deck-27,deck,13,1.43,16)
        for u in [.097,.783]:
            cyl('Hoop',steel,V,x,d0,deck-25+22*u,deck-21+22*u,13.88,.77,18)
    for i in range(2 if not large else 0):
        p=flank(-1 if i==0 else 1,.464,.138,4)
        for j in range(3):ring('Hawser',rope,p+Vector(((2-4*i)*j,0,0)),Vector((1,0,0)),11-j*2.49,1.65,19)
    broadside()
    v=deck-46 if not large else deck-65
    cyl('Sampson post',metal,V,0,bow-28,v+11,deck-5,3.17,.94)
    lamp_post(0,bow-28,v,1,boss)
    if not large:
        lamp_post(0,stern-5,k-12,.853)
        cap('Curl',metal,(0,bow-28,deck-7),(0,bow+28,deck-12),0,1,6,3.5)
    else:
        figurehead()
        # A bronze gallery and central seal visible on the transom.
        box('Aftercastle',coat,(0,stern+6,deck+19),(2*w-9,23,49),3)
        for u in (deck-1,deck+41):
            box('Stern band',metal,(0,stern-3,u),(2*w+3,14,8),2)
        for s in (-1,1):
            p=P(s*(w-4),stern,deck-3)
            q=P(s*(w-22),stern+13,GROUND-14)
            edge('Bracket',metal,[p,p+Vector((0,-6,-42)),q],5)
            for j in range(2):bolt((s*(w-4),stern-10,deck+j*37),3.42,brass)
            if boss:
                for u in (.14,.59):
                    x,y,h=xyz(flank(s,u,.064,3))
                    rod('Spikes',steel,(x,y,h),(x+s*20,y-8,h-12),7,.2)
        if not boss:sun(0,stern-9,deck+20,.56,7,180)
        else:
            casement((0,stern-11,deck+17),pi,9,15,True)
            box('Watchtower',iron,(0,d,k-14),(46,53,31),3)
            for x in [-16,0,16]:box('Crenellation',steel,(x,d-17,k-32),(10,15,16),1)
        cyl('Mast',metal,V,0,d,k-34,k,7.36,1.4)
        lamp_post(0,d,k-37,.923,boss)

def figurehead():
    head=bone if boss else lacquer("Mane","f6b838")
    d=bow+13
    v=deck+9
    def pt(x,a,b):return (x,d+a,v+b)
    def sculpt(label,mat,x,a,b,rx,rd,rv,n=22):
        return rounded(label,mat,pt(x,a,b),rx,rd,rv,n,n//2)
    def stroke(label,mat,points):
        ribbon(label,mat,[(*pt(x,a,b),w,h) for x,a,b,w,h in points],sides=12,steps=14)
    sculpt('Skull',head,0,0,-13,31,30,27,36)
    sculpt('Jaw',head,0,6,18,22,18,18)
    sculpt('Roar',black,0,16,11,20,18,18)
    sculpt('Tongue',vein,0,29,19,11,5.43,4.32)
    for s in [-1,1]:
        cuff=iron if boss else trim
        for mat,a,rx0,ry0 in [(cuff,24,11,9),(black,27,9,7),
                            (lamp if boss else flare,29,3.1,3.41)]:
            sculpt('Socket',mat,12*s,a,-13,rx0,4,ry0)
        stroke('Brow',head,[(0,27,-19,3,3),(11*s,28,-24,5,4),(22*s,20,-26,5,4),(29*s,12,-27,1,1)])
        stroke('Cheek',head,[(23*s,13,-14,5,5),(26*s,15,-4,7,6.87),(19*s,23,1,4,4)])
        stroke('Jawbone',head,[(22*s,10,4,4,4),(16*s,28,22,5,6),(0,31,26,5,6)])
        for i in range(3):
            x=s*(4.43+i*5.67)
            rod('Tooth',bone,pt(x,35-i*2,-1),pt(x,35-i*2,6+(8 if i==2 else 0)),3.41,.23)
            rod('Tooth',bone,pt(x,32-i,23),pt(x,31-i,18-(4 if i==1 else 0)),3.22,.18)
        if boss:
            stroke('Temple',bone,[(19*s,0,-23,13,9),(25*s,-21,-33,6,5),(41*s,-68,-54,.4,.4)])
            stroke('Cheek',bone,[(22*s,12,-5,5,7),(30*s,-9,0,6,6),(44*s,-53,-16,.3,.3)])
            sculpt('Nose',black,3*s,31,-4,2.7,5,5)
        else:
            for i in range(5):
                a=i*.67
                x=32*sin(a)+6
                b=-cos(a)*35-8
                offset=sin(i*4)*4
                stroke('Mane',head if i%2 else brass,[(x*s,3,b,9,8),((x+5)*s,-12,b-5,10,9),
                    ((x+7)*s,-26,b+3,6,6),((x+8)*s,-49,b-4,5,3.86),((x+4)*s,-70+offset,b-8,.32,.33)])
            sculpt('Whiskers',head,8*s,30,-4,11.3,13.1,6.78)
            sculpt('Nose',trim,4*s,41,-7,4.84,3.52,3.62)
            stroke('Beard',brass,[(22*s,1,13,7,8),(24*s,-3,25,6,7),(15*s,-27,46,.3,.3)])
    stroke('Chin',head,[(0,27,26,10,7),(0,18,35,8,6),(0,4,51,.52,.56)])
def vessel():
    global GROUND,bd,by,rx,rd,rz,deck,beam,stern,bow,large,boss,metal
    GROUND,bd,by,rx,rd,rz,deck,beam,stern,bow=fleet[name]
    boss=name=='reaper'
    large=boss or name=='lion'
    metal=steel if boss else brass
    m.bone('Flight',P(0,bd,by),[])
    m.bone('Basket',P(0,bd,by+rz),[],'Flight')
    carvel()
    pirate_deck()
    gas_cell()

def sun(x,d,v,s=1,r=22,angle=0):
    # Rays in alternating lengths, local normal points in d.
    first=len(m.parts)
    cyl('Medallion',trim,D,x,v,d-5*s,d+3*s,r*1.31,1.5*s,32)
    bead('Sunburst',gold,D,x,v,d+3*s,r*1.065,2.2*s,36)
    rounded('Sun',brass,(x,d+3*s,v),r,.468*r,r,26,12)
    for i in range(16):
        a=i*tau/16
        u=sin(a)
        w=cos(a)
        A=(x+r*1.19*u,d,v+r*1.19*w)
        B=(x+r*(1.86 if i%2 else 2.42)*u,d-1*s,v+r*(1.86 if i%2 else 2.42)*w)
        rod('Ray',gold,A,B,r*(.216 if i%2 else .277),r*.014,6)
    if angle:moved(first,P(x,d,v),rotation('Z',angle))
def carriage():
    part('Recoil')
    box('Bed',cut,(0,-36,865),(192,330,61),12)
    box('Transom',oak,(0,118,857),(204,42,86),9)
    cyl('Tail',oak,X,-186,928,-89,89,43,6,32)
    box('Tail cap',oak,(0,-191,910),(167,76,45),4)
    box('Handle',plank,(0,-182,896),(181,79,37),6)
    box('Crosspiece',plank,(0,-159,859),(153,90,32),6)
    box('Limber',oak,(0,-132,841),(151,47,33),6)
    cyl('Trunnion',brass,X,23,742,-92,92,25,3)
    spin('Saddle',oak,D,0,743,[(-95,42),(-75,58),(72,57),(89,42)])
    box('Crossbeam',oak,(0,48,802),(141,94,91),12)
    cyl('Lodge',trim,X,23,742,-99,99,19,3)
    cyl('Axle',trim,X,56,862,-172,172,19,2.83)
    box("Lintel",plank,(0,139,864),(126,8,46),4)
    sun(0,148,843,.84,13)
    for i in (-1,1):bolt((i*93,110,815),7,brass)
    for s in (-1,1):
        points=[(-211,908),(-204,849),(-181,827),(-130,824),(-105,808),(-83,772),(-78,747),
                (-54,735),(3,734),(21,719),(85,718),(107,731),(114,891),(-103,892),(-161,920)]
        for mat,k,lo,hi in [(oak,1,60,89),(cut,.881,89,92),(plank,.812,92,94),(oak,.745,94,97)]:
            frame('Stock',mat,[P(0,d,v) for d,v in points],Vector((s,0,0)),[(lo,k),(hi,k*.988)],4.75)
        for d,v,w in [(-189,919,86),(132,862,47)]:
            box('Corner cap',brass,(84*s,d,v),(47,w,54),6.3)
            bolt((s*84,d+(w/2 if d>0 else -w/2),v),8.64,gold)
            bolt((s*108,d+8,v),8.29,brass)
            if d<0:bolt((s*108,d-19,v),8,brass)
        m.bone('Wheel'+str(s),P(134*s,56,862),[],'Recoil')
        def wheel(tag,mat,a,b,r,e=2.8):
            cyl(tag,mat,X,56,862,s*a,s*b,r,e,40)
        tube('Felloe',cut,X,56,862,111*s,155*s,79,108,6,64)
        tube('Tyre',trim,X,56,862,113*s,153*s,100,109,2.51,64)
        tube('Face',brass,X,56,862,151*s,158*s,81,106,2.69,64)
        tube('Rim',brass,X,56,862,119*s,149*s,105,111,2,64)
        for r in [82,105]:bead('Rolled edge',gold,X,56,862,157*s,r,1.47,64)
        for i in range(8):
            a=i*pi/4
            q=lambda r:(133*s,56+r*sin(a),862+r*cos(a))
            if i<4:
                start=len(m.parts)
                box('Spoke',oak,q(0),(27,20,171),4.73)
                box('Veneer',plank,(146*s,56,862),(3,13,170),1.37)
                moved(start,P(*q(0)),rotation('X',degrees(a)))
            u=90 if i%2 else 94
            bolt((158*s,56+u*sin(a),862+u*cos(a)),5.43 if not i%2 else 3.2,brass)
            bolt(q(110),5.95,brass)
        wheel('Hub',trim,104,164,31)
        wheel('Flange',brass,161,168,26)
        wheel('Pad',cut,167,171,22)
        rounded('Hub cap',brass,(170*s,56,862),12,20,20)
        part('Recoil')

def artillery():
    global GROUND
    GROUND=972
    m.bone('Recoil',P(0,56,862),[])
    carriage()
    d0,v0=0,689
    m.bone('Barrel',P(0,d0,v0),[],'Recoil')
    start=len(m.parts)
    verdigris=lacquer('Bottle green','286560')
    patina=lacquer('Enamel','16443d')
    scales=lacquer('Scales','2e5852')
    bevel=lacquer('Strain','08241f')
    spin('Chamber',bevel,D,0,v0,[(-158,5),(-156,38),(-141,56),(-119,67),(-96,70),
            (-44,73),(75,71),(192,68),(225,69),(242,73)],64)
    tube('Barrel',patina,D,0,v0,173,258,56,70,3.5,64)
    cyl('Aperture',black,D,0,v0,198,245,58,2,64)
    tube('Bore',iron,D,0,v0,244,265,55,68,3,64)
    for i in range(14):
        z=i*25-131
        def radius(z):
            return curve([(-149,54),(-125,69),(-80,74),(-50,75),(0,76),(196,70),(255,77)])(z)
        N=15
        for j in range(N):
            a=(j+.5*(i%2))*tau/N
            w=tau*.94/N
            # Deep cast, overlapping lozenges. Curved across the barrel,
            # each with a rolled forward edge.
            def p(u,k,r):
                b=a+u*w
                reach=z+20*k
                rad=radius(reach)+r
                return P(rad*cos(b),reach,v0+rad*sin(b))
            m.loft('Scale',(scales,verdigris,patina)[(i+j%5)%3],
                [[p(u,k,r-t) for u,t in [(-h,1),(-h*.74,0),(0,-.5),(h*.74,0),(h,1),(h*.7,5),(-h*.7,5)]]
                    for k,h,r in [(-1,.04,-1),(-.4,.46,.4),(.229,.532,3),(.875,.169,4),(1,.061,3.65)]],
                    smooth=True)
    for z,r in [(-86,82),(121,78),(244,83)]:
        tube('Band',trim,D,0,v0,z-18,z+17,r-18,r-1,3.45,60)
        tube('Band',brass,D,0,v0,z-14,z+14,r-7,r,2.53,60)
        for j in [-1,1]:bead('Rim',gold,D,0,v0,z+j*14,r-1,2,64)
        if z!=244:
            for i in range(12):
                a=i*tau/12
                bolt((r*cos(a),z,v0+r*sin(a)),5 if i%3==0 else 3.47,brass)
    tube('Crown',brass,D,0,v0,249,269,56,80,4,72)
    bead('Muzzle',gold,D,0,v0,268,60,1.57,64)
    bead('Rolled edge',gold,D,0,v0,268,75,1.8,64)
    cyl('Breech',brass,D,0,v0,-165,-145,47,4)
    cyl('Knob',iron,D,0,v0,-185,-157,31,4)
    cyl('Base',brass,D,0,v0,-193,-178,33,4)
    for s in (-1,1):
        sun(s*76,20,v0-5,1,20,90*s)
    rod('Vent',steel,(0,-142,v0-19),(0,-166,v0-65),18,12)
    fuse=smoothpath([(0,-161,v0-55),(0,-172,v0-86),(-1,-185,v0-110),
                     (0,-199,v0-115),(0,-214,v0-119)],32)
    for i in range(3):
        edge('Twisted fuse',rope if i<2 else brass,[P(x,d,v)+Vector((4*cos(t),4*sin(t),-3*sin(t)))
                for j,(x,d,v) in enumerate(fuse) for t in [j*.574+tau*i/3]],4.1,7)
    q=P(*fuse[-1])
    m.bone('Ember',P(0,0,0),[],'Barrel')
    sphere('Glow',flare,xyz(q),6.65)
    for i in range(9):
        a=i*tau/9
        p=q+Vector((sin(a),-cos(a),sin(3*a+.57)))*(23 if i%2 else 16)
        rod('Spark',lamp,xyz(q.lerp(p,.131)),xyz(p),2.6,.215,8)
    R=rotation('X',-13)
    pivot=P(0,d0,v0)
    moved(start,pivot,R)
    m.bones['Ember']=pivot+R@(q-pivot)

def fire(t):
    # The firing impulse at frame 18 pushes the carriage backwards.
    j=f-1
    recoil=ease(16,18,j)*(1-ease(19,39,j))
    travel=33*recoil+sin((j-16)*.77)*2*recoil
    for s in (-1,1):rotate('Wheel'+str(s),x=-degrees(travel/110))
    rotate('Recoil',delta=(0,travel,0))
    rotate('Barrel',x=-9.2*recoil+3.2*ease(21,28,j)*(1-ease(28,36,j)),delta=(0,20*recoil,0))
    key('Ember',about(m.bones['Ember'],rotation('Y',degrees(t)*3) @
            Matrix.Scale(.48+.27*sin(9*t)+1.54*ease(7,16,j)*(1-ease(17,20,j)),3)))

def castle():
    global GROUND
    GROUND=490
    # Castle model centred on the same grid intersection as the keep.
    # Curved stones sit on real radial courses and wrap continuously.
    kiln=[stoneware('Ochre '+str(i),c) for i,c in enumerate(
           ('dfa254','ecae55','edaf5b','eca953','e1a059','f4b760'))]
    mortar=stoneware('Burnt sienna','9a542c')
    lintel=stoneware('Yellow stone','ffc768')
    cerulean=lacquer('Crest','007866')
    roof=[lacquer('Terra '+str(i),c) for i,c in enumerate(('dd3c18','ea5020','d1361b','de4423'))]
    for mat in kiln+roof+[mortar,lintel]:toolmarks(mat,.383)
    def stone(i,j):return kiln[(i*17+j*5+(i*j)%3)%len(kiln)]
    def sector(tag,mat,x,d,a,b,r1,r2,v,h,bevel=1.66):
        steps=2 if low else 5
        rings=[]
        for j in range(steps+1):
            t=a+(b-a)*j/steps
            rings.append([P(x+sin(t)*r,d+cos(t)*r,v+q) for r,q in [
                (r1,0),(r2,0),(r2,h),(r1,h)]])
        m.loft(tag,mat,rings,0 if low else bevel)
    def layer(x,d,y,n,r,h,row=0,gap=.008,omit=0):
        for i in range(n):
            if omit and i%omit:continue
            a=(i-(.5 if row%2==0 else 0))*tau/n
            sector('Masonry',stone(i,row),x,d,a+gap,a+tau/n-gap,r-18,r,y,h-(.69 if low else 0),2.42)
    def roof_tile(x,d,top,r,h,k,n):
        for i in range(n):
            a=tau*(i+k*.5)/n
            rings=[]
            for j in range(6):
                t=a+tau*.973*j/(n*5)
                rings.append([P(x+sin(t)*u,d+cos(t)*u,v+top-1.23*sin(j*pi/5))
                    for u,v in [(r-23,h-8),(r-18,-2),(r-15,-3),(r-5,h*.51),(r+1.5,h-4),
                         (r+1.6,h-1),(r-.4,h),(r-4,h),(r-11,h-2)]])
            m.loft('Shingle',roof[(i+k*2)%4],rings,0 if low else .662,True)
    def lancet(x,d,a,y,w=11,h=31):
        p=(x,d,y)
        for mat,k,z in [(mortar,1.62,1.3),(lintel,1.56,3.6),(mortar,1.047,4.45),(black,.88,4.86)]:
            arch=[(-w,h/2)]+[(w*cos(j*pi/10),-h/2-w*1.42*sin(j*pi/10)) for j in reversed(range(11))]+[(w,h/2)]
            plaque('Arrow slit',mat,a,p,arch,[(z-6,k),(z,k),(z+1,k*.925)])
        center=P(*p)+P(sin(a),cos(a),GROUND)*4.86
        l=P(cos(a),-sin(a),GROUND)
        start=len(m.parts)
        box('Sill',lintel,xyz(center-Vector((0,0,.634*h))),(w*3.41,10,8.3),2.64)
        moved(start,center,rotation('Z',degrees(a)))
    def tower(x,d):
        cyl('Foot',mortar,V,x,d,287,488,59,1)
        layer(x,d,455,12,70,34)
        for j in range(5):layer(x,d,454-(j+1)*30,12,62+(5-j)*.63,30,j)
        cyl('Cornice',mortar,V,x,d,291,316,68,4,48)
        layer(x,d,279,12,75,30,1)
        layer(x,d,259,16,75,22,0,.016,2)
        cyl('Platform',kiln[3],V,x,d,276,285,66,4)
        cyl('Eaves',oak,V,x,d,253,281,48,4)
        cyl('Eaves',brass,V,x,d,261,270,51,3)
        spin('Roof',oak,V,x,d,[(194,7),(212,23),(232,37),(256,58),(262,45)],40)
        for j in range(3):roof_tile(x,d,193+j*20,26+j*16,28,j,10+3*j)
        for v,r,h in [(189,14,13),(158,6.1,34)]:
            cyl('Final',brass,V,x,d,v,v+h,r,3.02,20)
        sphere('Acorn',brass,(x,d,157),9.44,20)
        for a in [0,pi/2,-pi/2,pi]:
            if d*cos(a)+x*sin(a)<0:continue
            a+=.414*sign(x*d)*(1 if abs(sin(a))<.5 else -1)
            lancet(x+64*sin(a),d+64*cos(a),a,380,10,34)
        if d<0:herald((x,d,175),(.94,-.32,0),105,'Root','Flag'+str(x),False)
    def sign(a):return 1 if a>0 else -1
    box("Inner keep",mortar,(0,0,391),(368,368,188),6)
    for i in range(9):
        for j in range(9):box('Paving',stone(i,j),((i-4)*39,(j-4)*39,296),(39,39,13),.788 if low else 2)
    for x in [-143,143]:
        for d in [-143,143]:tower(x,d)
    for k in range(4):
        first=len(m.parts)
        for j in range(7):
            for i in range(7):
                x=(i-3-(.5 if j%2 else 0))*44
                if k==0 and abs(x)<56 and j<4:continue
                box('Block',stone(i,j),(x,178,447-j*24),(44,32,24),.55 if low else 2.3)
        for i in range(7):
            box('Footing',stone(i,1),((i-3)*46,181,473),(46,36,34),2.77)
            box('Cornice',stone(i,2),((i-3)*44,182,293),(44,38,24),2.45)
        for i in range(5):box('Merlon',stone(i,3),((i-2)*52,185,267),(29,33,29),3.2)
        if k%2:
            for x in (-48,48):lancet(x,194,.0,382,12,42)
        moved(first,P(0,0,GROUND),rotation('Z',k*90))
    # At rest the two oak leaves meet at the keystone. Both turn about
    # their outer hinge and carry crossbars, bosses and ring pulls.
    arch=[(-58,1)]+[(58*cos(i*pi/18),-79-58*sin(i*pi/18)) for i in reversed(range(19))]+[(58,1)]
    plaque('Opening',black,0,(0,199,489),arch,[(-3,1.1),(2,1.08)])
    for i in range(9):
        a=i*pi/9
        b=(i+1)*pi/9
        points=[P(r*cos(t),205,409-r*sin(t)) for t,r in [(a,56),(a,78),(b,78),(b,56)]]
        frame('Arch',stone(i,2) if i!=4 else lintel,points,Vector((0,-1,0)),[(-11,1),(5,1),(10,.91)],1.65)
    for s in [-1,1]:
        part("Root")
        for i in range(3):box('Pier',stone(i,1),(s*68,204,422+i*27),(22,22,27),2.5)
        x=118*s
        rod('Banner pole',brass,(x-33,211,332),(x+33,211,332),5.1)
        for j in (-1,1):bolt((x+33*j,211,332),6.34)
        pennon=[(-26,-1),(-26,95),(0,75),(26,95),(26,-1)]
        plaque('Banner',gold,0,(x,211,332),pennon,[(-2,1),(3,1)])
        plaque('Crest',cerulean,0,(x,211,332),pennon,[(2,.838),(5,.838)])
        sun(x,218,369,.6,8.85)
        m.bone('Gate'+str(s),P(s*55,203,445),[])
        for j in range(4):
            x=s*(7+j*13.83)
            top=410-sqrt(56**2-x*x)
            box('Leaf',oak if j%2 else cut,(x,203,(top+488)/2),(13.8,8,488-top),1.44)
        for y in [399,468]:
            box('Bar',trim,(s*28,208,y),(53,8,13),1.66)
            for j in range(3):bolt((s*(9+18*j),213,y),2.88)
        bolt((s*17,211,422),5.9)
        ring('Ring pull',brass,P(s*17,215,430),Vector((0,-1,0)),8.22,2.02)
    part('Root')
def gate(t):
    for s in (-1,1):rotate('Gate'+str(s),z=s*58*ease(0,1,sin(t*.5)))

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


def animate():
    t=(f-1)/48*tau
    for prefix,j,u,w in pennants:
        v=u.cross(w)
        R=rotation(w,j*3.6*sin(3*t-j*1.115)) @ rotation(v,j*1.46*sin(3*t-j*.74))
        delta=v*j*2.43*(sin(3*t-j*1.36)-sin(-j*1.36))+w*j*1.72*sin(2*t)
        key(prefix,Matrix.Translation(delta) @ about(m.bones[prefix],R))
    if name in fleet:
        rotate('Flight',x=1.66*sin(t),y=1.31*sin(2*t),z=3.1*sin(t),delta=(0,0,6*sin(t)))
        rotate('Basket',x=-3.73*sin(t),y=-4.45*sin(2*t),z=-2*sin(t))
    elif name=='keep':gate(t)
    else:fire(t)
def proof():
    span,z={'skiff':(373,133),'raider':(398,154),'lion':(437,176),'reaper':(461,198),
        'keep':(654,165),'gun':(577,205)}[name]
    m.studio(span,beauty=(.81,-1,.21),lights=[
        ('Key',(-.63,-.729,1.465),72,'fffcec'),('East',(.966,-.71,1.04),33,'e4efff'),
        ('Tile',(.3,-1.09,.29),16,'f0eaff'),('Rim',(.46,1.1,1.42),119,'def5ff'),
        ('Glacier',(-1,.6,.71),36,'86d2ff'),('Sky',(.08,.38,1.47),37,'efffff'),
        ('Silver',(-.91,.49,.234),43,'d7e3ff'),('Lilac',(1.12,.4,.29),52,'dbcfff'),
        ('Soft',(-.16,-.6,-.84),5.4,'baa4ff')])
    scene.world.color=(.116,.124,.184)
    scene.view_settings.view_transform='Standard'
    scene.view_settings.look='None'
    scene.view_settings.exposure=-.716
    camera=scene.camera
    center=Vector((0,0,z))
    camera.location+=center
    scene.frame_set(1)
    bpy.ops.wm.save_as_mainfile(filepath=str(BUILD/(m.name+'.blend')),compress=True)
    if '--proof' not in args:return
    scene.world.use_nodes=True
    nt=scene.world.node_tree
    bg=nt.nodes['Background']
    mix=nt.nodes.new('ShaderNodeMixRGB')
    mix.inputs[1].default_value=(*scene.world.color,1)
    mix.inputs[2].default_value=(.09,.12,.177,1)
    nt.links.new(nt.nodes.new('ShaderNodeLightPath').outputs['Is Camera Ray'],mix.inputs[0])
    nt.links.new(mix.outputs[0],bg.inputs[0])
    scene.cycles.samples=14 if '--fine' in args else 6
    scene.render.use_persistent_data=True
    scene.render.film_transparent=False
    views=[('front',0,0),('side',-pi*.5,0),('back',pi,0),('board',-.04 if name=='keep' else -1.126,.685 if name in ('keep','gun') else .221)]
    for label,a,e in views:
        if label!='board':e=.362 if name=='keep' else .085 if name=="gun" else .05
        scene.frame_set(34 if label=='board' else 1)
        eye=Vector((sin(a)*cos(e),-cos(a)*cos(e),sin(e)))
        camera.location=center+eye*1480
        camera.rotation_euler=(-eye).to_track_quat('-Z','Y').to_euler()
        camera.data.ortho_scale=span*.91 if name=='keep' and label!='board' else span
        scene.render.resolution_x=464
        scene.render.resolution_y=464
        scene.render.filepath=str(BUILD/(m.name+'-'+label+'.png'))
        bpy.ops.render.render(write_still=True)
    scene.frame_set(1)


for name in list(fleet)+['gun','keep']:
    if name not in args:continue
    m=Model('harbor-'+name)
    scene=m.scene
    palette()
    pennants=[]
    if name in fleet:vessel()
    elif name=='gun':artillery()
    else:castle()
    m.rig()
    bones=m.armature.pose.bones
    previous={}
    for bone in bones:bone.rotation_mode='QUATERNION'
    scene.frame_end=49
    for f in range(1,50):animate()
    scene.frame_set(1)
    if not low:proof()
    if '--export' in args:m.export('bastion-builder/assets/models',17,frame_step=1,finishes=finishes)
