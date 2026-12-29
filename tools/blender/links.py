"""Tilly, a puffin in a knitted waistcoat. Blender 5.1.
blender -b -t 9 --python-exit-code 5 -P tools/blender/links.py -- tilly --proof
One drawing unit is a pixel of the 1536 x 1024 reference sheet.
(x,d,v) go right from the sternum, forward along the beak, down from the top.
"""
from pathlib import Path
import sys
from math import sin,cos,sqrt,pi,tau,atan2,asin,acos,exp,radians,degrees
sys.path.insert(0,str(Path(__file__).resolve().parent))
from atelier import Model,Vector,bpy,ROOT,BUILD,color
from mathutils import Matrix,Quaternion,Euler
from turning import X,D,V,workshop
import links_loom as cloth
args=sys.argv[sys.argv.index('--')+1:]
m=Model('tilly')
scene=m.scene
def P(x,d,v):return Vector((x,-d,252-v))
def coords(p):return p.x,-p.y,252-p.z
def part(bone='Root'):m.active=bone
def clamp(t,a=0,b=1):return max(a,min(b,t))
def smooth(t):
    t=clamp(t)
    return t*t*(3-2*t)
def ease(a,b,t):return smooth((t-a)/(b-a))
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

def grid(label,material,n,rows,fun,uv=None,wrap=False,normal=None):
    count=n if wrap else n+1
    pts=[fun(i/n,j/rows) for j in range(rows+1) for i in range(count)]
    polys=[]
    for j in range(rows):
        for i in range(n):
            k=j*count+i
            b=j*count+(i+1)%count
            polys.append((k,k+count,b+count,b))
    obj=m.mesh(label,material,pts,polys,smooth=True)
    data=obj.data
    if normal:
        f=data.polygons[(rows//2)*n+n//2]
        if f.normal.dot(Vector(normal))<0:
            data.flip_normals()
    if uv:
        layer=data.uv_layers.new(name='UVMap')
        for face in data.polygons:
            seam=wrap and face.index%n==n-1
            for index in face.loop_indices:
                k=data.loops[index].vertex_index
                i=k%count
                if seam and i==0:i=n
                layer.data[index].uv=uv(i/n,(k//count)/rows)
    return obj
finishes={}
soft=m.material('Down','ffffff',.025,.609)
satin=m.material('Satin','ffffff',.06,.395)
brass=m.material('Brass','ffffff',.69,.218)
glass=m.material('Iris','ffffff',.018,.268)
horn=m.material('Bill','ffffff',.044,.474)
def paint(name,ink,finish=soft):
    f=finish.node_tree.nodes['Principled BSDF'].inputs
    finishes[name]=finish
    return m.material(name,ink,f['Metallic'].default_value,f['Roughness'].default_value)
def wool(swatch):
    finishes[swatch.name]=swatch
    return swatch
tweed=wool(cloth.tweed(m))
knit=wool(cloth.vest(m))
rib=wool(cloth.hem(m))
ink=wool(cloth.plumage(m,'Ink feathers','222332',.147))
cream=wool(cloth.plumage(m,'Ivory feathers','ffe9d4',.048))
navy=paint('Charcoal','1b1c25')
pearl=paint('Pearl','ffe9ce')
rust=paint('Cinnamon','923011')
wine=paint('Cord','822407')
wheat=paint('Flax','ebac6b')
orange=paint('Tangerine','e96208',horn)
yellow=paint('Gorse','ffb222',horn)
slate=paint('Slate','263742',horn)
chin=paint('Dark base','222d32',horn)
red=paint('Poppy','e22c0b',horn)
maroon=paint('Lips','712404')
saffron=paint('Butter','ff9613',satin)
bow=paint('Vermilion','c52a10')
eye=paint('Jet','120f16',glass)
spark=m.material('Shine','fff8f3',0,.22,.221)
web=paint('Feet','fb7809',horn)
green=paint('Collar','0e443d')
gold=paint('Rolled gold','edb044',brass)
spin,cylinder,tube,bead,box,beadpin,bolt,pipe=workshop(m,P,gold)
# Pale cheeks laid over a single continuous dark hood.
hx,hd,hc=series([(42,5,8,-12),(47,39,40,-12),(60,72,77,-13),(80,99,96,-12),
    (105,115,110,-10),(134,124.4,117,-8),(161,127.6,121,-7),(177,126.6,119.6,-7),
    (193,122,116,-6),(210,112,108,-4),(229,92,94,-3),(239,75,79,-1),
    (248,47,51,1),(252.5,19,24,1),(254,4,4,1)])
hood=curve([(0,0),(.5,.478),(.88,.765),(1.11,.862),(1.38,.92),(1.61,.948),
    (1.841,1),(1.94,.994),(2.19,.895),(2.53,.641),(2.79,.403),(pi,0)])
def head(a,v):
    d=hc(v)+hd(v)*cos(a)
    d-=19*ease(.152,.418,abs(a))*(1-ease(.69,1.56,abs(a)))*exp(-((v-148)/47)**4)
    trim=ease(106,50,v+.369*d)
    return hx(v)*hood(abs(a))*(1 if a>0 else -1)*(1-trim*.5),d*(1-trim*.37),v

def mask(a,v):
    # A single parametric surface for the whole head. The cream down and
    # dark hood meet at an explicit, curved seam in both elevations.
    x,d,z=head(a,v)
    pad=(1-ease(1.26,1.92,abs(a)))*ease(45,90,v)*ease(254,247,v)
    return x*(1+.004*pad),d+pad*(6.81+3.52*exp(-((v-169)/65)**2)),z

brow=curve([(88,.586),(90,.507),(98,.358),(113,.228),(132,.104),(144,0)])
border=curve([(88,78),(91,65),(98,49),(108,32),(118,16),(135,2),(151,-4.6),(163,-5.8),
    (178,-3.6),(194,3),(205,13.5),(217,29),(227,47.2),(236,55.6),(243,51),(249,29),(253,6)])
def edge(v):
    a,b=.48,2.2
    for _ in range(18):
        t=(a+b)*.5
        if mask(t,v)[1]>border(v):a=t
        else:b=t
    return (a+b)*.5

def face():
    part('Head')
    # A shared row list keeps the two seam boundaries watertight.
    from functools import lru_cache
    bounds=lru_cache(None)(edge)
    for side in (-1,1):
        for j,material in enumerate([ink,cream,ink]):
            def panel(u,t):
                v=88+165*t
                angles=[0,brow(v),max(brow(v)+.00001,bounds(v)),pi]
                a=angles[j]+u*(angles[j+1]-angles[j])
                return P(*mask(side*a,v))
            grid('Cheek' if j==1 else 'Puffin hood',material,[12,48,43][j],76,panel,
                lambda u,t:(u*[.55,1.49,1.42][j],1.12*(1-t)),normal=(side,-1 if j!=2 else 1,0))
    grid('Under cap',ink,104,13,lambda u,t:P(*mask((u-.5)*tau,42+46*t)),
         lambda u,t:(5*u,1.22-.3*t),True,(0,-1,0))

def face_d(x,v):
    a,b=0,1.609
    for _ in range(12):
        mid=(a+b)*.5
        if mask(mid,v)[0]<abs(x):a=mid
        else:b=mid
    return mask((a+b)*.5,v)[1]

def lens(label,mat,center,axis,width,height,stations,n=56):
    # Lens-like loft about a local optical axis.
    a=Vector((axis.x,axis.y,0)).normalized()
    across=Vector((-a.y,a.x,0))
    vertical=axis.cross(across)
    rings=[]
    for d,r in stations:
        rings.append([center+axis*d+(across*width*cos(t*tau/n)+vertical*height*sin(t*tau/n))*r for t in range(n)])
    return m.loft(label,mat,rings,smooth=True)

def eyes():
    for s in (-1,1):
        part('Eye'+str(s))
        x=s*61.71;v=147
        C=P(x+.61*s,face_d(x,v)+.96,v)
        axis=Vector((s*.608,-.789,.064)).normalized()
        lens('Eye socket',navy,C,axis,24,27.08,[(-11,.1),(-8,.83),(-6,1),(-.5,1),(1.54,.9),(2.3,.27)])
        lens('Amber ring',saffron,C,axis,23.8,26.1,[(-8,.35),(-4,1),(-.24,.99),(1.64,.974),(2.22,.924),(2,.18)])
        lens('Eye',eye,C,axis,21.13,23.12,[(-4,.6),(-1,.991),(2,1),(3.79,.928),(5,.785),(6.6,.54),(7.8,.33),(7.98,.08)])
        m.gem('Catchlight',spark,C+axis*6.81+Vector((-s*4.11,-2.94,11.08)),(4.35,3.23,3.88),20)
        part('Head')
        # Arched markings on the sides of the face.
        def line(u,t):
            px=93+15*u
            pv=158-5.93*sin(u*pi)+4.66*signed(sin(pi*u),.55)*t
            return P(s*px,face_d(px,pv)+.64,pv)
        grid('Puffin mark',navy,18,5,line,normal=(s*.68,-.65,0))
        pts=[]
        for i in range(16):
            t=i/15
            px=27+20*t
            pv=198-5.3*t-8.52*t**5
            pts.append((s*px,face_d(px,pv)+.56,pv))
        pipe('Smile',rust,pts,1.47,10)
        b=pts[-1]
        m.gem('Dimple',rust,P(*b),(2.45,1.71,2.43),12)
topW=curve([(0,.35),(.044,6),(.184,14),(.416,24.5),(.66,32.4),(.842,35.4),(1,34.82)])
chinW=curve([(0,34.4),(.25,31),(.54,24),(.814,14),(.95,6.6),(1,.51)])
billD=curve([(113,104),(120,119),(137,144),(161,163),(184,172),(193,172.5),
    (199,172.8),(204,166.4),(214,146),(223,122.6),(228,100.4)])
def bill_point(a,t,upper):
    front=cos(a)
    lip=186.4+16.6*max(0,front)**2.4
    if upper:
        x=sin(a)*topW(t)
        v=114+(lip-114)*t
    else:
        x=sin(a)*chinW(t)
        v=lip+.92+(228.5-lip-.92)*t
    anchor=face_d(x,v)-1.23
    d=anchor+max(.1,billD(v)-anchor)*front**1.65 if front>0 else anchor-.6
    return P(x,d,v)
def bill():
    for upper in [True,False]:
        part('Head' if upper else 'Jaw')
        for s in (-1,1):
            for j,(a,b,c) in enumerate([(0,.552,red),(.552,.861,yellow),(.861,1.61,slate if upper else chin)]):
                def layer(u,t):
                    p=.61*(ease(.255,.44,t)**.5 if upper else 1-ease(.77,1,t))
                    q=.95*(ease(0,.14,t)**.47 if upper else 1-ease(.95,1,t))
                    axis=[0,p,q,1.61]
                    a0=axis[j]+u*(axis[j+1]-axis[j])
                    return bill_point(s*a0,t,upper)
                grid('Upper stripe' if upper else 'Lower stripe',c,17,29,layer,normal=(s*.62,-.69,.58 if upper else -.58))
        def lining(u,t):
            lip=bill_point((u-.5)*3.139,1 if upper else 0,upper)
            lip.y+=t*max(0,-lip.y-95)
            return lip
        grid('Inside bill',maroon,60,6,lining,normal=(0,0,-1 if upper else 1))
    part('Head')
    def seam(u,t):
        a=(u-.5)*3.138
        return bill_point(a,1,True).lerp(bill_point(a,0,False),t)
    grid('Bill hinge',maroon,56,3,seam,normal=(0,-1,0))

# Sweep an eight-panel crown in a tilted local frame. The peak curves
# down at the ends and has a rolled edge under the front seam.
def cap():
    part('Cap')
    def tilt(x,d,z):
        return P(x-5,d*.931+z*.365-14,109+z*.931-d*.342)
    w,h,centre=series([(0,8,8,-4),(.09,36,34,-3),(.25,68,71,-2),(.46,103,102,-1.2),
        (.64,126,122,0),(.79,136,131,0),(.884,138,133,0),(1,124,116,2)])
    def crown(u,t):
        a=(u-.5)*tau
        dt=1-.043*abs(cos(a*4))**22
        return tilt(w(t)*sin(a)*dt,centre(t)+h(t)*cos(a)*dt,-93+103*t-2.9*abs(cos(4*a))**18)
    grid('Eight panel cap',tweed,160,34,crown,lambda u,t:(4.11*u,.96-t*.695),True,(0,-1,.65))
    for i in range(8):
        a=tau*i/8
        def raised(t,k=0):
            return crown((i/8+k)%1,t)+Vector((-sin(a),cos(a),1-t))*.29
        pipe('Panel dart',rust,[coords(raised(j/60)) for j in range(4,61)],.652,6)
        for k in [-.0024,.0024]:
            for t in range(5,48,2):
                m.spindle('Running stitch',wheat,raised(t/49,k),raised((t+.76)/49,k),.322,5)
    def band(u,t):
        a=(u-.5)*tau
        z=5.4+sin(t*pi*.713)*7.1
        return tilt((126-19*t)*sin(a),(119.8-16*t)*cos(a),z)
    grid('Cap welt',tweed,96,8,band,lambda u,t:(7*u,-t*.16),True,(0,0,-1))
    def peak(u,t):
        a=(u-.5)*pi*.94
        return tilt(112*sin(a),86*cos(a)+t*63*abs(cos(a))**1.3,6+9*t-4*cos(a)+4.1*abs(sin(a))**1.8)
    grid('Peak upper',tweed,70,11,peak,lambda u,t:(1.43*u,.32*t),normal=(0,0,1))
    grid('Peak lining',wine,70,8,lambda u,t:peak(u,t)+Vector((0,0,-8.2)),normal=(0,0,-1))
    def curl(u,t):
        a=t*pi
        return peak(u,1)+Vector((sin((u-.5)*pi)*5*sin(a),-5*cos((u-.5)*pi)*sin(a),-4.1+4.1*cos(a)))
    grid('Peak piping',tweed,72,11,curl,lambda u,t:(1.43*u,.085*(1-t)),normal=(0,-1,-.13))
    C=tilt(0,0,-98)
    def button(u,t):
        a=u*tau
        r=16.73*sin(pi*t)
        return C+Vector((r*sin(a),r*cos(a),8.9*cos(pi*t)))
    grid('Crown button',tweed,44,14,button,lambda u,t:(.9*u,.24*t),True,(0,-1,0))
# Vest and down. The lower seam of the vest follows the swell of the belly.
bx,bd,bc=series([(229,55,55,-2),(242,79,75,0),(251,88,81,0),(266,94,88,0),
    (299,103,98,0),(339,114,107,0),(365,117,111,0),(380,116,110,0),(394,107,102,0),
    (410,94,91,0),(427,72,73,0),(440,43,47,0),(444,28,34,0),(446.5,13,17,0),(447,1,1,0)])
def body(a,v,w=0):
    return P((bx(v)+w)*sin(a),bc(v)+(bd(v)+w)*cos(a),v)
def vest():
    part('Body')
    grid('Soft belly',cream,84,48,lambda u,t:body((u-.5)*tau,229+218*t,-2.62),
         lambda u,t:(4*u,1.57*(1-t)),True,(0,-1,0))
    def jumper(u,t):
        a=(u-.5)*tau
        v=238+t*143
        z=1.96+.812*ease(315,370,v)+.39*cos(76*a)
        return body(a,v,z)
    grid('Vest',knit,190,35,jumper,lambda u,t:(u,(389-(238+143*t))/150),True,(0,-1,0))
    def welt(u,t):
        a=(u-.5)*tau
        r=7.74*sin(pi*t)**.43+.84*cos(77*a)
        return body(a,364+28*t-4.75*abs(sin(a))**3,-.816+r)
    grid('Ribbed waist',rib,227,14,welt,lambda u,t:(11*u,1-t),True,(0,-1,0))

def collar():
    part('Body')
    def leaf(a):
        k=abs(a)
        return 256-9.61*max(0,cos(a)) + 33.5*max(0,1-abs(k-.442)/.605)**1.25
    def band(u,t):
        a=(u-.5)*tau
        # Folded down points stay clear of the ribbon and the bill.
        v=232+(leaf(a)-232)*t
        return body(a,v,2.78+2.36*sin(pi*t)+1.662*ease(1,.1,abs(a)))
    grid('Linen collar',pearl,130,16,band,wrap=True,normal=(0,-1,.15))
    pipe('Rolled linen edge',pearl,[coords(band(i/128,1)) for i in range(129)],2.18,9)
    for s in (-1,1):
        def ribbon(u,t):
            a=u*tau
            shape=sin(pi*t)**.36
            w=(6.33+8*t)*shape
            h=(9+11.2*t)*shape
            crease=1-.19*sin(a*2+.6)**4*(1-smooth(t))
            return P(s*(2+27*t),102-4*t+cos(a)*w*crease,261+h*sin(a)-1.5*t)
        grid('Bow tie',bow,34,24,ribbon,wrap=True,normal=(0,1,0))
        pipe('Bow crease',rust,[(s*(7+q*13),109.2+q*1.52,262.1+q*3.91) for q in (0,.25,.56,.82,1)],.47,8)
    m.box('Knot',bow,P(0,109,261),(15.5,17.7,21.38),6)

# Each wing forms a broad paddle with four separately curved primaries.
def wings():
    for s in [-1,1]:
        part('Wing'+str(s))
        def basis(t):
            return P(s*(92+40.7*sin(1.86*t)),15-39*t-11*t*t,261+133*t)
        def prim(t,z):
            x,d,v=coords(basis(t))
            depth=56*z
            return P(x+s*(-10*z-12.4*z*z+5*t),d+depth,v-12*z)
        def main(u,t):
            a=tau*u
            # Extra thickness over the leading edge of the shoulder.
            b=t*.837
            side=sin(t*pi)**.53
            return prim(b,side*cos(a))+Vector((s*22*sin(a)*side,0,0))
        grid('Wing covert',ink,52,38,main,lambda u,t:(2*u,1-t),True,(0,1,0))
        for i,target in enumerate([-.742,-.304,.178,.65]):
            length=(.706,.884,1.021,1.105)[i]
            width=(.244,.334,.38,.392)[i]
            def flight(u,t):
                t=(1-cos(pi*t))*.5
                b=length*(.162+t*.838)
                r=sin(t*pi)**.388
                a=u*tau
                chord=target*ease(.02,.59,b)+width*cos(a)*r
                return prim(b,chord)+Vector((s*(18.21*sin(a)*r+13.28-5.49*i+(1.5-i)*ease(.63,1,t)*2.32),0,0))
            grid('Primary',ink,26,31,flight,lambda u,t:(u,.24+1.12*t),True,(0,1,0))
        part('Mantle'+str(s))
        def cape(u,t):
            a=tau*u
            r=sin(t*pi)**.534
            return P(s*(98.4+14*t+27*r*sin(a)-8*r*cos(a)),12.6+74*r*cos(a)+14*t,
                     258+84*t+21*cos(a)*r)
        grid('Shoulder',ink,48,26,cape,lambda u,t:(1.68*u,.91*(1-t)),True,(0,1,0))
        part('Body')
        def armhole(u,t):
            a=u*tau
            d=(.63+t*.132)*sin(a)
            v=304+(41.7+12*t)*cos(a)
            return body(s*(pi/2-d),v,2.94+4.15*sin(pi*t)**.61)
        grid('Ribbed armhole',rib,111,12,armhole,lambda u,t:(4*u,.41*t),True,(s,0,0))
    part('Body')
    def tail(u,t):
        a=tau*u
        r=(1-t**1.7)**.69
        return P(32.8*r*sin(a),-77-41*t+15*r*cos(a),361+65*t)
    grid('Pointed tail',ink,47,23,tail,lambda u,t:(1.38*u,.68*t),True,(0,1,0))

# Smooth, contiguous webbing and three rounded toe lobes per foot.
def feet():
    for s in (-1,1):
        part('Foot'+str(s))
        def legs(u,t):
            a=tau*u
            r=15.4+20*(t-.488)**2-4.12*ease(.75,1,t)
            return P((45+3.54*t)*s+r*cos(a),-2.5+9*t+(r+1.44)*sin(a),419+65*t)
        grid('Ankle',web,36,24,legs,wrap=True,normal=(-1,0,0))
        def shoe(u,q):
            a=tau*u;t=(1-cos(pi*q))/2
            r=sin(q*pi)**.86
            v=480-16.8*signed(r*cos(a),.79)
            return P(s*(46+10*t+29*r*sin(a)),-23+64*t,v)
        grid('Foot',web,45,24,shoe,wrap=True,normal=(0,0,-1))
        for j in (-1,0,1):
            def toe(u,q):
                a=tau*u
                t=(1-cos(pi*q))/2
                r=sin(q*pi)**.787
                x=49+(14+j*33)*ease(.02,.862,t)
                d=-3+(96-21*abs(j)-5*j)*t
                depth=signed(r*cos(a),.88)
                v=481.64+2.96*t-(14.82+3.1*cos(pi*t*.5)-3.51*abs(j)*ease(.18,.65,t))*depth
                return P(s*(x+(18.88-2.18*t)*sin(a)*r),d,min(497.26,v))
            grid('Toe',web,39,28,toe,wrap=True,normal=(0,0,-1))

def proof():
    m.studio(558,beauty=(.81,-1,.21),lights=[
        ('Key',(-.82,-.72,1.11),77,'fff2e1'),('East',(.87,-.62,.85),42,'fff4ea'),
        ('Tile',(.3,-1.21,.19),27,'fff5ef'),('Rim',(.3,1.22,.74),62,'ffefd9'),
        ('Soft',(-.16,-.5,-.73),15,'ffcda1')])
    scene.world.color=(.205,.179,.174)
    scene.view_settings.view_transform='Standard'
    scene.view_settings.look='None'
    scene.view_settings.exposure=-.64
    bpy.ops.wm.save_as_mainfile(filepath=str(BUILD/'tilly.blend'),compress=True)
    if '--proof' not in args:return
    scene.world.use_nodes=True
    nt=scene.world.node_tree
    bg=nt.nodes['Background']
    mix=nt.nodes.new('ShaderNodeMixRGB')
    mix.inputs[1].default_value=(.205,.179,.174,1)
    mix.inputs[2].default_value=(1.327,1.087,.946,1)
    nt.links.new(nt.nodes.new('ShaderNodeLightPath').outputs['Is Camera Ray'],mix.inputs[0])
    nt.links.new(mix.outputs[0],bg.inputs[0])
    camera=scene.camera
    scene.cycles.samples=7 if '--draft' in args else 22
    scene.render.use_persistent_data=True
    scene.render.film_transparent=False
    views=[('front',0,0),('profile',-pi*.5,0),('back',pi,0),('beauty',-.664,.089)]
    poses=next((a[8:] for a in args if a.startswith('--poses=')),None)
    if poses:
        views=[('pose'+s,-pi*.5 if s.endswith('s') else -.586 if s.endswith('b') else 0,.1) for s in poses.split(',')]
    for label,a,e in views:
        if poses:scene.frame_set(int(label[4:].rstrip('sb')))
        eye=Vector((sin(a)*cos(e),-cos(a)*cos(e),sin(e)))
        camera.location=eye*1480
        camera.rotation_euler=(-eye).to_track_quat('-Z','Y').to_euler()
        camera.data.ortho_scale=542
        scene.render.resolution_x=414
        scene.render.resolution_y=542
        if poses:
            camera.data.ortho_scale=720
            scene.render.resolution_x=570
            scene.render.resolution_y=720
        scene.render.filepath=str(BUILD/('tilly-'+label+'.png'))
        bpy.ops.render.render(write_still=True)

# Putt, chip and skip irons share a hickory shaft and leather grip.
# Positive X is the line of play. The centre of the ball is one radius
# in front of the striking face on the impact frame.
grip=P(0,147,344)
clubTip=P(0,191.5,483)
ball=P(30,211.4,480)
def implement():
    wood=paint('Hickory','99562a',satin)
    wrap=paint('Wrap','18232c')
    enamel=paint('Enamel','007862',satin)
    silver=paint('Steel','c1e3e5',brass)
    part('Club')
    axis=(clubTip-grip).normalized()
    right=Vector((1,0,0))
    side=axis.cross(right)
    def pin(label,mat,start,end,r):
        m.spindle(label,mat,grip+start*axis,grip+end*axis,r,16)
    pin('Hickory shaft',wood,-42,146,4.73)
    pin('Shaft coating',silver,38,141,5.01)
    pin('Ferrule',wrap,115,139,6.5)
    pin('Golden ring',gold,114,118,6.82)
    pin('Hosel',gold,132,144,7.11)
    pin('Grip',wrap,-46,41,8.41)
    for d in (-46,-41,35,40):
        pin('Guard',gold,d,d+2.55,8.88)
    pipe('Leather spiral',slate,[coords(grip+axis*(-38+.28*i)+8.31*(right*cos(.314*i)+side*sin(.314*i))) for i in range(257)],.444,5)
    box('Blade',gold,(0,211.4,481.2),(24.8,72,26.4),5.3)
    box('Impact surface',silver,(12.21,211.4,481.4),(1.58,68.5,21.47),.66)
    box('Mallet inlay',enamel,(-11.77,211.4,481.4),(3.35,61,16.4),1.44)
    for j in range(-2,3):
        box('Groove',slate,(12.986,211.4,481+j*3.48),(.25,53,.74),.1)
    for d in (191,231):bolt((-13,d,481),2.73,gold)
    box('Sight',pearl,(-2,211.4,468.1),(16,3.3,1.12),.322)

def limb_frame(tip,normal):
    y=tip.normalized()
    z=Vector(normal)
    z=(z-y*y.dot(z)).normalized()
    return Matrix((y.cross(z),y,z)).transposed()
def rotation(axis,degrees):
    return Matrix.Rotation(radians(degrees),3,axis)
def about(p,a):
    return Matrix.Translation(p) @ a.to_4x4() @ Matrix.Translation(-p)
def attach(a,b,u,v,n0,n1):
    q=limb_frame(v-u,n1) @ limb_frame(b-a,n0).transposed()
    return Matrix.Translation(u) @ q.to_4x4() @ Matrix.Translation(-a)

def shoulder(s):return P(s*92,15,261)
def elbow(s):return P(s*128,-9,327)
def hand(s):return P(s*132,-30,384)

def bend(s,dst):
    a,b,c=shoulder(s),elbow(s),hand(s)
    # A puffin folds its broad wing at the wrist. Keep the elbow outside
    # the chest and let the overlapping coverts slide past the primaries.
    u=P(s*110,1,278)
    k=(dst-u).normalized()
    pole=Vector((s,-.453,-.36))
    outside=(pole-k*pole.dot(k)).normalized()
    v=u.lerp(dst,.504)+outside*36
    upper=attach(a,b,u,v,(s,0,0),(s,-.63,.11))
    lower=attach(c,b,dst,v,(s,0,0),(s*.38,-1,.11))
    return upper,upper.inverted()@lower

def feathers():
    # Blend around the elbow. Outside the joint both sets of feathers
    # follow their own bone without changing length or crossing one another.
    for obj in m.parts:
        for s in [-1,1]:
            arm=obj.vertex_groups.get('Wing'+str(s))
            if not arm:continue
            primary=obj.vertex_groups.new(name='Fore'+str(s))
            for v in obj.data.vertices:
                t=ease(286,371,252-v.co.z)
                if t:
                    primary.add([v.index],t,'REPLACE')
                    arm.add([v.index],1-t,'REPLACE')

def motion():
    scene.frame_end=369
    for name,pivot,parent in [('Body',(0,0,374),'Root'),('Head',(0,0,240),'Body'),
                              ('Cap',(0,0,72),'Head'),('Jaw',(0,105,187),'Head')]:
        m.bone(name,P(*pivot),[],parent)
    m.bone('Club',grip,[],'Body')
    for s in [-1,1]:
        m.bone('Wing'+str(s),shoulder(s),[],'Body')
        m.bone('Mantle'+str(s),P(105*s,12.3,302),[],'Body')
        m.bone('Fore'+str(s),elbow(s),[],'Wing'+str(s))
        m.bone('Foot'+str(s),P(s*46,8,464),[])
        m.bone('Eye'+str(s),P(61.71*s,face_d(61.71,147),147),[],'Head')
    feathers()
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

    for f in range(1,scene.frame_end+1):
        t=(f-1)/96
        idle=1<=f<=97
        wave=101<=f<=149
        jump=153<=f<=201
        drive=f>=209
        phase=(f-209)%56
        lift=0
        sway=0
        spin=0
        small=0
        if idle:
            small=sin(t*tau)
            lift=sin(t*tau*2)*2.6
            sway=2.37*small
        if wave:
            h=(f-101)/48
            lift=4*sin(h*pi)**2
            sway=8.4*sin(h*pi)**2
        if jump:
            h=(f-153)/48
            rise=clamp((h-.21)/.49)
            lift=4*78*rise*(1-rise)-10.2*sin(pi*clamp(h/.21))**2-7.3*sin(pi*clamp((h-.7)/.267))**2
            sway=-8.7*sin(tau*rise)
        if drive:
            i=min(2,(f-209)//56)
            strength=(.56,1,.81)[i]
            arc=curve([(0,.092),(3,.162),(7,.669),(10,1),(11,.965),(14,.46),
                       (15,.245),(16,0),(17,-.29),(19,-.761),(22,-1.15),(25,-1.12),
                       (28,-.97),(33,-.586),(39,-.32),(48,.092)])(phase)*strength
            spin=-20.6*arc
            club=about(grip,rotation('Y',36*arc))
            key('Club',club)
        else:
            key('Club',Matrix.Translation(P(0,0,319)) @ Matrix.Scale(.001,4) @ Matrix.Translation(-grip))
        key('Root',Matrix.Translation(Vector((0,0,max(0,lift) if jump else 0))))
        rotate('Body',0,sway,spin,(0,0,lift if not jump else min(lift,0)))
        if drive:
            rotate('Head',10-7*ease(18,29,phase)*ease(48,39,phase),.49*spin,-.73*spin+21*ease(18,26,phase)*ease(48,39,phase),(0,0,6))
        else:
            rotate('Head',1.72*small-7.42*lift/78,-2.43*small-sway*.57,8.42*sin(t*tau*2) if idle else 1.23*sway)
        rotate('Cap',.51*small,0,0,(0,0,1.73*abs(lift)/15 if wave else 0))
        rotate('Jaw',max(0,7.33*sway/8.4) if wave else max(0,lift*.1) if jump else 0)
        blink=min(abs(f-i) for i in [29,74,141,157,188,246,302,358])
        for s in (-1,1):
            side=str(s)
            pivot=m.bones['Eye'+side]
            key('Eye'+side,about(pivot,Matrix.Diagonal(Vector((1,1,.062+.938*ease(0,2.36,blink))))))
            if drive:
                u,v=bend(s,club @ P(s*18,151-3.8*s,344-11.94*s))
                key('Wing'+side,u)
                key('Fore'+side,v)
            else:
                amount=2.3*(1-cos(t*tau*2)) if idle else 0
                flap=0
                if wave and s<0:
                    a=ease(0,.226,h)*ease(1,.761,h)
                    amount=(77.6+7.7*cos(h*tau*3))*a
                    flap=12*sin(h*tau*3)*a
                if jump:amount=59*ease(.17,.41,h)*ease(.84,.61,h)
                rotate('Wing'+side,-amount*.236,-s*amount,-s*.51*amount)
                rotate('Fore'+side,-flap,-s*flap,s*.19*amount)
            scale=1 if drive else .47
            center=m.bones['Mantle'+side]
            delta=Vector((0,0,0)) if drive else Vector((-s*19,1,13))
            key('Mantle'+side,Matrix.Translation(delta) @ about(center,Matrix.Scale(scale,3)))
            kick=23*max(0,lift)/78 if jump else 0
            rotate('Foot'+side,-kick*(.85+.24*s),-s*kick*.43,-s*kick*.61)
    print(m.name,len(m.parts),'parts',len(m.bones),'bones',sum(len(p.data.vertices) for p in m.parts),'vertices')
    m.armature.animation_data.action.name='Gull Post • Tilly'
    for f,label in [(1,'Watch'),(101,'Hello'),(153,'Birdie'),(209,'Putt'),(265,'Chip'),(321,'Skip')]:
        scene.timeline_markers.new(label,frame=f)
    scene.frame_set(1)


def check_play():
    rig=m.armature
    def skin(name):
        b=rig.pose.bones[name]
        return b.matrix @ b.bone.matrix_local.inverted()
    bottom=[v.co.copy() for o in m.parts if o.name.startswith('Blade') for v in o.data.vertices]
    error=0
    sole=999
    for first in [209,265,321]:
        for f in range(first,first+49):
            scene.frame_set(f)
            club=skin('Club')
            sole=min(sole,min((club@p).z+245.26 for p in bottom))
            for s in [-1,1]:
                wing=skin('Fore'+str(s))
                diff=(wing @ hand(s)-club @ P(s*18,151-3.8*s,344-11.94*s)).length
                error=max(error,diff)
            if f==first+16:
                centre=club @ P(13,211.4,480)
                print('Contact', f, 'ball-to-face distance',round((centre-ball).length,6))
                assert (centre+Vector((17,0,0))-ball).length < .001
            elif f==first:
                gap=(club.inverted() @ ball).x-13-17
                print('Address',f,'clearance',round(gap,5))
                assert gap>1
    print('Largest grip error', round(error,7),'minimum sole clearance',round(sole,6))
    assert error<.002 and sole>.08
    scene.frame_set(1)


feet()
vest()
wings()
collar()
face()
eyes()
bill()
cap()
implement()
motion()
check_play()
proof()
if '--export' in args:
    scene.frame_set(1)
    m.export('turntide-links/assets/models',18,frame_step=1,finishes=finishes,texcoords=True)
