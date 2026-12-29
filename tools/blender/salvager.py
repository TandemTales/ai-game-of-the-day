"""Stormhook • pressure suit, reeled cable and a wind-driven split coat.
The coordinates use the 1774x887 turnaround, centred at (290,435) from
the front. The +X arm carries the winch and faces the gameplay camera.
"""
import sys
from pathlib import Path
from math import sin,cos,pi,radians
import bpy
from mathutils import Vector
sys.path.insert(0,str(Path(__file__).parent))
from atelier import Model, RESCUE_LIGHTS, BUILD, ROOT

m=Model('salvager')
turn=pi*2
cloth=m.material('Waxed indigo','292949',.07,.43)
fold=m.material('Bias tape','44466a',.13,.37)
ink=m.material('Shadows','12152b',.1,.51)
brass=m.material('Antique brass','d19a53',.69,.36)
gold=m.material('Gold leaf','ffcb70',.65,.29)
bronze=m.material('Bronze','965323',.68,.4)
copper=m.material('Winch cable','cf612f',.67,.34)
leather=m.material('Leather','512d27',.06,.51)
boot=m.material('Oilskin','342632',.18,.42)
sole=m.material('Rubber','201a23',.07,.68)
pants=m.material('Ducked wool','23474a',.05,.64)
gloves=m.material('Vermilion','c64525',.07,.43)
stitch=m.material('Glove seam','842715',.09,.42)
scarf=m.material('Saffron','ffae00',.09,.43,.31)
light=m.material('Fringe','ffe070',.1,.38)
lens=m.material('Lens','00bfda',.61,.18,1.12)
lens.node_tree.nodes['Principled BSDF'].inputs['Specular IOR Level'].default_value=.045
shine=m.material('Caustic','8dfcff',.27,.1,3.1)
for mat,scale,strength in [(cloth,52,.36),(leather,27,.29),(pants,37,.27),(scarf,43,.16),
                            (boot,49,.26),(gloves,41,.24),(brass,29,.24)]:
    # Rain beads sit above the coarse weave in the studio renders.
    nodes=mat.node_tree.nodes
    links=mat.node_tree.links
    bsdf=nodes['Principled BSDF']
    coord=nodes.new('ShaderNodeTexCoord')
    noise=nodes.new('ShaderNodeTexNoise')
    noise.inputs['Scale'].default_value=scale
    noise.inputs['Detail'].default_value=3.0
    noise.inputs['Roughness'].default_value=.65
    bump=nodes.new('ShaderNodeBump')
    bump.inputs['Strength'].default_value=strength
    bump.inputs['Distance'].default_value=2.5
    links.new(coord.outputs['Generated'],noise.inputs['Vector'])
    links.new(noise.outputs['Fac'],bump.inputs['Height'])
    links.new(bump.outputs['Normal'],bsdf.inputs['Normal'])

def pos(x,y,v):
    return (x,y,435-v)

def ball(label,mat,x,y,z,w,d,h,n=20):
    return m.gem(label,mat,pos(x,y,z),(w,d,h),n)

def box(label,mat,x,y,z,w,d,h,r=0):
    return m.box(label,mat,pos(x,y,z),(w,d,h),r)

def tube(label,mat,a,b,r,n=12):
    return m.spindle(label,mat,pos(*a),pos(*b),r,n)

def cord(label,mat,points,r=2.5,n=9):
    pts=[Vector(pos(*v[:3])) for v in points]
    rows=[]
    for j,c in enumerate(pts):
        t=(pts[min(j+1,len(pts)-1)]-pts[max(j-1,0)]).normalized()
        u=t.cross(Vector((0,1,.001))).normalized()
        v=t.cross(u)
        radius=points[j][3] if len(points[j])>3 else r
        rows.append([c+(u*cos(i*turn/n)+v*sin(i*turn/n))*radius for i in range(n)])
    return m.loft(label,mat,rows,smooth=True)

def stack(label,mat,profile,folds=0,n=36):
    rows=[]
    for x,y,v,w,d in profile:
        row=[]
        for i in range(n):
            q=turn*i/n
            ripple=folds*(.55*sin(5*q+v*.03)+.3*cos(9*q+v*.07))
            row.append(pos(x+(w+ripple)*cos(q),y+(d+ripple)*sin(q),v+folds*.43*sin(q*6+v*.06)))
        rows.append(row)
    return m.loft(label,mat,rows,smooth=True)

def hoop(label,mat,x,y,z,R,r,h=1,axis=1,n=48):
    rows=[]
    k=10
    for j in range(k):
        q=turn*j/k
        row=[]
        for i in range(n):
            t=turn*i/n
            a=(R+r*cos(q))*cos(t)
            b=(R*h+r*cos(q))*sin(t)
            d=r*sin(q)
            row.append(pos(x+a,y+d,z+b) if axis==1 else pos(x+d,y+a,z+b))
        rows.append(row)
    faces=[(j*n+i,j*n+(i+1)%n,(j+1)%k*n+(i+1)%n,(j+1)%k*n+i)
           for j in range(k) for i in range(n)]
    return m.mesh(label,mat,[p for row in rows for p in row],faces,smooth=True)

def buckle(label,x,y,z,w,h,side=False):
    corners=[(-1,-.7),(-.87,-1),(.87,-1),(1,-.7),(1,.7),(.87,1),(-.87,1),(-1,.7),(-1,-.7)]
    points=[(x+w*a,y,z+b*h) if not side else (x,y+w*a,z+b*h) for a,b in corners]
    cord(label,gold,points,4.1)
    tube('Pin',brass,points[0][:2]+(z,), (x,y,z),3.5)

def rig(name,pivot,angles,parent='Root',offsets=None):
    keys=[]
    for i,a in enumerate(angles):
        f=i*8+1
        keys.append((f,a if isinstance(a,tuple) else (a,0,0), offsets[i] if offsets else (0,0,0)))
    m.bone(name,pos(*pivot),keys,parent)

# The armature has a reference stance on frame 1 and a complete latch,
# traversal and release cycle. The arms rotate about actual shoulder joints.
rig('Pelvis',(0,0,442),[0,-7,-10,0,4,12,0],offsets=[
    (0,0,0),(0,0,-6),(0,0,8),(0,0,0),(0,0,2),(0,0,11),(0,0,0)])
for s in (-1,1):
    tag='Right' if s==1 else 'Left'
    hip='Hip.'+tag
    rig(hip,(s*60,0,484),[0,34*s,25*s+19,41*s+13,33*s,-33*s+5,0],'Pelvis')
    stack('Trouser leg',pants,[(x*s,y,v,w,d) for x,y,v,w,d in [
        (56,0,466,39,38),(58,0,481,60,65),(65,0,518,65,68),(68,2,551,65,65),
        (73,3,586,60,66),(77,4,607,67,63),(78,4,621,63,62),(81,4,640,51,56),
        (82,3,658,53,49),(83,4,673,45,42)]],6)
    rig('Shin.'+tag,(s*79,0,614),[0,-15,-35 if s>0 else -36,-25,-46,-20 if s>0 else -63,0],hip)
    x=84*s
    stack('Boot shaft',boot,[(x,y,z,w,d) for y,z,w,d in [
        (3,644,47,48),(1,651,58,54),(0,663,60,57),(0,690,56,56),
        (0,723,53,59),(4,751,58,66),(8,821,66,78)]],1.7)
    stack('Boot strap',leather,[(x,1,v,w,w) for v,w in [
        (676,57),(680,61),(685,61),(710,59),(714,56)]])
    stack('Cuff',boot,[(x,0,v,w,w) for v,w in [(655,57),(658,63),(666,62),(670,58)]])
    buckle('Strap buckle',s*143,7,696,20,16,True)
    m.active='Shin.'+tag
    m.oval('Toe',boot,[(x,y,435-v,w,h) for y,v,w,h in [
        (-69,795,44,34),(-61,788,61,56),(-42,786,67,60),(8,781,70,65),
        (42,788,74,57),(83,798,76,47),(113,802,71,46),(138,809,54,36),(146,812,24,21)]],28)
    m.oval('Toe guard',brass,[(x,y,435-v,w,h) for y,v,w,h in [
        (55,800,77,57),(67,798,80,58),(91,799,79,57),(115,805,74,53),
        (141,806,63,44),(153,810,47,34),(161,810,9,13)]],32)
    hoop('Toe seam',gold,x,62,799,77,4,.731)
    box('Heel',sole,x,40,839,156,239,26,9)
    for tread in range(5):
        box('Toe tread',sole,x+30*(tread-2),145,854,24,36,19,4)
    for j in range(5):
        box('Cleat',boot,x,-53+46*j,856,144,36,17,6)
    for j in (-1,1):
        ball('Stud',bronze,x+j*52,134,807,7,5,7,12)

rig('Spine',(0,0,427),[0,5,-5,-9,15,21,0],'Pelvis')
stack('Jacket',cloth,[(0,y,v,w,d) for y,v,w,d in [
    (0,227,56,62),(2,245,88,78),(1,254,112,90),(2,280,121,99),
    (5,320,112,102),(4,360,96,98),(2,395,89,91),(2,411,98,92),(1,442,90,84)]],4,48)
# Front placket, underarm buckles and shoulder harness.
for s in (-1,1):
    cord('Harness',leather,[(s*x,y,v) for x,y,v in [(77,-84,404),(63,-93,360),(71,-96,307),
        (78,-73,263),(78,-20,243),(78,36,248),(76,73,276),(71,87,314),(72,79,363),(78,67,403)]],15,13)
    buckle('Chest buckle',s*72,99,311,13,15)
    tube('Shoulder strap',leather,(s*67,-93,269),(s*63,-87,446),13)
    ball('Strap rivet',brass,s*70,-108,282,6,7,6)
cord('Facing',gold,[(31,97,284),(33,107,324),(33,102,371),(35,94,395)],3)
for v in [307,360]:
    ball('Stud',brass,13,106,v,12,9,12)
    ball('Rivet',gold,13,114,v,7,3,7,12)

m.active='Pelvis'
for s in (-1,1):
    rig('Skirt.'+str(s),(s*71,0,417),[0,-4,-8,0,-6,-12,0],'Pelvis')
    rows=[]
    for j,(v,r) in enumerate([(405,91),(440,102),(492,124),(537,135),(555,144)]):
        row=[]
        for i in range(29):
            t=i*pi/28
            slit=(j/4)**2.3
            q=.39*slit+(pi-.58*slit)*t/pi
            x=s*(r+3*sin(5*q))*sin(q)
            y=(r*.9+1.4*sin(7*q))*cos(q)
            end=v+slit*(31*cos(q)**2-53*max(-cos(q),0)**2)
            row.append(pos(x,y,end))
        rows.append(row)
    m.loft('Coat tails',cloth,rows,smooth=True)
    cord('Bound hem',gold,[(x,y,435-z) for x,y,z in rows[-1]],3)
    for edge in [-1]:
        cord('Piping',brass,[(row[edge][0],row[edge][1],435-row[edge][2]) for row in rows],2.8)
    cord('Hem return',brass,[(s*43,123,535),(s*55,124,580)],3)
    ball('Tail stud',gold,s*68,116,550,9,6,9)
m.active='Pelvis'
box('Placket',cloth,0,101,483,95,39,114,9)
for v in [464,518]:
    ball('Button',gold,13,124,v,11,6,11)
box('Braid',gold,0,123,536,93,6,6,2)
stack('Belt',leather,[(0,2,v,w,d) for v,w,d in [(388,91,98),(390,99,104),(425,101,107),(434,100,106),(437,93,97)]])
buckle('Belt buckle',-10,118,411,30,25)
for s in (-1,1):
    box('Loop',leather,s*72,81,412,21,33,56,8)
    ball('Rivet',brass,s*72,99,413,4,3,4,8)
cord('Clip',gold,[(-77,91,441),(-83,93,483),(-91,91,499),(-107,83,502),(-119,75,489),
    (-101,83,461),(-93,90,446),(-83,91,439),(-77,91,441)],5)
# The cable is a continuous spiral on the back of the pressure suit.
m.active='Spine'
tube('Drum',bronze,(0,-70,341),(0,-123,341),86,40)
hoop('Drum flange',brass,0,-124,341,77,9)
hoop('Pilot lamp',lens,0,-130,341,60,5)
tube('Spool',ink,(0,-108,341),(0,-129,341),55,36)
rig('Winch',(0,-131,341),[(0,q,0) for q in [0,54,131,260,296,342,360]],'Spine')
cord('Wound copper',copper,[(r*cos(q),-132,341+r*sin(q))
    for i in range(145) for q in [i*turn/36] for r in [17+36*i/144]],4,6)
tube('Axle',brass,(0,-127,341),(0,-144,341),19,24)
for n in range(4):
    a=n*pi/2
    box('Bracket',brass,79*cos(a),-124,341+79*sin(a),22,30,23,5)
    ball('Rivet',gold,79*cos(a),-139,341+79*sin(a),5,4,5,10)

# Pressure helmet suspended inside a deep open rain hood.
rig('Helmet',(0,0,225),[0,(-10,0,-14),(18,1,-9),(23,0,-8),(-6,0,-14),(-18,1,-18),0],'Spine')
ball('Helmet',boot,0,12,142,102,95,102,40)
m.oval('Face flange',bronze,[(0,y,435-144,r,r*.91) for y,r in [
    (46,79),(52,85),(71,86),(89,84),(93,81),(95,78)]],48)
hoop('Porthole',brass,0,93,144,73,11,.915)
ball('Pressure window',lens,0,100,144,62,23,53,40)
hoop('Retainer',gold,0,103,144,64,2.8,.87)
for i in range(8):
    a=i*pi/4
    x,y=75*cos(a),144+68*sin(a)
    ball('Bolt',bronze,x,102,y,9,7,9,12)
    ball('Bolt',gold,x,107,y,7,4,7,12)
for s in (-1,1):
    tube('Ear',bronze,(s*83,17,146),(s*108,17,146),31,32)
    hoop('Vent',brass,s*107,17,146,24,5,1,0,28)
    tube('Screen',ink,(s*103,17,146),(s*107,17,146),18,20)
    for i in (-1,1):
        tube('Vent',bronze,(s*110,0,146+i*6),(s*110,34,146+i*6),3.2)

hood=[]
for v,w,d,cy,arc,ripple in [
    (7,4,5,79,3.08,0),(12,22,55,26,3.06,2),(23,49,90,-1,2.87,2),
    (45,75,105,-9,2.60,3),(76,96,116,-10,2.22,5),(107,115,120,-14,1.87,5),
    (139,121,108,-12,1.55,4),(159,118,108,-17,1.56,6),
    (183,103,91,-13,1.51,6),(196,109,87,-14,1.89,5),(210,90,90,-5,2.3,4)]:
    row=[]
    for i in range(43):
        q=(i/21-1)*arc
        r=ripple*cos(7*q+v*.038)
        row.append(pos((w+r)*sin(q),cy-(d+r)*cos(q),v+r*.45))
    hood.append(row)
faces=[(j*43+i,j*43+i+1,(j+1)*43+i+1,(j+1)*43+i) for j in range(len(hood)-1) for i in range(42)]
m.mesh('Rain hood',cloth,[v for row in hood for v in row],faces,smooth=True)
for i in [0,21,42]:
    cord('Seam',fold if i!=21 else ink,[(row[i][0],row[i][1],435-row[i][2]) for row in hood],2.2)
cord('Lens glint',shine,[(-23,113,111),(-34,114,117),(-42,115,127)],2.3)
cord('Lens glint',shine,[(40,114,120),(48,113,131)],2.6)

# A high, bound collar and the windblown scarf are independent of the hood.
m.active='Spine'
for s in (-1,1):
    rows=[]
    for j in range(6):
        row=[]
        for i in range(25):
            q=.39+j*.022+i*(pi-.39)/24
            a=j/5
            r=95+36*a
            x=s*r*sin(q)
            y=(100+12*a)*cos(q)
            v=246-61*a+15*cos(q)*a+4*sin(4*q)
            row.append(pos(x,y,v))
        rows.append(row)
    m.loft('Storm collar',cloth,rows,smooth=True)
    cord('Collar piping',brass,[(x,y,435-z) for x,y,z in rows[-1]],3)
for i in range(3):
    wrap=ball('Wool scarf',scarf,0,0,237+i*10,109-i*3,131,25,36)
    for v in wrap.data.vertices:
        v.co.z+=v.co.x*(.15 if i%2 else -.13)-v.co.y*.14
rig('Scarf',(0,-76,236),[(0,0,0),(-3,2,36),(9,0,49),(-6,3,55),
     (8,0,39),(0,3,58),(0,0,0)],'Spine')
# The scarf is a folded ribbon rather than a round tube.
rows=[]
for i in range(36):
    u=i/35
    x=-44-302*u
    y=-71-122*u
    v=222+35*sin(2.36*pi*u-.83)+26*u
    h=38*(1-.9*u**6)
    row=[]
    for j in range(14):
        q=turn*j/14
        row.append(pos(x,y+7*cos(q)+8*sin(2*q+7*u),v+h*sin(q)))
    rows.append(row)
m.loft('Wind tail',scarf,rows,smooth=True)
cord('Scarf hem',light,[(r[10][0],r[10][1],435-r[10][2]) for r in rows],1.5,6)

for s in (-1,1):
    name='Upper.'+('Right' if s>0 else 'Left')
    reach=[0,50,91,133,87,40,0] if s>0 else [0,-58,-75,-56,-79,-99,0]
    if s>0:
        reach=[(x,b,y) for x,b,y in zip(reach,[0,0,-7,-13,-6,0,0],[0,25,34,45,38,14,0])]
    rig(name,(s*104,0,290),reach,'Spine')
    stack('Puffed sleeve',cloth,[(s*x,y,v,w,d) for x,y,v,w,d in [
        (100,1,256,13,22),(114,2,271,34,40),(131,2,297,43,52),(139,0,319,39,50),
        (150,1,342,38,47),(157,2,357,51,60),(163,2,375,54,61),
        (169,1,392,51,56),(174,0,413,35,44)]],4)
    stack('Shoulder',cloth,[(s*x,0,v,w,d) for x,v,w,d in [
        (100,247,19,26),(109,256,34,41),(126,277,45,56),(132,301,52,68),
        (134,316,53,68),(135,323,49,64)]],3)
    rig('Forearm.'+str(s),(s*166,0,391),[0,12,2,4,16,24,0] if s>0 else [0,27,31,25,19,32,0],name)
    stack('Cuff',cloth,[(s*x,0,v,w,d) for x,v,w,d in [
        (171,386,41,46),(179,404,43,47),(187,425,45,47),(192,440,45,46),
        (193,446,43,43)]],3)
    stack('Trim',leather,[(s*193,0,v,w,w) for v,w in [(432,46),(436,47),(444,45),(448,43)]])
    stack('Gauntlet',gloves,[(s*x,y,v,w,d) for x,y,v,w,d in [
        (190,0,427,25,32),(194,1,443,38,39),(201,2,462,40,43),
        (203,7,482,36,41),(207,11,507,36,47),(209,15,527,32,43),(207,21,542,23,34)]],2,28)
    stack('Glove hem',stitch,[(s*201,3,v,40,44) for v in (461,465)])
    for j in range(4):
        y=-17+19*j
        length=[36,48,53,48][j]
        cord('Finger',gloves,[(s*215,y,513,16),(s*224,y,535,17),
            (s*222,y+4,532+length*.6,16),(s*214,y+8,531+length*.85,15),
            (s*204,y+10,528+length,14),(s*192,y+12,528+length,7)],10,12)
    cord('Thumb',gloves,[(s*195,37,490,15),(s*181,50,508,15),(s*172,48,537,12),
                           (s*176,43,544,9),(s*180,42,545,4)],12,12)
    if s<0:
        continue
    stack('Launcher cuff',leather,[(x,0,v,50,51) for x,v in [(177,401),(188,427)]])
    tube('Launcher rail',bronze,(193,37,363),(238,81,439),22,18)
    tube('Winch block',brass,(197,43,371),(228,69,421),27,18)
    tube('Muzzle',brass,(227,68,424),(254,93,455),18,18)
    tube('Bore',ink,(250,90,453),(256,96,459),12,18)
    for j in (0,1):
        tube('Latch',gold,(201+j*16,66,376),(230+j*16,79,433),6)
        ball('Pin',gold,199+j*16,67,375,9,9,9,10)

m.rig()
m.scene.frame_end=49
m.scene.view_settings.view_transform='Khronos PBR Neutral'
m.scene.view_settings.exposure=-.32
m.armature.animation_data.action.name='Stormhook • latch, swing, release'
m.studio(1070,'--render' in sys.argv,beauty=(.75,1,.06),lights=RESCUE_LIGHTS+[
    ('Horizon',(-1,-.22,-.2),19,'9ee5ff'),('Warm rim',(.68,-.32,-.81),16,'ffd28e')])
