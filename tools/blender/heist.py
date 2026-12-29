"""Paradox Vault. Sculpt to the 1536 × 1024 maquette sheets in docs/art.
    blender -b -t 8 -P tools/blender/heist.py -- fox sentinel --proof
    node tools/blender/pack.cjs paradox-vault/assets/models/{fox,sentinel}.glb
All the dimensions below are measured in the elevation drawings. The locators
are in screen order (x right, d forward, v down). +Y in Blender faces camera.
"""
from pathlib import Path
from math import sin, cos, pi, radians, sqrt
import sys
sys.path.insert(0,str(Path(__file__).resolve().parent))
from atelier import Model, BUILD, ROOT, RESCUE_LIGHTS, Vector, bpy, color

args=sys.argv[sys.argv.index('--')+1:]
folder='paradox-vault/assets/models'
tau=2*pi

def pt(x,d,v):return Vector((-x,d,centre-v))
def mirror(p,s):return (p[0]*s,p[1],p[2])
def set_part(k):m.active=k

def silk(name,tint,polish=.62):
    mat=m.material(name,tint,.025,polish)
    # Angled weave catches the edge lights in the large Cycles portraits.
    nt=mat.node_tree
    bs=nt.nodes.get('Principled BSDF')
    bs.inputs['Sheen Weight'].default_value=.053
    noise=nt.nodes.new('ShaderNodeTexNoise')
    noise.inputs['Scale'].default_value=165
    noise.inputs['Detail'].default_value=3
    bump=nt.nodes.new('ShaderNodeBump')
    bump.inputs['Strength'].default_value=.34
    bump.inputs['Distance'].default_value=1.65
    nt.links.new(noise.outputs['Fac'],bump.inputs['Height'])
    nt.links.new(bump.outputs[0],bs.inputs['Normal'])
    ramp=nt.nodes.new('ShaderNodeValToRGB')
    for i,k in enumerate((.35,1.16)):
        stop=ramp.color_ramp.elements[i]
        stop.position=.25+.5*i
        stop.color=tuple(c*k for c in color(tint)[:3])+(1,)
    nt.links.new(noise.outputs['Fac'],ramp.inputs[0])
    nt.links.new(ramp.outputs[0],bs.inputs['Base Color'])
    return mat

def materials():
    global gold, gilt, bronze, leather, cordovan, ebony, sky, dial, ink, wool, shadow, velvet, red, port, ivory, black, ruby, flare
    gold=m.material('Hammered brass','edaa44',.8,.28)
    gilt=m.material('Polished gold','ffda77',.72,.23)
    bronze=m.material('Bronze','ba662a',.69,.34)
    leather=silk('English saddle','71402a',.38)
    cordovan=silk('Cordovan','81252c',.25)
    ebony=m.material('Lacquer','1a1319',.21,.33)
    sky=m.material('Time crystal','03cee9',.23,.27,1.18)
    dial=m.material('Petroleum blue','083b48',.54,.4)
    ink=silk('Midnight serge','2b284d')
    wool=silk('Indigo','373663')
    shadow=silk('Velvet','141328')
    velvet=silk('Crimson satin','ab1029',.43)
    red=silk('Scarlet silk','ee2335',.3)
    port=silk('Claret silk','94162b',.42)
    ivory=silk('Spats','ffdfb4')
    black=m.material('The void','060411',.08,.88)
    ruby=m.material('Corundum','840817',.62,.28)
    flare=m.material('Beam','e20802',.43,.24,.43)

def ball(n,a,p,r,k=16):
    return m.gem(n,a,pt(*p),r,k)
def box(n,a,p,r,b=0):
    return m.box(n,a,pt(*p),r,b)
def pin(n,a,p,q,r,k=10):
    return m.spindle(n,a,pt(*p),pt(*q),r,k)
def wire(n,a,path,r=1.5,s=1):
    for p,q in zip(path,path[1:]):pin(n,a,mirror(p,s),mirror(q,s),r,7)
def plate(n,a,path,t=3,s=1,b=0):
    return m.loft(n,a,[[pt(x*s,d+j,v) for x,d,v in path] for j in (0,t)],bevel=b)

def coil(n,a,path,r=1.8,k=8,closed=True):
    P=[pt(*q) for q in path]
    rings=[]
    for i,p in enumerate(P):
        direction=(P[(i+1)%len(P)]-P[i-1]).normalized()
        if not closed and i==0:direction=(P[1]-P[0]).normalized()
        if not closed and i==len(P)-1:direction=(P[-1]-P[-2]).normalized()
        u=direction.cross(Vector((0,0,1)))
        if u.length<.001:u=direction.orthogonal()
        u.normalize()
        w=direction.cross(u)
        rings.append([p+(u*cos(t*tau/k)+w*sin(t*tau/k))*r for t in range(k)])
    if not closed:return m.loft(n,a,rings,smooth=True)
    count=len(rings)*k
    faces=[]
    for i in range(len(rings)):
        for j in range(k):
            e=i*k+j
            f=i*k+(j+1)%k
            faces.append((e,f,(f+k)%count,(e+k)%count))
    return m.mesh(n,a,[v for ring in rings for v in ring],faces,smooth=True)

def body(n,a,rows,k=28,warp=None,smooth=True,s=1):
    rings=[]
    for x,d,v,w,h in rows:
        row=[]
        for i in range(k):
            q=i*tau/k
            p=((x+w*sin(q))*s,d+h*cos(q),v)
            if warp:p=warp(*p,q)
            row.append(pt(*p))
        rings.append(row)
    return m.loft(n,a,rings,smooth=smooth)
def lathe(n,a,rows,x=0,d=0,k=36,warp=None):
    return body(n,a,[(x,d,v,r,r) for v,r in rows],k,warp)
def knob(n,a,c,profile,k=32,smooth=True):
    x,d,v=c
    return m.oval(n,a,[(-x,d+offset,centre-v,r,r) for offset,r in profile],k,smooth)
def roundel(n,a,c,r,b=1.5,k=40):
    x,d,v=c
    return coil(n,a,[(x+r*sin(t*tau/k),d,v+r*cos(t*tau/k)) for t in range(k)],b)
def button(x,d,v,r=10,a=None):
    knob('Octagonal stud',a or gold,(x,d,v),[(-3,r*.9),(1,r),(5,r),(7,r*.73)],8,False)
    roundel('Burnish',gilt,(x,d+5,v),r*.83,.8,8)

def keys(k,p,values,parent='Root'):
    m.bone(k,pt(*p),[(f,rot,(-x,d,-v)) for f,rot,(x,d,v) in values],parent)
def blend_frames(idle,run,other=()):
    # A two second watchful breathing cycle, 2/3 s run and a short lunge.
    def add(seq,start,step):
        return [(start+i*step,value[:3],value[3:] or (0,0,0)) for i,value in enumerate(seq)]
    return add(idle,1,12)+add(run,50,2)+add(other or [run[0]]*3,67,4)
def axis(k,p,rest,move,lean,parent='Root'):
    keys(k,p,blend_frames(rest,move,lean),parent)
def side_bone(k,s,p,idle,steps,lean,parent):
    seq=(steps*2)[4:13] if s<0 else steps
    axis(k+str(s),mirror(p,s),[(a,b*s,c*s) for a,b,c in idle],
         [(a,b*s,c*s) for a,b,c in seq],[(a,b*s,c*s) for a,b,c in lean],parent)

def mask():
    axis('Look',(0,0,151),[(0,0,0),(1,-1,-4),(2,-2,-10),(0,1,5),(0,0,0)],
        [(8,-.8,5),(7,0,4),(6,.8,1),(6,.6,-2),(8,.8,-5),(7,0,-4),(6,-.8,-1),(6,-.6,2),(8,-.8,5)],
        [(3,1,-1),(14,3,-12),(7,3,-6)],'Chest')
    body('No face',black,[(0,-1,65,27,29),(0,-1,89,41,44),(0,0,118,39,41),
                          (0,1,139,34,37),(0,0,167,24,26)],36)
    for s in (1,-1):
        rings=[]
        for x,w,v,d in [(8,.1,121,41),(12,3,119,40),(18,4.8,115,37),(24,3.6,111,33),(28,.1,106,29)]:
            rings.append([pt(s*x,d+2.5*sin(t*tau/10),v+w*cos(t*tau/10)) for t in range(10)])
        m.loft('Chronolight eyes',sky,rings,smooth=True)
    def brim(t,u=1,dv=0):
        # A flung, rolled brim curling steeply over the right ear.
        v=87-4*cos(t)+13*cos(2*t+.27)*u+6*cos(3*t-.12)*u
        v+=21*u*sin(t)**2-49*u**10*max(0,-sin(t-.44))**9+5*u**4*max(0,sin(t))**8
        return (145*u*sin(t)+3*u,137*u*cos(t),v+dv)
    rings=[]
    for u,dv in [(.15,2),(.47,3),(.71,3.5),(.82,3.5),(.91,3.5),(.97,3),(1,2),
                 (1,0),(.96,-2),(.89,-2),(.79,-2),(.67,-2),(.35,-1)]:
        rings.append([pt(*brim(t*tau/64,u,dv)) for t in range(64)])
    m.loft('Fedora • turned felt',ink,rings,smooth=True)
    coil('Gilt edge',gold,[brim(i*tau/64,1,.5) for i in range(64)],1.8)
    def pinch(x,d,v,q):
        a=max(0,min(1,(72-v)/53))
        dent=abs(sin(q))**3
        return (x-5*a,d-4*a-(9*sin(2*q)**6*a if cos(q)>0 else 0),v-a*9*dent+2*a*cos(4*q))
    body('Crown',ink,[(0,0,82,54,55),(0,0,67,51,54),(0,0,55,46,51),
                      (0,0,33,42,43),(0,0,22,39,38),(0,0,17,33,35),(0,0,30,18,20),
                      (0,0,36,12,10)],48,pinch)
    body('Hat band',velvet,[(0,0,84,55,56),(0,0,83,56,57),(0,0,75,55,56),
                           (0,0,62,51,54),(0,0,61,49,53)],44,
         lambda x,d,v,q:(x,d,v-3*sin(q+.84)))
    plate('Golden quill',gold,[(25,51,82),(40,43,55),(43,44,68),(38,48,77)],3,b=.5)
    pin('Quill spine',gilt,(25,56,82),(40,46,55),1.1)
    pin('Quill spine',gilt,(25,56,82),(44,45,63),1.0)

def scarf():
    set_part('Chest')
    for i,(v,r) in enumerate([(189,43),(174,49),(161,51),(151,45)]):
        body('Foulard',velvet if i!=1 else port,
             [(0,7,v+j,r+w,r+w+12) for j,w in [(-17,-8),(-8,-1),(-1,2),(7,1),(13,-4)]],
             34,lambda x,d,y,q:(x,d,y+16*max(0,cos(q))**3+7*sin(2*q+i*1.42)))
    plate('Cravat',port,[(-36,49,181),(41,50,177),(0,66,241)],5)
    for i in range(3):
        body('Gathered scarf',velvet if i!=1 else port,[(0,-32,164+j+i*9,59+w,44+w) for j,w in
             [(-8,-8),(-4,-3),(0,1),(5,0),(8,-5)]],32,
             lambda x,d,v,q:(x,d,v+5*sin(q*2+i)))
    ball('Knot',velvet,(49,-36,177),(29,18,15))
    for j,path in enumerate([
        [(45,-39,176,8),(64,-61,183,12),(105,-87,185,16),(146,-129,192,22),
         (173,-169,213,24),(208,-189,240,25),(238,-215,248,17),(252,-230,257,12),(270,-253,274,1)],
        [(45,-39,176,7),(72,-64,193,9),(111,-109,228,19),(130,-151,269,24),
         (156,-181,292,28),(194,-206,309,29),(222,-219,336,19),(234,-228,357,12),(247,-236,380,1)]]):
        # Weighted cloth follows a bone chain, with a bias-cut tip and fluted embroidery.
        axis('Silk'+str(j),path[0][:3],[(0,0,0),(5,-3,1),(-3,2,-2),(2,1,2),(0,0,0)],
             [(a,0,24+j*5) for a in (7,3,-1,2,7,3,-1,2,7)],
             [(0,0,10),(4,0,37),(8,0,30)],'Chest')
        k='End'+str(j)
        set_part(k)
        axis(k,path[3][:3],[(0,0,0),(-3,5,2),(5,-3,-1),(-4,2,0),(0,0,0)],
             [(a,0,2) for a in (-3,0,7,2,-3,0,7,2,-3)],
             [(0,0,1),(-7,-3,7),(1,-3,6)],'Silk'+str(j))
        rings=[]
        for i,(x,d,v,w) in enumerate(path):
            ring=[]
            for a in range(16):
                u=cos(a*tau/16)
                ring.append(pt(x-w*u*(.5 if i>3 else .24),d+4*sin(a*tau/16)+3*cos(5*u)+w*u*.37,v+w*u))
            rings.append(ring)
        part=m.loft('Flying scarf',velvet if not j else port,rings,smooth=True)
        g=part.vertex_groups.new(name='Silk'+str(j))
        for i,a in enumerate([1,1,.9,.5,.16]):
            ids=list(range(i*16,i*16+16))
            g.add(ids,a,'REPLACE')
            part.vertex_groups[k].add(ids,1-a,'REPLACE')
        for side in (-1,1):
            for w in (-.64,0,.64):
                x,d,v,r=path[-4]
                end=path[-1]
                dec=[]
                for i,(x,d,v,r) in enumerate(path[-4:]):
                    k=w*(1-i/3)
                    dec.append((x-r*k*.5,d+side*5+3*cos(5*k)+r*k*.37,v+r*k))
                coil('Fan embroidery',gold,dec,1.15,closed=False)

def torso():
    axis('Stride',(0,0,370),[(0,0,0),(0,-.3,-1,-2,0,-2),(0,-.6,-.5,-3,0,-4),
                              (0,-.3,.5,-1,0,-3),(0,0,0)],
         [(0,0,z,x,0,h) for z,x,h in [(6,2,23),(4,4,29),(0,5,17),(-5,2,12),(-6,-2,23),
                                         (-4,-4,29),(0,-5,17),(5,-2,12),(6,2,23)]],
         [(0,-1,0,0,0,23),(0,-3,9,0,0,118),(0,0,4,0,0,45)])
    axis('Chest',(0,0,364),[(0,0,0),(1.4,0,.8),(2,0,1),(1,.1,.6),(0,0,0)],
         [(-15+u,1,z) for u,z in [(0,-13),(-1,-8),(1,0),(1,8),(0,13),(-1,8),(1,0),(1,-8),(0,-13)]],
         [(-6,2,1),(-36,10,-18),(-19,6,-5)],'Stride')
    body('Peacoat',ink,[(0,0,175,42,35),(0,0,185,68,44),(0,0,202,93,48),
        (0,0,216,98,52),(0,0,244,84,63),(0,0,269,73,61),(0,0,295,65,54),
        (0,0,341,53,44),(0,0,352,58,48),(0,0,370,52,44),(0,0,386,50,41)],36)
    # The turned collar splits at the throat and stands high at the nape.
    rings=[]
    for r,v in [(52,216),(61,195),(75,147),(76,143),(72,144),(66,151),(50,196)]:
        path=[(r*sin(t),-r*cos(t)*.88,v-9*cos(t)) for t in [2.32*(1-i/16) for i in range(33)]]
        rings.append([pt(*p) for p in path])
        if v==143:coil('Collar outline',gold,path,2.1,closed=False)
    m.loft('Standing collar',shadow,rings,smooth=True)
    for s in (-1,1):
        p=[(70,50,149),(52,50,151),(-4,70,245),(28,60,220)]
        plate('Velvet revers',shadow,p,4,s)
        wire('Revers edge',gold,[(x,d+5,v) for x,d,v in p[:3]],1.9,s)
        a=7 if s==1 else 0
        p=[(33,55+a,204),(80,43+a,233),(-35 if s==1 else -8,58+a,304 if s==1 else 281),(-3,63+a,237)]
        plate('Asymmetric lapels',wool,p,4,s)
        wire('Lapel edge',gilt,[(x,y+4,v) for x,y,v in p[:3]],2.3,s)
        for x,d,v in [(33,56,284),(23,49,323)]:button(s*x,d,v,9)
        # Saddle straps go over the shoulders and into the clock.
        p=[(41,-57,235),(60,-42,208),(73,-21,192),(76,12,191),(74,42,219),(59,31,278),(56,8,312)]
        belt('Harness',p,7,s)
    watch()
    scarf()
    mask()
    set_part('Stride')
    body('Leather belt',leather,[(0,0,v,r,r-8) for v,r in [(353,55),(353,58),(355,59),(375,59),(378,58),(379,55)]])
    for x in (-13,13,0):box('Buckle',gold,(x,54,365),(5 if x else 9,7,30),(1))
    for y in (351,379):box('Buckle',gilt,(0,54,y),(30,7,4),1)
    tails()

def watch():
    c=(0,-62,289)
    knob('Pocket chronometer',gold,c,[(21,45),(17,58),(12,61),(2,62),(-9,58),(-16,60),(-19,57)],48)
    knob('Enamel bezel',dial,c,[(-19,49),(-23,45)],48)
    roundel('Case',bronze,(0,-82,289),56,3)
    roundel('Glass',gilt,(0,-85,289),48,2)
    roundel('Face',gold,(0,-86,289),36,1)
    for s in (-1,1):
        p=[(51,-65,251),(75,-43,206),(71,-40,195),(46,-71,239),(51,-65,251)]
        wire('Strap clasp',gold,p,2,s)
        box('Clasp',bronze,(s*53,-60,232),(17,10,6),1)
    for i in range(16):
        q=i*pi/8
        x,d=sin(q),cos(q)
        pin('Graduation',gilt,(43*x,-86,289+43*d),(37*x,-86,289+37*d),1)
        if i%4==0:
            ball('Bezel studs',gold,(60*x,-63,289+60*d),(8,10,9),10)
        if i%2==0:ball('Rivet',gilt,(54*x,-85,289+54*d),(2,2,2),8)
    axis('Hourglass',(0,-88,289),[(0,0,0),(0,0,0),(0,180,0),(0,180,0),(0,360,0)],
         [(0,i*22.5,0) for i in range(9)],[(0,0,0),(0,120,0),(0,180,0)],'Chest')
    for s in (-1,1):
        plate('Hourglass',gold,[(-18,-87,289+32*s),(18,-87,289+32*s),(17,-88,289+19*s),
                              (0,-88,289),(-17,-88,289+19*s)],-3)
        plate('Time',gilt,[(-13,-92,289+19*s),(13,-92,289+19*s),(0,-92,289+3*s)],-1)
        pin('Frame',gilt,(-19,-92,289+32*s),(19,-92,289+32*s),1.5)
    ball('Spark',sky,(0,-93,289),(3,2,3))

def belt(n,path,w,s):
    rings=[[pt(s*(x+i*w),y+j,v) for i,j in [(-1,-3),(1,-3),(1,3),(-1,3)]] for x,y,v in path]
    m.loft(n,leather,rings,bevel=.8)

def tails():
    # Fold the skirt out of the way of the moving thigh. These two bones
    # inherit hip sway. Both tuck at the apex of the dash.
    for s in (-1,1):
        side_bone('Skirt',s,(38,0,386),[(0,0,0),(-.4,.5,0),(-.9,.7,0),(-.3,.4,0),(0,0,0)],
                  [(a,1,0) for a in (23,13,0,-12,-19,-6,11,23,23)],
                  [(0,0,0),(36 if s<0 else -28,2,2),(9 if s<0 else -12,0,3)],'Stride')
    # The front and back pleats ride on the leading knee and trailing calf.
    # Blend them around the sides into the two side seam controls.
    for s in (-1,1):
        axis('Pleat'+str(s),(0,0,407),[(0,0,0)]*5,
             [(v,0,0) for v in ((26,16,17,28,26,16,17,28,26) if s>0 else
                                (-21,-12,-5,-17,-21,-12,-5,-17,-21))],
             [(0,0,0),(41 if s>0 else -34,0,0),(18 if s>0 else -14,0,0)],'Stride')
    set_part('Stride')
    def drape(q,t,extra=0):
        y=368+t*(320+12*cos(q)-16*sin(q)**2)-4*t*abs(sin(3*q))
        r=54+83*t+extra
        d=46+54*t+extra+4*cos(q*6)*t
        return (r*sin(q),d*cos(q)-12*t,y)
    def weight(obj):
        # Blend to the tailored outer seams while keeping the waist anchored.
        l=obj.vertex_groups.new(name='Skirt-1')
        r=obj.vertex_groups.new(name='Skirt1')
        front=obj.vertex_groups.new(name='Pleat1')
        rear=obj.vertex_groups.new(name='Pleat-1')
        for v in obj.data.vertices:
            a=centre-v.co.z
            k=max(0,min(1,(a-386)/113))
            u=max(0,min(1,.5-v.co.x/113))
            y=v.co.y+12*max(0,(a-368)/320)
            b=min(1,(abs(y)/(40+54*max(0,(a-368)/320)))**1.85)
            (front if y>=0 else rear).add([v.index],b*k,'REPLACE')
            r.add([v.index],k*(1-b)*u,'REPLACE')
            l.add([v.index],k*(1-b)*(1-u),'REPLACE')
            obj.vertex_groups['Stride'].add([v.index],1-k,'REPLACE')
    profile=[(0,-3),(.05,1),(.24,4),(.48,2),(.7,1),(.95,1),(.997,1),(1,0)]
    weight(m.loft('Skirt',ink,[[pt(*drape(i*tau/64,t,r)) for i in range(64)] for t,r in profile],smooth=True))
    def line(a,b,c,d,r=2,extra=3,mat=gold):
        weight(coil('Tailoring',mat,[drape(a+(b-a)*i/10,c+(d-c)*i/10,extra) for i in range(11)],r,closed=False))
    for k in range(8):line(pi*(k/4-1),pi*((k+1)/4-1),.987,.987,1.7,2)
    line(pi,pi,0,1,1.7,3)
    for s in (-1,1):
        line(.46*s,.46*s,.01,.995,2,4)
        line(.54*s,1.11*s,.58,.986)
        line(.54*s,.54*s,.58,.986)
        line(.57*s,.8*s,.984,.81,1.6)
        line(.57*s,.68*s,.984,.69,1.6)
        line(pi,pi+s*.35,.66,.99,1.8)
        line(pi,pi+s*.2,.99,.855,1.6)
        line(s*.69,s*1.38,.035,.5,6,4,leather)
        line(s*(pi-.67),s*1.65,.035,.56,6,2,leather)
        for i,v in enumerate((406,454)):
            p=drape(s*.355,(v-368)/329,5)
            start=len(m.parts)
            button(*p,10)
            for obj in m.parts[start:]:weight(obj)

def arm(s):
    def loc(x,d,v):return (s*x,d,v)
    side_bone('Sleeve',s,(83,0,220),[(0,0,0),(-1,1,0),(-1,1,0),(1,.5,0),(0,0,0)],
              [(a,b,0) for a,b in [(-29,2),(-21,0),(-9,-1),(5,-2),(15,-2),(4,-2),(-6,-1),(-20,0),(-29,2)]],
              [(0,0,0),(-32 if s<0 else 12,12,9),(-23,2,0)],'Chest')
    body('Dolman',ink,[(77,0,199,11,12),(80,0,203,19,24),(82,0,219,23,32),
          (90,0,256,21,29),(102,-6,299,22,23),(108,-8,313,23,24),
          (110,-8,326,21,21),(111,-8,342,15,15)],18,s=s)
    side_bone('Elbow',s,(109,-8,322),[(0,0,0),(2,0,0),(3,0,0),(1,0,0),(0,0,0)],
              [(a,0,0) for a in (31,37,40,54,68,59,49,43,31)],
              [(6,0,0),(22 if s<0 else 38,0,0),(31,0,0)],'Sleeve'+str(s))
    def angle(x,d,v,q):return (x,d,v-7*cos(q-pi/2))
    body('Folds',ink,[(109,-8,312,13,16),(112,-6,324,22,23),(122,-4,358,23,27),
          (142,7,418,24,24),(151,9,453,18,19)],20,angle,s=s)
    for v,w in [(416,29),(432,28),(453,28)]:
        x=149+(v-444)*.32
        body('Cuffs',shadow if v==432 else wool,
             [(x+i*.32,9,v+i,w+j,w+j) for i,j in [(-5,-3),(-3,0),(3,0),(5,-2)]]
              if v!=432 else [(x-5,9,416,25,25),(x-4,9,420,28,28),(x+4,9,448,28,28),(x+6,9,453,26,26)],20,angle,s=s)
    button(*loc(163,33,430),8)
    side_bone('Glove',s,(154,12,465),[(0,0,0),(2,-3,0),(4,-8,-1),(1,-3,0),(0,0,0)],
              [(a,-9,-3) for a in (0,3,4,3,0,3,4,3,0)],
              [(0,0,0),(9,-7,0),(-6,-1,0)],'Elbow'+str(s))
    body('Kid leather',ebony,[(152,8,440,13,16),(154,10,464,16,17),(155,11,473,13,17),
                            (157,12,485,16,22),(161,14,511,17,24),(166,12,526,12,21)],20,s=s)
    pin('Wrist seam',leather,loc(156,10,469),loc(156,11,475),17)
    if s==1:
        button(166,25,470,11)
        knob('Watch face',ivory,(166,33,470),[(-1,8),(0,8)],20)
        wire('Hands',bronze,[(164,34,466),(166,34,470),(171,34,471)],.8)
    for j in range(4):
        d=29-j*11
        x=163+5*sin(j*pi/3)
        pts=[loc(x,d,513),loc(x+3,d,539-j*2),loc(x-5,d-4,559-j*3),loc(x-15,d-3,570-j*4)]
        for i,(p,q) in enumerate(zip(pts,pts[1:])):
            pin('Fingers',ebony,p,q,7.7-i*.85,9)
            ball('Knuckle',ebony,q,(7-i,6-i*.4,7-i),8)
    pin('Thumb',ebony,loc(152,24,489),loc(143,27,510),9)
    pin('Thumb',ebony,loc(143,27,510),loc(136,30,534),7.8)
    ball('Thumb',ebony,loc(136,30,534),(7,7,7),10)

def leg(s):
    side_bone('Thigh',s,(41,0,414),[(0,0,0)]*5,
              [(a,0,0) for a in (27,16,1,-13,-21,-7,14,29,27)],
              [(4,0,0),(42 if s<0 else -34,4,0),(26 if s<0 else -19,2,0)],'Stride')
    body('Thigh',shadow,[(36,0,410,32,33),(42,0,493,45,45),(53,0,615,35,34),
                         (63,3,698,27,27),(63,3,720,23,24)],18,s=s)
    side_bone('Shin',s,(63,3,698),[(0,0,0)]*5,
              [(a,0,0) for a in (-16,-35,-24,-12,-16,-53,-74,-48,-16)],
              [(-13,0,0),(-68 if s<0 else -33,0,0),(-26,0,0)],'Thigh'+str(s))
    ball('Knee',ink,(s*64,4,698),(29,28,33))
    body('Pleated trousers',ink,[(64,3,675,16,15),(64,0,692,28,29),(66,0,707,28,29),
          (71,-6,742,30,31),(75,-8,779,27,29),(79,-5,812,23,28),(82,-4,828,28,30),
          (82,0,836,23,26),(83,0,842,26,27),(84,0,871,20,21)],22,s=s)
    def split(x,d,v,q):return (x,d,v-(16*max(0,cos(q))**5+7*max(0,-cos(q))**3)*max(0,(v-900)/47))
    body('Spats',ivory,[(86,0,852,22,28),(86,0,853,24,31),(87,0,862,23,28),
          (92,0,904,25,30),(96,2,929,32,40),(98,4,946,35,50),(98,4,950,34,50)],28,split,s=s)
    for i in range(3):button((98+5*i)*s,27+i*3,869+23*i,6.5)
    side_bone('Foot',s,(93,0,921),[(0,0,0)]*5,[(a,0,0) for a in (-9,20,31,17,12,5,4,-4,-9)],
              [(0,0,0),(11,0,0),(5,0,0)],'Shin'+str(s))
    rows=[(95,-39,950,20,20),(95,-35,951,26,24),(95,-20,945,28,30),(97,0,943,29,34),
          (102,28,949,27,29),(108,46,960,29,20),(115,65,967,30,16),
          (121,84,971,25,12),(126,99,977,14,7),(127,103,980,4,2)]
    m.oval('Oxfords',cordovan,[(-s*x,d,centre-v,w,h) for x,d,v,w,h in rows],22)
    m.oval('Outsole',ebony,[(-s*x,d,centre-(974+min(11,max(0,d*.17))),w+2,4) for x,d,v,w,h in rows],18)
    box('Heel',leather,(s*95,-19,980),(52,42,14),5)
    box('Inlay',gold,(s*121,-2,952),(5,12,30),1)
    coil('Broguing',leather,[(s*(114+30*sin(t*pi/18)),61,968-17*cos(t*pi/18)) for t in range(-9,10)],1.3,closed=False)

def fox():
    m.scene.frame_end=75
    torso()
    for s in (1,-1):
        leg(s)
        arm(s)

def sentinel():
    # The patrol's eye and boosters can articulate independently of its case.
    axis('Float',(0,0,463),[(0,0,0),(1,-3,-2,0,0,-7),(0,0,0),(1,3,2,0,0,7),(0,0,0)],
         [(0,0,0)]*9,[(0,0,0)]*3)
    ball('Enamel casing',dial,(0,0,463),(173,172,173),48)
    lathe('Girdle',ebony,[(366,138),(370,147),(385,157),(423,170),
            (440,175),(473,175),(499,171),(533,159),(547,151),(551,144)],k=56)
    for i,(v,w) in enumerate([(389,159),(427,174),(448,177),(468,177),(485,176),(505,172),(539,157)]):
        r=2 if i in (2,3,4) else 5
        lathe('Equator',gold,[(v-r-1,w-5),(v-r,w),(v-r+.8,w+1),(v+r-1,w+1),(v+r,w),(v+r+1,w-5)],k=56)
    for s in (-1,1):
        for a in (.71,1.52,2.3):
            arc=[]
            for i in range(19):
                t=.09+i*.061
                arc.append((s*sin(a)*174*sin(t),cos(a)*174*sin(t),463-174*cos(t)))
            coil('Ribs',gold,arc,5,closed=False)
        for a in (1.03,1.87,2.72):
            ball('Stud',gilt,(s*sin(a)*160,cos(a)*160,389),(4.8,4.8,4.8),10)
        def patch(x,v):
            return (x*s,sqrt(max(0,175**2-x*x-(v-463)**2)),v)
        p=[patch(x,v) for x,v in [(80,544),(146,544),(104,602),(56,604)]]
        plate('Lower armor',dial,p,4)
        wire('Gold',gold,[*p,p[0]],3)
        for x,v in [(87,554),(102,590)]:ball('Fastening',gilt,patch(x,v),(5,6,5),8)
    fan()
    lathe('Lower finial',gold,[(613,73),(619,78),(628,78),(633,77),(636,61),
        (641,61),(645,56),(648,52),(656,52),(662,42),(665,40),(673,38)],k=48)
    lathe('Beacon',sky,[(671,28),(674,36),(681,32),(685,23)])
    for s in (-1,1):
        plate('Keel',gold,[(1,164,563),(s*32,156,561),(s*24,79,618),(0,80,624)],6)
        plate('Keel',bronze,[(0,168,565),(s*12,165,565),(s*11,94,619),(0,94,619)],5)
        engine(s)
    crest()
    knob('Optic',bronze,(0,134,457),[(-21,114),(1,121),(13,121),(22,117),(37,114),(44,108)],52)
    knob('Bezel',gold,(0,169,457),[(-6,113),(-1,117),(12,117),(18,113),(22,110),
         (23,96),(26,94),(32,94),(34,88),(35,87)],56)
    roundel('Bead',gilt,(0,192,457),107,2)
    roundel('Inner rim',gilt,(0,205,457),87,2)
    for i in range(4):
        q=i*pi*.5
        ball('Rivet',bronze,(105*sin(q),197,457+105*cos(q)),(9,9,9))
        ball('Stud',gilt,(105*sin(q),202,457+105*cos(q)),(5,5,5))
    knob('Socket',ebony,(0,197,457),[(-9,87),(0,86),(9,85),(14,78),(16,67),(13,64)],48)
    axis('Sensor',(0,174,457),[(0,0,0),(3,0,10),(-5,0,4),(4,0,-12),(0,0,0)],
         [(0,0,0)]*9,[(0,0,0)]*3,'Float')
    ball('Bullseye',ruby,(0,197,457),(65,52,65),36)
    roundel('Emission',ruby,(0,236,457),43,4)
    ball('Lens',flare,(0,244,457),(15,5.7,15),24)
    ball('Glint',gilt,(-20,244,432),(5,3,4))

def engine(s):
    set_part('Float')
    pin('Gimbal',ebony,(158*s,0,418),(202*s,0,418),24)
    v=s*203
    phase=[0,4,0,-4,0]
    axis('Thrust'+str(s),(v,0,418),[(i*s,0,0) for i in phase],[(0,0,0)]*9,[(0,0,0)]*3,'Float')
    ball('Coupler',ebony,(v,0,418),(21,22,22))
    ball('Stud',gold,(v,21,418),(10,6,10))
    lathe('Boiler',gold,[(422,8),(441,11),(449,21),(459,26),(472,29),(473,33),
           (478,34),(481,33),(482,32),(541,33),(544,34),(553,34),
           (558,27),(563,28),(566,23),(575,23)],v,k=32)
    for y in (463,481,544,557):
        r=31 if y in (463,557) else 34
        lathe('Trim',gilt,[(y-2,r-3),(y-1,r),(y+1,r),(y+2,r-3)],v)
    for i in range(14):
        t=i*pi/7
        pin('Louvres',ebony,(v+sin(t)*32,cos(t)*32,489),(v+sin(t)*32,cos(t)*32,532),3.9,8)
    axis('Jet'+str(s),(v,0,573),[(0,0,0,0,0,i) for i in (0,-12,3,-8,0)],
         [(0,0,0)]*9,[(0,0,0)]*3,'Thrust'+str(s))
    lathe('Exhaust',sky,[(560,14),(574,15),(591,10),(618,1)],v,k=16)

def fan():
    knob('Reverse',ebony,(0,-135,454),[(-40,104),(-31,118),(4,122),(17,116)],48)
    roundel('Arch',gold,(0,-173,454),111,7,56)
    for s in (-1,1):
        for i,(w,h) in enumerate([(20,345),(51,355),(79,373),(99,401),(109,448)]):
            pts=[(w,-177,h),(.97*w,-177,h+4),(.63*w+7*i,-178,(489+h)*.5),(.37*w+12*i,-178,507)]
            coil('Spokes',gilt,[mirror(p,s) for p in pts],4,closed=False)
        pin('Brow',gold,(s*95,-178,510),(s*28,-179,510),5)
        for i in (0,1,2):
            x0=12+10*i
            x1=21+11*i
            y=431+39*i
            plate('Louvres',gold,[(x0,-180,y),(x1,-180,y),(x1-10,-168,571),(x0-11,-168,571)],-9,s)
    pin('Keystone',gilt,(0,-178,344),(0,-178,576),6)
    plate('Tail',gold,[(-12,-189,526),(12,-189,526),(8,-88,617),(-8,-88,617)],7)

def crest():
    for i in range(-3,4):
        a=i*.226
        def polar(r,w,d):
            return (sin(a)*r+cos(a)*w,d,375-r*cos(a)+sin(a)*w)
        h=152-8*abs(i)
        p=[polar(50,-9,117),polar(h,-13,49),polar(h,13,49),polar(50,9,117)]
        plate('Diadem',gold,p,-25)
        wire('Trim',gilt,[(x,d+4,v) for x,d,v in p],2.2)
        plate('Inset',ebony if i%2 else gold,[polar(54,-7,119),polar(h-4,-10,54),polar(h-4,10,54),polar(54,7,119)],3)
        ball('Clasp',gilt,polar(48,0,129),(10,6,8))

def proof():
    scene=m.scene
    cam=scene.camera
    scene.render.resolution_x=520
    scene.render.resolution_y=840 if name=='fox' else 554
    scene.render.use_persistent_data=True
    scene.cycles.samples=16
    scene.render.film_transparent=False
    if not scene.world.node_tree:scene.world.use_nodes=True
    scene.world.node_tree.nodes.get('Background').inputs[0].default_value=(.48,.45,.49,1)
    if name=='sentinel':scene.world.node_tree.nodes.get('Background').inputs[0].default_value=(.006,.005,.007,1)
    views=[('front',0),('profile',pi/2),('back',pi)]
    if '--moves' in args:
        cam.data.ortho_scale=1180
        scene.render.resolution_x=830
        views=[(str(f),q) for f,q in [(50,.41),(52,1.35),(54,2.1),(58,-.57),(62,-1.45),(71,-.88)]]
    for view,q in views:
        if view.isdigit():scene.frame_set(int(view))
        cam.location=Vector((sin(q),cos(q),0))*span*2
        cam.rotation_euler=(-cam.location).to_track_quat('-Z','Y').to_euler()
        scene.render.filepath=str(BUILD/(name+'-'+view+'.png'))
        bpy.ops.render.render(write_still=True)

for name in (s for s in args if s in ('fox','sentinel')):
    centre=500 if name=='fox' else 457
    span=1030 if name=='fox' else 538
    m=Model(name)
    materials()
    globals()[name]()
    m.rig()
    m.armature.animation_data.action.name=name+' • cycles'
    print('Sculpt',name,len(m.parts),len(m.bones))
    m.scene.world.color=(.21,.225,.255)
    m.studio(span,lights=RESCUE_LIGHTS)
    if '--proof' in args:proof()
    if '--blend-only' not in args:
        finishes={}
        for finish,albedo,metal,rough in [
            ('Brushed gold',(gilt,gold,bronze),.66,.295),('Velvet',(shadow,ink,wool,black),.02,.68),
            ('Lacquer',(dial,ebony,ruby,cordovan),.43,.27),
            ('Cloth',(leather,velvet,red,port,ivory),.04,.48)]:
            material=m.material(finish,'ffffff',metal,rough)
            finishes.update({a.name:material for a in albedo})
        m.export(folder,48 if name=='fox' else 30,frame_step=1,finishes=finishes)
