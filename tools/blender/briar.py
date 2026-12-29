"""Briar • Midnight Menagerie. Soft rainwear, cheek blush and satchel.
The 1816x866 design has its centre at 350 and 904 in the two elevations.
+Y is forward. Frames 1–49 idle, 49–81 run, 81–105 cast, 105–129
guard, 129–153 hit and 153–185 cheer.
"""
from pathlib import Path
from math import sin, cos, sqrt, pi, exp, tanh, atan2, radians
import sys
import bpy
from mathutils import Vector
sys.path.insert(0,str(Path(__file__).parent))
from atelier import Model, RESCUE_LIGHTS, color

m=Model('briar')
m.scene.frame_end=185
m.scene.view_settings.view_transform='Khronos PBR Neutral'
m.scene.view_settings.exposure=-.47
tau=2*pi
skin=m.material('Warm skin','b56545',.01,.53)
rose=m.material('Nose','c3634d',.01,.54)
freckle=m.material('Freckle','833929',.03,.71)
mouth=m.material('Smile','531e1f',.04,.63)
lip=m.material('Lip','a44339',.01,.55)
hair=m.material('Curls','2c252a',.01,.55)
strand=m.material('Hair glint','41292a',.12,.43)
brow=m.material('Brows','221514',.02,.57)
white=m.material('Sclera','ffecde',.01,.38)
brown=m.material('Amber iris','593024',.08,.17)
eye=m.material('Pupil','110c11',.05,.15)
glint=m.material('Catch light','fff5ef',.03,.11,1.38)
shell=m.material('Sunflower oilskin','ffa720',.09,.345)
binding=m.material('Bound edge','fcab31',.06,.415)
lining=m.material('Lining','b56e21',.02,.69)
wool=m.material('Bear ear','df8220',.015,.72)
thread=m.material('Top stitch','ffdb98',.0,.73)
knit=m.material('Scarf','a91a2a',.01,.72)
ply=m.material('Yarn','d62d2f',.02,.66)
red=m.material('Wellies','c11c22',.14,.21)
welt=m.material('Soles','542e28',.16,.53)
trim=m.material('Welt','8a4022',.21,.42)
tights=m.material('Tights','453649',.01,.71)
mitt=m.material('Mittens','6e4339',.01,.67)
bag=m.material('Chestnut leather','784332',.03,.59)
seam=m.material('Leather seam','421c16',.04,.48)
saddle=m.material('Saddle stitch','da9759',.02,.46)
horn=m.material('Wood','b15c31',.12,.39)
brass=m.material('Brass','efaf57',.63,.3)
star=m.material('Star','ffd268',.58,.28,.32)
for mat,size,strength,amp in [(shell,96,.38,2.8),(binding,81,.28,1.4),(bag,51,.43,1.8),
        (wool,31,.65,2),(knit,59,.58,3.4),(mitt,32,.44,2.3),(tights,84,.49,1.55),(red,51,.14,1)]:
    nodes=mat.node_tree.nodes
    links=mat.node_tree.links
    noise=nodes.new('ShaderNodeTexNoise')
    noise.inputs['Scale'].default_value=size
    noise.inputs['Roughness'].default_value=.67
    noise.inputs['Detail'].default_value=3
    bump=nodes.new('ShaderNodeBump')
    bump.inputs['Strength'].default_value=strength
    bump.inputs['Distance'].default_value=amp
    links.new(noise.outputs['Fac'],bump.inputs['Height'])
    links.new(bump.outputs['Normal'],nodes['Principled BSDF'].inputs['Normal'])

def p(x,y,v):return Vector((x,y,432-v))
def ball(label,mat,x,y,v,w,d,h,n=22):return m.gem(label,mat,p(x,y,v),(w,d,h),n)
def pin(label,mat,a,b,r,n=12):return m.spindle(label,mat,p(*a),p(*b),r,n)
def box(label,mat,x,y,v,w,d,h,r=0):return m.box(label,mat,p(x,y,v),(w,d,h),r)
def stack(label,mat,pts,fold=0,n=36):
    rows=[]
    for x,y,v,w,d in pts:
        row=[]
        for t in (i*tau/n for i in range(n)):
            f=fold*(.59*cos(7*t+v*.015)+.37*cos(5*t-v*.019)+.18*sin(12*t+v*.036))
            row.append(p(x+(w+f)*cos(t),y+(d+f)*sin(t),v+f*.53))
        rows.append(row)
    return m.loft(label,mat,rows,smooth=True)

def curve(points,steps=5):
    pts=[Vector(v) for v in points]
    result=[]
    for j in range(len(pts)-1):
        a,b=pts[j],pts[j+1]
        q=(b-pts[max(0,j-1)])*.5
        r=(pts[min(j+2,len(pts)-1)]-a)*.5
        for i in range(steps):
            u=i/steps
            result.append(a*(1-3*u*u+2*u**3)+b*(3*u*u-2*u**3)+q*(u**3-2*u*u+u)+r*(u**3-u*u))
    return result+[pts[-1]]

def cord(label,mat,path,width=2,k=9,steps=4,depth=1,axis=(0,1,0)):
    pts=curve(path,steps)
    rows=[]
    for j,c in enumerate(pts):
        a=pts[max(j-1,0)];b=pts[min(j+1,len(pts)-1)]
        t=(p(*b[:3])-p(*a[:3])).normalized()
        if not j:
            u=t.cross(Vector(axis))
            if u.length<.02:u=t.orthogonal()
        u=(u-t*u.dot(t)).normalized()
        v=t.cross(u)
        radius=c[3] if len(c)>3 else width
        rows.append([p(*c[:3])+radius*(u*cos(q)+v*sin(q)*depth) for q in (i*tau/k for i in range(k))])
    return m.loft(label,mat,rows,smooth=True)

def stitch(path,mat=thread,length=11,r=1.1):
    pts=curve(path,9)
    dist=[0]
    for a,b in zip(pts,pts[1:]):dist.append(dist[-1]+(a-b).length)
    steps=max(1,round(dist[-1]/length))
    def at(t):
        d=min(dist[-1],dist[-1]*t/steps)
        i=next(j for j in range(1,len(pts)) if dist[j]>=d)
        return pts[i-1].lerp(pts[i],(d-dist[i-1])/(dist[i]-dist[i-1]))
    for i in range(steps):
        pin('Stitch',mat,at(i),at(i+.73),r,7)

def pose(name,pivot,parent,keys):
    m.bone(name,p(*pivot),[(f,a if isinstance(a,tuple) else (a,0,0),o[0] if o else (0,0,0))
                  for f,a,*o in keys],parent)

pose('Hips',(0,0,499),'Root',[
    (1,0),(25,0,(0,0,1)),(49,0),(57,0,(0,0,9)),(65,0),(73,0,(0,0,9)),(81,0),
    (87,-3,(0,0,-10)),(95,3,(0,0,4)),(105,0),(113,-2,(0,0,-12)),(121,-2),(129,0),
    (135,3,(0,-8,-16)),(153,0),(157,-1,(0,0,-10)),(165,0,(0,0,44)),(174,0,(0,0,-8)),(185,0)])
for s in (-1,1):
    tag='.Right' if s>0 else '.Left'
    pose('Thigh'+tag,(s*51,0,537),'Hips',[
        (1,0),(49,0),(53,s*23),(57,s*32),(61,s*18),(65,0),(69,-s*23),(73,-s*32),(77,-s*18),
        (81,0),(89,17*s+13),(96,5*s),(105,0),(113,18),(129,0),(135,24),(153,0),
        (157,15),(165,19*s),(174,12),(185,0)])
    stack('Leg',tights,[(s*x,y,v,w,d) for x,y,v,w,d in [
        (50,0,504,28,38),(54,0,535,32,37),(55,6,582,32,36),(59,9,621,33,37),(62,12,647,33,36),
        (62,9,655,31,36),(64,6,671,27,34)]],2)
    pose('Calf'+tag,(s*62,8,642),'Thigh'+tag,[
        (1,0),(49,0),(54,-31 if s<0 else -12),(62,-45 if s<0 else -17),(66,0),
        (70,-31 if s>0 else -12),(78,-45 if s>0 else -17),(81,0),(89,-31),(105,0),(113,-26),
        (129,0),(135,-42),(153,0),(157,-26),(165,-25),(174,-23),(185,0)])
    x=s*68
    stack('Knee',tights,[(s*a,y,v,w,d) for a,y,v,w,d in [
        (60,10,621,24,29),(62,10,640,33,36),(64,7,658,32,35),(67,3,684,31,37),(68,4,720,28,29)]],2)
    stack('Boot',red,[(x,y,v,w,d) for y,v,w,d in [
        (1,703,37,42),(1,711,38,41),(0,752,33,35),(3,784,33,39),
        (8,799,35,44),(14,824,37,53),(15,831,34,50)]])
    stack('Rain cuff',red,[(x,1,v,w,w+5) for v,w in [(693,36),(695,40),(699,41),(706,40),(710,38),(711,36)]])
    for label,mat,delta,profile in [
        ('Toe',red,0,[(-36,814,24,16),(-27,809,34,27),(24,808,36,28),(48,812,39,21),
                       (80,817,42,22),(102,819,36,19),(117,823,28,16),(120,827,13,8)]),
        ('Sole',welt,0,[(-37,841,27,10),(-31,841,36,11),(13,841,35,10),(32,840,33,6),
                        (54,843,38,9),(84,843,42,11),(112,844,34,10),(123,841,24,9)]),
        ('Welt',trim,0,[(-38,832,26,3),(-28,832,37,4),(34,831,34,4),(83,835,43,4),
                        (115,834,34,3),(124,833,21,3)])]:
        m.oval(label,mat,[(x+s*y*.14,y,432-v,w,h) for y,v,w,h in profile],32)
    for j in [0,1,2,3,7,8]:
        y=109-j*16
        box('Tread',welt,x+s*.14*y,y,851 if j<6 else 847,46,12,6,2)

pose('Coat',(0,0,483),'Hips',[
  (1,0),(25,(1,0,-3),(0,0,5)),(49,0),(57,(-8,2,9)),(65,-5),(73,(-8,-2,-9)),(81,0),
  (87,(7,-3,-17)),(94,(-10,3,16)),(105,0),(113,(-9,0,10)),(121,(-6,0,10)),(129,0),
  (135,(13,3,-9)),(142,-6),(153,0),(157,-6),(165,(4,2,8)),(175,-5),(185,0)])
# Open-front panels. The hem rises over the tips of the boots during a stride.
coat_rows=[(260,57,65,0),(272,72,77,1),(305,79,82,2),(349,86,89,4),
           (399,94,97,6),(448,103,104,7),(497,119,114,10),(552,136,124,15),
           (581,145,128,18),(588,142,126,18)]
rows=[]
for v,w,d,cy in coat_rows:
    row=[]
    for i in range(65):
        a=.03+(tau-.06)*i/64
        wr=1.35*cos(a*9+v*.025)+1.1*sin(a*7+v*.013)
        row.append(p((w+wr)*sin(a),cy+(d+wr)*cos(a),v+wr*.4+(1-cos(a*2))*max(0,v-500)*-.059))
    rows.append(row)
faces=[(j*65+i,j*65+i+1,(j+1)*65+i+1,(j+1)*65+i)
       for j in range(len(rows)-1) for i in range(64)]
m.mesh('Swing coat',shell,[v for row in rows for v in row],faces,smooth=True)
stack('Lining',lining,[(0,cy-1,v+1,w-5,d-6) for v,w,d,cy in coat_rows],0,52)
def aspath(row,d=0):return [(x*1.013,y*1.015,432-z-d) for x,y,z in row]
cord('Welt',binding,aspath(rows[-1]),3,8,2)
stitch([(x*1.004,y*1.005,v) for x,y,v in aspath(rows[-1],13)],length=17,r=1.55)
for i in [0,-1]:
    cord('Piping',binding,aspath([row[i] for row in rows]),2.7)
    stitch([(x*1.8,y,v) for x,y,v in aspath([row[i] for row in rows])])
for v,y in [(318,89),(380,101),(444,114)]:
    for s in (-1,1):
        pin('Leather seat',seam,(s*20,y-8,v),(s*20,y+4,v),11,20)
        pin('Loop',bag,(s*21,y+4,v),(s*7,y+16,v+s*4),4.7)
    pin('Horn toggle',horn,(-18,y+13,v-9),(17,y+13,v+7),8.8,18)
    ball('Rivet',brass,-6,y+22,v-3,2,1.8,2,10)

def pocket(s):
    def uv(i,j,extra=0):
        t=.50+.81*i
        w=108+28*j
        return (s*(w+3)*sin(t),6+11*j+(w+7+extra)*cos(t),456+j*87-1.8*cos(t))
    def patch(name,mat,top,bot,offset):
        verts=[]
        for back in [False,True]:
            for j in range(6):
                for i in range(12):
                    u=i/11
                    v=top+(bot-top)*j/5
                    x,y,z=uv(u,v,offset)
                    verts.append((x*(1.019 if not back else .96),y+(4 if not back else -4),432-z+(.5-u)**2*40*(j/5)**5))
        faces=[]
        for k in (0,72):
            for i in range(11):
                for j in range(5):
                    z=i+j*12+k
                    faces.append((z,z+1,z+13,z+12))
        boundary=list(range(12))+list(range(23,72,12))+list(range(70,59,-1))+[48,36,24,12]
        for i,j in zip(boundary,boundary[1:]+boundary[:1]):
            faces.append((i,j,j+72,i+72))
        m.mesh(name,mat,verts,faces,smooth=True)
    patch('Patch pocket',binding,0,1,0)
    patch('Pocket flap',shell,-.03,.30,5)
    path=[uv(.05,.02,7),uv(.05,.83,7),uv(.12,.94,7),uv(.79,.94,7),uv(.93,.86,7),uv(.93,.06,7)]
    cord('Pocket braid',binding,path,1.7)
    stitch(path,length=10,r=1.2)
    cord('Flap',lining,[uv(.02,.2,13),uv(.44,.3,13),uv(.92,.19,12)],1.4)
    stitch([uv(.02,.14,14),uv(.44,.23,14),uv(.92,.12,14)],length=9)
for s in (-1,1):pocket(s)

def buckle(x,y,v,w,h):
    corners=[(-1,-.65),(-.79,-1),(.79,-1),(1,-.65),(1,.65),(.79,1),(-.79,1),(-1,.65),(-1,-.65)]
    cord('Buckle',brass,[(x+w*i,y,v+h*j) for i,j in corners],2.5,10,3)
    pin('Prong',brass,(x,y,v),(x,y,v+h),2)

# Satchel follows the back rather than the arms.
for s in (-1,1):
    strap=[(s*x,y,v) for x,y,v in [(63,-75,414),(70,-52,390),(80,-33,341),(84,-32,292),
      (73,-18,268),(65,22,264),(66,54,286),(69,59,325),(77,58,368),(93,26,405),(97,0,414),(85,-45,419),(66,-75,414)]]
    cord('Harness',bag,strap,11,14,5,.62,axis=(0,0,1))
    buckle(s*75,66,364,8,12)
    stitch([(s*70,59,291),(s*72,63,324),(s*78,62,344)],saddle,8,1)
pose('Bag',(0,-82,330),'Coat',[(1,0),(49,0),(57,-6),(65,-3),(73,-8),(81,0),(94,-7),
  (105,0),(113,-4),(129,0),(135,5),(153,0),(165,-9),(174,-3),(185,0)])
box('Backpack',bag,0,-94,386,158,76,161,22)
box('Cover',bag,0,-129,349,145,23,87,12)
outline=[(-70,-142,320),(-69,-142,365),(-62,-142,381),(-44,-142,390),
     (0,-142,393),(44,-142,390),(62,-142,381),(69,-142,365),(70,-142,320)]
cord('Welt',seam,outline,2.4)
stitch([(x*.95,y-1,v-4) for x,y,v in outline],saddle,9,.88)
cord('Leather strap',bag,[(0,-144,367),(0,-141,391),(0,-138,401),(0,-137,437),(0,-133,446)],11,12,3,.41)
buckle(0,-146,413,13,13)
verts=[p(0,-161,375),p(0,-143,375)]
for i in range(10):
    a=tau*i/10
    r=21 if i%2==0 else 10
    verts.append(p(r*sin(a),-151,375-r*cos(a)))
m.mesh('Star badge',star,verts,[(j,i+2,(i+1)%10+2) for j in range(2) for i in range(10)],.75)

# The sleeves overlap at the elbows. The striped knit rims stay on the wrists.
for s in (-1,1):
    tag='.Right' if s>0 else '.Left'
    pose('Shoulder'+tag,(s*78,0,300),'Coat',[
        (1,0),(25,(3*s,-3*s,0)),(49,0),(57,-s*38),(65,-10),(73,s*38),(81,0),
        (87,-48*s),(95,(92,-7,15) if s>0 else (-18,17,0)),(105,0),
        (113,(64,-2*s,23*s)),(121,(57,-2*s,23*s)),(129,0),(135,(42,-24*s,16*s)),
        (145,-12),(153,0),(157,13),(165,(8,-106*s,-3*s)),(174,(24,-74*s,6*s)),(185,0)])
    def armline(pts):return [(x*s,y,v,r) for x,y,v,r in pts]
    cord('Sleeve',shell,armline([(76,0,279,12),(85,0,289,29),(97,1,317,37),(113,1,353,36),
          (122,1,377,34),(128,1,387,31)]),k=32,depth=1.18)
    pose('Elbow'+tag,(s*121,2,373),'Shoulder'+tag,[
        (1,0),(25,3),(49,0),(57,24-s*11),(65,24),(73,24+s*11),(81,0),
        (87,48),(95,0 if s>0 else 28),(105,0),(113,45),(121,38),(129,0),(135,21),
        (153,0),(165,3),(185,0)])
    cord('Sleeve',shell,armline([(114,1,354,26),(121,1,367,34),(126,2,377,36),
          (131,4,388,35),(144,5,416,37),(155,5,443,39),(159,5,453,36)]),k=32,depth=1.14)
    cord('Hem',binding,armline([(143,5,414,36),(145,5,418,39),(158,5,448,40),(162,5,455,39),
          (164,5,459,36)]),k=32,depth=1.15)
    def rim(t,x,v,r):return (s*(x+r*cos(t)),5+1.125*r*sin(t),v-r*cos(t)*.465)
    cord('Lining',lining,armline([(162,5,455,36),(164,5,460,35)]),k=32,depth=1.1)
    stitch([rim(i*tau/18,147,423,38) for i in range(19)],length=11,r=1.27)
    cord('Mittens',mitt,armline([(160,6,446,24),(173,11,479,22),(186,13,504,22),(191,16,529,19),
         (188,20,549,16),(182,24,559,12),(179,26,563,4)]),k=24,depth=1.19)
    cord('Thumb',mitt,armline([(174,20,490,13),(165,30,505,13),(164,36,521,11),(166,36,527,5)]),k=20)
    for j in range(10):
        a=tau*j/10
        cord('Cuff rib',mitt,[rim(a,164,455,22),rim(a,176,484,20)],2.1)
    for i in range(7):
        t=.37+i*.41
        cord('Knit',mitt,[rim(t,182,500,20),rim(t,190,527,18),rim(t,188,544,17),rim(t,183,551,15)],1.1,7)
m.active='Coat'
ball('Neck',skin,0,20,241,41,44,57)
for lift,base,phase in [(7,247,-.48),(-12,253,.73),(12,264,1.19)]:
    line=[(78*cos(t),8+79*sin(t),base+lift*sin(2*t+phase)+5*cos(t)) for t in [i*tau/22 for i in range(23)]]
    cord('Muffler',knit,line,21,22,5,axis=(0,0,1))
    for offset in [-1,1]:
        cord('Cable',ply,[(x*1.24,y*1.24,v+7*offset) for x,y,v in line],1.4,7,3)
pose('Scarf',(56,70,272),'Coat',[(1,0),(25,(1,3,0)),(49,0),(57,(-26,-11,-20)),(65,-5),
      (73,(-28,-8,-17)),(81,0),(88,11),(94,(-22,-7,0)),(105,0),(113,12),(129,0),
      (135,(-14,-19,0)),(153,0),(165,(15,-22,0)),(185,0)])
cord('Scarf',knit,[(50,78,265,23),(60,87,290,24),(72,87,323,25),(75,86,356,26),(75,86,363,24)],
     k=20,depth=.51)
for i in range(7):
    x=i*8-24
    cord('Cable',ply,[(x+51,86,272),(x+61,96,298),(x+72,98,326),(x+76,96,359)],1.65)
    cord('Fringe',knit,[(x+75,86,356,5.2),(x+78,89,381,4.9),(x*1.16+78,92,397+sin(i)*4,3.9)],k=9)
    cord('Twist',ply,[(x+76,89,360),(x+79,93,381),(x*1.16+78,95,395+sin(i)*4)],1.1)
pose('Head',(0,16,235),'Coat',[
    (1,0),(13,(-1,2,3)),(25,(-3,0,7)),(36,(1,-3,1)),(49,0),(57,(3,-2,-6)),(65,-2),
    (73,(3,2,7)),(81,0),(87,(6,0,19)),(95,(-2,0,-13)),(105,0),(113,(6,-4,-12)),
    (121,(2,-4,-9)),(129,0),(135,(14,3,0)),(144,-9),(153,0),(157,4),(165,(-11,-6,-11)),
    (175,6),(185,0)])

# Contours of the face, shaped in horizontal sections from the turnaround.
headprofile=curve([(32,10,17,5),(24,42,39,54),(20,80,70,80),(19,113,81,89),
  (20,140,79,92),(22,161,78,91),(25,178,79,90),(29,194,73,87),(33,207,65,82),
  (38,218,53,73),(43,225,37,61),(47,229,20,39),(52,230,5,16)],6)
def sculpt(x,v):
    u=abs(x)
    return (4.7*exp(-((u-45)/17)**2-((v-181)/16)**2)
         -6.6*exp(-((u-38)/21)**2-((v-150)/13)**2)
         +1.4*exp(-((u-24)/37)**2-((v-194)/11)**2))
def surface(x,v):
    cy,_,w,d=min(headprofile,key=lambda q:abs(q[1]-v))
    return cy+sqrt(max(0,1-(x/w)**2))*d+sculpt(x,v)
rows=[]
colors=[]
for cy,v,w,d in headprofile:
    row=[]
    for i in range(104):
        a=i*tau/104
        x=w*sin(a)
        y=cy+d*cos(a)
        if cos(a)>0:y+=sculpt(x,v)*min(1,cos(a)*2)
        row.append(p(x,y,v))
        fac=exp(-((abs(x)-48)/24)**2-((v-180)/15)**2)*min(1,max(0,cos(a)*2))
        colors.append(tuple(a+(b-a)*fac for a,b in zip(color('c67453'),color('dc5b47'))))
    rows.append(row)
head=m.loft('Complexion',skin,rows,smooth=True)
data=head.data.color_attributes.new(name='Cheeks',type='FLOAT_COLOR',domain='POINT')
for i,c in enumerate(colors):data.data[i].color=c
c=skin.node_tree.nodes.new('ShaderNodeVertexColor')
c.layer_name='Cheeks'
skin.node_tree.links.new(c.outputs['Color'],skin.node_tree.nodes['Principled BSDF'].inputs['Base Color'])
for part in m.parts:
    if part.data.name=='Neck':part.data.materials[0]=rose

def facialline(name,mat,coords,offset=1.3):
    return cord(name,mat,[(x,surface(x,v)+offset,v,w) for x,v,w in coords],k=11,steps=6)
for s in (-1,1):
    for i,(x,v) in enumerate([(33,169),(43,172),(55,168),(37,178),(53,181),(49,175),(61,174)]):
        w=1.21+.23*sin(i*3.1)
        ball('Freckle',freckle,s*x,surface(x,v)+.4,v,w,.82,w,10)
    facialline('Brow',brow,[(s*x,v,r) for x,v,r in [(19,115,3.6),(31,112,5.4),(47,112,4.7),
                (57,115,3.2),(62,118,1.1)]],3.9)
    x=s*39
    ball('Sclera',white,x,94,153,20.7,14.1,18.6,40)
    ball('Iris',brown,x-s*1.1,105,154,15.65,6.5,15.75,36)
    ball('Pupil',eye,x-s*1.6,109.5,153,11,4,12.3,32)
    ball('Catch',glint,x+3,113.1,146,3,1.85,3,17)
    ball('Glint',glint,x-6,113.1,152,1.29,.8,1.31,12)
    cord('Eyelash',brow,[(s*a,y,v,r) for a,y,v,r in [(17,109,151,1),(25,108,139,2.77),
        (40,103,134,3.3),(54,98,137,3.1),(59,95,144,2.7),(60,88,154,1.1),(58,83,160,.7)]],k=14)
    cord('Lash',brow,[(s*53,99,138,2),(s*61,94,140,1.6),(s*65,91,136,.2)],k=12)
ball('Nose',rose,0,115,174,12.75,8.44,8.31,30)
for s in (-1,1):ball('Nostril',lip,s*6,120,178,3,1.5,1.7)
facialline('Lower lip',lip,[(-24,197,.2),(-9,198,1.56),(8,198,1.6),(21,197,.2)],1.12)
facialline('Smile',mouth,[(-33,189,.24),(-30,191,1.63),(-17,194,1.5),(0,195,1.44),
    (14,195,1.37),(26,194,1.57),(30,192,.68)],2.22)

# Ring of loose locks and little parallel ridges that pick up the rim light.
ball('Hair',hair,0,1,129,114,67,104,48)
ball('Hair cap',hair,0,38,71,88,63,44,48)
def lock(path):
    path=[(x,y-13*max(0,1-abs(v-74)/42),v,r) for x,y,v,r in path]
    cord('Lock',hair,path,k=21,steps=7)
    for i in (-1,0,1):
        ridge=[]
        for j,(x,y,v,r) in enumerate(path):
            d=Vector(path[min(j+1,len(path)-1)][:3])-Vector(path[max(j-1,0)][:3])
            d=Vector((d.z,0,-d.x)).normalized()
            ridge.append((x+d.x*r*.40*i,y+.988*r*(1-.08*i*i),v+d.z*r*.4*i,max(.2,r*(.064 if i else .041))))
        cord('Strand',strand,ridge,k=6,steps=7)
for s in (-1,1):
    for line in [
        [(66,46,90,21),(94,54,110,24),(99,50,137,23),(122,45,159,20),(119,42,182,16),(104,42,187,9)],
        [(79,59,120,21),(88,61,163,25),(106,53,184,24),(92,54,202,20),(78,51,196,12)],
        [(21,72,60,19),(49,85,66,24),(78,86,90,24),(74,89,116,19),(92,87,137,14),(103,84,135,5)],
        [(83,77,107,15),(88,80,133,21),(78,85,157,17),(91,86,181,15),(86,88,195,9),(76,89,194,3)],
        [(91,60,120,17),(110,65,139,17),(110,70,155,11),(101,75,162,5)]
    ]:lock([(s*x,y-34*min(1,max(0,(v-75)/56)),v,r) for x,y,v,r in line])
lock([(9,94,54,18),(36,100,62,19),(43,103,82,19),(68,86,92,16),(74,86,110,13),(70,81,118,5)])
lock([(-4,101,55,17),(-23,99,59,21),(-45,100,75,19),(-52,101,94,12),(-63,100,96,4)])
lock([(25,97,49,15),(10,111,58,20),(1,108,76,14),(-8,115,98,11),(-1,117,111,7),(11,116,109,4),(12,116,104,1)])
lock([(101,41,123,9),(109,54,138,13),(120,69,147,10),(131,74,135,5),(130,72,127,2)])

# Full hood surface. Each successive hoop sweeps from hem to back seam.
rim=curve([(0,106,14),(33,103,20),(66,87,38),(101,60,76),
     (132,34,119),(152,14,164),(154,9,196),(137,8,219),
     (104,18,237),(69,26,254),(45,53,267),(0,66,272)],5)
rim=rim+[Vector((-x,y,v)) for x,y,v in rim[-2:0:-1]]
def hoop(t,thickness):
    points=[]
    for x,y,v in rim:
        a=atan2(x,137-v)
        dx,dv=sin(a),-cos(a)
        d=cos(t*pi/2)
        f=(sin(t*pi)**1.32)
        w=7*cos(8*a+t*4)*f*(v/270)
        xx=x*(1-.13*t)*d+dx*(thickness*d+w)
        yy=y*(1-t)**2-144*sin(t*pi/2)-thickness*sin(t*pi/2)+w
        vv=136+(v-136)*d+(thickness*d+w)*dv-4*f
        points.append(p(xx,yy,vv))
    return points
hoops=[hoop(i/21,0) for i in range(21)]+[hoop(.999,0)]
def canopy(label,mat,hoops):
    n=len(hoops[0])
    faces=[(j*n+i,j*n+(i+1)%n,(j+1)*n+(i+1)%n,(j+1)*n+i)
           for j in range(len(hoops)-1) for i in range(n)]
    faces.append(tuple(range((len(hoops)-1)*n,len(hoops)*n)))
    m.mesh(label,mat,[q for row in hoops for q in row],faces,smooth=True)
canopy('Hood',shell,hoops)
canopy('Hood lining',lining,[hoop(i/21,-7) for i in range(16)])
def loopcoords(pts):return [(x,y,432-z) for x,y,z in pts]
cord('Hood rim',binding,loopcoords(hoop(0,-2)+[hoop(0,-2)[0]]),6,14,3)
stitch(loopcoords(hoop(.044,.6)+[hoop(.044,.6)[0]]),length=13,r=1.56)
seampath=loopcoords([h[0] for h in hoops]+[h[len(rim)//2] for h in hoops[-2::-1]])
cord('Seam',binding,seampath,2.82,10,3)
for s in (-1,1):
    stitch([(s*6,y-1,v) for x,y,v in seampath],length=13,r=1)
    ball('Bear ear',wool,s*98,5,56,41,26,46,32)
    ball('Ear centre',lining,s*102,24,54,28,11,31,32)
    cord('Soft rim',wool,[(s*(102+34*sin(a)),23,55-36*cos(a)) for a in (i*tau/18 for i in range(19))],9,14,4)
m.rig()
m.armature.animation_data.action.name='Briar • idle · run · cast · guard · hit · cheer'
for frame,label in [(1,'Idle'),(49,'Run'),(81,'Cast'),(105,'Guard'),(129,'Hit'),(153,'Cheer')]:
    m.scene.timeline_markers.new(label,frame=frame)
m.studio(1060,'--render' in sys.argv,beauty=(.57,1,.12),lights=RESCUE_LIGHTS)
