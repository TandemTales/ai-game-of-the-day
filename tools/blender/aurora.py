"""Aurora Tower Defense. All seven studies share a contact plane and scale.

blender -b -t 8 --python-exit-code 5 -P tools/blender/aurora.py -- bug runner brute armored basic slow pierce gate core --proof
blender -b -t 8 --python-exit-code 5 -P tools/blender/aurora.py -- bug runner brute armored basic slow pierce gate core --web --export

+X right, +d toward the viewer, v down. Gait loops include the end key.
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
GROUND=308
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
def jewel(label,p,tip,w,h,mat,middle=.54,edge=None,n=5):
    p=P(*p)
    q=P(*tip)
    t=(q-p).normalized()
    x=t.cross(Vector((0,1,.01))).normalized()
    y=t.cross(x)
    def ring(k,width,depth):
        return [p.lerp(q,k)+x*width*sin(i*tau/n)+y*depth*cos(i*tau/n) for i in range(n)]
    belt=ring(middle,w,h)
    obj=m.loft(label,mat,[ring(0,.3,.3),belt,ring(1,.15,.15)])
    if name=='armored' and mat in (gem,orb):
        dye(obj,[(0,'ff62dd'),(.28,'a837d6'),(.58,'4532d4'),(1,'499aff')],p,q)
    if edge:
        for j in range(n):
            if cos(j*tau/n)>-.12:wire('Inclusion',edge,[p,belt[j],q],.79,6)
        wire('Girdle',edge,belt+[belt[0]],.74,6)
    return obj

def dye(obj,ramp,p,q):
    # Bake the same gem gradient into the web asset and the beauty render.
    from atelier import color
    mat=obj.data.materials[0].copy()
    mat['emit']=0
    obj.data.materials[0]=mat
    finishes[mat.name]=porcelain
    nt=mat.node_tree
    inputs=nt.nodes['Principled BSDF'].inputs
    attr=nt.nodes.new('ShaderNodeVertexColor')
    attr.layer_name='Dye'
    nt.links.new(attr.outputs[0],inputs['Base Color'])
    nt.links.new(attr.outputs[0],inputs['Emission Color'])
    inputs['Emission Strength'].default_value=.054
    xs=series([(a,*color(c)[:3]) for a,c in ramp])
    pts=obj.data.color_attributes.new(name='Dye',type='FLOAT_COLOR',domain='POINT')
    for v in obj.data.vertices:
        k=(v.co-p).dot(q-p)/(q-p).length_squared
        pts.data[v.index].color=(*(fn(k) for fn in xs),1)
    return obj
def paint(name,ink,finish=None,glow=0):
    if finish is None:finish=paintwork
    shader=finish.node_tree.nodes['Principled BSDF'].inputs
    finishes[name]=finish
    return m.material(name,ink,shader['Metallic'].default_value,shader['Roughness'].default_value,glow)

def supplies():
    global finishes,paintwork,rail,ebonite,porcelain,stone,brass,shadow,burnished,glint,night
    global spin,cyl,tube,bead,box,dot,bolt,pipe
    finishes={}
    paintwork=m.material('Shell','ffffff',.215,.389)
    rail=m.material('Inlay','ffffff',.68,.263)
    ebonite=m.material('Chitin','ffffff',.174,.428)
    porcelain=m.material('Quartz','ffffff',.125,.244)
    stone=m.material('Basalt','ffffff',.082,.492)
    brass=paint('Sun gold','ffbe58',rail)
    shadow=paint('Antique','b77531',rail)
    burnished=paint('Sunrise','ffe48f',rail)
    glint=paint('Skylight','e4ffff',porcelain,.56)
    night=paint('Shadow','171525',ebonite)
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

def swarm():
    global hide,shin,foot,cover,vein,edge,eye,orb,flare,gem,beadlight,belly,brute,fast,queen
    brute=name=='brute'
    fast=name=='runner'
    queen=name=='armored'
    palette={
        'bug':'333755 474e82 7d96c2 138fa0 127482 5ed7dd ffdb8d 67f9fa b1ffff 2ccfe5 90ffb9 24273f',
        'runner':'436915 88ae1a b6ce32 82ae0e 4e8007 dfff60 ffdd8b e5c723 fff699 e1c319 f9ff8f 30491c',
        'brute':'757875 99988b 98968f 53a111 579806 b6cf39 ffda8d e3a018 fff8c8 fff8de ffffcc 3c4648',
        'armored':'3a295e 654595 7963a2 4e3294 302353 9f88fb ff65bb 6b57ff dfbeff 4733eb e680ff 251d48',
    }[name].split()
    hide,shin,foot,cover,vein,edge,eye,orb,flare,gem,beadlight,belly=[
        paint(n,c,s,g) for n,c,s,g in zip(('Mask','Joint','Claw','Elytron','Fold','Rim','Eyes','Heart','Gleam','Prism','Lights','Abdomen'),
        palette,([stone]*3 if brute else [paintwork]*3)+[ebonite if brute else paintwork,paintwork,paintwork,porcelain,porcelain,porcelain,porcelain,porcelain,ebonite],
        (0,0,0,0,0,0,1.31,.14,.82,.08,.44,0))]
    if brute:
        for material in (hide,shin,foot,cover,vein):toolmarks(material,.82)
    m.bone('Thorax',P(0,0,206),[])
    rounded('Underwing',belly,(0,-19,193),42 if fast else 95 if queen else 103,72 if fast else 122,45 if fast else 64,42,21)
    if not fast:
        for j in range(3):
            rounded('Sternite',hide if brute else belly,(0,-91+j*45,213),(76 if queen else 83)+11*j,43,45+3*j,26,14)
    face()
    legs()
    part('Thorax')
    if fast:grass()
    else:
        wings()
        if queen:regalia()
        if brute:blossom()
        if not queen and not brute:firefly()

def face():
    global cheek
    cx,d,v,w,h,b=(0,95,208,44,39,49) if fast else (0,98,205,78,53,59)
    m.bone('Head',P(cx,d-37,v),[],'Thorax')
    def cheek(x,y,offset=0):
        r=sqrt(max(.00001,1-(x/w)**2-((y-v)/h)**2))
        return P(x,d+b*r+offset+.21*(y-v),y)
    mask=rounded('Mask',hide,(0,d,v),w,b,h,48,30)
    for vt in mask.data.vertices:vt.co.y-=.21*(GROUND-vt.co.z-v)
    def patch(label,mat,u,z,rx,ry,tilt,profile):
        rings=[]
        for k,dz in profile:
            ring=[]
            for j in range(40):
                a=tau*j/40
                x=u+rx*cos(a)*k
                y=z+ry*sin(a)*k-tilt*(x-u)
                ring.append(cheek(s*x,y,dz))
            rings.append(ring)
        return m.loft(label,mat,rings,smooth=True)
    for s in (-1,1):
        u,z,rx,ry,slope=(24,207,13.3,19,.69) if fast else (37,215,22,15,.598) if queen else (43,211,20,26,.33)
        patch('Carved brow',shin,u,z,rx,ry,slope,[(.01,-6),(1.26,-2),(1.16,2),(1.094,5),(1.03,6),(.99,4),(.91,1),(.001,1)])
        patch('Recess',night,u,z,rx,ry,slope,[(.02,-2),(1,1),(.96,2),(.7,3),(.1,3.4)])
        patch('Glow',eye,u-2,z,rx*.392,ry*.573,slope,[(.01,1),(1,2),(1,4),(.83,5),(.6,5.75),(.04,6.05)])
        patch('Eye light',glint,u-4,z-5,rx*.113,ry*.159,slope,[(.01,3),(1,5),(.71,5.5),(.01,6.42)])
    if not fast:
        q=36 if brute else 28
        patches=[]
        for j in range(28):
            t=j/27
            a=q*curve([(0,.15),(.23,1),(.78,.79),(.94,.49),(1,.091)])(t)
            y=157+89*t
            patches.append([cheek(a*cos(k*tau/30),y,1+6*sin(k*tau/30)) for k in range(30)])
        m.loft('Clypeus',hide,patches,smooth=True)
        if brute:
            for s in (-1,1):
                patch('Flint',belly,13,230,1.4,2.3,-.8,[(1,4),(.98,7),(.1,7.1)])
        if queen:
            for s in (-1,1):
                jewel('Fang',(s*30,116,244),(s*20,122,270),7,5,shin,.15)

def legs():
    global feet
    feet=[]
    # Each leg has a fixed coxa, one tarsal hinge and a shaped distal toe.
    # The brace below also sets the outward pole for the two-link solver.
    contacts=[
        ((52,47,226),(78,82,244),(83,111,304)),
        ((83,-6,222),(114,-18,243),(135,-36,304)),
        ((66,-63,216),(68,-93,236),(76,-137,304))]
    if brute:contacts=[
        ((52,39,222),(76,68,245),(77,85,304)),
        ((85,-10,219),(109,-32,239),(120,-43,304)),
        ((60,-65,221),(70,-107,239),(76,-136,304))]
    if fast:contacts=[
        ((27,25,223),(31,21,251),(72,109,305)),
        ((33,-20,233),(67,-85,205),(112,-154,305))]
    for s in (-1,1):
        for j,row in enumerate(contacts):
            tag=('%s%d'%('L' if s<0 else 'R',j+1))
            a,b,c=[(p[0]*s*(1.1 if queen else 1),p[1],p[2]) for p in row]
            w=9 if fast else 23.2 if brute else 16.9
            A,B,C=P(*a),P(*b),P(*c)
            feet.append((tag,s,j,A,B,C))
            part('Thorax')
            sphere('Coxa',belly,a,w*1.14,18)
            m.bone('Femur'+tag,A,[],'Thorax')
            sphere('Bearing',hide,a,w,18)
            spindle('Femur',hide,a,b,[(0,w*.94),(.24,w),(.73,w*.87),(1,w*.66)],16)
            cap('Joint flange',shin,a,b,.08,.24,w*1.024,n=20)
            m.bone('Tibia'+tag,B,[],'Femur'+tag)
            sphere('Knee',hide,b,w*.824,16)
            if fast and j==0:
                corner=(s*50,64,239)
                ribbon('Blade',shin,[(x,d,v,r,r) for (x,d,v),r in [(b,8),(corner,8.4),(xyz(P(*corner).lerp(C,.5)),6), (c,2.8)]],(1,0,0),12,16)
            else:
                spindle('Shank',shin,b,c,[(0,w*.854),(.097,w*.942),(.22,w),(.43,w*.939),(.528,w*.853),(.55,w*.729)],20)
                cap('Hinge',hide,b,c,.498,.7,w*.734,w*.594,n=16)
                spindle('Point',foot,b,c,[(.56,w*.715),(.593,w*.827),(.697,w*.823),(.94,w*.537),(1.03,w*.36),(1.044,w*.218)],18)
                if queen:
                    spindle('Cuff',brass,b,c,[(.41,w*.943),(.44,w*.976),(.58,w*.945),(.61,w*.806)],16)
            if fast:sphere('Tip',foot,c,3.22,12)
def local_shift(a,b,R):
    return Matrix.Translation(b) @ R.to_4x4() @ Matrix.Translation(-a)
def align(a,b):
    return a.normalized().rotation_difference(b.normalized()).to_matrix()


def walk(body,phase):
    for tag,s,j,A,B,C in feet:
        u=(phase+(.5 if (s<0)^(j%2==1) else 0))%1
        # A tripod is in support for half a stride. During recovery the
        # toe sweeps forward, returning to the plane with zero vertical speed.
        a=body@A
        span=32 if fast else 19 if brute else 24
        height=36 if fast else 23 if brute else 26
        lift=sin(pi*clamp((u-.5)*2))**2
        goal=C+Vector((s*lift*5,(4*u-1 if u<.5 else 1-2*ease(.5,1,u))*span,lift*height))
        r1,r2=(B-A).length,(C-B).length
        t=goal-a
        dist=clamp(t.length,abs(r1-r2)+.2,r1+r2-.02)
        n=t.normalized()
        c=a+dist*n
        # Re-use the plane of the sculpt, even at full knee extension.
        pole=B-A-(C-A).normalized()*(C-A).normalized().dot(B-A)
        along=(dist*dist+r1*r1-r2*r2)/(2*dist)
        rise=sqrt(max(0,r1*r1-along*along))
        b=a+n*along+rise*(pole-n*pole.dot(n)).normalized()
        thigh=local_shift(A,a,align(B-A,b-a))
        calf=local_shift(B,b,align(C-B,c-b))
        key('Femur'+tag,body.inverted() @ thigh)
        key('Tibia'+tag,thigh.inverted() @ calf)

def wings():
    global skin
    top=100 if queen else 80 if brute else 71
    profile=curve([(0,207 if queen else 184),(.43,158 if queen else 159),(.68,169),
        (1.06,203 if queen else 203),(1.5,193 if queen else 212),(2.49,212 if queen else 215),(pi,222 if queen else 242)])
    def skin(a,t,lift=0):
        k=t*1.52
        lim=profile(min(pi,abs((a+pi)%tau-pi)))
        x=(103 if queen else 127 if brute else 123)*sin(a)
        d=-14+(-132 if cos(a)<0 else 132)*abs(cos(a))
        r=sin(k)
        return P((x+lift*sin(a))*r,-14+(d+14+lift*cos(a))*r,
                 top+(lim-top)*(1-cos(k))-lift*cos(k))
    n=84
    def ring(t,lift=0):
        return [skin(i*tau/n,t,lift) for i in range(n)]
    m.loft('Shield',cover,[ring(.002),*[ring(i/21) for i in range(1,22)],ring(1,-6),ring(.54,-29),ring(.12,-31)],smooth=True)
    def border(t,r,c):
        path=[skin(i*tau/n,t,1.2) for i in range(n+1)]
        wire('Hem',c,path,r,9)
    border(.992,5.15,vein if brute else shadow)
    border(.979,3.4,edge if brute else burnished)
    if brute:
        # Four leaves wrap the shell and overlap like roof shingles. The front
        # pair is one scalloped visor with a central midrib.
        for j,a in enumerate([pi*.5,pi*1.5,0,pi]):
            def anchor(t,u,lift=0):
                ang=a+1.12*sin(.22+2.92*t)**.72*u
                offset=(10 if j<2 else 19)*sin(pi*t)**.64
                return skin(ang,.018+t*.956,offset+lift+2.8)
            m.loft('Leaf',cover if j>=2 else vein,[[anchor(t,cos(q),7.56*sin(q)) for q in [i*tau/28 for i in range(28)]]
                for t in [.001]+[j/31 for j in range(1,31)]+[.999]],smooth=True)
            for i in (-1,1):wire('Piping',edge,[anchor(j/30,i) for j in range(31)],2.37)
            wire('Midrib',edge,[anchor(j/30,0,7.58) for j in range(31)],2.76)
            if j>=2:
                for s in (-1,1):
                    for t in [.24,.43,.62]:
                        wire('Vein',cover,[anchor(t+.19*q,s*q*.83,7.48*sqrt(1-(q*.83)**2)) for q in [i/8 for i in range(9)]],1.25)
    if not queen and not brute:
        for s in (-1,1):
            for a,t,r in [(.95,.852,6.9),(1.14,.837,9.6),(1.39,.85,10.3),(1.64,.861,10),
                    (1.96,.89,7.6),(2.34,.87,9.9),(2.67,.88,7.2),(.9,.61,5.2),(1.09,.501,7.4)]:
                p=skin(a*s,t,-.47)
                normal=(skin(a*s,t,1)-skin(a*s,t)).normalized()
                u=normal.orthogonal().normalized()
                w=u.cross(normal)
                m.loft('Foxfire',beadlight,[[p+normal*sin(k)*4.1+cos(k)*r*(u*cos(b)+w*sin(b))
                    for b in [j*tau/16 for j in range(16)]] for k in [-1.3,-.1,.36,.81,1.15,1.55]],smooth=True)
        for a in [0,pi]:
            wire('Seam',vein,[skin(a,j/40,.01) for j in range(41)],2.1)

def firefly():
    for s in (-1,1):
        m.bone('Antenna'+str(s),P(s*17,144,187),[],'Head')
        ribbon('Feeler',hide,[(s*17,144,188,5,5),(s*22,152,159,5.5,5.5),
            (s*36,154,138,6,6),(s*56,163,134,7.1,7.1),(s*74,170,146,8,8)],(0,1,0))
        sphere('Tip',foot,(s*74,170,146),8.34,18)
    part('Thorax')
    jewel('Brow crest',(0,115,137),(0,43,56),29,18,gem,.56,flare,4)
    jewel('Tail crest',(0,-150,227),(0,-131,140),23,15,gem,.52,flare,4)
    jewel('Tail star',(0,-125,130),(0,-75,76),25,12,gem,.49,flare,4)
def regalia():
    for s in (-1,1):
        ribbon('Crown',brass,[(0,165,213,11,7),(s*21,156,184,9,8),(s*57,131,156,10,8),
            (s*74,119,154,8,7),(s*81,96,125,1,1)],(0,1,0),5,22,0,False)
        ribbon('Diadem',burnished,[(0,159,193,9,7),(s*35,139,150,11,9),(0,112,94,4,5)],(0,1,0),5,20,0,False)
        jewel('Flame',(s*26,68,155),(s*64,-102,35),33,34,gem,.64,edge)
        jewel('Flame',(s*43,78,157),(s*107,-13,89),28,29,gem,.54,edge)
        jewel('Flame',(s*57,-20,159),(s*119,-108,124),29,27,gem,.52,edge)
        jewel('Spur',(s*78,-34,177),(s*87,-138,84),19,19,gem,.66,edge)
        jewel('Shard',(s*99,-16,201),(s*102,-24,143),28,24,orb,.57,flare,4)
    jewel('Moon drop',(0,164,186),(0,121,103),24,15,orb,.53,flare,4)
    jewel('Plume',(0,52,129),(0,-85,1),44,52,gem,.516,edge,5)
    jewel('Tail',(0,-150,197),(0,-121,85),29,23,orb,.48,flare)
    wire('Seam',brass,[skin(pi,j/36,1) for j in range(37)],2.45)
def blossom():
    m.bone('Bloom',P(0,2,90),[],'Thorax')
    for s in (-1,1):
        pts=[(0,0,97,1,1),(s*28,-12,63,9,22),(s*56,-41,46,7,23),(s*80,-62,47,.32,.24)]
        ribbon('Leaf',vein,pts)
        pipe('Rib',edge,[(x,d,v-r) for x,d,v,r,_ in smoothpath(pts)],1.48)
    pipe('Stem',vein,smoothpath([(0,0,93),(5,10,51),(15,32,27)]),3.7)
    for i in range(7):
        a=tau*i/7
        def path(k,w,h):
            return 15+k*sin(a),32+k*cos(a),25+9*(k/34)*cos(a)+6*(k/34)*sin(a)-k*k*.005,w,h
        ribbon('Petal',gem,[path(3,4,3),path(21,10,4.1),path(32,8,3),path(38,.3,.4)],(0,0,1))
    rounded('Pollen',orb,(15,32,19),14,14,9)
def grass():
    part('Head')
    jewel('Beak',(0,155,247),(0,49,146),17,13,orb,.69,flare,4)
    ribbon('Keel',orb,[(0,35,163,6,5),(0,102,180,16,10),(0,145,211,8,6),(0,155,250,1,1)])
    part('Thorax')
    jewel('Spine',(0,-110,242),(0,-73,138),41,28,cover,.55,edge,4)
    for s in (-1,1):
        m.bone('Wing'+str(s),P(s*14,73,199),[],'Thorax')
        for j,(mat,pts) in enumerate([
            (vein,[(13,102,224,6,3),(42,38,182,22,19),(75,-51,145,17,13),(95,-135,108,.26,.22)]),
            (cover,[(7,61,223,6,4),(39,3,198,17,11),(55,-52,184,10,6),(62,-92,183,.22,.22)]),
            (gem,[(2,157,247,1,.4),(13,112,174,14,13),(39,33,126,27,20),(60,-66,70,19,10),(89,-146,44,.21,.2)]),
            (orb,[(4,153,242,1,.7),(12,136,196,5,5),(32,121,172,8,5),(52,70,147,.41,.41)])]):
            row=[(s*x,d,v,w,h) for x,d,v,w,h in pts]
            ribbon('Foil',mat,row,(0,1,0),8,27,0,False)
            pipe('Quill',flare if j>1 else edge,[(x,d+h,v) for x,d,v,w,h in smoothpath(row)],1.24,8)
        part('Thorax')
        ribbon('Vane',cover,[(0,-18,144,1,1),(s*15,-63,166,25,26),(s*19,-79,192,26,24),(0,-109,240,.7,.8)],(0,1,0))

# Six radial faces. Each window, buttress and emblem has its own tangent
# frame, including on the faces that point away from the game camera.
def tangent(a,u,d,v):
    return P(u*cos(a)+d*sin(a),d*cos(a)-u*sin(a),v)
def lintel(tag,mat,a,d,points,layers,bevel=0):
    u=sum(p[0] for p in points)/len(points)
    v=sum(p[1] for p in points)/len(points)
    return m.loft(tag,mat,[[tangent(a,u+(x-u)*k,d+z,v+(y-v)*k) for x,y in points]
                            for z,k in layers],bevel)
def squarecut(mat,a,d,v,w,h,t,r):
    k=w/2
    q=h/2
    return lintel('Ashlar',mat,a,d,[(-k,v-q+r),(-k+r,v-q),(k-r,v-q),(k,v-q+r),
        (k,v+q-r),(k-r,v+q),(-k+r,v+q),(-k,v+q-r)],[(0,.982),(1,1),(t-1,1),(t,.97)])
def radiant(a,d,v,w,h,mat,center=True):
    pts=[(0,v-h),(w,v),(0,v+h),(-w,v)]
    lintel('Diamond',shadow,a,d,pts,[(0,1),(6,1),(9,.94)])
    lintel('Ridge',brass,a,d+8,pts,[(0,1),(4,.89),(5,.73),(3,.63)])
    if center:
        lintel('Bezel',shadow,a,d+9,pts,[(0,.715),(4,.705),(5,.662)])
        lintel('Jewel',mat,a,d+13,pts,[(0,.619),(4,.561),(13,.008)])
        lintel('Bright facet',flare,a,d+16,[(0,v-h*.55),(w*.533,v),(0,v+h*.55)],[(0,.87),(2,.33)])
    else:lintel('Rosette',brass,a,d+10,pts,[(0,.855),(7,.02)])
def column(tag,mat,a,profile,bevel=1):
    return m.loft(tag,mat,[[tangent(a,x,d,v) for x,d in [(-w,l),(w,l),(w,h),(-w,h)]]
        for v,w,l,h in profile],0 if low else bevel)
def collar(tag,mat,k,profile,phase=.5,bevel=1.1):
    return m.loft(tag,mat,[[P(r*sin((j+phase)*tau/k),r*cos((j+phase)*tau/k),v) for j in range(k)] for v,r in profile],0 if low else bevel)
def block(tag,mat,r,thick,top,bottom,a,b,slope=0,rim=1.4):
    stations=[(top,r-slope-rim),(top+rim,r-slope),(bottom-rim,r),(bottom,r-rim)]
    return m.loft(tag,mat,[[tangent(s,0,d,v) for s,d in [(a,r-thick),(b,r-thick),(b,t),(a,t)]] for v,t in stations],0 if low else rim*.31)

def keep():
    global frost,sun,gem,flare,accent,course,brick,tile,snow,melt
    frost=name=='slow'
    sun=name=='basic'
    colors={
        'basic':'32345b 40436a 545782 ff9100 fff083 ffc429',
        'slow':'253655 2b3b62 486487 00c8ff 95ffff 4dfaff',
        'pierce':'3e2449 4c2d57 75517c e90990 ff9ff8 ff39d2'
    }[name].split()
    course,brick,tile,gem,flare,accent=[paint(n,c,s,k) for n,c,s,k in zip(
        ('Plinth','Slate','Cornice','Beacon','Light','Heart'),colors,
        (stone,stone,paintwork,porcelain,porcelain,porcelain),(0,0,0,.366,.973,.818))]
    snow=paint('Snow','e5f3ff',stone)
    melt=paint('Icicle','97caff',porcelain)
    collar('Sill',course,12,[(267,117),(304,125),(308,123)])
    for i in range(12):
        a=(i-.5)*pi/6
        block('Footing',brick if i%3 else course,127,24,269,306,a+.004,a+pi/6-.004,7,2)
    collar('Waist',shadow,12,[(254,117),(259,123),(272,123)])
    collar('Fillet',brass,12,[(252,115),(258,124),(268,124),(269,121)],bevel=.7)
    collar('Coping',burnished,12,[(251,114),(257,124),(259,124)])
    collar('Barrel',course,18,[(141,89),(245,102),(255,100)])
    for i in range(18):
        a=(i-.5)*tau/18
        block('Plinth',brick,116,29,234,253,a+.004,a+tau/18-.004,3,2)
    collar('Mortar',night,24,[(144,85),(238,98)])
    for i in range(18):
        for j in range(5):
            a=(i+(.5 if j%2 else 0))*tau/18
            block('Brick',brick if (i*7+j*11)%9<3 else course,95+1.98*j,14,
                    146+j*18,163.7+j*18,a+.002,a+tau/18-.002,2,1)
    for i in range(6):
        a=i*pi/3
        b=a+pi/6
        is_front=i in (0,1,5)
        radiant(a,119,273,31 if i==0 else 20,36 if i==0 else 32,accent if i==0 else gem,
                i==0 or (is_front and not sun))
        column('Pier',brick,b,[(137,10,72,96),(235,11,83,110)],1.7)
        column('Buttress',tile if frost or is_front and i!=1 else brass,b,
              [(141,9,90,99),(235,9,91,112)],1.25)
        squarecut(tile if is_front else brass,b,95,240,25,20,22,4)
        squarecut(brick if frost else shadow,b,79,149,29,22,23,4)
        if (i in (1,5) and not frost) or (i==0 and not frost and not sun):
            window(a,i==0)
    collar('Walk',brick,12,[(121,94),(141,107),(153,105),(160,96)])
    collar('Crown',tile if not sun else brass,12,[(118,98),(127,107),(143,107),(148,99)])
    if not frost:
        for i in range(6):
            b=(i+.5)*pi/3
            if sun:
                squarecut(course,b,80,130,46,52,38,7)
                squarecut(brick,b,81,128,45,48,39,6)
                squarecut(tile,b,79,106,46,8,42,3)
            else:
                squarecut(brick,b,82,128,33,38,36,6)
                squarecut(brass,b,89,141,18,29,32,4)
    if sun:sundial()
    elif frost:ice()
    else:moon()
    part('Root')
    cyl('Socket',shadow,V,0,0,105,124,65,3,36)
    cyl('Band',brass,V,0,0,100,115,68,3,36)
    bead('Bead',burnished,V,0,0,103,64,2.1,36)
    if not sun:
        column('Finial',brass,0,[(86,3,66,76),(102,17,60,105),(120,20,64,102),(128,7,72,92)])
        radiant(0,99,110,27,29,accent)
        radiant(pi,69,105,27,19,brass,False)

def window(a,large):
    w=31 if large else 19
    crest=143 if large else 159
    d=96 if large else 92
    pts=[(-w,237),(-w,crest+30),(0,crest),(w,crest+30),(w,237)]
    lintel('Casement',brass if sun or large else tile,a,d-16,pts,[(0,.97),(22,1),(25,.924)])
    lintel('Reveal',shadow if sun else course,a,d+8,pts,[(0,.8),(3,.767)])
    lintel('Recess',night,a,d+10,pts,[(0,.73),(2,.696)])
    lintel('Lantern',gem,a,d+11,pts,[(0,.64),(2,.63),(4,.468)])
    lintel('Lamp',accent,a,d+13,pts,[(0,.43),(3,.176)])
    if not sun:
        for side in (-1,1):
            wire('Tracery',brick,[tangent(a,side*w*.54,d+14,crest+37),tangent(a,0,d+17,crest+47),
                                    tangent(a,0,d+14,228)],1.3)

def sundial():
    cyl('Seal',shadow,D,0,193,92,111,18,1.6,28)
    bead('Sun ring',burnished,D,0,193,112,16,2.5,28)
    rounded('Sun',brass,(0,111,193),15,8,15)
    for i in range(8):
        a=i*tau/8
        lintel('Ray',brass,0,99,[(r*sin(a+t),193+r*cos(a+t)) for r,t in
              [(16,-.303),(39 if i%2==0 else 34,0),(16,.303)]],[(0,.996),(7,1),(15,.002)])
    for s in (-1,1):
        m.bone('Cusp'+str(s),P(s*44,0,105),[])
        ribbon('Crescent',brass,[(s*39,0,101,14,26),(s*75,0,59,17,27),
            (s*72,0,29,12,19),(s*56,0,-4,.22,.22)],(0,1,0),6,30,.15,False)
        for j in (-1,1):
            ribbon('Claw',brass,[(s*28,j*45,104,10,12),(s*44,j*48,77,14,17),
                (s*26,j*47,49,.2,.2)],(0,1,0),6,19,.23,False)
    m.bone('Heart',P(0,0,37),[])
    sunball=sphere('Daystar',gem,(0,0,37),53,48)
    dye(sunball,[(0,'ff7900'),(.29,'ffa200'),(.48,'ffd338'),(.68,'ffda51'),(1,'ff8400')],P(0,0,87),P(0,0,-16))
    nt=sunball.data.materials[0].node_tree
    bsdf=nt.nodes['Principled BSDF'].inputs
    bsdf['Emission Strength'].default_value=.84
    plasma=nt.nodes.new('ShaderNodeTexNoise')
    plasma.inputs['Scale'].default_value=5.62
    plasma.inputs['Detail'].default_value=3.72
    ramp=nt.nodes.new('ShaderNodeValToRGB')
    ramp.color_ramp.elements[0].position=.37
    ramp.color_ramp.elements[0].color=(1,.18,.006,1)
    ramp.color_ramp.elements[1].position=.662
    ramp.color_ramp.elements[1].color=(1,.96,.242,1)
    nt.links.new(plasma.outputs['Fac'],ramp.inputs['Fac'])
    nt.links.new(ramp.outputs[0],bsdf['Emission Color'])
    for j in range(3):
        wire('Corona',flare,[P(r*sin(a),r*cos(a),37+h) for i in range(25)
            for a in [j*2.1+i*.114] for h in [29*sin(a*2+j)] for r in [sqrt(53.4**2-h*h)]],.85,6)

def ice():
    for i in range(6):
        a=tau*i/6
        def b(r,t=0):return P(r*sin(a)+t*cos(a),108,188-r*cos(a)+t*sin(a))
        wire('Flake',accent,[b(0),b(33)],2.75)
        for s in (-1,1):wire('Frost',accent,[b(16),b(23,s*7.5)],2.36)
    for j in range(29):
        a=j*tau/29
        rounded('Snowcap',snow,xyz(tangent(a,0,91,117+2*sin(j*1.26))),24,23,11+4*sin(j*2.24),18,10)
        if j%2==0:
            r=107
            length=16+29*(1+.77*cos(12.4+j*7.81))*.5
            ribbon('Icicle',melt,[(*xyz(tangent(a,0,r+k,v)),w,w) for v,w,k in [
                (115,11,-4),(128,8,-1),(136,5,0),(122+length,.6,.8)]],(1,0,0),9,14)
            rounded('Drift',snow,xyz(tangent(a,0,98,124)),15,14,10,16,10)
        if j%5<4:
            rounded('Drift',snow,xyz(tangent(a,0,106,234+3*cos(j))),20,15,9+5*cos(j),18,9)
    m.bone('Heart',P(0,0,103),[])
    crystal((0,0,146),(0,0,-35),42,39,.72)
    for s in (-1,1):
        m.bone('Cusp'+str(s),P(s*43,12,92),[])
        crystal((s*35,12,143),(s*69,12,8),27,24,.691)

def crystal(p,q,w,h,mid):
    obj=jewel('Focus',p,q,w,h,gem,mid,flare,6)
    if frost:
        dye(obj,[(0,'15dcff'),(.24,'2aeaff'),(.61,'0354c1'),(.72,'1982ff'),(1,'6dffff')],P(*p),P(*q))
    else:
        dye(obj,[(0,'ff58c3'),(.36,'b4065d'),(.58,'8e065c'),(1,'ff30d9')],P(*p),P(*q))
    obj.data.materials[0].node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value=.277

def moon():
    for s in (-1,1):
        m.bone('Cusp'+str(s),P(s*43,0,103),[])
        ribbon('Fork',brass,[(s*38,0,115,11,16),(s*56,0,77,17,20),(s*77,0,46,18,26),
            (s*66,0,12,10,16),(s*43,0,-9,.56,.56)],(0,1,0),6,31,.1,False)
        ribbon('Hook',brass,[(s*67,0,29,13,20),(s*96,0,49,12,16),(s*111,0,79,.21,.21)],(0,1,0),6,17,.1,False)
    part('Root')
    for i in range(6):
        a=i*tau/6
        for s in (-1,1):
            ribbon('Arch',tile,[(*xyz(tangent(a,s*x,d,y)),w,h) for x,d,y,w,h in
               [(47,94,121,7,10),(34,98,138,8,10),(24,98,156,7,8)]],(0,0,1),6,12,.07,False)
    m.bone('Heart',P(0,0,30),[])
    crystal((0,0,98),(0,0,-42),43,38,.5)

def cast():
    # Frame 1..25 is a closed resting cycle. Frames 25..49 charge,
    # kick and settle without leaving a discontinuity on return to idle.
    a=(f-1)*tau/24
    k=clamp((f-25)/24)
    charge=sin(pi*clamp(k/.44))
    strike=sin(pi*clamp((k-.302)/.698))
    lift=4*sin(a)+29*strike-16*charge
    R=rotation('Z',6*sin(a)+360*ease(0,1,k) if not frost else 4*sin(a))
    R=R @ Matrix.Scale(1+strike*.153-charge*.09,3)
    key('Heart',Matrix.Translation((0,0,lift)) @ about(m.bones['Heart'],R))
    for s in (-1,1):
        rotate('Cusp'+str(s),y=s*(3.25*sin(a)+14*strike-8*charge))

def shimmers(obj,ramp,coordinate):
    # Concentric waves of colour on the orb and the face of the arch.
    # Store samples in vertex paint so they follow the moving parts exactly.
    from atelier import color
    dye(obj,ramp,Vector((0,0,0)),Vector((1,0,0)))
    mat=obj.data.materials[0]
    material=mat.node_tree.nodes['Principled BSDF'].inputs
    material['Emission Strength'].default_value=.45
    xs=series([(a,*color(c)[:3]) for a,c in ramp])
    pts=obj.data.color_attributes['Dye']
    for v in obj.data.vertices:
        k=clamp(coordinate(*xyz(v.co)))
        pts.data[v.index].color=(*(fn(k) for fn in xs),1)

def band(tag,mat,pivot,normal,r,h,w):
    normal=normal.normalized()
    u=normal.orthogonal().normalized()
    v=normal.cross(u)
    rings=[]
    for b,k in [(0,-h),(w*.7,-h),(w,-h*.66),(w,h*.66),(w*.7,h),(0,h),(-.1,0)]:
        rings.append([pivot+(r+b)*(u*cos(i*tau/64)+v*sin(i*tau/64))+k*normal for i in range(64)])
    m.loft(tag,mat,rings)
def pedestal():
    global tile,brick,gem,flare,accent
    brick=paint('Slate','404775',stone)
    tile=paint('Minaret','656c9e',paintwork)
    gem=paint('Cyan','00ccfb' if name=='core' else 'ed0bbb',porcelain,.42)
    flare=paint('White','acffff' if name=='core' else 'ff9def',porcelain,.84)
    accent=paint('Ray','e2ffff',porcelain,1.2)
    if name=='core':
        collar('Warren',brick,16,[(242,88),(256,99),(274,117),(304,127),(308,125)])
        collar('Ring',brass,16,[(271,118),(277,123),(282,123),(285,121)])
        collar('Spur',brass,16,[(226,70),(230,76),(238,78),(242,74)])
        cyl('Light',gem,V,0,0,224,230,65)
        for j in range(12):
            a=j*tau/12
            squarecut(brick,a,85,259,48,26,20,5)
            squarecut(tile,a,103,258,32,17,3.3,5.2)
            squarecut(brick,a,106,258,24,10,2,4)
            if j%2==0:
                radiant(a,118,276,26 if j==0 else 13,33 if j==0 else 25,gem,j==0)
        globe()
    else:
        # Elliptical stone plinth takes the arch feet at both outer ends.
        pieces=len(m.parts)
        collar('Stone',brick,20,[(267,169),(305,183),(308,176)])
        collar('Band',brass,20,[(269,172),(272,180),(280,180),(282,176)])
        collar('Sill',tile,20,[(254,163),(257,171),(270,172)])
        for o in m.parts[pieces:]:
            for v in o.data.vertices:v.co.y*=.536
        radiant(0,95,280,24,25,gem)
        for s in (-1,1):
            radiant(pi+.8*s,124,280,14,24,brass,False)
            radiant(.45*s,114,280,14,24,brass,False)
            radiant(1.17*s,149,279,13,21,brass,False)
            column('Foot',brick,.5*s*pi,[(217,32,95,153),(233,44,90,164),(264,51,80,167)],3)
            box('Abutment',brass,(126*s,0,218),(70,84,17),3)
        arch()

def globe():
    v=90
    pivot=P(0,0,v)
    m.bone('Beacon',pivot,[])
    for s in (-1,1):
        jewel('Pole',(0,0,v+s*90),(0,0,v+s*130),18,17,brass,.42,None,6)
    for j in range(8):
        a=tau*j/8
        r=63 if j%2==0 else 48
        pts=[(r*sin(a),70-r*cos(a)),(13*sin(a+.716),70-13*cos(a+.716)),(0,70),
            (13*sin(a-.716),70-13*cos(a-.716))]
        facet=lintel('Polar star',flare,0,101,pts,[(0,1),(2,1),(4,.001)])
        for vt in facet.data.vertices:
            x,d,z=xyz(vt.co)
            vt.co.y=-sqrt(max(0,104**2-x*x-(v-z)**2))-(d-101)
    jewel('Heart',(0,105,88),(0,99,53),11,5,accent,.5,None,4)
    m.bone('Orbit',pivot,[],'Beacon')
    band('Equator',brass,pivot,Vector((0,0,1)),104,8,9)
    for j in range(4):
        radiant(j*tau/4,109,v,19,24,gem)
    m.bone('Ring',pivot,[],'Beacon')
    band('Meridian',brass,pivot,Vector((.84,-.19,.694)),106,8,6.5)
    band('Latitude',brass,pivot,Vector((-.69,.53,.36)),105,4.5,4.5)
    m.bone('Aurora',pivot,[],'Beacon')
    obj=sphere('Core',gem,(0,0,v),98,82)
    def north(x,d,y):
        a=atan2(d,x)
        k=(y-v)/98
        phi=12*k+1.81*sin(2*a+4.9*k)*(.97-k*k)+2.5*sin(a-4.1*k)
        return .4+.23*sin(phi)+.21*cos(phi*.666+1.5)+.13*sin(phi*2.13)
    shimmers(obj,[(0,'21308e'),(.21,'143c9d'),(.53,'0086c9'),(.73,'00dae6'),(1,'74ffde')],north)

def arch():
    def wedge(tag,mat,a,b,lo,hi,thick,bevel):
        rings=[]
        for j in range(6):
            t=a+(b-a)*j/5
            rings.append([P(r*sin(t),d,181-r*cos(t)) for r,d in [
                 (lo,-thick),(hi,-thick),(hi,thick),(lo,thick)]])
        return m.loft(tag,mat,rings,0 if low else bevel)
    for s in (-1,1):
        for i in range(5):
            a=i*.348+.004
            wedge('Arch',brick,s*a,s*(a+.34),102,152,35,2.8)
            if i in (1,4):
                wedge('Cartouche',tile,s*(a+.05),s*(a+.28),113,141,37,1.6)
                wedge('Carving',brick,s*(a+.092),s*(a+.23),119,135,38,1.12)
        wedge('Lintel',brass,1.14*s,1.26*s,94,158,39,3)
        wedge('Top',brass,.08*s,.45*s,99,154,38,2)
        ribbon('Flourish',brass,[(s*23,33,45,15,11),(s*66,34,41,11,16),(s*45,12,11,.25,.24)],(0,1,0),5,15,0,False)
        box('Base',brick,(s*126,0,205),(51,66,24),2)
        box('Pillar',brass,(s*126,0,216),(58,74,14),2)
    for s in (-1,1):
        wedge('Crest',brass,0,.26*s,101,157,39,1.8)
    for a in (0,pi):
        radiant(a,35,39,39,52,gem,a==0)
    lintel('Keystone',brass,0,-35,[(0,-12),(34,39),(0,88),(-34,39)],[(0,1),(32,.65),(70,1)])
    m.bone('Vortex',P(0,0,172),[])
    # The threshold is visible only from the entrance. Do not fill the
    # back of the arch when it is turned around in the guide.
    vs=[P(0,0,172)]
    faces=[]
    n=120
    for j in range(1,52):
        for i in range(n):
            vs.append(P(j*2.18*sin(i*tau/n),.81-j*.015,172-j*2.18*cos(i*tau/n)))
            u=len(vs)-1
            v=u+1 if i<n-1 else u+1-n
            faces.append((0,u,v) if j==1 else (u-n,u,v,v-n))
    swirl=m.mesh('Rift',gem,vs,faces,smooth=True)
    if swirl.data.polygons[0].normal.y>0:swirl.data.flip_normals()
    def whirl(x,d,v):
        r=sqrt(x*x+(v-172)**2)/111
        theta=atan2(v-172,x)
        a=theta*3+14*r
        return .24+.16*cos(a)+.08*sin(a*2+9*r)+.18*cos(theta+11*r)+.69*exp(-4*r)
    shimmers(swirl,[(0,'1a0735'),(.31,'450877'),(.6,'ae0aaf'),(.77,'ff39dd'),(1,'ff96e3')],whirl)
    rift=swirl.data.materials[0]
    rift.use_backface_culling=True
    sheet=porcelain.copy()
    sheet.name='Aperture'
    sheet.use_backface_culling=True
    finishes[rift.name]=sheet
    nt=rift.node_tree
    mix=nt.nodes.new('ShaderNodeMixShader')
    nt.links.new(nt.nodes.new('ShaderNodeNewGeometry').outputs['Backfacing'],mix.inputs[0])
    nt.links.new(nt.nodes['Principled BSDF'].outputs[0],mix.inputs[1])
    nt.links.new(nt.nodes.new('ShaderNodeBsdfTransparent').outputs[0],mix.inputs[2])
    nt.links.new(mix.outputs[0],nt.nodes['Material Output'].inputs['Surface'])
    part('Root')
    for j in range(6):wedge('Glow',gem,-1.74+.58*j,-1.16+.58*j,96,102,28,.4)
def pulse():
    a=(f-1)*tau/48
    if name=='core':
        rotate('Beacon',delta=(0,0,8*sin(a)))
        rotate('Orbit',z=12*sin(a))
        rotate('Ring',z=14*sin(a),x=8*sin(a*2))
        rotate('Aurora',z=degrees(a))
    else:rotate('Vortex',y=degrees(a))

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

def tread():
    # Closed 24-frame idle followed by a closed, independent 24-frame stride.
    t=(f-1)%24*tau/24
    idle=f<=25
    body=rotate('Thorax',x=1.65*sin(t*2),y=(.9 if idle else 3.35)*sin(t),
        delta=((1 if idle else 6)*sin(t),0,(1.6 if idle else 4.5)*sin(2*t)))
    rotate('Head',x=3*sin(t),z=(5 if idle else 2)*sin(t))
    for s in (-1,1):
        if fast:rotate('Wing'+str(s),x=4*sin(t),y=6*s*sin(2*t),z=3*s*sin(t))
        if name=='bug':rotate('Antenna'+str(s),x=8*s*sin(2*t),y=9*s*sin(t))
    if brute:rotate('Bloom',x=8*sin(t),y=9*sin(t*2))
    if idle:
        for tag,*_ in feet:
            key('Femur'+tag,body.inverted())
            key('Tibia'+tag,Matrix.Identity(4))
    else:walk(body,(f-26)/24+.25)
def proof():
    gate=name in ('core','gate')
    span=383
    m.studio(span,beauty=(.81,-1,.21),lights=[
        ('Key',(-.63,-.729,1.465),72,'fffcec'),('East',(.966,-.71,1.04),33,'e4efff'),
        ('Tile',(.3,-1.09,.29),16,'f0eaff'),('Rim',(.46,1.1,1.42),119,'def5ff'),
        ('Glacier',(-1,.6,.71),36,'86d2ff'),('Sky',(.08,.38,1.47),37,'efffff'),
        ('Silver',(-.91,.49,.234),43,'d7e3ff'),('Lilac',(1.12,.4,.29),52,'dbcfff'),
        ('Soft',(-.16,-.6,-.84),5.4,'baa4ff')])
    scene.world.color=(.116,.124,.184)
    scene.view_settings.view_transform='Standard'
    scene.view_settings.look='None'
    scene.view_settings.exposure=-.53
    camera=scene.camera
    center=Vector((0,0,139 if gate else 139 if insects else 168))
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
    views=[('front',0,0),('side',pi*.5 if gate else -pi*.5,0),('back',pi,0),('board',-.23 if not insects else -1.34,.594)]
    for label,a,e in views:
        if not insects and label!='board':e=.129
        scene.frame_set(34 if label=='board' else 1)
        eye=Vector((sin(a)*cos(e),-cos(a)*cos(e),sin(e)))
        camera.location=center+eye*1480
        camera.rotation_euler=(-eye).to_track_quat('-Z','Y').to_euler()
        camera.data.ortho_scale=516 if label=='board' else (501 if gate else 368 if insects else 410)
        scene.render.resolution_x=462 if gate else 368 if insects else 332
        scene.render.resolution_y=432 if gate else 349 if insects else 410
        scene.render.filepath=str(BUILD/(m.name+'-'+label+'.png'))
        bpy.ops.render.render(write_still=True)
    scene.frame_set(1)

for name in ('bug','runner','brute','armored','basic','slow','pierce','gate','core'):
    if name not in args:continue
    insects=name in ('bug','runner','brute','armored')
    m=Model('aurora-'+name)
    scene=m.scene
    supplies()
    if insects:swarm()
    elif name in ('core','gate'):pedestal()
    else:keep()
    m.rig()
    bones=m.armature.pose.bones
    previous={}
    for bone in bones:bone.rotation_mode='QUATERNION'
    scene.frame_end=50 if insects else 49
    for f in range(1,scene.frame_end+1):
        if insects:tread()
        elif name in ('core','gate'):pulse()
        else:cast()
    scene.frame_set(1)
    if not low:proof()
    if '--export' in args:m.export('aurora-tower-defense/assets/models',22,frame_step=1,finishes=finishes)
