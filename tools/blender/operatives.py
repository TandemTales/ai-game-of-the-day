"""Signalbreak • the field team and the occupation patrol.
Run with -- nia (or sol / rook / ivo / patrol) [--render] [--study].
Build space is the Nia sheet. +Y faces the front camera, v grows downwards.
The tracks rest on frame 1. 1–49 idle, 49–73 walk, 73–97 work,
97–121 fire, 121–145 take cover, 145–161 stagger.
"""
from math import sin,cos,pi,sqrt,radians,exp
from mathutils import Vector
from pathlib import Path
import random
import bpy
import sys
sys.path.insert(0,str(Path(__file__).parent))
from atelier import Model, RESCUE_LIGHTS, color

kind=sys.argv[sys.argv.index('--')+1]
assert kind in ('nia','sol','rook','ivo','patrol')
m=Model(kind)
m.scene.frame_end=161
m.scene.view_settings.view_transform='Khronos PBR Neutral'
m.scene.view_settings.exposure=-.18
m.scene.world.color=(.58,.56,.58)
rng=random.Random(9316)
tau=pi*2
def cloth(name,hex,metal=.05,rough=.58,scale=45,relief=.53,edge=None):
    mat=m.material(name,hex,metal,rough)
    nodes,links=mat.node_tree.nodes,mat.node_tree.links
    noise=nodes.new('ShaderNodeTexNoise')
    noise.inputs['Scale'].default_value=scale
    noise.inputs['Roughness'].default_value=.63
    noise.inputs['Detail'].default_value=4
    bump=nodes.new('ShaderNodeBump')
    bump.inputs['Strength'].default_value=relief
    bump.inputs['Distance'].default_value=2.5
    links.new(noise.outputs['Fac'],bump.inputs['Height'])
    principled=nodes['Principled BSDF']
    links.new(bump.outputs['Normal'],principled.inputs['Normal'])
    tones=nodes.new('ShaderNodeValToRGB')
    tones.color_ramp.elements[0].color=tuple(c*.49 for c in color(hex)[:3])+(1,)
    tones.color_ramp.elements[0].position=.22
    tones.color_ramp.elements[1].color=tuple(min(1,c*1.36+.006) for c in color(hex)[:3])+(1,)
    tones.color_ramp.elements[1].position=.79
    links.new(noise.outputs['Fac'],tones.inputs[0])
    links.new(tones.outputs[0],principled.inputs['Base Color'])
    if edge:mat['lip']=list(color(edge)[:3])
    return mat

canvas=cloth('Indigo work twill','454457',.03,.68,56,.58,'63627b')
seam=cloth('Seam','222236',.03,.63,35)
heel=cloth('Hiking sole','4f3931',.15,.65,23,.53,'886244')
leather=cloth('Tanned hide','6b4738',.04,.46,31,.35,'b8854a')
hide=cloth('Oiled hide','4e3530',.08,.52,26,.52,'96583c')
thread=m.material('Topstitch','dfaf6d',.06,.66)
lace=cloth('Waxed cotton','bd7846',.11,.53,17)
iron=cloth('Gunmetal','383642',.48,.47,53,.36,'a5855d')
brass=cloth('Worn brass','cb863c',.64,.34,37,.41,'ecc877')
nickel=m.material('Nickel','a6a29a',.68,.32)
bronze=cloth('Aged bronze','79513a',.64,.41,26,.27,'bd8941')
copper=m.material('Windings','d77238',.69,.27)
coal=m.material('Powdercoat','181920',.23,.42)
ivory=cloth('Porcelain','f6e6c8',.15,.43,41,.32)
ice=m.material('Pilot light','92ebff',.13,.14,1.68)
aqua=m.material('Dial glass','3381ad',.29,.19,.35)
rose=m.material('Warning lamp','ff4130',.19,.22,1.85)
lens=m.material('Catchlight','fffbea',.01,.16,.94)
tints={
 'nia':('ef9d26','9b501e','1b3541','9a4a2f','271919'),
 'sol':('f1e7c9','289682','194848','be6b43','231923'),
 'rook':('6d9ec2','406084','182947','df976d','161d31'),
 'ivo':('d75f32','853126','272735','a45938','3e241d'),
 'patrol':('a02636','561e31','26202c','653735','231922')
}
primary,secondary,lining,tone,locks=tints[kind]
jacket=cloth('Uniform',primary,.065,.52,64,.48,'f1be77')
accent=cloth('Binding',secondary,.08,.5,41,.48)
scarf=cloth('Ribbing',lining,.025,.65,47,.66)
paint=cloth('Enamel',primary,.26,.34,35,.35,'e5b77f')
skin=m.material('Complexion',tone,.02,.54)
hair=m.material('Hair',locks,.02,.52)
pupil=m.material('Pupil','120e15',.06,.23)
white=m.material('Sclera','fff2dd',.03,.28)
iris=m.material('Iris','4a899e' if kind=='rook' else '955123',.06,.24)
lips=m.material('Lip','8b3e38' if kind!='nia' else '7d3229',.01,.45)
freckle=m.material('Freckles','62311e',.01,.72)
black=m.material('Brows','25181b',.04,.54)
heavy=kind=='ivo'
enemy=kind=='patrol'
unit_width=1.16 if heavy else 1.07 if enemy else .94 if kind=='rook' else 1
def p(x,y,v):return Vector((x,y,438-v))
def ball(label,mat,x,y,v,w,d,h,n=14):return m.gem(label,mat,p(x,y,v),(w,d,h),n)
def pin(label,mat,a,b,r,n=10):return m.spindle(label,mat,p(*a),p(*b),r,n)
def box(label,mat,x,y,v,w,d,h,r=0):return m.box(label,mat,p(x,y,v),(w,d,h),r)
def flow(pts,n=4):
    vs=[Vector(q) for q in pts]
    out=[]
    for i,(a,b) in enumerate(zip(vs,vs[1:])):
        l=(b-vs[max(0,i-1)])*.5
        r=(vs[min(i+2,len(vs)-1)]-a)*.5
        for j in range(n):
            t=j/n
            out.append(a.lerp(b,t*t*(3-2*t))+l*t*(1-t)**2-r*t*t*(1-t))
    return out+[vs[-1]]
def cord(label,mat,path,r=2.2,n=8,steps=3,depth=1,axis=(0,1,0)):
    pts=flow(path,steps)
    hoops=[]
    for i,a in enumerate(pts):
        b=pts[min(len(pts)-1,i+1)]
        q=pts[max(0,i-1)]
        tangent=(p(*b[:3])-p(*q[:3])).normalized()
        if not i:
            u=tangent.cross(Vector(axis))
            if u.length<.02:u=tangent.orthogonal()
        u=(u-tangent*u.dot(tangent)).normalized()
        v=tangent.cross(u)
        w=r if len(a)<4 else a.w
        hoops.append([p(*a[:3])+w*(cos(k)*u+sin(k)*v*depth) for k in (j*tau/n for j in range(n))])
    return m.loft(label,mat,hoops,smooth=True)
def stack(label,mat,rows,n=22,fold=0):
    hoops=[]
    for x,y,v,w,d in rows:
        points=[]
        for t in (j*tau/n for j in range(n)):
            q=fold*(.41*sin(t*5+v*.06)+.56*sin(t*7-v*.01)+.13*sin(t*9+v*.024))
            points.append(p(x+(w+q)*cos(t),y+(d+q)*sin(t),v+q*.51))
        hoops.append(points)
    return m.loft(label,mat,hoops,smooth=True)
def ring(label,mat,x,y,v,w,d,r):
    cord(label,mat,[(x+w*cos(t),y+d*sin(t),v) for t in [i*tau/20 for i in range(21)]],r,7,2,axis=(0,0,1))
def buckle(x,y,v,w,h,angle=0,mat=brass):
    a=radians(angle)
    def point(i,j):return (x+i*w*cos(a)-j*h*sin(a),y,v+j*h*cos(a)+i*w*sin(a))
    corners=[(-1,-.76),(-.75,-1),(.75,-1),(1,-.76),(1,.76),(.75,1),(-.75,1),(-1,.76),(-1,-.76)]
    cord('Buckle',mat,[point(*q) for q in corners],3.4,8,2)
    pin('Tongue',mat,point(0,-1),point(0,.27),2.1)
def badge(x,y,v,size,mat):
    for i in (-1,1):
        box('Insignia',mat,x,y,v,size*(.38 if i>0 else 1),5,size*(1 if i>0 else .38),1.5)
def pose(name,pivot,parent,keys):
    m.bone(name,p(*pivot),[(i,angle if isinstance(angle,tuple) else (angle,0,0),vec[0] if vec else (0,0,0))
                           for i,angle,*vec in keys],parent)

# Tucked utility trousers, articulated pads and field boots
pose('Pelvis',(0,0,443),'Root',[
    (1,0),(25,0,(0,0,3)),(49,0),
    (52,0,(0,0,-6)),(55,0,(0,0,-18)),(61,0,(0,0,3)),(67,0,(0,0,-18)),(73,0),
    (80,0,(0,0,-22)),(87,0,(0,0,-15)),(97,0),(105,0,(0,0,-9)),(111,0,(0,-3,-7)),
    (121,0),(130,0,(0,0,-84)),(137,0,(0,0,-84)),(145,0),(150,0,(0,-6,-9)),(161,0)])
u=unit_width
stack('Trousers',canvas,[(0,y,v,w*u,d) for y,v,w,d in [
    (0,386,66,59),(1,413,82,70),(0,460,99,81),(2,482,87,74),(6,497,47,43)]],24,1.4)
cord('Fly',seam,[(1,73,419),(3,82,456),(3,79,470),(2,63,486)],2.2)
for s in (-1,1):
    tag='.R' if s>0 else '.L'
    leg=s*(61*u)
    knee=s*(70*u)
    x=s*88*u
    pose('Thigh'+tag,(leg,0,447),'Pelvis',[
      (1,0),(49,0),(52,19*s),(55,28*s),(58,18*s),(61,0),(64,-19*s),(67,-28*s),(70,-18*s),(73,0),
      (81,22+s*10),(88,17+s*10),(97,0),(103,10+s*7),(113,11+s*7),
      (121,0),(130,45+s*3),(137,45+s*3),(145,0),(150,13),(161,0)])
    stack('Cargo pants',canvas,[(s*i*u,y,v,w*u,d) for i,y,v,w,d in [
      (55,1,439,42,54),(57,0,457,52,65),(62,-1,488,56,69),(68,1,535,56,62),
      (68,3,560,58,63),(66,5,574,54,61),(67,8,589,48,53),(69,9,610,47,52),
      (71,8,626,42,46)]],22,4)
    if kind!='sol':
        box('Side pouch',canvas,s*108*u,15,530,39,89,77,14)
        box('Flap',seam,s*110*u,14,510,42,91,26,7)
        for y in (-19,47):
            pin('Stud',brass,(s*126*u,y,511),(s*134*u,y,511),4)
        cord('Pocket welt',seam,[(s*i*u,y,v) for i,y,v in [(91,51,517),(94,54,547),(103,54,562),(118,53,563)]],2)
    pose('Shin'+tag,(knee,8,608),'Thigh'+tag,[
      (1,0),(49,0),(52,-37 if s>0 else -3),(55,-17 if s>0 else -6),(58,-3 if s>0 else -37),
      (61,-3 if s>0 else -54),(64,-3 if s>0 else -33),(67,-17 if s<0 else -6),(70,-37 if s>0 else -3),(73,0),
      (81,-42),(89,-34),(97,0),(105,-22),(113,-22),(121,0),(130,-77),(137,-77),
      (145,0),(150,-22),(161,0)])
    stack('Gaiters',canvas,[(s*i*u,y,v,w*u,d) for i,y,v,w,d in [
       (69,7,584,43,50),(70,8,601,51,55),(74,4,629,53,57),(77,3,643,49,56),
       (78,-1,650,56,62),(80,-3,664,60,66),(82,-2,680,57,61),(85,0,695,49,58),
       (86,0,706,44,51),(86,1,728,36,43)]],20,5)
    pin('Kneepad strap',hide,(knee,5,595),(knee,5,617),58*u,16)
    box('Patella surround',bronze,knee,63,609,78*u,32,75,24)
    box('Knee pad',iron,knee,75,609,72*u,24,67,22)
    for i in (-1,1):
        for j in (-1,1):ball('Press stud',brass,knee+24*i,85,609+j*22,3.4,2.7,3.4,9)
    pose('Boot'+tag,(x,0,776),'Shin'+tag,[
      (1,0),(49,0),(52,19),(55,-3-s*7),(61,0),(67,-3+s*7),(70,19),(73,0),
      (81,20-s*10),(89,18-s*10),(97,0),(105,12-s*7),(113,12-s*7),
      (121,0),(130,32-s*3),(137,32-s*3),(145,0),(151,9),(161,0)])
    stack('Ankle',hide,[(x,y,v,w,d) for y,v,w,d in [
       (0,702,43,50),(1,712,49,53),(2,735,44,50),(0,765,42,46),(2,783,44,48),
       (8,802,45,53),(11,826,44,59)]],20,3)
    ring('Boot cuff',leather,x,0,714,45,52,8)
    for lab,mat,rings in [
      ('Toe',leather,[(-51,815,34,19),(-39,808,44,30),(9,807,45,38),(51,806,49,38),
        (82,811,53,30),(111,818,53,27),(130,828,41,18),(136,832,27,12)]),
      ('Welt',lace,[(-55,837,34,3),(-41,836,46,6),(16,837,46,4),(87,837,55,5),(122,836,54,5),(139,837,34,4)]),
      ('Rubber sole',heel,[(-57,852,37,13),(-41,852,47,15),(12,852,46,14),(24,850,45,11),(51,849,53,9),
         (74,852,55,15),(105,852,55,16),(135,851,48,14),(140,851,31,13)])]:
        def arc(f,q):
            return (1 if f>=0 else -1)*(abs(f)**q)
        hoops=[]
        for y,v,w,h in rings:
            exponent=.49 if lab=='Toe' else .28
            hoops.append([p(x+s*y*.108+(w+4)*arc(cos(t),exponent),y,
                         v+h*arc(sin(t),exponent if sin(t)<0 else .29))
                       for t in (j*tau/30 for j in range(30))])
        m.loft(lab,mat,hoops,smooth=True)
    for y in [-38,-19,0,71,94,118]:
        for dx in (-1,1):box('Tread',heel,x+s*y*.13+24*dx,y,863,40,14,11,2)
    for i in range(5):
        v=724+i*14
        y=54+i*.7+max(0,i-2)*10
        for dx in (-1,1):
            ball('Eyelet',brass,x+s*y*.14+22*dx,y-10,v,5,5,5,8)
        j=1 if i%2 else -1
        cord('Laces',lace,[(x+s*y*.13-22*j,y-7,v),(x+s*y*.13,y+7,v+3),(x+s*y*.13+22*j,y-5,v+8)],3.3,6,3)
    cord('Toe piping',hide,[(x+s*12+52*cos(t),91,819-29*sin(t)) for t in (i*pi/9 for i in range(10))],2.5,6,2)

pose('Torso',(0,0,411),'Pelvis',[
    (1,0),(13,(1,-1,1),(0,1,4)),(25,(2,0,1),(0,0,6)),(37,(1,1,-1),(0,0,2)),(49,0),
    (55,(-9,2,-9)),(61,-6),(67,(-9,-2,9)),(73,0),
    (80,(-13,1,17)),(86,(-19,0,25)),(93,(-7,0,11)),(97,0),
    (104,(-4,3,17)),(108,(-4,2,19)),(111,(4,2,16)),(115,(-4,2,17)),(121,0),
    (130,(-18,3,12)),(137,(-18,3,12)),(145,0),(150,(11,-3,-17)),(154,-4),(161,0)])

# Work jacket and utility belt. Equipment follows the torso independently.
tunic=accent if kind=='rook' else scarf if enemy or heavy else jacket
stack('Undercoat',scarf,[(0,y,v,w*u,d) for y,v,w,d in [
  (5,213,59,57),(5,243,86,77),(8,273,90,82),(7,327,83,75),(2,366,75,67),
  (0,409,78,64),(0,421,77,63)]],24,2)
stack('Utility coat',tunic,[(0,y,v,w*u,d) for y,v,w,d in [
  (4,223,61,55),(5,234,86,68),(3,252,96,79),(5,280,96,88),(7,314,91,85),
  (4,334,85,82),(2,344,87,79),(0,354,82,77),(3,365,84,73),(3,375,82,72)]],28,3.5)
if kind=='nia':
    for s in [-1,1]:
        cord('Lapel',jacket,[(s*74,27,240,19),(s*48,68,246,21),(s*31,84,261,13),(s*19,99,281,4)],n=16,depth=.8)
        cord('Gold welt',accent,[(s*74,39,227),(s*44,82,237),(s*24,94,252),(s*19,103,282)],2.7)
ring('Hem',tunic,0,3,368,81*u,73,6)
if kind=='nia':
    stack('Placket',scarf,[(0,91,255,21,5),(0,94,291,20,8),(0,88,335,19,6),(0,75,372,23,8)])
for s in (-1,1):
    line=[(s*54,64,229),(s*33,86,246),(s*22,96,278),(s*20,98,305),(s*21,90,335),(s*23,80,373)]
    cord('Zipper lining',tunic if kind!='nia' else jacket,line,4.5)
    cord('Shoulder seam',accent,[(s*75*u,-6,241),(s*75*u,45,256),
        (s*70*u,69,284),(s*68*u,63,322),(s*66*u,53,360)],2.1)
cord('Zip',brass,[(0,74,229),(0,104,290),(0,98,324),(0,83,371),(0,72,392)],2.7,8)
buckle(0,106,256,5,8)
ball('Neck',skin,0,1,206,36,34,46)
if kind=='sol':
    stack('Long medic tunic',jacket,[(0,y,v,w,d) for y,v,w,d in [
      (0,396,78,65),(0,423,90,72),(0,476,109,86),(4,517,129,99),(8,554,139,105),(8,568,136,105)]],32,1.7)
    stack('Green hem',accent,[(0,5,515,131,102),(0,7,543,139,109)],32)
    cord('Front seam',jacket,[(8,87,413),(15,96,482),(14,107,510),(20,115,565)],3.6)
    for i in range(3):ball('Brass button',brass,20,91+6*i,433+26*i,8,8,8)
if enemy:
    for s in (-1,1):
        rings=[]
        for v,w,d,start,end in [(411,85,77,.08,3.12),(456,109,84,.17,3.11),
                      (525,135,92,.43,3.115),(616,155,128,.78,3.107),(691,171,139,1.02,3.026)]:
            points=[(s*w*sin(t),d*cos(t),v+min(1,(v-455)/150)*17*cos(t))
                 for t in [start+(end-start)*i/20 for i in range(21)]]
            verts=[p(x,y,z) for x,y,z in points]
            verts.extend([p(x*.95,y*.94,z+3) for x,y,z in reversed(points)])
            rings.append(verts)
        m.loft('Split tail',scarf,rings,smooth=True)
        cord('Edge',iron,[(r[0].x,r[0].y,438-r[0].z) for r in rings],3)
        cord('Hem',iron,[(r.x,r.y,438-r.z) for r in rings[-1][:21]],2)
if kind=='nia' or heavy or enemy:
    stack('Standing collar',scarf,[(0,-2,v,w,d) for v,w,d in [
        (244,47,49),(227,57,52),(212,61,56),(205,56,50),(203,48,44),(217,39,39)]],24,2.7)
    ring('Neck hem',scarf,0,-1,210,55,49,6)
if kind in ('sol','rook'):
    for i in range(3):
        line=[]
        for t in (j*tau/20 for j in range(21)):
            line.append((60*cos(t),10+65*sin(t),207+i*18+11*sin(t)+7*sin(2*t+2*i)))
        cord('Scarf',scarf,line,16,14,2,axis=(0,0,1))
    if kind=='sol':
        cord('Scarf tail',scarf,[(46,89,236),(46,106,268),(51,110,321)],29,14,5,.42)
        for i in range(6):
            pin('Knot',scarf,(30+i*9,110,312),(32+i*9,112,354+rng.random()*7),4)
if enemy or heavy:
    stack('Cuirass',paint,[(0,y,v,w*u,d) for y,v,w,d in [
      (36,243,62,51),(37,254,79,60),(41,281,87,72),(40,321,85,76),(34,350,76,74),(32,363,68,66)]],28)
    for s in (-1,1):
        for v in [259,346]:
            ball('Cap stud',brass,s*54*u,90,v,5,4,5)
    cord('Trim',accent,[(-66*u,62,354),(-43*u,98,350),(0,111,346),(43*u,98,350),(66*u,62,354)],5)
    if enemy:
        plate=box('Insignia',ivory,0,115,278,29,6,29,3)
        for pt in plate.data.vertices:
            x=pt.co.x;z=pt.co.z-(438-278)
            pt.co.x=(x+z)*.707;pt.co.z=438-278+(z-x)*.707
stack('Belt',hide,[(0,0,v,w*u,d) for v,w,d in [
    (387,86,72),(390,93,80),(417,94,80),(426,87,75)]],24)
for v in (391,422):ring('Binding',leather,0,0,v,91*u,79,3)
buckle(-13,83,407,24,19)
strapmat=coal if enemy else leather
for s in (-1,1):
    x=(96 if kind=='sol' else 90)*u*s
    box('Pouch',strapmat,x,38,443,63,58,74,9)
    box('Pouch flap',hide,x,67,431,61,14,39,7)
    box('Keeper',strapmat,x,76,444,18,6,42,4)
    ball('Popper',brass,x,80,449,6,4,6,10)
    box('Rear pouch',strapmat,s*76*u,-52,448,59,45,72,8)
    box('Rear flap',hide,s*76*u,-75,436,57,12,38,6)
    ball('Fastener',brass,s*76*u,-84,446,5,5,5,10)
    path=[(s*76*u,-74,406),(s*75*u,-60,310),(s*71*u,-44,257),(s*64*u,-16,235),(s*64*u,15,234),(s*68*u,45,247)]
    if enemy:path.extend([(s*71*u,67,284),(s*69*u,81,348),(s*77*u,46,398)])
    elif s<0:path.extend([(-45*u,99,272),(0,129 if heavy else 109,318),(44*u,107 if heavy else 92,371),(67*u,66,409)])
    else:path.extend([(s*75*u,54,271),(s*81*u,49,307)])
    cord('Harness',strapmat,path,15,10,4,.44,axis=(0,-1,0))
    if enemy:buckle(s*71*u,82,296,13,14)
if not enemy:buckle(-24*u,129 if heavy else 114,295,17,15,-38)
if kind=='nia' or heavy:
    for j in range(3):
        x=64+(j-1)*21
        mat=copper if heavy else (nickel,iron,accent)[j]
        pin('Fuse',mat,(x,86,409+j*4),(x,92,487+j*3),9,11)
        pin('Cap',brass,(x,92,481+j*3),(x,92,493+j*3),9,10)
    box('Fuse band',hide,64,100,451,77,12,21,3)

# Rear silhouettes: reels and radio, folded medic bag, bedroll or batteries.
pose('Pack',(0,-58,265),'Torso',[(1,0),(49,0),(55,-6),(61,-3),(67,-5),(73,0),
   (84,-9),(97,0),(110,2),(121,0),(130,-8),(137,-8),(145,0),(150,6),(161,0)])
if kind=='rook':
    box('Trail bag',leather,0,-81,469,117,38,69,10)
    box('Flap',hide,0,-100,457,111,19,41,9)
    buckle(0,-113,479,10,8)
    pin('Bedroll',jacket,(-90,-85,391),(90,-85,391),37,22)
    for s in (-1,1):
        pin('Wrap',leather,(s*39,-85,391),(s*54,-85,391),39,18)
        buckle(s*46,-126,397,7,8)
        cord('Roll end',accent,[(s*90,-85+(31-i*.57)*cos(i*.34),391+(31-i*.57)*sin(i*.34))
            for i in range(47)],3.5,7,2,axis=(1,0,0))
elif kind=='nia':
    box('Relay pack',canvas,0,-106,355,137,91,153,18)
    box('Lid',canvas,0,-148,311,114,23,67,10)
    for i in range(3):
        offset=i*10
        cord('Coiled cable',copper,[(62,-91,290+offset),(72+offset*.34,-114,304),
          (73+offset*.33,-133,346),(64+offset*.27,-150,365+offset),(31,-158,372+offset),
          (-29,-158,372+offset),(-65-offset*.3,-148,365+offset),(-73-offset*.3,-131,346),
          (-69-offset*.34,-102,311),(-58,-97,290+offset)],4.7,9,3)
    for s in (-1,1):
        box('Strap',leather,s*30,-162,377,17,14,98,5)
        buckle(s*30,-171,347,8,9)
        pin('Terminal',brass,(s*27,-112,251),(s*27,-112,281),9,12)
        pin('Insulator',bronze,(s*27,-112,262),(s*27,-112,276),13,14)
    pin('Whip antenna',bronze,(-73,-100,206),(-73,-100,325),4,10)
    ball('Antenna tip',brass,-73,-100,209,6,6,6,10)
    box('Antenna seat',leather,-69,-98,302,22,24,49,5)
else:
    med=kind=='sol'
    case=ivory if med else iron
    y=-136
    box('Life support',case,0,-108,335,155,92,204 if not enemy else 159,21)
    box('Case front',case,0,-153,294 if med else 308,140,20,112 if med else 92,12)
    for s in (-1,1):
        for v in [271,345]:
            ball('Rivet',brass,s*58,-162,v,4,4,4)
    if heavy or enemy:
        for i in range(3):
            box('Vent seat',coal,0,-166,285+i*23,98,9,19,4)
            box('Vent',rose if enemy else bronze,0,-172,285+i*23,78,9,10,4)
        pin('Insulator',brass,(0,-109,213 if not enemy else 231),(0,-109,266),24,18)
        for s in (-1,1):
            cord('Hose',coal,[(s*45,-104,263),(s*49,-99,209),(s*38,-83,181),(s*46,-52,144)],10)
    if med:
        badge(0,-166,292,64,accent)
        cord('Handle',leather,[(-38,-101,239),(-28,-101,214),(22,-101,214),(38,-101,239)],7)
        for s in (-1,1):
            box('Strap',leather,s*46,-163,378,14,8,109,4)
            buckle(s*46,-171,356,9,10)
    if med or heavy:
        for s in (-1,1):
            for a in ([0,1] if med else [0]):
                x=s*(92 if a else 21)
                y=-95 if a else -168
                v=358 if a else 387
                stack('Canister',accent if med else paint,[(x,y,v+j,r,r) for j,r in
                    [(-43,9),(-36,15),(-28,17),(31,17),(40,15),(43,8)]],14)
                pin('Valve',brass,(x,y,v-48),(x,y,v-40),7)
                for j in (-24,18):
                    pin('Sleeve',bronze,(x,y,v+j),(x,y,v+j+6),18,14)
                ball('Button',brass,x,y-18,v,4,4,4,8)

# Rolled sleeves. The forearm tracks carry the glove, cuff and held gear.
for s in (-1,1):
    tag='.R' if s>0 else '.L'
    stout=1.23 if heavy else 1.02 if kind!='rook' else .87
    fx=s*(1.105 if heavy else 1.055 if enemy else 1)
    def sleeve(pts):return [(i*fx,y,v,r*stout) for i,y,v,r in pts]
    tool_user=kind in ('nia','sol')
    shooting=s<0 if tool_user else s>0
    aim=[(104,(68,16*s,8*s)),(109,(70,15*s,7*s)),(112,(81,18*s,7*s)),(116,(68,16*s,8*s))] if shooting else [
      (104,(-12,-13*s,-7*s)),(109,(-10,-17*s,-8*s)),(112,(-15,-14*s,-7*s)),(116,(-9,-12*s,-5*s))]
    pose('Arm'+tag,(fx*98,0,265),'Torso',[
      (1,0),(25,(1*s,3*s,0)),(49,0),(55,(-28*s,8*s,0)),(61,(0,8*s,0)),(67,(28*s,8*s,0)),(73,0),
      (80,(55,8*s,22*s)),(85,(36,5*s,18*s)),(90,(51,9*s,24*s)),(97,0),
      *aim,(121,0),
      (130,(41,3*s,12*s)),(137,(41,3*s,12*s)),(145,0),(150,(-8,-16*s,0)),(161,0)])
    cord('Upper sleeve',tunic,sleeve([(84,0,248,22),(94,0,260,38),(114,0,285,46),(122,0,305,44),
        (129,0,313,42),(139,0,328,44),(147,0,346,37),(151,0,351,29)]),n=20,steps=3,depth=1.14)
    cord('Tailored seam',tunic,sleeve([(112,47,283,2.4),(129,49,309,2.6),(148,46,341,2.4)]),n=6)
    if kind=='nia':
        ball('Elbow',iron,fx*152,37,324,26,25,33)
        for v in (306,341):ball('Stud',brass,fx*154,59,v,3.6,3,3,9)
    if kind=='sol':
        pin('Green epaulette',accent,(fx*77,0,246),(fx*118,0,260),17,12)
        ball('Stud',brass,fx*100,11,239,7,6,6,9)
        pin('Patch',accent,(fx*137,32,298),(fx*152,48,298),29,20)
        pin('Patch',ivory,(fx*152,48,298),(fx*154,51,298),26,20)
        badge(fx*154,53,298,34,accent)
    if heavy or enemy:
        for i in [1,0]:
            x=fx*(132+i*23)
            v=251+i*35
            shell=[(x-fx*14,0,v-42,19,31),(x-fx*8,0,v-31,40,49),
                   (x-fx*2,0,v-13,51,60),(x,0,v+16,57,66),(x+fx*4,0,v+32,55,62)]
            stack('Pauldron',paint,[(a,b,c+(a-x)*s*.4,w,d) for a,b,c,w,d in shell])
            ring('Rolled edge',accent,x+fx*4,0,v+29,54,63,5)
            ball('Pauldron rivet',brass,x-36*s,44,v+23,5,5,5,11)
            if heavy and not i:
                for offset in (0,16):
                    cord('Chevron',ivory,[(x+s*dx,y,v+offset+dv) for dx,y,dv in
                       [(-27,57,2),(4,65,-11),(24,58,-5),(40,45,-3)]],5.4,8)
    pose('Elbow'+tag,(fx*148,0,343),'Arm'+tag,[
       (1,0),(25,3),(49,0),(55,11-s*7),(61,8),(67,11+s*7),(73,0),
       (80,21),(85,18),(90,22),(97,0),(104,25),(109,23),(112,12),(116,26),(121,0),
       (130,39),(137,39),(145,0),(150,14),(161,0)])
    cord('Forearm',skin,sleeve([(147,1,341,29),(162,2,373,34),(173,4,403,31),
        (195,8,438,23),(201,10,467,23)]),n=16,steps=3)
    cord('Fold',tunic,sleeve([(141,0,332,31),(145,1,343,38),(157,0,356,41),(157,1,364,40),
             (161,1,371,37),(166,1,383,38)]),n=18,steps=3,depth=1.09)
    for i in (0,1):
        x=151+i*13;v=350+i*27
        cord('Rolled cuff',tunic,sleeve([(x,2,v,39),(x+6,2,v+8,44),
            (x+11,2,v+18,44),(x+14,2,v+24,38)]),n=16,depth=1.14)
    cord('Glove',hide,sleeve([(193,9,434,24),(197,9,445,26),(201,11,464,25),
        (208,12,486,32),(211,13,501,32),(213,13,510,24)]),n=16,depth=1.1)
    cord('Wrist strap',leather,sleeve([(191,10,435,26),(193,10,438,28),(199,10,451,28),
        (200,10,454,25)]),n=16,depth=1.11)
    hand=fx*211
    for j in range(-1,2):
        ball('Stud',brass,hand+14*j,44,483-j*s*2,5,4,5,9)
    for j in range(4):
        x=hand+s*(j-1.5)*13
        pin('Fingerless',hide,(x,26,492),(x,27,514),8.2,10)
        if s<0:
            cord('Finger',skin,[(x,27,509,7),(x-3,26,526,7.3),(x-2,21,541-j*1.6,6.8),
                      (x+2,18,550-j*2,5.8),(x+4,17,553-j*2,2.5)],n=10)
        else:
            cord('Finger',skin,[(x,29,510,7),(x,29,518,7.5),(x,21,527,7),(x-s*2,10,530,5)],n=9)
    cord('Thumb',hide,[(hand-s*16,16,479,14),(hand-s*25,19,492,12),(hand-s*28,15,507,11)])
    cord('Thumb',skin,[(hand-s*28,15,505,11),(hand-s*29,12,520,9),(hand-s*28,5,524,6)])
    if s<0:
        if tool_user:
            # Folding shock projector sits snug against the outer glove.
            x=hand-28
            box('Housing',bronze,x,11,453,28,31,43,8)
            pose('Injector',(x,11,472),'Elbow.L',[(1,0),(97,0),
                 (104,0,(0,0,-48)),(109,0,(0,0,-51)),(112,0,(0,0,-28)),
                 (115,0,(0,0,-48)),(121,0),(161,0)])
            pin('Projector',iron,(x,11,439),(x,11,500),11,12)
            for v in (478,487,496):pin('Coil',copper,(x,11,v),(x,11,v+4),14,12)
            pin('Arc',ice,(x,11,500),(x,11,506),8,12)
        continue
    x=hand-10
    pose('Tool',(x,11,509),'Elbow.R',[
       (1,0),(25,-2),(49,0),(55,-6),(67,-9),(73,0),(81,-13),(86,12),(92,-11),(97,0),
       (105,-5),(109,-4),(112,6),(117,-4),(121,0),(130,-12),(137,-12),(145,0),(150,-11),(161,0)])
    if kind=='nia':
        pin('Handle',hide,(x,14,505),(x,13,602),17,12)
        for v in (527,544,561,578,595):
            ring('Grip',leather,x,13,v,16,16,2)
        box('Shank',nickel,x,13,630,27,18,88,6)
        box('Shank bevel',bronze,x,22,625,11,3,34,1.4)
        for side in (-1,1):
            cord('Spanner',nickel,[(x,14,651,17),(x+side*19,14,658,17),(x+side*26,14,674,12),
                (x+side*24,14,694,9),(x+side*17,14,704,4)],n=14,steps=3,depth=.66)
    if kind=='sol':
        cord('Leather case handle',leather,[(x-31,3,579),(x-24,3,530),(x,2,522),(x+24,3,530),(x+31,3,579)],8)
        box('Field bag',leather,x,4,633,111,78,110,14)
        box('Valise lid',hide,x,4,597,117,80,46,11)
        for side in (-1,1):
            dx=x+side*38
            box('Strap',leather,dx,41,630,16,11,108,4)
            buckle(dx,51,618,9,10)
            box('Corner',brass,dx,44,676,25,8,18,4)
    if kind=='rook':
        pin('Carbine',iron,(x,10,493),(x,10,779),14,15)
        box('Receiver',bronze,x,10,564,37,54,91,6)
        for v in (621,660,699):
            box('Vent',coal,x,23,v,8,4,27,2)
        pin('Muzzle',brass,(x,10,744),(x,10,758),16,12)
        pin('Scope',bronze,(x,-9,579),(x,59,579),24,15)
        pin('Rim',brass,(x,56,579),(x,65,579),26,15)
        ball('Lens',aqua,x,65,579,20,8,20)
        ball('Reflection',ice,x+5,72,574,11,3,10)
    if heavy or enemy:
        pin('Handhold',iron,(x,10,493),(x,10,561),15)
        box('Frame',iron,x,8,607,90 if heavy else 58,71,143 if heavy else 105,11)
        if heavy:
            for j in range(5):pin('Cell',copper,(x,42,576+j*17),(x,42,589+j*17),24,13)
            for v in (556,668):
                box('Manifold',iron,x,14,v,91,97,33,8)
            for dx,y in [(0,38),(-24,0),(24,0)]:
                pin('Muzzle',iron,(x+dx,y,678),(x+dx,y,742),15,13)
                pin('Lip',bronze,(x+dx,y,733),(x+dx,y,747),16,12)
                pin('Bore',coal,(x+dx,y,745),(x+dx,y,750),9,12)
        else:
            box('Emitter',rose,x,45,606,12,6,54,3)
            pin('Muzzle',coal,(x,11,647),(x,11,674),18)

# Scout's short weather cape. Its cut is deeper at the back and each side
# flares above the elbows. The rolled map sits clear of the lower edge.
if kind=='rook':
    pose('Cape',(0,0,223),'Torso',[(1,0),(25,-2),(49,0),(55,-7),(61,-3),(67,-8),
        (73,0),(84,-6),(97,0),(110,-5),(121,0),(130,-7),(137,-6),(145,0),(151,-12),(161,0)])
    def cape(t,q):
        a=abs(sin(t))
        height=105+55*max(0,-cos(t))**5+19*a+18*cos(6*t)*a**2+25*exp(-((t-.59)/.19)**2)
        if cos(t)>.7:height-=38*(cos(t)-.7)*3
        return ((82+101*q)*sin(t),4+(72+54*q)*cos(t),211+height*q)
    tubes=[]
    for j in range(12):
        row=[]
        for i in range(60):
            a=tau*i/60
            x,y,v=cape(a,j/11)
            row.append(p(x,y,v))
        tubes.append(row)
    m.loft('Cape',scarf,tubes,smooth=True)
    cord('Cape trim',jacket,[cape(i*tau/60,1) for i in range(61)],5,8,2,axis=(0,0,1))
    for s in (-1,1):
        cord('Mantle',jacket,[(s*59,0,216,15),(s*93,0,226,20),(s*128,5,259,9)],n=14,depth=2.9)
        ball('Stud',brass,s*86,56,223,6,6,6,10)
        x=23*s
        cord('Lanyard',leather,[(75*s,33,211),(38*s,90,243),(x,111,284)],6,9)
        pin('Binoculars',iron,(x,120,271),(x,151,343),17)
        for v,y,r in [(289,128,18),(331,146,22),(340,150,22)]:
            pin('Ferrule',nickel,(x,y,v-4),(x,y+1,v+3),r)
    pin('Bridge',bronze,(-24,123,302),(24,123,302),8)
    for s in (-1,1):
        for i in range(3):
            cord('Wing',nickel,[(-86,113,276+i*4,3),(-86+s*(20-i*4),112,266+i*6,3),
                 (-86+s*(38-i*7),99,252+i*11,.7)])
    ball('Wing pin',brass,-86,90,274,7,6,12)

pose('Head',(0,0,204),'Torso',[
    (1,0),(12,(-2,2,4)),(25,(-3,-1,9)),(36,(-1,-2,-2)),(49,0),
    (55,(4,0,7)),(61,4),(67,(4,0,-6)),(73,0),(80,(11,0,-13)),(86,(13,0,-22)),(97,0),
    (104,(-2,-3,-17)),(111,(3,-1,-15)),(121,0),(130,(11,0,-13)),(137,(13,0,-11)),(145,0),
    (150,(14,4,9)),(155,(-4,0,2)),(161,0)])

def face():
    # Round cheeks give way to cut eye sockets, an arched brow and a slim jaw.
    delta=-14 if heavy or kind=='rook' else -3 if kind=='sol' else 0
    scale=1.045 if heavy else .98 if kind=='rook' else 1.
    def shift(v):return v+delta
    profile=flow([(6,63,30,36),(9,73,49,54),(10,87,61,69),(11,107,65,77),
        (12,133,62,75),(16,150,60,72),(19,163,58,72),(22,176,54,68),
        (24,188,47,64),(27,198,34,57),(33,206,22,41),(37,209,9,20)],3)
    def offset(x,v):
        cheek=exp(-((v-157)/14)**2-((abs(x)-37)/21)**2)
        socket=exp(-((v-139)/12)**2-((abs(x)-32)/18)**2)
        return 4.2*cheek-6*socket
    def y_at(x,v):
        i=next((i for i,a in enumerate(profile) if a[1]>=v),len(profile)-1)
        a,b=profile[i-1],profile[i]
        cy,_,w,d=a.lerp(b,(v-a[1])/(b[1]-a[1]))
        return cy+d*sqrt(max(0,1-(x/(w*scale))**2))+offset(x,v)
    hoops=[]
    for y,v,w,d in profile:
        row=[]
        for t in [i*tau/56 for i in range(56)]:
            x=w*scale*sin(t)
            row.append(p(x,y+d*cos(t)+offset(x,v)*max(0,cos(t)),shift(v)))
        hoops.append(row)
    m.loft('Portrait',skin,hoops,smooth=True)
    def onface(label,mat,path,raise_y=1.4):
        cord(label,mat,[(x,y_at(x,v)+raise_y,shift(v),radius) for x,v,radius in path],n=9,steps=4)
    for s in (-1,1):
        x=65*s
        ball('Ear',skin,x,4,shift(149),15,15,22,15)
        ball('Concha',lips,x+s*4,17,shift(148),7,4,12,13)
        cord('Ear rim',skin,[(s*i,19,shift(v)) for i,v in [(64,164),(74,155),(73,138),(67,132),(61,135)]],3.2)
        # Almond shaped eye insert, with upper lid in relief.
        ix=31*s
        z=140
        def eye_pos(xx,v,raise_y=0):
            x=ix+xx*s
            depth=1.8+6*max(0,1-(xx/18)**2-((v-141)/12)**2)
            return (x,y_at(x,v)+depth+raise_y,shift(v))
        rows=[]
        for i in range(15):
            q=i/7-1
            hh=sqrt(max(.01,1-q*q))
            center=140-q*4
            rows.extend([p(*eye_pos(q*18,center+hh*(j-4)*2.43)) for j in range(9)])
        m.mesh('Sclera',white,rows,[(i,i+1,i+10,i+9) for i in range(126) if i%9!=8],smooth=True)
        cord('Upper lash',black,[(*eye_pos(a,v,2.5),r) for a,v,r in [
          (-18,144,.86),(-10,135,2.6),(-1,130,3.7),(11,130,3.23),(18,134,2.3),(25,127,.5)]],n=9,steps=4)
        cord('Lower lid',lips,[(*eye_pos(a,v,.4),r) for a,v,r in [
          (-17,145,.9),(-4,150,1.11),(7,147,.96),(16,141,.53)]],n=7)
        ox=30*s
        yy=y_at(ox,140)
        ball('Iris',iris,ox,yy+7,shift(140),10.2,6.4,10.5,18)
        ball('Pupil',pupil,ox+s,yy+11.1,shift(139),5.12,3.55,7,16)
        ball('Gleam',lens,ox+2.7,yy+14.3,shift(136),1.95,1.5,1.95,10)
        if kind=='sol':
            points=[(s*(30+22*cos(t)),91-7*cos(t),shift(141+20*sin(t))) for t in (j*tau/22 for j in range(23))]
            cord('Glasses',iron,points,2.6,8,2)
            cord('Temple',iron,[(s*52,84,shift(137)),(s*63,49,shift(135)),(s*65,10,shift(137))],2.8)
            ball('Temple stud',brass,s*54,83,shift(137),4,4,4)
        onface('Brow',black,[(s*a,v,r*(1.3 if heavy else 1)) for a,v,r in
            [(10,124,4),(22,119,5.5),(38,110,6.2),(46,110,4.5),(54,117,1.55)]],4)
        if not heavy:
            for j in range(6):
                x=s*(23+rng.random()*25);v=153+11*rng.random()
                ball('Freckles',freckle,x,y_at(x,v)+.3,shift(v),1,1,1,7)
    if kind=='sol':
        cord('Bridge',iron,[(-10,94,shift(141)),(0,99,shift(137)),(10,94,shift(141))],2.6)
    stack('Nose',skin,[(0,y,shift(v),w,d) for y,v,w,d in [
      (80,130,4,4),(83,143,5,6),(88,153,8,8),(90,159,13,10),(91,163,12,9),(89,166,5,6)]],18)
    for s in (-1,1):
        ball('Nostril',freckle,s*7,98,shift(163),3.5,1.4,1.4,11)
    onface('Lip',lips,[(-19,181,1),(-7,180,3.4),(0,181,3.3),(7,180,3.6),(18,181,1)])
    onface('Lower lip',skin,[(-17,182,1),(0,186,4),(15,183,2)],3)
    onface('Mouth',black,[(-26,176,.25),(-20,179,1.4),(0,182,1.5),(19,179,1.4),(23,177,.31)],4.3)
    ball('Hairline',hair,0,-15,shift(116),68,58,58,27)
    for s in (-1,1):
        for i in range(4):
            cord('Lock',hair,[(s*(29+4*i),7,shift(78),17),(s*(54+i),21-13*i,shift(92),15),
                (s*60,30-14*i,shift(117),13),(s*60,23-11*i,shift(141),3)],n=11)
if not enemy:face()

def browplate(label,mat,rows,tilt=0,n=48):
    rings=[]
    for v,w,d in rows:
        rings.append([p(w*cos(t),d*sin(t),v-tilt*sin(t)*d/108) for t in (j*tau/n for j in range(n))])
    m.loft(label,mat,rings,smooth=True)

def safety_stripe(rows,tilt):
    # Follow the curvature at both edges of the shell.
    hoops=[]
    def point(x,i,side,dh):
        v,w,d=rows[i]
        y=side*d*sqrt(max(0,1-(x/w)**2))
        return p(x,y*(1+dh/90),v-tilt*y/108-max(.22,1-v/92)*dh)
    for i,side in [(i,-1) for i in range(6,0,-1)]+[(i,1) for i in range(1,7)]:
        hoops.append([point(x,i,side,dh) for dh in [-1,2] for x in ([-14,-7,0,7,14] if dh==2 else [14,7,0,-7,-14])])
    m.loft('Center stripe',ivory,hoops,smooth=True)

def lens_stack(x,y,v,w,mat,cover):
    for a,b,r,c in [(-5,24,1,hide),(0,3,1.04,bronze),(2,25,.95,mat),
                      (22,29,.99,brass),(28,32,.87,bronze),(29,32,.75,iron)]:
        pin('Casing',c,(x,y+a,v),(x,y+b,v),w*r,32)
    ball('Optic',cover,x,y+32,v,w*.65,5,w*.65,27)
    ball('Reflected light',lens,x+w*.23,y+36,v-w*.22,w*.16,1.6,w*.12)
    for t in [i*tau/4 for i in range(4)]:
        pin('Tab',brass,(x+w*.94*cos(t),y+17,v+w*.94*sin(t)),
            (x+w*.94*cos(t),y+28,v+w*.94*sin(t)),4)
def rivets(v,rx,ry,tilt=0,start=0):
    for i in range(14):
        t=(i+start)*tau/14
        ball('Rivet',brass,rx*cos(t),ry*sin(t),v-tilt*sin(t),4,4,4,9)

def cap_band(v,w,d,tilt):
    browplate('Headband',hide,[(v-11,w-3,d-3),(v-9,w,d),(v-6,w+1,d+1),
        (v+8,w+1,d+1),(v+10,w-1,d-1),(v+11,w-3,d-3)],tilt)
    for off in [-7,7]:
        cord('Welt',leather,[(w*cos(t),d*sin(t),v+off-tilt*sin(t)) for t in
                             [j*tau/28 for j in range(29)]],1.7)
    rivets(v,w+1,d+1,tilt,.5)

if kind=='nia':
    # Cast shell with an inset ivory safety stripe and an articulated cage.
    brim=[(12,15,25),(16,34,44),(24,53,66),(37,67,80),(54,75,87),
        (74,81,92),(93,84,95),(102,88,99),(108,94,108),(113,96,112),
        (117,94,110),(118,89,106),(114,85,101),(104,74,91),(98,70,85)]
    browplate('Hard hat',paint,brim,18)
    cord('Rolled brim',jacket,[(96*cos(t),112*sin(t),114-18*sin(t))
        for t in [j*tau/32 for j in range(33)]],3.3,8,2)
    safety_stripe(brim,18)
    for s in (-1,1):
        cord('Pressed ridge',accent,[(s*x,y,v) for x,y,v in [
          (53,73,71),(49,70,46),(45,57,25),(43,41,22),(37,7,22),
          (42,-26,33),(50,-46,43),(55,-62,74),(55,-63,90)]],2.5)
        for i in range(2):ball('Fastener',bronze,s*(27+30*i),-89+21*i,84+5*i,4.5,4,4.5)
    cap_band(85,86,97,16)
    lens_stack(0,87,49,36,bronze,ice)
    for i in (-1,1):
        cord('Cage',bronze,[(i*37,114,49),(i*31,123,49),(i*22,127,49),
                   (0,128,49)],3.2,8)
        cord('Cage',bronze,[(0,114,49+i*37),(0,123,49+i*31),(0,127,49+i*22),
                   (0,128,49)],3.2,8)
    curls=cloth('Ringlets','33202a',.04,.56,19,.9)
    ball('Ponytail',curls,0,-111,114,68,68,75,21)
    # Golden-angle distribution of tight coiled tufts, each with a raised spiral.
    for i in range(72):
        f=2*(i+.5)/72-1
        t=2.399963*i
        a=sqrt(1-f*f)
        x=63*a*cos(t)
        y=-118+60*a*sin(t)
        v=115+70*f
        r=rng.uniform(13,21)
        ball('Curl',hair if i%3==1 else curls,x,y,v,r,r,r*1.16,11)
        orient=Vector((x,y+118,v-115)).normalized()
        b=orient.orthogonal().normalized();c=orient.cross(b)
        path=[]
        for k in range(13):
            j=k*tau/9;radius=r*(1-k*.058)
            q=b*cos(j)*radius+c*sin(j)*radius+orient*sqrt(max(0,r*r-radius**2))
            path.append((x+q.x,y+q.y,v+q.z,5.8-.22*k))
        cord('Ringlet',hair,path,n=6,steps=2)
    for s in (-1,1):
        cord('Temple curl',hair,[(s*x,y,v,r) for x,y,v,r in [
            (64,31,82,12),(69,49,104,11),(62,59,120,10),(67,63,130,9),
            (71,60,143,9),(64,60,154,8),(63,60,163,7),(71,60,172,5),
            (70,67,182,3),(65,70,190,.3)]],n=12,steps=5)
        for k in range(2):
            cord('Kink',curls,[(s*(q+4*k),y+7,v+3*k,r) for q,y,v,r in [
                (61,58,118,2),(65,63,129,3),(70,60,143,2.4),(62,60,155,2.3),
                (62,60,164,2),(70,60,171,.4)]],n=7)


if kind=='sol':
    # Braided piped cap, worn at an angle.
    def cap(t,w,d,v,k):
        return (w*1.05*sin(t)+k,d*1.19*cos(t)-6,v+12*sin(t)-7*cos(t))
    bowls=[]
    for w,d,v,k in [(28,26,19,-7),(48,44,24,-8),(67,61,37,-8),
                     (78,71,54,-7),(80,76,66,-4),(79,79,85,-1),
                     (78,80,94,0),(74,77,98,0),(68,70,95,0)]:
        bowls.append([p(*cap(a,w,d,v,k)) for a in (j*tau/40 for j in range(40))])
    m.loft('Forage cap',accent,bowls,smooth=True)
    cord('Piped crown',ivory,[cap(a,62,55,30,-8) for a in (j*tau/25 for j in range(26))],4.2)
    for s in (-1,1):
        cord('Braid',ivory,[cap(s*t,w,d,v,k) for t,w,d,v,k in [
            (0,68,60,32,-7),(.5,76,68,47,-7),(1.3,79,74,58,-7),(1.7,80,78,63,-4),
            (2.3,81,79,66,-4),(2.8,81,81,71,-2),(3.2,79,82,80,-1)]],4.6)
    pin('Cap mark',bronze,(0,48,36),(0,70,36),24,22)
    pin('Cap mark',ivory,(0,70,36),(0,75,36),21,22)
    badge(0,76,36,29,accent)
    for i in range(4):
        cord('Forelock',hair,[(-51,36,99,10),(-36,68,75+i*3,14-i*.64),
            (-5,86,65+i*6,13-i),(23,89,82+i*7,15-i*2),
            (62,71,92+i*5,10-i*2),(81,44,79+i*8,.4)],n=13,steps=6)
        cord('Temple tuck',hair,[(-48,28,68,13),(-61,42,87,12),(-74,26,104,9),(-70,12,127,3)],n=11)
        for s in (-1,1):
            cord('Tapered lock',hair,[(s*12,-59,88,17),(s*(17+13*i),-58+10*i,112,19),
                (s*(9+12*i),-54+7*i,152,17),(s*(1+11*i),-32+7*i,183,3)],n=11)
if kind=='rook':
    # Sculpted open hood swept into a point at the back.
    hood=cloth('Stormcloth','313b59',.055,.63,34,.7)
    lining=m.material('Silver lock','eee3da',.09,.38)
    rim=[(0,110,24),(23,108,27),(55,100,38),(81,96,65),(97,91,118),
        (107,87,148),(104,84,159),(77,79,187),(38,75,212),(0,71,235)]
    rim+= [(-x,y,v) for x,y,v in rim[-2:0:-1]]
    seamloops=[]
    for w,y,h,delta in [(1,0,1,0),(1,-16,1,-3),(.991,-40,1.05,-9),
             (.98,-71,1.129,-15),(.944,-115,1.126,-16),(.96,-141,1.035,-18),
             (.923,-167,1,-17),(.833,-183,.88,-21),(.706,-200,.78,-26),
             (.52,-214,.52,-39),(.34,-225,.33,-43),(.065,-238,.07,-46)]:
        seamloops.append([(x*w,yy+y,120+(v-120)*h+delta) for x,yy,v in rim])
    loops=[[p(*q) for q in flow(row+[row[0]],3)[:-1]] for row in seamloops]
    # The open face has both dark lining and an outer shell.
    inside=[[p(*q) for q in flow([(x*.947,y-3,120+(v-120)*.944) for x,y,v in row+[row[0]]],3)[:-1]] for row in seamloops[:9]]
    m.loft('Hood',hood,list(reversed(inside))+loops,smooth=True)
    cord('Hood hem',jacket,rim+[rim[0]],6,11,5)
    cord('Welt',scarf,seamloops[1]+[seamloops[1][0]],5.2,10,4)
    for s in (-1,1):
        for a in [1,6]:
            cord('Hood seam',accent,[(x*s,y,v) for x,y,v in [row[a] for row in seamloops[:-1]]],2.6)
        cord('Bangs',hair,[(0,39,62,17),(s*42,69,62,16),
            (s*53,69,93,16),(s*61,48,126,4)],n=13,steps=6)
    for i in range(5):
        cord('Forelock',hair,[(-22,56,41+i*6,11),(-22+i*6,82,51+i*3,12),
          (-18+i*11,88,73,13),(-8+i*13,79,93,.8)],n=13,steps=5)
    for i in range(3):
        cord('Flash',lining,[(-22,91,39+i*3,6),(-8,101,51+i*7,7),
             (27,116,66+i*5,8),(51,111,64+i*10,6),(68-14*i,107,53+i*22,.7)],n=11,steps=5)
    for i in range(3):
        cord('Veil',scarf,[(-70,20,157+i*9,16),
             (-52,75,154+16*i,16),(-23,94,151+20*i,15),(0,101,149+i*26,16),
             (44,82,154+17*i,15),(70,20,157+i*10,14)],n=13,steps=5)



def goggles(label,mat,y,z,width,height,depth,notch):
    hoops=[]
    # Thermoformed one piece visor. Each edge rolls into the gasket.
    for dy,q in [(-depth,.936),(-depth+5,1),(0,1),(3,.951)]:
        corners=[(-1,-.6),(-.93,-.91),(-.77,-1),(-.32,-1.06),(.32,-1.06),
                 (.77,-1),(.93,-.91),(1,-.6),(1,.59),(.94,.88),(.83,.98),
                 (.3,.77),(.17,.59-notch*.22),(.075,.59-notch*.66),(0,.55-notch*.7),
                 (-.075,.59-notch*.66),(-.17,.59-notch*.22),(-.3,.77),(-.83,.98),(-.94,.88),(-1,.59)]
        hoops.append([p(x*q*width,y+dy-x*x*14,z+v*q*height) for x,v in corners])
    m.loft(label,mat,hoops,smooth=True)
if enemy or heavy:
    shell=iron if heavy else paint
    if heavy:
        rows=[(14,17,25),(16,38,45),(24,62,66),(43,74,81),(62,80,89),
          (93,84,94),(109,88,96),(116,93,104),(121,92,103),(122,86,96),(115,79,91)]
    else:
        rows=[(17,18,25),(20,31,43),(28,55,68),(41,66,78),(51,70,83),
             (69,76,87),(81,80,91),(96,92,97),(116,105,107),(122,104,106),(124,99,101),(115,88,95)]
    browplate('Helmet',shell,rows,21)
    cord('Helmet edge',shell,[(rows[-3][1]*cos(t),rows[-3][2]*sin(t),rows[-3][0]-21*sin(t))
                              for t in [i*tau/32 for i in range(33)]],3.7)
    if heavy:
        cap_band(78,85,95,18)
    else:
        browplate('Brow',accent,[(72,78,89),(76,81,91),(81,81,92),(86,83,93)],21)
        rivets(78,81,91,21)
    safety_stripe(rows,21)
    for s in (-1,1):
        for w,w2,r,c in [(59,81,35,coal),(78,86,27,bronze),(85,91,23,iron),(90,94,14,brass)]:
            pin('Earcup',c,(s*w,7,136),(s*w2,7,136),r,20)
        pin('Helmet stud',brass,(78*s,8,78),(89*s,8,78),11,14)
        ball('Press stud',brass,87*s,11,76,4,4,4,8)
if heavy:
    goggles('Mount',hide,113,59,76,35,41,1.05)
    goggles('Flight goggles',brass,118,57,73,32,19,1.04)
    goggles('Gasket',bronze,122,56,67,26,15,1.16)
    honey=m.material('Polarized lens','ad6d35',.47,.22)
    goggles('Glass',honey,126,55,61,21,12,1.28)
    stubble=cloth('Whiskers','432520',.055,.65,27,.73)
    ball('Beard',stubble,0,35,181,74,66,41,25)
    for s in (-1,1):
        cord('Sideburn',hair,[(s*58,19,107,20),(s*58,36,138,18),
            (s*55,45,163,21),(s*47,48,180,23),(s*28,72,198,19)],n=14)
        for i in range(7):
            x=i*9
            y=97-i*i*.95
            v=217-i*i*.62
            cord('Whiskers',stubble if i%2 else hair,[(s*(x+6),y,174-3*i,9),(s*(x+8),y+3,185-i*2,12),
                   (s*x,y-1,v-13,12),(s*(x-5),y-11,v,3)],n=10,steps=4)
            cord('Combed curl',hair,[(s*(x+6),y+13,181-4*i,2),
                   (s*(x+4),y+13,198-i*4,3.3),(s*(x-3),y-2,v-3,.4)],n=7)
        for i in range(3):
            cord('Moustache',black if i==1 else hair,[(s*2,106,157+i*4,9),
                (s*16,109,153+i*5,12),(s*42,102,161+i*5,10),
                (s*59,91,159+i*4,6),(s*71,73,143+i*2,.8)],n=11,steps=5)
        for i in range(5):
            cord('Wave',hair,[(s*i*11,-47,112,15),(s*i*12,-62,120,19),
                 (s*(i*11+3),-55,143,18),(s*i*9,-36,169,7)],n=10)
if enemy:
    stack('Mask',coal,[(0,y,v,w,d) for y,v,w,d in [
        (-5,58,47,63),(1,86,72,83),(4,115,78,86),(6,163,74,90),
        (11,190,64,81),(19,209,47,67),(27,218,29,56)]],27,2)
    goggles('Seal',iron,98,120,67,20,28,.03)
    goggles('Shadow',coal,103,120,60,16,21,.03)
    goggles('Aperture',rose,108,121,54,12,17,.02)
    box('Respirator',iron,0,93,175,52,32,73,19)
    box('Grille',coal,0,108,175,38,8,61,15)
    for j in range(-2,3):
        box('Louvre',iron,0,112,177+j*11,31-abs(j)*2,6,5,2)
    for s in (-1,1):
        def end(i,dx=0,dz=0):
            return ((s*(48+i*.72+dx*.7),67+i*.7-dx*.72,175+dz))
        for a,b,r,c in [(-18,7,35,coal),(6,15,30,iron),(14,22,26,nickel),(21,25,22,bronze),(24,26,18,coal)]:
            pin('Filter',c,end(a),end(b),r,22)
        for i in range(-3,4):
            h=sqrt(18**2-(i*5)**2)
            pin('Screen',nickel,end(27,-h,i*5),end(27,h,i*5),1.1,6)
            pin('Screen',nickel,end(27,i*5,-h),end(27,i*5,h),1.1,6)
        for i in (148,201):ball('Rivet',brass,s*32,91,i,3.5,3.5,3.5,9)
        cord('Collar',scarf,[(s*5,90,245,17),(s*61,49,220,18),
             (s*74,-12,198,18),(s*57,-68,192,16),(0,-92,195,15)],n=13)


# Follow each knee with the corresponding hem. The center of the coat
# blends both influences, leaving the belt and pockets on the torso.
for obj in m.parts:
    if obj.name.split('.')[0] not in ('Long medic tunic','Green hem','Front seam','Split tail','Edge','Hem'):continue
    if min(438-v.co.z for v in obj.data.vertices)<386:continue
    if kind not in ('sol','patrol'):continue
    groups=[obj.vertex_groups.new(name='Thigh'+s) for s in ('.R','.L')]
    for v in obj.data.vertices:
        t=max(0,min(1,(438-v.co.z-451)/88))
        q=max(0,min(1,v.co.x/73+.5))
        obj.vertex_groups[0].add([v.index],1-t,'REPLACE')
        for group,weight in zip(groups,(q,1-q)):
            if weight*t>0:group.add([v.index],weight*t,'REPLACE')

m.rig()
def plant_steps():
    arm=m.armature
    hips=arm.pose.bones['Pelvis']
    sole={}
    for s in ('.L','.R'):
        name='Boot'+s
        inv=arm.data.bones[name].matrix_local.inverted()
        sole[name]=[inv @ v.co for obj in m.parts if obj.name.startswith('Tread') and obj.vertex_groups[0].name==name for v in obj.data.vertices]
    keys=[]
    for f in list(range(1,161,3))+[161]:
        m.scene.frame_set(f)
        low=min((arm.pose.bones[n].matrix @ v).z for n in sole for v in sole[n])
        keys.append((f,hips.location.z-low-430.5))
    for f,z in keys:
        hips.location.z=z
        hips.keyframe_insert('location',frame=f,index=2)
    m.scene.frame_set(1)
plant_steps()
m.armature.animation_data.action.name=kind.title()+' • signal and evasion'
for frame,desc in [(1,'Idle'),(49,'Stride'),(73,'Interact'),(97,'Shoot'),(121,'Cover'),(145,'Stagger'),(161,'Ready')]:
    m.scene.timeline_markers.new(desc,frame=frame)
m.studio(1070,'--render' in sys.argv,beauty=(.52,1,.15),lights=RESCUE_LIGHTS)
if '--study' not in sys.argv:
    m.export('signalbreak/assets/models',bake_ao=41,frame_step=3)
