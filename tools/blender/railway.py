"""Pip, the camp train's driver. Blender 5.1, from the repository root.
blender -b -t 8 --python-exit-code 5 -P tools/blender/railway.py -- pip --proof
The sculpt takes its dimensions from docs/art/rattletrap-express/pip.webp.
x goes right from the front centre, d runs along the profile, v down the sheet.
"""
from pathlib import Path
import math,random,sys
from math import sin,cos,pi,atan2,sqrt,radians,exp,floor,acos
sys.path.insert(0,str(Path(__file__).resolve().parent))
from atelier import Model,ROOT,BUILD,Vector,bpy,color
import heist as bench
import tidelight as kit
from tidelight import smooth,part,surface
from mathutils import Matrix, Euler
args=sys.argv[sys.argv.index('--')+1:]
base=760
centre=bench.centre=kit.centre=476
m=bench.m=kit.m=Model(args[0])
scene=m.scene
rng=random.Random(3257)
tau=pi*2

def point(x,d,v):return Vector((-x,d-base,centre-v))
def coords(p):return (-p.x,p.y+base,centre-p.z)
def clamp(x,lo=0,hi=1):return max(lo,min(hi,x))
def ramp(a,b,x):
    t=clamp((x-a)/(b-a))
    return t*t*(3-2*t)
def mix(a,b,t):
    f=clamp(t)
    return tuple(a[j]*(1-f)+b[j]*f for j in range(3))
def rgb(h):return color(h)[:3]
def shade(a,f):return tuple(max(0,c*f) for c in a[:3])
def gradient(stops,v):
    for i,(d,a) in enumerate(stops[1:]):
        if v<=d:
            e,b=stops[i]
            return mix(b,a,(v-e)/(d-e))
    return stops[-1][1][:3]

def bone(name,centre,parent='Root'):
    m.bone(name,point(*centre),[(1,(0,0,0),(0,0,0)),(49,(0,0,0),(0,0,0))],parent)

def rig():
    bone('Body',(0,772,569))
    bone('Shoulders',(0,826,554),'Body')
    bone('Head',(0,870,468),'Shoulders')
    for s in [-1,1]:
        bone(f'Upper{s}',(76*s,891,566),'Shoulders')
        bone(f'Elbow{s}',(73*s,866,639),f'Upper{s}')
        bone(f'Wrist{s}',(51*s,878,718),f'Elbow{s}')
        bone(f'Haunch{s}',(81*s,718,611),'Body')
        bone(f'Hock{s}',(86*s,701,685),f'Haunch{s}')
        bone(f'Heel{s}',(86*s,688,724),f'Hock{s}')
    for s in [-1,1]:
        bone(f'Ear{s}',(48*s,865,344),'Head')
        bone(f'Lid{s}',(58*s,963,399),'Head')
        bone(f'Brow{s}',(61*s,951,353),'Head')

finishes={}
finish={}
for tag,k,rough in [('Fur',0,.66),('Snout',.05,.3),('Iris',.01,.24),('Enamel',.36,.39),
                     ('Hem',.56,.28),('Twill',.01,.68)]:
    finish[tag]=m.material(tag,'ffffff',k,rough)
def pigment(tag,name,tint,sheen=0):
    f=finish[tag].node_tree.nodes['Principled BSDF'].inputs
    mat=m.material(name,tint,f['Metallic'].default_value,f['Roughness'].default_value)
    inp=mat.node_tree.nodes['Principled BSDF'].inputs
    if sheen:
        inp['Sheen Weight'].default_value=sheen
        inp['Sheen Roughness'].default_value=.43
        inp['Sheen Tint'].default_value=(.94,.64,.35,1)
    finishes[name]=finish[tag]
    return mat

def dye(obj,fn):
    # Pigments are shared by the Cycles study and the compact skinned GLB.
    geo=obj.data
    base=geo.materials[0]
    name=base.name+' variation'
    if name not in bpy.data.materials:
        a=base.copy()
        a.name=name
        finishes[name]=finishes[base.name]
        nt=a.node_tree
        layer=nt.nodes.new('ShaderNodeVertexColor')
        layer.layer_name='Dye'
        nt.links.new(layer.outputs['Color'],nt.nodes['Principled BSDF'].inputs['Base Color'])
    geo.materials[0]=bpy.data.materials[name]
    attr=geo.color_attributes.new(name='Dye',domain='POINT',type='BYTE_COLOR')
    attr.data.foreach_set('color',[a for vert in geo.vertices for a in (*fn(*coords(vert.co)),1)])
    return obj

coat=pigment('Fur','Cinnamon','b4612e',.14)
honey=pigment('Fur','Golden guard hairs','e68c3e',.16)
bib=pigment('Fur','Warm ivory','ffe3b1',.11)
glove=pigment('Fur','Coffee','552d21',.095)
skin=pigment('Fur','Inner ear','de7448',.13)
seal=pigment('Fur','Sepia','321609')
lash=pigment('Fur','Eyelashes','190d0a')
smile=pigment('Fur','Mouth','49180f')
red=pigment('Snout','Cranberry','862e19')
weft=pigment('Twill','Vermilion','c71424',.043)
warp=pigment('Twill','Crimson','930920',.04)
trim=pigment('Hem','Polished brass','f49e3c')
copper=pigment('Enamel','Hammered copper','c5652e')
coin=pigment('Enamel','Coins','ea893d')
raw=pigment('Enamel','Umber','8b3b20')
sclera=pigment('Iris','Bone china','fff5e8')
iris=pigment('Iris','Tiger eye','a94910')
pupil=pigment('Iris','Bistre','190d09')
spot=m.material('Sky sparkle','ffffff',0,.18,.78)
def stroke(n,a,path,steps=3,k=9,s=1,axis=(0,1,0)):
    return kit.sweep(n,a,[(x,d-base,v,*rest) for x,d,v,*rest in path],steps,k,s,axis)
def ell(n,a,c,r,k=28,bands=16):
    x,d,v=c
    w,dep,h=r
    rows=[]
    for j in range(bands+1):
        t=(j/bands-.5)*(pi-.004)
        rows.append([point(x+w*cos(t)*sin(u*tau/k),d+dep*cos(t)*cos(u*tau/k),v+h*sin(t)) for u in range(k)])
    return m.loft(n,a,rows,smooth=True)
def rotate(obj,origin,theta,axis='X'):
    turn=Matrix.Rotation(radians(theta),3,axis)
    p=point(*origin)
    for vert in obj.data.vertices:vert.co=p+turn@(vert.co-p)
    obj.data.update()
    return obj

# Cheek widths and planes through the skull, with a tapered snout.
# Keep the smile and bridge part of a single continuous surface.
head_rows=[
 (307,2,906,911,0,4),(309,25,872,942,0,4),(316,46,850,967,0,4),
 (329,69,828,988,0,4),(345,82,814,1000,0,5),
 (361,93,801,1005,6,6),(381,101,791,1007,15,8),
 (395,106,787,1008,30,11),(399,107,786,1009,44,13),
 (404,108,784,1010,68,17),(411,110,783,1011,79,16),
 (424,112,784,1011,79,11),(436,112,791,1010,69,7),
 (447,108,803,1004,61.5,6),(458,101,815,999,51,4),(469,91,826,992,39.4,4),
 (480,78,843,981,25,3),(495,54,858,966,13,3),
 (504,25,892,942,3,2),(506,1,916,919,0,2)]
def headrow(v):
    for a,b in zip(head_rows,head_rows[1:]):
        if v<=b[0]:return tuple(i+(j-i)*clamp((v-a[0])/(b[0]-a[0])) for i,j in zip(a,b))
    return head_rows[-1]
def forehead(x,row):
    v,w,rear,face,snout,power=row
    c=sqrt(max(0,1-clamp(x/w,-1,1)**2))
    a=(abs(x)-58)/28.4
    b=(v-392-1.25*clamp(a,-1,1))/(32.6+3.7*clamp(a,-1,1)**2)
    nose=c**power
    t=ramp(392,426,v)*(1-ramp(457,499,v))
    nose+=(exp(-(x/41.4)**4)-nose)*t
    d=(face+rear)/2+(face-rear)*.5*c+snout*nose
    # Carry each orbital plane to the temple so the cheek never covers
    # the far edge of the sclera when viewed in profile.
    socket=1-ramp(.98,1.89,sqrt(min(0,a)**2+b*b))
    seat=965-35.8*a-2.4*max(0,1-a*a-b*b)
    seat=max(seat,.5*(face+rear)+.13*c*(face-rear))
    d-=socket*max(0,d-seat)
    d-=2.05*exp(-((abs(x)-51)/7)**2-((v-438)/5.3)**2)
    return d
def bridge(x,v):return forehead(x,headrow(v))
def face():
    part('Head')
    rings=[]
    for row in smooth(head_rows,4):
        v,w,rear,face,snout,power=row
        ring=[]
        for j in range(120):
            q=tau*j/120
            x=w*sin(q)
            d=forehead(x,row) if cos(q)>0 else (face+rear)/2+cos(q)*(face-rear)*.5
            ring.append(point(x,d,v))
        rings.append(ring)
    cap=m.loft('Cheeks, chin and muzzle',coat,rings,smooth=True)
    rust,caramel,cream,pecan=map(rgb,['a14b1d','de782e','ffd398','632d17'])
    def colour(x,d,v):
        a=abs(x)
        warm=mix(pecan,rust,ramp(807,912,d))
        warm=mix(warm,caramel,ramp(856,972,d)*ramp(301,405,v))
        rim=sqrt(((abs(x)-54)/32)**2+((v-396)/34)**2)
        warm=mix(warm,cream,.79*exp(-((rim-1.21)/.33)**2)*ramp(860,953,d))
        bridge=ramp(38,15,a)*ramp(417,399,v)*ramp(943,984,d)
        warm=mix(warm,rust,bridge)
        cheek=419+10*sin(a/30)-19*ramp(996,1078,d)-20*ramp(71,110,a)
        glaze=mix(cream,rgb('d4864c'),.58*ramp(453,508,v))
        c=mix(warm,glaze,ramp(cheek-4,cheek+5,v)*ramp(836,920,d))
        smileY=449-15*(1-ramp(994,1029,d))+3*ramp(1020,1060,d)
        return shade(c,1-.36*exp(-((v-smileY)/5)**2)*ramp(991,1018,d)-.6*exp(-((v-439)/4.6)**2-((a-51)/7)**2)*ramp(900,980,d))
    dye(cap,colour)
    muzzle=ell('Velvet nose',red,(0,1092,406),(19.3,15,17.35),42,22)
    for u in muzzle.data.vertices:
        u.co.x*=clamp(1.01+(u.co.z-(centre-406))*.0123,.62,1.15)
    muzzle.data.update()
    for s in [-1,1]:
        a=ell('Nostril',seal,(s*12,1103.5,405),(3.55,1.95,4.92),18,10)
        rotate(a,(s*12,1103.5,405),s*36,'Z')
        # Trace the actual outer cheek for each side of the smile.
        path=[]
        for v,x,r in [(436,54,.09),(437,52,1.54),(441,49,1.43),(446,45,1.12),(450,40,1.05),
                   (453,34,.97),(455,27,.93),(455.6,21,.91),(456,13,.91),(455.2,7,.96),(453,0,.88)]:
            path.append((x*s,bridge(x,v)+1.14,v,r))
        stroke('Smile',smile,path,3)
        stroke('Dimple',smile,[(x*s,bridge(x,v)+.9,v,r) for x,v,r in [(49,435,.13),(52,437,1.12),(57,439,.1)]],4,6)

def eye(s):
    part(f'Lid{s}')
    def E(u,v,h=0):
        swell=(1-u*u-v*v)
        d=966-35.8*u+8*swell+.77*h
        x=(58+28.4*u+5*swell+.63*h)*s
        return (x,d,392+32.6*v+1.25*u+3.7*max(0,v)*u*u)
    def disc(n,a,centre,scale,offset,k=52,rings=9):
        rows=[]
        for i in range(rings+1):
            r=.002+.998*i/rings
            ring=[]
            for j in range(k):
                t=tau*j/k
                ring.append(point(*E(centre[0]+scale[0]*r*cos(t),centre[1]+scale[1]*r*sin(t),offset)))
            rows.append(ring)
        return m.loft(n,a,rows,smooth=True)
    # Thin closed menisci have their underside sunk into the socket.
    cornea=disc('Sclera',sclera,(0,0),(1,1),0)
    dye(cornea,lambda x,d,v:mix(rgb('fffff9'),rgb('975536'),.94*ramp(389,359,v)))
    ring=lambda r,h:[(*E(r*cos(t*pi/24),r*sin(t*pi/24),h),1.2-.57*sin(t*pi/24)) for t in range(49)]
    stroke('Lid line',lash,ring(1,.28),1,8)
    a=(-.286,.148)
    disc('Limbus',seal,a,(.653,.801),1.0)
    amber=disc('Amber iris',iris,a,(.597,.724),1.54)
    browns=[(377,rgb('321110')),(396,rgb('813108')),(414,rgb('d37218')),(423,rgb('faa23c'))]
    dye(amber,lambda x,d,v:gradient(browns,v))
    disc('Pupil',pupil,(-.32,.112),(.45,.562),2.32)
    disc('Catchlight',spot,(-.54,-.267),(.107,.101),3.12,22,3)
    disc('Glint',spot,(-.439,-.345),(.027,.027),3.09,12,2)
    path=[]
    for j in range(21):
        q=pi+pi*j/20
        path.append((*E(1.023*cos(q),1.02*sin(q),.5),1+2.81*sin(j*pi/20)**.76))
    stroke('Upper lash',lash,path,2,9)
    for u,v in [(.86,-.49),(.96,-.29)]:
        x,d,y=E(u,v,1.3)
        stroke('Lash tip',lash,[(x,d,y+2,.6),(x+1.7*s,d-.4,y,1.55),(x+6*s,d-3,y-5,.07)])
    part('Head')
    path=[]
    for j in range(13):
        q=pi+pi*j/12
        x,d,v=E(1.11*cos(q),1.19*sin(q),.52)
        path.append((x,bridge(x,v)-1.25+2.49*sin(j*pi/12),v,.16+5.4*sin(j*pi/12)**.64))
    stroke('Upper lid',honey,path,3)
    part(f'Brow{s}')
    path=[]
    for x,v,r in [(31,356,.47),(37,344,2.81),(49,337,4.41),(60,335,4.6),(75,341,3.29),(87,357,.18)]:
        path.append((x*s,bridge(x,v)+1.6,v,r))
    stroke('Espresso brow',seal,path,4,10)

def ears():
    for s in [-1,1]:
        part(f'Ear{s}')
        rings=[]
        control=[
          (48,872,357,11,15),(59,859,343,38,32),(68,840,322,53,42),
          (78,819,291,58,42),(81,801,258,48,34),(89,792,225,32,23),
          (94,784,204,18,12),(97,784,199,1,1)]
        for x,d,v,w,h in smooth(control,5):
            tip=ramp(356,208,v)
            row=[]
            for i in range(68):
                t=tau*i/68
                ward=sin(t)
                face=cos(t)
                lobe=w*ward
                rim=h*(face-1.48*ramp(.41,.94,face))
                rim+=h*.19*exp(-((face-.48)/.13)**2)
                x0=x+lobe+rim*.24
                d0=d-1.03*lobe+rim+s*(tip*23+7)+3.7+6*ramp(218,315,v)
                v0=v+tip*(1-s)*5.25+ward*tip*w*.083
                row.append(point(s*x0,d0,v0))
            rings.append(row)
        pinna=m.loft('Leaf ear',honey,rings,smooth=True)
        # Inner shell warms toward the lip. Follow the rings into the cup.
        colors=[]
        for j,r in enumerate(rings):
            tip=j/(len(rings)-1)
            for i in range(len(r)):
                q=i*tau/len(r)
                front=cos(q)
                a=sin(q)
                fur=mix(rgb('7b3214'),rgb('e79347'),.6*tip+.43*ramp(-.73,.38,front))
                bright=mix(fur,rgb('ffd899'),exp(-((front-.50)/.21)**2)*.96)
                inner=mix(rgb('64241a'),rgb('e6773e'),.54*tip+.24+.54*a)
                c=mix(bright,inner,ramp(.53,.66,front)*ramp(.12,.31,tip)*(1-ramp(.89,.98,tip)))
                colors.append(c)
        out=iter(colors)
        dye(pinna,lambda *p:next(out))

def coins():
    # Each embossed plate has its own orientation on the bridge. Project
    # the lip points onto the sculpt again across the changing curvature.
    from mathutils.bvhtree import BVHTree
    part('Head')
    head=m.parts[0].data
    tree=BVHTree.FromPolygons([v.co for v in head.vertices],[p.vertices[:] for p in head.polygons])
    shapes=[
      (0,915,307,11,9),(22,924,310,9,8),(0,935,309,12,9),
      (26,946,316,13.2,8.5),(0,956,312,13,10.5),
      (34,961,326,10,7),(19,975,326,10.21,9),(0,977,320,12,9),
      (0,991,332,10.8,8.8),(18,995,339,7.8,8),
      (0,1005,345,7.2,6.8),(14,1002,353,6.9,6.5),
      (0,1011,359,6.4,6.3),(11,1008,365,6,6),
      (0,1017,371,6.4,6.4),(10.4,1015,381,6.4,7.2),
      (10,1026,391,6.6,6.3),(0,1036,396,6.7,7.4),
      (9.7,1045,400,6,6),(0,1055,402,7,6.4),(0,1071,404,7.8,6.3),(0,1024,387,4.91,6.3)]
    for i,(X,d,v,rx,ry) in enumerate(shapes):
        for s in ([-1,1] if X else [1]):
            c,n,_,_=tree.find_nearest(point(s*X,d,v))
            U=Vector((-1,0,0))
            ux=(U-n*n.dot(U)).normalized()
            uy=ux.cross(n)
            tilt=s*(.16*sin(i*23)-X*.013)
            u=ux*cos(tilt)+uy*sin(tilt)
            b=uy*cos(tilt)-ux*sin(tilt)
            def disc(t,r,lift):
                pt=c+(u*rx*cos(t)+b*ry*sin(t))*(r*(1+.049*cos(3*t+i*4.61)))
                q=tree.ray_cast(pt+20*n,-n,45)[0]
                return (q if q is not None else pt)+n*lift
            k=20
            outline=[(1.14,-1),(1.14,.79),(1,1.32),(.87,2.33),(.72,2.61),(.49,2.35),(.09,2.25)]
            rows=[[disc(tau*j/k,r,z) for j in range(k)] for r,z in outline]
            piece=m.loft('Penny '+str(i),coin,rows,smooth=True)
            swatches=['793117','8e411b','ad471b','ffcd73','ffd496','f39746','eda653']
            colors=iter([rgb(h) for h in swatches for j in range(k)])
            dye(piece,lambda *p:next(colors))


# A short, combed undercoat. Each fiber is rooted in a surface triangle
# and follows its local tangent, with the same pigment and skin weights
# as the animal beneath. Wider hairs define the tufts along the silhouette.
def comb(obj,density,field,seed):
    from bisect import bisect_left
    rand=random.Random(seed)
    if lightweight:density*=.149
    geo=obj.data
    geo.calc_loop_triangles()
    weights=geo.color_attributes.get('Dye')
    colors=[a.color[:] for a in weights.data] if weights else [geo.materials[0].diffuse_color[:]]*len(geo.vertices)
    normals=[a.normal.copy() for a in geo.vertices]
    coords0=[a.co.copy() for a in geo.vertices]
    tris=[tuple(t.vertices) for t in geo.loop_triangles]
    sizes=[]
    area=0
    for tri in geo.loop_triangles:
        area+=tri.area
        sizes.append(area)
    verts=[];faces=[];tints=[];smoothnorm=[]
    links={}
    linklist=[v.name for v in obj.vertex_groups]
    groups=[[(g.group,g.weight) for g in v.groups if g.weight>0] for v in geo.vertices]
    def add(pos,colour,normal):
        verts.append(pos);tints.append(colour);smoothnorm.append(normal.normalized())
    for j in range(round(area*density)):
        i,a,b=tris[bisect_left(sizes,rand.random()*area)]
        u=rand.random()**.5
        t=rand.random()
        k,p,q=1-u,u*t,u*(1-t)
        root=coords0[i]*k+coords0[a]*p+coords0[b]*q
        normal=(normals[i]*k+normals[a]*p+normals[b]*q).normalized()
        if normal.length<.8:continue
        x,d,v=coords(root)
        setup=field(x,d,v,normal)
        if not setup:continue
        (side,along,down),reach,bulk,width=setup
        if not reach:continue
        if lightweight:width*=1.23
        forward=Vector((-side,along,-down))
        forward-=normal*forward.dot(normal)
        if forward.length<.003:continue
        forward.normalize()
        side=normal.cross(forward)
        flutter=sin(x*.15+d*.08+v*.18)*.18+rand.uniform(-.19,.19)
        forward=(forward+side*flutter).normalized()
        side=normal.cross(forward)
        base=tuple(k*colors[i][s]+p*colors[a][s]+q*colors[b][s] for s in range(3))
        variance=rand.random()
        # In the GLB the key and rim lights both reach the tips. Keep
        # close highlights in the coat rather than blowing them out.
        hue=shade(base,.842+.186*variance if lightweight else .91+.44*variance)
        amount=.56+rand.random()*.68
        long=forward*reach*amount
        lift=bulk*rand.uniform(.6,1.31)
        across=side*min(width*.5*rand.uniform(.53,1.52),long.length*.23)
        start=root-normal*min(.81,bulk*.36)
        j0=len(verts)
        # Three successive tapered pairs and a separated tip.
        bend=rand.uniform(-.075,.077)*reach
        for along,spread,rise,lit in [(0,.5,0,.63),(.23,.96,.62,1),(.63,.6,.81,1.18)]:
            at=start+long*along+normal*lift*rise+side*(bend*sin(pi*along))
            add(at-across*spread,shade(hue,lit),normal-.14*side)
            add(at+across*spread,shade(hue,lit*.96),normal+.17*side)
        add(start+long+normal*lift*.51,shade(hue,1.15 if lightweight else 1.33),normal+.16*forward)
        faces.extend([(j0,j0+2,j0+3,j0+1),(j0+2,j0+4,j0+5,j0+3),(j0+4,j0+6,j0+5)])
        if len(linklist)>1:
            basis={}
            for r,w in ((i,k),(a,p),(b,q)):
                for g,value in groups[r]:basis[g]=basis.get(g,0)+w*value
            for g,value in basis.items():
                level=round(value*100)
                if level:links.setdefault((g,level),[]).extend(range(j0,j0+7))
    if not verts:return
    # Avoid recalculating shell orientation on thousands of separate strands.
    mesh=bpy.data.meshes.new('Comb • '+obj.name)
    mesh.from_pydata(verts,[],faces)
    mesh.update()
    mesh.polygons.foreach_set('use_smooth',[True]*len(faces))
    mesh.normals_split_custom_set_from_vertices(smoothnorm)
    mesh.materials.append(coat)
    groom=bpy.data.objects.new('Groom • '+obj.name,mesh)
    scene.collection.objects.link(groom)
    for name in linklist:groom.vertex_groups.new(name=name)
    if links:
        for (g,level),ids in links.items():groom.vertex_groups[g].add(ids,level/100,'REPLACE')
    else:groom.vertex_groups[0].add(list(range(len(verts))),1,'REPLACE')
    groom['strand']=True
    m.parts.append(groom)
    cols=iter(tints)
    dye(groom,lambda *p:next(cols))

def cheeks(x,d,v,n):
    a=abs(x)
    sign=1 if x>0 else -1
    if d>920 and a<max(29,45-(v-309)*.64) and v<415:return
    if d>888 and v<437 and ((a-57)/34)**2+((v-392)/39)**2<1.11:return
    if d>903 and v>417:
        if v>430 and d>987 and a<62 and abs(451-v-13*ramp(21,52,a))<7:return
        if d>1067:return
        rise=ramp(423,458,v)
        side=ramp(0,71,a)
        plump=ramp(45,95,a)
        long=11+plump*5
        return ((sign*side*1.10,-.84,.88*rise-.26+.32*ramp(99,116,a)),long,2.12+plump*.26,1.21+plump*.32)
    if d<871:
        return ((x*.01,-.7,.67),20.2,2.8,1.81)
    if v<365:
        if 943<d and 32<a<88 and v>326:return
        return ((sign*.4,-.75,-.5),13.4,2.1,1.55)
    return ((sign*.14,-.92,.25),13.8,2.3,1.74)

def earHair(x,d,v,n):
    a=abs(x)
    s=1 if x>0 else -1
    outer=n.y<.12 or -s*n.x<-.41
    return ((s*.55,-.57,-1),12 if outer else 7.6,1.53 if outer else .93,1.44 if outer else 1.24)

def fringe():
    if '--smooth' in args:return
    for i,obj in enumerate(list(m.parts)):
        if obj.name.startswith('Cheeks'):comb(obj,.122,cheeks,i+81)
        if obj.name.startswith('Leaf ear'):comb(obj,.128,earHair,i+121)
        if obj.name.startswith('Bellows'):comb(obj,.086,guard,i+65)
        if obj.name.startswith(('Breeches','Chestnut sleeve','Back leg')):comb(obj,.073,shanks,i+205)
        if obj.name.startswith('Tapered tail'):comb(obj,.067,autumn,i+654)



def latitudes(label,mat,path,s=1,steps=4,sides=36):
    rings=[]
    for x,d,v,w,h in smooth(path,steps):
        rings.append([point(s*(x+w*sin(t*tau/sides)),d+h*cos(t*tau/sides),v) for t in range(sides)])
    return m.loft(label,mat,rings,smooth=True)

def pelt():
    part('Body')
    ribs=smooth([(619,615,3,4),(636,615,57,52),(668,599,91,81),(722,590,107,116),
                (764,583,106,123),(820,571,104,128),(869,568,103,120),(918,568,89,102),
                (955,579,68,81),(975,575,42,40),(980,571,2,3)],5)
    def shoulder(d,v,w,h):
        inset=min(h*.63,32*(1-ramp(710,851,d)))
        return (0,d-base,centre-v-inset,w,h-inset)
    skin=m.oval('Bellows',coat,[shoulder(*r) for r in ribs],64)
    for p in skin.data.vertices:
        x,d,v=coords(p.co)
        f=ramp(852,968,d)*ramp(548,676,v)
        p.co.x*=1-.24*f
        p.co.y-=f*27
    skin.data.update()
    def under(x,d,v):
        wear=ramp(638,747,v)
        heat=ramp(630,900,d)
        back=mix(rgb('893913'),rgb('bf5b21'),heat)
        lower=mix(rgb('b96532'),rgb('f5b675'),heat)
        bib=ramp(887,947,d)*ramp(88,43,abs(x)+max(0,v-582)*.73)
        length=ramp(666,609,v+abs(x)*.28)
        return mix(mix(back,lower,wear),rgb('ffdfac'),max(bib*length,ramp(578,648,v)*.34))
    dye(skin,under)
    kit.weight(skin,'Shoulders',lambda x,d,v:ramp(735,874,d+base))
    part('Shoulders')
    neck=latitudes('Ruff',coat,[
       (0,884,414,65,57),(0,894,449,82,68),(0,888,478,94,85),
       (0,873,518,99,95),(0,861,564,94,82),(0,848,594,34,41)])
    dye(neck,lambda x,d,v:mix(rgb('94401b'),rgb('ffc886'),ramp(861,952,d)))
    kit.weight(neck,'Head',lambda x,d,v:ramp(535,442,v))

def paws(s,rear):
    # Each of the tucked toes has a separate claw and a softer sole.
    name=('Heel' if rear else 'Wrist')+str(s)
    part(name)
    dx,axis,w,h,depth=(724,86,35,24,63) if rear else (891,51,34,25,47)
    cap=ell('Rear pad' if rear else 'Fore pad',glove,(axis*s,dx,729),(w,depth,h))
    for p in cap.data.vertices:
        p.co.z=max(p.co.z,centre-751.72)
    cap.data.update()
    brown,espresso=rgb('603020'),rgb('32170f')
    dye(cap,lambda x,d,v:mix(brown,espresso,ramp(707,744,v)))
    for j in range(3):
        i=j-1
        big=(j==1)
        x0=axis+i*(19 if rear else 20)
        x=x0*s
        d=dx+depth*(.735 if big else .628)
        v=735 if big else 736
        toe=ell('Toe',glove,(x,d,v),(14.9 if big else 13.9,20,19 if big else 17.4),22,12)
        for p in toe.data.vertices:p.co.z=max(p.co.z,centre-753.25)
        toe.data.update()
        dye(toe,lambda x,d,v:mix(rgb('723b21'),espresso,ramp(717,748,v)))
        tip=stroke('Claw',raw,[(x,d+9,v-7,3),(x,d+16,v-7,4.3),(x+1*s,d+20,v-2,3.9),
                               (x+2*s,d+22,v+4,2.31),(x+2.9*s,d+22,v+8,.26)],3,9)
        dye(tip,lambda x,d0,v0:mix(rgb('85472b'),rgb('aa7950'),ramp(d+10,d+24,d0)))

def limbs():
    for s in [-1,1]:
        part(f'Haunch{s}')
        hind=latitudes('Breeches',coat,[
          (68,700,554,4,6),(72,697,570,27,43),(76,708,601,37,74),
          (78,720,640,41,74),(83,727,673,45,76),
          (86,726,697,39,67),(87,715,715,25,41),(87,705,723,6,10)],s)
        dye(hind,lambda x,d,v:mix(rgb('a74b1b'),rgb('d5752b'),ramp(639,789,d)*ramp(577,651,v)))
        kit.weight(hind,f'Hock{s}',lambda x,d,v:.36*ramp(658,722,v))
        part(f'Hock{s}')
        calf=latitudes('Back leg',coat,[
          (87,739,641,24,31),(86,719,666,35,42),(86,709,690,34,37),
          (86,688,715,30,35),(86,690,733,28,27),(86,704,740,8,12)],s)
        dye(calf,lambda x,d,v:mix(rgb('b95b23'),rgb('4e2414'),ramp(682,720,v)))
        kit.weight(calf,f'Heel{s}',lambda x,d,v:ramp(692,733,v))
        part(f'Upper{s}')
        fore=latitudes('Chestnut sleeve',coat,[
          (76,882,530,9,15),(78,886,550,28,42),(78,888,581,38,55),
          (76,883,613,41,58),(69,877,642,43,55),
          (61,870,681,35.5,44),(55,872,706,30,35),
          (51,878,723,28,32),(51,888,736,17,25),(51,891,742,4,5)],s)
        def tint(x,d,v):
            t=ramp(813,920,d)
            bark=mix(rgb('893817'),rgb('cf6c24'),t)
            cream=mix(bark,rgb('ffe1aa'),ramp(910,943,d)*ramp(649,554,v))
            return mix(cream,rgb('4a2318'),ramp(653,694,v-6*sin(1.3*x)))
        dye(fore,tint)
        kit.weight(fore,f'Elbow{s}',lambda x,d,v:ramp(605,667,v))
        paws(s,True)
        paws(s,False)


tail_path=[(0,675,645,47),(-2,634,676,42),(-6,592,698,36),
           (-9,548,710,32),(-9,510,712,29),(-11,477,704,24),
           (-10,453,691,18),(-6,440,677,11),(-4,437,669,.5)]
def tail():
    for i,p in enumerate(tail_path[:7]):
        bone('Link'+str(i),p[:3],'Body' if not i else 'Link'+str(i-1))
    part('Link0')
    # Stripes follow the rings along the taper instead of a global axis.
    course=smooth(tail_path,8)
    coords0=[point(*v[:3]) for v in course]
    sect=[]
    for i,(x,d,v,r) in enumerate(course):
        tangent=(coords0[min(i+1,len(course)-1)]-coords0[max(0,i-1)]).normalized()
        across=Vector((-1,0,0))
        up=across.cross(tangent).normalized()
        side=tangent.cross(up)
        rib=1-.021*cos(tau*(i-4)/6)
        sect.append([coords0[i]+r*rib*(cos(tau*j/36)*side+sin(tau*j/36)*up) for j in range(36)])
    segment=m.loft('Tapered tail',coat,sect,smooth=True)
    for j in range(1,7):segment.vertex_groups.new(name='Link'+str(j))
    colors=[]
    for j,row in enumerate(sect):
        # A soft bend between each adjacent pair of tail bones.
        segment_id=clamp(j/8-.21,0,6)
        a=floor(segment_id)
        left=1-segment_id+a
        ids=list(range(j*36,(j+1)*36))
        segment.vertex_groups[0].add(ids,0,'REPLACE')
        segment.vertex_groups[a].add(ids,left,'REPLACE')
        if a<6:segment.vertex_groups[a+1].add(ids,1-left,'REPLACE')
        cycle=sin((j-3.6)*pi/5.21)
        c=mix(rgb('9f461b'),rgb('ea8d3f'),ramp(-.34,.32,cycle))
        for i in range(36):
            colors.append(shade(c,.84+.22*sin(tau*i/36)))
    tint=iter(colors)
    dye(segment,lambda *p:next(tint))


# Cubic ribs define the lip sweeping from the ridge of the back down
# one side of the body. The lowermost one clears the root of the tail.
seams=[
 [(0,588,642),(18,590,645),(35,593,654),(48,600,673),(63,607,684),(92,623,688),(121,647,679)],
 [(0,612,600),(39,610,602),(79,609,614),(110,615,632),(128,636,645),(136,662,660),(137,700,676)],
 [(0,656,541),(45,652,544),(86,646,552),(117,653,575),(137,674,597),(145,702,625),(147,746,653)],
 [(0,718,487),(48,716,493),(93,712,505),(124,710,522),(145,723,554),(152,750,588),(151,798,616)],
 [(0,742,444),(49,746,453),(90,757,470),(118,778,496),(132,784,518),(141,809,545),(139,846,575)],
 [(0,798,462),(36,801,465),(74,815,470),(99,831,483),(114,851,495),(119,874,511),(109,901,526)]
]

def slab(name,mat,top,bottom):
    ny,nx=len(top),len(top[0])
    n=nx*ny
    faces=[]
    for i in range(ny-1):
        for j in range(nx-1):
            idx=i*nx+j
            quad=[idx,idx+nx,idx+nx+1,idx+1]
            faces.extend((quad,tuple(a+n for a in reversed(quad))))
    rim=[*range(nx),*range(2*nx-1,n,nx),*range(n-2,n-nx-1,-1),*range(n-2*nx,0,-nx)]
    for i,v in enumerate(rim):
        w=rim[i-1]
        faces.append((w,v,v+n,w+n))
    return m.mesh(name,mat,[p for row in top+bottom for p in row],faces,smooth=True)

def billet(obj):
    from mathutils.noise import noise
    russet,sun,ivory=map(rgb,['743e2d','da6f31','ffb967'])
    if m.name=='roller':russet,sun,ivory=map(rgb,['642419','cf5921','ffba5c'])
    def pigment(x,d,v):
        p=Vector((x,d,v))
        if m.name=='roller':p*=.602
        k=clamp(.575+.334*noise(p*.075)+.38*noise(p*.209)+.43*noise(p*.427))
        colour=mix(russet,sun,k)
        return mix(colour,ivory,ramp(.79,1.02,k)*.83)
    dye(obj,pigment)
    # Flashes of hammered foil, strongest toward a worn edge.
    paint=obj.data.materials[0]
    if paint.get('foil'):return
    paint['foil']=1
    nt=paint.node_tree
    shader=nt.nodes['Principled BSDF']
    source=nt.nodes.get('Color Attribute')
    if not source:source=next(n for n in nt.nodes if n.type=='VERTEX_COLOR')
    grunge=nt.nodes.new('ShaderNodeTexNoise')
    grunge.inputs['Scale'].default_value=20 if m.name=='roller' else 28
    grunge.inputs['Detail'].default_value=2.2 if m.name=='roller' else 5
    grunge.inputs['Distortion'].default_value=.81 if m.name=='roller' else 1.8
    remap=nt.nodes.new('ShaderNodeValToRGB')
    remap.color_ramp.elements[0].position=.36
    remap.color_ramp.elements[0].color=(.47,.39,.41,1)
    remap.color_ramp.elements[1].position=.616
    remap.color_ramp.elements[1].color=(1.69,1.83,1.63,1)
    color=nt.nodes.new('ShaderNodeMixRGB')
    color.blend_type='MULTIPLY'
    color.inputs[0].default_value=.46 if m.name=='roller' else .68
    bump=nt.nodes.new('ShaderNodeBump')
    bump.inputs['Strength'].default_value=.132 if m.name=='roller' else .19
    bump.inputs['Distance'].default_value=.87 if m.name=='roller' else 1.31
    connect=nt.links.new
    connect(grunge.outputs[0],remap.inputs[0])
    connect(grunge.outputs[0],bump.inputs['Height'])
    connect(remap.outputs[0],color.inputs[2])
    connect(source.outputs['Color'],color.inputs[1])
    connect(color.outputs[0],shader.inputs['Base Color'])
    connect(bump.outputs[0],shader.inputs['Normal'])

def platework():
    part('Body')
    profiles=[smooth(path,32) for path in seams]
    def arc(i,s):
        row=profiles[i]
        f=clamp(abs(s))*(len(row)-1)
        j=min(int(f),len(row)-2)
        x,d,v=mix(row[j],row[j+1],f-j)
        return point(x if s>=0 else -x,d,v)
    for i in range(5):
        def shell(u,s):
            a=arc(max(i-1,0),s)
            b,c=arc(i,s),arc(i+1,s)
            r=arc(min(5,i+2),s)
            p=b.lerp(c,u)
            p+=(c-a)*(.5*u*(1-u)**2)-(r-b)*(.5*u*u*(1-u))-(c-b)*(u*(1-u)*(1-2*u))
            return p
        def contour(u,s,h=0):
            tangent=shell(u+.005,s)-shell(u-.005,s)
            side=shell(u,min(1,s+.002))-shell(u,max(-1,s-.002))
            n=tangent.cross(side).normalized()
            return shell(u,s)+n*(9-13*u+3.4*sin(pi*u)+h),n
        def panel(u,s,h=0):
            # Round the two corners of each flank with a continuous radius.
            x=ramp(.883,1,abs(s))
            r=ramp(.21,0,u)
            f=ramp(.83,1,u)
            a=s*(1-.029*x*(r+f))
            b=u+.094*(r-f)*x
            return contour(b,a,h)
        W,H=96,18
        def layer(h):
            return [[panel(y/H,2*x/W-1,h)[0] for x in range(W+1)] for y in range(H+1)]
        plate=slab('Cuprous plate '+str(i),copper,layer(0),layer(-8.3))
        billet(plate)
        trail=[(0,2*x/W-1) for x in range(W)]+[(y/H,1) for y in range(H)]
        trail+=[(1,1-2*x/W) for x in range(W)]+[(1-y/H,-1) for y in range(H)]
        ring=[panel(u,s,-1.45) for u,s in trail]
        for label,met,radius,dy in [('Folded edge',raw,4.88,-1.85),('Brass piping',trim,4.42,2.32)]:
            hoops=[]
            for j,(p,n) in enumerate(ring):
                side=(ring[(j+1)%len(ring)][0]-ring[j-1][0]).normalized().cross(n).normalized()
                hoops.append([p+side*radius*cos(k*tau/10)+n*(dy+.83*radius*sin(k*tau/10)) for k in range(10)])
            m.loft(label,met,hoops+[hoops[0]],smooth=True)
        for sign in (-1,1):
            for u,s in [(.295,.952),(.642,.936)]:
                dot,n=panel(u,s*sign,.38)
                ell('Rivet seat',raw,coords(dot),(5.3,5.3,5.3),13,8)
                ell('Golden rivet',trim,coords(dot+2.1*n),(4.72,4.72,4.72),13,8)


def torus_strip(name,mat,rings):
    n=len(rings[0])
    verts=[p for row in rings for p in row]
    ends=[]
    for i in range(len(rings)):
        for j in range(n):
            a=i*n+j;b=i*n+(j+1)%n
            ends.append((a,b,(b+n)%len(verts),(a+n)%len(verts)))
    return m.mesh(name,mat,verts,ends,smooth=True)

def cuffs():
    part('Shoulders')
    for index in range(2):
        rings=[]
        colours=[]
        for j in range(96):
            t=tau*j/96
            peak=sin(t)
            f=cos(t)
            v=462+53*f-1*peak*peak+5*peak+9*cos(t*3)
            v+=(-10+5.3*sin(2*t)) if not index else (9-7.8*sin(2*t))
            d=873+(106+6*(1-index))*f
            x=(105+(3 if index else 0))*peak
            row=[]
            for i in range(22):
                a=tau*i/22
                edge=sin(a)
                h=cos(a)
                radius=15.9+2.4*sin(t-2)+1.9*sin(3*a+1)+2.5*index
                u=radius*h
                y=u*f
                fall=edge*(19+1.7*sin(t*3-i*.23))
                row.append(point(x+u*peak,d+y-.211*fall,v+fall+.16*y))
                c=mix(rgb('4e0114'),rgb('b90817'),ramp(-.5,.93,h))
                colours.append(shade(c,1-.41*edge+.124*sin(7*a+2*t)))
            rings.append(row)
        cloth=torus_strip('Pashmina',weft,rings)
        c=iter(colours)
        dye(cloth,lambda *x:next(c))
        kit.weight(cloth,'Head',lambda x,d,v:.33*ramp(479,413,v)+.20*ramp(481,539,v))

def scarves():
    cuffs()
    # Two lengths set in folds across the shell. Arc, breadth, twist
    # and thickness evolve independently as the fabric narrows.
    folds=[
      [(44,771,423,18,24,10),(-39,743,411,25,26,-3),
       (-90,712,400,27,37,-16),(-124,661,395,33,37,13),
       (-150,614,405,33,32,9),(-173,578,435,32,26,0),
       (-191,545,444,30,24,-28),(-205,522,455,12,10,-34),
       (-206,508,442,2,3,-23)],
      [(57,760,436,17,20,-14),(-47,743,422,24,35,-15),
       (-115,692,422,26,36,6),(-148,644,436,30,34,-18),
       (-169,604,462,34,28,-17),(-185,557,502,35,31,-12),
       (-196,524,518,23,22,-9),(-204,504,520,12.5,11,-6),
       (-211,481,510,1.5,3,-18)]]
    for i,strip in enumerate(folds):
        for j in range(5):
            k=2*j
            pivot=strip[k][:3]
            bone('Stream%d.%d'%(i,j),pivot,'Shoulders' if not j else 'Stream%d.%d'%(i,j-1))
        part('Stream%d.0'%i)
        rings=[]
        colours=[]
        rows=smooth(strip,7)
        k=28
        for j,(x,d,v,h,w,yaw) in enumerate(rows):
            row=[]
            twist=radians(yaw)
            for a in range(k):
                u=a*tau/k
                H=cos(u)
                side=sin(u)
                curl=side*(.6+.086*sin(9*H-j*.037))+.28*sin(H*3.4+j*.03)
                tx,ty=w*curl,h*H
                row.append(point(x+tx*cos(twist)+ty*sin(twist),d+.38*tx,v+ty*cos(twist)-tx*sin(twist)))
                hue=ramp(-.95,1,-.58*H-.45*cos(H*7.1+j*.05)-.16*side)
                colours.append(mix(rgb('6d001a'),rgb('d70d23'),hue))
            rings.append(row)
        silk=m.loft('Folded silk',weft,rings,smooth=True)
        colours=iter(colours)
        dye(silk,lambda *x:next(colours))
        for h in range(1,5):silk.vertex_groups.new(name='Stream%d.%d'%(i,h))
        for j in range(len(rings)):
            rate=clamp((j/14)-.35,0,4)
            a=floor(rate)
            ids=list(range(k*j,k*(j+1)))
            silk.vertex_groups[0].add(ids,0,'REPLACE')
            silk.vertex_groups[a].add(ids,1+a-rate,'REPLACE')
            if a<4:silk.vertex_groups[a+1].add(ids,rate-a,'REPLACE')


def guard(x,d,v,n):
    a=abs(x)
    side=1 if x>0 else -1
    if v<562 and d<865:return
    chest=ramp(866,958,d)*ramp(96,65,a)
    tuft=ramp(675,604,v)
    if v<527:return
    current=-.46-.41*ramp(18,78,a)
    strand=1.44+.33*tuft
    return ((-.69*side*ramp(12,75,a),current,1),11+17*chest+4*tuft,2.4+2.87*chest,strand)

def shanks(x,d,v,n):
    if v<551 or (d<806 and v<610):return
    side=1 if x>0 else -1
    along=.47 if d<830 else -.27
    long=ramp(714,674,v)
    if v>726:return
    return ((side*.02,along,1),6+15*long,1.52+1.9*long,1.32+.39*long)

def autumn(x,d,v,n):
    if v<651:return
    return ((-.08,-1,.67),7.3,1.66,1.37)


def linen():
    for tag in ['Vermilion variation','Crimson variation']:
        mat=bpy.data.materials.get(tag)
        if not mat:continue
        nt=mat.node_tree
        bs=nt.nodes['Principled BSDF']
        fabric=nt.nodes.new('ShaderNodeTexNoise')
        fabric.inputs['Scale'].default_value=119
        fabric.inputs['Detail'].default_value=3.1
        rise=nt.nodes.new('ShaderNodeBump')
        rise.inputs['Strength'].default_value=.11
        rise.inputs['Distance'].default_value=.85
        nt.links.new(fabric.outputs[0],rise.inputs['Height'])
        nt.links.new(rise.outputs[0],bs.inputs['Normal'])


def sole_points():
    global contact
    contact={}
    for part in m.parts:
        if not part.name.startswith(('Rear pad','Fore pad','Toe','Tapered tail','Claw')):continue
        for vertex in part.data.vertices:
            # The stripe transitions have two adjacent weights.
            influences=[(part.vertex_groups[g.group].name,g.weight) for g in vertex.groups if g.weight>0]
            if influences:
                key=max(influences,key=lambda v:v[1])[0]
                contact.setdefault(key,[]).append(vertex.co.copy())
def lowest(values,wall=False):
    cache={}
    def transform(name):
        if name in cache:return cache[name]
        pivot=Vector(m.bones[name])
        r,loc,h=values.get(name,((0,0,0),(0,0,0),1))
        D=Matrix.Translation(pivot+Vector(loc))@Euler(tuple(map(radians,r))).to_matrix().to_4x4()@Matrix.Translation(-pivot)
        if name in m.parents:D=transform(m.parents[name])@D
        cache[name]=D
        return D
    lows=[]
    for name,positions in contact.items():
        if wall and name.startswith("Link"):continue
        D=transform(name)
        lows.append(min((D@p).z for p in positions))
    return min(lows)

# Local joints use positive pitch to lift the snout or bring a foot forward.
# Each marker begins a new action. The two ends of each cycle coincide.
actions=[('Alert',1,49),('Gallop',50,66),('Jump',67,95),('Brake',96,108),
         ('Brace',109,125),('Collect',126,141),('Recover',142,157),('Wave',158,190)]
def animate():
    rig=m.armature
    clip=rig.animation_data.action
    rig.animation_data_clear()
    if not clip.users:bpy.data.actions.remove(clip)
    sole_points()
    scene.frame_end=actions[-1][2]
    bones=rig.pose.bones
    for name,start,end in actions:
        scene.timeline_markers.new(name,frame=start)
        for f in range(start,end+1):
            t=(f-start)/(end-start)
            q=t*tau
            values={}
            def pose(k,rx=0,ry=0,rz=0,dy=0,up=0,dx=0,squint=1):
                values[k]=((rx,ry,rz),(dx,dy,up),squint)
            def arms(s,front,bent,hand,thigh,knee,pad):
                pose('Upper'+str(s),front)
                pose('Elbow'+str(s),bent)
                pose('Wrist'+str(s),hand)
                swing=thigh if thigh>=0 else thigh*.15
                stride=max(0,-thigh)/40
                pose('Haunch'+str(s),swing,dy=3*stride,dx=3*s*stride)
                pose('Hock'+str(s),knee+(thigh-swing)*.66,dy=4*stride,dx=5*s*stride)
                extension=(.71+.29*ease) if name in ('Jump','Collect') else stride*.36
                pose('Heel'+str(s),pad-38*extension,dy=-16*extension,up=-9*extension-(13 if name=='Brake' else 0))
            alert=name=='Alert'
            run=name=='Gallop'
            rising=name=='Jump'
            ease=sin(t*pi)
            intro=ramp(0,.24,t)
            blink=0
            force=.35
            wag=0
            alertness=0
            pitch=0
            kick=0
            bob=0
            lean=0

            if alert:
                wag=.5-.5*cos(q)
                blink=ramp(.066,.016,abs(t-.729))
                pose('Head',sin(q)*4.8,1.8*sin(2*q),-6*sin(q),up=wag*3.4)
                alertness=3*max(0,-sin(q))
            elif run:
                # The leading forefoot plants after extension. The haunch
                # pushes off on the other half of the stride.
                force=1.0
                pitch=-8+4.3*sin(q)
                bob=13*(1-cos(2*q))
                pose('Head',-2.4-4.3*sin(q),rz=3.6*cos(q),dy=8,up=6)
                for s in [-1,1]:
                    phase=q+s*.72
                    front=39*cos(phase)+8
                    palm=26*sin(phase)+4
                    knee=21*sin(phase)+1
                    hip=-33*cos(phase)-2
                    arms(s,front,palm,-.78*(front+palm+pitch),hip,knee,-.65*(hip+knee+pitch))
                kick=7*cos(q-.36)
            elif rising:
                force=1.05
                pitch=16.4*cos(t*pi)-8
                kick=20*sin(q)-8
                pose('Head',-3+3*cos(q),rz=3,dy=ease*9,up=3)
                for s in [-1,1]:
                    front=34+16*ease+s*12*cos(q)
                    arms(s,front,16+4*ease,-26-16*ease,-23-14*ease+s*6,-9-4*ease,-55)
            elif name=='Brake':
                pitch=13+3*sin(q)
                pose('Head',5-4*sin(q))
                force=.79
                kick=4.1*cos(q)
                for s in [-1,1]:
                    arms(s,25+2*s,5,-41,13+2*s,-4,-19)
            elif name=='Brace':
                pitch=45+sin(q)
                pose('Head',-8+2.1*sin(q),dy=18,up=6)
                force=.53
                wag=.09*(1-cos(q))
                for s in [-1,1]:
                    arms(s,16+4*s,16,4,-1,2,-39)
            elif name=='Collect':
                force=1.06
                pitch=-12+7*cos(3*pi*t)
                pose('Head',9+5*sin(q),rz=5,up=ease*9)
                kick=11*sin(q)
                for s in [-1,1]:
                    arms(s,39+s*12,22,-27,-33+s*9,-6,-53)
            elif name=='Recover':
                pitch=-4+sin(q)*4
                pose('Head',-9*cos(t*pi),rz=-2*sin(q))
                force=.57
                for s in [-1,1]:
                    arms(s,13*cos(q),-7,-4,-6+8*cos(q),6,-3)
            elif name=='Wave':
                greet=ramp(.02,.27,t)*ramp(.94,.73,t)
                wag=sin(t*pi)**2
                force=.52
                blink=ramp(.09,.018,abs(t-.76))
                pose('Head',6*greet,5*sin(2*q),-8.5*greet,up=6*ease)
                # The shoulder rolls forward out from under the last
                # shell plate. Fan the elbow and wrist outside the scarf.
                fan=sin(q*3)
                pose('Upper-1',116*greet,0,(-41+fan*5)*greet,dy=27*greet,up=-19*greet,dx=5*greet)
                pose('Elbow-1',28*greet,0,(-36+fan*10)*greet)
                pose('Wrist-1',(-42+fan*8)*greet,0,28*fan*greet)
                alertness=2.3*greet
            for s in [-1,1]:
                sign='{}'.format(s)
                pose('Lid'+sign,up=-4.2*blink,squint=1-.968*blink)
                pose('Brow'+sign,up=alertness-2*blink)
                angle=(0 if alert else 8*force)+force*8*sin(q)-alertness
                twitch=3*sin(2*q)*s
                pose('Ear'+sign,angle+twitch,3.2*sin(q)*s+alertness*s,1.8*sin(3*q))
            for i in range(2):
                for j in range(5):
                    delay=.73*j+.53*i
                    move=force*(sin(q-delay)-(1 if alert else 0)*sin(-delay))
                    sweep=force*2.1*(cos(q-.83*j)-(cos(-.83*j) if alert else 0))
                    lift=kick if j==0 else 0
                    pose(f'Stream{i}.{j}',lift-move*(4.7 if j==0 else 6.1),move*3.6,sweep)
            for j in range(7):
                flank=(0,9,55,28,6,-4,-5)[j]*wag
                bend=(.024,.112,.573,.291,0,0,0)[j]
                tuck=bend*max(-86,-pitch*(3.34 if name=='Brake' else 2.55)) if not alert else -.78*(sin(q-.45*j)+sin(.45*j))
                if name=='Brace':tuck=(-4,-4,-4,-7,-6,0,0)[j]+sin(q)*2
                pose('Link'+str(j),tuck if j<4 else force*5.1*(sin(q-.57*j)+(sin(.57*j) if alert else 0)),rz=flank,up=(-5 if j==0 else 1 if 2<=j<=4 else 0)*wag,dy=-14*wag if j in (2,3,4,5) else 0)
            pose('Body',pitch,dy=lean,up=bob)
            if name not in ('Jump','Collect'):
                # Constrain the paws and tail above the same contact plane at
                # every sample. Suspension at speed can still leave the floor.
                ground=lowest(values,name=='Brace')
                if ground<centre-753.25 or name in ('Brake','Brace'):
                    pose('Body',pitch,dy=lean,up=bob+centre-753.25-ground)
            for joint in bones:
                joint.rotation_mode='XYZ'
                rot,loc,h=values.get(joint.name,((0,0,0),(0,0,0),1))
                joint.rotation_euler=tuple(map(radians,rot))
                joint.location=loc
                joint.scale=(1,1,h)
                joint.keyframe_insert('location',frame=f)
                joint.keyframe_insert('rotation_euler',frame=f)
                if joint.name.startswith('Lid'):joint.keyframe_insert('scale',frame=f)
    scene.frame_set(1)


lightweight=False
def export():
    # Keep the full groom in the source and Cycles sheets. On a mobile
    # GPU a typical cheek is only eight pixels wide. Use fewer wider tufts.
    global lightweight
    for obj in list(m.parts):
        if obj.get('strand'):
            m.parts.remove(obj)
            bpy.data.objects.remove(obj,do_unlink=True)
    first=len(m.parts)
    lightweight=True
    if m.name=='pip':fringe()
    else:
        # Recomb the high-resolution cheek in its original coordinate system.
        cheek=m.parts[0]
        surface=cheek.data
        cheek.data=original
        comb(cheek,.154,cheeks,81)
        cheek.data=surface
        for part in m.parts[first:]:packface(part)
    for obj in m.parts[first:]:
        obj.parent=m.armature
        obj.modifiers.new('Skin', 'ARMATURE').object=m.armature
    scene.frame_set(1)
    m.export('rattletrap-express/assets/models',15,frame_step=1,finishes=finishes)


# Pip's mobile armour closes into a sphere. The hood is shaped about a
# lateral hinge. A yawed profile lets us see both the visor and overlapping
# back plates of the mockup. The closed dive and open racing poses share a rig.
def curlface():
    bone('Head',(0,802,465))
    for s in (-1,1):
        bone(f'Lid{s}',(74*s,891,443),'Head')
        bone(f'Brow{s}',(73*s,886,389),'Head')
    face()
    for s in (-1,1):eye(s)
    coins()
    fringe()
    global original
    original=m.parts[0].data.copy()
    for part in m.parts:
        packface(part)
def packface(part):
    for p in part.data.vertices:
        x,d,v=coords(p.co)
        long=ramp(1014,1108,d)
        cheek=ramp(36,106,abs(x))*ramp(388,438,v)
        p.co=point(x*(1.275+.116*cheek),893+(d-966)*.889+long*13+cheek*11,
                   439+(v-392)*1.181+.12*(d-966)-7*ramp(412,457,v))
    part.data.update()

def sphere(a,z):
    radius=sqrt(max(0,1-z*z))
    return Vector((-radius*sin(a),radius*cos(a),z))

hinge=1.212
def crest(a):
    # Angular height of the brass leading edge, with two side scallops.
    A=acos(clamp(cos(a),-1,1))
    if A<=hinge:return .128+.401*cos(A*pi/(2*hinge))**1.258
    return .128+.41*sin((A-hinge)*pi/(2*(pi-hinge)))**1.772-.106*sin(a)*ramp(hinge,2.12,A)

def lip(a):
    return -.267+.395*abs(a/hinge)**2.012

def hood(u,a):
    top=crest(a)
    inset=.056*(1-ramp(.05,.68,abs(a)-hinge))
    return sphere(a,top+(1-top)*(u*2.1-1.1*u*u)-inset*u*(1-u))

def piping(label,ring,width=6.4,closed=False):
    for name,metal,radius,height in [('Backing',raw,width*1.171,-.463*width),('Gold seam',trim,width,.16*width)]:
        hoops=[]
        for j,p in enumerate(ring):
            tangent=ring[(j+1)%len(ring)]-ring[j-1]
            if not closed and j in (0,len(ring)-1):
                tangent=ring[1]-ring[0] if j==0 else ring[-1]-ring[-2]
            n=p.normalized()
            side=tangent.normalized().cross(n).normalized()
            hoops.append([p+side*radius*cos(k*tau/10)+n*(height+.87*radius*sin(k*tau/10)) for k in range(10)])
        m.loft(label+' '+name,metal,hoops+([hoops[0]] if closed else []),smooth=True)

def button(c,size=8.6):
    ell('Stud seat',raw,coords(c),(size+1.2,)*3,20,10)
    ell('Brass stud',trim,coords(c*1.014),(size,)*3,20,10)

def carapace():
    bone('Peak',(0,760,476))
    bone('Crown',(0,760,476))
    bone('Hull',(0,760,476))
    part('Crown')
    for i,(near,far) in enumerate([(.372,.635),(.635,.90908)]):
        def band(t,s):
            return hood(near+(far-near)*t,(s+.39)*tau)*(222+4*t+(3.3 if i==0 else .8)*sin(t*pi))
        def layer(d):
            return [[band(y/20,x/136)*(1-d/220) for x in range(137)] for y in range(21)]
        billet(slab('Crown',copper,layer(0),layer(8)))
        piping('Cap',[band(0,x/136) for x in range(136)],7.1 if i==0 else 5.14,True)
    # Rear half of the ring stays in place while the visor swings down.
    for front in (False,True):
        part('Peak' if front else 'Crown')
        low,high=(-hinge,hinge) if front else (hinge,tau-hinge)
        def band(t,s):
            a=low+s*(high-low)
            u=.372*t
            return hood(u,a)*((225 if front else 222)+2.6*sin(t*pi)-5*t)
        def layer(d):
            return [[band(y/22,x/104)*(1-d/220) for x in range(105)] for y in range(23)]
        billet(slab('Hinged brim' if front else 'Back yoke',copper,layer(0),layer(9)))
        piping('Brim',[band(0,x/104) for x in range(105)],7.42)
        for s in (0,1):
            if front:piping('Hinge',[band(y/22,s) for y in range(23)],6.55)
            button(band(.23,.071 if s==0 else .929),9.26)
    part('Hull')
    apron()
    gates()


def gates():
    # Two telescoping copper leaves follow concentric arcs underneath the
    # fixed brim. The outer leaf conceals the leading edge of the inner one.
    for i,r in enumerate((207,192)):
        bone('Fan'+str(i),(0,760,476))
        def gate(t,u):
            y=.798-.37*u**4+.673*t
            x=1.452*u
            return Vector((-sin(x),cos(x)*cos(y),cos(x)*sin(y)))*r
        def layer(d):
            return [[gate(y/22,x/51-1)*(1-d/r) for x in range(103)] for y in range(23)]
        billet(slab('Fan '+str(i),copper,layer(0),layer(6)))
        piping('Closure',[gate(0,x/51-1) for x in range(103)],6.3)
        for s in (-1,1):button(gate(.26,.54*s),7.16)

def spin():
    import numpy as np
    rig=m.armature
    clip=rig.animation_data.action
    rig.animation_data_clear()
    if not clip.users:bpy.data.actions.remove(clip)
    scene.frame_end=90
    # The brass seams stand proud of the body. Find the actual tangent
    # to the train roof every time a new panel comes around.
    shell=[]
    for obj in m.parts:
        if obj.vertex_groups[0].name not in ('Peak','Crown','Hull'):continue
        pts=np.empty(3*len(obj.data.vertices),dtype=np.float32)
        obj.data.vertices.foreach_get('co',pts)
        shell.append(pts.reshape((-1,3)))
    shell=np.concatenate(shell)
    depth,height=shell[:,1],shell[:,2]
    for name,start in [('Roll out',1),('Lock',34),('Dive',50),('Unfold',74)]:
        scene.timeline_markers.new(name,frame=start)
    for f in range(1,91):
        shut=clamp((f-34)/15) if f<74 else clamp((90-f)/16)
        draw=ramp(.0,.52,shut)
        visor=ramp(.41,1,shut)
        tilt=0 if f<50 else -360*clamp((f-50)/24)
        blink=max(ramp(.08,.28,shut),1-ramp(.13,2.19,abs(f-19)))
        q=tau*clamp((f-1)/32)
        for joint in rig.pose.bones:
            k=joint.name
            joint.rotation_mode='XYZ'
            rx=ry=rz=dx=dy=dz=0
            h=1
            if k=='Root':
                rx=tilt-4.8*sin(q)
                dz=-228-float(np.min(depth*sin(radians(rx))+height*cos(radians(rx))))
            elif k=='Head':
                rx=1.6*sin(q)-4*draw
                dy=-109*draw
                dz=2*sin(2*q)+6*draw
            elif k=='Fan0':rx=-40*visor
            elif k=='Fan1':rx=-68*visor
            elif k.startswith('Lid'):
                h=1-.965*blink
                dz=-5.1*blink
            elif k.startswith('Brow'):dz=1.7*sin(q)-2.7*blink
            joint.rotation_euler=tuple(map(radians,(rx,ry,rz)))
            joint.location=(dx,dy,dz)
            joint.scale=(1,1,h)
            joint.keyframe_insert('location',frame=f)
            joint.keyframe_insert('rotation_euler',frame=f)
            if k.startswith('Lid'):joint.keyframe_insert('scale',frame=f)
    scene.frame_set(1)

def apron():
    # Chased panels run diagonally from the chin to the hips, then return
    # in shallower arcs around the back of the helmet. All coordinates
    # below are directions on a unit sphere.
    A=[-hinge,-.70,-.276,.076,.486,.815,hinge]
    H=[2.26,2.157,2.06,1.969,1.796,1.628,hinge+.018]
    left=[
        None,
        [(-.885,.429,-.22),(-.979,0,-.255),(-.746,-.648,-.022),(-.24,-1,.137),(.358,-.924,.01),(.716,-.701,-.192)],
        [(-.59,.656,-.511),(-.795,0,-.613),(-.709,-.565,-.423),(-.12,-.96,-.289),(.5,-.773,-.438),(.818,-.535,-.509)],
        [(-.263,.707,-.724),(-.457,0,-.851),(-.527,-.491,-.712),(-.10,-.744,-.699),(.512,-.587,-.795),(.84,-.448,-.602)],
        [(.178,.636,-.851),(.048,0,-1),(.015,-.309,-.963),(.452,-.423,-.912),(.835,-.355,-.754),(.931,-.312,-.398)],
        [(.576,.545,-.651),(.573,.056,-.834),(.711,-.114,-.738),(.857,-.145,-.536),(.946,-.123,-.342),(.991,-.079,-.149)],
        None]
    arcs=[-hinge,-1.391,-pi*.5,-2.354,-pi,2.782,2.461,H[0]]
    def seam(i,t):
        j=min(6,int(t*7))
        v=t*7-j
        if i==0:
            a=arcs[j]+(arcs[j+1]-arcs[j]-(tau if j==4 else 0))*v
            return sphere(a,crest(a))
        if i==6:
            a=hinge+.018*t
            return sphere(a,crest(a))
        points=[sphere(A[i],lip(A[i]))]+[Vector((-x,y,z)).normalized() for x,y,z in left[i]]+[sphere(H[i],crest(H[i]))]
        a,b,c,d=points[max(j-1,0)],points[j],points[j+1],points[min(7,j+2)]
        e=b.lerp(c,v)
        e+=.5*v*(1-v)*((1-v)*(c-a)-v*(d-b)-2*(1-2*v)*(c-b))
        return e.normalized()
    W,N=105,21
    paths=[[seam(i,j/W) for j in range(W+1)] for i in range(7)]
    for i in range(6):
        def panel(t,j):
            p=paths[i][j].lerp(paths[i+1][j],t)
            for side,xs,fn in [(0,A,lip),(W,H,crest)]:
                if abs(side-j)>23:continue
                a=xs[i]+t*(xs[i+1]-xs[i])
                edge=paths[i][side].lerp(paths[i+1][side],t)
                p+=ramp(23,0,abs(side-j))*(sphere(a,fn(a))-edge)

            return p.normalized()*(221.1+5.3*sin(pi*t)-5.4*t-3.2*ramp(.83,.99,abs(p.z))+4*ramp(.62,.96,-p.z))
        def layer(h):
            return [[panel(y/N,x)*(1+h/220) for x in range(W+1)] for y in range(N+1)]
        billet(slab(f'Armour {i}',copper,layer(0),layer(-12)))
        if i>0:piping('Belt',[panel(.021,j) for j in range(W+1)],6.94)
        piping('Chin',[panel(y/N,0) for y in range(N+1)],7.25)
        button(panel(.5,5 if 0<i<5 else 7),9.25)
        if i<5:button(panel(.57,W-9),8.28)


def develop():
    if m.name=='roller':
        trim.node_tree.nodes['Principled BSDF'].inputs['Metallic'].default_value=.49
        curlface()
        carapace()
        m.rig()
        spin()
    else:
        rig()
        face()
        for s in [-1,1]:eye(s)
        ears()
        coins()
        pelt()
        limbs()
        tail()
        platework()
        scarves()
        fringe()
        linen()
        m.rig()
        animate()
    m.armature.animation_data.action.name='All aboard'
    print(m.name,len(m.parts),'parts',len(m.bones),'bones',sum(len(p.data.vertices) for p in m.parts),'vertices')
    scene.world.color=(.2,.16,.185)
    lights=[
        ('Daylight',(-.73,.81,1.1),79,'ffefe5'),
        ('Window',(.8,.88,.55),46,'fff5f0'),
        ('Porch light',(.24,.94,-.57),13,'ffddba'),
        ('Sundown',(.74,-.72,.66),51,'ffda9c'),
        ('Horizon',(-.9,-.84,.25),39,'ffebcd'),
        ('Cliff',(.39,-.94,-.34),22,'ffd8b9')]
    if m.name=='roller':
        lights[1]=('Window',(.74,1.2,.312),58,'ffe7db')
        lights[4]=('Horizon',(-.65,-.84,.29),28,'ffb879')
    m.studio(512 if m.name=='roller' else 742,beauty=(.9,.54,.19),lights=lights)
    if '--proof' in args:
        camera=scene.camera
        scene.cycles.samples=12
        scene.render.use_persistent_data=True
        scene.render.film_transparent=False
        scene.world.use_nodes=True
        nt=scene.world.node_tree
        bg=nt.nodes['Background']
        shade=nt.nodes.new('ShaderNodeMixRGB')
        shade.inputs[1].default_value=(.21,.165,.19,1)
        shade.inputs[2].default_value=(2.25,1.88,1.57,1)
        nt.links.new(nt.nodes.new('ShaderNodeLightPath').outputs['Is Camera Ray'],shade.inputs[0])
        nt.links.new(shade.outputs[0],bg.inputs[0])
        origin=point(0,760,476)
        span=760
        w,h=760,644
        views=[('front',0,.065,25),('profile',1.42,.014,1),('back',pi,.065,1),('beauty',.94,.175,1)]
        if m.name=='roller':
            w=h=span=504
            views=[('front',0,0,1),('profile',1.024,.053,1),('back',pi-.06,0,1),('beauty',.65,.11,1),('dive',1.22,.18,48),('helm',-1.935,.08,1),('lock',.16,.02,49)]
        if '--head' in args:
            origin=point(0,918,363)
            span=430
            w,h=655,590
            views=[('gaze',0,.079,1),('snout',1.423,.011,1),('wink',.75,.045,1),('ears',pi,.04,1)]
        if '--eyes' in args:
            origin=point(0,951,407)
            span=329
            w,h=658,463
            views=[('gaze',0,.079,1),('snout',1.512,.011,1),('wink',.76,.06,1)]
        if '--draft' not in args:scene.cycles.samples=24
        if '--poses' in args:
            span=925
            w,h=407,366
            scene.cycles.samples=6
            origin=point(0,760,458)
            views=[('f'+str(f),theta,.05,f) for f,theta in
                [(1,1.44),(25,.04),(36,-.97),(39,pi),(50,1.43),(52,1.43),(54,1.43),
                 (56,1.43),(58,1.43),(62,1.43),(67,1.43),(81,1.43),(95,1.43),
                 (102,1.43),(109,1.43),(123,1.43),(133,1.43),(149,1.43),(168,.57),(177,.73)]]
            if '--frames' in args:
                frames=[int(f) for f in args[args.index('--frames')+1:]]
                views=[('f'+str(f),1.43,.05,f) for f in frames]
        if '--single' in args:views=views[:1]
        for label,t,e,f in views:
            scene.frame_set(f)
            view=Vector((sin(t)*cos(e),cos(t)*cos(e),sin(e)))
            camera.location=origin+view*2250
            camera.rotation_euler=(-view).to_track_quat('-Z','Y').to_euler()
            camera.data.ortho_scale=span
            scene.render.resolution_x=w
            scene.render.resolution_y=h
            scene.render.filepath=str(BUILD/(m.name+'-'+label+'.png'))
            bpy.ops.render.render(write_still=True)
    if '--draft' not in args:
        export()

develop()
